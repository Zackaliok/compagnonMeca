# compagnonMeca

Application de gestion de flotte de véhicules (voiture, moto, vélo...) et de leur historique mécanique : fiche véhicule, journal d'entretiens passés, calendrier des entretiens à venir avec rappels automatiques, et tableau de bord santé.

## Structure du monorepo

```
apps/
  web/                  Application web (Next.js, App Router)
  mobile/                Application mobile (Expo, Android — voir docs/deployment.md)
packages/
  domain/                 Entités, schémas de validation, interfaces repository, logique métier pure
  design-tokens/           Couleurs (clair/sombre), espacements et typo partagés entre web et mobile
  config-typescript/       tsconfig partagés
  config-eslint/            Config ESLint partagée
docs/
  adr/                     Décisions d'architecture (ADR)
  architecture/             Documentation détaillée + diagrammes (Mermaid)
```

Les deux applications sont indépendantes (pas de code UI partagé) mais consomment la même logique métier via `packages/domain`.

## Documentation

- [docs/adr/](docs/adr/) — décisions d'architecture (pourquoi ce choix, pas juste quoi)
- [docs/architecture/data-layer.md](docs/architecture/data-layer.md) — couche de données et couture vers un futur backend, avec diagrammes
- [docs/architecture/domain-model.md](docs/architecture/domain-model.md) — modèle de données (entités, relations)
- [docs/architecture/maintenance-planning.md](docs/architecture/maintenance-planning.md) — rappels automatiques, jalons glissants et score santé, avec diagrammes
- [docs/architecture/backup-and-export.md](docs/architecture/backup-and-export.md) — sauvegarde JSON, restauration et carnet d'entretien CSV par véhicule
- [docs/architecture/trip-tracking.md](docs/architecture/trip-tracking.md) — comptage automatique des kilomètres : déclenchement Bluetooth, mesure GPS, attribution
- [docs/deployment.md](docs/deployment.md) — fabriquer et distribuer l'APK mobile (EAS Build + Firebase App Distribution)
- READMEs par package : [packages/domain](packages/domain/README.md), [packages/design-tokens](packages/design-tokens/README.md), [apps/web](apps/web/README.md), [apps/mobile](apps/mobile/README.md)

## Prérequis

- Node.js >= 20
- pnpm 10.x (`corepack enable` ou `npm i -g pnpm`)

## Installation

```bash
pnpm install
```

## Développement

```bash
pnpm dev:web       # démarre l'app web sur http://localhost:3000
pnpm dev:mobile     # démarre Expo (scanner le QR code avec Expo Go, ou touche a/w pour Android/web)
```

## Qualité

```bash
pnpm lint           # ESLint sur tout le monorepo
pnpm typecheck       # TypeScript sur tout le monorepo
pnpm test            # tests unitaires (Vitest)
pnpm check            # les trois d'un coup
```

Un hook pre-commit (Husky + lint-staged) relance automatiquement ESLint/Prettier sur les fichiers modifiés avant chaque commit.

## Release mobile

L'application mobile se distribue en APK via EAS Build et Firebase App Distribution — pas encore par les stores. La procédure complète (outils, keystore, Crashlytics, checklist de release) est dans [docs/deployment.md](docs/deployment.md), et les choix derrière dans [ADR 0014](docs/adr/0014-distribution-mobile-eas-firebase.md).

```bash
pnpm --filter mobile build:android
```

## Statut

