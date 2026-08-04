# 0011 — Fiche technique : le registre décide de ce qui est publiable

## Statut

Accepté

## Contexte

La page véhicule montrait quatre tuiles (compteur, moteur, huile, année) et rien d'autre. On voulait une vraie fiche technique, avec les caractéristiques constructeur.

Le catalogue posé par [0010](0010-catalogue-marques-modeles-statique.md) ne contenait que des noms. Mais la table RDW dont il est issu porte aussi les caractéristiques : cylindrée, cylindres, masse, empattement, places, portes, catégorie européenne, et — via une table annexe indexée par plaque — carburant et puissance nette.

Le problème n'était donc pas d'obtenir des données, mais de savoir lesquelles ont le droit d'être affichées. Une mesure sur le registre tranche la question :

|               | cylindrée | cylindres | catégorie EU | places    | empattement |
| ------------- | --------- | --------- | ------------ | --------- | ----------- |
| Suzuki SV650S | **100 %** | **100 %** | **100 %**    | 65 %      | 50 %        |
| Yamaha MT-07  | **100 %** | **100 %** | **100 %**    | **100 %** | **100 %**   |
| VW Golf       | 16 %      | 85 %      | **100 %**    | **99 %**  | 42 %        |
| Renault Clio  | 40 %      | 55 %      | **100 %**    | **100 %** | 56 %        |

_(part du parc couverte par la valeur la plus fréquente)_

**Le nom d'un modèle détermine la mécanique d'une moto, pas celle d'une voiture.** Une SV650S fait 645 cm³, toujours. Une Golf va de 999 à 1984 cm³ et sa cylindrée la plus courante ne couvre que 16 % du parc. Ajouter l'année n'y change presque rien (46 %) — ce qui distingue deux Golf, c'est la motorisation, précisément le champ que l'utilisateur saisit déjà en texte libre.

## Décision

**Un seuil de confiance décide, pas nous.** `scripts/build-vehicle-specs.mjs` compte, pour chaque modèle, la distribution de chaque champ, et ne retient une valeur que si elle couvre **85 %** du parc de ce modèle. Rien n'est mis sur liste noire à la main : les cylindres d'un V-twin passent, la cylindrée d'une Golf ne passe pas, et le jour où une marque unifie sa gamme, la donnée réapparaît d'elle-même.

**La puissance a un seuil plus bas, à 50 %.** Son étalement est réglementaire et non mécanique : une SV650S lit 53 kW sur 69 % du parc, et 25 ou 35 kW sur le reste — la même moto bridée pour un permis A2, pas d'autres motos. À 85 % on jetterait la puissance constructeur de tout modèle jamais vendu en version bridée. Une majorité absolue suffit à identifier la valeur non bridée.

**La fiche a deux moitiés, et elles ne sont pas fusionnées** (`buildSpecSheet` dans `packages/domain/src/catalog/vehicle-specs.ts`) :

- _Ce véhicule_ — ce que l'utilisateur a saisi : marque, modèle, année, immatriculation, motorisation, huile, compteur.
- _Le modèle_ — ce que le registre affirme de tous les exemplaires.

Elles répondent à des choses différentes. Une motorisation fausse se corrige dans le formulaire ; une cylindrée fausse vient du catalogue, et aucune édition de ce véhicule n'y changera rien. Les mélanger empêcherait l'utilisateur de savoir laquelle des deux il regarde. La provenance est affichée sous la seconde.

**Les clés stockées sont les désignations du registre, normalisées** ; les noms commerciaux du catalogue leur sont rattachés à l'exécution par `findSpecs`. C'est ce qui permet à « V-Strom 650 (DL650) » de retrouver `DL650` : la règle vit dans du code testé plutôt que figée dans des données générées.

## Conséquences

- **La fiche est riche pour une moto et maigre pour une voiture.** Ce n'est pas un défaut d'implémentation, c'est ce que le registre sait. La moitié « le modèle » est alors vide, avec une phrase qui explique pourquoi plutôt qu'un tableau de tirets.
- Aucun appel réseau : les specs sont du code figé au même titre que les marques, l'app reste hors-ligne (ADR 0003).
- Aucun champ ajouté au véhicule, aucune migration : la fiche ne stocke rien, elle compose à l'affichage ce que le véhicule et le catalogue savent déjà.
- Les valeurs décrivent **le modèle, pas l'exemplaire**. Une moto rebridée, un moteur échangé ou une préparation ne s'y verront pas — le champ `engine`, libre, reste le seul endroit où l'utilisateur décrit sa mécanique à lui.
- Le seuil est un curseur : le descendre remplirait plus de fiches et les rendrait moins vraies. Il se règle dans le script, pas dans les données.
