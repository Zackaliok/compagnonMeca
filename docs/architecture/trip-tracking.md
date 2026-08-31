# Comptage automatique des kilomètres

Comment un trajet se mesure tout seul, à qui il revient, et ce qu'il fait au compteur.
Le pourquoi de chaque arbitrage est dans [ADR 0015](../adr/0015-comptage-automatique-des-kilometres-par-bluetooth.md).

## En une phrase

Le Bluetooth dit **quand** on roule et **avec quoi** ; le GPS dit **combien** ; et quand l'appareil désigne plusieurs véhicules, l'application demande **lequel**, à l'arrivée.

## Le trajet, de bout en bout

```mermaid
sequenceDiagram
    participant BT as Bluetooth
    participant T as TripTracker
    participant GPS
    participant DB as Repositories
    participant U as Utilisateur

    BT->>T: connecté (autoradio / intercom)
    T->>DB: la liaison de cet appareil ?
    DB-->>T: 1 ou n véhicules, ou rien
    Note over T: rien, ou comptage désactivé → on n'ouvre pas de trajet
    T->>DB: créer le trajet (active, 0 km)
    T->>GPS: écouter les positions
    loop pendant le trajet
        GPS-->>T: position
        Note over T: segment filtré puis additionné
        T->>DB: distance réécrite (au plus toutes les 20 s)
    end
    BT->>T: déconnecté
    T->>DB: fermer le trajet

    alt < 0,5 km
        Note over T: écarté — sortir la moto du garage n'est pas un trajet
    else un seul véhicule candidat
        T->>DB: attribué + compteur mis à jour
    else plusieurs candidats
        T->>U: « Quel véhicule ? »
        U-->>T: le choix
        T->>DB: attribué + compteur mis à jour
    end
```

## Où vit quoi

| Couche                                         | Rôle                                                                                                                                                            |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/domain/src/tracking/`                | Tout le raisonnement, sans téléphone : mesure d'un segment, machine à états d'une session, attribution, application au compteur, agrégats, texte de la question |
| `packages/domain/src/entities/` et `schemas/`  | `BluetoothDeviceLink`, `Trip`                                                                                                                                   |
| `packages/domain/src/repositories/`            | `BluetoothDeviceLinkRepository`, `TripRepository` (contrats + suites « contract » dans `testing/`)                                                              |
| `apps/mobile/src/tracking/`                    | Les ports plateforme (Bluetooth, GPS) et `TripTracker`, qui les tient ensemble                                                                                  |
| `apps/mobile/app/trajets.tsx`, `appareils.tsx` | Les écrans : répondre, relire, lier                                                                                                                             |
| `apps/web/src/app/trajets`, `appareils`        | Les mêmes, au clavier — sans mesure                                                                                                                             |

Le domaine ne sait pas ce qu'est un profil A2DP et n'a pas à l'apprendre : il ne voit qu'une adresse, un nom, et des positions.

## Les trois filtres du GPS

Un téléphone immobile produit des positions à cinquante mètres les unes des autres. Une somme naïve de segments transforme un arrêt en deux kilomètres, alors chaque relevé passe trois épreuves (`tracking/distance.ts`) :

| Filtre     | Seuil                        | Ce qu'il écarte                                          |
| ---------- | ---------------------------- | -------------------------------------------------------- |
| `accuracy` | précision annoncée > 50 m    | Le point donné par le réseau plutôt que par le satellite |
| `jitter`   | déplacement < 20 m           | La dérive d'un GPS à l'arrêt                             |
| `speed`    | > 300 km/h entre deux points | Le saut du GPS qui se rattrape en sortant d'un tunnel    |

Un segment refusé **ne déplace pas le point d'origine** : sinon vingt sauts de quinze mètres refusés un par un finiraient quand même par déplacer l'origine de trois cents mètres — exactement la dérive qu'on voulait écarter. Le temps continuant d'avancer, un saut refusé pour vitesse redevient plausible au relevé suivant et le comptage repart tout seul.

## Le compteur

`applyTripToOdometer` est le seul endroit de l'application où le kilométrage bouge sans que personne ne l'ait tapé. Il obéit donc aux mêmes règles que le relevé manuel : il passe par `withMileage`, donc par le schéma du véhicule, et il ne fait jamais descendre le compteur.

Deux garanties, à connaître avant d'y toucher :

- **`appliedMileage` est le garde-fou.** Un trajet dont il est rempli ne sera jamais rejoué, quoi qu'il arrive ensuite. C'est ce qui rend l'opération rejouable, et c'est ce qui doit survivre à une sauvegarde/restauration.
- **La fiche est écrite avant le trajet.** Dans cet ordre, une coupure entre les deux laisse un trajet que le prochain lancement rejouera, et `appliedMileage` — encore vide — empêchera alors le double comptage. L'ordre inverse perdrait les kilomètres.

Le compteur reste un entier ; la mesure, elle, garde son dixième de kilomètre. Voir l'ADR pour l'arbitrage.

## Brancher la détection Bluetooth

Aujourd'hui `getBluetoothMonitor()` rend `unavailableBluetoothMonitor` : Expo Go ne sait pas écouter le Bluetooth classique, et l'application est encore épinglée dessus (`apps/mobile/AGENTS.md`). Les trajets se démarrent donc à la main depuis l'écran **Appareils**.

Le jour du development build (phase 2 de [deployment.md](../deployment.md)), il n'y a **qu'un fichier à écrire** — le reste, du filtrage GPS à la question posée, est déjà là et déjà testé :

1. Ajouter la bibliothèque native (`react-native-bluetooth-classic` côté Android, qui expose les appareils appairés et les événements de connexion des profils audio).
2. Écrire un `BluetoothMonitor` qui l'enveloppe : `getAvailability`, `requestAccess`, `listConnectedDevices`, `listKnownDevices`, `subscribe`.
3. L'enregistrer au démarrage, avant le premier rendu : `registerBluetoothMonitor(nativeMonitor)`.

Les permissions Android sont déjà déclarées dans `app.json` (`BLUETOOTH_CONNECT`, et la localisation pour la mesure).

Rien d'autre ne change : `TripTracker` écoute déjà, `mergeDevices` sait déjà recoller un appareil vu à une liaison connue, et l'écran Appareils affichera les appareils réels au lieu de ceux ajoutés à la main.

## Ce que la fonctionnalité ne fait pas encore

- **Mesurer en tâche de fond.** Un téléphone rangé, écran éteint, cesse d'envoyer des positions ; le trajet se ferme sur ce qui avait été mesuré. Demande `expo-task-manager` et la permission « toujours », donc le même development build.
- **Notifier.** La question de fin de trajet est construite par le domaine sous la forme qu'attend un moteur de notifications (clé stable, titre court, corps, route). Quand celui-ci arrivera, une source de notifications se réduira à envelopper `tripAttributionPrompts` — voir l'ADR.
- **Réattribuer un trajet déjà compté.** Un compteur ne descend pas ; l'écran renvoie au relevé manuel.
