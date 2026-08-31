# Modèle de domaine

Défini dans `packages/domain/src/entities/` (types) et `packages/domain/src/schemas/` (validation zod — source de vérité : les types sont dérivés des schémas via `z.infer`, pas l'inverse).

```mermaid
erDiagram
    Vehicle ||--o{ MaintenanceRecord : "a un historique de"
    Vehicle ||--o{ MaintenanceReminder : "a des entretiens à venir"
    Vehicle ||--o{ TechnicalInspection : "a passé (auto/moto)"
    MaintenanceReminder }o--o| MaintenanceRecord : "projeté depuis / validé par"
    MaintenanceRecord ||--o{ Attachment : "peut avoir des"
    TechnicalInspection ||--o{ InspectionDefect : "relève"
    TechnicalInspection ||--o| Attachment : "peut avoir un PV"
    Vehicle ||--o| Attachment : "peut avoir une photo"
    Vehicle ||--o{ Trip : "a parcouru"
    BluetoothDeviceLink }o--o{ Vehicle : "désigne (1..n)"
    BluetoothDeviceLink ||--o{ Trip : "a déclenché"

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
        string engine "optionnel, texte libre : 645 cm³ · V-twin"
        string oilGrade "optionnel : 10W40"
        string insuranceUntil "optionnel, AAAA-MM-JJ"
        string[] disabledRuleKeys "règles de suggestion coupées pour ce véhicule"
        string engineType "optionnel : thermique | hybride | électrique | musculaire..."
        string drivetrain "optionnel : traction | propulsion | intégrale | 4x4"
        string fuel "optionnel : essence | gazole | E85 | mélange 2 temps..."
        string engineCycle "optionnel : 2 temps | 4 temps"
        int cylinders "optionnel"
        number powerKw "optionnel, kW comme la carte grise (P.2)"
        number torqueNm "optionnel, N·m"
        string gearbox "optionnel : manuelle | automatique | séquentielle..."
        int doors "optionnel, voitures uniquement"
        int seats "optionnel"
        number wheelDiameterIn "optionnel, diamètre des jantes en pouces"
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

    MaintenanceReminder {
        string id PK "uuid (nanoid)"
        string vehicleId FK
        string kind "scheduled (date choisie) | milestone (jalon projeté)"
        string status "pending | done | dismissed"
        string title
        string description "optionnel : pourquoi cette date"
        string dueDate "AAAA-MM-JJ, exacte ou approximative"
        number dueMileage "optionnel"
        string ruleKey "jalon uniquement : la règle du catalogue"
        string anchorRecordId FK "jalon : le record d'où il est projeté"
        int postponedCount "semaines de glissement = rappels envoyés"
        string lastRemindedAt "optionnel"
        string completedAt "optionnel"
        string completedRecordId FK "optionnel"
        string createdAt
        string updatedAt
    }

    TechnicalInspection {
        string id PK "uuid (nanoid)"
        string vehicleId FK "voiture ou moto uniquement"
        string date "AAAA-MM-JJ"
        string kind "periodic | counter-visit | voluntary"
        string result "pass (A) | major-failure (S) | critical-failure (R)"
        number mileage "kilométrage relevé au contrôle"
        string centerName "optionnel : le centre agréé"
        string reportNumber "optionnel : le n° du procès-verbal"
        number cost "optionnel"
        string validUntil "optionnel, AAAA-MM-JJ : jusqu'à quand le véhicule est en règle"
        string counterVisitBefore "optionnel, AAAA-MM-JJ : date limite après un refus"
        string notes "optionnel : les observations du contrôleur"
        string createdAt
        string updatedAt
    }

    InspectionDefect {
        string id PK "uuid (nanoid)"
        string category "identification | braking | steering | visibility | lighting | axles-wheels-tyres | chassis | equipment | nuisances | other"
        string severity "minor | major | critical"
        string label "texte libre : le libellé du PV"
        string code "optionnel : le code de la nomenclature, 5.2.3.a.1"
        string notes "optionnel"
        bool repaired "réparée depuis"
    }

    BluetoothDeviceLink {
        string id PK "uuid (nanoid)"
        string address "adresse MAC (Android) ou UUID (iOS), normalisée"
        string name "optionnel : Cardo PACKTALK, Autoradio Clio"
        string[] vehicleIds "1..n — plusieurs pour un intercom qui passe d'une moto à l'autre"
        bool autoTrack "une connexion ouvre-t-elle un trajet ?"
        string lastSeenAt "optionnel : dernière connexion vue"
        string createdAt
        string updatedAt
    }

    Trip {
        string id PK "uuid (nanoid)"
        string deviceAddress "l'appareil qui a ouvert le trajet"
        string deviceName "optionnel : son nom au moment du trajet"
        string vehicleId FK "NULL tant que la question n'est pas tranchée"
        string[] candidateVehicleIds "les véhicules proposés, gelés à la fermeture"
        string startedAt "connexion"
        string endedAt "optionnel : déconnexion"
        number distanceKm "mesuré au GPS, points aberrants écartés"
        string status "active | pending | attributed | discarded"
        string source "bluetooth | manual"
        number appliedMileage "optionnel : le compteur atteint — garde-fou anti-double-comptage"
        string attributedAt "optionnel"
        string notes "optionnel"
        string createdAt
        string updatedAt
    }

    Attachment {
        string id PK "uuid (nanoid)"
        string uri "référence opaque : Blob (web) ou fichier (mobile)"
        string kind "photo | invoice | inspection-report"
        string fileName "optionnel : le nom d'origine du fichier"
        string createdAt
    }
```

## Notes de lecture

- **UUID plutôt qu'auto-incrément** : les identifiants sont générés côté client (`nanoid`, voir `packages/domain/src/logic/id.ts`) dès la v1, même sans backend. Un ID auto-incrémenté entre en collision dès qu'une synchronisation multi-appareils existe ; un UUID n'a jamais besoin d'être renuméroté. Voir [ADR 0003](../adr/0003-local-first-repository-pattern.md).
- **`title` en texte libre** sur `MaintenanceRecord` plutôt qu'une énumération fermée : la variété réelle des interventions mécaniques (vidange, plaquettes avant, changement de chaîne, révision des 20 000 km...) est trop large pour être figée en v1.
- **`Attachment` n'est pas une vraie table dans le stockage** : c'est une abstraction du domaine. Chaque plateforme la représente différemment — voir [docs/architecture/data-layer.md](data-layer.md#où-regarder-le-code) : web stocke le `Blob` dans une table Dexie dédiée, mobile stocke un fichier via `expo-file-system` et ne garde que le chemin. `photoUri` sur `Vehicle` et les pièces jointes d'un `MaintenanceRecord` sont juste des références (`uri`) vers ce stockage, résolues via l'interface `AttachmentStorage`.
- **Une facture au maximum par entretien** : `attachments` est un tableau, mais la règle « au plus un `kind: 'invoice'` » est portée par le domaine (`packages/domain/src/attachments/invoice.ts`) et non par le type. Le garage remet un document par intervention ; laisser l'utilisateur en empiler trois ne ferait que créer la question « laquelle est la bonne ? ». Joindre une facture remplace la précédente, et les octets remplacés sont supprimés à l'enregistrement de la fiche — pas au moment du choix du fichier, sinon abandonner le formulaire casserait le lien de la facture déjà en place.
- **Les factures et les procès-verbaux ne sortent pas de l'appareil** : ni dans la sauvegarde JSON, ni dans le carnet CSV — voir [backup-and-export.md](backup-and-export.md#et-les-factures-). Les défaillances, elles, sont des données du domaine : elles partent dans les deux.
- **`TechnicalInspection` n'existe que pour les voitures et les motos** : `supportsTechnicalInspection` (`packages/domain/src/inspections/eligibility.ts`) est la seule autorité sur la question, et les deux applications s'y réfèrent plutôt que de tester `type === 'car'` chacune de leur côté. Le schéma, lui, ne peut pas l'imposer — il ne voit qu'un `vehicleId`. Voir [ADR 0013](../adr/0013-controle-technique-entite-dediee.md).
- **`InspectionDefect` est intégré au contrôle, pas stocké à part** : une défaillance n'a aucune existence hors du procès-verbal qui l'a relevée, n'est jamais interrogée pour elle-même, et se compte en unités par contrôle. Web la sérialise dans la ligne Dexie, mobile dans une colonne JSON — comme les pièces jointes, et pour les mêmes raisons.
- **`label` en texte libre sur une défaillance**, avec `code` à côté : la nomenclature officielle compte plusieurs centaines d'entrées et change avec la réglementation. La recopier serait la figer, et une liste déroulante incomplète oblige à choisir « autre » pour la moitié des cas. `category` et `severity`, elles, sont fermées : ce sont elles qui décident de ce que l'application affiche.
- **`repaired` garde la défaillance plutôt que de l'effacer** : le PV ne se réécrit pas, et savoir qu'un pneu a été changé après un refus vaut mieux que de ne plus rien savoir du refus.
- **`validUntil` et `counterVisitBefore` sont saisis, pas calculés** : `suggestValidUntil` propose une date d'après la périodicité du type de véhicule (24 mois pour une voiture, 36 pour une moto) mais le formulaire ne la remplit que si l'utilisateur la demande. Un véhicule de collection, un utilitaire ou un PV étranger suivent d'autres règles, et c'est le document qui fait foi.
- **`Trip.vehicleId` est le seul champ nullable de tout le modèle** : un trajet existe avant qu'on sache à qui il revient. C'est exactement le cas que le comptage automatique doit traiter — un intercom qui équipe deux motos ne désigne rien tout seul — et le rendre obligatoire reviendrait à devoir deviner. Voir [ADR 0015](../adr/0015-comptage-automatique-des-kilometres-par-bluetooth.md) et [trip-tracking.md](trip-tracking.md).
- **`candidateVehicleIds` est recopié, pas relu** : ce que l'application a demandé doit rester ce qu'elle demandait, même si l'utilisateur lie une troisième moto à son intercom entre-temps. À l'affichage, la liste est recroisée avec la flotte réelle (`resolveCandidates`) pour ne jamais proposer un véhicule vendu depuis.
- **`appliedMileage` est le garde-fou du compteur** : c'est lui, et non l'ordre des écritures, qui empêche un trajet d'être compté deux fois. Un trajet qui le porte ne sera jamais rejoué, quoi qu'il arrive ensuite à son statut — d'où sa présence dans la sauvegarde.
- **`registration` (immatriculation) est optionnel** : les vélos et autres véhicules non motorisés n'en ont pas.
- **Les informations avancées sont plates, fermées et facultatives** : onze champs optionnels (`engineType` → `wheelDiameterIn`) portés directement par `Vehicle` plutôt que par un sous-objet, avec des listes fermées pour tout ce qui s'énumère. Les formulaires les replient par défaut et n'en affichent que ce qui a du sens pour le véhicule en cours — `isTechFieldRelevant` (`packages/domain/src/entities/vehicle-tech.ts`) décide, à partir du type et du type de moteur. Le schéma, lui, ne valide pas cette pertinence : un champ devenu hors sujet est masqué, pas effacé. Voir [ADR 0012](../adr/0012-informations-avancees-optionnelles.md).
- **`MaintenanceReminder` porte deux comportements sous un seul type** : une date choisie par l'utilisateur ne bouge jamais, un jalon projeté glisse d'une semaine à chaque rappel non validé. `kind` est ce qui les sépare, et le reste des champs (`ruleKey`, `anchorRecordId`, `postponedCount`) n'a de sens que pour le second. Voir [ADR 0007](../adr/0007-maintenance-milestones-vs-planned-entretiens.md) et [maintenance-planning.md](maintenance-planning.md).
- **`anchorRecordId` n'est pas une clé étrangère contrainte** : c'est un témoin. Le moteur compare l'ancre stockée à celle que le calcul produit aujourd'hui ; si elles diffèrent, l'entretien a été fait depuis et le jalon a fini son travail. Un record supprimé fait donc simplement repartir la projection, sans laisser de référence pendante à nettoyer.
- **`engine` et `oilGrade` sont du texte libre**, pour la même raison que `title` sur un entretien : « 645 cm³ · V-twin », « 2.0 HDi » et « moyeu Nexus 8v » sont tous des réponses légitimes, et aucune forme fermée ne couvre une flotte qui mélange voitures, motos et vélos.
- **`make` et `model` restent des `string` libres**, malgré le catalogue de marques et modèles (`packages/domain/src/catalog/`). Le catalogue ne vit que dans l'UI, où il alimente des suggestions : le domaine ne connaît aucune énumération de marques, et un véhicule hors catalogue s'enregistre exactement comme les autres. Voir [ADR 0010](../adr/0010-catalogue-marques-modeles-statique.md).
- **`disabledRuleKeys` coupe une règle de suggestion pour ce véhicule** — un vélo à courroie n'a pas de chaîne à graisser, et se l'entendre rappeler chaque semaine est la meilleure façon de désapprendre à lire les rappels. C'est différent d'ignorer un jalon : ignorer refuse une occurrence et laisse passer la suivante une fois l'entretien enregistré, ceci refuse la règle jusqu'à nouvel ordre. L'écran d'ajout de véhicule ([mobile](../../apps/mobile/README.md)) les présente à la création, avec leurs vrais intervalles.
- **Un jalon validé n'est pas conservé** : c'est le `MaintenanceRecord` créé qui devient l'historique, et garder les deux ferait compter deux fois le même entretien dans le calendrier.
