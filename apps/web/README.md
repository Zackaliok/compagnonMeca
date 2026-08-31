# apps/web

Application web compagnonMeca (Next.js, App Router, TypeScript).

Se lance depuis la racine du monorepo :

```bash
pnpm dev:web
```

## Points spécifiques à cette app

- **Identité visuelle** : l'app suit la maquette `CompagnonMecaWeb.dc.html` — neutres chauds, accent orange, chiffres en monospace, grands rayons. Les _valeurs_ viennent de `packages/design-tokens`, partagées avec le mobile depuis que le web a adopté la même identité ; seules les polices sont propres au web (Space Grotesk pour les titres, Manrope pour le texte, JetBrains Mono pour tous les chiffres, chargées par `next/font` et exposées en `font-display` / `font-sans` / `font-mono`). Voir [ADR 0009](../../docs/adr/0009-web-adopts-the-maquette.md), qui dit aussi ce que la maquette montre et que l'application ne fabrique pas (compte nommé, alertes e-mail, export PDF).
- **Cadre** : `src/components/AppShell.tsx` pose la barre latérale (navigation, véhicules avec leur score, résumé de la flotte) et la colonne de contenu ; chaque écran dessine son propre en-tête via `src/components/Page.tsx`, qui y ajoute la recherche, la cloche des rappels et l'action principale. Sous `lg`, la barre latérale se replie en une rangée de liens.
- **Écrans** : tableau de bord, garage (`/vehicles`), agenda (`/calendrier`), journal (`/journal`), rappels (`/rappels`), réglages (`/sauvegarde`). Une voiture ou une moto ajoute à sa fiche les écrans de contrôle technique (`/vehicles/[id]/controle-technique`) : statut réglementaire, historique des visites avec leurs défaillances, saisie et modification. L'agenda porte la grille du mois et ce qui reste à faire ; le journal porte tout l'historique de la flotte, filtrable par véhicule et cherchable — la recherche de l'en-tête y atterrit, avec sa requête dans l'URL.
- **Dessin** : les jauges de score sont des `conic-gradient` (`src/components/ui/ScoreDial.tsx`) et les silhouettes de véhicules des blocs positionnés sur une scène de 380 × 182 mise à l'échelle (`src/components/ui/VehicleSilhouette.tsx`). Une silhouette sert de portrait tant qu'un véhicule n'a pas de photo.
- **Notifications** : `src/notifications/`. Le navigateur ne sait pas garder une notification programmée — l'API Notification Triggers n'a jamais été publiée et un service worker ne se réveille pas sur une minuterie — donc la file est la nôtre : une table Dexie (`notificationQueue`, version 4 du schéma), que `NotificationRunner` vide tant qu'un onglet tourne. L'affichage passe par `registration.showNotification()` et non par `new Notification()`, qui meurt avec l'onglet et est déprécié sur Android. `public/sw.js` ne fait que deux choses — ramener l'utilisateur là où pointait la notification en réutilisant l'onglet déjà ouvert, et afficher un `push` — et n'intercepte volontairement aucun `fetch` : il n'y a pas de cache hors-ligne ici, donc rien qui puisse devenir périmé après un déploiement. Il est servi sans cache HTTP (en-têtes dans `next.config.ts`). Un rappel tombé machine éteinte est rattrapé à l'ouverture, dans les douze heures. Voir [ADR 0014](../../docs/adr/0014-notifications-systeme-locales-et-generiques.md) et [docs/architecture/notifications.md](../../docs/architecture/notifications.md).
- **Thème** : la variante `dark` de Tailwind est câblée sur une classe `dark` posée sur `<html>` (`@custom-variant` dans `src/app/globals.css`), pas sur `prefers-color-scheme` — c'est ce qui permet au choix manuel de battre le réglage de l'appareil. Un script inline dans le `<head>` applique la classe avant le premier rendu ; la préférence est ensuite lue via `useSyncExternalStore` plutôt que dupliquée dans un state React. Voir [ADR 0006](../../docs/adr/0006-theme-semantic-color-tokens.md).

Documentation complète (architecture, data layer, etc.) : voir [../../docs](../../docs) et le [README racine](../../README.md).
