// Anglers on the decks that ../../stream has set at the water: the chair, the parasol and the rods are there when somebody fishes, so somebody sits there. Those
// who stay for the night sit there in the dark as well, by the light of their lantern.
import * as stream from '../../stream/index.js';
import { createHand } from '../../stream/hand.js';
import { person } from '../tasks.js';

const DECK = -.9; // v of the middle of the deck, and the chair behind it, see ../../stream/angling.js
const CHAIR = -.2;

/** Height of the deck of an angler as angling.js sets it, or null where it has found no room */
export function deckOf(env, bank) {
  const hand = createHand(env, {}, bank);
  const { high } = hand.range(0, DECK, .95, .75);
  const top = Math.max(high + .08, bank.level + .3);
  if (!hand.clear(0, 0, 3) || !hand.free(0, bank.crest, 1) || top - bank.level > 1.6) return null;
  return top;
}

const angler = site => ({
  key: 'angler:' + site.key, x: site.x, z: site.z, r: 3,
  state: clock => !clock.wet && !clock.festival,
  * place(put, env) {
    const y = deckOf(env, site.bank);
    if (y === null) return;
    const [x, z] = site.bank.at(0, DECK + CHAIR);
    put(person('angler', { x, y, z }, site.bank.yaw, site.seed));
  },
});

export function atBanks(env) {
  return (x, z, r) => stream.sites(null, x, z, r, env).filter(s => s.kind === 'angling' && s.state).map(angler);
}
