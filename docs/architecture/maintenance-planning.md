# Rappels d'entretien et tableau de bord santé

Tout le calcul est dans `packages/domain/src/maintenance/`, sans dépendance à React ni à une base : les deux applications font les mêmes lectures, appellent les mêmes fonctions et affichent le résultat. Voir [ADR 0007](../adr/0007-maintenance-milestones-vs-planned-entretiens.md) pour le _pourquoi_ des deux natures d'entretien à venir.

## Le cycle d'un jalon

```mermaid
stateDiagram-v2
    [*] --> Projeté : le catalogue trouve un intervalle dépassé<br/>ou proche (horizon 1 an)
    Projeté --> EnAttente : matérialisé en base<br/>(kind milestone, status pending)
    EnAttente --> EnAttente : date dépassée →<br/>+1 semaine, +1 rappel
    EnAttente --> Ignoré : « Ignorer »<br/>(status dismissed)
    EnAttente --> Validé : « C'est fait » ou « Enregistrer… »<br/>→ un MaintenanceRecord existe
    Ignoré --> Validé : l'entretien finit par être enregistré
    Validé --> [*] : le jalon est supprimé,<br/>le suivant est projeté depuis ce record
```

`Ignoré` ne revient pas de lui-même : tant que l'ancre (`anchorRecordId`) ne bouge pas, le moteur respecte le refus. C'est l'enregistrement réel de l'entretien qui rouvre le cycle.

## Ce qui se passe au lancement

`runMaintenancePlanning()` (`maintenance/planner.ts`), appelé par `MaintenanceBriefingGate` des deux côtés :

```mermaid
sequenceDiagram
    participant App as Écran de lancement
    participant Planner as runMaintenancePlanning
    participant Repo as Repositories
    participant Popup as Résumé de flotte

    App->>Planner: au montage, une fois
    Planner->>Repo: véhicules, historique, rappels
    loop pour chaque véhicule
        Planner->>Planner: planMilestones (diff pur)
        Planner->>Repo: supprimer / mettre à jour / créer
    end
    Planner->>Repo: relire les rappels
    Planner->>Planner: rollOverdueMilestones
    Planner->>Repo: glisser les jalons dépassés (+1 semaine chacun)
    Planner-->>App: { created, updated, deleted, rolledOver }
    App->>Popup: si quelque chose est en retard ou arrive<br/>et que le résumé n'a pas déjà été vu aujourd'hui
```

Les suppressions passent avant les créations : une exécution interrompue laisse alors un jalon manquant — que le lancement suivant recrée — plutôt que deux jalons concurrents pour le même entretien.

Le même appel est rejoué après chaque écriture qui change ses entrées (`useCreateMaintenanceRecord`, `useUpdateVehicle`…), pour que l'écran soit juste immédiatement et pas au redémarrage suivant.

`runNotificationSync()` enchaîne juste derrière, et jamais avant : le planificateur vient de faire glisser d'une semaine les jalons échus, et programmer une notification depuis les anciennes dates sonnerait pour un entretien qui vient de bouger. Voir [notifications.md](notifications.md).

## Comment une date est calculée

`suggestMaintenance()` projette une occurrence de **chaque** règle applicable au type de véhicule, puis `planMilestones()` écarte les règles coupées pour ce véhicule (`disabledRuleKeys`, choisies à l'ajout) et ne garde que celles qui tombent dans l'horizon — ou qui sont déjà en retard. Une règle coupée est traitée exactement comme une règle que le catalogue n'aurait jamais eue : rien n'est projeté, et ce qu'elle avait déjà produit est supprimé.

| Entrée                           | Origine                               | Défaut si absent                                                |
| -------------------------------- | ------------------------------------- | --------------------------------------------------------------- |
| Dernier entretien de ce type     | mots-clés du catalogue sur `title`    | date d'ajout du véhicule (« jamais enregistré »)                |
| Kilométrage au dernier entretien | `mileageAtService`                    | kilométrage extrapolé à la date d'ajout                         |
| Rythme d'usage                   | premier relevé connu → fiche véhicule | moyenne par type (voiture 12 000 km/an, moto 6 000, vélo 2 000) |

Le terme kilométrique et le terme calendaire sont calculés séparément, et **le premier des deux gagne** — la convention habituelle d'un carnet d'entretien. Un rythme mesuré sur moins de 45 jours, sur moins de 100 km, ou aberrant (compteur qui recule, saisie à un zéro près) est écarté au profit de la moyenne : mieux vaut une estimation générique qu'une projection construite sur une faute de frappe.

## Le score santé

`computeVehicleHealth()` part de 100 et ne fait que descendre : un véhicule sans rien en attente est à 100 qu'il ait trois entretiens derrière lui ou trente. Le score répond à « est-ce que quelque chose attend ? », pas à « est-ce un bon véhicule ? ».

| Pénalité                                         | Poids      |
| ------------------------------------------------ | ---------- |
| Entretien en retard                              | −15 chacun |
| Semaine de retard au-delà de la première (jalon) | −2         |
| Entretien qui arrive (≤ 30 jours)                | −4 chacun  |
| Aucun entretien enregistré                       | −10        |
| Aucun entretien depuis plus de 18 mois           | −10        |

Le seuil brut est 80 (à jour) / 50 (à surveiller), **mais le statut ne peut pas être plus indulgent que la réalité** : quelque chose en retard interdit « à jour », un mois de retard impose « action requise », et le statut de la flotte n'est jamais plus doux que celui de son pire véhicule. Un résumé de flotte qui contredit la fiche juste en dessous est pire que pas de résumé.

## Où regarder le code

| Question                            | Fichier                                                                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Quels intervalles, quels mots-clés  | `maintenance/suggestion-rules.ts`                                                                                               |
| À quelle vitesse ce véhicule roule  | `maintenance/usage-rate.ts`                                                                                                     |
| Quand tombe la prochaine occurrence | `maintenance/suggest.ts`                                                                                                        |
| Que faut-il écrire en base          | `maintenance/reconcile.ts`                                                                                                      |
| Le glissement hebdomadaire          | `maintenance/roll-over.ts`                                                                                                      |
| L'orchestration au lancement        | `maintenance/planner.ts`                                                                                                        |
| Passé + à venir sur une frise       | `maintenance/calendar.ts`                                                                                                       |
| Score et statut                     | `maintenance/health.ts`                                                                                                         |
| Le contenu de la popup              | `maintenance/briefing.ts`                                                                                                       |
| Ce qui en sort en notification      | `notifications/sources/maintenance-source.ts` ([notifications.md](notifications.md))                                            |
| Le stockage                         | `apps/web/src/data/dexie-maintenance-reminder-repository.ts`, `apps/mobile/src/data/drizzle-maintenance-reminder-repository.ts` |
