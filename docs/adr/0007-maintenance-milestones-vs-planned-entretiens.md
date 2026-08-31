# 0007 — Deux natures d'entretien à venir : jalon glissant et date planifiée

## Statut

Accepté

## Contexte

La v2 doit répondre à « qu'est-ce que mes véhicules attendent de moi ? » : un calendrier des entretiens à effectuer et des entretiens passés, un tableau de bord santé, et des rappels automatiques.

Deux choses très différentes se retrouvent dans ce même calendrier :

1. **Un entretien que l'utilisateur a planifié** : « contrôle technique le 15 septembre ». La date est un engagement, elle vient de lui.
2. **Une suggestion de l'application** : « la vidange devrait être faite vers octobre », déduite d'un intervalle générique (tous les 6 000 km ou 12 mois) et du dernier entretien de ce type enregistré. La date est une estimation, calculée à partir d'un kilométrage lui-même extrapolé.

Les traiter identiquement conduit à un défaut précis : soit l'application affiche « en retard » sur une date qu'elle a inventée — et l'utilisateur apprend à ignorer le rouge —, soit elle repousse discrètement une date que l'utilisateur avait choisie, et elle le contredit.

Il fallait aussi décider si les suggestions sont **calculées à la volée** ou **matérialisées** en base. Une suggestion recalculée à chaque affichage est séduisante (aucune donnée à maintenir), mais elle ne peut ni être reportée, ni être refusée, ni se souvenir qu'elle a déjà réveillé l'utilisateur trois fois.

## Décision

Une seule entité, `MaintenanceReminder`, avec un champ `kind` qui porte la différence de comportement :

- **`scheduled`** — la date vient de l'utilisateur. Elle ne bouge jamais. Passée, l'entretien se lit simplement « en retard ».
- **`milestone`** — la date vient du catalogue d'intervalles (`packages/domain/src/maintenance/suggestion-rules.ts`). Tant que le jalon n'est pas validé, chaque fois que sa date est dépassée il **glisse à la semaine suivante** et ce glissement compte pour un rappel (`postponedCount`). Comme la nouvelle date est toujours dans le futur, le glissement suivant ne peut pas arriver avant sept jours : c'est ce qui rend « une fois par semaine » vrai sans stocker de planification nulle part.

Les jalons sont **matérialisés** en base, et réconciliés à chaque lancement (`planMilestones` puis `runMaintenancePlanning`). La règle qui tient l'ensemble : un jalon est lié au `MaintenanceRecord` d'où il a été projeté (`anchorRecordId`).

- Tant que cette ancre tient, **le jalon stocké gagne** : il a peut-être glissé, il a peut-être été refusé, et un recalcul n'a pas à défaire ça.
- Dès que l'ancre bouge — l'utilisateur a enregistré cet entretien —, le jalon a fini son travail : il disparaît, et la prochaine occurrence prend sa place.

**Valider un jalon, c'est enregistrer l'entretien.** « C'est fait » écrit une fiche minimale (aujourd'hui, kilométrage de la fiche véhicule) ; « Enregistrer… » ouvre le formulaire complet pour le coût et la facture. Dans les deux cas c'est l'historique qui devient la source de vérité, et la projection suivante s'y ancre. Un jalon peut aussi être **ignoré** (`dismissed`) : il n'est pas supprimé, sinon le moteur le recréerait le lendemain matin.

Les rappels sont **dans l'application** : la fenêtre de résumé au lancement, une fois par jour au plus, et le calendrier. Pas de notification système (voir Conséquences — point depuis révisé par l'[ADR 0014](0014-notifications-systeme-locales-et-generiques.md)).

## Conséquences

- **Un jalon en retard ne montre pas une date rouge, il montre un compteur.** Comme il glisse, sa date est presque toujours dans le futur ; c'est `postponedCount` qui dit la vérité, et le calendrier lit « en retard » à partir de lui autant qu'à partir de la date. Toute lecture de statut doit passer par `buildCalendar`, jamais comparer `dueDate` à aujourd'hui à la main.
- **Le glissement ne compte pas les semaines d'avant l'existence du jalon.** Un véhicule ajouté avec quatre ans d'historique voit sa première vidange projetée deux ans dans le passé ; compter deux cents rappels pour des semaines où le véhicule n'était pas dans l'application serait un mensonge. Le point de départ est `max(dueDate, createdAt)` — voir `roll-over.ts`.
- **Les jalons sont plafonnés à un an.** Sans horizon, un véhicule neuf ouvrirait son calendrier sur une douzaine de jalons dont une courroie de distribution dans neuf ans : vrai, et inutilisable comme liste de choses à faire. Les jalons déjà en retard sont matérialisés quel que soit leur âge.
- **Le catalogue d'intervalles est générique, pas constructeur.** L'application ne sait pas quel moteur elle a en face. C'est un point de départ qui rend les premières suggestions plausibles ; un seul entretien réellement enregistré vaut mieux que toute la table, puisque la projection suivante s'y ancre. Renommer un `label` est gratuit, renommer une `key` orpheline tout ce qui est déjà en base.
- **La reconnaissance d'un entretien passé se fait par mots-clés sur le titre**, qui est du texte libre ([domain-model.md](../architecture/domain-model.md)). Les mots-clés doivent donc être spécifiques : un « frein » nu ferait passer une purge de liquide pour un changement de plaquettes. `suggestion-rules.test.ts` garde ces cas-là.
- **Le moteur tourne à chaque lancement et après chaque écriture** qui change ses entrées (entretien enregistré, kilométrage corrigé, véhicule ajouté). Il est idempotent : un second passage immédiat ne produit aucune écriture, ce que `planner.test.ts` vérifie — c'est ce qui rend sans conséquence le double montage des effets en mode strict, et une exécution interrompue rejouable.
- ~~**Pas de notification système.**~~ **Révisé par l'[ADR 0014](0014-notifications-systeme-locales-et-generiques.md).** Le raisonnement d'origine — « un gain nul tant que l'utilisateur ouvre l'application » — supposait justement ce qu'il fallait démontrer : personne n'ouvre une application de flotte pour vérifier s'il ne serait pas temps de faire la vidange. Les notifications sont désormais programmées localement par l'appareil. La prédiction, elle, s'est vérifiée : le modèle ci-dessus n'a pas eu à changer, et la couche notifications lit `runMaintenancePlanning` et `buildCalendar` sans avoir son propre avis sur ce qu'est un entretien en retard.
- **La sauvegarde passe en version 2** ([backup-and-export.md](../architecture/backup-and-export.md)). Les jalons pourraient être recalculés, mais ils portent les reports et les refus : les perdre ferait recommencer à harceler l'utilisateur sur des entretiens qu'il a déjà écartés. Les fichiers v1 restent lisibles — une sauvegarde est exactement ce qu'on ouvre après avoir perdu un appareil, et ce serait un mauvais moment pour apprendre que le fichier est trop vieux.
