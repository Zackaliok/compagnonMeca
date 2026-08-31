# Notifications

Tout le calcul est dans `packages/domain/src/notifications/`, sans dépendance à React, à une base ni à une API de plateforme : les deux applications font les mêmes lectures, appellent les mêmes fonctions, et se contentent de remettre le résultat à leur système. Voir [ADR 0014](../adr/0014-notifications-systeme-locales-et-generiques.md) pour le _pourquoi_ — notamment pourquoi ce sont des notifications **locales** et pas un push serveur.

## La forme générale

```mermaid
flowchart TD
    subgraph domaine["packages/domain/src/notifications"]
        sources["sources/<br/>entretiens · contrôle technique · …"]
        plan["planNotifications()<br/>canaux éteints, dates passées,<br/>doublons, tri, plafond 60"]
        reconcile["reconcileNotifications()<br/>diff par empreinte"]
        port{{"NotificationScheduler<br/>(port)"}}
        sources --> plan --> reconcile --> port
    end

    fleet[("véhicules · historique<br/>rappels · contrôles")] --> sources
    prefs["préférences<br/>(réglage d'appareil)"] --> plan

    port -.implémenté par.-> mobile["ExpoNotificationScheduler<br/>file tenue par l'OS"]
    port -.implémenté par.-> web["WebNotificationScheduler<br/>file tenue dans IndexedDB"]

    mobile --> os["notifications locales iOS / Android"]
    web --> runner["NotificationRunner<br/>vide la file tant qu'un onglet est ouvert"] --> sw["service worker<br/>showNotification()"]
```

## Ajouter un type de notification

C'est le point d'extension, et c'est tout ce qu'il y a à faire :

1. Écrire une source dans `notifications/sources/` — une fonction pure de la flotte vers une liste d'`AppNotification`, avec `deadlineReminderInstant()` pour la date.
2. L'inscrire dans `DEFAULT_NOTIFICATION_SOURCES` (`sources/index.ts`).
3. La rattacher à un canal existant, ou en ajouter un dans `channels.ts` si c'est un nouveau sujet pour l'utilisateur.

Les autorisations, les interrupteurs, la déduplication, la limite de file du système et l'annulation de ce qui ne s'applique plus sont en aval : ils fonctionnent sans rien savoir de la nouvelle source. Ce que la source ne doit **pas** faire : parler à l'OS, écrire quoi que ce soit, ou avoir son propre avis sur ce qu'est un entretien en retard — ça, c'est `buildCalendar`.

| À écrire                 | Où                                          |
| ------------------------ | ------------------------------------------- |
| La règle « quoi, quand » | `notifications/sources/<sujet>-source.ts`   |
| L'inscription            | `notifications/sources/index.ts`            |
| Un nouveau sujet         | `notifications/channels.ts`                 |
| Les cas de test          | à côté de la source, et dans `plan.test.ts` |

## Ce qui se passe au lancement

`runNotificationSync()` (`notifications/run.ts`), appelé par `MaintenanceBriefingGate` des deux côtés, **juste après** `runMaintenancePlanning()` :

```mermaid
sequenceDiagram
    participant App as Écran de lancement
    participant Planner as runMaintenancePlanning
    participant Sync as runNotificationSync
    participant Repo as Repositories
    participant OS as File du système

    App->>Planner: au montage, une fois
    Planner-->>App: jalons échus glissés d'une semaine
    App->>Sync: puis, et jamais avant
    Sync->>Sync: éteintes ? autorisation ? → tout annuler
    Sync->>Repo: véhicules, historique, rappels, contrôles
    Sync->>Sync: planNotifications (sources → plan trié, plafonné)
    Sync->>OS: lire ce qui est déjà en attente
    Sync->>Sync: reconcileNotifications (diff par empreinte)
    Sync->>OS: annuler d'abord
    Sync->>OS: programmer ensuite
    Sync-->>App: { scheduled, cancelled, unchanged }
```

L'ordre planificateur → notifications n'est pas décoratif : le planificateur vient de faire glisser les jalons échus d'une semaine, et programmer depuis les anciennes dates sonnerait pour un entretien qui vient de bouger.

Les annulations passent avant les programmations, comme pour les jalons : une exécution interrompue laisse un rappel manquant — que le lancement suivant recrée — plutôt que deux notifications pour le même entretien.

## Pourquoi une empreinte plutôt qu'un simple « déjà programmé »

