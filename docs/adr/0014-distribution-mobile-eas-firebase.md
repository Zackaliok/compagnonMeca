# 0014 — Distribuer le mobile par EAS Build et Firebase App Distribution

## Statut

Accepté, amendé par [0015](0015-livraison-continue-mobile.md) sur trois points : l'identifiant Android figé est désormais `com.compagnonmeca.mobile`, le profil `production` produit un AAB réservé au Play Store, et la distribution devient automatique. EAS Build, Firebase App Distribution, le `versionCode` côté serveur et Crashlytics restent tels que décrits ici.

## Contexte

L'application mobile n'était jusqu'ici jamais sortie d'Expo Go. C'est ce qui a permis d'avancer vite — aucun compte, aucune signature, aucun binaire — mais ça imposait deux choses : le SDK restait épinglé à la version qu'Expo Go embarquait ([AGENTS.md](../../apps/mobile/AGENTS.md)), et personne ne pouvait utiliser l'application sans avoir Expo Go installé et le QR code sous les yeux.

Or ce qui est demandé maintenant, c'est de la donner à quelqu'un. Il faut donc un vrai binaire signé, un canal pour le livrer, et un moyen de savoir ce qui casse chez les autres — parce qu'à partir du moment où l'app tourne en release, on n'a plus le débogueur d'Expo Go pour l'apprendre.

Trois questions à trancher :

1. **Où fabriquer l'APK ?** Le poste de développement est sous Windows et le dépôt n'a ni dossier `android/`, ni chaîne Gradle, ni Android SDK installé.
2. **Par où le distribuer ?** Le Play Store est le réflexe, mais c'est 25 $, une fiche à écrire, une politique de confidentialité et une revue — pour une application qu'on veut d'abord montrer à trois personnes.
3. **Comment voir les crashs ?**

## Décision

**EAS Build fabrique l'APK.** Pas de `prebuild` local ni de dossiers natifs committés : `android/` et `ios/` restent générés à la demande et ignorés par git, ce qui garde la configuration native entière dans `app.json` — un seul endroit, lisible, versionné. C'est aussi ce qui évite d'installer Android Studio et un JDK sur une machine Windows pour produire un fichier que le cloud sait produire gratuitement.

**Firebase App Distribution livre aux testeurs, pas le Play Store.** Le Play Store répond à une question qu'on ne se pose pas encore — être trouvable par des inconnus. App Distribution répond à celle qu'on se pose : mettre l'app entre des mains choisies, aujourd'hui, sans revue, et pousser une correction dans la foulée. Les testeurs installent _Firebase App Tester_ une fois et reçoivent chaque version par e-mail. Le Play Store reste ouvert plus tard : le `package` et le keystore, eux, sont déjà les bons.

**Les trois profils EAS produisent des APK en `distribution: internal`**, y compris `production`. L'AAB n'a de sens que pour le Play Store, qui reconstruit les APK par appareil ; ici, personne ne fait cette étape, donc un APK directement installable est ce qu'il faut. `production` ne se distingue de `preview` que par l'incrément automatique du `versionCode`.

**Le `versionCode` vit côté serveur EAS** (`appVersionSource: "remote"`). Un numéro de build stocké dans `app.json` finit toujours par diverger — deux releases depuis deux machines, un rebase, et deux binaires portent le même numéro, ce qu'Android refuse silencieusement d'installer par-dessus. Le `version` lisible (`1.0.0`) reste dans `app.json`, où il se relit et se décide.

**Crashlytics plutôt que rien.** C'est le prix d'entrée du passage en release : sans lui, un crash chez un testeur ne remonte que si le testeur le raconte. Analytics est laissé de côté — l'application n'a aucune donnée d'usage à collecter qui justifierait la mention RGPD qui va avec.

## Conséquences

- **Expo Go cesse de fonctionner pour ce projet.** `@react-native-firebase` embarque du code natif qu'un binaire figé ne peut pas charger ; le développement passe par un _development build_ maison, à réinstaller sur le téléphone à chaque changement de dépendance native. En échange, la contrainte qui épinglait le SDK à la version d'Expo Go disparaît : c'est nous qui décidons désormais quand monter de SDK.
- **Le keystore généré par EAS au premier build est irremplaçable.** Le perdre, c'est ne plus jamais pouvoir mettre à jour l'application installée — il faudrait la désinstaller, donc perdre la base SQLite, qui est la seule copie des données. Il est sauvegardé hors du dépôt ; la procédure est dans [deployment.md](../deployment.md).
- **`com.zackaliok.compagnonmeca` est figé** : il identifie l'app dans le keystore, dans Firebase et plus tard sur le Play Store. En changer reviendrait à publier une autre application.
- `google-services.json` est committé. Ce n'est pas un secret — il est verrouillé par le nom de package et l'empreinte de signature — et un fichier ignoré par git serait absent de l'archive envoyée à EAS.
- Firebase n'entame pas le choix local-first d'[ADR 0003](0003-local-first-repository-pattern.md) : aucune donnée métier n'y transite, seulement le binaire et les rapports de crash. Le jour où un backend arrivera, la couture reste celle décrite dans [data-layer.md](../architecture/data-layer.md), et Firebase n'a pas de raison particulière d'être le candidat.
- La distribution reste manuelle. C'est assumé le temps de faire tourner la procédure quelques fois ; l'automatiser en CI demanderait des jetons EAS et Firebase en secrets GitHub, pour un gain nul tant que les releases se comptent sur une main.
