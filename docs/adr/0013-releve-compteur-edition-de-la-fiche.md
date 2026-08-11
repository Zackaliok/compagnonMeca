# 0013 — Relever le compteur : une édition de la fiche, pas un historique de relevés

## Statut

Accepté

## Contexte

Le kilométrage est le seul champ de la fiche qui change tout seul entre deux entretiens, et c'est celui dont dépend tout le reste : `estimateDailyMileage` en tire la vitesse d'usage, `projectedMileageOn` en tire la date de chaque jalon au km, et le « il reste 1 200 km » affiché partout n'est vrai que si le compteur l'est. Un compteur laissé à sa valeur d'il y a un an ne rend pas l'application fausse d'un coup — elle continue d'extrapoler — mais il l'empêche de se corriger.

Or, jusqu'ici, le mettre à jour voulait dire ouvrir le formulaire complet du véhicule, faire défiler jusqu'au champ, et le réenregistrer en entier. C'est le coût d'un geste qu'on devrait faire chaque mois.

Deux questions à trancher :

1. **Faut-il garder l'historique des relevés ?** Une table de relevés datés serait plus riche : une vraie courbe d'usage, et une estimation qui ne dépend plus de deux points.
2. **Que vaut un relevé qui contredit ce qui est connu ?** Un compteur ne descend pas, mais un doigt qui glisse, si.

## Décision

**Pas de table de relevés. Un relevé est une édition de la fiche**, et `updatedAt` le date — ce que `estimateDailyMileage` lisait déjà comme la date du kilométrage courant avant que ce module existe. L'historique est donc celui des entretiens, qui portent chacun leur `mileageAtService` : ce sont des relevés datés que l'utilisateur saisit déjà, pour une raison qu'il a de toute façon.

Une table de plus voudrait dire une migration sur les deux moteurs de stockage, une entrée dans la sauvegarde JSON, un écran pour la relire et la corriger, et une deuxième source de vérité pour le kilométrage courant. Le gain — une courbe plus fine — ne se voit nulle part dans l'application telle qu'elle est : ni le score santé ni les jalons ne demandent mieux que « combien de km par jour ». Le jour où quelque chose le demandera, les entretiens auront de toute façon fourni les points.

**Le plancher d'un relevé est le chiffre le plus élevé connu**, fiche ou entretien confondus (`lastKnownMileage`), et descendre en dessous est refusé, pas averti. C'est la seule erreur de saisie que l'application peut détecter avec certitude. Le message dit d'où vient le plancher, parce que la correction n'est pas au même endroit selon la réponse : le journal si c'est un entretien, le formulaire du véhicule si c'est la fiche. Le formulaire complet, lui, ne pose aucune de ces conditions — c'est ce qui rend la sortie de secours praticable.

**Un bond invraisemblable est averti, pas refusé** (`checkMileageReading`, seuil à 800 km/jour). Il attrape le chiffre en trop — 32 000 tapé 320 000 — sans jamais interdire un long voyage, parce qu'aucun seuil ne sait faire la différence à coup sûr.

**L'estimation n'est proposée que si l'historique la porte.** `suggestMileageToday` refuse de proposer un chiffre déduit de la moyenne française par type de véhicule : cette moyenne est assez bonne pour placer un jalon dans la bonne saison ([0007](0007-maintenance-milestones-vs-planned-entretiens.md)), elle ne l'est pas pour écrire un nombre que la fiche présentera ensuite comme un relevé. Un jalon estimé s'annonce comme une estimation ; un compteur, non.

**Les incréments rapides sont dimensionnés par type de véhicule** (`mileageSteps`) : +100/+500/+1000 pour une voiture, +10/+50/+100 pour un vélo. C'est ce qui sépare « éditer une fiche » de « relever un compteur », et ça ne coûte qu'une fonction.

## Conséquences

- Le relevé se fait là où le compteur se lit : la tuile « Compteur » de la fiche véhicule est le déclencheur, dans les deux applications — un `<dialog>` natif sur le web, une feuille par le bas sur mobile.
- Il passe par `useUpdateVehicle`, donc la replanification tourne derrière : mettre à jour le compteur redate immédiatement tous les jalons au km, ce qui est précisément la raison de le faire.
- Aucune migration, aucun changement de schéma, rien à ajouter à la sauvegarde : `withMileage` réécrit la fiche par le schéma existant.
- Un entretien saisi avec un zéro de trop bloque les relevés suivants jusqu'à correction. C'est le prix d'un plancher fiable, et le message dit où aller.
