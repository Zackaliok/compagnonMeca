#!/usr/bin/env bash
#
# Build une APK Android en local (EAS Build, profil "preview") et l'envoie
# à un groupe de testeurs sur Firebase App Distribution.
#
# Usage :
#   scripts/beta-release.sh ["notes de version"] [groupe-de-testeurs]
#
# Exemples :
#   scripts/beta-release.sh
#   scripts/beta-release.sh "Fix crash au démarrage"
#   scripts/beta-release.sh "Nouvelle fonctionnalité X" moto-testeurs
#
# Prérequis (une fois par machine) :
#   - JDK 17 + SDK Android installés (voir docs/mobile-beta-release.md)
#   - `eas login` et `firebase login` déjà faits
#
# Le script build TOUJOURS le profil "preview" d'eas.json (APK, distribution
# interne) — jamais "production", réservé au Play Store.

set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

FIREBASE_APP_ID="1:653729837149:android:43fdfc7e4f0763d0259db4"
DEFAULT_GROUP="beta-test"

GIT_REF="$(git rev-parse --short HEAD 2>/dev/null || echo local)"
RELEASE_NOTES="${1:-Build du $(date '+%Y-%m-%d %H:%M') — $GIT_REF}"
GROUP="${2:-$DEFAULT_GROUP}"

# --- Toolchain natif (JDK 17 + SDK Android portables, cf. docs/mobile-beta-release.md) ---
TOOLCHAIN="$HOME/android-toolchain"

if [ -z "${ANDROID_HOME:-}" ]; then
  if [ -d "$TOOLCHAIN/android-sdk" ]; then
    export ANDROID_HOME="$TOOLCHAIN/android-sdk"
    export ANDROID_SDK_ROOT="$ANDROID_HOME"
  else
    echo "✗ ANDROID_HOME introuvable et $TOOLCHAIN/android-sdk absent." >&2
    echo "  Installez le SDK Android (voir docs/mobile-beta-release.md) ou exportez ANDROID_HOME vous-même." >&2
    exit 1
  fi
fi

if [ -z "${JAVA_HOME:-}" ] || ! "${JAVA_HOME}/bin/java" -version 2>&1 | grep -q '"17\.'; then
  if [ -x "$TOOLCHAIN/jdk-17/bin/java" ]; then
    export JAVA_HOME="$TOOLCHAIN/jdk-17"
  else
    echo "✗ JDK 17 introuvable (Gradle/AGP l'exigent, votre java par défaut n'est pas en 17)." >&2
    echo "  Installez-le (voir docs/mobile-beta-release.md) ou exportez JAVA_HOME vous-même." >&2
    exit 1
  fi
fi

export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"

for cmd in eas firebase; do
  command -v "$cmd" >/dev/null 2>&1 || {
    echo "✗ '$cmd' introuvable dans le PATH (npm i -g eas-cli firebase-tools)." >&2
    exit 1
  }
done

echo "== 1/3 — Build APK (profil preview, local) =="
rm -f build-*.apk
eas build --profile preview --platform android --local --non-interactive

APK="$(ls -t build-*.apk 2>/dev/null | head -1)"
if [ -z "$APK" ]; then
  echo "✗ Aucun APK généré — la build a probablement échoué (voir logs ci-dessus)." >&2
  exit 1
fi
echo "APK généré : $APK"

echo "== 2/3 — Distribution Firebase (groupe : $GROUP) =="
firebase appdistribution:distribute "$APK" \
  --app "$FIREBASE_APP_ID" \
  --groups "$GROUP" \
  --release-notes "$RELEASE_NOTES"

echo "== 3/3 — Nettoyage =="
rm -f "$APK"

echo "✅ \"$RELEASE_NOTES\" envoyée au groupe \"$GROUP\"."