`notificationDigest()` résume tout ce qui, s'il changeait, rendrait la notification en attente périmée : la date, le titre, le texte, la destination. Le comparer permet à la synchronisation de ne rien faire quand rien n'a bougé — deux lancements à une minute d'intervalle ne coûtent qu'une lecture.

L'empreinte voyage **dans la charge utile de la notification**, pas dans une table à nous : la clé du domaine sert d'identifiant système, l'empreinte est relue depuis la file elle-même, et il n'y a donc pas de second index susceptible de diverger de ce que le système tient vraiment.

Ni l'une ni l'autre des plateformes ne permet de modifier une notification en attente : une notification changée est annulée puis reprogrammée.

## Quand ça sonne

`deadlineReminderInstant()` (`notifications/delivery.ts`) est la seule frontière du domaine entre une date de calendrier (`2026-09-15`) et un instant. Elle répond, dans l'ordre :

1. `échéance − délai choisi`, à l'heure choisie, si c'est encore devant ;
2. sinon le jour de l'échéance, à la même heure, si c'est encore devant ;
3. sinon la prochaine occurrence hebdomadaire **comptée depuis l'échéance**.

Le troisième point est ce qui rend la fonction stable : deux exécutions le même jour donnent le même instant, donc la même empreinte, donc aucune reprogrammation. Ancrer la cadence sur « maintenant » reculerait le rappel d'une semaine chaque fois qu'on ouvre l'application — un rappel qui s'efface poliment dès qu'on le regarde.

Le texte, lui, est écrit du point de vue du **jour où il sera lu** : une notification préparée trois jours à l'avance dit « dans 3 jours », pas « dans 19 jours ».

| Réglage     | Défaut  | Ce qu'il change                                                 |
| ----------- | ------- | --------------------------------------------------------------- |
| `timeOfDay` | `08:30` | l'heure locale de livraison                                     |
| `leadDays`  | `3`     | le préavis pour un entretien                                    |
| —           | 30 j    | le préavis minimum pour un contrôle technique, non négociable   |
| —           | 7 j     | la cadence d'une échéance dépassée, comme les jalons (ADR 0007) |
| —           | 60      | le plafond de notifications en attente (limite iOS : 64)        |
| —           | 400 j   | l'horizon : au-delà, on attend un prochain lancement            |

## Les deux plateformes

|                                    | Mobile (`expo-notifications`)     | Web (service worker)                  |
| ---------------------------------- | --------------------------------- | ------------------------------------- |
| Qui tient la file                  | l'OS                              | une table IndexedDB, à nous           |
| Application fermée                 | oui                               | non : l'onglet doit tourner           |
| Rappel manqué                      | sans objet                        | rattrapé à l'ouverture, dans les 12 h |
| Canaux réglables par l'utilisateur | oui, sur Android                  | non : une seule autorisation par site |
| Limite                             | 64 notifications en attente (iOS) | aucune, mais la file est la nôtre     |

Le web ne peut pas faire mieux : l'API Notification Triggers n'a jamais été publiée, et un service worker ne se réveille pas sur une minuterie. `public/sw.js` sait néanmoins recevoir un `push` — c'est toute la moitié client du Web Push, prête pour le jour où un serveur existerait.

Sur Android, `expo-notifications` demande un development build (Expo Go ne le sert plus complètement depuis le SDK 53). Le canal, l'icône et la teinte sont déclarés dans `apps/mobile/app.json`.

## Ce qui n'est pas sauvegardé

Ni les préférences, ni la file. Les préférences sont un réglage d'appareil, comme le thème : l'autorisation se donne par installation, et une sauvegarde restaurée sur une autre machine n'a pas à y allumer les notifications. La file, elle, est reconstruite depuis la flotte à chaque lancement — c'est un cache de ce que le système doit afficher, pas une donnée.

## Tests

- `notifications/*.test.ts` dans le domaine : les sources, le plan, la réconciliation, la stabilité de la cadence.
- `runNotificationSchedulerContractTests` (`domain/testing`) tourne contre les trois implémentations du port — le fake en mémoire, l'adaptateur Expo (module natif remplacé, sous Node) et l'adaptateur web (sur `fake-indexeddb`). Ce qu'elle garantit est exactement ce sur quoi la réconciliation repose : une clé identifie une notification d'un lancement à l'autre, et l'empreinte revient telle qu'elle est partie.
