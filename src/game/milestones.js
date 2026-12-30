// What there is to discover, for every city and every hero: words and numbers only. milesOf(land, hero) gives the list; explore.js ticks it off.
// id    1 to 24 letters, digits or _. Never changed once it is out, because saved games remember it. No two cities and no two heroes share one
// g     group: see GROUPS. n: its name on the page. call: what the voice of the city says about it (who: somebody else says it)
// to    [x, y, z, yaw] where somebody is set down who wants to be taken there. A fifth number, if there is one, is how far up the view looks (cam.pitch)
// near  a kind of vehicle (or a list) that it needs, for entries without a spot of their own. Whoever wants to be taken there is set down beside one,
//       and if there is an `at`, beside the one nearest to it. As soon as somebody sits in it, the marker shows the way to the `at`
// run   for a car with an `at`: it waits at the edge of the country road, that many metres before the place, and looks at it (240 if nothing is given; less than 0: on the other side)
// from  [x, z, yaw] for a car with an `at` out on open ground: it waits there and looks that way
// hide  a riddle; the name stays secret until the place is found. say: what the voice says at the moment it is found
// How it counts, one of:
// ride  a kind of vehicle or a list of kinds (names as in rides.js). for: metres driven in it, or air: seconds with it off the ground, in one go
// at    [x, y, z, r] being within r metres of that point, measured in all three directions. max: only if no faster than so many metres a second (45 if nothing is given)
// when  a condition with a name. of: its number. If there is an `at` as well, it only counts there
//
// Small children play this. What would be dangerous for anybody else (the roof of a train, a leap from a tower, a car at full speed) is told as something only this
// hero can do, never as what a cousin or a passer-by did for fun; and a fast car counts only in an `at` on a road where nobody walks. test/miles.mjs checks both.
//
// The conditions. For everybody:
//   done    ticked by somebody else with G.explore.mark(id); `at` only says where it is (things to do: doings.js)
//   roof    stands on the roof of a moving train (faster than 5 m/s) for `of` seconds
//   fast    at the wheel of a car or bus that does `of` km/h
//   leap    at the wheel of a car with no wheel on the ground for `of` seconds
//   horn    has sounded the horn or the whistle of something they drive
//   dawn    is outside, on their feet or in the air, while the sun comes up (5.6 to 7.2 o'clock). Whoever is taken there sees it as a time-lapse: from 5.4 to 7.2 in about 12 s
//   night   is there after dark (20.5 to 4.5 o'clock; it is set to 21.5 for whoever is taken there)
//   noon    is there around noon and the sun is out (11.5 to 13 o'clock; set to 12.2, weather clear)
//   rain    is outside while it rains (the weather is set to rain)
//   fog     fog lies over the city and the hero is `of` metres or more above the street, so above it (the weather is set to fog, the hour to 7.2)
//   low     `of` seconds in one go less than 8 m above water and faster than 12 m/s, with their own powers, under a sail or a coat, or in anything that flies
//   drop    comes down `of` metres in one go, without standing on anything in between: the highest point since they last stood somewhere, minus where they are now
//   town    has been in `of` parts of the town (save.d.seen.d…, without the villages p0, p1 …)
//   photo   has `of` of the city's views in the album (save.d.seen.v…)
//   find    has found `of` of the forty things hidden in this city (save.d.tok)
//   map     has travelled with the map: to a mast, to a vehicle, or with "Take me there"
//   suit    wears another suit than the first one
//   cross   has left this land over its border and come out in the next one (G.cross)
// What a hero can do. A run without touching the ground ends when they stand on something:
//   swing   `of` lines one after the other without touching the ground (event attach)
//   perfect `of` perfect releases one after the other (event release with perfect; any other release starts again)
//   launch  leaps off a ledge right after a line has pulled them there (event launch)
//   wall    gains `of` metres of height along a wall in one go (state wall, or a run up it)
//   sail    `of` seconds under the sail in one go (state sail)
//   fall    falls at `of` metres a second, without a vehicle
//   trick   `of` tricks without touching the ground (G.n.trick)
//   fly     `of` seconds of free flight in one go (state fly)
//   speed   moves at `of` metres a second without a vehicle
//   arc     Isobar's arc lances burn (pow.arc)
//   lift    a car or something as heavy hangs on the line or rests on the hands for `of` seconds (G.loads.held)
//   throw   throws what they have lifted
//   burst   event burst: Isobar's push of air, Noontide's thunderclap
//   shell   holds the shell, the rings or their ground for `of` seconds in one go (pow.shell)
//   flares  Isobar sends up flares (pow.shots)
//   coat    `of` seconds on the coat in one go (state coat)
//   swoop   on the coat, climbs `of` metres above the lowest point of the dive before it, without touching anything
//   ledge   lands on a marked ledge (event perch)
//   bell    Curfew's hush bell rings (pow.bells)
//   smoke   stands in the smoke of Curfew's own making (pow.fogs)
//   still   stands or crouches `of` seconds without moving, 40 m or more above the street
//   step    `of` steps through space within 3 seconds (event blink)
//   stars   Orrery sends off shards of starlight (pow.shots)
//   well    Orrery opens a well of gravity (pow.well)
//   hour    Orrery's slow hour runs (pow.hour > 0)
//   spear   Noontide throws a spear of light (pow.beams)
//   sun     Noontide stands in the sun and is full of light (pow.lit > .3 and pow.g > .98)
import { EXTRA } from './extra/index.js';

// the groups in the order of the page
export const GROUPS = { drive: 'Drive and fly', see: 'Places', wild: 'Out in nature', power: 'What you can do', do: 'Things to do', find: 'Hidden places', all: 'And more' };

