# @compagnon-meca/design-tokens

Couleurs, espacements et typographie partagés entre `apps/web` et `apps/mobile`, pour que les deux UI restent visuellement cohérentes sans partager de composants (voir [ADR 0002](../../docs/adr/0002-two-separate-frontends.md)).

```
src/
├── colors.ts            Palette brute (les rampes primary/neutral/success…)
├── semantic-colors.ts    À quoi sert chaque couleur, en clair et en sombre
├── theme-preference.ts    Le choix de thème de l'utilisateur (type + clé de stockage)
├── spacing.ts
├── typography.ts
└── tailwind-preset.ts    Regroupe le tout en preset Tailwind (v3/v4 classique), consommé par apps/web
tailwind-preset.cjs         Miroir CommonJS du preset, pour apps/mobile (voir plus bas)
```

## Couleurs sémantiques plutôt que nuances brutes

Les écrans n'écrivent jamais `bg-white` ou `text-neutral-500`, mais `bg-surface` et `text-foreground-subtle`. Chaque token sémantique existe en deux valeurs (`semanticColors.light` / `semanticColors.dark`) ; le preset les déclare comme variables CSS `--cm-*` sur `:root` et `.dark:root`, si bien qu'**une seule classe suffit pour les deux thèmes** — c'est la variable qui change, pas la classe.

Le sombre n'est pas le clair inversé : un accent passe en plus _clair_ (primary-400 et non 600) pour rester lisible sur fond sombre, et `on-accent` bascule vers du presque-noir puisqu'il se pose maintenant sur un bleu clair.

Pour les rares endroits qui prennent une couleur et pas une classe (en-tête de navigation, `placeholderTextColor` d'un `TextInput`), `apps/mobile` résout les tokens via `useThemeColors()`.

## `darkMode` n'est pas dans le preset

Tailwind v3 ignore le `darkMode` d'un preset quand il résout la config, et `apps/web` est en v4 où la variante se déclare en CSS. Chaque app le dit donc chez elle : `darkMode: 'class'` dans [apps/mobile/tailwind.config.js](../../apps/mobile/tailwind.config.js), `@custom-variant dark` dans [apps/web/src/app/globals.css](../../apps/web/src/app/globals.css).

## Deux points d'entrée pour le même contenu

- `apps/web` charge `tailwind-preset.ts` normalement (Next.js sait résoudre du TypeScript dans sa config Tailwind).
- `apps/mobile` (NativeWind) charge `tailwind-preset.cjs` : le plugin Metro de NativeWind exécute `tailwind.config.js` avec un `require()` Node brut, sans loader TypeScript dans la boucle. `tailwind-preset.cjs` est donc un miroir CommonJS, tenu à jour manuellement.

Si vous changez une valeur dans `colors.ts`, `semantic-colors.ts`, `spacing.ts` ou `typography.ts`, reportez le changement dans `tailwind-preset.cjs`. `src/tailwind-preset.test.ts` compare les deux et fait échouer `pnpm test` en cas d'oubli.

## Utilisation

```ts
import { colors, semanticColors, spacing, fontSizes } from '@compagnon-meca/design-tokens';
```
