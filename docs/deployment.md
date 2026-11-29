# Déploiement de l'application mobile

Comment fabriquer un APK signé et le distribuer. Le pourquoi de cette chaîne est dans [ADR 0014](adr/0014-distribution-mobile-eas-firebase.md).

En résumé : **EAS Build** fabrique l'APK, **Firebase App Distribution** l'envoie aux testeurs, **Crashlytics** remonte les crashs. L'application reste entièrement locale — Firebase ne stocke aucune donnée métier, il ne sert qu'à livrer le binaire et à récolter les crashs.

## Installation des outils (une fois)

```bash
npm i -g eas-cli firebase-tools
```

Volontairement pas en dépendance du monorepo : ces deux CLI sont lourdes, elles ne servent qu'au moment d'une release, et la CI les installerait à chaque PR pour rien. Le plancher de version est verrouillé par `cli.version` dans [apps/mobile/eas.json](../apps/mobile/eas.json), donc une CLI trop vieille échoue proprement.

Puis, une fois :

```bash
eas login
```

```bash
firebase login
```

## Ce qui est déjà en place

- [apps/mobile/app.json](../apps/mobile/app.json) — `android.package` = `com.compagnonmeca.mobile` (figé, voir [ADR 0015](adr/0015-livraison-continue-mobile.md)), splash aux couleurs de la palette, `runtimeVersion` en politique `fingerprint`
- [apps/mobile/eas.json](../apps/mobile/eas.json) — trois profils qui héritent tous de `base` (version de Node épinglée)

| Profil        | Sert à                                                            | Particularité                                         |
| ------------- | ----------------------------------------------------------------- | ----------------------------------------------------- |
| `development` | remplacer Expo Go sur le téléphone de dev                         | `developmentClient: true`, APK                        |
| `preview`     | l'APK de test installée sur les téléphones (script `beta`, la CI) | APK, canal `preview`, `autoIncrement` du `versionCode` |
| `production`  | le Play Store, plus tard                                          | AAB, canal `production`, `autoIncrement`              |

`development` et `preview` sont en `distribution: "internal"` et en APK : ils s'installent directement, via Firebase ou GitHub Releases. `production` garde les valeurs par défaut d'EAS — AAB et `distribution: "store"` — parce qu'il n'a de sens que pour Google Play.

Le `versionCode` est géré **côté serveur EAS** (`cli.appVersionSource: "remote"`) : il ne figure pas dans `app.json` et ne doit jamais être incrémenté à la main. `preview` et `production` l'incrémentent à chaque build, sur le même compteur : chaque APK porte un numéro plus grand que la précédente, et c'est ce numéro que la mise à jour automatique compare. Le `version` (`1.0.0`), lui, est le numéro lisible par l'utilisateur — c'est le seul à modifier avant une release qui le mérite.

Le `runtimeVersion` n'est plus dérivé de `version` mais d'une **empreinte du natif** (`policy: "fingerprint"`) : dépendances natives, partie native d'`app.json`, plugins. Une mise à jour OTA n'est livrée qu'aux binaires de même empreinte, donc jamais à une APK à qui il manquerait du code natif. Ajouter une lib native change l'empreinte et impose une nouvelle APK — c'est voulu.

## Phase 1 — Premier build, avant toute chose

À faire **avant** d'ajouter Firebase. Le but est de vérifier que l'app survit hors d'Expo Go : SQLite qui s'initialise, les pièces jointes qui se rangent au bon endroit, NativeWind en JS minifié.

Depuis `apps/mobile` :

```bash
eas init
```

Écrit `extra.eas.projectId` et `owner` dans `app.json`. **À committer.**

```bash
pnpm build:android:preview
```

À la fin, EAS affiche une URL de téléchargement de l'APK (aussi disponible sur expo.dev). Installer sur le téléphone et parcourir toute l'app : créer un véhicule, ajouter un entretien avec photo, ouvrir le calendrier, relever le compteur, tuer l'app et la rouvrir — les données doivent être là.

### ⚠️ Sauvegarder le keystore, tout de suite

EAS génère une clé de signature au premier build. **Sans elle, plus aucune mise à jour ne pourra s'installer par-dessus l'app existante** — ni maintenant, ni sur le Play Store un jour. Elle est irremplaçable.

```bash
eas credentials
```