const CITY = {
  // ---- New Meridian. Dot hung lamps here for eleven years
  meridian: [
    { id: 'm_car', g: 'drive', n: 'A car', ride: 'car', for: 60,
      call: 'Everybody here leaves the key in the car. It is an old island rule: a car is for whoever needs it next.' },
    { id: 'm_bus', g: 'drive', n: 'A city bus', ride: 'bus', for: 60,
      call: 'Twelve metres of bus, and everybody wants the window seat. I know a driver who would love to sit in the back for once.' },
    { id: 'm_metro', g: 'drive', n: 'The Elevated', ride: 'rail', for: 60,
      call: 'The Elevated runs past the third floor of half the Foundry. People up there water their plants and wave at the train.' },
    { id: 'm_roof', g: 'drive', n: 'The roof of a moving train', when: 'roof', of: 3, near: 'rail',
      call: 'Nobody else in this city could stand on the roof of a moving train. You can. From down here it looks as if the Elevated has put up a small flag.' },
    { id: 'm_boat', g: 'drive', n: 'A speedboat', ride: 'boat', for: 80,
      call: 'Six speedboats are tied up around the island, and the river is as flat as a plate. Somebody should do something about that.' },
    { id: 'm_sail', g: 'drive', n: 'A sailing boat', ride: 'sail', for: 40,
      call: 'White sails in the harbour, and not one engine among them. It is so quiet out there that you can hear the water think.' },
    { id: 'm_ship', g: 'drive', n: 'The ferry, or a tug', ride: 'ship', for: 60,
      call: 'The ferry has crossed that river eleven thousand times. I think the captain would like to be a passenger once.' },
    { id: 'm_heli', g: 'drive', n: 'A helicopter', ride: 'heli', air: 5,
      call: 'There is a helicopter on the roof of the Terminal. The pilot went for a sandwich in spring and has not been seen since.' },
    { id: 'm_cabin', g: 'drive', n: 'The cable car', ride: 'cabin', air: 5,
      call: 'Red cabins hang over the river, over the park and over the harbour. Nobody talks in them. Everybody looks out.' },
    { id: 'm_tube', g: 'drive', n: 'A road under the sea', near: 'car', at: [2552, 2, 504, 36], from: [2477, 514.9, 1.571],
      call: 'There is a road at Brackwater that goes down under the sea, and at its other end you are in Hanlu Bay. The toll is one wave. I hung the lamps in there. It is the only job I ever had where it did not rain on me.' },

    { id: 'm_spire', g: 'see', n: 'Meridian Spire', at: [-40, 60, 360, 270], to: [-57.73, 71.26, 606.4, 3.07, .42],
      call: 'Everybody in this city looks up at the Spire once a day. Mostly to see what the weather is doing.' },
    { id: 'm_top', g: 'see', n: 'The very top of the Spire', at: [-42, 396, 362, 26], to: [-44.47, 386.4, 359.51, 3.14, -.2],
      call: 'Three hundred and ninety-seven metres, and the last of them is no wider than your two feet. The lamp up there has never had a visitor, because nobody but you could get that far.' },
    { id: 'm_square', g: 'see', n: 'Lumen Square', at: [-160, 4, 681, 75], to: [-160, .16, 625, 0, .22],
      call: 'All those screens shout at each other day and night. The thin one in the middle shouts the loudest, so that is where everybody meets.' },
    { id: 'm_mainsail', g: 'see', n: 'The Mainsail', at: [-759, 60, 200, 210], to: [-916.1, 110.52, 265.1, 1.96, .62],
      call: 'The biggest sail in the world, and it has never moved a metre. The ferry people find that very funny.' },
    { id: 'm_concord', g: 'see', n: 'Concord Towers', at: [109, 60, 2229, 190], to: [247.6, 125, 2171.6, -1.18, .56],
      call: 'They were finished on the same day, forty minutes apart. The older one has never let the other one forget it.' },
    { id: 'm_terminal', g: 'see', n: 'Union Grand Terminal', at: [304, 12, 120, 110], to: [217.1, .16, 96.7, 1.31, .29],
      call: 'If you ever lose somebody in this city, go and stand in front of the Terminal. Sooner or later everybody comes past.' },
    { id: 'm_cathedral', g: 'see', n: 'St. Aldous Cathedral', at: [-258, 12, -200, 110], to: [-325.4, .16, -251.7, .92, .55],
      call: 'It took them ninety years to build the cathedral, and then they noticed that they had forgotten the doorbell.' },
    { id: 'm_prow', g: 'see', n: 'The Prow', at: [-124, 12, 1000, 125], to: [-57.2, .16, 1077.6, -2.43, .48],
      call: 'A whole building in the shape of a ship, and it points straight up the avenue. One morning it will simply leave.' },
    { id: 'm_kestrel', g: 'see', n: 'Kestrel Bridge', at: [1222, 30, 1480, 360], to: [1000, 0, 1297.5, .65, .21],
      call: 'Stone towers, steel ropes, and one small falcon who thinks that the whole thing was built for her.' },
    { id: 'm_halloran', g: 'see', n: 'Halloran Bridge', at: [1199, 30, -1560, 360], to: [929.5, 0, -1670, 1.05, .27],
      call: 'Everybody takes pictures of Kestrel. Halloran carries twice the traffic and has never once complained.' },
    { id: 'm_keeper', g: 'see', n: 'The Lampkeeper', at: [-560, 30, 2790, 90], to: [-607.6, .1, 2826.5, 2.23, .44],
      call: 'The Lampkeeper has held that lantern up since before my grandmother was born. I cleaned it once. It took two weeks and a very long brush.' },
    { id: 'm_commons', g: 'see', n: 'Meridian Commons', at: [-160, 2, -1160, 260], to: [-210, .32, -1131, .11, .04],
      call: 'Somewhere in the middle of the park you cannot hear one single car. I found the spot once, and I have been looking for it ever since.' },
    { id: 'm_east', g: 'see', n: 'The far bank', at: [2000, 10, 0, 520], to: [1503, 0, -80, -1.15, .02],
      call: 'Over on the east bank they say that they have the better view. They are right. They can see us.' },
    { id: 'm_seawall', g: 'see', n: 'The walk on top of the tunnel', at: [2612, 16, 504, 14], to: [2604.5, 8.2, 507.4, 1.441, .03],
      call: 'On top of the tunnel at Brackwater somebody has put benches and flowers. There you sit with the sea on both sides, and under your feet people are driving to Hanlu Bay. The tower at the end is how the tunnel breathes.' },

    { id: 'm_dawn', g: 'wild', n: 'First light', when: 'dawn', at: [-42, 340, 362, 90], to: [-33.65, 365.4, 353.63, .87, -.08],
      call: 'The sun reaches the top of the Spire four minutes before it reaches the street. Nobody else can get up there, so those four minutes are all yours.' },
    { id: 'm_night', g: 'wild', n: 'The city at night', when: 'night', at: [1052, 84, 1480, 60], to: [1049, 80, 1466, -2.18, -.06],
      call: 'I hung lamps in this city for eleven years, and I have never seen them all at once. You could, after dark, from the top of Kestrel Bridge. Nobody else gets up there.' },
    { id: 'm_low', g: 'wild', n: 'Low over the river', when: 'low', of: 3, to: [1048, 80, 1494, 0, -.35],
      call: 'The gulls fly so low over the river that they can see their own feet. There is only one person in this city who could join them.' },
    { id: 'm_under', g: 'wild', n: 'Under Kestrel Bridge', at: [1003, 1, 1480, 30], to: [999, 0, 1479, 1.57, .12],
      call: 'Have you ever seen Kestrel Bridge from underneath? That is where she keeps her echo.' },
    { id: 'm_drop', g: 'wild', n: 'From the roofs to the street', when: 'drop', of: 200, to: [-36.53, 386.4, 360.48, 0, -.3],
      call: 'The lift takes fifty-one seconds from the top of this city to the bottom, and everybody takes the lift. Everybody except you.' },
    { id: 'm_rain', g: 'wild', n: 'A wet street', when: 'rain',
      call: 'When it rains here, every street turns into a mirror and the city is twice as big. Half of it is upside down.' },
    { id: 'm_town', g: 'wild', n: 'Every part of town', when: 'town', of: 11,
      call: 'Eleven parts of town, and each of them says that it is the real one. Somebody would have to see them all to settle it.' },

    { id: 'm_photo', g: 'all', n: 'A picture for the album', when: 'photo', of: 1,
      call: 'I bought an album for the sights of this city, and it is still empty. I only ever photograph cables.' },
    { id: 'm_find', g: 'all', n: 'A brass token', when: 'find', of: 1,
      call: 'Forty old brass tokens lie on the highest ledges of this city, where nobody but you can reach them. They buy nothing and open nothing. I still want to know why.' },
    { id: 'm_find10', g: 'all', n: 'Ten brass tokens', when: 'find', of: 10,
      call: 'One brass token is a coincidence. Ten of them make a very good sound in a pocket.' },
    { id: 'm_horn', g: 'all', n: 'A loud hello', when: 'horn', near: 'ship',
      call: 'The ferry has a horn that makes the windows hum in Brackwater. People there say hello back. It takes them a while.' },
    { id: 'm_suit', g: 'all', n: 'Something else to wear', when: 'suit',
      call: 'I saw your suit on the washing line. Do you have another one, or were you planning to stay in today?' },
    { id: 'm_map', g: 'all', n: 'From here to there in a blink', when: 'map',
      call: 'You were on the other side of town a second ago. I looked down at my sandwich, and now you are here. How?' },
    { id: 'm_cross', g: 'all', n: 'Beyond the last buoy', when: 'cross',
      call: 'The map on my wall ends at the last buoy. The sea does not. Somewhere out there is Hanlu Bay, and it smells of noodles. By water it is too far for everybody but you.' },
  ],

  // ---- Hanlu Bay. Auntie Bo runs the harbour radio from her noodle boat, and has relatives everywhere
  hanlu: [
    { id: 'h_car', g: 'drive', n: 'A car', ride: 'car', for: 60,
      call: 'In this city a car belongs to whoever is going somewhere. Everybody else is only keeping it warm.' },
    { id: 'h_metro', g: 'drive', n: 'The Harbour Line', ride: 'metro', for: 60,
      call: 'The Harbour Line runs right past the kitchens on the second floor. By Saltmarket you know what the whole city is having for dinner.' },
    { id: 'h_rail', g: 'drive', n: 'The Coast Line', ride: 'rail', for: 100,
      call: 'The Coast Line goes out along the sea, and from the left side you can see whales. I have never seen one. But it is always the left side.' },
    { id: 'h_roof', g: 'drive', n: 'The roof of a moving train', when: 'roof', of: 3, near: ['metro', 'rail'],
      call: 'On top of a moving train there is room for exactly one person in this whole city, and that is you. The rest of us sit inside, where it is warm.' },
    { id: 'h_boat', g: 'drive', n: 'A speedboat', ride: 'boat', for: 80,
      call: 'There are boats tied up all along the quays with nobody in them. A boat with nobody in it gets sad. That is well known.' },
    { id: 'h_sail', g: 'drive', n: 'A sailing boat', ride: 'sail', for: 40,
      call: 'No engine, no smoke, no shouting. A sailing boat is the only polite thing in this whole harbour.' },
    { id: 'h_dragonboat', g: 'drive', n: 'A dragon boat', ride: 'dragonboat', for: 40,
      call: 'The dragon boats race once a year. The other three hundred and sixty-four days they lie at the quay and look fierce. Take one for a little walk, they like that.' },
    { id: 'h_ship', g: 'drive', n: 'A real ship', ride: 'ship', for: 60,
      call: 'That freighter is a hundred and fifty metres long and needs four kilometres to stop. I would let you steer it. I would only move my boat first.' },
    { id: 'h_heli', g: 'drive', n: 'A helicopter', ride: 'heli', air: 5,
      call: 'Six helicopters stand about in this city, and every one of them is waiting for somebody important. You will do.' },
    { id: 'h_jet', g: 'drive', n: 'A jet', ride: 'jet', air: 4,
      call: 'There are small jets out at the airfield, very fast and very loud. Nobody has ever spilled soup in one. There is no room for the soup.' },
    { id: 'h_airliner', g: 'drive', n: 'An airliner', ride: 'airliner', air: 4,
      call: 'Five airliners are waiting on the airport island. Two hundred seats each, and the best one is right at the front.' },
    { id: 'h_cabin', g: 'drive', n: 'The cable car', ride: 'cabin', air: 5,
      call: 'The cable car goes up into the clouds, and everybody comes down again very quiet. It has done that to me three times.' },
    { id: 'h_fast', g: 'drive', n: 'Fast, on the long bridge', when: 'fast', of: 130, near: 'car', at: [-2115, 34, 2068, 940], max: 99,
      call: 'The Harbour Bridge is two kilometres long, and nobody walks on it. We others drive over it slowly and look at the ships. Only you have quick enough hands for anything else.' },
    { id: 'h_leap', g: 'drive', n: 'All four wheels in the air', when: 'leap', of: .2, near: 'car', at: [-1070, 96, -2888, 160], from: [-1070, -3130, 0], max: 99,
      call: 'The hills north of the town have humps like a sea snake. My delivery man drives around them, because of the eggs. Only you could fly over one and come down on four wheels.' },
    { id: 'h_tunnel', g: 'drive', n: 'Through the mountain to Ravipura', near: 'car', at: [6481, 230, -666, 45], run: 130,
      call: 'The Pass Road goes into the mountain, and where it comes out again it is Ravipura. I sent a soup through there once. It arrived warm, and the bowl came back with a mango in it.' },

    { id: 'h_noodles', g: 'see', n: 'The noodle boat', at: [-344, 1, 1649, 26], to: [-344.5, .16, 1645.5, .05, -.12],
      call: 'My boat is at the south quay, the one with the steam. You may visit. You may not touch the chilli.' },
    { id: 'h_lantern', g: 'see', n: 'The Lantern', at: [-401, 20, 1228, 180], to: [-503.9, .16, 1168, 1.05, .8],
      call: 'The Lantern turns a little as it goes up. The builders say it is because of the wind. I say it wanted to see the harbour.' },
    { id: 'h_fins', g: 'see', n: 'The Twin Fins', at: [-847, 20, 1212, 140], to: [-918.4, .16, 1266.8, 2.23, .62],
      call: 'The wind between the Twin Fins steals umbrellas. On Fridays the doorman gives them all back.' },
    { id: 'h_exchange', g: 'see', n: 'The Exchange', at: [46, 20, 1243, 140], to: [-25.4, .16, 1297.8, 2.23, .62],
      call: 'Somebody stacked five glass boxes and did not put them straight. Then they planted a garden on every one, so nobody could complain.' },
    { id: 'h_bridge', g: 'see', n: 'The Harbour Bridge', at: [-2026, 40, 1954, 420], to: [-1918.7, 34.1, 1828.5, 2.48, 0],
      call: 'The bridge hums when the wind comes from the west. The gulls know the tune. By now I know it too.' },
    { id: 'h_rows', g: 'see', n: 'Lantern Rows', at: [-1140, 6, 380, 170], to: [-1132.2, .16, 439.5, -3.01, .02],
      call: 'In Lantern Rows the signs hang so close together that the rain has trouble getting down to the street.' },
    { id: 'h_port', g: 'see', n: 'The container port', at: [-2993, 15, 2347, 200], to: [-2954.7, 0, 2439.4, -2.75, .02],
      call: 'Red, blue, green, blue, red. A crane driver told me that they stack them prettily on purpose, because the days are long.' },
    { id: 'h_peak', g: 'see', n: 'Lantern Peak', at: [2140, 623, -1560, 60], to: [2102, 626.85, -1539, -.74, -.16],
      call: 'There is a red pavilion on Lantern Peak. People go up there to say something important, and then all they say is: look.' },
    { id: 'h_saltwind', g: 'see', n: 'Saltwind', at: [3250, 10, 4820, 240], to: [3128, 4.37, 4906, 2.29, .06],
      call: 'The big white windmills above Saltwind wave all day long. The village waves back, but only at visitors.' },
    { id: 'h_cove', g: 'see', n: 'Anchor Cove', at: [1250, 6, 3450, 180], to: [1250, -.83, 3471, 3.14, -.02],
      call: 'In Anchor Cove there is a grandfather who once caught a crab this big. Every year it is a little bigger.' },
    { id: 'h_paddies', g: 'see', n: 'Hollow Paddies', at: [-3300, 40, -3500, 240], to: [-3350, 36.42, -3610, .43, 0],
      call: 'In Hollow Paddies the jungle begins right behind the kitchen door. In the evening the frogs hold a meeting, and everybody is invited.' },
    { id: 'h_cranes', g: 'see', n: 'Crane Fields', at: [-5250, 20, -2950, 240], to: [-5190, 22.79, -2945, -1.65, 0],
      call: 'Crane Fields is named after the big white birds. They moved away when my uncle began to sing. Everybody hopes that they come back. Nobody tells my uncle.' },

    { id: 'h_summit', g: 'wild', n: 'The mountain without a name', at: [-1168, 952, -6107, 60], to: [-1168, 948.82, -6095, 0, -.12],
      call: 'Far behind the jungle there is a mountain, nine hundred and fifty metres high. It has no name, because nobody else could ever get to the top. You can. And then you may choose one.' },
    { id: 'h_jungle', g: 'wild', n: 'The jungle', at: [1500, 120, -1150, 330], to: [1592, 130.73, -1188, -.69, -.02],
      call: 'Behind the last street the jungle begins, and it is never quite quiet. Something in there laughs at my jokes.' },
    { id: 'h_dawn', g: 'wild', n: 'Sunrise on Lantern Peak', when: 'dawn', at: [2140, 623, -1560, 80], to: [2145.01, 621.9, -1556.02, .9, -.06],
      call: 'Every morning the sun climbs over the hills, and nobody sells tickets for it. The best seat is on Lantern Peak.' },
    { id: 'h_night', g: 'wild', n: 'Lantern Rows after dark', when: 'night', at: [-1140, 6, 380, 170], to: [-1200, .16, 483.9, 2.62, .02],
      call: 'After dark, Lantern Rows switches on every sign it has. You could read a newspaper on the pavement at midnight. Half the street does.' },
    { id: 'h_rain', g: 'wild', n: 'Proper rain', when: 'rain',
      call: 'It smells of rain. Not the small kind, the kind with a drum in it. Put your face up once, it costs nothing.' },
    { id: 'h_low', g: 'wild', n: 'Low over the harbour', when: 'low', of: 3, to: [-1794.8, 29.09, 1646.1, -2.23, -.2],
      call: 'The cormorants fly home so low that their feet draw a line on the water. Forty years I have watched that. You are the only one who could fly along beside them.' },
    { id: 'h_under', g: 'wild', n: 'Under the Harbour Bridge', near: 'boat', at: [-2054, 1, 1990, 60],
      call: 'From below, the bridge is a completely different bridge. Every fisherman knows that, and not one tourist.' },
    { id: 'h_drop', g: 'wild', n: 'From the mountain to the sea', when: 'drop', of: 400, to: [2102, 626.85, -1539, -.74, -.3],
      call: 'What rains on the mountain at noon is in the harbour by supper. Everybody else takes the cable car down. You are the only one who could race the rain.' },
    { id: 'h_town', g: 'wild', n: 'Every part of town', when: 'town', of: 7,
      call: 'Seven parts of town, and in every one of them the dumplings are folded differently. That is what we call culture.' },

    { id: 'h_photo', g: 'all', n: 'A picture for the wall', when: 'photo', of: 1,
      call: 'My boat has one wall and nothing hangs on it. Eight views in this city would look very good there.' },
    { id: 'h_find', g: 'all', n: 'A wish lantern', when: 'find', of: 1,
      call: 'Some of the wish lanterns never got all the way up. They sit on the roofs, where nobody but you can reach them, with somebody\'s wish inside, and feel foolish.' },
    { id: 'h_find10', g: 'all', n: 'Ten wish lanterns', when: 'find', of: 10,
      call: 'Ten wishes on their way again, that would be something. One of them is mine. No, I am not telling you which.' },
    { id: 'h_horn', g: 'all', n: 'A loud hello', when: 'horn', near: 'ship',
      call: 'One long blast of the horn means good morning. Two mean: is there any soup left? Three mean move.' },
    { id: 'h_suit', g: 'all', n: 'Something else to wear', when: 'suit',
      call: 'You have worn that for days. My niece says that clothes also need a holiday.' },
    { id: 'h_map', g: 'all', n: 'From here to there in a blink', when: 'map',
      call: 'A moment ago you were on the hill, and now you are by the water. My delivery boy should learn that.' },
    { id: 'h_cross', g: 'all', n: 'Over the last ridge', when: 'cross',
      call: 'Behind our last ridge the world goes on, I have it from the gulls. New Meridian one way, Ravipura the other, and mountains with snow.' },
  ],

  // ---- Carillon. Pip sweeps chimneys and hears everything
  carillon: [
    { id: 'c_car', g: 'drive', n: 'A car', ride: 'car', for: 60,
      call: 'Nobody locks a car in Carillon. They say if somebody takes it, at least it\'ll get some fresh air.' },
    { id: 'c_metro', g: 'drive', n: 'The Quay Elevated', ride: 'metro', for: 60,
      call: 'The Elevated goes right between the houses. At Weavers there\'s a baker who waves at me with a bun, every single day. One day I\'ll wave back with a bun.' },
    { id: 'c_rail', g: 'drive', n: 'The Night Mail', ride: 'rail', for: 100,
      call: 'The Night Mail\'s got a real steam engine in front, and it goes out over the moor with everybody\'s letters. I\'d drive it for nothing. I\'d pay.' },
    { id: 'c_roof', g: 'drive', n: 'The roof of a moving train', when: 'roof', of: 3, near: ['metro', 'rail'],
      call: 'Nobody can stand on top of a moving train. I mean it, nobody. Only you. I\'ll sit inside and listen to your feet.' },
    { id: 'c_boat', g: 'drive', n: 'A motor boat', ride: 'boat', for: 80,
      call: 'There\'s boats tied up all down the river, and the man who minds them is asleep. He\'s been asleep since Monday.' },
    { id: 'c_sail', g: 'drive', n: 'A sailing boat', ride: 'sail', for: 40,
      call: 'The sailing boats go so far out on the Sound that they\'re just a white dot. Then they come back and act like it was nothing.' },
    { id: 'c_ship', g: 'drive', n: 'The ferry, or a tug', ride: 'ship', for: 60,
      call: 'The tug\'s the smallest ship on the river, and she drags all the big ones about by the nose. I like the tug.' },
    { id: 'c_heli', g: 'drive', n: 'A helicopter', ride: 'heli', air: 5,
      call: 'There\'s a helicopter behind the infirmary and another one out on the cliff. I\'ve counted the bolts. It\'s a lot of bolts.' },
    { id: 'c_fast', g: 'drive', n: 'Fast, out on the moor', when: 'fast', of: 130, near: 'car', at: [2620, 85, -6299, 1090], max: 99,
      call: 'The Moor Road\'s all empty up north, miles and miles of it. The coal man goes along it like a snail, and that\'s right, he\'s got coal. You\'re the only one who could do it properly fast.' },
    { id: 'c_leap', g: 'drive', n: 'All four wheels in the air', when: 'leap', of: .2, near: 'car', at: [1168, 62, -1555, 180], max: 99,
      call: 'There\'s a bump on Moor Road. The bread van creeps over it, so the bread doesn\'t notice. You\'re the only one whose car could fly over it and come down on its wheels.' },
    { id: 'c_tunnel', g: 'drive', n: 'The hole in the hill', near: 'car', at: [1745, 108, -8407, 45], run: 90,
      call: 'There\'s a hole in the hill at the end of the North Road, with a proper gate round it. You go in and it\'s autumn, and you come out and somebody\'s cooking noodles. I\'ve asked what it is in the middle. Nobody knows.' },

    { id: 'c_spire', g: 'see', n: 'The Guild Spire', at: [-73, 15, -665, 120], to: [-45.2, .16, -729.7, -.39, .62],
      call: 'Black stone all the way up, and right at the top a pointy copper roof. It\'s the one chimney I\'m not allowed to sweep. It isn\'t even a chimney.' },
    { id: 'c_top', g: 'see', n: 'High up on the Guild Spire', at: [-73, 180, -665, 30], to: [-84, 173.4, -660, -2, -.22],
      call: 'There\'s a tiny terrace right under the copper roof of the Guild Spire. It\'s got no stairs, so nobody else can get there. Only pigeons. And you, if you like.' },
    { id: 'c_minster', g: 'see', n: 'The Bell Minster', at: [40, 15, -115, 100], to: [-3.6, .16, -148.5, .92, .62],
      call: 'When the big bell goes, put your hand flat on the wall. The whole church purrs like a cat.' },
    { id: 'c_station', g: 'see', n: 'Northgate Station', at: [-1085, 12, -1163, 150], to: [-1172, .16, -1150, 1.72, .12],
      call: 'Glass roof, brass clock, and a pigeon who thinks she\'s the stationmaster. The trains do what she says, too.' },
    { id: 'c_orrin', g: 'see', n: 'St Orrin\'s', at: [1248, 10, -524, 140], to: [1278, .16, -599, -.38, .22],
      call: 'St Orrin\'s is where they fix people. They fixed my arm there and gave me a biscuit. It was a very good biscuit. The arm\'s good, too.' },
    { id: 'c_mills', g: 'see', n: 'The mills', at: [-1217, 15, 775, 170], to: [-1205, .16, 913, -3.05, .14],
      call: 'The mills go on for ever, brick after brick after brick. I counted them once. I got to nine hundred, and then somebody said hello.' },
    { id: 'c_canal', g: 'see', n: 'The canal', at: [-820, 4, 200, 400], to: [-1090, 0, 218.4, 1.52, -.08],
      call: 'If you stand on a humpback bridge when a boat goes under, you\'re the troll. That\'s not a story, that\'s the rule.' },
    { id: 'c_crag', g: 'see', n: 'The Lantern Crag', at: [560, 40, 1990, 90], to: [564.7, 33.74, 1954.3, -.13, .53],
      call: 'The keeper out on the crag has got one lamp, one cat and four hundred books. You\'re allowed to look at the lamp.' },
    { id: 'c_stones', g: 'see', n: 'The standing stones', at: [2680, 318, -4356, 60], to: [2661, 316.22, -4363, 1.22, .04],
      call: 'There\'s a ring of stones up by the lake, and they all lean in as if somebody\'s telling a secret. They stop when you come.' },
    { id: 'c_fellbeck', g: 'see', n: 'Fellbeck', at: [-1000, 146, -4100, 190], to: [-1108.6, 139.72, -4182, .92, .02],
      call: 'Fellbeck\'s got one street and one pump. The pump\'s the exciting bit.' },
    { id: 'c_stonewater', g: 'see', n: 'Stonewater', at: [2550, 305, -4300, 170], to: [2522, 286.3, -4294, -.8, -.06],
      call: 'Stonewater\'s got water on the left and water on the right. They\'ve been arguing for years about which one\'s the lake.' },
    { id: 'c_gannet', g: 'see', n: 'Gannet Head', at: [4300, 56, -150, 190], to: [4238, 51.27, -134, 1.82, 0],
      call: 'Gannet Head\'s got a wood that\'s orange the whole year round. I brought my gran a leaf. She thinks it\'s a map, and I haven\'t said anything.' },

    { id: 'c_summit', g: 'wild', n: 'The top of the moor', at: [4061, 464, -5477, 50], to: [4079.46, 463.17, -5441.43, -2.9, .12],
      call: 'Four hundred and sixty-four metres, that\'s the very top of the moor. Somebody\'s left the kettle on up there. No, really. Wait till you see which kettle.' },
    { id: 'c_moor', g: 'wild', n: 'Out on the moor', at: [900, 330, -3500, 260], to: [946, 313.94, -3684, 2.09, -.08],
      call: 'There\'s nobody out on the moor. Just heather and wind, and you can shout anything you like. I shouted "soup". It felt great.' },
    { id: 'c_fog', g: 'wild', n: 'Above the fog', when: 'fog', of: 60, to: [24, 68, -119, -2.45, -.04],
      call: 'When the fog comes up, the whole city goes under and only the towers stick out. It\'s like a bath with spoons in it.' },
    { id: 'c_dawn', g: 'wild', n: 'Sunrise at the stones', when: 'dawn', at: [2680, 318, -4356, 80], to: [2665.53, 316.01, -4377.6, .77, .04],
      call: 'They say the old stones were put up so somebody could watch the sun come up. That\'s a lot of work for one morning. Must be good, then.' },
    { id: 'c_night', g: 'wild', n: 'The river at night', when: 'night', at: [-360, 4, -100, 500], to: [-302, .16, -260, -.5, -.08],
      call: 'Once the lamps are lit, there\'s two rows of them along the river. One on the quay and one in the water. The wobbly one\'s better.' },
    { id: 'c_low', g: 'wild', n: 'Low over the Sound', when: 'low', of: 3, to: [543, 32.4, 2033, -.2, -.25],
      call: 'The gulls on the Sound fly so low, their bellies get wet. Nobody else could keep up with them. You could. Mind your belly.' },
    { id: 'c_drop', g: 'wild', n: 'From the roofs to the street', when: 'drop', of: 120, to: [-84, 173.4, -660, -2, -.3],
      call: 'From right up there everybody else takes the stairs. There\'s four hundred of them, I\'ve swept every one. You\'re the only one who\'s got another way down.' },
    { id: 'c_town', g: 'wild', n: 'Every part of town', when: 'town', of: 5,
      call: 'Five parts of town, and I\'ve got a chimney in every one. The soot\'s different. You wouldn\'t think so, but it is.' },

    { id: 'c_photo', g: 'all', n: 'A picture for Gran', when: 'photo', of: 1,
      call: 'My gran can\'t do the stairs any more, so she can\'t see the sights. If somebody had a picture, I\'d take it up to her.' },
    { id: 'c_find', g: 'all', n: 'A lost letter', when: 'find', of: 1,
      call: 'The wind got into a mail bag, and now there\'s forty letters up on the roofs, where only you can get at them. One blew down to me. It was about a pig.' },
    { id: 'c_find10', g: 'all', n: 'Ten lost letters', when: 'find', of: 10,
      call: 'Ten letters, that\'d be a proper evening. I do the voices when I read them out.' },
    { id: 'c_horn', g: 'all', n: 'A loud hello', when: 'horn', near: 'rail',
      call: 'The engine driver let me pull the whistle once. They heard it in Fellbeck. All forty dogs answered.' },
    { id: 'c_suit', g: 'all', n: 'Something else to wear', when: 'suit',
      call: 'You could wear something else for once. I can\'t, mine\'s stuck on.' },
    { id: 'c_map', g: 'all', n: 'From here to there in a blink', when: 'map',
      call: 'Hang on, you were by the river just now! Do it again. I wasn\'t looking.' },
    { id: 'c_cross', g: 'all', n: 'Past the edge of the moor', when: 'cross',
      call: 'If you keep going past the end of the moor, there\'s mountains with snow on. And there\'s people who\'ve never even heard of our fog.' },
  ],

  // ---- Valdorne. Emil is the railway's youngest signalman and believes in forms
  valdorne: [
    { id: 'v_car', g: 'drive', n: 'A car', ride: 'car', for: 60,
      call: 'A car has to be moved once a week, or it forgets how. That is a regulation. Most of the ones down there are overdue.' },
    { id: 'v_rail', g: 'drive', n: 'The Hochfirn Line', ride: 'rail', for: 100,
      call: 'The Hochfirn Line climbs almost five hundred metres on a cogwheel. My supervisor says that it is only a train. My supervisor has never sat on the left.' },
    { id: 'v_roof', g: 'drive', n: 'The roof of a moving train', when: 'roof', of: 3, near: 'rail',
      call: 'Nobody may stand on the roof of a moving train. It is in the regulations, on page one, in red. There is exactly one exception in this valley, and it has your name on it.' },
    { id: 'v_boat', g: 'drive', n: 'A motor boat', ride: 'boat', for: 80,
      call: 'There are motor boats at the lake, and the lake has no traffic lights. I asked. They said it does not need any. I still think about it.' },
    { id: 'v_sail', g: 'drive', n: 'A sailing boat', ride: 'sail', for: 40,
      call: 'Nine white sails on the lake this morning. Their timetable has only one entry. It says: later.' },
    { id: 'v_ship', g: 'drive', n: 'The ferry', ride: 'ship', for: 60,
      call: 'Mother Aldine\'s ferry was punctual before there were clocks in this valley. She sings to it. I have not tried that with a train yet.' },
    { id: 'v_heli', g: 'drive', n: 'A helicopter', ride: 'heli', air: 5,
      call: 'There is a helicopter up on the dam. I have a form for borrowing it. In two years nobody has filled it in, and it is such a good form.' },
    { id: 'v_jet', g: 'drive', n: 'A jet', ride: 'jet', air: 4,
      call: 'A jet needs forty seconds from one end of the valley to the other. My train needs forty minutes, and mine has a dining trolley.' },
    { id: 'v_airliner', g: 'drive', n: 'An airliner', ride: 'airliner', air: 4,
      call: 'There is one airliner at our airfield, and it flies between the mountains as if they were furniture. Somebody has to sit in front.' },
    { id: 'v_cabin', g: 'drive', n: 'The cable car', ride: 'cabin', air: 5,
      call: 'On the cable car everybody talks until about halfway. Then they look down, and it is quiet until the top. I have measured it.' },
    { id: 'v_fast', g: 'drive', n: 'Fast, on an empty road', when: 'fast', of: 130, near: 'car', at: [-1705, 12, 1743, 900], max: 99,
      call: 'Everybody drives slowly through our valley, and that is a good rule. There is exactly one exception, for you, on one empty road. I have stamped it myself. Twice.' },
    { id: 'v_leap', g: 'drive', n: 'All four wheels in the air', when: 'leap', of: .2, near: 'car', at: [1418, 29, -600, 150], max: 99,
      call: 'There is a hump on the Lake Road. The post van goes over it very slowly, and so does everybody else. Only your car is allowed to leave the ground there. I have looked it up.' },
    { id: 'v_tunnel', g: 'drive', n: 'Through the mountain to Carillon', near: 'car', at: [-6384, -30, 558, 45], run: 180,
      call: 'The River Road goes into the mountain here and comes out in Carillon. On our side I advise sunglasses, on theirs fog lamps. So somewhere in the tunnel there has to be a line. I would like to paint it.' },

    { id: 'v_ylva', g: 'see', n: 'St Ylva', at: [298, 12, -268, 100], to: [285, .16, -318, .34, .42],
      call: 'St Ylva wears a green copper hat, and she has not taken it off for four hundred years. Not even in church.' },
    { id: 'v_hall', g: 'see', n: 'The Town Hall', at: [-219, 12, -247, 90], to: [-161, .16, -189, -2.36, .24],
      call: 'The Town Hall has a window for every day of the year. In a leap year they leave a door open.' },
    { id: 'v_hotel', g: 'see', n: 'The Hotel Belvarde', at: [840, 12, -435, 90], to: [785.6, .16, -409, 1.96, .62],
      call: 'At the Belvarde they iron the newspapers so that nobody gets black fingers. I iron my timetables now, too.' },
    { id: 'v_central', g: 'see', n: 'Valdorne Central', at: [-1267, 8, -552, 90], to: [-1310, .16, -583, .95, .12],
      call: 'You are always welcome at Valdorne Central. I am the one in the window with the red flag and the green flag and the apple.' },
    { id: 'v_observatory', g: 'see', n: 'The Observatory', at: [1790, 172, -1180, 80], to: [1811.9, 164.4, -1151.4, -2.49, .29],
      call: 'The telescope up there can see things that happened a thousand years ago. It has never found my supervisor\'s pen.' },
    { id: 'v_dam', g: 'see', n: 'The Great Dam', at: [-300, 300, -3960, 160], to: [-380, 300, -3955, 1.4, -.14],
      call: 'There is a road along the very top of the dam. On one side is a lake, and on the other side is nothing at all, quite a lot of it.' },
    { id: 'v_viaduct', g: 'see', n: 'The viaduct', at: [-586, 285, -4694, 340], to: [-824, 308.24, -4564, 2.19, -.16],
      call: 'My favourite signal is the one before the viaduct. I am supposed to keep it green. Sometimes I keep it red, so that people can look.' },
    { id: 'v_tarn', g: 'see', n: 'The Tarn', at: [-3960, 676, -5240, 420], to: [-4046.5, 678.66, -5196.99, 2.46, -.05],
      call: 'There is a lake under the glacier that is so cold and so still that the mountains use it as a mirror. They take their time.' },
    { id: 'v_hochfirn', g: 'see', n: 'Hochfirn', at: [-797, 316, -6480, 190], to: [-771.1, 309.28, -6383.4, -2.88, .02],
      call: 'Hochfirn is where my line ends. After that there is only up. The snow knows every house there by name, and most of the goats.' },
    { id: 'v_dammberg', g: 'see', n: 'Dammberg', at: [-400, 14, -2960, 170], to: [-400, -.15, -2900, 3.05, .06],
      call: 'In Dammberg they live right below the dam and sleep very well. They say that it is like having a big brother.' },
    { id: 'v_seeblick', g: 'see', n: 'Seeblick', at: [4000, 45, -400, 190], to: [3914, 56.82, -420, 1.34, .02],
      call: 'Seeblick means "view of the lake". For that you have to look past one tree. There was a meeting about the tree. The tree stayed.' },
    { id: 'v_unterau', g: 'see', n: 'Unterau', at: [2300, 66, 3000, 190], to: [2300, 60.62, 3070, 3.14, .02],
      call: 'In Unterau it is so quiet that they noticed when my watch stopped. Somebody came to the window and said good night to it.' },
    { id: 'v_flussdorf', g: 'see', n: 'Flussdorf', at: [-3300, -28, 2700, 190], to: [-3404, -39.71, 2830, 2.47, .02],
      call: 'Flussdorf means "village on the river". The river has moved since then. The sign is still the old one, because there is no form for rivers.' },

    { id: 'v_summit', g: 'wild', n: 'The highest peak', at: [-3005, 2125, -7618, 60], to: [-2999.91, 2126.3, -7613.56, 3.77, .2],
      call: 'It is 2125 metres high. Everybody else needs a guide and two days. You are the only one who just arrives. A star is lit up there every evening, and I would like to know by whom.' },
    { id: 'v_snow', g: 'wild', n: 'Snow', at: [1600, 1290, -4540, 200], to: [1576.6, 1277.96, -4489.6, -1.6, -.1],
      call: 'Down here it is spring, and up there it is winter all year round. It is the only place where I have ever been late: I made a snowman.' },
    { id: 'v_meadow', g: 'wild', n: 'A meadow high up', at: [-1090, 540, -6700, 200], to: [-1088.7, 541.76, -6700, .94, -.12],
      call: 'Above Hochfirn there are meadows with more grass than anybody has ever counted. I started. A cow ate my list.' },
    { id: 'v_dawn', g: 'wild', n: 'Sunrise in the mountains', when: 'dawn', at: [1600, 1300, -4520, 160], to: [1580, 1268.83, -4470, .87, -.06],
      call: 'In the morning the peaks turn pink, one after the other, from the highest to the lowest. It is the most punctual thing in this valley.' },
    { id: 'v_night', g: 'wild', n: 'The stars over the Observatory', when: 'night', at: [1790, 172, -1180, 120], to: [1824.8, 164.4, -1170.7, -1.83, .62],
      call: 'At night, from the hill of the Observatory, there are more stars than there are lamps in the valley. I counted until I was cold.' },
    { id: 'v_low', g: 'wild', n: 'Low over the lake', when: 'low', of: 3, to: [-712, 363.28, -4112, 1.96, -.2],
      call: 'The swallows drink from the lake without stopping. Nobody else can fly that low, except you. I drink my coffee sitting down, and I still spill it.' },
    { id: 'v_under', g: 'wild', n: 'Under the viaduct', at: [-150, 302, -4095, 60], to: [-130.5, 302.49, -4082.9, 3.14, .14],
      call: 'Everybody knows the viaduct from above. The arches are underneath. I believe that the builders were a little proud of those.' },
    { id: 'v_drop', g: 'wild', n: 'From the snow to the valley', when: 'drop', of: 500, to: [-3011.9, 2126.3, -7611.33, -.8, -.24],
      call: 'A snowflake needs a whole spring to get from the peak down to the lake. Everybody else takes the cable car. You are the only one in this valley who has another way.' },
    { id: 'v_town', g: 'wild', n: 'Every part of town', when: 'town', of: 5,
      call: 'There are five parts of town on my map, and I have only ever been in four of them. The fifth one has a very steep street.' },

    { id: 'v_photo', g: 'all', n: 'A picture for the waiting room', when: 'photo', of: 1,
      call: 'The waiting room has eight empty picture frames. The form for pictures asks for "a view of the valley, not crooked".' },
    { id: 'v_find', g: 'all', n: 'A star lens', when: 'find', of: 1,
      call: 'The lenses of the big telescope are scattered all over the valley, up where nobody else can reach them. They say that each of them still remembers something it saw.' },
    { id: 'v_find10', g: 'all', n: 'Ten star lenses', when: 'find', of: 10,
      call: 'With ten lenses the telescope could see again a little. Blurred, but it would be a start. I also see blurred before breakfast.' },
    { id: 'v_horn', g: 'all', n: 'A loud hello', when: 'horn', near: 'rail',
      call: 'The whistle has to be blown before every tunnel. After the tunnel it is not required. I have never met a driver who stopped at "required".' },
    { id: 'v_suit', g: 'all', n: 'Something else to wear', when: 'suit',
      call: 'I own two uniforms, one for weekdays and one for weekdays when it rains. Do you also have a second one?' },
    { id: 'v_map', g: 'all', n: 'From here to there in a blink', when: 'map',
      call: 'You have just travelled eleven kilometres in no minutes. I have to enter that somewhere. There is no column for it.' },
    { id: 'v_cross', g: 'all', n: 'Behind the last mountain', when: 'cross',
      call: 'My map ends behind the last mountain. There is a small arrow, and it says "Carillon". I have always wanted to know who drew that arrow.' },
  ],

  // ---- Ravipura. Meher drives the metro
  ravipura: [
    { id: 'r_car', g: 'drive', n: 'A car', ride: 'car', for: 60,
      call: 'Half this city is looking for a parking space. If you drive one of these cars away, somebody will kiss the ground behind you.' },
    { id: 'r_tuk', g: 'drive', n: 'A rickshaw', ride: 'tuk', for: 60,
      call: 'A rickshaw has three wheels, one mirror and a horn that does most of the driving. You have not been here until you have been in one.' },
    { id: 'r_metro', g: 'drive', n: 'The Sunrise Line', ride: 'metro', for: 60,
      call: 'That is my train up there. You may drive it once. Once. And mind the doors at Lamp Bazaar, they like people.' },
    { id: 'r_rail', g: 'drive', n: 'The Desert Mail', ride: 'rail', for: 100,
      call: 'The Desert Mail crosses the whole red plain. There is nothing to see for an hour, and people still fight for the window.' },
    { id: 'r_roof', g: 'drive', n: 'The roof of a moving train', when: 'roof', of: 3, near: ['metro', 'rail'],
      call: 'Nobody rides on the roof of my train. I say so at every single stop. There is only one person in this city who can stand up there, and I have stopped arguing with you.' },
    { id: 'r_boat', g: 'drive', n: 'A motor boat', ride: 'boat', for: 80,
      call: 'There are motor boats below the ghats. The river is very wide and very patient, and it has not had any fun since the monsoon.' },
    { id: 'r_longboat', g: 'drive', n: 'A longboat', ride: 'longboat', for: 30,
      call: 'The longboats have crossed this river for a thousand years, always with somebody\'s uncle standing at the back. The uncle gives advice.' },
    { id: 'r_matboat', g: 'drive', n: 'A boat with a roof of mats', ride: 'matboat', for: 25,
      call: 'The small boats with the roofs of matting are the slowest thing in Ravipura. Even the cows overtake them. That is the whole point.' },
    { id: 'r_ship', g: 'drive', n: 'The ferry', ride: 'ship', for: 60,
      call: 'The ferry carries scooters, goats, a wedding and one man who only came for the ride. He has been on it since Tuesday.' },
    { id: 'r_heli', g: 'drive', n: 'A helicopter', ride: 'heli', air: 5,
      call: 'There is a helicopter up at the fort. It took four hundred years before anybody thought of a way round those stairs.' },
    { id: 'r_jet', g: 'drive', n: 'A jet', ride: 'jet', air: 4,
      call: 'The jets at the airfield are so fast that the pilots arrive before their lunch does. Then they stand there and wait for their lunch.' },
    { id: 'r_airliner', g: 'drive', n: 'An airliner', ride: 'airliner', air: 4,
      call: 'An airliner is just a metro with no stations, I always say. The pilots do not find that funny. But they say that you may sit in front. Only you.' },
    { id: 'r_fast', g: 'drive', n: 'Fast, up in the empty hills', when: 'fast', of: 130, near: 'car', at: [2730, 59, -4755, 740], max: 99, // between the Stone Herd and Dhara: nobody is about there on foot
      call: 'Up in the hills there is a road with nobody on it. Everybody else still drives slowly there, because of the potholes. You are the only one who sees them before they see you.' },
    { id: 'r_leap', g: 'drive', n: 'All four wheels in the air', when: 'leap', of: .2, near: 'car', at: [868, 78, -4512, 150], from: [690, -4690, .79], max: 99,
      call: 'The hills north of the city have humps like a camel. I go over them at walking pace and hold my tea. You are the only one who could fly over one and land on four wheels.' },
    { id: 'r_tunnel', g: 'drive', n: 'A road into the mountain', near: 'car', at: [5527, 7, -1000, 45], run: 200,
      call: 'At the end of the Tower Road you drive into a mountain, and when you come out it is Valdorne. They have snow there. It lies about on the mountains, and nobody even charges for it.' },

    { id: 'r_palace', g: 'see', n: 'The Lattice Palace', at: [316, 12, -1049, 90], to: [290, 0, -1012, 2.53, .3],
      call: 'The Lattice Palace has nine hundred windows, and behind every one somebody once watched the street and said: look at that hat.' },
    { id: 'r_ghats', g: 'see', n: 'The ghats', at: [0, 2, -640, 110], to: [0, .16, -660, .87, -.12],
      call: 'The steps go down into the river, and nobody knows how many there are. I have asked the river. It is still thinking about it.' },
    { id: 'r_kitchen', g: 'see', n: 'Dadi Kamla\'s kitchen', at: [262, 1, -652, 24], to: [264.1, .16, -662.3, -.26, .03],
      call: 'Our Dadi cooks down at the river for everybody who is hungry, and she decides who is hungry. You are. I can hear her from here.' },
    { id: 'r_bazaar', g: 'see', n: 'Lamp Bazaar', at: [-1544, 6, 725, 190], to: [-1619.2, .16, 606.9, 3.03, .04],
      call: 'In Lamp Bazaar they sell nothing but light. Small light, green light, light in the shape of a fish. Bring a bag.' },
    { id: 'r_disc', g: 'see', n: 'The Sun Disc', at: [694, 15, 609, 130], to: [630.4, .16, 672.6, 2.36, .62],
      call: 'They built a round tower and stood it on its edge, like a coin. The whole city is waiting for heads or tails.' },
    { id: 'r_terminus', g: 'see', n: 'Rohini Terminus', at: [1870, 10, 874, 130], to: [1782.2, .16, 910.4, 1.96, .18],
      call: 'Platform four leaves from platform six, and the ice cream is on platform nine, which does not exist. You will find it by the queue.' },
    { id: 'r_cauldron', g: 'see', n: 'The Cauldron', at: [-1947, 12, 1879, 130], to: [-1947, .16, 1879, 1.57, 0],
      call: 'Forty thousand people fit into the Cauldron, and all of them know better than the umpire. It is very quiet in there today. Go and stand in the middle.' },
    { id: 'r_fort', g: 'see', n: 'Rohini Fort', at: [100, 97, -1950, 110], to: [115.3, 95.4, -1987, -.39, .02],
      call: 'Nobody ever conquered Rohini Fort. They got halfway up the stairs, sat down, and asked for a glass of water.' },
    { id: 'r_mirrors', g: 'see', n: 'The Sun Fields', at: [4905, 20, -1392, 420], to: [5206.5, 5.07, -1160.7, -2.23, .17],
      call: 'Fourteen hundred mirrors, and all of them look at one tower. I know how that tower feels, I have three aunts.' },
    { id: 'r_line', g: 'see', n: 'The unfinished line', at: [3435, 12, 420, 130], to: [3434.6, 9.9, 420.6, 1.57, -.12],
      call: 'One day my metro will cross the river. At the moment the line stops in the middle of the air. Nobody else can get up there, only you. Tell me how it looks.' },
    { id: 'r_suryagaon', g: 'see', n: 'Suryagaon', at: [100, 2, 4300, 200], to: [16.9, -1.8, 4265.6, 1.18, .02],
      call: 'In Suryagaon they paint their houses again before every festival, and there is always a festival. The walls are getting thicker.' },
    { id: 'r_khetri', g: 'see', n: 'Khetri Wells', at: [-6500, 4, 700, 200], to: [-6591.9, -.26, 608.1, .79, .02],
      call: 'Khetri Wells has four wells. The first is for water, and the other three are for talking next to.' },
    { id: 'r_banjar', g: 'see', n: 'Banjar', at: [-3500, 45, -4400, 200], to: [-3455, 39.48, -4477.9, -.52, .02],
      call: 'Banjar is so far out that the news arrives by goat. On the other hand, it arrives with milk.' },
    { id: 'r_dhara', g: 'see', n: 'Dhara', at: [3600, 60, -4850, 200], to: [3646.6, 48.05, -4676.1, -2.88, .02],
      call: 'From Dhara you can see rain coming a whole day before it arrives. Then they all put their chairs outside and wait for it.' },

    { id: 'r_summit', g: 'wild', n: 'The highest hill', at: [808, 630, -6836, 50], to: [808, 630.3, -6836, 1.5, -.14],
      call: 'It is called a hill because nobody wanted to carry a bigger word up there. Six hundred and thirty metres, and the wind has it all to itself.' },
    { id: 'r_plain', g: 'wild', n: 'The Red Plains', at: [-4700, 6, -2900, 400], to: [-4700, 2.45, -2900, 1.02, -.08],
      call: 'They are called the Red Plains, and they are golden. Whoever gave them the name came at sunset. There is so much room out there that nobody minds.' },
    { id: 'r_dawn', g: 'wild', n: 'Sunrise on the river', when: 'dawn', at: [0, 2, -640, 160], to: [0, .16, -660, .87, -.06],
      call: 'In the morning the sun comes up over the river, and for one minute everybody on the steps stops talking. In this city! For a whole minute!' },
    { id: 'r_noon', g: 'wild', n: 'Noon at the mirrors', when: 'noon', at: [4905, 20, -1392, 450], to: [4793.8, 4.37, -1284, 2.34, .4],
      call: 'At noon all the mirrors find the sun at once, and the top of the tower turns white. Bring a hat. Bring a hat for the hat.' },
    { id: 'r_night', g: 'wild', n: 'Lamp Bazaar after dark', when: 'night', at: [-1544, 6, 725, 190], to: [-1619.2, .16, 606.9, 3.03, .04],
      call: 'At night you can see Lamp Bazaar from my cab, from four stations away. It looks as if somebody has spilled a jar of stars.' },
    { id: 'r_low', g: 'wild', n: 'Low over the river', when: 'low', of: 3, to: [1336, 22.44, -650, 0, -.2],
      call: 'The kingfisher goes up and down the river like a small blue train, very low, with no stops. You are the only one in this city who could keep up with it.' },
    { id: 'r_drop', g: 'wild', n: 'From the towers to the street', when: 'drop', of: 60, to: [694, 110.5, 609, -2.29, -.3],
      call: 'A feather needs a quarter of an hour from the top of the Sun Disc down to the street. Everybody else takes the lift. You are the only one who could race the feather.' },
    { id: 'r_town', g: 'wild', n: 'Every part of town', when: 'town', of: 8,
      call: 'There are eight parts of town, and I can tell them apart by the smell at the station. Close your eyes, I will drive slowly.' },

    { id: 'r_photo', g: 'all', n: 'A picture for the cab', when: 'photo', of: 1,
      call: 'I drive past the best views in the city, and I am not allowed to look. If somebody took a picture, I could hang it up in my cab.' },
    { id: 'r_find', g: 'all', n: 'A roof lamp', when: 'find', of: 1,
      call: 'The wind has blown out the little brass lamps high up on the roofs. Nobody else can get up there to light them again. You can.' },
    { id: 'r_find10', g: 'all', n: 'Ten roof lamps', when: 'find', of: 10,
      call: 'Every lamp that burns again, I can see from my train. Ten of them would make a very good constellation. I would call it the Teapot.' },
    { id: 'r_horn', g: 'all', n: 'A loud hello', when: 'horn', near: 'tuk',
      call: 'In Ravipura the horn does not mean "careful". It means "hello", "I am here", "nice shirt" and "is that your goat?"' },
    { id: 'r_suit', g: 'all', n: 'Something else to wear', when: 'suit',
      call: 'Dadi says that you should wear the other one today. She does not say why. She never says why.' },
    { id: 'r_map', g: 'all', n: 'From here to there in a blink', when: 'map',
      call: 'You were at the river, and now you are here, and you did not even take my train. I am a little hurt.' },
    { id: 'r_cross', g: 'all', n: 'Where the plain ends', when: 'cross',
      call: 'If you go on past the last village, the plain turns into mountains, or into jungle, or into the sea. It depends on whom you ask, and on the direction.' },
  ],
};

