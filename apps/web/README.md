# apps/web

Application web compagnonMeca (Next.js, App Router, TypeScript).

Se lance depuis la racine du monorepo :

```bash
pnpm dev:web
```

## Points spécifiques à cette app

- **Identité visuelle** : l'app suit la maquette `CompagnonMecaWeb.dc.html` — neutres chauds, accent orange, chiffres en monospace, grands rayons. Les _valeurs_ viennent de `packages/design-tokens`, partagées avec le mobile depuis que le web a adopté la même identité ; seules les polices sont propres au web (Space Grotesk pour les titres, Manrope pour le texte, JetBrains Mono pour tous les chiffres, chargées par `next/font` et exposées en `font-display` / `font-sans` / `font-mono`). Voir [ADR 0009](../../docs/adr/0009-web-adopts-the-maquette.md), qui dit aussi ce que la maquette montre et que l'application ne fabrique pas (compte nommé, alertes e-mail, export PDF).
- **Cadre** : `src/components/AppShell.tsx` pose la barre latérale (navigation, véhicules avec leur score, résumé de la flotte) et la colonne de contenu ; chaque écran dessine son propre en-tête via `src/components/Page.tsx`, qui y ajoute la recherche, la cloche des rappels et l'action principale. Sous `lg`, la barre latérale se replie en une rangée de liens.
- **Écrans** : tableau de bord, garage (`/vehicles`), agenda (`/calendrier`), journal (`/journal`), trajets (`/trajets`), appareils Bluetooth (`/appareils`), rappels (`/rappels`), réglages (`/sauvegarde`). Une voiture ou une moto ajoute à sa fiche les écrans de contrôle technique (`/vehicles/[id]/controle-technique`) : statut réglementaire, historique des visites avec leurs défaillances, saisie et modification. L'agenda porte la grille du mois et ce qui reste à faire ; le journal porte tout l'historique de la flotte, filtrable par véhicule et cherchable — la recherche de l'en-tête y atterrit, avec sa requête dans l'URL.
- **Trajets** : `/trajets` relit les trajets mesurés par le mobile et répond aux questions restées en attente (« quel véhicule avez-vous utilisé ? ») ; `/appareils` lie un appareil Bluetooth à un ou plusieurs véhicules. La **mesure** n'a pas lieu ici : le navigateur ne voit pas l'autoradio du téléphone, et une page ouverte n'accompagne personne en moto. Voir [ADR 0015](../../docs/adr/0015-comptage-automatique-des-kilometres-par-bluetooth.md).
- **Dessin** : les jauges de score sont des `conic-gradient` (`src/components/ui/ScoreDial.tsx`) et les silhouettes de véhicules des blocs positionnés sur une scène de 380 × 182 mise à l'échelle (`src/components/ui/VehicleSilhouette.tsx`). Une silhouette sert de portrait tant qu'un véhicule n'a pas de photo.
- **Thème** : la variante `dark` de Tailwind est câblée sur une classe `dark` posée sur `<html>` (`@custom-variant` dans `src/app/globals.css`), pas sur `prefers-color-scheme` — c'est ce qui permet au choix manuel de battre le réglage de l'appareil. Un script inline dans le `<head>` applique la classe avant le premier rendu ; la préférence est ensuite lue via `useSyncExternalStore` plutôt que dupliquée dans un state React. Voir [ADR 0006](../../docs/adr/0006-theme-semantic-color-tokens.md).

Documentation complète (architecture, data layer, etc.) : voir [../../docs](../../docs) et le [README racine](../../README.md).
