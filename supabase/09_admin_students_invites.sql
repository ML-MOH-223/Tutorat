-- PromoTutor Admin — Étape 2 : Invitations admin sécurisées (email confirmé, expiration, usage unique)
-- et gestion sécurisée des rôles admin (impossible de retirer le dernier administrateur).
-- Exécuté en une seule transaction, sans casser l'application étudiante en ligne.

begin;

-- ============================================================================
-- 1. Table public.admin_invites (invitations à usage unique avec expiration)
-- ============================================================================
create table if not exists public.admin_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~* '^[^@\s]+@mediaschool\.me$'),
  invited_by uuid not null references public.profiles (id) on delete restrict,
  expires_at timestamptz not null default (now() + interval '7 days'),
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- Une seule invitation active (non utilisée) par adresse e-mail
create unique index if not exists idx_admin_invites_active_email
  on public.admin_invites (lower(email))
  where used_at is null;

alter table public.admin_invites enable row level security;
revoke all on table public.admin_invites from public, anon, authenticated;
grant select on table public.admin_invites to authenticated;

drop policy if exists "Admin lit les invitations admin" on public.admin_invites;
create policy "Admin lit les invitations admin"
  on public.admin_invites
  for select
  to authenticated
  using (private.is_admin());

-- ============================================================================
-- 2. Fonctions RPC admin : créer / révoquer une invitation
-- ============================================================================
create or replace function public.admin_create_invite(
  p_email text,
  p_days_valid integer default 7
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_email text;
  v_days integer;
  v_invite_id uuid;
begin
  v_uid := (select auth.uid());
  if v_uid is null or not private.is_admin() then
    raise exception 'Accès réservé aux administrateurs.';
  end if;

  v_email := lower(trim(coalesce(p_email, '')));
  if v_email !~ '^[^@\s]+@mediaschool\.me$' then
    raise exception 'Seules les adresses @mediaschool.me peuvent être invitées.';
  end if;

  v_days := greatest(1, least(coalesce(p_days_valid, 7), 30));

  -- Si le compte existe déjà et est déjà admin
  if exists (
    select 1 from public.profiles where lower(email) = v_email and role = 'admin'
  ) then
    raise exception 'Cet utilisateur est déjà administrateur.';
  end if;

  -- Nettoie une ancienne invitation expirée non utilisée sur cet e-mail
  delete from public.admin_invites
  where lower(email) = v_email
    and used_at is null
    and expires_at <= now();

  if exists (
    select 1
    from public.admin_invites
    where lower(email) = v_email
      and used_at is null
      and expires_at > now()
  ) then
    raise exception 'Une invitation active existe déjà pour cette adresse.';
  end if;

  insert into public.admin_invites (email, invited_by, expires_at)
  values (v_email, v_uid, now() + make_interval(days => v_days))
  returning id into v_invite_id;

  return v_invite_id;
end;
$$;

revoke all on function public.admin_create_invite(text, integer) from public, anon;
grant execute on function public.admin_create_invite(text, integer) to authenticated;

create or replace function public.admin_revoke_invite(
  p_invite_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not private.is_admin() then
    raise exception 'Accès réservé aux administrateurs.';
  end if;

  delete from public.admin_invites
  where id = p_invite_id
    and used_at is null;
end;
$$;

revoke all on function public.admin_revoke_invite(uuid) from public, anon;
grant execute on function public.admin_revoke_invite(uuid) to authenticated;

-- ============================================================================
-- 3. Consommation automatique d'une invitation UNIQUEMENT après confirmation
--    réelle de l'e-mail (email_confirmed_at IS NOT NULL), non expirée, 1 seule fois
-- ============================================================================
create or replace function private.consume_admin_invite_if_confirmed(
  p_user_id uuid,
  p_email text,
  p_email_confirmed_at timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite_id uuid;
begin
  if p_email_confirmed_at is null then
    return false;
  end if;

  select id
  into v_invite_id
  from public.admin_invites
  where lower(email) = lower(trim(coalesce(p_email, '')))
    and used_at is null
    and expires_at > now()
  for update;

  if not found then
    return false;
  end if;

  update public.admin_invites
  set used_at = now()
  where id = v_invite_id;

  update public.profiles
  set role = 'admin'
  where id = p_user_id;

  return true;
end;
$$;

revoke all on function private.consume_admin_invite_if_confirmed(uuid, text, timestamptz)
  from public, anon, authenticated;

-- Met à jour handle_new_user() : conserve exactement le comportement étudiant,
-- et consomme l'invitation admin uniquement si l'e-mail est déjà confirmé.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_prenom text;
  v_nom text;
  v_annee smallint;
begin
  v_email := lower(trim(coalesce(new.email, '')));

  if v_email !~ '^[^@\s]+@mediaschool\.me$' then
    raise exception 'Seules les adresses @mediaschool.me sont autorisées.';
  end if;

  v_prenom := trim(coalesce(new.raw_user_meta_data ->> 'prenom', ''));
  v_nom := trim(coalesce(new.raw_user_meta_data ->> 'nom', ''));

  begin
    v_annee := (new.raw_user_meta_data ->> 'annee')::smallint;
    if v_annee not in (1, 2, 3) then
      v_annee := 1;
    end if;
  exception when others then
    v_annee := 1;
  end;

  insert into public.profiles (id, email, prenom, nom, annee, role, tuteur_valide)
  values (new.id, v_email, v_prenom, v_nom, v_annee, 'etudiant', false);

  perform private.consume_admin_invite_if_confirmed(new.id, v_email, new.email_confirmed_at);

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Trigger sur confirmation d'e-mail (quand email_confirmed_at passe de NULL à une date)
create or replace function private.handle_auth_email_confirmed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    perform private.consume_admin_invite_if_confirmed(new.id, new.email, new.email_confirmed_at);
  end if;
  return new;
end;
$$;

revoke all on function private.handle_auth_email_confirmed() from public, anon, authenticated;

drop trigger if exists on_auth_user_email_confirmed on auth.users;
create trigger on_auth_user_email_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  execute function private.handle_auth_email_confirmed();

-- ============================================================================
-- 4. Fonction RPC : Promouvoir ou retirer un admin (protège le dernier admin)
-- ============================================================================
create or replace function public.admin_set_user_role(
  target_user_id uuid,
  make_admin boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_target record;
  v_admin_count integer;
begin
  v_uid := (select auth.uid());
  if v_uid is null or not private.is_admin() then
    raise exception 'Accès réservé aux administrateurs.';
  end if;

  select id, role, tuteur_valide
  into v_target
  from public.profiles
  where id = target_user_id
  for update;

  if not found then
    raise exception 'Utilisateur introuvable.';
  end if;

  if make_admin then
    -- Vérifie que l'adresse e-mail de l'utilisateur est réellement confirmée
    if not exists (
      select 1
      from auth.users u
      where u.id = target_user_id
        and u.email_confirmed_at is not null
    ) then
      raise exception 'Cet utilisateur doit d''abord confirmer son adresse e-mail.';
    end if;

    update public.profiles
    set role = 'admin'
    where id = target_user_id;
  else
    if target_user_id = v_uid then
      raise exception 'Tu ne peux pas te retirer ton propre rôle administrateur.';
    end if;

    if v_target.role = 'admin' then
      select count(*)::integer
      into v_admin_count
      from public.profiles
      where role = 'admin';

      if v_admin_count <= 1 then
        raise exception 'Impossible de retirer le dernier compte administrateur.';
      end if;
    end if;

    update public.profiles
    set role = case when v_target.tuteur_valide then 'tuteur' else 'etudiant' end
    where id = target_user_id;
  end if;
end;
$$;

revoke all on function public.admin_set_user_role(uuid, boolean) from public, anon;
grant execute on function public.admin_set_user_role(uuid, boolean) to authenticated;

commit;
