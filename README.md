# SAMSON — Carnet d'allaitement

App web (installable sur l'écran d'accueil du téléphone) pour suivre les
sessions d'allaitement : chronomètre, sein droit/gauche, historique et
statistiques quotidiennes. Données partagées en temps réel entre deux
comptes (par ex. vous et la maman).

## 1. Créer le projet Supabase

1. Allez sur [supabase.com](https://supabase.com) → **New project**.
2. Une fois le projet créé, ouvrez **SQL Editor** → **New query**, collez le
   contenu de `supabase/schema.sql`, et exécutez-le. Cela crée la table
   `sessions`, les règles de sécurité (RLS) et active le temps réel.
3. Allez dans **Authentication → Providers** et vérifiez que **Email** est
   activé (activé par défaut).
4. Optionnel mais recommandé : dans **Authentication → Settings**,
   désactivez « Confirm email » le temps de vos tests si vous ne voulez pas
   gérer la confirmation par email tout de suite (à réactiver ensuite pour
   la sécurité).
5. Allez dans **Project Settings → API** et notez :
   - `Project URL` → sera `VITE_SUPABASE_URL`
   - `anon public` key → sera `VITE_SUPABASE_ANON_KEY`

## 2. Configurer le projet en local

```bash
cp .env.example .env
```

Remplissez `.env` avec les valeurs récupérées à l'étape précédente.

```bash
npm install
npm run dev
```

L'app est accessible sur `http://localhost:5173`.

## 3. Créer les deux comptes (vous + la maman)

Ouvrez l'app, cliquez sur **"Pas encore de compte ? En créer un"**, et
créez un compte avec chaque email (le vôtre, puis celui de la maman, ou
l'inverse sur son propre téléphone une fois l'app déployée). Les deux
comptes partagent automatiquement les mêmes données.

## 4. Héberger sur GitHub + déployer

```bash
git init
git add .
git commit -m "Première version de SAMSON"
git remote add origin <url-de-votre-repo-github>
git push -u origin main
```

Pour que l'app soit accessible sur vos téléphones via une vraie URL,
déployez-la (gratuit) sur [Vercel](https://vercel.com) ou
[Netlify](https://netlify.com) en connectant votre dépôt GitHub. Pensez à
renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans les
variables d'environnement de l'hébergeur (mêmes valeurs que votre `.env`).

Une fois déployée, ouvrez l'URL sur le téléphone puis "Ajouter à l'écran
d'accueil" (Safari : bouton Partager → Sur l'écran d'accueil ; Chrome
Android : menu ⋮ → Ajouter à l'écran d'accueil) pour l'utiliser comme une
vraie app, avec une icône.

## Structure du projet

```
src/
  components/
    Login.jsx      → connexion / inscription
    Tracker.jsx     → chronomètre + historique en temps réel
    Stats.jsx       → statistiques des 7 derniers jours
  lib/
    supabaseClient.js
  theme.js          → palette et polices
  App.jsx           → navigation + authentification
supabase/
  schema.sql        → à exécuter une fois dans Supabase
```

## Notes

- Les deux comptes voient et peuvent modifier toutes les sessions (accès
  familial partagé, pas cloisonné par utilisateur). Si vous ajoutez
  d'autres comptes plus tard (nounou, grands-parents…), ils auront aussi
  accès à l'historique — ajustez les règles dans `supabase/schema.sql` si
  vous voulez restreindre davantage.
- Aucune clé secrète n'est stockée dans le code : seule la clé `anon`
  publique est utilisée, protégée par les règles de sécurité (RLS) de la
  table.
