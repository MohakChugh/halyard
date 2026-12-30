# Things to do and hidden places

Plain data in `src/game/extra/<city>.js`; `src/game/doings.js` does the rest: the button, the camera, the sound, the tick, the map, the best score, leaving at any time. Everything is off while a story mission or a race runs. Lengths are metres, `y` is the ground under the feet, `yaw` 0 looks along +z.

Every entry: `id` (up to 18 letters, digits, `_`; never change it later), `k` the kind, `n` its name, `at: [x, y, z]` where one stands to do it, `r` how close that has to be (2.6), `ask` the words on the button (each kind has its own), `to: [x, y, z, yaw]` where Explore mode puts somebody down (without it: `at`; for a telescope the field is called `from`), `call` what the voice says about it.

```js
export const DOINGS = [
  // a sound and a swing. snd.k: bell gong drum chime horn pipe string; f in Hz, len in seconds. notes: one per press, a tune. A bell or gong under 350 Hz startles the birds around it
  { id: 'noonbell', k: 'bell', n: 'The noon bell', at: [10, 42, 5], snd: { k: 'bell', f: 196, len: 6 } },
  { id: 'chimes', k: 'bell', n: 'Street chimes', at: [12, 0, 5], snd: { k: 'chime', len: 3 }, notes: [523, 587, 659, 784, 880] },
  // on something that moves, until they have enough. path: a function of the city's live part, or line: points (dur seconds for all of it). pose: sit, stand, lie (on the back, the feet towards yaw). far: how far behind the camera is. trail: how eagerly it turns with the ride (0: not at all, so one looks where one likes; 2.2 for a railway that goes round corners)
  { id: 'wheel', k: 'ride', n: 'The big wheel', at: [80, 1, 20], path: 'wheel', dur: 90, loop: true, pose: 'sit', far: 9 },
  // down a line of points at v m/s, faster when leaning forward. pose: sit (as it is), stand, or hang (the line is where the feet are; you draw the rope 2.1 m above it, the wheels and the bar come by themselves). wet: true where water runs down with them: it sprays, and they stay wet for a while.
  // The line is where they sit, so it runs on the surface, not in it. The camera comes 5 m behind, 1 to 3 m over the line: keep that air free, also of solids nobody sees
  { id: 'banister', k: 'slide', n: 'Long banister', at: [5, 20, 5], line: [[5, 21, 5], [15, 14, 5], [22, 8, 12]], v: 11 },
  // from high up into water, or hay: true (hay: 'orange' into oranges). pool: middle of the surface and its radius (3 or more). Also counts for whoever jumps without asking
  { id: 'harbour', k: 'dive', n: 'Harbour jump', at: [0, 38, 0], pool: [9, 0.4, 0, 5] },
  // throws whoever lands on it into the air, no button. up: 16 m/s is about 5 m high, 24 is 12 m, 34 is 25 m; r: its radius
  { id: 'awning', k: 'spring', n: 'Red awning', at: [30, 4, 8], r: 2, up: 22 },
  // rising air for everybody who sails or flies: r wide, h high, up m/s
  { id: 'chimney', k: 'lift', n: 'Warm chimney', at: [60, 30, 8], r: 10, h: 90, up: 9 },
  // lets something go: lantern kite dove balloon boat petal. many: how many at once, the others from people around. A boat needs water within 9 m; a kite is tied to a peg when they walk away
  { id: 'wish', k: 'free', n: 'Wish lanterns', at: [3, 1, 9], what: 'lantern', many: 6 },
  // a telescope. to is what it points at here; names light up when the view rests on them. Give the point of each that can be seen from here: what a hill hides is left out. close: the smallest angle in degrees (4), if there is something very small to find: then it begins with a slow way in, all the way down to that
  { id: 'glass', k: 'look', n: 'Old telescope', at: [0, 60, 0], to: [400, 90, 300], names: [['Cloud Needle', 400, 90, 300], ['The ferry', 150, 2, 260]] },
  // a seat: at is the ground below it, high its height (.45; the bench of prefabs.js: .62), yaw where one looks. Time passes quickly. wet: true in a bath, pose: 'lie' in a hammock (yaw: where the feet are), 'bath' in a tub that is too short, knees up
  { id: 'bench', k: 'sit', n: 'Bench at the pier', at: [7, 1, 7], yaw: 1.6 },
  // anything else: calls run(id, G) of the city's live part. It may return { update(dt) → true when it is over, stop() }
  { id: 'organ', k: 'own', n: 'The steam organ', at: [9, 1, 9], ask: 'Play the organ' } ];

// whoever comes within r has found it. hint: a riddle until then, say: what is said when it is found. No map shows it before
export const SECRETS = [{ id: 'cellar', n: 'The forgotten cellar', at: [40, -3, 12], r: 5, hint: 'Where the lamplighter keeps his ladder.', say: 'Forty chairs, one of them warm.' }];
```

The live part of a city (`live(G)` in `src/world/more/<city>.js`) can add: `paths: { wheel(t) { return [x, y, z, yaw, pitch, roll]; } }` (feet, or the seat's floor; `t` seconds since getting on, or 0 to `dur`; `null` ends the ride), `on(id, n)` (called with every press, `n` counts them; rides: 1 at the start, 0 at the end), `run(id, G)`.
A bell that swings: draw it with `G.doings.sway('noonbell')`, the angle in radians (0 when it hangs still).
To try one without a file: `G.doings.add({...})` in the console of `?test=1&ui&land=<city>`; `G.doings.list` shows all of them.
