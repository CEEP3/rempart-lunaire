// Rempart lunaire : toutes les données du jeu (robots, Gloubs, niveaux, atelier).
// Le moteur et l'affichage lisent ces tables : pour équilibrer, on ne touche qu'ici.

// Robots (les cartes). Temps en secondes, distances en cases.
// attenteDepart : temps avant la première pose possible ; recharge : temps entre deux poses.
export const ROBOTS = {
  capteur: {
    nom: 'Capteur solaire', cout: 50, recharge: 7.5, attenteDepart: 0, pv: 300,
    production: { premier: 5, periode: 20, valeur: 25 },
    texte: 'Fabrique des cristaux d\'énergie. Pose-les tôt, derrière les autres.',
  },
  tourelle: {
    nom: 'Tourelle à plasma', cout: 100, recharge: 5, attenteDepart: 0, pv: 300,
    tir: { periode: 1.4, degats: 20 },
    texte: 'Tire une boule de plasma sur le premier Gloub de son couloir.',
  },
  mur: {
    nom: 'Mur de régolithe', cout: 50, recharge: 30, attenteDepart: 20, pv: 4000,
    texte: 'Très solide : retient les Gloubs pendant que les tourelles tirent. Trop haut pour les sauteurs.',
  },
  mine: {
    nom: 'Mine à gravité', cout: 25, recharge: 30, attenteDepart: 20, pv: 300,
    armement: 14, degats: 1800,
    texte: 'Met 14 secondes à s\'enterrer, puis écrase le premier Gloub qui passe dessus.',
  },
  cryo: {
    nom: 'Cryo-canon', cout: 175, recharge: 7.5, attenteDepart: 0, pv: 300,
    tir: { periode: 1.45, degats: 20, lent: 8 },
    texte: 'Ses boules glacées ralentissent les Gloubs de moitié.',
  },
  double: {
    nom: 'Double tourelle', cout: 200, recharge: 7.5, attenteDepart: 0, pv: 300,
    tir: { periode: 1.45, degats: 20, nb: 2 },
    texte: 'Deux canons : deux fois plus de plasma.',
  },
  meteore: {
    nom: 'Lance-météores', cout: 125, recharge: 45, attenteDepart: 25, instant: true,
    degats: 1800, zone: 1,
    texte: 'Fait tomber un météore : écrase tout dans un carré de 3 cases sur 3.',
  },
};

// Gloubs. vitesse en cases par seconde, morsure en points de vie par seconde.
// armure : protection perdue en premier (casque, bouclier, trottinette).
export const GLOUBS = {
  base: {
    nom: 'Gloub', pv: 190, vitesse: 0.21, morsure: 70, couleur: '#7ed957',
    texte: 'Le Gloub de tous les jours. Lent, mou, mais il ne renonce jamais.',
  },
  casque: {
    nom: 'Gloub casqué', pv: 190, vitesse: 0.21, morsure: 70, couleur: '#7ed957',
    armure: { type: 'casque', pv: 370 },
    texte: 'Il a trouvé un casque de chantier. Il faut le lui faire tomber avant de l\'avoir.',
  },
  sauteur: {
    nom: 'Gloub sauteur', pv: 335, vitesse: 0.42, morsure: 70, couleur: '#c08bff',
    saut: true,
    texte: 'Rapide, il saute par-dessus le premier robot qu\'il croise. Sauf un mur : trop haut.',
  },
  bouclier: {
    nom: 'Gloub à bouclier', pv: 190, vitesse: 0.2, morsure: 70, couleur: '#6cc6ff',
    armure: { type: 'bouclier', pv: 1100 },
    texte: 'Il se cache derrière une plaque de vaisseau. Le plasma finit par la percer.',
  },
  trottinette: {
    nom: 'Gloub à trottinette', pv: 190, vitesse: 0.5, morsure: 70, couleur: '#ff8fc7',
    armure: { type: 'trottinette', pv: 260 },
    texte: 'Fonce sur sa trottinette jusqu\'au premier robot, où il tombe. Ensuite il marche.',
  },
  grand: {
    nom: 'Grand Gloub', pv: 3000, vitesse: 0.16, morsure: 0, couleur: '#4caf50',
    ecrase: 1.3, echelle: 1.55,
    texte: 'Énorme. Il écrase un robot d\'un coup. Les mines et les météores en viennent à bout.',
  },
};

// Le vaisseau-mère (boss du chapitre 1).
export const BOSS = {
  vaisseau: {
    nom: 'Vaisseau-mère', pv: 4600, renfort: 16, rayon: 20, alerteRayon: 2.4,
    texte: 'Il largue des Gloubs et vise tes robots avec son rayon. Ton plasma l\'atteint au bout des couloirs.',
  },
};

