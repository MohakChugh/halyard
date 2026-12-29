// What moves in the new places of Hanlu Bay, once everything runs. main.js calls update() with every picture.
export class Alive {
  constructor(G) { this.G = G; this.k = G.country.more; this.t = 0; this.paths = {}; }
  update(dt) { this.t += dt; this.k.see(this.G.P.camera.position); }
}
