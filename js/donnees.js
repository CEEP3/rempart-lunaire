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
  pile: {
    nom: 'Pile à fusion', cout: 25, recharge: 7.5, attenteDepart: 0, pv: 300,
    production: { premier: 4, periode: 18, valeur: 20 },
    texte: 'Petite et pas chère. Fabrique moins que le capteur, mais marche aussi la nuit.',
  },
  perforant: {
    nom: 'Rayon perforant', cout: 125, recharge: 7.5, attenteDepart: 0, pv: 300,
    tir: { periode: 1.6, degats: 18, rayon: 9 },
    texte: 'Un rayon qui traverse tous les Gloubs de son couloir d\'un coup. Parfait contre les groupes.',
  },
  foreuse: {
    nom: 'Foreuse', cout: 75, recharge: 15, attenteDepart: 0, instant: true, effet: 'foreuse',
    texte: 'Rebouche une bouche de gelée : plus aucun Gloub n\'en sortira, et la case redevient libre.',
  },
  catapulte: {
    nom: 'Catapulte', cout: 150, recharge: 7.5, attenteDepart: 0, pv: 300,
    tir: { periode: 2.4, degats: 45, lob: true },
    texte: 'Lance des cailloux par-dessus tout : les boucliers ne servent à rien contre elle.',
  },
  tri: {
    nom: 'Tri-canon', cout: 250, recharge: 7.5, attenteDepart: 0, pv: 300,
    tir: { periode: 1.5, degats: 20, tri: true, antiAerien: true },
    texte: 'Tire dans son couloir et dans les deux voisins. Il vise aussi en l\'air : ballons et réacteurs.',
  },
  souffleur: {
    nom: 'Souffleur à gaz', cout: 100, recharge: 25, attenteDepart: 10, instant: true, effet: 'souffle',
    texte: 'Une grosse bourrasque : tous les Gloubs volants partent dans l\'espace, les autres reculent d\'une case.',
  },
  dome: {
    nom: 'Dôme protecteur', cout: 125, recharge: 20, attenteDepart: 10, pv: 2000, protege: true,
    texte: 'Protège les robots autour de lui (3 cases sur 3) des météores et des rayons. Il s\'use à chaque coup.',
  },
  torche: {
    nom: 'Torche à plasma', cout: 150, recharge: 7.5, attenteDepart: 0, pv: 300,
    tir: { periode: 1.2, degats: 55, rayon: 2.2 },
    texte: 'Une flamme très forte, mais courte : elle brûle tout sur 2 cases.',
  },
  aimant: {
    nom: 'Aimant géant', cout: 100, recharge: 7.5, attenteDepart: 0, pv: 300,
    aimant: { periode: 9, portee: 3 },
    texte: 'Arrache casques, boucliers et cuirasses des Gloubs proches (dans son couloir et les deux voisins).',
  },
  laser: {
    nom: 'Canon laser', cout: 325, recharge: 7.5, attenteDepart: 0, pv: 300,
    tir: { periode: 1.8, degats: 40, rayon: 9 },
    texte: 'Le plus puissant : un laser qui traverse tout le couloir.',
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
  rageur: {
    nom: 'Gloub rageur', pv: 190, vitesse: 0.21, morsure: 70, couleur: '#ff6b5a',
    armure: { type: 'antenne', pv: 150 }, rage: { vitesse: 0.4, morsure: 120 },
    texte: 'Quand il perd son antenne, il se met en colère : il court et mord deux fois plus fort.',
  },
  divisible: {
    nom: 'Gloub double', pv: 420, vitesse: 0.21, morsure: 70, couleur: '#ffd54a',
    division: 'mini',
    texte: 'Quand il est vaincu, il se coupe en deux petits Gloubs.',
  },
  mini: {
    nom: 'Mini Gloub', pv: 100, vitesse: 0.36, morsure: 40, couleur: '#ffe58a', echelle: 0.65,
    texte: 'Petit et rapide. Né d\'un Gloub double ou lancé par un titan.',
  },
  mineur: {
    nom: 'Gloub mineur', pv: 190, vitesse: 0.3, morsure: 70, couleur: '#c79a63',
    souterrain: 2.5,
    texte: 'Il creuse sous tes robots et ressort près de la base. Sous terre, rien ne le touche.',
  },
  patineur: {
    nom: 'Gloub patineur', pv: 300, vitesse: 0.48, morsure: 70, couleur: '#9fe7ff',
    freine: true,
    texte: 'Il glisse très vite et ne freine qu\'en arrivant sur un robot. Ensuite il marche.',
  },
  ballon: {
    nom: 'Gloub à ballon', pv: 190, vitesse: 0.25, morsure: 70, couleur: '#7ed957',
    armure: { type: 'ballon', pv: 20 }, vol: true,
    texte: 'Il vole au-dessus des robots. Seuls le tri-canon, le souffleur et les météores l\'atteignent. Ballon crevé : il marche.',
  },
  cuirasse: {
    nom: 'Gloub cuirassé', pv: 190, vitesse: 0.19, morsure: 70, couleur: '#7ed957',
    armure: { type: 'cuirasse', pv: 1300 },
    texte: 'Une armure de métal complète. L\'aimant géant la lui arrache d\'un coup.',
  },
  jetpack: {
    nom: 'Gloub à réacteur', pv: 280, vitesse: 0.36, morsure: 70, couleur: '#ffa64d',
    vol: true,
    texte: 'Il vole vite, tout le long du couloir. Il faut le tri-canon, le souffleur ou un météore.',
  },
  titan: {
    nom: 'Titan gloubesque', pv: 5600, vitesse: 0.13, morsure: 0, couleur: '#3f9a46',
    ecrase: 1.0, echelle: 1.85, lance: 'mini',
    texte: 'Le plus gros des Gloubs. À moitié vaincu, il lance un mini Gloub loin derrière tes défenses.',
  },
};


