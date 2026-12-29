// The stories told outside New Meridian: one list of missions per hero, told in that hero's home city.
import * as isobar from './tales/isobar.js'; import * as curfew from './tales/curfew.js'; import * as orrery from './tales/orrery.js'; import * as noontide from './tales/noontide.js';
const ALL = { isobar, curfew, orrery, noontide };
export const TALES = { isobar: isobar.jobs, curfew: curfew.jobs, orrery: orrery.jobs, noontide: noontide.jobs };
export const TIPS = Object.assign({}, ...Object.values(ALL).map(t => t.hints)), MOVES = Object.fromEntries(Object.entries(ALL).map(([k, t]) => [k, t.moves])), PLOT = Object.fromEntries(Object.entries(ALL).map(([k, t]) => [k, [...new Set(t.jobs.flatMap(J => J.tips))].filter(h => t.hints[h] && !t.moves.includes(h))])); // in the order of the story
// what has changed in a city since its story was told, whoever walks through it
export const WORLD = { carillon: curfew.world, valdorne: orrery.world, ravipura: noontide.world };
// Who is on the radio in each place, what the local gang is called, and how trouble is announced ('%' is the street).
export const VOICE = {
  meridian: { radio: 'Dot', gang: 'Magpies', loot: ['cell', 'cells'] },
  hanlu: { radio: 'Auntie Bo', gang: 'Skein', loot: ['powerpack', 'packs'], call: {
    ledge: ['A painter\'s cradle has slipped off a roof at %. One rope left. Please do not admire the view.', 'Somebody at % is hanging from a cradle by half a knot. Who ties a knot like that?'],
    blaze: ['Fire on a roof at %. A stove and a washing line, if I know roofs. There are people up there.', 'Smoke over %. Two people on the roof, and the stairs are burning.'],
    roof: ['Skein is cutting a relay off a roof at %. Three villages hang on that relay.', 'There are crews on a roof near %. Nobody up there has a permit, I asked.'],
    street: ['Skein crews are leaning on the night stalls at %. They call it a coverage fee.', 'Somebody is getting shoved around at %. Grey jackets. You know whose.'],
    car: ['A Skein van just took a shop\'s radio mast, with the radio still talking. Near %.', 'Grey van leaving % in a hurry. I hear our own beacon in the back of it.'] } },
  carillon: { radio: 'Pip', gang: 'The Vestry', loot: ['ledger', 'ledgers'], call: {
    ledge: ['Steeplejack\'s in trouble by %. His rope\'s going, one strand at a time.', 'Someone\'s dangling off the gutters near %. I said that rope was rotten. Nobody asks a sweep.'],
    blaze: ['Chimney fire by %, and it\'s got into the roof. There\'s folk up there.', 'Roof\'s alight near %. The engine\'s stuck behind the coal carts.'],
    roof: ['There\'s Lanterns on the slates by %. They\'re not up there for the view.', 'Hooks and lamps on a roof near %. I\'d go round. You won\'t.'],
    street: ['The Vestry\'s got somebody cornered by %. Out after hours, they say. It\'s not even late.', 'Lanterns at %, asking for papers. Nobody here has papers.'],
    car: ['Black van away from %, no lamps lit. Somebody was knocking from the inside.', 'The Vestry\'s taken a van from the coal yard near %. It isn\'t coal they\'re carrying.'] } },
  valdorne: { radio: 'Emil', gang: 'The Grey Guard', loot: ['starlens', 'lenses'], call: {
    ledge: ['The roofers at % have lost a rope. One of them is still on the cradle.', 'There is somebody outside a window at %, and no floor under them.'],
    blaze: ['Fire on the roofs by %. Two people waved at my train. They were not greeting me.', 'A stove has set a roof alight near %. The ladders here are all for apple trees.'],
    roof: ['Grey coats on a roof by %. They are setting up a rifle, and there is a market below.', 'The Guard is up on the tiles near %. They have a list with them.'],
    street: ['The Guard has closed the street at %. There are people still inside it.', 'Grey coats by %, breaking a clock out of a shop. An old one.'],
    car: ['A Guard car is leaving % with somebody\'s whole cellar in it. Bottles, lenses, the cat.', 'Grey car, no plates, away from %. The baker is chasing it with a tray.'] } },
  ravipura: { radio: 'Meher', gang: 'The Ashmen', loot: ['suncell', 'sun cells'], call: {
    ledge: ['A whitewasher\'s cradle broke at %. They are holding the rope and singing. Badly. Hurry.', 'Somebody is hanging off a wall at %. The whole street is holding up a bedsheet. It is a small bedsheet.'],
    blaze: ['A transformer burst on a roof at %. Two people are cut off up there.', 'Fire on a roof by %. The kites went first. Now it wants the people.'],
    roof: ['Ashmen on a roof near %. They are stealing the panels off a school.', 'I can see smoke on a roof by %. That is no cooking fire.'],
    street: ['Ashmen at %. They want the bazaar to pay for its own shade.', 'Trouble by %. Masks and soot. The tea man is throwing cups at them.'],
    car: ['The Ashmen took a battery van from %. Half a street just went dark.', 'A van with no windows is running from %. It is dripping acid on my crossing.'] } } };
