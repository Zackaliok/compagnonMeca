# Beta mobile : build locale + Firebase App Distribution

Comment sortir une nouvelle version beta d'`apps/mobile` à partir de sa
machine, sans passer par la queue de build cloud d'EAS.

## Usage courant

```bash
cd apps/mobile
scripts/beta-release.sh                                    # notes auto-générées, groupe "beta-test"
scripts/beta-release.sh "Fix crash au démarrage"            # notes personnalisées
scripts/beta-release.sh "Nouvelle fonctionnalité X" moto-testeurs  # groupe différent
```

Le script build toujours le profil `preview` de `eas.json` (APK, distribution
interne) — jamais `production`, réservé au Play Store — puis l'envoie au
groupe de testeurs Firebase indiqué. Testeurs et groupes se gèrent dans la
[console Firebase](https://console.firebase.google.com/project/compagnonmeca/appdistribution).

## Prérequis, une fois par machine

Le script s'attend à trouver un JDK 17 et un SDK Android en
`~/android-toolchain/` (portables, sans `sudo`) — sinon il exporte
`ANDROID_HOME`/`JAVA_HOME` s'ils sont déjà positionnés dans l'environnement.

```bash
TOOLCHAIN="$HOME/android-toolchain"
mkdir -p "$TOOLCHAIN"
cd "$TOOLCHAIN"

# JDK 17 (l'Android Gradle Plugin n'accepte pas un JDK plus récent)
curl -sL "https://api.adoptium.net/v3/binary/latest/17/ga/linux/x64/jdk/hotspot/normal/eclipse?project=jdk" -o jdk17.tar.gz
tar -xzf jdk17.tar.gz && rm jdk17.tar.gz && mv jdk-17* jdk-17

# SDK Android (cmdline-tools + platform-tools + build-tools + platforms)
mkdir -p android-sdk/cmdline-tools
curl -sL "https://dl.google.com/android/repository/commandlinetools-linux-9862592_latest.zip" -o cmdline-tools.zip
unzip -q cmdline-tools.zip -d android-sdk/cmdline-tools
rm cmdline-tools.zip
mv android-sdk/cmdline-tools/cmdline-tools android-sdk/cmdline-tools/latest

export ANDROID_HOME="$TOOLCHAIN/android-sdk"
export JAVA_HOME="$TOOLCHAIN/jdk-17"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"

yes | sdkmanager --licenses
sdkmanager "platform-tools" "platforms;android-35" "platforms;android-36" "build-tools;35.0.0" "build-tools;36.0.0"
```

Le NDK (`~27.x`) s'installe tout seul au premier `gradlew`, pas besoin de
l'ajouter ici.

Il faut aussi être connecté aux deux CLI utilisées par le script :

```bash
npm i -g eas-cli firebase-tools
eas login
firebase login
```

## Pourquoi une build locale plutôt que le cloud EAS

`eas build --profile preview --platform android` (sans `--local`) fait la
même chose sur les serveurs Expo — plus simple, mais avec une file d'attente
(~15-20 min). La version locale évite l'attente une fois le toolchain
installé, au prix de cette installation initiale.

Les deux utilisent les mêmes credentials (garde le même keystore), donc on
peut mélanger builds cloud et locales sans souci de signature.

## Pièges déjà rencontrés

- **`~/.gradle/gradle.properties`** doit garder des JVM args généreux
  (`org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m`) — sans ça, les
  tâches de lint release (`lintVitalRelease`, `ksp`) plantent en
  `OutOfMemoryError: Metaspace` en fin de build, après ~15 minutes de
  compilation. Ce fichier est hors du repo (global à la machine), à
  reconfigurer sur toute nouvelle machine.
- **Pas de lockfile npm/yarn à la racine du monorepo** (`package-lock.json`,
  `yarn.lock`) — ce repo est pnpm-only (`packageManager` dans le
  `package.json` racine). Un lockfile étranger fait déraper la détection du
  gestionnaire de paquets par EAS Build, qui installe alors hors du
  workspace et échoue à résoudre les plugins Expo. Gitignored depuis, mais
  à surveiller si l'un de vous lance `npm install` par réflexe.
- **`react-native-reanimated` / `react-native-worklets`** sont tirés en
  transitif par NativeWind (peer dependencies, pas listées explicitement
  avant) : `pnpm install` peut résoudre leurs toutes dernières versions,
  incompatibles avec le RN 0.81.5 pinné pour matcher Expo Go SDK 54 (voir
  [AGENTS.md](../apps/mobile/AGENTS.md)). Elles sont maintenant épinglées
  dans `apps/mobile/package.json` via `npx expo install` — si `pnpm install`
  les fait dériver à nouveau, refaire `npx expo install react-native-reanimated react-native-worklets`
  depuis `apps/mobile/`.
