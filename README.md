# Tutorat — PromoTutor

Application web mobile de tutorat entre promotions (React, Vite, TypeScript, Tailwind CSS, Supabase Auth).

## Démarrage en local

1. Installer les dépendances :
   ```bash
   npm install
   ```
2. Créer un fichier `.env.local` à la racine avec tes identifiants Supabase :
   ```env
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_PUBLISHABLE_KEY=...
   ```
3. Exécuter le script SQL [`supabase/01_profiles_auth.sql`](supabase/01_profiles_auth.sql) dans le SQL Editor de Supabase.
4. Lancer le serveur de développement :
   ```bash
   npm run dev
   ```