// Les défis (3e étoile). n : valeur du défi.
export const DEFIS = {
  aucunePerte: () => 'Ne perdre aucun robot',
  maxRobots: (n) => `Poser ${n} robots ou moins`,
  sans: (id) => `Gagner sans ${ROBOTS[id].nom.toLowerCase()}`,
  minCapteurs: (n) => `Avoir ${n} capteurs solaires en même temps`,
  maxDepense: (n) => `Dépenser ${n} cristaux ou moins`,
  barriere: (n) => `Aucun Gloub ne passe la colonne ${n}`,
};

// Chapitres : le lot 1 contient le premier, les autres sont annoncés.
export const CHAPITRES = [
  { id: 1, nom: 'Mer de la Tranquillité', texte: 'Les premiers Gloubs débarquent près de la base.', ouvert: true },
  { id: 2, nom: 'Face cachée', texte: 'La nuit lunaire : pas de soleil, il faut d\'autres sources d\'énergie.', etoiles: 20 },
  { id: 3, nom: 'Pôle Sud', texte: 'Glace et cratères : le terrain change tout.', etoiles: 45 },
  { id: 4, nom: 'Cratère Tycho', texte: 'Des pluies de météores abîment la base.', etoiles: 70 },
  { id: 5, nom: 'Orbite', texte: 'La station en apesanteur, et le vaisseau-mère géant.', etoiles: 95 },
];

const B = 'base', C = 'casque', S = 'sauteur', P = 'bouclier', T = 'trottinette', G = 'grand';
const grosse = (...g) => ({ grosse: true, g });

// Niveaux du chapitre 1. lignes : couloirs ouverts (0 en haut). vagues : liste de groupes de Gloubs.
// debut : arrivée du premier groupe ; intervalle : temps maximum entre deux groupes (le suivant arrive plus tôt
// si le groupe en cours est presque vaincu).
export const NIVEAUX = [
  {
    id: '1-1', nom: 'Premier contact', lignes: [2], energie: 150, cartes: ['tourelle'],
    debut: 22, intervalle: 24,
    vagues: [[B], [B], [B], [B], [B, B], grosse(B, B, B)],
    defi: ['aucunePerte'], gain: 'capteur',
    conseil: 'Touche les cristaux qui tombent, puis la tourelle, puis une case du couloir.',
  },
  {
    id: '1-2', nom: 'Le soleil se lève', lignes: [1, 2, 3], energie: 100, cartes: ['tourelle', 'capteur'],
    debut: 24, intervalle: 24,
    vagues: [[B], [B], [B], [B, B], [B], [B, B], [B, B], grosse(B, B, B, B)],
    defi: ['minCapteurs', 5], gain: 'mur',
    conseil: 'Les capteurs solaires fabriquent des cristaux : plus tu en as tôt, plus tu poses de tourelles.',
  },
  {
    id: '1-3', nom: 'Casques de chantier', lignes: [0, 1, 2, 3, 4], energie: 100,
    debut: 24, intervalle: 23,
    vagues: [[B], [B], [C], [B, B], [C], [B, C], [B, B, B], grosse(B, B, C, C, B), [B, C], grosse(B, C, C, B, B, C)],
    defi: ['sans', 'mur'], gain: 'mine',
    conseil: 'Cinq couloirs ! Le casque protège le Gloub un moment : il faut plus de plasma.',
  },
  {
    id: '1-4', nom: 'Ça saute !', lignes: [0, 1, 2, 3, 4], energie: 100,
    debut: 24, intervalle: 23,
    vagues: [[B], [B], [S], [B, C], [S, B], [B, B, C], grosse(S, B, C, S, B), [S, C], [B, B, S], grosse(S, S, C, B, B, C)],
    defi: ['maxRobots', 22], gain: 'cryo',
    conseil: 'Le sauteur passe par-dessus le premier robot. Un mur devant tes tourelles l\'arrête net.',
  },
  {
    id: '1-5', nom: 'Le tapis roulant', lignes: [0, 1, 2, 3, 4], energie: 0, special: 'tapis',
    tapis: ['tourelle', 'tourelle', 'tourelle', 'mur', 'mine', 'cryo'],
    debut: 14, intervalle: 17,
    vagues: [[B], [B, C], [B, B], [C, S], grosse(B, B, C, S, B), [C, C], [S, B, B], [B, C, S], grosse(B, C, C, S, S, B, B)],
    defi: ['barriere', 3],
    conseil: 'Niveau spécial : pas de cristaux. Les robots arrivent tout seuls sur le tapis, pose-les vite.',
  },
  {
    id: '1-6', nom: 'Boucliers levés', lignes: [0, 1, 2, 3, 4], energie: 100,
    debut: 26, intervalle: 26,
    vagues: [[B], [C], [P], [B, B], [S, C], [P, B], grosse(B, C, P, S, B), [C, P], [S, B, C], [P, B, C], grosse(P, P, C, S, B, B, C)],
    defi: ['maxDepense', 4200], gain: 'double',
    conseil: 'Le bouclier encaisse beaucoup de plasma. Le froid du cryo-canon laisse le temps de le percer.',
  },
  {
    id: '1-7', nom: 'Trottinettes en folie', lignes: [0, 1, 2, 3, 4], energie: 100,
    debut: 26, intervalle: 26,
    vagues: [[B], [T], [B, C], [T, B], [S, C], grosse(T, B, C, B), [P, T], [B, S], [T, C], grosse(T, P, S, C, T, B)],
    defi: ['sans', 'mine'], gain: 'meteore',
    conseil: 'Ils foncent ! La trottinette casse sur le premier robot : un mur loin devant les arrête.',
  },
  {
    id: '1-8', nom: 'La grande marée', lignes: [0, 1, 2, 3, 4], energie: 100,
    debut: 26, intervalle: 25,
    vagues: [[B], [C, B], [S], [T, B], [P, C], grosse(B, B, C, S, T), [P, S], [C, B], [T, S],
      grosse(P, C, S, T, B, B), [C, P], grosse(P, C, C, S, T, T, B)],
    defi: ['barriere', 4],
    conseil: 'Trois grosses vagues : prépare tous les couloirs avant la première.',
  },
  {
    id: '1-9', nom: 'Le Grand Gloub', lignes: [0, 1, 2, 3, 4], energie: 100,
    debut: 26, intervalle: 26,
    vagues: [[B], [C], [B, S], [P, B], [G], [C, T], grosse(B, C, S, T), [G], [P, S, B],
      grosse(G, C, P, B, S), [T, C], grosse(G, G, P, C, S, B)],
    defi: ['maxRobots', 34],
    conseil: 'Le Grand Gloub écrase tout. Une mine sur son chemin ou un météore, et c\'est fini pour lui.',
  },
  {
    id: '1-10', nom: 'Le vaisseau-mère', lignes: [0, 1, 2, 3, 4], energie: 100,
    debut: 24, intervalle: 24,
    vagues: [[B], [B], [C, B], [S], [P, B]],
    boss: { type: 'vaisseau', apres: 125, renforts: [B, B, C, C, S, T, P], renfortsGros: [B, C, C, S, T, P, G] },
    defi: ['barriere', 3],
    conseil: 'Le boss ! Prépare ta défense, puis vise le vaisseau : ton plasma le touche au bout des couloirs.',
  },
];