const B = 'base', C = 'casque', S = 'sauteur', P = 'bouclier', T = 'trottinette', G = 'grand';
const grosse = (...g) => ({ grosse: true, g });

// Niveaux. lignes : couloirs ouverts (0 en haut). vagues : liste de groupes de Gloubs.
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

// Les boss (un par chapitre). attaque : ce qu'il fait toutes les `periode` secondes, après `alerte` secondes de visée.
// rayon : détruit un robot ; bouche : creuse une bouche de gelée ; gel : gèle un robot `gel` secondes ;
// meteores : fait tomber `nb` météores annoncés. Les dômes protecteurs parent les rayons, le gel et les météores.
export const BOSS = {
  vaisseau: {
    nom: 'Vaisseau-mère', pv: 4600, renfort: 16, attaque: 'rayon', periode: 20, alerte: 2.4,
    texte: 'Il largue des Gloubs et vise tes robots avec son rayon. Ton plasma l\'atteint au bout des couloirs.',
  },
  ver: {
    nom: 'Ver des cratères', pv: 6000, renfort: 16, attaque: 'bouche', periode: 14, alerte: 2.4,
    texte: 'Il creuse des bouches de gelée au milieu du terrain. Rebouche-les à la foreuse, et tire au bout des couloirs.',
  },
  glacier: {
    nom: 'Gloub glacier', pv: 8500, renfort: 12, attaque: 'gel', periode: 15, alerte: 2.4, gel: 10,
    texte: 'Il gèle tes robots pendant 10 secondes. Un dôme protecteur à côté d\'eux les abrite.',
  },
  asteroide: {
    nom: 'Astéroïde vivant', pv: 9500, renfort: 13, attaque: 'meteores', periode: 15, alerte: 0, nb: 4,
    texte: 'Il détache des morceaux de lui-même qui tombent sur ta base. Les dômes les arrêtent.',
  },
  amiral: {
    nom: 'Vaisseau amiral', pv: 10500, renfort: 14, attaque: 'rayon', periode: 13, alerte: 2.4, double: true,
    texte: 'Le plus grand vaisseau des Gloubs : deux rayons à la fois, et des renforts sans arrêt.',
  },
};

// Les défis (3e étoile). n : valeur du défi.
export const DEFIS = {
  aucunePerte: () => 'Ne perdre aucun robot',
  maxRobots: (n) => `Poser ${n} robots ou moins`,
  sans: (id) => `Gagner sans ${ROBOTS[id].nom.toLowerCase()}`,
  minCapteurs: (n) => `Avoir ${n} robots producteurs en même temps`,
  maxDepense: (n) => `Dépenser ${n} cristaux ou moins`,
  barriere: (n) => `Aucun Gloub ne passe la colonne ${n}`,
  bouches: (n) => `Reboucher ${n} bouches de gelée`,
};

