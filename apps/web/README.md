# apps/web

Application web compagnonMeca (Next.js, App Router, TypeScript).

Se lance depuis la racine du monorepo :

```bash
pnpm dev:web
```

## Points spécifiques à cette app

- **Thème** : la variante `dark` de Tailwind est câblée sur une classe `dark` posée sur `<html>` (`@custom-variant` dans `src/app/globals.css`), pas sur `prefers-color-scheme` — c'est ce qui permet au choix manuel de battre le réglage de l'appareil. Un script inline dans le `<head>` applique la classe avant le premier rendu ; la préférence est ensuite lue via `useSyncExternalStore` plutôt que dupliquée dans un state React. Voir [ADR 0006](../../docs/adr/0006-theme-semantic-color-tokens.md).

Documentation complète (architecture, data layer, etc.) : voir [../../docs](../../docs) et le [README racine](../../README.md).
