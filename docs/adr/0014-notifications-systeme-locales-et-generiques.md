# 0014 — Notifications système : programmées localement, et génériques par construction

## Statut

Accepté. Remplace la conséquence « pas de notification système » de [l'ADR 0007](0007-maintenance-milestones-vs-planned-entretiens.md), qui l'annonçait déjà comme « le premier candidat si le besoin se confirme ».

## Contexte

La v2 a mis les rappels d'entretien **dans** l'application : le calendrier, l'écran Rappels, et la fenêtre de résumé au lancement. Le raisonnement de l'ADR 0007 tenait à une phrase : « pour un gain nul tant que l'utilisateur ouvre l'application ».

C'est précisément ce que l'usage a démenti. Un rappel d'entretien n'est pas une information qu'on va chercher, c'est une information qui doit venir : personne n'ouvre une application de gestion de flotte pour vérifier s'il ne serait pas temps de faire la vidange. Une application qu'il faut penser à ouvrir pour savoir ce qu'on a oublié demande exactement l'effort qu'elle prétend supprimer.

Deux questions se posaient donc, et une troisième derrière elles.

**Comment notifier, sans serveur ?** Le « push » au sens strict — un serveur qui réveille un appareil — suppose un backend, des identifiants FCM et APNs, une base d'abonnements, et donc un endroit où vivent des données de l'utilisateur. L'application n'a rien de tout ça et n'en veut pas ([ADR 0003](0003-local-first-repository-pattern.md)) : tout est sur l'appareil, la sauvegarde JSON est la seule copie.

**Comment ne pas devoir tout réécrire à la prochaine notification ?** Le rappel d'entretien est le premier besoin, pas le dernier : le contrôle technique arrive tout de suite après, et une assurance, une facture impayée ou une pièce commandée suivront. Un branchement direct « moteur de jalons → API de l'OS » aurait fait payer le prix fort au deuxième.

**Et le web ?** Un navigateur ne sait pas garder une notification programmée. L'API Notification Triggers n'a jamais été publiée, et un service worker ne peut pas se réveiller sur une minuterie.

## Décision

**Des notifications locales, programmées par l'appareil lui-même.** L'application calcule quoi dire et quand, puis remet la liste au système — `expo-notifications` sur le téléphone. Le téléphone tient la file et déclenche à l'heure dite, application fermée, sans réseau et sans serveur. Rien ne sort de l'appareil, ce qui est la seule forme de notification compatible avec le local-first.

**Une couche générique dans `packages/domain/src/notifications/`**, construite comme `maintenance/` : de la logique pure, un port, et une réconciliation.

- Une **source** (`NotificationSource`) est une fonction pure de la flotte vers ce qu'elle voudrait voir notifié. Deux aujourd'hui : les entretiens à venir, et les échéances de contrôle technique. **Ajouter un type de notification, c'est écrire une source et l'inscrire dans `sources/index.ts`** — les autorisations, les interrupteurs de l'utilisateur, la déduplication, la limite de file du système et l'annulation de ce qui ne s'applique plus sont déjà là, en aval.
- Un **canal** (`NotificationChannel`) est ce que l'utilisateur allume et éteint, et ce qu'Android lui laisse régler depuis les réglages du téléphone. Volontairement grossier : une ligne par _sujet_, pas par source. Plusieurs sources peuvent partager un canal.
- Un **port** (`NotificationScheduler`) que chaque application implémente sur sa plateforme, et une suite « contract » que les deux font tourner contre leur vrai adaptateur.

**La réconciliation est idempotente, par empreinte.** `planNotifications()` recalcule tout le plan à chaque lancement, `reconcileNotifications()` le compare à ce que le système tient déjà, et n'agit que sur la différence — exactement le raisonnement de `planMilestones()`. Deux lancements à une minute d'intervalle ne font aucun appel système.

**Une notification est identifiée par la clé du domaine**, qui sert d'identifiant à l'OS. Reprogrammer la même clé remplace au lieu de dupliquer, et l'empreinte voyage dans la charge utile de la notification : pas de second index à tenir à côté de la file du système, donc pas d'occasion de le voir diverger.

**Le plan est plafonné à soixante notifications**, les plus proches d'abord. iOS ne garde que les 64 notifications locales les plus proches et jette le reste sans rien dire ; une flotte de six véhicules suffit à dépasser ce seuil, et ce qui serait perdu silencieusement, ce sont les dernières — celles dont l'utilisateur ne s'est pas encore occupé.

**Sur le web, la file est la nôtre** : une table IndexedDB, vidée par l'onglet ouvert, via `registration.showNotification()` — pas `new Notification()`, qui meurt avec l'onglet et est déprécié sur Android. Un rappel tombé pendant que la machine était éteinte est rattrapé à l'ouverture, dans les douze heures.

**Le service worker sait recevoir un `push`**, alors qu'il n'y a rien pour lui en envoyer. C'est toute la moitié client du Web Push, elle coûte quinze lignes, et elle est le point de couture : le jour où un serveur existe, il envoie le même JSON et il n'y a rien à changer côté client.

**Éteintes par défaut, allumées par un geste explicite.** L'invite du système ne se présente qu'une fois par installation, et un refus est définitif de l'intérieur de l'application. La dépenser au premier lancement, avant que l'utilisateur ait un seul véhicule, c'est se la faire refuser sans recours.

**Les préférences sont un réglage d'appareil**, comme le thème : dans le stockage clé/valeur, hors de la sauvegarde JSON et hors des repositories.

## Conséquences

- **Le domaine n'a pas eu à changer.** `runMaintenancePlanning` rendait déjà la liste des rappels déclenchés, et `buildCalendar` décidait déjà de ce qui est en retard. La couche notifications lit ces deux-là ; elle n'a pas son propre avis sur ce qu'est un entretien en retard, ce qui est la seule façon de garantir que la notification et l'écran Rappels ne se contredisent jamais.
- **La synchronisation tourne après le planificateur, jamais avant.** Il vient de faire glisser les jalons échus d'une semaine : programmer depuis les anciennes dates sonnerait pour un entretien qui vient de bouger.
- **Le rappel d'une échéance dépassée est ancré sur l'échéance, pas sur l'heure du lancement.** Sinon il reculerait d'une semaine chaque fois qu'on ouvre l'application — un rappel qui s'efface poliment dès qu'on le regarde. La cadence est celle de l'ADR 0007 : une fois par semaine, jamais plus.
- **Le texte est écrit du point de vue du jour où il sera lu.** Une notification préparée trois jours à l'avance dit « dans 3 jours », pas « dans 19 jours » comme le dirait un calcul fait aujourd'hui.
- **Le contrôle technique est annoncé au moins un mois à l'avance**, quel que soit le délai choisi par l'utilisateur pour ses entretiens. Il faut appeler un centre et trouver un créneau : une notification qui prévient trois jours avant n'annonce pas une échéance, elle annonce un retard.
- **Une source ne dit rien d'un véhicule dont elle ne sait rien.** Un véhicule sans aucun contrôle technique enregistré ne déclenche pas de notification : lui inventer une échéance serait une supposition, et une supposition livrée par le système à 8h30 est pire que le silence.
- **Le web notifie moins bien que le téléphone, et l'écran le dit.** Le navigateur doit tourner. C'est utile pour qui garde l'application dans un onglet — le cas courant sur un poste de travail — et ça ne remplace pas le téléphone. La couche domaine étant la même, il n'y a rien à réécrire le jour où un serveur de push apparaît.
- **Sur Android, `expo-notifications` demande un development build** : Expo Go ne le sert plus complètement depuis le SDK 53. Le canal, l'icône et la teinte sont déclarés dans `app.json`, donc prêts pour ce build ; en attendant, sur Expo Go Android, les rappels restent ceux de l'application.
- **Rien n'a été ajouté à la sauvegarde.** La file de notifications est reconstruite depuis la flotte à chaque lancement ; c'est un cache de ce que le système doit afficher, pas une donnée. Une sauvegarde restaurée sur un autre appareil n'y allume pas les notifications, ce qui est le comportement voulu : l'autorisation n'a pas été donnée là-bas.
- **Ce qui reste à faire pour un vrai push serveur** : des clés VAPID, un endpoint auquel poster l'abonnement, et un service qui garde ces abonnements. C'est un backend, donc une révision de l'ADR 0003, et c'est la raison pour laquelle il n'y en a pas — pas un oubli.