// Chapitres. etoiles : étoiles nécessaires (en plus d'avoir vaincu le boss du chapitre d'avant).
// theme : décor du terrain.
export const CHAPITRES = [
  { id: 1, nom: 'Mer de la Tranquillité', texte: 'Les premiers Gloubs débarquent près de la base.', theme: 'mer' },
  { id: 2, nom: 'Face cachée', texte: 'La nuit lunaire : pas de soleil, il faut d\'autres sources d\'énergie. Et des bouches de gelée s\'ouvrent.', etoiles: 15, theme: 'nuit' },
  { id: 3, nom: 'Pôle Sud', texte: 'Glace et cratères : les Gloubs glissent, et on ne construit pas partout.', etoiles: 35, theme: 'glace' },
  { id: 4, nom: 'Cratère Tycho', texte: 'Des pluies de météores abîment la base. Et les Gloubs ont trouvé du métal.', etoiles: 55, theme: 'tycho' },
  { id: 5, nom: 'Orbite', texte: 'La station spatiale, et le vaisseau amiral des Gloubs.', etoiles: 75, theme: 'orbite' },
];

const R = 'rageur', D = 'divisible', M = 'mineur', K = 'patineur', Y = 'ballon', U = 'cuirasse', J = 'jetpack', X = 'titan';

// Ce qui est commun aux niveaux d'un chapitre.
const nuit = { nuit: true, energie: 175, debut: 30, intervalle: 24 };
const pole = { energie: 100, debut: 26, intervalle: 23 };
const tycho = { energie: 100, debut: 26, intervalle: 23, pluie: { periode: 24, premier: 40, nb: 1 } };
const orbite = { energie: 100, debut: 26, intervalle: 23, cielRapide: true };
const tous = [0, 1, 2, 3, 4];

NIVEAUX.find((n) => n.id === '1-10').gain = 'pile';

