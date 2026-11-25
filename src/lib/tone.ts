// Couleur de la palette selon la position (1 corail, 2 soleil, 3 menthe, 4 ciel, 5 violet).
export const tone = (i: number) => `nx-tone-${(i % 5) + 1}`;
