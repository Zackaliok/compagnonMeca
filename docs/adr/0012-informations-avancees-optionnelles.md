# 0012 — Informations avancées : listes fermées, champs plats, saisie facultative

## Statut

Accepté

## Contexte

Le véhicule ne décrivait sa mécanique que par un champ `engine` en texte libre (« 645 cm³ · V-twin ») et un `oilGrade`. C'est assez pour reconnaître un véhicule, pas pour le décrire : ni le carburant, ni la boîte, ni les roues motrices, ni le couple n'avaient d'endroit où vivre. Le texte libre les acceptait tous — et les rendait tous illisibles pour le code : impossible de savoir si « 2T » veut dire deux temps ou deux tonnes.

[0011](0011-fiche-technique-specs-constructeur.md) avait déjà tranché ce que le registre a le droit d'affirmer d'un modèle. Restait la moitié que le registre ne connaîtra jamais : ce que le propriétaire, lui, sait de son exemplaire.

Trois tensions à arbitrer :

1. **La saisie coûte.** Onze questions mécaniques à l'ajout d'un véhicule, c'est un formulaire qu'on abandonne. Or aucune de ces informations n'est nécessaire pour enregistrer un entretien — la seule chose que l'application doit vraiment savoir faire.
2. **Toutes les questions ne valent pas pour tous les véhicules.** Un vélo n'a pas de portes, une moto électrique n'a pas de cylindres, et poser la question quand même donne un formulaire qui n'a pas l'air de savoir à qui il parle.
3. **Le registre pourrait remplir une partie de ces champs** — mais ce sont les valeurs du _modèle_, et 0011 vient précisément de séparer ce que le registre affirme de ce que l'utilisateur affirme.

## Décision

**Des listes fermées plutôt que du texte libre**, pour le type de moteur, les roues motrices, le carburant, le cycle (2/4 temps) et la boîte de vitesses. C'est l'inverse du choix fait pour `title` sur un entretien, et pour une raison mesurable : les interventions mécaniques sont un ensemble ouvert, les carburants vendus à la pompe non. Une liste fermée est ce qui permet de comparer, filtrer et traduire plus tard ; « essence » et « Essence sans plomb 95 » saisis à la main ne sont pas la même valeur.

Les clés restent techniques et stables (`premix`, `four-wheel-drive`), et **les libellés français vivent dans le domaine**, contrairement à `VEHICLE_TYPES` dont chaque app porte les siens. Deux raisons : `buildSpecSheet` écrit déjà « Cylindrée » et « Puissance » lui-même, et cinq tables de libellés dupliquées entre web et mobile, ce sont cinq occasions pour les deux applications de ne pas dire la même chose.

**Les champs sont plats sur `Vehicle`, pas imbriqués sous un objet `tech`.** Une colonne SQLite, un champ de formulaire et une ligne de CSV s'alignent alors un pour un, et un véhicule enregistré avant leur existence se relit comme « non renseigné » plutôt que comme un sous-objet vide.

**Tout est facultatif et replié par défaut.** Le formulaire s'ouvre sur la carte d'identité ; les informations avancées sont derrière un « Afficher ». Un formulaire d'édition les déplie d'emblée dès que le véhicule en porte une seule — masquer ce que quelqu'un a pris la peine de remplir est la façon dont un formulaire perd des données par accident.

**La pertinence d'un champ est calculée dans le domaine**, par `isTechFieldRelevant` (`packages/domain/src/entities/vehicle-tech.ts`), à partir de deux choses que l'utilisateur a déjà dites : le type du véhicule et son type de moteur. Les portes ne sont posées qu'à une voiture, les cylindres et le carburant disparaissent dès que le moteur est électrique, le couple et la puissance restent. Tant que le type de moteur n'est pas renseigné, **rien n'est masqué** : une première question sans réponse n'est pas une raison de retenir les suivantes.

**Le schéma, lui, ne valide pas cette pertinence.** Une voiture passée à l'électrique garde en base le nombre de cylindres qu'elle avait — repasser au thermique ne doit pas avoir coûté sa saisie à l'utilisateur. C'est la fiche qui refuse de l'afficher, pas le stockage qui refuse de l'écrire.

**Le pré-remplissage depuis le registre est déclenché par l'utilisateur, jamais automatique** (`suggestTechSpecs`). Le bouton ne remplit que les champs restés vides, et seulement les quatre que le registre tranche vraiment : cylindres, puissance, places, portes. Le carburant, la boîte et les roues motrices ne sont pas dans la table dont le catalogue est issu, et les déduire d'un nom de modèle est exactement ce que 0011 a mesuré comme non fiable.

Le déclenchement manuel n'est pas une précaution de façade : au moment où l'utilisateur appuie, ces valeurs cessent d'être celles du modèle pour devenir celles qu'il assume et pourra corriger. C'est ce qui permet à la fiche de continuer à distinguer ses deux moitiés.

**La puissance est stockée en kW**, comme la carte grise (champ P.2) et comme le registre. Les chevaux sont affichés à côté par `formatPower`, y compris sous le champ pendant la saisie — c'est le chiffre que les gens prononcent, ce n'est pas celui qu'il faut stocker deux fois.

## Conséquences

- La fiche technique a trois blocs au lieu de deux : _ce véhicule_ (identité), _mécanique_ (les informations avancées), _le modèle_ (le registre). Les deux premiers sont la parole du propriétaire, le troisième celle du catalogue.
- Le carnet d'entretien CSV les emporte : un acheteur demande la mécanique autant que l'historique.
- La sauvegarde JSON les emporte sans rien changer — elle est dérivée de `vehicleSchema`.
- Le mobile gagne la migration `0003` et onze colonnes nullables ; `bootstrap-sql.ts` les liste aussi, sans quoi elles n'existeraient que sur les installations neuves.
- Ajouter un carburant demain, c'est une entrée dans `FUELS` et son libellé : les colonnes SQLite sont du texte sans contrainte `CHECK`, zod garde les valeurs à l'entrée. Renommer une clé existante, en revanche, orpheline tous les véhicules qui la portent — c'est le prix des listes fermées, et il se paie une fois.
