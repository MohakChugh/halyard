# HALYARD

**[Play it in your browser](https://mohakchugh.github.io/halyard/)**: nothing to install, no account.

[![A masked runner hangs from a steel line high above a city of towers](docs/preview.jpg)](https://mohakchugh.github.io/halyard/)

An open-city swinging game. You are a masked line-runner in New Meridian, an island city built on New York's bones: avenues, canyons of towers, a great park, bridges, a harbor. Steel lines are how you get around. It is an original game: its own hero, city, story, look and sound, all of it drawn, simulated and played by the page itself.

| ![Swinging between buildings](docs/swing.jpg) | ![A fight in the street](docs/fight.jpg) | ![The city at night](docs/night.jpg) |
|---|---|---|

## What you need

- A computer with a keyboard and mouse or a gamepad, or a phone or tablet: there the touch controls come up by themselves.
- A current Chrome, Edge, Firefox or Safari with hardware acceleration on (it is by default). While it loads, the game finds out how sharp a picture your device can draw at a steady 60 frames a second, and draws that one. Quality can also be set by hand in the menu.
- About 31 MB of download on a computer, 11 MB on a phone. That happens once: the files stay on your device. The first start prepares the graphics, which takes from two seconds to about ten, depending on the browser.

Full screen is best: press Z, or the button with the four corners at the top right. On an iPhone, where a page may not do that by itself, the same button shows how: swipe the page up once, and the bars of the browser are gone. Hold a phone sideways. If holding Shift makes Windows ask about Sticky Keys, say no, or swing with the right mouse button instead.

## As an app

Where the browser can do it, the title screen has an **Install** button. It puts the game on your home screen or desktop with an icon of its own and no browser around it. On an iPhone or iPad the button shows the way: Share, then Add to Home Screen. In Safari on a Mac it is File, then Add to Dock.

- Installed or not, once you have opened the game it also starts without a connection. The installed one keeps the clips of the hints as well, 30 MB more.
- Updates arrive by themselves, and only the files that changed are downloaded.
- Progress is kept on your device and nowhere else. The app on an iPhone starts with a clean slate, because it does not share its storage with the browser. **Copy progress** in the settings gives you a code, and **Paste progress** in the app goes on from there. That also works from one device to another.

## Controls

| | Keyboard and mouse | Gamepad (Xbox names) | Touch |
|---|---|---|---|
| Move, look | WASD, mouse | Sticks | Left thumb, right thumb |
| **Swing** (in the air), sprint (on the ground) | Hold Shift or right mouse | Hold RT | Hold the big button |
| Jump, let go with a leap, hold on the ground for a big jump | Space | A | Jump, or flick up as you let go of the big button |
| Line-zip forward | Q | RB | Zip |
| Launch off the marked ledge | E | LT | Launch, or tap the mark |
| **Land on it, drop in, catch them** (whenever an orange button offers it) | E | LT | The orange button |
| Dive, drop from a wall, dodge | C | B | Dive, Drop, Dodge |
| Glide | V | LB | Glide |
| Air trick, finisher in a fight | R | Y | Trick, Finish |
| Hit | Left mouse | X | The big button, next to a Magpie |
| Throw a snare, heal | G, X | D-pad up, D-pad down | Snare, the plus next to your health |
| Talk, pick up | F | Y | The button that says so |
| Scan the area | H | R3 | At the top right |
| Map, photo mode, pause | Tab or M, P, Esc | View, L3, Menu | The small map, at the top right |
| Hints, full screen | T, Z | D-pad right | The question mark, the four corners |

![The same city on a phone, with thumb controls](docs/phone.jpg)

On a touch screen the buttons change with what you are doing, and the view turns under any thumb that slides, also one that is holding a button.

**Landing help.** Close to a van, a car, a person, a roof full of Magpies, a paper bird or a mast, an orange button names what is there. One press and the line takes you to it, moving or not, and you stay on a moving roof by yourself. It can be turned off under Settings.

**How to swing well.** Hold at the top of a fall, let go a little after the bottom of the arc as you rise: a clean release throws you further. Dive before you catch a line to build speed. Lines need something to hold, so stay near buildings, bridges and cranes.

## What is in the city

- About 13,700 buildings on a map about 3.5 km by 5.8 km (the island itself is about 2 km by 5 km), with traffic, crowds, weather and a full day and night
- Story: Loose Ends, Runaway, Nest Watch, Blackout
- Side jobs: Hot Slice, Paper Birds, Window Seat, Nine Lives, Postcards
- Street crimes that come and go, 6 line trials with medals, 11 signal masts, 40 brass tokens
- 9 skills in three branches, 6 suits, photo mode

## Stuck?

Press T (on a phone the question mark). The game stands still, and the page explains the step you are on in a few sentences. **Show me how** then plays a clip of 15 to 30 seconds of somebody doing exactly that, with the buttons you are holding drawn over it. There is one for every mission, side job, street crime and trial, and for every way of moving. If you make no headway for a while, the game points there by itself.

The Cheats page next to it has 11 codes, from skipping a step to never being hurt. Type them or pick them from the list.

## Run it yourself

With a current [Node.js](https://nodejs.org):

```
npm install
npm start           opens http://127.0.0.1:5191 (reachable from this computer only)
npm run dev         the same, rebuilt on every page load
npm run build       dist/web, the folder for a web server, and dist/halyard.html, one file that runs by double-clicking it (with the smaller textures)
```

Every pull request is tested by `.github/workflows/pages.yml`; merging it into `main` publishes the game.

Where things are:

- `src/game/tuning.js`: every number behind the feel of moving (gravity, rope, speed, release)
- `src/game/quests.js`, `src/game/jobs.js`: the story, side jobs and trials
- `src/world/city.js`: how the city is built; `src/world/walkers.js`: how people move through it
- `src/game/hints.js`, `src/game/cheats.js`: what to say to somebody who is stuck, and the codes
- `src/game/assist.js`: the orange button
- `src/ui/touch.js`: the touch controls
- `tools/film/`: a pilot that plays the game and films the clips of the hints: `node tools/film/film.mjs` makes all of them again (needs [ffmpeg](https://ffmpeg.org))
- `src/render/`: light, sky and picture; `src/render/squeeze.js` packs the textures on the graphics chip while the game loads
- `src/core/util.js`: how files are fetched, checked and kept on the device; `sw.js` hands out the page without a connection, `src/ui/app.js` is the Install button and the progress code
- `src/core/exact.js`: why the city is the same in every browser

## Test

```
npm test                              the city, everything that can be bumped into, and a hint with a clip for every step
bash test/check.sh                    every file parses and the game bundles
node test/start.mjs                   starts it like a first visitor and times every step
node test/play.mjs                    plays the real game with keys, gamepad and thumbs, about 3 minutes
node test/story.mjs                   finishes all 19 jobs and trials on autopilot, a few minutes
node test/app.mjs                     comes back, also without a connection, after an update and from the home screen of a phone
DIST=1 node test/play.mjs             the same as play.mjs, on dist/halyard.html
```

The browser tests use the Chrome on your computer. `start.mjs` takes an address and `play.mjs` takes `AT=<address>` to test a published copy.

## Credits

- Surfaces: Poly Haven and ambientCG (CC0)
- Bodies and clothes: MakeHuman (CC0)
- Movement: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu
- Type: Big Shoulders Display and Barlow (SIL Open Font License)
- three.js (MIT)

Full texts are in [licenses.txt](licenses.txt). Music and sound are made by the game itself as it runs. `tools/` holds the scripts that turned the downloaded source material into `assets/`; that material (800 MB) is not in this repository, and the game does not need it.
