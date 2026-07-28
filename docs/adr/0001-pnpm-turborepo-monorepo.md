# 0001 — Monorepo avec pnpm workspaces + Turborepo

## Statut

Accepté

## Contexte

Le projet est composé de deux applications (web, mobile) qui partagent de la logique métier (entités, validation, interfaces de repository) mais pas de code UI. Il fallait un outillage capable de :

- gérer plusieurs packages/apps avec des dépendances croisées (`workspace:*`) ;
- éviter les incohérences de version entre packages (imports fantômes) ;
- mettre en cache et paralléliser `lint`/`typecheck`/`test`/`build` sans configuration lourde.

## Décision

pnpm workspaces pour la gestion des dépendances, Turborepo pour l'orchestration des tâches.

- pnpm est déjà disponible dans l'environnement, gère des dépendances strictes (un package ne peut pas importer une dépendance qu'il ne déclare pas explicitement) et supporte bien les monorepos Expo/Metro.
- Turborepo ajoute un cache de tâches et une exécution parallèle avec très peu de configuration (`turbo.json`).
- Nx a été écarté : plus lourd et plus opinionated que nécessaire pour deux apps.
- Yarn Berry (PnP) a été écarté : connu pour avoir des frictions avec le bundler Metro de React Native.

## Conséquences

- `pnpm-workspace.yaml` liste `apps/*` et `packages/*`.
- `node-linker=hoisted` dans `.npmrc` : structure `node_modules` plate façon npm/yarn classique, plus simple à raisonner et évite d'avoir besoin d'une configuration Metro spécifique pour résoudre les packages du monorepo (voir [0004](0004-web-dexie-mobile-drizzle-data-layer.md)).
- Revers de ce choix : le hoisting plat peut créer des copies physiquement séparées d'un même package (ex. `react`) quand deux apps déclarent des versions différentes — voir [0005](0005-monorepo-react-version-pinning.md) pour le piège que ça a causé concrètement sur ce projet.
- `packages/domain` et `packages/design-tokens` sont consommés en source TypeScript directe (pas d'étape de build) : Next.js et Metro savent tous deux transpiler à la volée. À reconsidérer si un de ces packages est un jour publié seul sur npm.
