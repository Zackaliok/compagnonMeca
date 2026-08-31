# @compagnon-meca/domain

Logique métier partagée entre `apps/web` et `apps/mobile` : entités, schémas de validation, interfaces de repository, logique pure. Aucune dépendance à React, à Dexie ou à Drizzle — ce package ne sait rien du stockage ni de l'UI.

```
src/
├── entities/       Types (Vehicle, MaintenanceRecord, MaintenanceReminder, TechnicalInspection, Trip, BluetoothDeviceLink, Attachment, VehicleType, listes et libellés des informations avancées)
├── schemas/         Schémas zod — source de vérité, les types de entities/ sont dérivés via z.infer
├── repositories/     Interfaces (VehicleRepository, MaintenanceRecordRepository, MaintenanceReminderRepository, TechnicalInspectionRepository, TripRepository, BluetoothDeviceLinkRepository, AttachmentStorage)
├── logic/            Fonctions pures (génération d'id, dates, formatage, agrégats sur l'historique)
├── maintenance/       Moteur de planification : catalogue d'intervalles, projections, glissement hebdomadaire, calendrier, score santé
├── inspections/       Contrôle technique : véhicules concernés, périodicités proposées, statut réglementaire, tri et regroupement des défaillances
├── mileage/           Relevé du compteur : plancher à respecter, estimation du jour, incréments par type de véhicule
├── tracking/          Comptage automatique : mesure d'un segment GPS, session de trajet, attribution à un véhicule, application au compteur
├── backup/            Sauvegarde JSON versionnée et carnet CSV
├── attachments/        Règles sur les pièces jointes (un PDF au plus par type — facture, procès-verbal —, nettoyage des octets orphelins)
└── testing/            Fakes en mémoire + suite de tests "contract" (voir plus bas)
```

Voir [docs/architecture/trip-tracking.md](../../docs/architecture/trip-tracking.md) pour le comptage automatique des kilomètres, [docs/architecture/domain-model.md](../../docs/architecture/domain-model.md) pour le schéma des entités, [docs/architecture/maintenance-planning.md](../../docs/architecture/maintenance-planning.md) pour le moteur de planification, et [docs/architecture/data-layer.md](../../docs/architecture/data-layer.md) pour comment les interfaces de repository sont consommées.

## Ajouter une entité

1. Définir le schéma zod dans `schemas/` (le type s'obtient via `z.infer`).
2. Exporter le type dans `entities/`.
3. Si l'entité a besoin d'être stockée : ajouter l'interface repository correspondante dans `repositories/`, l'implémentation Dexie dans `apps/web/src/data/`, l'implémentation Drizzle (schéma + repository) dans `apps/mobile/src/data/`.
4. Écrire les cas de test dans `testing/repository-contract.ts` (une fonction `runXxxRepositoryContractTests`) et l'exécuter depuis les deux apps contre leur implémentation réelle, en plus d'un fake en mémoire ici.

## Sous-chemin `/testing`

Les fakes en mémoire et la suite "contract" sont exportés séparément (`@compagnon-meca/domain/testing`) et ne font pas partie de l'API publique consommée par l'UI — ce sont des utilitaires de test uniquement.

## Tests

```bash
pnpm --filter @compagnon-meca/domain test
```
