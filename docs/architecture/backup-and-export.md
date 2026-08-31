# Sauvegarde, restauration et export

Deux formats, deux usages distincts :

| Format   | Portée          | Sens                 | Usage                                                                                                      |
| -------- | --------------- | -------------------- | ---------------------------------------------------------------------------------------------------------- |
| **JSON** | toute la flotte | export **et** import | Sauvegarder / restaurer. Tout — entretiens à venir, contrôles techniques et photos compris — sauf les PDF. |
| **CSV**  | **un** véhicule | export uniquement    | Le carnet d'entretien à transmettre. Volontairement non réimportable.                                      |

Le CSV est un aplatissement destiné à la lecture humaine : il perd les identifiants, la structure et les photos. En faire un format d'import donnerait l'illusion d'une sauvegarde tout en perdant des données — d'où le choix de ne proposer que le JSON à la restauration.

## Où vit le code

Toute la logique est dans `packages/domain/src/backup/`, partagée par les deux apps. Les apps ne font que les entrées/sorties de fichiers, qui sont spécifiques à la plateforme.

```mermaid
flowchart TB
    subgraph Domain["packages/domain/src/backup (partagé)"]
        Create["createBackup()<br/>assemble le snapshot"]
        Parse["parseBackup()<br/>valide (zod)"]
        Restore["restoreBackup()<br/>remplace tout"]
        Csv["exportVehicleMaintenanceCsv()<br/>un véhicule, à plat"]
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
  "version": 3,
  "exportedAt": "2026-07-29T…",
  "vehicles": [ … ],
  "maintenanceRecords": [ … ],
  "maintenanceReminders": [ … ],
  "technicalInspections": [ … ],
  "photos": { "<uri d'origine>": { "mimeType": "image/jpeg", "base64": "…" } }
}
```

### Les versions, et pourquoi les anciennes restent lisibles

La v2 a ajouté `maintenanceReminders`, les entretiens à venir ([ADR 0007](../adr/0007-maintenance-milestones-vs-planned-entretiens.md)). Les jalons pourraient être recalculés à partir de l'historique — mais ils portent le nombre de fois où chacun a été reporté et ceux que l'utilisateur a écartés. Les perdre voudrait dire qu'un appareil restauré recommence à réclamer des entretiens déjà refusés.

La v3 a ajouté `technicalInspections`, les contrôles techniques et leurs défaillances ([ADR 0013](../adr/0013-controle-technique-entite-dediee.md)). Rien là-dedans ne se recalcule : un procès-verbal est un fait daté, et le perdre voudrait dire redemander au centre l'historique du véhicule.

`backupSchema` est une union : un fichier v1 ou v2 est accepté et remonte avec les listes manquantes vides — le moteur de planification reconstruit les jalons au lancement suivant, les contrôles techniques restent à ressaisir depuis les PV. Une sauvegarde est exactement ce qu'on ouvre après avoir perdu un appareil, et ce serait un mauvais moment pour apprendre que le fichier est trop vieux. Un fichier d'une version **supérieure** reste refusé, lui : il contiendrait des données que cette version de l'application ne sait pas écrire, et les perdre silencieusement serait pire que l'échec.

### Pourquoi les photos sont encodées dans le fichier

Un `photoUri` ne désigne pas la même chose selon la plateforme (une clé de table Dexie sur le web, un chemin de fichier sur mobile) et n'a aucun sens sur un autre appareil. Sans les octets, une restauration rendrait des véhicules aux images cassées.

À la restauration, chaque photo est donc réécrite dans le stockage **local** via `AttachmentStorage`, qui rend un nouvel `uri`, et toutes les références sont réécrites en conséquence. C'est le rôle de la table de correspondance dans `restore-backup.ts`.

Conséquence assumée : le fichier pèse le poids des photos (quelques Mo).

### Et les factures ? Et les procès-verbaux ?

Les PDF joints — la facture d'un entretien, le procès-verbal d'un contrôle technique — **ne sont dans aucun des deux formats**, pour l'instant.

Ce ne sont pas des photos : ce sont des fichiers arbitraires, et les inliner en base64 comme les photos ferait grossir sans limite un fichier qu'on demande à l'utilisateur de conserver précieusement.

Conséquence assumée, et c'est le point à connaître : **une restauration efface les PDF**, puisque le fichier n'en contient aucun et qu'une restauration remplace tout. Les deux apps le disent, dans le formulaire d'entretien, dans celui de contrôle technique et dans l'écran de restauration.

L'export laisse tomber la référence en même temps que les octets (`withoutPdfs` dans `create-backup.ts`). Garder l'entrée `Attachment` sans son contenu restaurerait des fiches pointant vers des fichiers absents — un lien « Facture » qui n'ouvre rien est pire qu'une absence assumée.

Les **défaillances**, en revanche, ne sont pas des pièces jointes : ce sont des données du domaine, saisies dans l'application. Elles partent dans la sauvegarde JSON _et_ dans le carnet CSV. C'est précisément pourquoi le formulaire demande de les recopier plutôt que de se contenter du PDF.

### Et les réglages de l'appareil ?

Le thème, le jour où le résumé de lancement a été vu, les préférences de notification et la file de notifications **ne sont dans aucun des deux formats non plus**, et volontairement.

Ce sont des faits d'appareil, pas des données de flotte. Une autorisation de notifier se donne par installation : restaurer « notifications activées, à 8h30 » sur un nouveau téléphone produirait soit un mensonge (l'appareil n'a jamais rien demandé), soit une application qui se met à notifier quelqu'un qui n'a rien accepté. Chacun de ces réglages vit donc dans le stockage clé/valeur de son application — `localStorage` sur le web, `expo-sqlite/kv-store` sur mobile — et jamais dans un repository. La file de notifications, elle, est reconstruite depuis la flotte à chaque lancement : la sauvegarder n'aurait aucun sens. Voir [notifications.md](notifications.md).

