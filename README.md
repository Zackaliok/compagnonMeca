# compagnonMeca

Application de gestion de flotte de véhicules (voiture, moto, vélo...) et de leur historique mécanique : fiche véhicule, journal d'entretiens passés, et bientôt rappels d'entretien et tableau de bord santé.

## Structure du monorepo

```
apps/
  web/                  Application web (Next.js, App Router)
  mobile/                Application mobile (Expo, stores iOS/Android)
packages/
  domain/                 Entités, schémas de validation, interfaces repository, logique métier pure
  design-tokens/           Couleurs/espacements/typo partagés entre web et mobile
  config-typescript/       tsconfig partagés
  config-eslint/            Config ESLint partagée
docs/
  adr/                     Décisions d'architecture (ADR)
  architecture/             Documentation détaillée + diagrammes (Mermaid)
```

Les deux applications sont indépendantes (pas de code UI partagé) mais consomment la même logique métier via `packages/domain`. Voir [docs/architecture](docs/architecture) pour le détail de cette architecture.

## Prérequis

- Node.js >= 20
- pnpm 10.x (`corepack enable` ou `npm i -g pnpm`)

## Installation

```bash
pnpm install
```

## Développement

```bash
pnpm dev:web       # démarre l'app web sur http://localhost:3000
pnpm dev:mobile     # démarre Expo (scanner le QR code avec Expo Go, ou touche a/w pour Android/web)
```

## Qualité

```bash
pnpm lint           # ESLint sur tout le monorepo
pnpm typecheck       # TypeScript sur tout le monorepo
pnpm test            # tests unitaires (Vitest / Jest selon le package)
pnpm check            # les trois d'un coup
```

Un hook pre-commit (Husky + lint-staged) relance automatiquement ESLint/Prettier sur les fichiers modifiés avant chaque commit.

## Statut

En cours de construction — v1 se concentre sur la gestion de la flotte et l'historique mécanique. Voir `docs/adr/` pour les décisions d'architecture déjà prises.
