// Forms that the registered heritage of the game has already (public/heritage-kr): the red shrine of honour, steles, dolmens, beacons. They read their form from
// an official name; here a plain word and a seed ask for the form the plan wants, so nothing is modelled twice.
import * as beacons from '../../heritage-kr/kinds/beacon.js';
import * as dolmens from '../../heritage-kr/kinds/dolmen.js';
import * as gates from '../../heritage-kr/kinds/gate.js';
import * as stones from '../../heritage-kr/kinds/stele.js';

const TRIES = 200;
/** The first seed from this one on for which a form is chosen */
function seedFor(seed, wanted) {
  for (let i = 0; i < TRIES; i++) if (wanted(seed + i)) return seed + i;
  return seed;
}

/** Red shrine of one bay with upright bars and a tiled wall: with a stone inside for a 비, a board for a 각 and a gate for a 문 */
export const honour = (h, { sign }) => gates.make({ ...h, name: sign });

/** n stones in a row on plain bases */
export const steles = (h, { n }) => stones.make({ ...h, name: '비석거리', n });

/** One stone on a turtle. The word only asks for this form; it cuts no letters */
export const turtleStele = h => stones.make({ ...h, name: '중수비' });

/** form: 'table' (a wide capstone on upright slabs), 'board' (a thick one on low stones) */
export function dolmen(h, { form }) {
  const name = '고인돌';
  return dolmens.make({ ...h, name, seed: seedFor(h.seed, s => dolmens.plan(name, s).form === form) });
}

/** Terrace with five chimneys in a row */
export function beacon(h) {
  const name = '봉수대';
  return beacons.make({ ...h, name, seed: seedFor(h.seed, s => beacons.formOf(name, s) === 'five') });
}