NIVEAUX.push(
  // ---------- Chapitre 2 : Face cachée ----------
  {
    ...nuit, id: '2-1', nom: 'Nuit noire', lignes: tous,
    vagues: [[B], [B], [C], [B, B], [C, B], grosse(B, B, C, C), [S, B], [C, C], [T, B], grosse(C, C, S, B, B, T)],
    defi: ['sans', 'capteur'], gain: 'perforant',
    conseil: 'La nuit, deux fois moins de cristaux tombent du ciel, et les capteurs solaires tournent au ralenti. Les piles à fusion, elles, marchent toujours.',
  },
  {
    ...nuit, id: '2-2', nom: 'Les bouches de gelée', lignes: tous, bouches: [[1, 6], [3, 7]],
    vagues: [[B], [C], [B, B], [S], [C, B], grosse(B, C, S, B), [P], [C, S], [B, T], grosse(P, C, S, B, B)],
    defi: ['aucunePerte'], gain: 'foreuse',
    conseil: 'Ces flaques sont des bouches : à chaque grosse vague, un Gloub en sort. Et on ne construit rien dessus.',
  },
  {
    ...nuit, id: '2-3', nom: 'Antennes rouges', lignes: tous, bouches: [[0, 7], [2, 6], [4, 5]],
    vagues: [[B], [R], [B, C], [R, B], [S, C], grosse(R, B, C, B), [R, T], [C, P], [R, S], grosse(R, R, C, P, B, S)],
    defi: ['bouches', 3],
    conseil: 'La foreuse rebouche les bouches. Le Gloub rageur, lui, s\'énerve quand il perd son antenne : il court et mord deux fois plus fort.',
  },
  {
    ...nuit, id: '2-4', nom: 'Coupés en deux', lignes: tous, bouches: [[1, 7], [3, 6]],
    vagues: [[B], [D], [B, C], [D, B], [R, C], grosse(D, B, C, R), [D, S], [P, C], [D, T], grosse(D, D, R, P, C, B)],
    defi: ['maxRobots', 32],
    conseil: 'Le Gloub double se coupe en deux mini Gloubs quand il est vaincu. Le rayon perforant touche tous les Gloubs du couloir d\'un coup.',
  },
  {
    id: '2-5', nom: 'Tapis de minuit', lignes: tous, energie: 0, special: 'tapis', nuit: true, bouches: [[1, 5], [3, 6]],
    tapis: ['tourelle', 'tourelle', 'perforant', 'perforant', 'mur', 'mine', 'cryo', 'foreuse'],
    debut: 14, intervalle: 17,
    vagues: [[B], [B, C], [D], [C, R], grosse(B, B, C, R, D), [C, C], [R, B, D], [B, C, S], grosse(B, C, D, R, S, B, C)],
    defi: ['barriere', 3],
    conseil: 'Niveau spécial : les robots arrivent sur le tapis. Garde une foreuse pour les bouches.',
  },
  {
    ...nuit, id: '2-6', nom: 'Sous la poussière', lignes: tous,
    vagues: [[B], [M], [B, C], [M, B], [R, C], grosse(M, B, C, R), [M, D], [C, P], [M, S], grosse(M, M, R, D, C, B)],
    defi: ['sans', 'mur'],
    conseil: 'Le Gloub mineur creuse sous tes robots et ressort près de la base. Garde des tireurs dans les deux premières colonnes.',
  },
  {
    ...nuit, id: '2-7', nom: 'La lune qui bave', lignes: tous, bouches: [[0, 6], [1, 4], [2, 7], [3, 5], [4, 6]],
    vagues: [[B], [C], [R, B], [D, C], [M, C], grosse(R, B, D, C, S), [T, R], [P, M, B], [D, C, R], grosse(R, D, M, P, C, B, R)],
    defi: ['bouches', 5],
    conseil: 'Cinq bouches ! Rebouche-les avant la première grosse vague, ou elles t\'enverront cinq Gloubs à chaque fois.',
  },
  {
    ...nuit, id: '2-8', nom: 'Marée noire', lignes: tous, bouches: [[2, 6]],
    vagues: [[B], [C, B], [R], [D, B], [M, C], grosse(B, C, R, D, T), [P, R, C], [M, D, B], [T, S, R],
      grosse(P, R, D, M, C, B, C), [C, R, D], grosse(P, R, R, D, M, C, B, S)],
    defi: ['barriere', 4],
    conseil: 'Trois grosses vagues, de tout. Prépare tous les couloirs, et pense aux mineurs.',
  },
  {
    ...nuit, id: '2-9', nom: 'Géants de l\'ombre', lignes: tous,
    vagues: [[B], [C], [D, B], [R, C], [G], [D, T], grosse(B, R, D, M), [G], [P, D, B],
      grosse(G, R, D, C, M), [R, C], grosse(G, G, D, R, C, B)],
    defi: ['maxDepense', 5500],
    conseil: 'Les Grands Gloubs reviennent, dans le noir. Mines et météores, comme avant.',
  },
  {
    ...nuit, id: '2-10', nom: 'Le Ver des cratères', lignes: tous,
    vagues: [[B], [C], [R, B], [D], [M, C]],
    boss: { type: 'ver', apres: 125, renforts: [B, C, C, R, D, M, T], renfortsGros: [C, R, D, D, M, P, G] },
    defi: ['bouches', 4], gain: 'catapulte',
    conseil: 'Le boss ! Le ver creuse des bouches de gelée dans ton terrain : garde des foreuses prêtes.',
  },

  // ---------- Chapitre 3 : Pôle Sud ----------
  {
    ...pole, id: '3-1', nom: 'La banquise', lignes: tous, glace: [1, 3], crateres: [[0, 4], [4, 3]],
    vagues: [[B], [K], [B, C], [K, B], [R, C], grosse(K, B, C, R), [K, D], [P, C], [K, T], grosse(K, K, R, D, C, P)],
    defi: ['aucunePerte'],
    conseil: 'Sur la glace (couloirs bleus), les Gloubs vont plus vite. Le patineur, lui, ne freine qu\'en arrivant sur un robot.',
  },
  {
    ...pole, id: '3-2', nom: 'Champ de cratères', lignes: tous, glace: [2],
    crateres: [[0, 3], [0, 6], [1, 5], [2, 2], [3, 4], [3, 7], [4, 5]],
    vagues: [[B], [C], [K, B], [R], [D, C], grosse(K, B, R, C), [M, D], [P, K], [R, S], grosse(K, R, D, M, P, C)],
    defi: ['maxRobots', 30], gain: 'tri',
    conseil: 'On ne construit pas dans les cratères : place tes robots autour.',
  },
  {
    ...pole, id: '3-3', nom: 'Ballons au vent', lignes: tous, glace: [0, 4],
    vagues: [[B], [Y], [B, C], [Y, B], [K, C], grosse(Y, B, C, K), [Y, R], [P, Y], [D, K], grosse(Y, Y, R, D, C, K)],
    defi: ['sans', 'meteore'], gain: 'souffleur',
    conseil: 'Les Gloubs à ballon volent au-dessus de tes robots. Le tri-canon tire en l\'air : un tir crève le ballon.',
  },
  {
    ...pole, id: '3-4', nom: 'Vent du pôle', lignes: tous, glace: [1, 2, 3], crateres: [[2, 5]],
    vagues: [[B], [Y, K], [C, B], [Y, R], [K, D], grosse(Y, Y, K, C, B), [M, Y], [K, P], [Y, D, R], grosse(Y, Y, K, K, R, P, C)],
    defi: ['aucunePerte'],
    conseil: 'Beaucoup de ballons. Le souffleur à gaz les envoie tous dans l\'espace d\'un coup.',
  },
  {
    id: '3-5', nom: 'Réserve limitée', lignes: tous, special: 'budget', ciel: false, energie: 2300, glace: [2],
    cartes: ['tourelle', 'double', 'cryo', 'mur', 'mine', 'tri', 'meteore'],
    debut: 18, intervalle: 22,
    vagues: [[B], [C], [K, B], [Y], [C, R], grosse(B, K, Y, C), [P], [K, D], grosse(Y, R, K, C, B)],
    defi: ['maxDepense', 1900],
    conseil: 'Niveau spécial : aucune énergie ne tombe, et pas de capteurs. Tu as 2300 cristaux pour tout le niveau.',
  },
  {
    ...pole, id: '3-6', nom: 'Les mineurs du pôle', lignes: tous, glace: [0, 2, 4], crateres: [[1, 6], [3, 3]],
    vagues: [[B], [M], [K, B], [M, Y], [R, C], grosse(M, K, Y, R), [M, D], [P, Y], [M, K], grosse(M, M, Y, K, D, C)],
    defi: ['barriere', 2],
    conseil: 'Les mineurs ressortent près de la base. Une catapulte ou une tourelle en première colonne les attend.',
  },
  {
    ...pole, id: '3-7', nom: 'Froid et colère', lignes: tous, glace: [1, 3], crateres: [[2, 4]],
    vagues: [[B], [R], [D, K], [R, Y], [D, C], grosse(R, D, K, Y, C), [R, M], [D, P], [K, R, Y], grosse(R, R, D, D, K, Y, P)],
    defi: ['maxRobots', 34],
    conseil: 'Rageurs et Gloubs doubles ensemble. Un mur devant tes tireurs gagne du temps.',
  },
  {
    ...pole, id: '3-8', nom: 'La grande tempête', lignes: tous, glace: [0, 1, 2, 3, 4],
    vagues: [[B], [K, C], [Y], [R, B], [D, K], grosse(B, K, Y, R, T), [P, Y], [M, D], [K, S],
      grosse(P, Y, Y, K, R, D), [C, Y], grosse(P, Y, K, K, R, D, M)],
    defi: ['barriere', 4],
    conseil: 'Tout le terrain est gelé : tout va plus vite. Les cryo-canons rattrapent le coup.',
  },
  {
    ...pole, id: '3-9', nom: 'Géants des glaces', lignes: tous, glace: [1, 3], crateres: [[0, 5], [4, 5]],
    vagues: [[B], [K], [Y, B], [R, C], [K, C], [D, K], grosse(Y, R, D, K), [G], [P, Y, M],
      grosse(G, K, Y, R, D), [R, C], grosse(G, K, Y, K, D, R)],
    defi: ['maxDepense', 6000],
    conseil: 'Les Grands Gloubs glissent aussi sur la glace. Pose les mines un peu plus loin.',
  },
  {
    ...pole, id: '3-10', nom: 'Le Gloub glacier', lignes: tous, glace: [2],
    vagues: [[B], [K], [Y, C], [R], [D, K]],
    boss: { type: 'glacier', apres: 125, renforts: [B, C, K, K, Y, R, D], renfortsGros: [K, Y, R, D, M, P, G] },
    defi: ['aucunePerte'], gain: 'dome',
    conseil: 'Le boss ! Il gèle tes robots : place plusieurs tireurs par couloir pour qu\'il en reste toujours un.',
  },

  // ---------- Chapitre 4 : Cratère Tycho ----------
  {
    ...tycho, id: '4-1', nom: 'Pluie d\'étoiles', lignes: tous,
    vagues: [[B], [C], [Y, B], [R, C], [D, K], grosse(B, R, Y, D), [M, C], [P, Y], [D, R], grosse(R, D, Y, M, P, C)],
    defi: ['aucunePerte'], gain: 'torche',
    conseil: 'Des météores tombent sur la base ! Le cercle rouge prévient où : un dôme protecteur à côté les arrête.',
  },
  {
    ...tycho, id: '4-2', nom: 'Réacteurs', lignes: tous,
    vagues: [[B], [J], [C, B], [J, Y], [R, D], grosse(J, B, C, R), [J, M], [P, Y], [J, D], grosse(J, J, Y, R, D, C)],
    defi: ['sans', 'souffleur'],
    conseil: 'Les Gloubs à réacteur volent vite. Tri-canons, souffleur et météores : rien d\'autre ne les touche.',
  },
  {
    ...tycho, id: '4-3', nom: 'Bouches brûlantes', lignes: tous, bouches: [[0, 5], [2, 7], [4, 6]],
    vagues: [[B], [C], [J, R], [D, B], [M, Y], grosse(R, D, J, C), [P, M], [Y, R], [J, D], grosse(J, R, D, M, P, C)],
    defi: ['bouches', 3], gain: 'aimant',
    conseil: 'Des bouches et des météores. Rebouche vite, et garde les dômes pour tes meilleurs robots.',
  },
  {
    ...tycho, id: '4-4', nom: 'Les cuirassés', lignes: tous,
    vagues: [[B], [U], [C, B], [U, R], [P, D], grosse(U, C, R, B), [U, J], [P, C], [U, D], grosse(U, U, P, C, R, J)],
    defi: ['maxRobots', 34],
    conseil: 'La cuirasse est très solide. L\'aimant géant arrache casques, boucliers et cuirasses : après, il ne reste qu\'un Gloub tout mou.',
  },
  {
    id: '4-5', nom: 'Tapis sous les météores', lignes: tous, energie: 0, special: 'tapis',
    pluie: { periode: 20, premier: 30, nb: 1 },
    tapis: ['tourelle', 'torche', 'torche', 'tri', 'mur', 'mine', 'dome', 'perforant'],
    debut: 14, intervalle: 17,
    vagues: [[B], [C, R], [J], [U, B], grosse(B, R, C, J, D), [C, U], [J, D, B], [R, C, Y], grosse(B, U, J, R, D, C, B)],
    defi: ['barriere', 3],
    conseil: 'Niveau spécial : les robots arrivent sur le tapis, et les météores tombent. Pose vite les dômes.',
  },
  {
    ...tycho, id: '4-6', nom: 'Pluie battante', lignes: tous, pluie: { periode: 15, premier: 30, nb: 2 },
    vagues: [[B], [C], [R, D], [J, B], [U, M], grosse(R, D, J, U), [Y, C], [P, R], [D, J], grosse(R, D, J, U, P, M)],
    defi: ['aucunePerte'],
    conseil: 'Deux météores à la fois, souvent. Les dômes s\'usent : il faut en reposer.',
  },
  {
    ...tycho, id: '4-7', nom: 'Escadrille', lignes: tous,
    vagues: [[B], [J], [Y, J], [C, R], [J, Y], grosse(J, J, Y, R, B), [D, J], [Y, U], [J, J, M], grosse(J, J, Y, Y, R, D, U)],
    defi: ['barriere', 4],
    conseil: 'Le ciel est plein de Gloubs volants. Un tri-canon dans le couloir du milieu couvre trois couloirs.',
  },
  {
    ...tycho, id: '4-8', nom: 'Métal hurlant', lignes: tous,
    vagues: [[B], [U], [C, P], [U, R], [P, D, U], grosse(U, C, P, R, U), [U, M], [P, J, U], [U, C, U], grosse(U, U, P, P, C, R, U), [D, U, U],
      grosse(U, U, U, P, C, J, R, D)],
    defi: ['sans', 'catapulte'],
    conseil: 'Casques, boucliers, cuirasses : tout ce qui brille. Les aimants vont avoir du travail.',
  },
  {
    ...tycho, id: '4-9', nom: 'Les géants de Tycho', lignes: tous,
    vagues: [[B], [C], [J, B], [U, R], [G], [D, J], grosse(U, R, D, J), [G], [P, Y, M],
      grosse(G, U, J, R, D), [R, C], grosse(G, G, U, J, D, R)],
    defi: ['maxDepense', 6500],
    conseil: 'Grands Gloubs et météores : les mines restent tes meilleures amies.',
  },
  {
    ...tycho, id: '4-10', nom: 'L\'Astéroïde vivant', lignes: tous, pluie: null,
    vagues: [[B], [C], [J, B], [U], [R, D]],
    boss: { type: 'asteroide', apres: 125, renforts: [B, C, J, U, R, D, Y], renfortsGros: [U, J, R, D, M, P, G] },
    defi: ['aucunePerte'], gain: 'laser',
    conseil: 'Le boss ! Ses morceaux tombent sur tes robots : protège tes tireurs avec des dômes.',
  },

  // ---------- Chapitre 5 : Orbite ----------
  {
    ...orbite, id: '5-1', nom: 'Amarrage', lignes: tous,
    vagues: [[B], [C], [R, J], [U, B], [D, Y], grosse(R, U, J, C), [M, K], [P, J], [U, D], grosse(U, J, R, D, P, K)],
    defi: ['aucunePerte'],
    conseil: 'Dans la station, le soleil brille fort : les cristaux tombent plus souvent.',
  },
  {
    ...orbite, id: '5-2', nom: 'Les brèches', lignes: tous, crateres: [[0, 4], [1, 6], [2, 3], [3, 6], [4, 4]],
    vagues: [[B], [U], [R, J], [D, K], [M, Y], grosse(U, R, J, D), [U, K], [P, J], [D, M], grosse(U, J, R, D, P, K)],
    defi: ['maxRobots', 34],
    conseil: 'Des brèches dans le sol de la station : on ne construit pas dessus.',
  },
  {
    ...orbite, id: '5-3', nom: 'Le Titan', lignes: tous,
    vagues: [[B], [C], [U, R], [J, D], [X], [K, M], grosse(U, R, J, D), [P, Y], [X], grosse(X, U, J, R, D, C)],
    defi: ['sans', 'mine'],
    conseil: 'Le titan écrase tout. À moitié vaincu, il lance un mini Gloub loin derrière tes défenses.',
  },
  {
    ...orbite, id: '5-4', nom: 'Apesanteur', lignes: tous,
    vagues: [[B], [J], [Y, Y], [J, R], [U, J], grosse(J, J, Y, Y, U), [J, D], [Y, J, K], [J, U], grosse(J, J, J, Y, Y, R, U)],
    defi: ['barriere', 4],
    conseil: 'Ça flotte de partout. Tri-canons et souffleurs.',
  },
  {
    id: '5-5', nom: 'Dernières réserves', lignes: tous, special: 'budget', ciel: false, energie: 3200,
    cartes: ['tourelle', 'laser', 'tri', 'mur', 'mine', 'aimant', 'torche', 'meteore'],
    debut: 18, intervalle: 22,
    vagues: [[B], [U], [J, C], [R, D], grosse(U, J, R, C), [K, Y], [U, D], [J, R, M], grosse(U, U, J, R, D, K)],
    defi: ['maxDepense', 2700],
    conseil: 'Niveau spécial : pas d\'énergie qui tombe, pas de capteurs. 3200 cristaux pour tout le niveau.',
  },
  {
    ...orbite, id: '5-6', nom: 'Tous les Gloubs', lignes: tous,
    vagues: [[B], [C, S], [T, P], [R, D], [M, K], grosse(B, C, S, T, P, R), [Y, U], [J, G], [D, M],
      grosse(R, D, M, K, Y, U, J), [X], grosse(X, U, J, R, D, K, P)],
    defi: ['barriere', 3],
    conseil: 'Toute l\'armée des Gloubs, un de chaque sorte, puis beaucoup de chaque sorte.',
  },
  {
    ...orbite, id: '5-7', nom: 'Éclipse', lignes: tous, nuit: true, cielRapide: false, energie: 150, bouches: [[1, 6], [3, 6]],
    vagues: [[B], [U], [R, J], [D, M], [U, Y], grosse(U, R, J, D, M), [K, U], [P, J], [D, R], grosse(U, U, J, R, D, M, K)],
    defi: ['bouches', 2],
    conseil: 'La Terre cache le soleil : c\'est la nuit dans la station. Les piles à fusion reprennent du service.',
  },
  {
    ...orbite, id: '5-8', nom: 'Débris orbitaux', lignes: tous, pluie: { periode: 18, premier: 30, nb: 2 },
    vagues: [[B], [C], [U, J], [R, D], [M, Y], grosse(U, R, J, D, K), [X], [P, J], [U, D], grosse(X, U, J, R, D, M)],
    defi: ['aucunePerte'],
    conseil: 'Des débris tombent sur la station. Les dômes protecteurs, encore et encore.',
  },
  {
    ...orbite, id: '5-9', nom: 'Deux titans', lignes: tous,
    vagues: [[B], [U], [J, R], [D, K], [X], [M, Y], grosse(U, R, J, D, K), [X], [P, U, J],
      grosse(X, U, J, R, D), [R, U], grosse(X, X, U, J, D, R)],
    defi: ['maxDepense', 8000],
    conseil: 'Deux titans à la fois à la fin. Garde des mines et des météores pour eux.',
  },
  {
    ...orbite, id: '5-10', nom: 'Le Vaisseau amiral', lignes: tous,
    vagues: [[B], [U], [J, R], [D], [U, K]],
    boss: { type: 'amiral', apres: 125, renforts: [B, C, U, J, R, D, K, Y], renfortsGros: [U, J, R, D, M, P, G, X] },
    defi: ['aucunePerte'],
    conseil: 'Le dernier boss ! Deux rayons à la fois : des dômes devant, des lasers derrière.',
  },
);

