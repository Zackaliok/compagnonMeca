# Modèle de domaine

Défini dans `packages/domain/src/entities/` (types) et `packages/domain/src/schemas/` (validation zod — source de vérité : les types sont dérivés des schémas via `z.infer`, pas l'inverse).

```mermaid
erDiagram
    Vehicle ||--o{ MaintenanceRecord : "a un historique de"
    MaintenanceRecord ||--o{ Attachment : "peut avoir des"
    Vehicle ||--o| Attachment : "peut avoir une photo"

    Vehicle {
        string id PK "uuid (nanoid)"
        string type "car | motorcycle | bicycle | other"
        string make
        string model
        string nickname "optionnel"
        int year "optionnel"
        string registration "optionnel, immatriculation"
        number currentMileage
        string photoUri FK "optionnel, référence vers Attachment"
        string notes "optionnel"
        string createdAt
        string updatedAt
    }

    MaintenanceRecord {
        string id PK "uuid (nanoid)"
        string vehicleId FK
        string date "AAAA-MM-JJ"
        number mileageAtService
        string title "texte libre : vidange, plaquettes..."
        string description "optionnel"
        number cost "optionnel"
        string createdAt
        string updatedAt
    }

    Attachment {
        string id PK "uuid (nanoid)"
        string uri "référence opaque : Blob (web) ou fichier (mobile)"
        string kind "photo | invoice"
        string fileName "optionnel : le nom d'origine du fichier"
        string createdAt
    }
```

## Notes de lecture

- **UUID plutôt qu'auto-incrément** : les identifiants sont générés côté client (`nanoid`, voir `packages/domain/src/logic/id.ts`) dès la v1, même sans backend. Un ID auto-incrémenté entre en collision dès qu'une synchronisation multi-appareils existe ; un UUID n'a jamais besoin d'être renuméroté. Voir [ADR 0003](../adr/0003-local-first-repository-pattern.md).
- **`title` en texte libre** sur `MaintenanceRecord` plutôt qu'une énumération fermée : la variété réelle des interventions mécaniques (vidange, plaquettes avant, changement de chaîne, révision des 20 000 km...) est trop large pour être figée en v1.
- **`Attachment` n'est pas une vraie table dans le stockage** : c'est une abstraction du domaine. Chaque plateforme la représente différemment — voir [docs/architecture/data-layer.md](data-layer.md#où-regarder-le-code) : web stocke le `Blob` dans une table Dexie dédiée, mobile stocke un fichier via `expo-file-system` et ne garde que le chemin. `photoUri` sur `Vehicle` et les pièces jointes d'un `MaintenanceRecord` sont juste des références (`uri`) vers ce stockage, résolues via l'interface `AttachmentStorage`.
- **Une facture au maximum par entretien** : `attachments` est un tableau, mais la règle « au plus un `kind: 'invoice'` » est portée par le domaine (`packages/domain/src/attachments/invoice.ts`) et non par le type. Le garage remet un document par intervention ; laisser l'utilisateur en empiler trois ne ferait que créer la question « laquelle est la bonne ? ». Joindre une facture remplace la précédente, et les octets remplacés sont supprimés à l'enregistrement de la fiche — pas au moment du choix du fichier, sinon abandonner le formulaire casserait le lien de la facture déjà en place.
- **Les factures ne sortent pas de l'appareil** : ni dans la sauvegarde JSON, ni dans le carnet CSV — voir [backup-and-export.md](backup-and-export.md#et-les-factures-).
- **`registration` (immatriculation) est optionnel** : les vélos et autres véhicules non motorisés n'en ont pas.
