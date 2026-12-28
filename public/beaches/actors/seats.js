// Who is where on the sand and in the water near the player: places that stay the same as long as the crowd does. Pure: the ground is asked for by the caller.
// ESTIMATED: how many of the real crowd are drawn (one in some hundreds on the fullest day), how they sit and stand.
import { hash } from '../../nature/kit.js';
import { middleOf, rolesOf, shadesOf, stretches, surfed } from '../plan.js';
import { DECK } from '../shapes/guard.js';

export const REACH = 110; // metres along the shore on both sides of the player
const { abs, floor, PI } = Math;
// numbers of the people of a stretch: 0 the lifeguard, then those under the parasols, the strollers, those who come for a sunrise
const STROLL = 100;
const EVENT = 150;

const inReach = (b, s) => Array.from({ length: stretches(b) }, (_, i) => i).filter(i => abs(middleOf(b, i) - s) < REACH);

/**
 * People on the sand round s: [{ id, i (stretch), a, d (as in plan.js), turn, sit, up, does, on }]. up: metres over the ground, on:
 * [kind, number] of the piece that has to stand there (stands.js). deepOf(i): metres of sand at a
 * stretch, 0 where there is none
 */
export function onSand(b, s, now, deepOf) {
  const out = [];
  const { state, people } = now;
  const middle = floor(stretches(b) / 2);
  for (const i of inReach(b, s)) {
    const deep = deepOf(i);
    if (deep < 12) continue;
    const { seed, tower } = rolesOf(b, i);
    const draw = (k, q) => hash(seed * 31 + k, q, 53);
    const add = (k, o) => out.push({ id: `${b.id}-${i}-${k}`, i, k: seed * 256 + k, turn: 0, sit: false, up: 0, does: '', ...o });
    if (tower && state.swim) add(0, { a: -.3, d: 13, up: DECK + .09, does: 'look', guard: true, on: ['tower', 0] });
    if (state.swim) {
      shadesOf(b, i, deep, people.sand, true).filter(p => p.taken).forEach((p, k) => {
        const q = draw(k + 1, 1);
        if (q < .62) add(k + 1, { a: p.a + .45, d: p.d - .1, sit: true, turn: (q - .3) * .7, on: ['shade', p.seed] });
      });
    }
    // strollers who have stopped, couples on the sand; off the season only these
    const n = Math.round(people.sand * 6 + draw(50, 2) * .9 * (people.sand > 0 ? 1 : 0));
    for (let k = 0; k < n; k++) {
      const a = (draw(k + 20, 3) - .5) * 34;
      const d = 5 + draw(k + 20, 4) * Math.min(16, deep - 10);
      const sit = draw(k + 20, 5) < (state.phase === 'summer' ? .5 : .35);
      add(STROLL + k, { a, d, sit, turn: (draw(k + 20, 6) - .5) * 1.2, does: draw(k + 20, 7) < .3 ? 'photo' : '' });
      if (draw(k + 20, 8) < .5) add(STROLL + 20 + k, { a: a + .75, d: d + .1, sit, turn: (draw(k + 20, 9) - .5) * .6 });
    }
    if (now.dawn) {
      const close = Math.max(0, 1 - abs(i - middle) / 5);
      for (let k = 0; k < Math.round(now.dawn * 9 * close); k++) add(EVENT + k, { a: (draw(k, 11) - .5) * 30, d: 6 + draw(k, 12) * 7, turn: (draw(k, 13) - .5) * .5, does: draw(k, 14) < .4 ? 'photo' : '' });
    }
  }
  return out;
}

/** People in the water round s: [{ s, d (metres out), k }]. most: bones there are */
export function inWater(b, s, now, most) {
  const n = Math.round(most * now.people.water);
  const out = [];
  for (let k = 0; k < n; k++) {
    const draw = q => hash(b.index * 97 + k, q, 29);
    const at = s + (draw(1) - .5) * 150;
    if (at < 4 || at > b.long - 4 || surfed(b, at)) continue;
    out.push({ s: at, d: 8 + 26 * draw(2) ** 1.4, k, yaw: draw(3) * 2 * PI });
  }
  return out;
}