// Pièces de lune gagnées : première victoire, rejouer, et chaque nouvelle étoile.
export const GAINS = { premiere: 50, rejouer: 15, etoile: 25 };

// L'atelier : chaque amélioration a plusieurs crans (prix de chaque cran).
export const ATELIER = [
  { id: 'emplacement', nom: 'Emplacement de carte', texte: 'Une carte de plus dans ta sélection.', prix: [250, 600, 1200, 2000], icone: 'carte' },
  { id: 'energie', nom: 'Réserve d\'énergie', texte: '+50 cristaux au début de chaque niveau.', prix: [120, 300, 600], icone: 'cristal' },
  { id: 'aimant', nom: 'Aimant à cristaux', texte: 'Les cristaux se ramassent tout seuls après un instant.', prix: [200], icone: 'aimant' },
  { id: 'capteur', nom: 'Capteurs améliorés', texte: '+5 cristaux par récolte pour les capteurs, +4 pour les piles (par cran).', prix: [150, 350, 700], robot: 'capteur' },
  { id: 'tourelle', nom: 'Plasma renforcé', texte: '+20 % de dégâts pour les tourelles, doubles et tri-canons (par cran).', prix: [150, 350, 700], robot: 'tourelle' },
  { id: 'mur', nom: 'Régolithe compacté', texte: '+40 % de solidité pour les murs (par cran).', prix: [100, 250, 500], robot: 'mur' },
  { id: 'mine', nom: 'Mines rapides', texte: '-3 secondes d\'enfouissement (par cran).', prix: [100, 250, 500], robot: 'mine' },
  { id: 'cryo', nom: 'Froid polaire', texte: '+3 secondes de ralentissement (par cran).', prix: [150, 350, 700], robot: 'cryo' },
];

export const EMPLACEMENTS_DEPART = 6;
