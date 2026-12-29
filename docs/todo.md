# To do: Explore mode, one world, richer cities

Worked through from top to bottom; each part is a branch and a pull request of its own. `[x]` done, `[~]` started, `[ ]` open.

## A Explore mode (`feature/explore`)
- [ ] "Story" or "Explore" on the start page, on the hero page and in the settings; can be changed at any time, story progress stays as it is
- [ ] Any hero in any city, all skills, all suits, the whole map open, travel to everywhere
- [ ] No missions, nobody offering work, no street crimes, no races, no enemies; neither in the city nor on the map nor in the menu
- [ ] A clean screen: no control hints, no guide, no key names, no health bar
- [ ] Milestones for each city and each hero: everything to drive and fly, places, nature, powers, small things. Ticked off by doing them, also during the story
- [ ] A friend calls now and then: "Have you driven a train yet?" Show me, take me there, or not now. How often is a setting, also never
- [ ] Every call and every notice goes away with an X (key X on a laptop, D-pad down on a gamepad) or a swipe; three in a row and the calls stop
- [ ] Menu page with all milestones, "Show me" for each, and how far the other cities are
- [x] The map shows everything there is to drive: boats, buses, trains, cable cars, helicopters, planes. Pick one to mark it or to travel right next to it, in both modes
- [ ] Laptop, gamepad, phone; tests for all of it
- [x] Pull request #6 (merged): tapping the map works again on phones; a car that touches a wall slides along it

## B One world (`feature/world`)
- [ ] Where the five cities lie on one map, and what connects them: roads, railways, sea, air, passes and tunnels
- [x] A city can be exchanged for the next one while the game runs, without loading a new page; memory stays level however often that happens (`test/world.mjs`: 28 changes on one page, Chrome and Safari's engine, computer and phone)
- [ ] Flying, sailing, driving, riding or walking over a border leads into the neighbouring country, with the same vehicle, speed, hour and weather
- [ ] The neighbour is fetched and prepared before the border is reached; what is left of the wait hides in cloud, sea fog or a tunnel
- [ ] The neighbouring country and its city can be seen on the horizon
- [ ] One map of the whole world in the menu; travel to any place in any city from there
- [x] Change of hero without a new page, from the menu too (the same test: every hero in every city)
- [ ] Ships, trains and airliners that cross from one city to another
- [ ] Story, saves, installed app, single file and phones go on working

## C Richer cities (`feature/cities`)
- [ ] Street level side by side with New Meridian: what is missing in the four newer cities
- [ ] Every city: more streets and quarters, bigger outskirts, more villages and roads between them
- [ ] Every city: finer houses, shops, squares, signs, street furniture, planting; more models and photographed surfaces
- [ ] Hanlu Bay: new places, hidden places, things to do
- [ ] Carillon: new places, hidden places, things to do
- [ ] Valdorne: new places, hidden places, things to do
- [ ] Ravipura: new places, hidden places, things to do
- [ ] New Meridian: hidden places and things to do, the city itself unchanged
- [ ] Hidden places are riddles in the milestones until somebody finds them
- [ ] 60 frames a second on a laptop, phones keep their quality ladder

## D True to life, and everything on the device
- [ ] Whatever is built with the prefab builder shows photographed surfaces with dirt, wear and moss instead of plain colours, in every city
- [ ] Up to six surfaces of its own for each city, exchanged when the city changes
- [ ] The streets of the four newer cities as fine as New Meridian's centre: windows, doors, shutters, gutters, shop fronts, roofs, road surfaces
- [ ] The open country close up: grass, flowers, stones, cliffs, shores, snow; and from the air without repeating patterns
- [ ] Cars, buses, trains, boats, helicopters and planes that pass for photographs, from outside and from the seat
- [x] The first visit downloads everything for all heroes and cities before the game begins, shows how far it is, and offers to play as soon as the chosen city is there
- [x] It stays on the device, also in a browser tab; the game starts without a connection; an update fetches only what changed
- [x] What is computed at the start is kept as well; shaders and pictures are ready before the picture opens; no stutter in the first minute
- [ ] After that: lighter versions for phones

## E Bugs and polish
- [ ] A test that plays at random with every hero in every city and watches for errors, falls through the ground and dead ends
- [ ] Driving with gamepad and thumbs in every city, all browsers
- [ ] Known blemishes: rings through the hood of the rickshaw, a driver in empty cars, squares too dark at night, slate roofs coarse from close up, tunnel mouths, trees that smear in front of the camera, blocky shore on the map when zoomed in
- [ ] Every screen at laptop size and at five phone sizes
- [ ] README, licences, pictures

---

# Done before: five heroes, five cities

## 1 Ground rules
- [x] Copy of the source kept before the first change
- [x] Storylines, powers, enemies and cities written down (`docs/heroes.md`)
- [x] New Meridian stays exactly as it is (same 13,722 buildings, same missions); a test watches this
- [x] A city's files are loaded only when that city is opened; phones get smaller ones
- [x] 60 frames a second on a laptop, phones keep their own quality ladder (measured on one MacBook, also at phone size; no phone was at hand)

## 2 Lands: one frame for all cities
- [x] `lands/` holds one data file per city: shore, roads, districts, building rules, landmarks, rail lines, traffic, people, weather, colours, places
- [x] Plan, collision, props, ground, street, traffic, rails, walkers, sky, map and title read the chosen city instead of fixed numbers
- [x] City chosen by address (`?land=`) and by the menu; a change reloads the page and keeps sound and full screen one tap away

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
- [x] People, traffic, signs and street furniture that fit each city
- [x] Day, night, rain and fog in each

## 5 Things to drive
- [x] Get in and out with one button, on every input
- [x] Cars, vans, buses, rickshaws: steering, drift, crashes, horn, lights
- [x] Trains, metros, trams: throttle, brake, stations, ride on the roof
- [x] Boats
- [x] Helicopters: lift, tilt, hover, landing
- [x] Jets: take-off from the runway, fast flight, landing
- [x] Camera, sounds, dials and touch buttons for each kind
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
- [x] Hint texts for every new mission, and a clip for each of them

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
- [x] Unit tests: old city unchanged, saves. In the browser: streets alive, roads connect, hills, cliffs, roofs and water carry, nothing to find is walled in (`test/lands.mjs`); that missions stand on free ground is shown by playing them (`test/story.mjs`)
- [x] Every hero, every power, every vehicle on keyboard, gamepad and touch (`test/heroes.mjs`, `test/drive.mjs`)
- [x] Every mission from start to end by the test pilot
- [x] Frame times at laptop and phone size, memory in Safari's engine with the limit of a phone
- [x] Offline, single file, Chrome, Firefox, Safari engine
- [x] README, credits, secret scan, one pull request
