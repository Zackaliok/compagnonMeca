# 0002 — Deux frontends séparés (Next.js + Expo), pas de react-native-web

## Statut

Accepté

## Contexte

L'application doit être disponible sur le web et sur les stores (iOS/Android). Une seule base de code React Native compilée aussi pour le web (via `react-native-web`) aurait permis un maximum de code partagé, au prix d'une UI web qui ressemble à une UI mobile plutôt qu'à une UI web optimisée desktop.

## Décision

Deux applications indépendantes :

- `apps/web` — Next.js (App Router), UI web dédiée.
- `apps/mobile` — Expo (Expo Router), UI mobile dédiée.

Elles ne partagent aucun code de composant ni de routing. Elles partagent en revanche :

- `packages/domain` — entités, schémas de validation, interfaces de repository, logique métier pure ;
- `packages/design-tokens` — couleurs/espacements/typographie, pour que les deux UI restent visuellement cohérentes sans partager de composants.

## Conséquences

- Chaque écran (liste des véhicules, fiche véhicule, formulaires...) est écrit deux fois — une fois en JSX web (Tailwind), une fois en JSX React Native (NativeWind). C'est le coût assumé de ce choix.
- Expo Router et Next.js App Router sont tous les deux du "routing par fichiers" mais ce sont deux systèmes distincts (API de navigation différentes, pas de code de routing partagé). Le mirroring entre `apps/web/src/app/vehicles/...` et `apps/mobile/app/vehicles/...` est uniquement conceptuel.
- Toute nouvelle fonctionnalité UI doit être portée manuellement sur les deux apps. Toute règle de validation ou logique métier, elle, ne s'écrit qu'une fois dans `packages/domain`.