→ Android → download keystore. Le ranger dans un gestionnaire de mots de passe ou un disque chiffré, **jamais dans le dépôt** (`.gitignore` bloque déjà `*.jks`, mais ça ne protège que de l'étourderie).

## Phase 2 — Firebase et Crashlytics

1. [Console Firebase](https://console.firebase.google.com/) → nouveau projet `compagnon-meca`, **Google Analytics désactivé**.
2. Ajouter une application **Android**, package `com.compagnonmeca.mobile` (exactement celui d'`app.json`).
3. Télécharger `google-services.json` → `apps/mobile/google-services.json`, **et le committer**. Ce n'est pas un secret : il est verrouillé par le nom de package et l'empreinte de signature. Et un fichier ignoré par git serait absent de l'archive envoyée à EAS, donc le build échouerait.
4. Installer :
   ```bash
   npx expo install @react-native-firebase/app @react-native-firebase/crashlytics expo-dev-client
   ```
5. Dans `app.json` : ajouter `"googleServicesFile": "./google-services.json"` sous `android`, et les plugins `"@react-native-firebase/app"` puis `"@react-native-firebase/crashlytics"` (ils câblent le plugin Gradle tout seuls).
6. Rien à écrire dans le code : les crashs natifs et les erreurs JS non rattrapées remontent seuls.

### Expo Go ne fonctionne plus à partir d'ici

`@react-native-firebase` embarque du code natif : Expo Go, qui est un binaire figé, ne peut pas le charger. Le développement passe par un **development build** maison, à installer une fois :

```bash
pnpm build:android:dev
```

Ensuite `pnpm dev:mobile` fonctionne comme avant — le serveur Metro se connecte au dev build au lieu d'Expo Go.

### Vérifier que Crashlytics remonte bien

Provoquer un crash volontaire **sur un build `preview`**, pas sur le dev build : `expo-dev-client` affiche les erreurs dans son propre écran rouge et les empêche d'atteindre Crashlytics. Compter ~5 minutes avant que le crash apparaisse dans la console.

## Phase 3 — Distribuer

Une fois : console Firebase → **App Distribution** → activer, créer un groupe de testeurs (par exemple `testeurs`) et y inscrire les adresses e-mail.

Récupérer l'**App ID** (`1:…:android:…`) dans Paramètres du projet, ou directement dans `google-services.json` sous `client[0].client_info.mobilesdk_app_id`.

Puis, à chaque release :

```bash
pnpm --filter mobile beta "Ce qui change dans cette version"
```

Le script build l'APK `preview` en local et l'envoie au groupe de testeurs — usage, prérequis et pièges dans [mobile-beta-release.md](mobile-beta-release.md).

Les testeurs reçoivent un e-mail, installent l'application _Firebase App Tester_, et y retrouvent chaque nouvelle version.

> Cette procédure manuelle est appelée à être remplacée par la livraison continue décrite dans [ADR 0015](adr/0015-livraison-continue-mobile.md) — elle reste le plan B si la CI est indisponible.

## Checklist d'une release

1. `pnpm check` passe
2. Bump de `version` dans `app.json` si le changement le mérite (le `versionCode`, lui, s'incrémente seul)
3. `pnpm --filter mobile beta "notes de version"` (build de l'APK + envoi Firebase)
4. Vérifier que la nouvelle version **s'installe par-dessus l'ancienne** sans désinstallation — c'est la preuve que la signature n'a pas bougé
5. Regarder Crashlytics les jours suivants

## Ce qui n'est pas fait

- **iOS** — demande un compte Apple Developer à 99 $/an, et App Distribution y impose d'enregistrer l'UDID de chaque appareil.
- **Google Play** — quand l'app sera prête pour le grand public : compte développeur à 25 $, fiche store, politique de confidentialité (facile ici : aucune donnée ne quitte l'appareil), puis `pnpm build:android` et `eas submit`. Le profil `production` est déjà en AAB / `distribution: "store"`.
- **Livraison continue** — chaque merge sur `main` publie soit une mise à jour OTA (EAS Update), soit une nouvelle APK sur GitHub Releases, et l'app se met à jour au lancement. Décidé dans [ADR 0015](adr/0015-livraison-continue-mobile.md), en cours de mise en place : seule la configuration (empreinte, `versionCode` croissant, canaux) est faite.
