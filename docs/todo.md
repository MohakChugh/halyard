# To do: five heroes, five cities

One branch (`feature/heroes`), one pull request. `[x]` done, `[~]` started, `[ ]` open.

## 1 Ground rules
- [x] Copy of the source kept before the first change
- [x] Storylines, powers, enemies and cities written down (`docs/heroes.md`)
- [ ] New Meridian stays exactly as it is (same 13,722 buildings, same missions); a test watches this
- [ ] A city's files are loaded only when that city is opened; phones get smaller ones
- [ ] 60 frames a second on a laptop, phones keep their own quality ladder

## 2 Lands: one frame for all cities
- [ ] `lands/` holds one data file per city: shore, roads, districts, building rules, landmarks, rail lines, traffic, people, weather, colours, places
- [ ] Plan, collision, props, ground, street, traffic, rails, walkers, sky, map and title read the chosen city instead of fixed numbers
- [ ] City chosen by address (`?land=`) and by the menu; a change reloads the page and keeps sound and full screen one tap away

## 3 Mountains, fields and water
- [ ] Tool that fetches measured elevation (public domain) and packs one height map per city
- [ ] City plateau, harbour, river, lake, roads and rail bed cut into it
- [ ] Terrain drawn in rings that follow the camera, no visible steps, no visible edge
- [ ] Walking, landing, running and vehicles on slopes; the same surface that is drawn
- [ ] Mountain shadows and light from the sky for the whole land, moving with the sun
- [ ] Scanned ground: grass, dry grass, forest floor, rock, scree, sand, snow, field, heather
- [ ] Grass blades that bend in the wind and around people
- [ ] Trees from scans: fir, pine, broadleaf, palm, bush; full near, light at a distance, forest colour at the horizon
- [ ] Rocks and cliffs from scans
- [ ] Rivers, lakes and sea with waves, foam at the shore, depth colour, wakes
- [ ] Country roads, villages, bridges, fences, power lines, farms

## 4 Four cities
- [ ] Sloping roofs (tile, slate, copper) that can be walked on
- [ ] Hanlu Bay: slim towers on podiums, shop streets with signs, container port, cable-stayed bridge, tramway, airport
- [ ] Carillon: stone houses, spires, cathedral with bell tower, arcades, mills, canals, elevated railway, lighthouse, abbey
- [ ] Valdorne: old town, castle observatory, dam, villages, cogwheel railway, cable car, airfield
- [ ] Ravipura: ghats, domes, hill fort, painted quarter, glass towers, metro viaduct, sea link, solar tower and mirrors
- [ ] People, traffic, signs and street furniture that fit each city
- [ ] Day, night, rain and fog in each

## 5 Things to drive
- [ ] Get in and out with one button, on every input
- [ ] Cars, vans, buses, rickshaws: steering, drift, crashes, horn, lights
- [ ] Trains, metros, trams: throttle, brake, stations, ride on the roof
- [ ] Boats
- [ ] Helicopters: lift, tilt, hover, landing
- [ ] Jets: vertical start, fast flight, landing
- [ ] Camera, sounds, dials and touch buttons for each kind
- [ ] The same in New Meridian

## 6 Four heroes
For each: body, suit, gear, cloth, movement, camera, attacks, powers, finishers, sounds, on-screen gauge, touch buttons, gamepad, tips
- [ ] Isobar
- [ ] Curfew
- [ ] Orrery
- [ ] Noontide
- [ ] Three suits each
- [ ] Skills for each

## 7 Enemies
- [ ] Skein: Shuttle, Bobbin, Loom, crew; boss Weft
- [ ] Vestry: Lantern, Hookman, Bolter, Porter; boss the Beadle
- [ ] Grey Guard, Hollow (small, large, winged); boss the Tarn King
- [ ] Ashmen: Wick, Kiln, Kite; boss Grahan

## 8 Stories
- [ ] Isobar 1–6
- [ ] Curfew 1–6
- [ ] Orrery 1–6
- [ ] Noontide 1–6
- [ ] Street crimes, trials, collectables, viewpoints for each city
- [ ] Hint texts and clips for every new mission

## 9 Menus
- [ ] Hero page: turning figure, story, powers, controls
- [ ] City page: picture, map, what is there; everything open
- [ ] Own progress for each hero, old saves and progress codes still work
- [ ] Map, title view, photo mode, cheats and settings for every city
- [ ] Phone layout

## 10 Realism for everything, New Meridian too
- [ ] Clouds, haze, sun and shade with more depth
- [ ] Water with real waves
- [ ] Cars with better bodies, paint and glass
- [ ] Trees and grass from section 3 in the old parks
- [ ] Weight in the way people, capes and vehicles move

## 11 Tests
- [ ] Unit tests: old city unchanged, each new city complete, roads connect, missions placed on free ground, saves
- [ ] Every hero, every power, every vehicle on keyboard, gamepad and touch
- [ ] Every mission from start to end by the test pilot
- [ ] Frame times on laptop and phone sizes, memory on phones
- [ ] Offline, single file, Chrome, Firefox, Safari engine
- [ ] README, credits, secret scan, one pull request
