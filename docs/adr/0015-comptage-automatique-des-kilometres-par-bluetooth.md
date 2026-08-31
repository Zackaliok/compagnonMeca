# 0015 — Compter les kilomètres tout seul : le Bluetooth dit quand, le GPS dit combien

## Statut

Accepté

## Contexte

Le kilométrage est le seul champ d'une fiche qui change tout seul entre deux entretiens, et celui dont dépendent toutes les échéances au km ([0013](0013-releve-compteur-edition-de-la-fiche.md)). Il est aussi le seul que l'utilisateur doive penser à relever : une fiche à jour suppose qu'on ouvre l'application en revenant du garage, ce que personne ne fait.

Restait à savoir **quand** compter, et **pour quel véhicule**.

Trois déclencheurs possibles pour « je suis en train de rouler » :

1. **La vitesse GPS.** Marche pour tout le monde… et pour le train, l'autobus et le siège passager. Elle ne dit rien du véhicule, et surveiller la position en permanence pour trouver les moments où l'on roule est le pire compromis batterie/vie privée possible.
2. **Un boîtier OBD.** Précis, et il donne le vrai compteur. Il faut l'acheter, il ne se monte pas sur une moto, et aucun vélo n'en a.
3. **Une connexion Bluetooth.** Le téléphone se connecte à l'autoradio en s'asseyant dans la voiture, à l'intercom en démarrant la moto. C'est gratuit, c'est déjà là, ça ne consomme rien, et surtout **ça désigne un véhicule** — ce qu'aucun capteur ne sait faire.

L'asymétrie qui fait toute la difficulté : une voiture a un autoradio, et un autoradio n'est monté que dans une voiture — l'appareil _est_ le véhicule. Un intercom de moto suit son propriétaire d'une machine à l'autre, et deux motards du même modèle de casque s'annoncent pareil. L'information ne suffit pas, et aucune donnée supplémentaire du téléphone ne permet de trancher.

## Décision

**Le Bluetooth déclenche, le GPS mesure.** La connexion ouvre un trajet, la déconnexion le ferme ; entre les deux, la distance est la somme des segments GPS, filtrée (`tracking/distance.ts` : précision annoncée sous 50 m, déplacement au-dessus de 20 m, vitesse sous 300 km/h). Un téléphone immobile en parking souterrain produit des positions à cinquante mètres les unes des autres ; sans ces trois filtres, un arrêt vaut deux kilomètres.

**Un appareil est lié à un ou plusieurs véhicules** (`BluetoothDeviceLink.vehicleIds`). Un seul : le trajet lui revient sans rien demander. Plusieurs : l'application demande, **à la fin du trajet seulement**. Personne ne répond à une question posée pendant qu'il met ses gants, et à l'arrivée la réponse est encore fraîche. La question est construite dans le domaine (`tripAttributionPrompt`) pour que la notification système et la fenêtre au retour dans l'application posent exactement la même, dans les mêmes mots.

**L'attribution est calculée à la fermeture, pas à l'ouverture.** Entre les deux, l'utilisateur a pu lier une deuxième moto à son intercom. Ce qu'il a sous les yeux en arrivant, c'est l'état d'aujourd'hui — et les candidats sont recroisés avec la flotte réelle, pour ne jamais proposer un véhicule vendu depuis.

**Un trajet est écrit en base dès la connexion**, avant d'avoir parcouru un mètre, et sa distance est réécrite toutes les vingt secondes. Un téléphone qui tue l'application en route ne prévient personne ; au lancement suivant, un trajet resté `active` est refermé avec ce qui avait été écrit. Vingt kilomètres sûrs valent mieux que trente inventés.

**Porter les kilomètres au compteur est rejouable.** `Trip.appliedMileage` retient le compteur atteint : c'est à la fois le garde-fou contre le double comptage et ce qui permet de dire « le compteur est passé à 32 480 km ». L'ordre d'écriture est délibéré — la fiche d'abord, le trajet ensuite : une coupure entre les deux laisse un trajet que le prochain lancement rejouera, et c'est `appliedMileage`, encore vide, qui empêchera alors de compter deux fois.

**Un trajet déjà porté au compteur ne se réattribue plus.** Le corriger voudrait dire retirer les kilomètres au premier véhicule, or un compteur ne descend pas ([0013](0013-releve-compteur-edition-de-la-fiche.md)) : on laisserait une fiche fausse derrière soi pour en réparer une autre. L'écran le dit, et renvoie au relevé manuel.