// ---- What each hero can do, in the words of the friend who has watched them do it
const HERO = {
  halyard: ['Dot', [
    { id: 'halyard_swing', n: 'Line after line', when: 'swing', of: 8,
      call: 'Eight lines one after the other, and never a foot on the ground. Nobody else can do that. The pigeons stop talking when you do.' },
    { id: 'halyard_perfect', n: 'The perfect moment to let go', when: 'perfect', of: 3,
      call: 'At the end of every swing there is one moment when you weigh nothing at all. You will know it when you meet it.' },
    { id: 'halyard_launch', n: 'Off a ledge', when: 'launch',
      call: 'Other people get to a ledge and stop, and that is right. For you, and only for you, it is the place where the next jump begins.' },
    { id: 'halyard_wall', n: 'Straight up a wall', when: 'wall', of: 20,
      call: 'Window cleaners take the lift, like everybody else. You are the only one who goes up there without one. The people inside drop their pencils.' },
    { id: 'halyard_sail', n: 'Under the sail', when: 'sail', of: 12,
      call: 'That sail holds you and nobody else. I have checked every seam of it for years, and I still hold my breath until you are down.' },
    { id: 'halyard_fall', n: 'The long dive', when: 'fall', of: 52,
      call: 'The street comes up very fast from there. Nobody else in the world could do that and land on their feet. You never look worried. I do the worrying for both of us.' },
    { id: 'halyard_trick', n: 'Three turns in one jump', when: 'trick', of: 3,
      call: 'That was a somersault, high up in the air. Nobody else could do even one of those. Could you do three?' },
  ]],
  isobar: ['Auntie Bo', [
    { id: 'isobar_fly', n: 'Off the ground', when: 'fly', of: 15,
      call: 'The first time you flew over my boat, the napkins went to Saltwind. Go on. I have put stones on them.' },
    { id: 'isobar_full', n: 'Full power', when: 'speed', of: 85,
      call: 'At full power you go past before I hear you. I look up, and there is only a gull who feels insulted.' },
    { id: 'isobar_arc', n: 'Lightning from both arms', when: 'arc',
      call: 'Lightning is supposed to come out of clouds. I told my cousin that yours comes out of the sleeves. He does not believe me.' },
    { id: 'isobar_tow', n: 'A car on the line', when: 'lift', of: 3,
      call: 'My nephew parks like a crab. If you were to lift his car a little and put it down straight, I would not have seen anything.' },
    { id: 'isobar_burst', n: 'A push of air', when: 'burst',
      call: 'You sneeze, and a whole street loses its hats. Do it again, I was looking at the soup.' },
    { id: 'isobar_shell', n: 'Inside the shell', when: 'shell', of: 3,
      call: 'When you make that shell of air around you, even the rain goes round the outside. I need one for the kitchen.' },
    { id: 'isobar_flares', n: 'A handful of flares', when: 'flares',
      call: 'Your flares go up like New Year. The children on the ferry always clap, so somebody should give them a reason.' },
  ]],
  curfew: ['Pip', [
    { id: 'curfew_coat', n: 'A long way on the coat', when: 'coat', of: 12,
      call: 'Every other coat in this city\'s just a coat. It keeps you warm, and that\'s it. Yours is the only one that flies. I\'ve asked at the tailor\'s.' },
    { id: 'curfew_swoop', n: 'Down, and up again', when: 'swoop', of: 20,
      call: 'You go down like a brick, and then you go up again. Bricks can\'t do that. Nobody can do that, only you.' },
    { id: 'curfew_line', n: 'On to the next ledge', when: 'ledge',
      call: 'There\'s ledges up there that nobody else can get to, only you. The masons left a sandwich on one, a hundred years ago. You could check.' },
    { id: 'curfew_still', n: 'As still as a gargoyle', when: 'still', of: 6,
      call: 'I walked past nine gargoyles this morning, and one of them was you. Nobody else could keep that still, right up there. I can\'t even do it in bed.' },
    { id: 'curfew_bell', n: 'The hush bell', when: 'bell',
      call: 'That little bell of yours doesn\'t make a noise, it makes a quiet. I\'d like one for the dogs in Fellbeck.' },
    { id: 'curfew_smoke', n: 'Gone in smoke', when: 'smoke',
      call: 'There\'s you, and then there\'s smoke, and then there\'s no you. And I\'m the one who has to sweep up.' },
  ]],
  orrery: ['Emil', [
    { id: 'orrery_fly', n: 'On the disc of stars', when: 'fly', of: 15,
      call: 'You stand on nothing, madam, and it shines. I have looked for the category. The closest one is "elevators".' },
    { id: 'orrery_step', n: 'Two steps through space', when: 'step', of: 2,
      call: 'You were on that roof, madam, and then on the other one, and in between you were nowhere at all. What is it like there?' },
    { id: 'orrery_rings', n: 'Inside the rings', when: 'shell', of: 3,
      call: 'When your three rings turn quickly, madam, they make one note. The church has asked me whether they may tune the organ to it.' },
    { id: 'orrery_stars', n: 'A handful of starlight', when: 'stars',
      call: 'Shooting stars usually go downwards, madam. With you they go wherever you look. Is it still allowed to wish for something?' },
    { id: 'orrery_well', n: 'A well of gravity', when: 'well',
      call: 'Yesterday the leaves in the station yard went round in a circle, madam, and then they went up. Was that weather, or was that you?' },
    { id: 'orrery_hour', n: 'The slow hour', when: 'hour',
      call: 'My clock lost nine seconds this morning, madam, and nobody but you was in a hurry. I have entered it as "leaves on the line".' },
  ]],
  noontide: ['Meher', [
    { id: 'noontide_fly', n: 'Off the ground', when: 'fly', of: 15,
      call: 'My brother flies now. He still does not take his shoes off at the door, but he flies.' },
    { id: 'noontide_boom', n: 'Faster than the bang', when: 'speed', of: 114,
      call: 'There is a bang over the city, and all the windows say "Ishaan". Just once, tell me before you do it. I was pouring tea.' },
    { id: 'noontide_lift', n: 'A car on one hand', when: 'lift', of: 3,
      call: 'When we were small, you could not open the pickle jar. Now you carry cars about on one hand. The jar is still closed.' },
    { id: 'noontide_throw', n: 'And now a long throw', when: 'throw',
      call: 'You always threw like a windmill. Now it is a windmill with a car in it, and nobody else has one of those. Out over the water, please, where nobody is.' },
    { id: 'noontide_spear', n: 'A spear of light', when: 'spear',
      call: 'You pull a piece out of the noon and throw it. The weather office has asked me whether there is a number they can call.' },
    { id: 'noontide_clap', n: 'A clap of thunder', when: 'burst',
      call: 'You clapped at my school play like that, too, and you did not even have the light yet. Nobody heard the ending.' },
    { id: 'noontide_sun', n: 'Full of sun', when: 'sun',
      call: 'You have to eat, says Dadi. You say that you only have to stand in the sun for a while. She does not count that as lunch.' },
  ]],
};

// what the city's own file adds: places, hidden spots and things to do. (What a telescope points at is no place to stand on, so that one has `from`)
const extra = land => {
  const E = EXTRA[land] ?? {}, at = o => o.at.length > 3 ? o.at : [...o.at, o.r ?? 12], to = o => o.k === 'look' ? o.from : o.to;
  const of = (l, k, g, f) => (l ?? []).map(o => ({ id: k + o.id, g, n: o.n, call: o.call, at: at(o), to: to(o), ...f?.(o) }));
  return [
    ...of(E.PLACES, 'p_', 'see'),
    ...of(E.DOINGS, 'd_', 'do', () => ({ when: 'done' })),
    ...of(E.SECRETS, 's_', 'find', o => ({ hide: o.hint, say: o.say }))];
};
const lists = {};
// everything there is for this hero in this city, in the order of the page
export const milesOf = (land = 'meridian', hero = 'halyard') => lists[land + hero] ??= (() => {
  const [who, l] = HERO[hero] ?? ['', []], all = [...CITY[land] ?? [], ...l.map(m => ({ g: 'power', who, ...m })), ...extra(land)];
  return Object.keys(GROUPS).flatMap(g => all.filter(m => m.g === g));
})();
