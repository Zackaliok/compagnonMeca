# 0008 — Le mobile porte ses propres valeurs de couleur, pas ses propres tokens

## Statut

Remplacé par [0009](0009-web-adopts-the-maquette.md) : le web a adopté la même identité visuelle, et la palette est repartie dans `packages/design-tokens` — exactement la sortie décrite plus bas dans les conséquences. Le raisonnement reste utile pour comprendre pourquoi l'indirection de [0006](0006-theme-semantic-color-tokens.md) a permis les deux mouvements sans toucher un seul écran.

## Contexte

Une maquette a défini l'identité visuelle de l'application mobile : neutres chauds, accent orange, grands rayons, une police monospace pour tous les chiffres. Elle ne concerne que le mobile — le web n'a pas été redessiné.

[ADR 0006](0006-theme-semantic-color-tokens.md) a fait des tokens sémantiques (`surface`, `foreground-muted`, `accent`…) le vocabulaire commun aux deux applications, avec `packages/design-tokens` comme source unique. Appliquer la maquette posait donc une question désagréable : soit on change les valeurs partagées et l'app web devient orange sans que personne ne l'ait demandé, soit le mobile se met à part et on maintient deux systèmes.

Trois options :

1. **Changer les valeurs partagées.** Un seul système, fidèle à 0006. Mais le web change d'apparence comme effet de bord d'une demande qui ne le concernait pas.
2. **Un jeu de tokens mobile parallèle** — de nouveaux noms (`bg-cm-surface`…) à côté des existants. Deux vocabulaires dans une même base de code, et chaque écran à réécrire.
3. **Les mêmes tokens, d'autres valeurs.** Le mobile redéclare les variables `--cm-*` avec sa propre palette ; les écrans continuent de nommer des rôles.

## Décision

Option 3. `apps/mobile/theme.config.js` déclare la palette de la maquette et l'expose comme un preset Tailwind, chargé **après** le preset partagé dans `apps/mobile/tailwind.config.js`. Les deux déclarent `--cm-*` sur `:root` et `.dark:root` ; le dernier gagne.

C'est précisément ce que l'indirection de 0006 rendait possible : **aucun écran n'a eu à changer pour le changement de palette**. Un écran qui dit `bg-surface` a suivi tout seul. Ce qui a demandé du travail, c'est la mise en page — les rayons, la densité, la hiérarchie typographique — pas les couleurs.

Le fichier est en CommonJS et il est **la seule copie** : le plugin Metro de NativeWind résout `tailwind.config.js` par un `require()` nu, sans loader TypeScript, et le runtime lit le même module via `theme.config.d.ts`. Le paquet partagé a besoin d'un miroir `.cjs` maintenu à la main pour cette raison ; celui-ci n'en a pas, donc il n'y a rien qui puisse diverger.

Le mobile gagne aussi trois choses que le preset partagé n'a pas : un token `surface-raised` (le cran au-dessus de `surface` : pistes d'onglets, tuiles d'icônes), des familles `display`/`mono`, et une échelle de rayons plus généreuse.

## Conséquences

- **Deux palettes à maintenir, et c'est le coût assumé.** Un token ajouté au paquet partagé n'existera pas sur mobile tant qu'il n'est pas ajouté ici aussi. `apps/mobile/src/theme/theme-css.test.ts` compile la vraie config et vérifie que **chaque** token de la palette mobile arrive au runtime dans les deux schémas — donc un oubli tombe en test, pas en production.
- **Ce test épingle aussi l'ordre des presets.** Trois presets déclarent `--cm-*` à la suite et seul le dernier doit survivre ; se tromper d'ordre livrerait la palette web sur mobile, ce qui a l'air assez délibéré pour que personne ne le signale comme un bug.
- **Aligner le web plus tard est une suppression, pas une réécriture.** Déplacer les valeurs de `theme.config.js` vers `packages/design-tokens/src/colors.ts` + `semantic-colors.ts` (et son miroir `.cjs`), supprimer ce fichier et son preset. Aucun écran web à toucher, pour la même raison qu'aucun écran mobile n'a été touché ici.
- **`react-native-svg` entre dans les dépendances.** Les jauges de score et les silhouettes de véhicules sont des arcs et des tracés ; la maquette les fait en `conic-gradient` et en divs positionnés, ce qui n'a pas d'équivalent en React Native. La version est celle qu'attend le SDK 54 (`npx expo install --check` le vérifie).
- **Les polices de la maquette ne sont pas embarquées.** Space Grotesk et Manrope demanderaient trois paquets `@expo-google-fonts` et un chargement bloquant au démarrage ; `display` et `sans` prennent donc la police système, et le caractère vient de la graisse et de l'interlettrage. Seul `mono` change vraiment de famille, parce qu'il porte tous les chiffres de l'application et que c'est cette texture-là qui les fait lire comme des relevés d'instruments. Les embarquer plus tard ne touche que `theme.config.js` et le démarrage.
