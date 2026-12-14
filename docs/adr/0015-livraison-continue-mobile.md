# 0015 — Livraison continue du mobile : mises à jour OTA et APK sur GitHub Releases

## Statut

Accepté. Amende [0014](0014-distribution-mobile-eas-firebase.md) sur l'identifiant Android, le profil `production` et la distribution manuelle. Mise en place par étapes — l'état d'avancement est en fin de document.

## Contexte

Avec [0014](0014-distribution-mobile-eas-firebase.md), sortir une version demande de lancer `scripts/beta-release.sh` sur une machine équipée d'un JDK et du SDK Android, d'attendre un quart d'heure de Gradle, puis d'aller chercher l'APK dans _Firebase App Tester_ sur chaque téléphone. Pour une version de test, c'est trop cher : on teste moins souvent, et l'app installée dérive de `main` sans qu'on sache de combien.

Ce qui est demandé : qu'une version mergée sur `main` arrive sur le téléphone sans rien faire, et que l'app se mette à jour d'elle-même au lancement.

Deux faits de la plateforme cadrent la réponse :

1. **Android n'installe jamais une APK en silence** pour une application ordinaire. Quelle que soit la source, l'utilisateur confirme l'installation.
2. **La plupart des changements ne touchent que le JavaScript** — un écran, une règle de `@compagnon-meca/domain`, une migration Drizzle. Ceux-là n'ont pas besoin d'un nouveau binaire : `expo-updates`, déjà installé, sait remplacer le bundle JS d'une APK existante.

Entre-temps, la configuration avait dérivé de [0014](0014-distribution-mobile-eas-firebase.md) : l'identifiant Android est passé à `com.compagnonmeca.mobile` à la création de l'app Firebase, et `eas.json` régénéré a perdu l'épinglage de Node, le profil `development` et l'incrément du `versionCode` sur `preview`.

## Décision

**Deux voies de mise à jour, et c'est une empreinte du natif qui choisit.** `runtimeVersion` passe en politique `fingerprint` : une empreinte des dépendances natives, de la partie native d'`app.json` et des plugins. Tant qu'elle ne bouge pas, un merge sur `main` publie une mise à jour OTA sur le canal `preview`, que l'app récupère au lancement. Quand elle bouge, la CI construit une nouvelle APK. La politique `appVersion` laissait cette décision à un humain qui devait penser à changer `version` : un oubli, et une OTA arrivait sur une APK privée du module natif qu'elle appelle — plantage au démarrage, sur la seule copie des données.

**Le JavaScript passe par EAS Update, pas par GitHub.** `expo-updates` parle un protocole — manifeste, en-têtes, assets référencés — qu'un hébergement de fichiers statiques comme GitHub Releases ne sait pas servir. EAS Update le sert, revient de lui-même à la version précédente si une mise à jour plante au lancement, et son palier gratuit couvre largement l'usage.

**Les APK vont sur GitHub Releases**, accompagnées d'un `update.json` : `versionCode`, `version`, empreinte, URL de l'APK, hash, commit. Au lancement, l'app lit `releases/latest/download/update.json` et, si le `versionCode` publié dépasse le sien, propose d'installer — une seule confirmation, celle qu'Android impose. GitHub Releases plutôt que Firebase pour ce rôle : une URL stable lisible sans SDK ni compte, et chaque binaire rangé à côté du commit qui l'a produit. Firebase reste disponible pour des testeurs extérieurs.

**La CI construit avec `eas build --local` sur un runner GitHub**, profil `preview`. C'est la commande de `scripts/beta-release.sh`, donc les mêmes credentials EAS : le keystore ne quitte pas EAS, et la CI n'a besoin que d'un `EXPO_TOKEN`. Ni file d'attente, ni quota EAS Build.

**`preview` incrémente le `versionCode`** (`autoIncrement`), sur le même compteur serveur que `production`. C'est ce nombre que l'app compare pour savoir si elle est à jour ; sans incrément, toutes les APK de test portaient le même.

**`production` est un AAB `store`, réservé au Play Store**, comme le script de beta le supposait déjà. La politique de Google Play interdit à une application de se mettre à jour hors du Store : la mise à jour par APK sera donc activée par une variable du seul profil `preview`.

**`com.compagnonmeca.mobile` est l'identifiant Android figé.** C'est celui que portent l'app Firebase (`google-services.json`) et les builds faites depuis. Chez EAS, il désigne aussi le keystore, et c'est la paire identifiant + keystore qui permet à une APK de s'installer par-dessus la précédente sans perdre la base SQLite — le socle de toute la mise à jour automatique. En changer reviendrait à publier une autre application.

**Un seul canal pour commencer** : tout merge sur `main` part sur `preview`. Un canal stable — `production`, sur tag — viendra le jour où un public plus large le demandera.

## Conséquences

- **Une dernière installation à la main.** Une APK construite avant ce changement a pour runtime `1.0.0` (politique `appVersion`) : elle ne recevra jamais d'OTA. Il faut installer une APK construite après — idéalement celle qui embarque déjà le module de mise à jour.
- **L'empreinte se calcule là où l'on construit : en CI.** Elle dépend des fichiers et des paquets présents ; une OTA publiée depuis un poste dont l'environnement diffère risque de porter une autre empreinte et de n'atteindre aucun téléphone. Builds et OTA partent donc du même workflow.
- **Une dépendance native coûte une APK** — une vingtaine de minutes de CI et une confirmation sur le téléphone — au lieu d'une OTA de quelques minutes. C'est le prix de ne jamais planter au lancement.
- **Si le dépôt est privé**, les fichiers des releases exigent une authentification, et embarquer un jeton dans l'APK reviendrait à le publier. Il faudra alors un dépôt public dédié aux releases, alimenté par la CI.
- **Les migrations Drizzle peuvent désormais arriver par OTA**, sans qu'on y pense. Elles doivent rester additives : la base SQLite est la seule copie des données ([0003](0003-local-first-repository-pattern.md)).
- `RECORD_AUDIO` disparaît du manifeste (`microphonePermission: false` sur `expo-image-picker`) : l'app ne lit que la galerie et n'enregistre jamais de son.
- `scripts/beta-release.sh` reste le plan B manuel, et le moyen d'envoyer une version à des testeurs Firebase.

### Avancement

- [x] Configuration : `fingerprint`, `autoIncrement` sur `preview`, canaux `preview` et `production`, Node épinglé, `RECORD_AUDIO` retiré
- [ ] Secret `EXPO_TOKEN` (robot expo.dev) dans les secrets GitHub
- [x] CI de PR : `expo-doctor`, `expo export`, signalement des changements d'empreinte (commentaire sur la PR)
- [ ] Workflow de livraison sur `main` : nouvelle APK sur GitHub Releases si l'empreinte change, OTA sinon
- [ ] Module de mise à jour dans l'app : OTA appliquée au lancement, proposition d'installer une APK plus récente, écran « Version »
