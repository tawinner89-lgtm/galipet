# Gali'Pet 🐾

Marketplace React Native connectant propriétaires d'animaux et professionnels du secteur (vétérinaires, toiletteurs, éducateurs, promeneurs, pet-sitters, assureurs).

## Tech Stack

| Couche | Technologie |
|---|---|
| Framework | React Native + Expo SDK 54 (managed workflow) |
| Routing | Expo Router v6 (file-based, Stack + Tabs) |
| Backend | Supabase (PostgreSQL, Auth, Storage, Realtime) |
| État global | Zustand v5 |
| Data fetching | TanStack Query v5 |
| Paiements | Stripe via `@stripe/stripe-react-native` |
| Formulaires | React Hook Form + Zod |
| Style | NativeWind (Tailwind) + StyleSheet |
| Notifications | Expo Notifications |
| Cartes | expo-location + API native maps |

## Prérequis

- Node.js ≥ 18
- Expo CLI : `npm install -g expo-cli`
- Compte Supabase (gratuit)
- Compte Stripe (test mode)
- iOS Simulator / Android Emulator ou appareil physique

## Installation

```bash
git clone <repo-url>
cd galipet
npm install
```

## Variables d'environnement

Créer `.env` à la racine :

```env
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...

EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
STRIPE_SECRET_KEY=sk_test_xxx          # côté Edge Function uniquement
```

## Base de données (Supabase)

Appliquer les migrations dans l'ordre :

```bash
# Dans le dashboard Supabase > SQL Editor, exécuter dans l'ordre :
supabase/migrations/001_initial_schema.sql
supabase/migrations/002_phase3_payments.sql
supabase/migrations/003_phase4_messages.sql
```

Activer la Realtime publication pour les messages :
```sql
alter publication supabase_realtime add table public.messages;
```

## Démarrage

```bash
npx expo start          # QR code pour Expo Go
npx expo start --ios    # Simulateur iOS
npx expo start --android # Émulateur Android
```

## Scripts

```bash
npm run lint            # ESLint
npx tsc --noEmit        # Vérification TypeScript
npx expo build          # Build de production (EAS)
```

## Structure du projet

```
src/
├── app/                        # Routes Expo Router
│   ├── (auth)/                 # Connexion / inscription
│   ├── (owner)/                # Stack propriétaire
│   │   ├── (tabs)/             # Accueil, Recherche, Réservations, Messages, Profil
│   │   ├── booking/            # Création & détail réservation
│   │   ├── chat/               # Écran chat
│   │   └── professional/       # Profil professionnel public
│   └── (professional)/         # Stack professionnel
│       ├── (tabs)/             # Dashboard, Réservations, Messages, Profil
│       └── chat/               # Écran chat
├── core/
│   ├── config/constants.ts     # COLORS, SIZES, APP_VERSION
│   ├── lib/supabase.ts         # Client Supabase
│   └── providers/              # QueryProvider, AuthProvider
├── features/
│   ├── analytics/              # Hooks analytics pro (sans appel API extra)
│   ├── auth/                   # Store Zustand, hooks, écrans
│   ├── booking/                # Types, hooks, store brouillon
│   ├── chat/                   # Hooks Realtime, composants chat
│   ├── notifications/          # Expo Notifications
│   ├── payments/               # Stripe integration
│   └── search/                 # Types professions, hooks recherche
└── shared/
    ├── components/
    │   ├── ui/                 # Avatar, Badge, Button, Card, ...
    │   ├── ErrorBoundary.tsx
    │   └── NetworkStatus.tsx
    └── types/database.ts       # Types Supabase (Row types)
```

## Fonctionnalités

- **Auth** — inscription/connexion email, rôles owner / professional
- **Recherche** — carte, filtres par profession, distance, tarif
- **Réservations** — wizard 3 étapes, Stripe, statuts, avis
- **Chat temps réel** — Supabase Realtime, optimistic sends, badge non-lus
- **Dashboard pro** — analytics (revenus, taux completion, graphe), activité récente
- **Profil** — gestion animaux, préférences, paramètres compte

## Screenshots

> _À venir_

## Licence

Projet scolaire — tous droits réservés.