### Restauration = remplacement complet

`restoreBackup()` écrase tout ce qui est stocké. Choix retenu parce que c'est le comportement attendu d'une restauration de sauvegarde et qu'il est prévisible — une fusion demanderait de trancher les conflits, avec un résultat difficile à anticiper pour l'utilisateur.

Les deux apps demandent confirmation avant. La validation (`parseBackup`) est faite **avant** toute écriture : un fichier invalide laisse les données existantes intactes.

Deux points à connaître :

- Les repositories exposent `replaceAll()` (vider + réinsérer en conservant ids et timestamps), utilisé uniquement ici — `create()` reste la voie normale et génère ces champs.
- Côté mobile, l'opération n'est pas dans une transaction unique : les drivers Drizzle `expo-sqlite` et `better-sqlite3` divergent sur les transactions asynchrones, et le code des repositories est partagé entre les deux (le second sert aux tests). En cas d'échec en cours de route, l'utilisateur a toujours son fichier sous la main et peut relancer.

## Le format CSV : un fichier = un véhicule

Le CSV n'est pas une sauvegarde, c'est un **document qui sort de l'application** : on le donne à un acheteur potentiel ou au garage qui va intervenir sur le véhicule. D'où le choix d'un fichier par véhicule plutôt qu'un export de toute la flotte :

- le lecteur reçoit l'historique du véhicule concerné, et rien d'autre — pas de tri à faire, pas de reste de la flotte partagé par inadvertance ;
- le fichier est nommé d'après le véhicule (`carnet-entretien-la-bleue-2026-07-31.csv`), parce qu'il va atterrir dans une boîte mail ou un dossier de téléchargements à côté de ceux d'autres personnes.

L'export est proposé à deux endroits : sur la fiche du véhicule (le geste naturel quand on le regarde) et sur l'écran Sauvegarde, qui liste les véhicules avec un bouton chacun.

### Structure du fichier

Un bloc d'identité, une ligne vide, puis le tableau de l'historique — et, pour une voiture ou une moto, deux tableaux de plus : ses contrôles techniques, puis les défaillances relevées à chacun.

```
Carnet d'entretien;La bleue
Type;Moto
Marque;Suzuki
…
Type de moteur;Thermique
Cylindres;2
Puissance;53 kW (72 ch)
…
Coût total (€);362,4
Export du;2026-07-31

Date;Kilométrage (km);Intervention;Coût (€);Notes
2026-05-10;31000;Vidange + filtre à huile;89,9;Motul 7100 10W40

Contrôles techniques
Date;Nature;Résultat;Kilométrage (km);Valable jusqu'au;Contre-visite avant le;Centre;N° de PV;Coût (€);Observations
2026-03-12;Visite périodique;Favorable;30500;2029-03-12;;Autosur Vitrolles;PV-2026-0412;78;

Défaillances relevées
Date du contrôle;Fonction;Gravité;Code;Défaillance;Réparée;Notes
2026-03-12;Éclairage et signalisation;Mineure;;Feu de position arrière défaillant;Oui;
```

Les caractéristiques du véhicule sont en tête **une fois**, au lieu d'être répétées sur chaque ligne : avec un seul véhicule par fichier, ces colonnes auraient la même valeur de haut en bas — du bruit sur un document imprimé. Le bloc du bas reste un tableau ordinaire (en-tête + lignes), donc triable et sommable dans un tableur une fois sélectionné. La ligne vide est ce qui signale la séparation, au lecteur comme à l'aperçu d'import d'Excel.

Le bloc d'identité résume aussi l'historique (nombre d'entretiens, premier et dernier, coût total) : le document doit se suffire à lui-même, sans que le lecteur ait à compter les lignes. Il porte également les informations avancées renseignées sur le véhicule (moteur, carburant, boîte, jantes…), formatées avec leurs unités par la fiche technique — un acheteur demande la mécanique autant que l'historique. Un véhicule sur lequel rien n'a été renseigné n'ajoute aucune ligne. Voir [ADR 0012](../adr/0012-informations-avancees-optionnelles.md).

Conventions choisies pour un usage francophone (voir `export-csv.ts`) :

- **séparateur `;`** — avec une virgule, Excel en locale française met tout dans une seule colonne ;
- **BOM UTF-8** en tête — sans lui, les accents des en-têtes sortent en mojibake ;
- **virgule décimale** pour les coûts, cohérente avec le séparateur.

Un véhicule sans aucun entretien s'exporte quand même : on obtient sa fiche et un tableau vide, ce qui est une information en soi. Un vélo, lui, n'a pas de tableau de contrôle technique du tout — une ligne « contrôle technique » vide sur son carnet ne dirait rien de vrai.

## Tests

- `packages/domain/src/backup/backup.test.ts` — cycle complet export → import, remplacement, remappage des photos, nettoyage des photos orphelines, et les cas de fichier invalide.
- `packages/domain/src/backup/export-csv.test.ts` — BOM, échappement, virgule décimale, bloc d'identité, isolement d'un véhicule, véhicule sans entretien, tableaux des contrôles techniques et des défaillances, absence de ceux-ci pour un vélo.
- `packages/domain/src/backup/file-names.test.ts` — nom de fichier dérivé du véhicule (accents, ponctuation, repli).
- `replaceAll()` est couvert par la suite « contract » commune, donc vérifié à la fois sur Dexie et sur Drizzle (voir [data-layer.md](data-layer.md)).
