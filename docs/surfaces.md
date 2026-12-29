# Photographed surfaces

Everything made with the prefab builder can wear the photographed surfaces that houses and roads are made of. The list is in `src/world/surfaces.js`.

```js
b.scan('planks');                                    // as photographed
b.scan('planks', 0x7a5a3c, { wear: .8 });            // brown, much used
b.scan('ashlar', 0xb8a890, { moss: .6, seed: 4 });   // moss where a stone looks up, another part of the picture
b.box(0, 0, 0, 2, 1, .4);                            // whatever is drawn now is made of it, at its true size
b.s(0x222222);                                       // an ordinary colour again
```

The tint: white shows the picture as it is. On stone, wood, plaster and painted metal it gives the colour and the picture only the grain; bricks, earth and plants are dyed by it. `own: true` or `false` says otherwise.

| Option | | |
|---|---|---|
| `wear` | 0 to 1, usually .5 | dirt at the foot and in the joints, streaks of rain, rubbed edges |
| `moss` | 0 to 1, usually 0 | green on what looks up; .1 is a trace, .3 a little, .6 a lot. `damp(.3)` for what stands in all cities: none in the desert |
| `size` | usually 1 | 2: the pattern twice as large as in life |
| `rough` | 0 to 1 | how rough on average; left out: as in the picture |
| `metal` | 0 to 1 | how much it shines like metal |
| `seed` | any number | another part of the picture |
| `run` | `'up'`, `'level'` | which way boards run; left out: along the longer side, upright in a gable |
| `long` | usually 1 | 4: stretched to four times its length. `b.scan('grass', 0xc0a97a, { own: true, size: .7, long: 5 })` is hay or thatch |
| `inst` | 0 to 1 | how much of the colour comes from the single thing |
| `room` | 0 to 1 | how much of the sky's light does not get in here: 0 outside, 1 a cellar |

For the usual things there are ready pens, `PEN` in `src/world/prefabs.js`: `PEN.iron(b, 0x23282a, { wear: .8 })`, and `wood`, `old`, `sheet` (panels with joints and screws), `louvre` (slats, for air conditioning), `paint`, `bronze`, `wall`, `clay`, `concrete`, `stone`, `brick`. Without a colour each single thing brings its own. Cloth stays computed: `b.s(0xb8432a, .92, 0, M.canvas)`, striped with a stitched hem along its lower edge `b.s(0xb8432a, .85, 0, M.stripe, 1, 1)`.

No coordinates are needed: the builder lays the picture on `box`, `quad`, `tri`, `bar`, `cyl` and `lathe` so that courses stay level, a narrow piece shows a single board, and a pole has no seam. Beams and logs show the rings of the tree where they are sawn, and slender pieces of wood each have a tone of their own. A large face of plaster, concrete, metal, rock or earth is put together from several places of the picture, so it does not repeat. Shapes made with `b.v()` get it from the side they look at; `b.soft([a, b, c, d], mid)` is a face of a boulder that is shaded as if there were no edges, `mid` the height of its middle. The edges of boxes, bars and cylinders are round and catch the light; `b.bev(x0, y0, z0, x1, y1, z1, r)` is a box whose edges are really cut off, for what is looked at from very close by. In the rain everything gets wet by itself.

All cities have 29 surfaces: brickRed, brickMix, brickPale, brickOrange, ashlar, stoneRough, granite, sandstone, cobble, concrete, boardform, stucco, facadeTile, asphalt, asphaltFine, gravel, bitumen, dirt, grass, rock, planks, siding, bark, rust, paintedMetal, corrugated, slate, tile, shingle. Each city has up to six more:

| City | |
|---|---|
| New Meridian | oldplanks, seasand, crack, shipsteel, verdigris, whitetile |
| Hanlu Bay | mosaic, lacquer, bamboo, crackle, mossStone, mat |
| Carillon | drystone, flagstone, verdigris, tarred, oldoak, hedge |
| Valdorne | larch, snow, ice, alpstone, copper, fresco |
| Ravipura | cutstone, mudwall, limewash, marble, carved, saltcrust |

A thing that carries one of these into another city shows the nearest general surface there (`like`).

To add one: write how it is made in `tools/build-surfaces.mjs`, run `node tools/build-surfaces.mjs name`, and enter it in `OWN` with its width in metres. Two pictures of 2048 pixels (colour; slope and roughness) and the same with 1024 for phones come out of it. What is pure grey in a picture marked `paint` takes the tint, whatever has a colour there keeps it: rust, grout, bare lime. Pictures must be free of rights (CC0). Six per city are the limit: each costs a computer 11 MB of graphics memory and a phone 3.
