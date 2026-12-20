// Rempart lunaire : la vue en perspective du terrain.
// Coordonnées du jeu : x en cases (0 = bord gauche, 9 = bord droit), y en lignes (0 = fond, 5 = devant).
// Le fond est vu plus petit (K0) que le devant : les lignes du fond sont plus étroites et moins hautes.

export const K0 = 0.78;
export const PROFONDEUR = K0 * 5 + (1 - K0) * 2.5; // hauteur du terrain à l'écran, en cases du devant

export function vue(L) {
  const kY = (y) => K0 + ((1 - K0) * y) / 5;
  L.K = (y) => L.cs * kY(y);
  L.Y = (y) => L.fy + L.cs * (K0 * y + ((1 - K0) * y * y) / 10);
  L.X = (x, y = 2.5) => L.cxm + (x - 4.5) * L.cs * kY(y);
  L.inverse = (px, py) => {
    const a = (1 - K0) / 10, b = K0, c = -(py - L.fy) / L.cs;
    const y = (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a);
    return { y, x: (px - L.cxm) / (L.cs * kY(y)) + 4.5 };
  };
  return L;
}