// Pièces de lune gagnées : première victoire, rejouer, et chaque nouvelle étoile.
export const GAINS = { premiere: 50, rejouer: 15, etoile: 25 };

// L'atelier : chaque amélioration a plusieurs crans (prix de chaque cran).
export const ATELIER = [
  { id: 'emplacement', nom: 'Emplacement de carte', texte: 'Une carte de plus dans ta sélection.', prix: [250, 600], icone: 'carte' },
  { id: 'energie', nom: 'Réserve d\'énergie', texte: '+50 cristaux au début de chaque niveau.', prix: [120, 300, 600], icone: 'cristal' },
  { id: 'aimant', nom: 'Aimant à cristaux', texte: 'Les cristaux se ramassent tout seuls après un instant.', prix: [200], icone: 'aimant' },
  { id: 'capteur', nom: 'Capteurs améliorés', texte: '+5 cristaux par récolte (par cran).', prix: [150, 350, 700], robot: 'capteur' },
  { id: 'tourelle', nom: 'Plasma renforcé', texte: '+20 % de dégâts pour les tourelles (par cran).', prix: [150, 350, 700], robot: 'tourelle' },
  { id: 'mur', nom: 'Régolithe compacté', texte: '+40 % de solidité pour les murs (par cran).', prix: [100, 250, 500], robot: 'mur' },
  { id: 'mine', nom: 'Mines rapides', texte: '-3 secondes d\'enfouissement (par cran).', prix: [100, 250, 500], robot: 'mine' },
  { id: 'cryo', nom: 'Froid polaire', texte: '+3 secondes de ralentissement (par cran).', prix: [150, 350, 700], robot: 'cryo' },
];

export const EMPLACEMENTS_DEPART = 6;
