# @compagnon-meca/design-tokens

Couleurs, espacements et typographie partagés entre `apps/web` et `apps/mobile`, pour que les deux UI restent visuellement cohérentes sans partager de composants (voir [ADR 0002](../../docs/adr/0002-two-separate-frontends.md)).

```
src/
├── colors.ts
├── spacing.ts
├── typography.ts
└── tailwind-preset.ts    Regroupe les trois en preset Tailwind (v3/v4 classique), consommé par apps/web
tailwind-preset.cjs         Miroir CommonJS du preset, pour apps/mobile (voir plus bas)
```

## Deux points d'entrée pour le même contenu

- `apps/web` charge `tailwind-preset.ts` normalement (Next.js sait résoudre du TypeScript dans sa config Tailwind).
- `apps/mobile` (NativeWind) charge `tailwind-preset.cjs` : le plugin Metro de NativeWind exécute `tailwind.config.js` avec un `require()` Node brut, sans loader TypeScript dans la boucle. `tailwind-preset.cjs` est donc un miroir CommonJS, tenu à jour manuellement — fichier volontairement petit et peu changeant.

Si vous changez une valeur dans `colors.ts`, `spacing.ts` ou `typography.ts`, reportez le changement dans `tailwind-preset.cjs`.

## Utilisation

```ts
import { colors, spacing, fontSizes } from '@compagnon-meca/design-tokens';
```
