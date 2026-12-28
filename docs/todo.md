# To do: five heroes, five cities

One branch (`feature/heroes`), one pull request. `[x]` done, `[~]` started, `[ ]` open.

## 1 Ground rules
- [x] Copy of the source kept before the first change
- [x] Storylines, powers, enemies and cities written down (`docs/heroes.md`)
- [x] New Meridian stays exactly as it is (same 13,722 buildings, same missions); a test watches this
- [x] A city's files are loaded only when that city is opened; phones get smaller ones
- [~] 60 frames a second on a laptop, phones keep their own quality ladder

## 2 Lands: one frame for all cities
- [x] `lands/` holds one data file per city: shore, roads, districts, building rules, landmarks, rail lines, traffic, people, weather, colours, places
- [~] Plan, collision, props, ground, street, traffic, rails, walkers, sky, map and title read the chosen city instead of fixed numbers
- [~] City chosen by address (`?land=`) and by the menu; a change reloads the page and keeps sound and full screen one tap away

## 3 Mountains, fields and water
- [x] Tool that fetches measured elevation (public domain) and packs one height map per city
- [x] City plateau, harbour, river, lake, roads and rail bed cut into it
- [x] Terrain drawn in rings that follow the camera, no visible steps, no visible edge
- [x] Walking, landing, running and vehicles on slopes; the same surface that is drawn
- [x] Mountain shadows and light from the sky for the whole land, moving with the sun
- [x] Scanned ground: grass, dry grass, forest floor, rock, scree, sand, snow, field, heather
- [x] Grass blades that bend in the wind and around people
- [x] Trees from scans: fir, pine, broadleaf, palm, bush; full near, light at a distance, forest colour at the horizon
- [x] Rocks and cliffs from scans
- [x] Rivers, lakes and sea with waves, foam at the shore, depth colour, wakes
- [x] Country roads, villages, bridges, fences, power lines, farms

## 4 Four cities
- [x] Sloping roofs (tile, slate, copper) that can be walked on
- [x] Hanlu Bay: slim towers on podiums, shop streets with signs, container port, cable-stayed bridge, tramway, airport
- [x] Carillon: stone houses, spires, cathedral with bell tower, arcades, mills, canals, elevated railway, lighthouse, abbey
- [x] Valdorne: old town, castle observatory, dam, villages, cogwheel railway, cable car, airfield
- [x] Ravipura: ghats, domes, hill fort, painted quarter, glass towers, metro viaduct, sea link, solar tower and mirrors
- [~] People, traffic, signs and street furniture that fit each city
- [~] Day, night, rain and fog in each

## 5 Things to drive
- [x] Get in and out with one button, on every input
- [~] Cars, vans, buses, rickshaws: steering, drift, crashes, horn, lights
- [x] Trains, metros, trams: throttle, brake, stations, ride on the roof
- [x] Boats
- [x] Helicopters: lift, tilt, hover, landing
- [~] Jets: vertical start, fast flight, landing
- [~] Camera, sounds, dials and touch buttons for each kind
- [x] The same in New Meridian

## 6 Four heroes
For each: body, suit, gear, cloth, movement, camera, attacks, powers, finishers, sounds, on-screen gauge, touch buttons, gamepad, tips
- [x] Isobar
- [x] Curfew
- [x] Orrery
- [x] Noontide
- [x] Three suits each
- [x] Skills for each

## 7 Enemies
- [x] Skein: Shuttle, Bobbin, Loom, crew; boss Weft
- [x] Vestry: Lantern, Hookman, Bolter, Porter; boss the Beadle
- [x] Grey Guard, Hollow (small, large, winged); boss the Tarn King
- [x] Ashmen: Wick, Kiln, Kite; boss Grahan

## 8 Stories
- [x] Isobar 1–6
- [x] Curfew 1–6
- [x] Orrery 1–6
- [x] Noontide 1–6
- [x] Street crimes, trials, collectables, viewpoints for each city
- [~] Hint texts and clips for every new mission (texts done, clips open)

## 9 Menus
- [x] Hero page: picture, story, powers, who is against them and who is with them
- [x] City page: picture, map, what is there; everything open
- [x] Own progress for each hero, old saves and progress codes still work
- [x] Map, title view, photo mode, cheats and settings for every city
- [x] Phone layout: every stage of every mission measured at 640, 667, 844, 932 and 1024 pixels, nothing covers anything

## 10 Realism for everything, New Meridian too
- [x] Clouds, haze, sun and shade with more depth
- [x] Water with real waves
- [x] People with real bodies, faces, clothes and stances, feet on the ground
- [x] Rooms and shops behind the windows from real photographs, windows and walls that are not all alike
- [x] Road surfaces: seams, patches, worn lanes, finer cracks
- [x] Cars with better bodies, paint and glass; a new bus; people inside buses and trains
- [x] Trees and grass from section 3 in the old parks
- [x] Roofs that people use: sheets, seams, patches, drains and paint; courts, pools, playgrounds and lawns between the towers; tanks, washing and flower pots
- [x] Weight in the way people, capes and vehicles move
- [x] Meadows of fine blades, plains without repeating patterns, trunks that reach into slopes, straight window grids on tapering towers
- [x] Cumulus clouds with flat bases and billowing tops, low small ones, ragged edges; streaks of ice cloud in patches
- [x] Far woods as crisp as near ones: one photograph of a tree at a time, with its own inner shade
- [x] Pale cloud bases and round tops, cable cars with passengers behind real windows, coach roofs with vents, stone parapets that stop whoever walks into them, a round map that shows roads and houses in open country, puddles with a damp rim
- [x] Trees between 27 and 90 metres: trunks and boughs as clean tubes, larger tufts photographed with leaves of their true size, no tufts seen edge-on

## 11 Tests
- [~] Unit tests: old city unchanged, each new city complete, roads connect, missions placed on free ground, saves
- [ ] Every hero, every power, every vehicle on keyboard, gamepad and touch
- [ ] Every mission from start to end by the test pilot
- [ ] Frame times on laptop and phone sizes, memory on phones
- [ ] Offline, single file, Chrome, Firefox, Safari engine
- [ ] README, credits, secret scan, one pull request
