# 0010 — Catalogue marques/modèles statique, amorcé depuis un registre européen

## Statut

Accepté

## Contexte

Ajouter un véhicule demandait de taper la marque et le modèle à la main. Rien ne rapprochait « suzuki », « SUZUKI » et « Suzuki », et l'utilisateur retapait au clavier ce que l'app aurait pu lui proposer. On voulait pouvoir sélectionner la marque puis le modèle, pour les voitures et les motos grand public.

Deux questions se posaient : où prendre les données, et où les faire vivre.

Sur la source, le réflexe — l'API NHTSA vPIC, gratuite et sans clé — ne convient pas : c'est un registre **américain**. Renault, Peugeot, Citroën et Dacia y sont absents ou squelettiques, ce qui est disqualifiant pour une app française. Ses libellés sont aussi sales (`MONSTER(NAKED STANDARD BIKE)`).

Sur l'hébergement, une API interrogée au runtime aurait été la première dépendance réseau du projet et aurait cassé la propriété hors-ligne posée par [0003](0003-local-first-repository-pattern.md) — une app d'entretien s'utilise dans un garage, en sous-sol, sans réseau.

## Décision

**La source d'amorçage est [RDW Open Data](https://opendata.rdw.nl/Voertuigen/Open-Data-RDW-Gekentekende_voertuigen/m9d7-ebf2)**, le registre d'immatriculation néerlandais : gratuit, sans clé, licence CC-0, API Socrata. C'est le marché européen (Peugeot 3ᵉ et Renault 5ᵉ du parc), il couvre les motos, et son agrégation `$group=merk&$order=count DESC` donne gratuitement le filtre « grand public » — trier par taille de parc fait tomber d'elles-mêmes les milliers de marques anecdotiques du registre, sans liste blanche à maintenir.

**Le catalogue livré est du code figé**, dans `packages/domain/src/catalog/` : `brands.data.ts`, `models.data.ts`, et les fonctions pures `listBrands` / `listModels` / `findBrand` / `toBrandSlug`. Aucun appel réseau à l'exécution.

**`scripts/build-vehicle-catalog.mjs` n'est pas une étape de build.** Il se lance à la main, écrit une proposition dans un dossier de travail, et cette proposition est relue avant d'entrer dans le repo. La relecture n'est pas une formalité : le registre stocke la dénomination d'homologation, pas la commerciale. Honda y est en codes de cadre (`RC46`, `PC37`), BMW en variantes de motorisation (`320D`), et la V-Strom de Suzuki est fichée `DL650`. Les noms committés sont les noms commerciaux, ramenés à la famille de modèle.

**Le catalogue suggère, il ne contraint pas.** `make` et `model` restent des `string` libres dans `vehicleInputSchema` — aucune migration, aucun changement de base, aucun bump de `BACKUP_VERSION`. Les champs restent des champs texte : un `<input list>` avec `<datalist>` sur le web, un `FormComboField` sur mobile. Un side-car Ural s'enregistre exactement comme avant.

Seuls `car` et `motorcycle` ont un catalogue. Un vélo ou un « autre » retrouve le formulaire d'origine, sans suggestion.

## Conséquences

- Le catalogue vieillit. Une marque qui sort en 2027 n'apparaîtra pas tant que personne ne relance le script — c'est le prix assumé du hors-ligne, et la saisie libre fait office de soupape en attendant.
- Les listes de modèles ne sont volontairement pas exhaustives : toutes les finitions et toutes les variantes disparues noieraient le champ. Une marque sans liste de modèles n'est pas un bug, elle se comporte comme avant.
- Le parc néerlandais n'est pas exactement le parc français. Les marques françaises et les deux-roues du marché FR (Alpine, les voitures sans permis, Peugeot Motocycles, MBK, Mash, Orcal) ont été ajoutés à la main, et devront l'être encore à la prochaine régénération.
- `toBrandSlug` est ce qui fait tenir l'ensemble : c'est lui qui rattache un `make` déjà en base — écrit avant l'existence du catalogue, en majuscules ou sans accent — à une marque connue, donc à ses modèles.
