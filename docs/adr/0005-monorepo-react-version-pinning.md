# 0005 — apps/web et apps/mobile doivent épingler exactement la même version de React

## Statut

Accepté (contrainte à respecter, pas un choix qu'on referait différemment)

## Contexte

Avec `node-linker=hoisted` (voir [0001](0001-pnpm-turborepo-monorepo.md)), pnpm place les dépendances communes dans un seul `node_modules` racine. Quand deux packages du monorepo déclarent des versions **différentes** d'une même dépendance (même à un patch près), pnpm ne peut pas la hoister pour les deux : il crée une copie physiquement séparée pour celui qui diverge (`react-dom/node_modules/react`, `@tanstack/react-query/node_modules/react`, `@testing-library/react/node_modules/react`, etc. — chaque package qui a `react` en peer dependency récupère sa propre copie).

React exige une instance de module unique pour que les hooks, le contexte et `act()` fonctionnent — deux copies avec le même numéro de version mais des chemins de fichiers différents sont deux instances distinctes aux yeux de Node. Symptôme observé sur ce projet (Phase 2) : les tests de composants (`@testing-library/react`) ne rendaient **rien** — `render()` créait un root React avec l'instance "A", mais `act()`/`screen` de la librairie de test suivaient l'instance "B", donc rien ne se synchronisait.

Ce piège s'est reproduit une deuxième fois lors du downgrade du SDK Expo (57 → 54, pour matcher la version d'Expo Go de l'utilisateur) : la version de React hoistée à la racine a changé, cassant à nouveau la correspondance avec `apps/web`.

## Décision

`apps/web/package.json` et `apps/mobile/package.json` doivent toujours déclarer **exactement** la même version de `react` (et `react-dom`, pour la cible web d'Expo). Quand l'un des deux change (upgrade Next.js, upgrade/downgrade du SDK Expo...), l'autre doit être mis à jour dans la même passe.

Alternatives envisagées et écartées :

- Alias/dédoublonnage forcé côté Vite/Vitest (`resolve.alias`, `resolve.dedupe`, `server.deps.inline`) : tenté en premier, n'a jamais complètement résolu le problème (voir l'historique du commit qui introduit ce fichier) — la résolution interne de certains packages (CJS, dépendances profondes) ne passe pas toujours par le résolveur configuré.
- Un seul React partagé entre web et mobile via `react-native-web` : rejeté par [0002](0002-two-separate-frontends.md) pour d'autres raisons ; aurait accessoirement réglé ce problème.

## Conséquences

- Avant de faire évoluer la version de React/React-DOM dans une des deux apps, vérifier l'autre.
- Après toute divergence accidentelle, un symptôme fiable est : les tests de composants web échouent avec un DOM vide (`<div />`) sans erreur explicite, alors qu'un rendu manuel `act()` + `createRoot()` dans le même fichier de test fonctionne. C'est le signal qu'il faut comparer les versions installées (`find . -path "*/node_modules/react/package.json"`) plutôt que de re-déboguer la configuration Vitest.
