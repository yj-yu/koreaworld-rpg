// What can be used at a garden or zoo: the board at the entrance, the sign of a bed and the board of an enclosure can be read, which tells in the player's language
// what they say in Korean. And the glass of the houses, panes.js. Made by ../theme.js at the first garden, emptied when none is near.
import { makeKit } from '../../visit/kit.js';
import { createPanes } from './panes.js';
import { hoursLine } from '../calendar.js';
import { BED, PEN } from '../places.js';
import { PLANTS } from '../plants/species.js';
import { flowering, seoulDay } from '../plants/bloom.js';
import { THEMES } from '../plants/themes.js';
import { boardNote, resting } from '../zoo/behaviour.js';
import { pointOf } from '../zoo/plan.js';
import { ANIMALS } from '../zoo/species.js';
import { celsiusNow } from '../weather.js';
import { momentOf } from '../../retreats/calendar.js';

const { hypot } = Math;
const REACH = 2.8;
/** Where one stands to read a piece, in its own frame */
const FRONT = { board: 1.2, bed: BED[1] + 1.8, pen: PEN[1] + 2.2 };

/** [text, slots] for a piece. L: translates a word */
export function told({ role, place, n }, t, celsius, L) {
  if (role === 'board') {
    const hours = hoursLine(place, t);
    return hours ? ['{name}. {hours}', { name: L(place.name), hours: L(hours) }] : ['{name}', { name: L(place.name) }];
  }
  if (role === 'bed') {
    const { plants } = THEMES[place.themes[n]];
    const day = seoulDay(t.day, place.shift);
    const open = plants.filter(id => flowering(PLANTS[id], day) > 0);
    const names = list => list.map(id => L(PLANTS[id].ko)).join(', ');
    return open.length ? ['{name}. 지금 {plants} 꽃이 피었어요.', { name: L(place.themes[n]), plants: names(open) }] : ['{name}. 심은 식물: {plants}', { name: L(place.themes[n]), plants: names(plants) }];
  }
  const animal = ANIMALS[place.animals[n]];
  const note = boardNote(place, t, animal, celsius);
  if (note) return ['{name}. {note}', { name: L(animal.ko), note: L(note) }];
  return [resting(animal.herd[0][0], t.hour, { celsius }) > .55 ? '{name}. 이 시간에는 주로 누워서 쉬어요.' : '{name}. 이 시간에는 움직이는 모습을 볼 수 있어요.', { name: L(animal.ko) }];
}

export function createLive(env, scene) {
  let K = null;
  let pieces = [];
  let joined = null;
  const glass = createPanes(env.THREE, scene);

  function read(piece) {
    const t = momentOf(env.dayMs, { hour: env.hour });
    K?.say(...told(piece, t, celsiusNow(globalThis.__game, t.month), K.L));
  }
  function near(x, z, out) {
    if (!K?.onFoot()) return;
    let best = null;
    for (const p of pieces) {
      if (!(p.role in FRONT) || hypot(p.x - x, p.z - z) > p.r + REACH) continue;
      const [px, pz] = pointOf(p)(0, FRONT[p.role]);
      const d = hypot(px - x, pz - z);
      if (d < REACH && (!best || d < best.d)) best = { p, d, x: px, z: pz };
    }
    if (best) out.push({ kind: 'visit', x: best.x, z: best.z, d: best.d, r: REACH, low: -1, icon: '📋', label: K.L('안내판 읽기'), run: () => read(best.p) });
  }

  return {
    get pieces() { return pieces; },
    /** places: those near the player, from ../places.js */
    tick(places) {
      glass.show(places.flatMap(p => p.pieces).filter(p => p.role === 'glass' && p.spot));
      if (!places.length) { K?.clear(); K = null; pieces = []; return; }
      if (!K) {
        K = makeKit({ THREE: env.THREE, scene, place: { id: 'gardens' } });
        const { interact } = K.G();
        if (interact?.register && joined !== interact) { joined = interact; interact.register({ near }); }
      }
      pieces = places.flatMap(p => p.pieces);
    },
  };
}
