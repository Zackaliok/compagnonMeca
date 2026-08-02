# 0009 — Le web adopte la maquette, et la palette repart dans le paquet partagé

## Statut

Accepté. Remplace la décision de [0008](0008-mobile-owns-its-palette.md), dont il exécute la sortie prévue.

## Contexte

[0008](0008-mobile-owns-its-palette.md) laissait le mobile porter ses propres valeurs de couleur, le temps que le web reste sur son apparence d'origine. Une maquette web est arrivée depuis (`CompagnonMecaWeb.dc.html`) : même identité que la maquette mobile — neutres chauds, accent orange, chiffres en monospace — mais dans une mise en page de bureau, avec une barre latérale permanente, un en-tête par écran et des panneaux à deux colonnes.

Les deux applications visent donc désormais la même identité visuelle. La palette dupliquée que 0008 assumait n'a plus de raison d'être : elle ne séparait pas deux identités, elle protégeait le web d'un changement qu'il n'avait pas demandé. Il le demande maintenant.

Restaient deux questions à trancher, et elles n'ont rien à voir avec les couleurs :

1. **Ce que la maquette montre et que l'application n'a pas.** Un compte utilisateur nommé, des alertes par e-mail, un onglet « pièces montées », un bouton d'export PDF. Rien de tout cela n'existe : l'app est locale, sans compte ni serveur ([0003](0003-local-first-repository-pattern.md)), et [0007](0007-maintenance-milestones-vs-planned-entretiens.md) a explicitement écarté toute notification hors application.
2. **Ce que l'application a et que la maquette range ailleurs.** Le calendrier montrait « à effectuer » et « entretiens passés » côte à côte ; la maquette sépare l'agenda (ce qui vient) du journal (ce qui a été fait).

## Décision

**La palette redevient partagée.** Les valeurs de `apps/mobile/theme.config.js` sont remontées dans `packages/design-tokens` (`colors.ts`, `semantic-colors.ts`, et le miroir `tailwind-preset.cjs`), avec le token `surface-raised` et l'échelle de rayons que le mobile avait ajoutés. Le mobile ne garde plus qu'un `fontFamily` dans son `tailwind.config.js`, parce que lui seul roule sur les polices système — le web charge les vraies familles de la maquette (Space Grotesk, Manrope, JetBrains Mono) via `next/font`.

Comme en 0008, **aucun écran n'a changé pour la palette** : ils nomment des rôles. Ce qui a demandé du travail côté web, c'est la mise en page.

**Ce que la maquette invente, l'application ne le fabrique pas.** La carte « compte » de la barre latérale devient un résumé de la flotte, l'interrupteur « alertes par e-mail » disparaît, l'onglet « pièces montées » aussi, et le champ de recherche de l'en-tête fait une vraie recherche — il emmène dans le journal avec sa requête dans l'URL. Le bouton « nouvel entretien » de l'en-tête n'ouvre pas le formulaire en modale : il demande le véhicule quand il y en a plusieurs, puis ouvre la page existante, qui sait joindre une facture et valider un rappel. Deux formulaires pour la même chose auraient divergé au premier champ ajouté.

**Deux écrans apparaissent, parce que la maquette les distingue** : `/journal` (l'historique de toute la flotte, filtrable et cherchable) et `/rappels` (ce qui est en retard ou arrive, avec de quoi le valider). Le calendrier devient l'agenda : une grille mensuelle et les échéances à venir. Les entretiens passés y restent visibles comme pastilles du mois, mais leur liste vit maintenant dans le journal.

## Conséquences

- **Une seule palette à maintenir de nouveau.** `apps/mobile/src/theme/theme-css.test.ts` compile toujours la vraie config Tailwind du mobile et vérifie que chaque token sémantique du paquet partagé arrive au runtime dans les deux schémas — le piège d'ordre des presets décrit en 0008 reste donc fermé, avec un preset de moins dans la pile.
- **`apps/mobile/theme.config.js` et `theme.config.d.ts` n'ont plus de lecteur.** Ils doivent être supprimés ; rien n'y fait plus référence.
- **Les rayons changent aussi pour le web.** `rounded-md` passe de 8 à 12 px, `rounded-lg` de 12 à 16. Comme tous les écrans web ont été redessinés dans la foulée, aucun n'a hérité d'un rayon choisi pour l'ancienne échelle.
- **La barre latérale est un composant client.** Elle affiche les véhicules et leurs scores, donc elle lit la flotte comme n'importe quel écran ; c'est une requête de plus au démarrage, déjà dédupliquée par react-query avec celles du tableau de bord.
- **Sous `lg`, la barre latérale se replie** en une rangée de liens défilante et la liste des véhicules disparaît — le garage est à un clic. La maquette ne décrit qu'un poste de bureau de 1440 px ; le reste est une extrapolation, pas une spécification.
- **Le fond d'écran de la maquette (fenêtre de navigateur dessinée, ombre portée) n'est pas repris** : c'est une mise en scène de la maquette, pas un élément de l'interface.
