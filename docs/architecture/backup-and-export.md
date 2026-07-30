# Sauvegarde, restauration et export

Deux formats, deux usages distincts :

| Format   | Sens                 | Usage                                                                    |
| -------- | -------------------- | ------------------------------------------------------------------------ |
| **JSON** | export **et** import | Sauvegarder / restaurer. Contient tout, photos comprises.                |
| **CSV**  | export uniquement    | Consulter l'historique dans un tableur. Volontairement non réimportable. |

Le CSV est un aplatissement destiné à la lecture humaine : il perd les identifiants, la structure et les photos. En faire un format d'import donnerait l'illusion d'une sauvegarde tout en perdant des données — d'où le choix de ne proposer que le JSON à la restauration.

## Où vit le code

Toute la logique est dans `packages/domain/src/backup/`, partagée par les deux apps. Les apps ne font que les entrées/sorties de fichiers, qui sont spécifiques à la plateforme.

```mermaid
flowchart TB
    subgraph Domain["packages/domain/src/backup (partagé)"]
        Create["createBackup()<br/>assemble le snapshot"]
        Parse["parseBackup()<br/>valide (zod)"]
        Restore["restoreBackup()<br/>remplace tout"]
        Csv["exportMaintenanceCsv()<br/>sérialisation à plat"]
    end

    subgraph Web["apps/web — I/O navigateur"]
        WebOut["Blob + lien de téléchargement"]
        WebIn["input type=file"]
    end

    subgraph Mobile["apps/mobile — I/O appareil"]
        MobOut["expo-file-system<br/>+ expo-sharing"]
        MobIn["expo-document-picker"]
    end

    Create --> WebOut
    Create --> MobOut
    Csv --> WebOut
    Csv --> MobOut
    WebIn --> Parse
    MobIn --> Parse
    Parse --> Restore
```

## Le format JSON

Versionné et auto-identifié (`format` + `version`). L'import **refuse** un fichier qu'il ne reconnaît pas plutôt que de tenter de deviner : une mauvaise interprétation corromprait la seule copie de l'historique de l'utilisateur.

```json
{
  "format": "compagnon-meca-backup",
  "version": 1,
  "exportedAt": "2026-07-29T…",
  "vehicles": [ … ],
  "maintenanceRecords": [ … ],
  "photos": { "<uri d'origine>": { "mimeType": "image/jpeg", "base64": "…" } }
}
```

### Pourquoi les photos sont encodées dans le fichier

Un `photoUri` ne désigne pas la même chose selon la plateforme (une clé de table Dexie sur le web, un chemin de fichier sur mobile) et n'a aucun sens sur un autre appareil. Sans les octets, une restauration rendrait des véhicules aux images cassées.

À la restauration, chaque photo est donc réécrite dans le stockage **local** via `AttachmentStorage`, qui rend un nouvel `uri`, et toutes les références sont réécrites en conséquence. C'est le rôle de la table de correspondance dans `restore-backup.ts`.

Conséquence assumée : le fichier pèse le poids des photos (quelques Mo).

### Restauration = remplacement complet

`restoreBackup()` écrase tout ce qui est stocké. Choix retenu parce que c'est le comportement attendu d'une restauration de sauvegarde et qu'il est prévisible — une fusion demanderait de trancher les conflits, avec un résultat difficile à anticiper pour l'utilisateur.

Les deux apps demandent confirmation avant. La validation (`parseBackup`) est faite **avant** toute écriture : un fichier invalide laisse les données existantes intactes.

Deux points à connaître :

- Les repositories exposent `replaceAll()` (vider + réinsérer en conservant ids et timestamps), utilisé uniquement ici — `create()` reste la voie normale et génère ces champs.
- Côté mobile, l'opération n'est pas dans une transaction unique : les drivers Drizzle `expo-sqlite` et `better-sqlite3` divergent sur les transactions asynchrones, et le code des repositories est partagé entre les deux (le second sert aux tests). En cas d'échec en cours de route, l'utilisateur a toujours son fichier sous la main et peut relancer.

## Le format CSV

Une ligne par entretien, avec les colonnes du véhicule répétées — dénormalisé exprès pour être triable et sommable dans un tableur sans jointure.

Conventions choisies pour un usage francophone (voir `export-csv.ts`) :

- **séparateur `;`** — avec une virgule, Excel en locale française met tout dans une seule colonne ;
- **BOM UTF-8** en tête — sans lui, les accents des en-têtes sortent en mojibake ;
- **virgule décimale** pour les coûts, cohérente avec le séparateur.

Un véhicule sans aucun entretien apparaît quand même, avec les colonnes d'intervention vides — un export ne doit rien faire disparaître en silence.

## Tests

- `packages/domain/src/backup/backup.test.ts` — cycle complet export → import, remplacement, remappage des photos, nettoyage des photos orphelines, et les cas de fichier invalide.
- `packages/domain/src/backup/export-csv.test.ts` — BOM, échappement, virgule décimale, véhicule sans entretien.
- `replaceAll()` est couvert par la suite « contract » commune, donc vérifié à la fois sur Dexie et sur Drizzle (voir [data-layer.md](data-layer.md)).
