# @compagnon-meca/domain

Logique métier partagée entre `apps/web` et `apps/mobile` : entités, schémas de validation, interfaces de repository, logique pure. Aucune dépendance à React, à Dexie ou à Drizzle — ce package ne sait rien du stockage ni de l'UI.

```
src/
├── entities/       Types (Vehicle, MaintenanceRecord, MaintenanceReminder, TechnicalInspection, Attachment, VehicleType, listes et libellés des informations avancées)
├── schemas/         Schémas zod — source de vérité, les types de entities/ sont dérivés via z.infer
├── repositories/     Interfaces (VehicleRepository, MaintenanceRecordRepository, MaintenanceReminderRepository, TechnicalInspectionRepository, AttachmentStorage)
├── logic/            Fonctions pures (génération d'id, dates, formatage, agrégats sur l'historique)
├── maintenance/       Moteur de planification : catalogue d'intervalles, projections, glissement hebdomadaire, calendrier, score santé
├── inspections/       Contrôle technique : véhicules concernés, périodicités proposées, statut réglementaire, tri et regroupement des défaillances
├── notifications/      Notifications système : catalogue de canaux, sources (le point d'extension), plan et réconciliation idempotente, port `NotificationScheduler`
├── backup/            Sauvegarde JSON versionnée et carnet CSV
├── attachments/        Règles sur les pièces jointes (un PDF au plus par type — facture, procès-verbal —, nettoyage des octets orphelins)
└── testing/            Fakes en mémoire + suite de tests "contract" (voir plus bas)
```

Voir [docs/architecture/domain-model.md](../../docs/architecture/domain-model.md) pour le schéma des entités, [docs/architecture/maintenance-planning.md](../../docs/architecture/maintenance-planning.md) pour le moteur de planification, [docs/architecture/notifications.md](../../docs/architecture/notifications.md) pour les notifications, et [docs/architecture/data-layer.md](../../docs/architecture/data-layer.md) pour comment les interfaces de repository sont consommées.

## Ajouter une entité

1. Définir le schéma zod dans `schemas/` (le type s'obtient via `z.infer`).
2. Exporter le type dans `entities/`.
3. Si l'entité a besoin d'être stockée : ajouter l'interface repository correspondante dans `repositories/`, l'implémentation Dexie dans `apps/web/src/data/`, l'implémentation Drizzle (schéma + repository) dans `apps/mobile/src/data/`.
4. Écrire les cas de test dans `testing/repository-contract.ts` (une fonction `runXxxRepositoryContractTests`) et l'exécuter depuis les deux apps contre leur implémentation réelle, en plus d'un fake en mémoire ici.

## Ajouter un type de notification

1. Écrire une source dans `notifications/sources/` : une fonction pure de la flotte vers une liste d'`AppNotification`, avec `deadlineReminderInstant()` pour la date.
2. L'inscrire dans `DEFAULT_NOTIFICATION_SOURCES` (`notifications/sources/index.ts`).
3. La rattacher à un canal existant, ou en ajouter un dans `notifications/channels.ts` si c'est un nouveau sujet pour l'utilisateur — un canal est ce qu'il allume et éteint.

Il n'y a rien d'autre à toucher : les autorisations, les interrupteurs, la déduplication, le plafond de la file système et l'annulation de ce qui ne s'applique plus sont en aval et ne savent rien des sources. Voir [ADR 0014](../../docs/adr/0014-notifications-systeme-locales-et-generiques.md).

## Sous-chemin `/testing`

Les fakes en mémoire et la suite "contract" sont exportés séparément (`@compagnon-meca/domain/testing`) et ne font pas partie de l'API publique consommée par l'UI — ce sont des utilitaires de test uniquement.

## Tests

```bash
pnpm --filter @compagnon-meca/domain test
```
