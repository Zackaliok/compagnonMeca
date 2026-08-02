# 0006 — Thème clair/sombre porté par des tokens sémantiques en variables CSS

## Statut

Accepté

## Contexte

L'application doit suivre le thème de l'appareil, tout en laissant l'utilisateur forcer clair ou sombre — et se souvenir de ce choix. Deux frontends indépendants ([0002](0002-two-separate-frontends.md)) qui partagent leurs valeurs de design via `packages/design-tokens` : il fallait un mécanisme qui marche à l'identique sous Tailwind v4 (web) et NativeWind 4 (mobile), sans dupliquer la correspondance clair/sombre dans chaque app.

Les écrans utilisaient jusqu'ici des nuances brutes de la palette (`bg-white`, `text-neutral-500`, `border-neutral-300`). Trois façons d'en faire un thème :

1. **Variante `dark:` à chaque usage** (`bg-white dark:bg-neutral-900`). Fonctionne partout, mais la correspondance clair/sombre se retrouve recopiée sur ~180 sites d'appel : un ajustement de palette devient une chasse au grep, et une seule classe oubliée passe inaperçue en revue.
2. **Deux familles de couleurs** (`surface` / `surface-dark`) : même problème, en plus verbeux.
3. **Tokens sémantiques en variables CSS** : `bg-surface` résout vers `var(--cm-surface)`, et la variable change de valeur selon le thème.

## Décision

Option 3. `packages/design-tokens/src/semantic-colors.ts` nomme les couleurs par leur rôle (`surface`, `foreground-muted`, `line`, `accent`, `on-accent`, `danger`…) et donne à chacune une valeur en clair et une en sombre. Le preset Tailwind partagé fait deux choses : il mappe chaque token vers `var(--cm-<token>)`, et il déclare les valeurs via un plugin `addBase` sur `:root` et `.dark:root`.

Les deux chaînes lisent ces mêmes règles :

- **web** (Tailwind v4 via `@config`) : `<html class="dark">` correspond à `.dark:root`, donc les variables basculent nativement.
- **mobile** (NativeWind 4) : le compilateur reconnaît `:root` / `.dark:root` comme les deux jeux de variables racine et les échange quand le schéma de couleurs change — à condition que `darkMode: 'class'` soit résolu.

Le choix de l'utilisateur (`system` | `light` | `dark`) est persisté sous la même clé des deux côtés : `localStorage` sur web, le key/value store d'`expo-sqlite` sur mobile. `system` est une valeur à part entière et non l'absence de valeur — sans elle, un utilisateur ayant touché au réglage ne pourrait plus jamais resuivre son appareil.

Sur web, un script inline dans le `<head>` applique la classe avant le premier rendu (voir `node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md`) ; sur mobile, la préférence est lue pendant le démarrage déjà bloquant sur l'ouverture de la base.

## Conséquences

- **Les écrans n'utilisent plus la palette brute.** `bg-white` ou `text-neutral-500` dans un composant est désormais un bug de thème : il ne bougera pas en sombre. Utiliser un token sémantique, ou en ajouter un dans `semantic-colors.ts`.
- **`darkMode: 'class'` ne peut pas vivre dans le preset partagé.** Tailwind v3 l'ignore quand il vient d'un preset (vérifié avec `resolveConfig`), et web est en v4 où la variante se déclare en CSS. Chaque app le déclare donc chez elle, avec le commentaire qui explique pourquoi.
- **L'ordre des presets de `apps/mobile` est significatif.** NativeWind pose un marqueur `@cssInterop set darkMode class dark` dans la couche `base`, et son compilateur lit la feuille de style de haut en bas : tant qu'il n'a pas dépassé ce marqueur, il suppose `media` et **jette silencieusement** le bloc `.dark:root`. Preset NativeWind en premier, le nôtre ensuite. La panne ne produit aucune erreur — l'app reste simplement en clair pour toujours — donc `apps/mobile/src/theme/theme-css.test.ts` compile la vraie config et vérifie que les deux schémas arrivent bien au runtime.
- **Les valeurs peuvent diverger sans que le vocabulaire diverge.** `apps/mobile` redéclare les mêmes variables `--cm-*` avec la palette de sa maquette ([ADR 0008](0008-mobile-owns-its-palette.md)), et aucun écran n'a eu à changer pour ça — c'est exactement ce que cette indirection devait rendre possible.
- **La variante `dark:` reste disponible** mais n'est utilisée nulle part : les variables suffisent. Les deux apps la câblent quand même sur la classe (et non sur `prefers-color-scheme`), pour qu'un futur `dark:` respecte le choix manuel au lieu de le contredire.
- **Le miroir CommonJS grossit.** `tailwind-preset.cjs` recopie maintenant aussi la table sémantique ; `packages/design-tokens/src/tailwind-preset.test.ts` compare les deux et échoue en cas de dérive, ce que le README ne faisait que demander poliment.
- **`userInterfaceStyle` d'Expo passe à `automatic`.** Il était sur `light`, ce qui aurait empêché le système de rapporter un thème sombre.
- Les quelques props React Native qui prennent une couleur et pas une classe (en-tête de la stack, `placeholderTextColor`, `ActivityIndicator`) passent par `useThemeColors()`, qui résout les mêmes tokens en JavaScript.
