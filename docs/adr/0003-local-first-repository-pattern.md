# 0003 — Local-first avec pattern repository comme couture vers un futur backend

## Statut

Accepté

## Contexte

La v1 n'a pas de backend : pas de compte, pas de synchronisation entre appareils. Les données vivent uniquement sur l'appareil de l'utilisateur (IndexedDB sur le web, SQLite sur mobile). Il est cependant prévisible qu'un backend (et une synchronisation multi-appareils) arrive un jour — l'architecture ne doit pas rendre cette évolution douloureuse, sans pour autant construire ce backend maintenant.

## Décision

Toute la logique UI dépend uniquement des interfaces définies dans `packages/domain/src/repositories/` (`VehicleRepository`, `MaintenanceRecordRepository`, `AttachmentStorage`), jamais directement de Dexie ou Drizzle. Chaque app instancie sa propre implémentation concrète (voir [0004](0004-web-dexie-mobile-drizzle-data-layer.md)) à un seul endroit :

- web : `apps/web/src/data/repository-context.tsx`
- mobile : `apps/mobile/src/data/repository-context.tsx`

Les identifiants sont des UUID (générés côté client via `nanoid`, voir `packages/domain/src/logic/id.ts`) plutôt que des entiers auto-incrémentés, dès la v1 — même sans backend. Des ID auto-incrémentés entrent en collision entre appareils dès qu'une synchronisation existe ; les UUID n'ont jamais besoin d'être renumérotés plus tard.

## Conséquences

- Le jour où un backend arrive : écrire une implémentation `RemoteVehicleRepository implements VehicleRepository` (ou un décorateur `SyncingVehicleRepository` combinant local + distant), puis changer l'unique ligne d'instanciation dans le provider de chaque app. Aucun composant, hook ou écran n'a besoin d'être touché.
- Voir [docs/architecture/data-layer.md](../architecture/data-layer.md) pour le schéma complet de cette couture.
- Aucune sauvegarde cloud en v1 : vider le stockage du navigateur ou désinstaller l'app mobile perd l'historique. Un export/import JSON est envisagé comme filet de sécurité (Phase 5) mais n'est pas une synchronisation.
