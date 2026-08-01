# apps/mobile

Application mobile compagnonMeca (Expo, Expo Router, TypeScript) — mêmes fonctionnalités que `apps/web`, écran par écran.

Se lance depuis la racine du monorepo :

```bash
pnpm dev:mobile
```

Scanner le QR code affiché avec l'app Expo Go, ou taper `a` (Android) / `w` (web, limité — voir plus bas) dans le terminal.

## Points spécifiques à cette app

- **Style** : NativeWind sur Tailwind v3 (pas v4, contrairement à `apps/web` — support Tailwind v4 par NativeWind pas encore mature au moment de l'écriture). Les tokens viennent de `packages/design-tokens`, via un miroir CommonJS (`tailwind-preset.cjs`) car le plugin Metro de NativeWind charge `tailwind.config.js` avec un `require()` Node brut, sans loader TypeScript.
- **Thème** : `darkMode: 'class'` est déclaré dans `tailwind.config.js` et pas dans le preset partagé (Tailwind v3 ignore le `darkMode` d'un preset). **L'ordre des presets compte** : celui de NativeWind doit rester en premier, sinon son compilateur lit nos variables `.dark:root` avant de savoir qu'il est en mode `class` et les jette sans rien signaler — l'app reste en clair pour toujours. `src/theme/theme-css.test.ts` compile la vraie config et garde ce piège fermé. La préférence est appliquée via `colorScheme.set()` de NativeWind au démarrage, avant le premier écran, et stockée dans le key/value store d'`expo-sqlite` — pas dans la base de la flotte, qui est faite pour être sauvegardée et transportée. Voir [ADR 0006](../../docs/adr/0006-theme-semantic-color-tokens.md).
- **Base de données** : SQLite via `expo-sqlite` + Drizzle ORM. Le schéma est créé avec des `CREATE TABLE IF NOT EXISTS` idempotents à chaque démarrage (`src/db/bootstrap-sql.ts`) plutôt qu'un vrai lecteur de migrations : les deux versions de schéma existantes ne font qu'ajouter des tables, ce qu'un `IF NOT EXISTS` fait aussi bien. Les fichiers générés par drizzle-kit (`src/data/migrations/`) servent aux tests, qui construisent leur schéma depuis eux — donc les deux pourraient diverger sans qu'aucun test ne tombe, et le symptôme serait une table absente uniquement sur un vrai téléphone. `src/db/bootstrap-sql.test.ts` compare les deux schémas pour cette raison. Le jour où une colonne change de type ou disparaît, il faudra passer à `drizzle-orm/expo-sqlite/migrator`. Voir [ADR 0004](../../docs/adr/0004-web-dexie-mobile-drizzle-data-layer.md).
- **Polyfill crypto** : `react-native-get-random-values` est importé en tout premier dans `app/_layout.tsx`. Sans lui, `nanoid` (génération d'ID) plante — Hermes (le moteur JS de React Native) n'a pas l'API Web Crypto.
- **Cible web (`w` dans le terminal)** : bonus, pas la cible produit. `expo-sqlite` sur le web nécessite `SharedArrayBuffer`, indisponible sans en-têtes serveur spéciaux qu'on ne configure pas — les écrans qui touchent la base de données ne fonctionneront pas dans cette cible. iOS/Android ne sont pas concernés (vrai SQLite natif via JSI).
- **Version d'Expo SDK** : doit rester compatible avec la version d'Expo Go réellement installée sur les appareils de test (voir [ADR 0005](../../docs/adr/0005-monorepo-react-version-pinning.md) pour le piège de version de React qui accompagne tout changement de SDK).

Documentation complète (architecture, data layer, etc.) : voir [../../docs](../../docs) et le [README racine](../../README.md).