**Le compteur reste un entier.** La mesure est fractionnaire, un compteur ne l'est pas, et écrire « 32 480,4 km » donnerait à une estimation l'apparence d'un relevé. L'arrondi est symétrique et s'annule sur la durée ; les trajets d'un demi-kilomètre, eux, n'arrivent jamais jusque-là — ils sont écartés à la fermeture (`MIN_TRIP_KM`), parce qu'une connexion faite en sortant la moto du garage n'est pas un trajet.

**Un appareil inconnu ne déclenche rien.** Mesurer les trajets de quelqu'un parce qu'il a branché des écouteurs serait une surprise désagréable : le domaine préfère ne rien compter à compter à tort.

**Rien ne quitte l'appareil.** Les positions ne sont ni stockées ni transmises : elles entrent dans une somme et sont oubliées. Un trajet retient une distance, deux horodatages et un appareil — pas un tracé. C'est la même promesse que le reste de l'application ([0003](0003-local-first-repository-pattern.md)), et ici elle porte sur la donnée la plus sensible qu'elle ait jamais touchée.

**La détection Bluetooth est derrière un port** (`apps/mobile/src/tracking/bluetooth-monitor.ts`), avec une implémentation « indisponible » par défaut. Expo Go ne sait pas faire de Bluetooth : aucune API du SDK 54 n'expose les appareils connectés en Bluetooth classique (A2DP/HFP), et les bibliothèques qui le font embarquent du code natif, donc exigent un development build — déjà prévu en phase 2 de [deployment.md](../deployment.md) pour Crashlytics. Plutôt que de faire dépendre la fonctionnalité de ce calendrier, tout ce qui est en amont et en aval est écrit et testé dès maintenant, et le trajet se démarre à la main en attendant. Le jour où un moniteur natif est enregistré, rien d'autre ne bouge. Voir [trip-tracking.md](../architecture/trip-tracking.md) pour le moniteur à brancher.

**La mesure a lieu sur le mobile, pas sur le web.** Le navigateur ne voit pas l'autoradio du téléphone — l'API Web Bluetooth ne connaît que le BLE, et seulement après un appairage explicite dans un onglet ouvert — et une page ouverte n'accompagne personne en moto. Le web lit les trajets, répond aux questions en retard et lie les appareils, ce qui se fait mieux au clavier qu'au pouce sur le bord de la route.

## Conséquences

- Deux entités (`BluetoothDeviceLink`, `Trip`), deux repositories, deux tables de chaque côté, et **sauvegarde JSON en v4**. Les trajets sont des faits : la mesure a eu lieu une fois, personne ne saura la refaire, et `appliedMileage` doit repartir avec eux ou le nouvel appareil recompterait des kilomètres déjà comptés. Les fichiers v1 à v3 restent lisibles et remontent sans trajet ni appareil.
- `Trip.vehicleId` est **nullable**, ce qu'aucune autre entité ne se permet. Un trajet existe avant qu'on sache à qui il revient : c'est précisément le cas que la fonctionnalité doit traiter, et le rendre obligatoire reviendrait à devoir deviner.
- **Un seul trajet à la fois.** Deux appareils liés connectés en même temps mesureraient deux fois le même déplacement, et l'utilisateur se retrouverait à arbitrer un trajet fantôme.
- Un trajet écarté est **écarté, pas supprimé** : c'est ce qui empêche l'application de reposer une question déjà tranchée, et un trajet qui disparaît est un trajet dont on se demande où il est passé.
- La suppression d'un véhicule emporte ses trajets attribués, retire sa référence des appareils, et supprime les appareils qui ne désignaient que lui.
- **Mesure au premier plan uniquement pour l'instant.** Un téléphone rangé dans une poche, écran éteint, cesse de recevoir des positions et le trajet se ferme sur ce qui avait été mesuré. Mesurer en tâche de fond demande `expo-task-manager` et la permission « toujours », donc le même development build que la détection Bluetooth : les deux limites tombent ensemble.
- **Pas de notification système ici.** La question de fin de trajet est prête à être notifiée — `tripAttributionPrompt` rend déjà une clé stable, un titre court, un corps et une route — mais le moteur de notifications arrive dans une PR à part. En attendant, la question est posée au retour dans l'application.
