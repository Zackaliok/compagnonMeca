# La couche de données et sa couture vers un futur backend

Voir [ADR 0003](../adr/0003-local-first-repository-pattern.md) et [ADR 0004](../adr/0004-web-dexie-mobile-drizzle-data-layer.md) pour le raisonnement derrière ces choix. Ce document décrit la structure concrète.

## Vue en couches

Aucun composant ni hook UI n'importe jamais Dexie ou Drizzle directement — seulement les interfaces `VehicleRepository` / `MaintenanceRecordRepository` / `MaintenanceReminderRepository` / `TechnicalInspectionRepository` / `AttachmentStorage` de `packages/domain`. C'est cette indirection qui permettra de brancher un backend plus tard sans toucher à l'UI.

Une exception, et une seule : la file de notifications du web est une table Dexie (`notificationQueue`, version 4 du schéma) lue par `WebNotificationScheduler` via `useDb()`. Ce n'est pas une donnée de la flotte mais un cache de ce que le navigateur doit afficher et quand, reconstruit à chaque lancement — d'où un `NotificationScheduler` plutôt qu'un repository, et une exposition à part du contexte pour que l'UI ne puisse toujours pas atteindre Dexie par mégarde. Voir [notifications.md](notifications.md).

```mermaid
flowchart TB
    subgraph UI["Composants UI (apps/web ou apps/mobile)"]
        Screen["Écrans / composants<br/>(VehicleForm, MaintenanceList...)"]
    end

    subgraph Hooks["Hooks TanStack Query"]
        QueryHooks["useVehicles, useVehicle,<br/>useCreateVehicle, useMaintenanceRecords..."]
    end

    subgraph Domain["packages/domain (partagé)"]
        Interfaces["Interfaces repository<br/>VehicleRepository<br/>MaintenanceRecordRepository<br/>MaintenanceReminderRepository<br/>TechnicalInspectionRepository<br/>AttachmentStorage"]
    end

    subgraph WebImpl["apps/web/src/data (implémentation web)"]
        Dexie["DexieVehicleRepository<br/>DexieMaintenanceRecordRepository<br/>DexieMaintenanceReminderRepository<br/>DexieTechnicalInspectionRepository<br/>DexieAttachmentStorage"]
        IndexedDB[("IndexedDB<br/>(navigateur)")]
    end

    subgraph MobileImpl["apps/mobile/src/data (implémentation mobile)"]
        Drizzle["DrizzleVehicleRepository<br/>DrizzleMaintenanceRecordRepository<br/>DrizzleMaintenanceReminderRepository<br/>DrizzleTechnicalInspectionRepository<br/>FileSystemAttachmentStorage"]
        SQLite[("SQLite<br/>(expo-sqlite, JSI natif)")]
    end

    subgraph Future["Pas encore construit — juste la couture prête"]
        Remote["RemoteVehicleRepository<br/>(implémente la même interface)"]
        API[("API backend")]
    end

    Screen --> QueryHooks --> Interfaces
    Interfaces -.implémentée par.-> Dexie
    Interfaces -.implémentée par.-> Drizzle
    Interfaces -.pourrait être implémentée par.-> Remote
    Dexie --> IndexedDB
    Drizzle --> SQLite
    Remote -.-> API

    style Future stroke-dasharray: 5 5
    style Remote stroke-dasharray: 5 5
    style API stroke-dasharray: 5 5
```

Le jour où un backend existe : écrire `RemoteVehicleRepository implements VehicleRepository` dans un nouveau package (ex. `packages/data-remote`), puis changer une seule ligne — celle qui instancie le repository dans `RepositoryProvider` (`apps/web/src/data/repository-context.tsx` et l'équivalent mobile). Aucun hook, composant ou écran n'a besoin d'être modifié, puisqu'ils ne connaissent que l'interface.

Pour une synchronisation multi-appareils plus tard, une option est un repository "décorateur" (`SyncingVehicleRepository`) qui enveloppe le repository local et le distant sans changer l'interface exposée à l'UI.

## Exemple : créer un véhicule

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant F as VehicleForm
    participant H as useCreateVehicle (hook)
    participant R as VehicleRepository (interface)
    participant I as DexieVehicleRepository / DrizzleVehicleRepository
    participant S as IndexedDB / SQLite

    U->>F: remplit le formulaire, valide
    F->>F: validation zod (vehicleInputSchema)
    F->>H: mutateAsync(input)
    H->>R: create(input)
    R->>I: (implémentation concrète)
    I->>I: génère un id (nanoid) + timestamps
    I->>S: écrit la ligne
    S-->>I: ok
    I-->>H: Vehicle créé
    H->>H: invalide le cache TanStack Query
    H-->>F: résultat
    F->>U: redirige vers la fiche véhicule
```

## Pourquoi TanStack Query même sans backend distant

Toutes les données sont locales en v1, mais TanStack Query reste utile : cache/invalidation cohérents, gestion uniforme du chargement/erreur, mutations optimistes. Surtout, la frontière `queryFn`/`mutationFn` est exactement l'endroit où un futur appel réseau remplacerait un appel au repository local — sans restructurer l'UI.

## Où regarder le code

| Concept                                                                           | Web                                                                                                                                                                      | Mobile                                                   |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| Interfaces (partagées)                                                            | `packages/domain/src/repositories/*.ts`                                                                                                                                  | idem                                                     |
| Instanciation                                                                     | `apps/web/src/data/repository-context.tsx`                                                                                                                               | `apps/mobile/src/data/repository-context.tsx`            |
| Implémentation entités                                                            | `apps/web/src/data/dexie-*.ts`                                                                                                                                           | `apps/mobile/src/data/drizzle-*.ts`                      |
| Implémentation pièces jointes                                                     | `apps/web/src/data/dexie-attachment-storage.ts`                                                                                                                          | `apps/mobile/src/data/file-system-attachment-storage.ts` |
| Tests "contract" (garantissent que les deux implémentations se comportent pareil) | `packages/domain/src/testing/repository-contract.ts`, exécutés par `apps/web/src/data/dexie-repositories.test.ts` et `apps/mobile/src/data/drizzle-repositories.test.ts` |                                                          |
