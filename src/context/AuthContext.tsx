import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session as SupabaseSession, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export interface DbProfile {
  id: string;
  email: string;
  prenom: string;
  nom: string;
  annee: 1 | 2 | 3;
  role: 'etudiant' | 'tuteur' | 'admin';
  tuteur_valide: boolean;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

interface SignUpInput {
  email: string;
  password: string;
  prenom: string;
  nom: string;
  annee: 1 | 2 | 3;
}

interface AuthResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
}

interface AuthContextValue {
  session: SupabaseSession | null;
  user: User | null;
  profile: DbProfile | null;
  loading: boolean;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  updateProfile: (patch: {
    prenom: string;
    nom: string;
  }) => Promise<AuthResult>;
  uploadAvatar: (file: File) => Promise<AuthResult>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const MEDIASCHOOL_REGEX = /^[^@\s]+@mediaschool\.me$/i;

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('mediaschool.me') || lower.includes('database error saving new user')) {
    return 'Seules les adresses @mediaschool.me sont autorisées à s’inscrire.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Adresse e-mail ou mot de passe incorrect.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Confirme d’abord ton adresse e-mail via le lien reçu dans ta boîte @mediaschool.me.';
  }
  if (lower.includes('user already registered')) {
    return 'Un compte existe déjà avec cette adresse e-mail.';
  }
  if (lower.includes('password should be at least')) {
    return 'Le mot de passe doit contenir au moins 6 caractères.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Trop de tentatives. Réessaie dans quelques instants.';
  }
  return message;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<SupabaseSession | null>(null);
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, prenom, nom, annee, role, tuteur_valide, avatar_url, created_at, updated_at')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        setProfile(data as DbProfile);
        return;
      }

      // Fallback si la migration 12_profile_avatars.sql n'a pas encore été exécutée
      if (error?.code === '42703') {
        const fallback = await supabase
          .from('profiles')
          .select('id, email, prenom, nom, annee, role, tuteur_valide, created_at, updated_at')
          .eq('id', userId)
          .maybeSingle();
        if (!fallback.error && fallback.data) {
          setProfile({ ...(fallback.data as Omit<DbProfile, 'avatar_url'>), avatar_url: null });
          return;
        }
      }

      setProfile(null);
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const timeoutId = window.setTimeout(() => {
      if (mounted) {
        setLoading(false);
      }
    }, 5000);

    const initAuth = async () => {
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();

        if (!mounted) return;
        setSession(initialSession);

        if (initialSession?.user) {
          await fetchProfile(initialSession.user.id);
        }
      } catch {
        if (mounted) {
          setSession(null);
          setProfile(null);
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession?.user) {
        void fetchProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      window.clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signUp = async ({ email, password, prenom, nom, annee }: SignUpInput): Promise<AuthResult> => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!MEDIASCHOOL_REGEX.test(normalizedEmail)) {
      return { error: 'Seules les adresses @mediaschool.me sont autorisées.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          prenom: prenom.trim(),
          nom: nom.trim(),
          annee,
        },
      },
    });

    if (error) {
      return { error: translateAuthError(error.message) };
    }

    if (data.user && !data.session) {
      return { error: null, needsEmailConfirmation: true };
    }

    if (data.user) {
      await fetchProfile(data.user.id);
    }

    return { error: null, needsEmailConfirmation: false };
  };

  const signIn = async (email: string, password: string): Promise<AuthResult> => {
    const normalizedEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) {
      return { error: translateAuthError(error.message) };
    }

    if (data.user) {
      await fetchProfile(data.user.id);
    }

    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  };

  const updateProfile = async (patch: {
    prenom: string;
    nom: string;
  }): Promise<AuthResult> => {
    if (!session?.user) {
      return { error: 'Vous devez être connecté.' };
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        prenom: patch.prenom.trim(),
        nom: patch.nom.trim(),
      })
      .eq('id', session.user.id)
      .select('id, email, prenom, nom, annee, role, tuteur_valide, avatar_url, created_at, updated_at')
      .single();

    if (error) {
      return { error: error.message };
    }

    if (data) {
      setProfile(data as DbProfile);
    }
    return { error: null };
  };

  const uploadAvatar = async (file: File): Promise<AuthResult> => {
    if (!session?.user) {
      return { error: 'Vous devez être connecté.' };
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return { error: 'Format non supporté. Utilise une image JPG, PNG ou WebP.' };
    }

    if (file.size > 2 * 1024 * 1024) {
      return { error: 'Image trop lourde (2 Mo maximum).' };
    }

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const filePath = `${session.user.id}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, {
        upsert: true,
        contentType: file.type,
      });

    if (uploadError) {
      return { error: uploadError.message };
    }

    const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
    const cacheBustedUrl = `${publicUrlData.publicUrl}?t=${Date.now()}`;

    const { data, error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: cacheBustedUrl })
      .eq('id', session.user.id)
      .select('id, email, prenom, nom, annee, role, tuteur_valide, avatar_url, created_at, updated_at')
      .single();

    if (updateError) {
      return { error: updateError.message };
    }

    if (data) {
      setProfile(data as DbProfile);
    }
    return { error: null };
  };

  const refreshProfile = async () => {
    if (session?.user) {
      await fetchProfile(session.user.id);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        signUp,
        signIn,
        signOut,
        updateProfile,
        uploadAvatar,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
