# 0013 — Le contrôle technique est une entité à part, réservée aux voitures et aux motos

## Statut

Accepté

## Contexte

Un contrôle technique ressemble à un entretien : c'est daté, ça relève un kilométrage, ça coûte de l'argent et ça laisse un papier. La tentation était donc de le noter comme un `MaintenanceRecord` intitulé « Contrôle technique », avec le procès-verbal en pièce jointe — zéro ligne de code.

Trois choses le distinguent d'une intervention, et ce sont exactement les trois qu'un propriétaire vient chercher :

1. **Un contrôle a un verdict.** Favorable, défavorable pour défaillances majeures, défavorable pour défaillances critiques. Un entretien n'a pas de résultat : il a été fait ou non.
2. **Un contrôle ouvre (ou refuse) une période de validité.** « Jusqu'à quand suis-je en règle » n'est pas la même question que « quand faut-il refaire la vidange », et un `title` en texte libre ne permet à personne d'y répondre.
3. **Un contrôle relève une liste de défaillances**, classées par fonction et par gravité. C'est du texte structuré, pas une note libre : le PV en aligne parfois dix, dont certaines mineures qu'il faudra retrouver dans deux ans quand elles seront devenues majeures.

Empiler tout ça dans `description` reviendrait à ranger le procès-verbal dans un tiroir — ce que l'application est censée éviter.

Restait aussi à savoir de quels véhicules on parle. La flotte mélange voitures, motos, vélos et un `other` fourre-tout (remorques, tondeuses, tracteurs).

## Décision

**Une entité `TechnicalInspection` à part**, avec son schéma, son repository, sa table et ses écrans, à côté de `MaintenanceRecord` plutôt qu'à l'intérieur.

**Les défaillances sont intégrées au contrôle** (`defects: InspectionDefect[]`), pas stockées dans une table à elles. Une défaillance n'a aucune existence hors du procès-verbal qui l'a relevée, n'est jamais interrogée pour elle-même, et se compte en unités par contrôle : une table dédiée coûterait une jointure à chaque lecture pour rien. Même raisonnement, et même sérialisation JSON, que les pièces jointes.

**Le libellé d'une défaillance est du texte libre, sa fonction et sa gravité sont des listes fermées.** La nomenclature officielle compte plusieurs centaines d'entrées et change avec la réglementation : la recopier serait la figer, et une liste déroulante incomplète oblige à choisir « autre » une fois sur deux. `category` (dix fonctions, dans l'ordre du PV) et `severity` (mineure / majeure / critique) restent fermées parce que ce sont elles qui décident de ce que l'application affiche ensuite. Un champ `code` garde le numéro imprimé à côté du libellé — c'est ce que le centre citera à la contre-visite.

C'est le même arbitrage qu'en [0012](0012-informations-avancees-optionnelles.md), tranché dans les deux sens selon que l'ensemble est ouvert ou fermé.

**Les libellés français vivent dans le domaine**, comme ceux des informations avancées : vingt-cinq intitulés dupliqués entre web et mobile, ce sont vingt-cinq occasions de nommer une défaillance différemment d'un écran à l'autre.

**Une défaillance réparée est cochée, pas effacée** (`repaired`). Le procès-verbal ne se réécrit pas, et savoir qu'un pneu a été changé après un refus vaut mieux que de ne plus rien savoir du refus. C'est aussi ce qui permet à la fiche de dire « il reste deux défaillances à réparer avant la contre-visite » plutôt que de simplement répéter le verdict.

**Les échéances sont saisies, jamais imposées.** `suggestValidUntil` propose une date à partir de la périodicité habituelle du type de véhicule — 24 mois pour une voiture, 36 pour une moto — et `suggestCounterVisitBefore` les deux mois réglementaires après un refus. Le formulaire ne les écrit que si l'utilisateur appuie sur la proposition. Un véhicule de collection, un utilitaire, un PV étranger suivent d'autres règles ; le document que l'utilisateur a sous les yeux fait foi, pas notre table de périodicités.

Une contre-visite favorable rend au véhicule la validité ouverte par la **périodique** qu'elle vient valider, pas une nouvelle période comptée depuis elle — d'où le paramètre `periodicDate`, que les deux écrans remplissent avec la dernière périodique connue.

**Seules les voitures et les motos en passent** (`INSPECTABLE_VEHICLE_TYPES`). Un vélo n'a pas de contrôle technique, et `other` couvre des engins dont les règles n'ont rien de commun : leur inventer une périodicité produirait une information fausse plutôt qu'absente. `supportsTechnicalInspection` est la seule autorité sur la question, et les deux applications s'y réfèrent au lieu de tester `type === 'car'` chacune de leur côté. Le schéma zod, lui, ne peut pas l'imposer : il ne voit qu'un `vehicleId`, jamais le véhicule.

**Le seul contrôle qui compte est le plus récent** — les visites volontaires exclues, puisqu'elles ne mettent (ni ne remettent) personne en règle. `inspectionStanding` en tire un statut unique (`valid`, `due-soon`, `expired`, `counter-visit-due`, `counter-visit-overdue`, `none`), que les deux applications traduisent avec leurs propres couleurs.

**Un résultat favorable ne peut relever que des défaillances mineures**, vérifié par le schéma à la saisie. Un PV favorable portant une défaillance critique se contredirait sur la fiche, et c'est le genre d'incohérence qu'on ne remarque que deux ans plus tard, en cherchant pourquoi le véhicule était réputé en règle. La règle vit dans un `superRefine` sur le schéma de saisie, donc **pas** sur la forme stockée : une sauvegarde plus ancienne, ou un PV recopié autrement, doit pouvoir se relire même si l'application est devenue plus stricte depuis.

## Conséquences

- Sauvegarde JSON en **v3** (`technicalInspections`). Les fichiers v1 et v2 restent lisibles et remontent avec une liste vide — rien ici ne se recalcule, contrairement aux jalons. Voir [backup-and-export.md](../architecture/backup-and-export.md).
- Le carnet CSV d'une voiture ou d'une moto gagne deux tableaux : ses contrôles, puis les défaillances relevées à chacun. C'est la première chose qu'un acheteur demande, et la seule qui ne se déduit pas de l'historique d'entretien. Un vélo n'en a aucun.
- Le procès-verbal PDF suit exactement le régime de la facture : au plus un par contrôle, stocké localement, hors sauvegarde et hors CSV. Les défaillances **saisies**, elles, partent dans les deux — c'est précisément pourquoi le formulaire demande de les recopier plutôt que de se contenter du fichier.
- Le kind d'`Attachment` gagne `inspection-report`, et les helpers « au plus un PDF de ce type » deviennent génériques (`packages/domain/src/attachments/pdf.ts`), la facture comme le PV s'y adossant.
- **Pas d'intégration au moteur de rappels pour l'instant.** Une échéance de contrôle technique est une date fixe, pas un jalon glissant projeté depuis l'historique : elle ne se comporte comme aucune des deux natures d'entretien à venir de [0007](0007-maintenance-milestones-vs-planned-entretiens.md). L'échéance est affichée sur la fiche du véhicule et sur l'écran dédié, avec son statut ; en faire un rappel demanderait de trancher ce qu'est un rappel qui ne glisse pas, et ça n'a pas encore été fait. En attendant, un utilisateur qui veut être relancé peut planifier un entretien à la date de son échéance.
- Deux nouvelles tables (`technicalInspections` côté Dexie, `technical_inspections` côté SQLite), sans migration de données : une table ajoutée arrive vide, chez tout le monde.
