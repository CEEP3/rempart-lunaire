# Rempart lunaire

Défendre une base sur la Lune, couloir par couloir, contre les Gloubs. Un jeu du studio CEEP3.

**Jouer :** <https://serveur.tail43c9a7.ts.net/rempart-lunaire/> (téléphone en paysage, tablette ou PC).

## Le jeu

Les Gloubs avancent sur 5 couloirs vers la base. On ramasse les cristaux d'énergie (ceux qui tombent du ciel et
ceux des capteurs solaires) et on pose des robots sur la grille de 5 × 9 cases pour les arrêter. Si un Gloub
atteint la base, le drone balai de son couloir nettoie tout, une seule fois. S'il en passe un autre : perdu.

- **Chapitre 1 « Mer de la Tranquillité »** : 10 niveaux, dont un niveau spécial (le tapis roulant) et le boss
  (le vaisseau-mère).
- **7 robots** : capteur solaire, tourelle à plasma, mur de régolithe, mine à gravité, cryo-canon, double
  tourelle, lance-météores. Un nouveau robot gagné presque à chaque niveau.
- **6 Gloubs** : Gloub, casqué, sauteur, à bouclier, à trottinette, Grand Gloub.
- **3 étoiles par niveau** : gagner, sans drone balai, et un défi propre au niveau.
- **L'atelier** : les pièces de lune gagnées améliorent les robots, la réserve d'énergie, les places de cartes,
  l'aimant à cristaux.
- Sauvegarde sur l'appareil, appli installable (PWA), jouable hors ligne.

Commandes : toucher (ou cliquer) une carte puis une case, ou glisser la carte sur la case. Appui long (ou clic
droit) sur une carte, un robot ou un Gloub : sa fiche. Bouton de vitesse ×1, ×2, ×3. Glisser le doigt sur
les cristaux les ramasse. Sur PC : touches 1 à 8 pour les cartes, R pour recycler, Échap pour la pause.

Les chapitres 2 à 5, le mode héroïque, la Survie et le défi du jour arrivent dans les lots suivants (voir la
proposition `propositions/2026-12-20-rempart-lunaire.md` du dépôt Studio).

## Technique

HTML, CSS et JavaScript sans dépendance, tout est dessiné au canvas 2D par le code (aucune image) et les sons sont
fabriqués par WebAudio.

| Fichier | Rôle |
| --- | --- |
| `js/donnees.js` | Robots, Gloubs, niveaux, défis, atelier : **pour équilibrer, on ne touche qu'ici**. |
| `js/moteur.js` | Le moteur sans affichage : pas fixe de 1/30 s, hasard à graine (même graine = même partie). |
| `js/dessin.js` | Les dessins (robots, Gloubs, cristaux, décor, vaisseau). |
| `js/vue.js` | La vue en perspective : passe des cases du jeu aux pixels de l'écran, et inversement. |
| `js/jeu.js` | L'application : écrans, commandes, sauvegarde (`localStorage`, clé `rempart-lunaire`), effets. |
| `js/son.js` | Les sons. |

## Tests

```sh
npm test            # moteur + équilibre : un joueur robot joue chaque niveau
npm run bilan       # tableau détaillé de l'équilibre, niveau par niveau
```

Le joueur robot « malin » doit gagner chaque niveau (au moins 4 parties sur 6) ; le « paresseux » (tourelles
seules) doit perdre souvent à partir du niveau 6. `tests/ui/parcours.mjs` joue un parcours complet dans Chromium
(Playwright) et vérifie qu'il n'y a aucune erreur JavaScript.

## Sur le serveur

`Dockerfile` + `Caddyfile` (petit serveur dans le conteneur) + `compose.yml` (port 127.0.0.1:3018). Le déployeur du
serveur CEEP3 reconstruit le jeu après chaque fusion sur `main`.
