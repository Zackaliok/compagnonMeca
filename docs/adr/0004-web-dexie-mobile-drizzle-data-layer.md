# 0004 — Dexie côté web, Drizzle + expo-sqlite côté mobile

## Statut

Accepté

## Contexte

Chaque plateforme a un stockage local natif différent : IndexedDB dans le navigateur, SQLite sur mobile (via `expo-sqlite`). Il fallait choisir comment interroger chacun, tout en garantissant que les deux implémentations du pattern repository (voir [0003](0003-local-first-repository-pattern.md)) se comportent de façon identique.

## Décision

- **Web** : Dexie.js (`apps/web/src/data/dexie-*.ts`) — wrapper IndexedDB mature, TypeScript natif, gère nativement les `Blob` (photos).
- **Mobile** : Drizzle ORM + `expo-sqlite` (`apps/mobile/src/data/drizzle-*.ts`, schéma dans `schema.ts`) — requêtes typées, migrations générées par `drizzle-kit`.

Option évaluée et écartée : unifier les deux plateformes sur SQLite via `wa-sqlite`/OPFS compilé en WebAssembly pour le web. Rejetée pour la v1 : nécessite des en-têtes `Cross-Origin-Opener-Policy`/`Cross-Origin-Embedder-Policy` sur le serveur (voir le même problème rencontré avec `expo-sqlite` côté web dans ce projet), un support Safari inégal, pour un gain qui ne se justifie pas sur un CRUD à deux tables.

Pour garantir que Dexie et Drizzle se comportent identiquement derrière l'interface `VehicleRepository`/`MaintenanceRecordRepository` commune, une **suite de tests "contract"** (`packages/domain/src/testing/repository-contract.ts`) est écrite une seule fois et exécutée par les deux apps contre leur implémentation réelle :

- web : Dexie via `fake-indexeddb` (Node) ;
- mobile : Drizzle via le driver `better-sqlite3` (Node), avec le même schéma et les mêmes migrations générées que celles utilisées par `expo-sqlite` sur l'appareil.

## Conséquences

- Les photos/pièces jointes passent par une interface séparée (`AttachmentStorage`), pas par les repositories d'entités : web stocke les `Blob` directement dans une table Dexie, mobile écrit un fichier via `expo-file-system` et ne garde que le chemin en base. Voir `dexie-attachment-storage.ts` et `file-system-attachment-storage.ts`.
- v1 a exactement une version de schéma. Plutôt que de câbler le lecteur de migrations `drizzle-kit` généré (qui nécessite un transformer Metro pour importer des fichiers `.sql` bruts), `apps/mobile/src/db/client.ts` crée les tables avec des `CREATE TABLE IF NOT EXISTS` idempotents à chaque démarrage. À reconsidérer avec un vrai lecteur de migrations (`drizzle-orm/expo-sqlite/migrator`) le jour où une deuxième version de schéma existe.
- `expo-sqlite` sur la cible web d'Expo (bonus, pas la cible produit) nécessite `SharedArrayBuffer`, indisponible sans configuration serveur spéciale — limitation propre au web, sans impact sur iOS/Android natifs qui utilisent le vrai SQLite via JSI.
