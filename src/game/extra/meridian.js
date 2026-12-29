// Places, hidden spots and things to do in New Meridian and in the sea around it, as plain data: the map, Explore and the world all read it. See extra/index.js for what each entry means.
import { on, cork } from '../../world/more/spots.js';
const at = (...p) => on(...p).slice(0, 3), down = Array.from({ length: 73 }, (_, i) => at('cork', ...cork(i / 72, 0, .02)));

export const PLACES = [
  { id: 'sunday', n: 'Sunday Island', at: at('band'), r: 170, to: on('pier', 0, 0, 5, Math.PI), call: 'South of the point there is an island where it is always Sunday. I have checked on a Tuesday. The wheel turns, the snails race, and nobody has ever asked for a ticket.' },
];

export const SECRETS = [
  { id: 'lostprop', n: 'The lost property office', at: at('pier', -.9, -2.35, 95.2), r: 3.4, hint: 'Everything ever dropped off the pier has to be somewhere. Think lower.', call: 'Everything that was ever dropped off the pier on Sunday Island has to be somewhere. It is not far. Think lower.', say: 'Nineteen umbrellas, eleven left gloves and one set of teeth. Nobody has ever come back for the teeth.' },
  { id: 'axle', n: 'The still point', at: at('wheel', 1, 29.52, 3.4), r: 3, hint: 'Everything on the Slow Giant goes round. One place does not.', call: 'Everything on the big wheel goes round. One place does not. Nobody but you could have breakfast there.', say: 'A table for one and a pot of tea, still warm. The whole island turns around this cup.' },
  { id: 'fleas', n: 'The smallest circus on earth', at: at('tent', 0, .03, 1.4), r: 2.6, hint: 'A tent for five hundred, and the artist fits on a match.', call: 'There is a big tent on Sunday Island with a very small star. Bring good eyes. Do not sneeze.', say: 'There. On the thread. That is Madame Petite, the strongest flea in the world. Clap with one finger.' },
];

export const DOINGS = [
  { id: 'wheel', k: 'ride', n: 'The Slow Giant', at: at('wheel', 0, 1.25, -3.6), r: 3.6, ask: 'Take a cabin', path: 'wheel', pose: 'sit', far: 7, to: on('wheel', 0, 1.25, -4.4), call: 'The Slow Giant takes a hundred seconds to go round once. You will want to do nothing for a hundred seconds. That is the ride.' },
  { id: 'snails', k: 'ride', n: 'The snail derby', at: at('derby', 0, .17, -8.7), r: 3.4, ask: 'Ride a snail', path: 'snail', pose: 'sit', far: 6, to: on('derby', 0, 0, -11.6), call: 'They are racing snails on Sunday Island. Everybody finishes at the same time. The prize is one lettuce, and they share it.' },
  { id: 'corkscrew', k: 'slide', n: 'The Corkscrew', at: at('cork', -.75, 15.73, -2.05), r: 2.2, ask: 'Slide down', line: down, v: 8.5, to: on('cork', -.9, 15.73, -1.95, Math.PI), call: 'There is a tower on Sunday Island with a slide wrapped round it three times. Your stomach takes the outside lane.' },
  { id: 'pillow', k: 'spring', n: "The giant's pillow", at: at('pillow', 0, 1.05, 0), r: 5.4, up: 19, to: on('pillow', -8.6, 0, -6.6, .8), call: 'Somebody left a giant pillow on the south lawn of Sunday Island. Jump on it. Then jump higher. The giant has not complained.' },
  { id: 'striker', k: 'bell', n: 'The hammer and the bell', at: at('striker', .5, .14, 1.2), r: 2.4, ask: 'Swing the hammer', snd: { k: 'drum', f: 70, len: .6 }, to: on('striker', .4, 0, 3.2, Math.PI), call: 'On Sunday Island there is a hammer, and a bell a long way up. Nobody rings it the first time. Everybody rings it.' },
  { id: 'balloons', k: 'free', n: 'The balloon cart', at: at('balloons', 0, 0, 1.3), r: 2.6, what: 'balloon', many: 1, to: on('balloons', .4, 0, 2.4, Math.PI), call: 'The balloon seller on Sunday Island does not want money. You have to let it go, that is the price. See how far you can follow it.' },
];