**v1** : gestion de la flotte (ajout/édition de véhicules, avec photo), historique mécanique (journal d'entretiens, avec une facture PDF par entretien), sauvegarde/export (JSON restaurable pour toute la flotte, CSV par véhicule à donner à un acheteur ou à un garage) et thème clair/sombre (suit l'appareil, ou forcé depuis l'écran Réglages).

**v2** : rappels d'entretien automatiques et tableau de bord santé.

- **Calendrier** par véhicule ou pour toute la flotte : ce qu'il reste à faire d'un côté, les entretiens passés de l'autre. Sur le web, les deux ont chacun leur écran — l'agenda (grille du mois et échéances à venir) et le journal (tout l'historique, filtrable et cherchable).
- **Deux natures d'entretien à venir.** Un entretien que vous planifiez tombe à la date exacte que vous choisissez et n'en bouge jamais. Un jalon suggéré par l'application est une estimation, déduite des intervalles du type de véhicule et de votre historique : tant qu'il n'est pas validé, il glisse à la semaine suivante et vous le rappelle une fois par semaine.
- **Résumé au lancement** : une fois par jour au plus, et seulement s'il y a quelque chose à dire, une fenêtre récapitule ce qui attend chaque véhicule.
- **Score santé** par véhicule et pour la flotte — non pas « est-ce un bon véhicule ? » mais « est-ce que quelque chose attend ? ».

Pas de notification hors application (ni push mobile, ni notification navigateur) : les rappels sont dans l'application. Voir [ADR 0007](docs/adr/0007-maintenance-milestones-vs-planned-entretiens.md) pour ce choix et le reste des décisions de la v2, et [docs/adr/](docs/adr/) pour ce qui a été volontairement laissé de côté pour plus tard.

**v3** : le contrôle technique, pour les voitures et les motos.

- **Un contrôle par visite**, avec sa nature (périodique, contre-visite, volontaire), son verdict (favorable, défaillances majeures, défaillances critiques), le centre, le kilométrage relevé, le coût et le n° de procès-verbal.
- **Toutes les défaillances, en détail** : une ligne par point noté sur le PV — la fonction contrôlée, la gravité, le libellé tel qu'il est écrit, le code de la nomenclature, une note. Y compris les mineures, qui n'obligent à rien mais deviennent majeures au contrôle suivant. Chacune se coche « réparée » au fil des travaux, sans disparaître de l'historique.
- **Le vrai procès-verbal en pièce jointe** (PDF), au même régime que les factures d'entretien : il reste sur l'appareil. Les défaillances saisies, elles, partent dans la sauvegarde et dans le carnet CSV.
- **L'échéance suivie** : la fiche du véhicule dit s'il est en règle, jusqu'à quand, ou combien de défaillances restent à réparer avant la contre-visite. L'application propose une date d'après la périodicité habituelle (2 ans pour une voiture, 3 pour une moto) sans jamais l'imposer — c'est le PV qui fait foi.

Voir [ADR 0013](docs/adr/0013-controle-technique-entite-dediee.md) pour pourquoi c'est une entité à part et pourquoi un vélo n'en a pas.

**v4** : le comptage automatique des kilomètres.

- **Le Bluetooth dit quand vous roulez, le GPS dit combien.** Se connecter à l'autoradio de la voiture ou à l'intercom de la moto ouvre un trajet ; la déconnexion le ferme, et les kilomètres parcourus vont sur le compteur du véhicule — sans rien taper.
- **Un appareil, un ou plusieurs véhicules.** Un autoradio n'est monté que dans une voiture : le trajet lui revient sans rien demander. Un intercom suit son propriétaire d'une moto à l'autre : l'application demande laquelle, **à la fin du trajet seulement**, jamais au moment de partir.
- **Rien ne quitte l'appareil.** Les positions entrent dans une addition et sont oubliées : un trajet retient une distance, deux horaires et un appareil, jamais un tracé.
- **Corrigeable de bout en bout.** Un trajet trop court est écarté, un trajet de passager se refuse d'un appui, et chaque trajet dit exactement à quel chiffre il a porté le compteur.

La détection Bluetooth demande un build de développement (voir [ADR 0015](docs/adr/0015-comptage-automatique-des-kilometres-par-bluetooth.md)) ; en attendant, un trajet se démarre à la main depuis l'écran Appareils, et tout le reste fonctionne à l'identique.

**Fiche véhicule** : au-delà de la marque et du modèle, un véhicule peut être décrit — type de moteur, roues motrices, carburant, cycle 2/4 temps, cylindres, puissance, couple, boîte de vitesses, portes, places, diamètre des jantes. Tout est facultatif et replié par défaut : le formulaire ne pose que les questions qui valent pour le véhicule en cours (une moto n'a pas de portes, une électrique n'a pas de cylindres), et un bouton reprend du registre européen ce qu'il connaît du modèle sans jamais l'imposer. Ce qui est renseigné apparaît sur la fiche technique et part dans le carnet d'entretien CSV. Voir [ADR 0012](docs/adr/0012-informations-avancees-optionnelles.md).

**Compteur** : le kilométrage se relève depuis la tuile « Compteur » de la fiche, sans repasser par le formulaire — c'est le seul champ qui change tout seul entre deux entretiens, et celui dont dépendent toutes les échéances au km. Le champ s'ouvre pré-rempli, avec des incréments dimensionnés au type de véhicule et, quand l'historique le permet, le chiffre que le compteur devrait afficher aujourd'hui. Un relevé sous ce qui est déjà connu est refusé, un bond invraisemblable est signalé sans être bloqué. Voir [ADR 0013](docs/adr/0013-releve-compteur-edition-de-la-fiche.md).

**Identité visuelle** : les deux applications suivent la même maquette — neutres chauds, accent orange, chiffres en monospace, silhouettes de véhicules — chacune dans sa forme. Le mobile a une barre d'onglets et un ajout en trois étapes ; le web une barre latérale permanente, un en-tête par écran et des panneaux à deux colonnes. La palette vit dans `packages/design-tokens` et les écrans ne nomment que des rôles (`bg-surface`), ce qui a permis de la déplacer deux fois sans en toucher un seul. Voir [ADR 0009](docs/adr/0009-web-adopts-the-maquette.md), [apps/web](apps/web/README.md) et [apps/mobile](apps/mobile/README.md).
