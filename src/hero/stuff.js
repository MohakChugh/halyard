// What the heroes' outfits are made of. The builder writes these numbers into the figures, the game looks up colour, gloss and weave for each.
export const STUFF = ['skin', 'hair', 'eye', 'cloth', 'cloth2', 'wool', 'leather', 'shell', 'shell2', 'metal', 'metal2', 'rubber', 'glow', 'lens', 'strap', 'dark', 'lining', 'cloth3', 'trim', 'mend'];
export const MAT = Object.fromEntries(STUFF.map((n, i) => [n, i]));
export const ATLAS = { head: [0, 0, 768, 1408], hair: [1024, 0, 1024, 1024], body: [1024, 1024, 1024, 1024], eye: [768, 0, 256, 256], mark: [0, 1408, 1024, 640] }, SHEET = 2048; // pixels: where the pieces lie on a figure's colour sheet
