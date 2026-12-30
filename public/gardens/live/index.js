// What can be used at a garden or zoo: the board at the entrance, the sign of a bed and the board of an enclosure can be read, which tells in the player's language
// what they say in Korean. And the glass of the houses, panes.js. Made by ../theme.js at the first garden, emptied when none is near.
import { makeKit } from '../../visit/kit.js';
import { visitor } from '../../lib/visitor.js';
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

// The interaction registry is append-only; its provider must not retain a departed scene.
const providers = new WeakMap();
function providerFor(interact) {
  let provider = providers.get(interact);
  if (!provider) {
    provider = { active: null, near(x, z, out) { provider.active?.(x, z, out); } };
    interact.register(provider);
    providers.set(interact, provider);
  }
  return provider;
}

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
  let action = null;
  const glass = createPanes(env.THREE, scene);

  function read(piece) {
    const t = momentOf(env.dayMs, { hour: env.hour });
    K?.say(...told(piece, t, celsiusNow(globalThis.__game, t.month), K.L));
  }
  function near(x, z, out) {
    if (!K?.onFoot() || K.G().scene !== scene) return;
    let best = null;
    for (const p of pieces) {
      if (!(p.role in FRONT)) continue;
      const dx = p.x - x, dz = p.z - z, reach = p.r + REACH;
      if (dx * dx + dz * dz > reach * reach) continue;
      const [px, pz] = pointOf(p)(0, FRONT[p.role]);
      const d = hypot(px - x, pz - z);
      if (d < REACH && (!best || d < best.d)) best = { p, d, x: px, z: pz };
    }
    if (!best) return;
    // The same sign may be queried every frame. Reuse the guard only while
    // both the sign and the visitor still match the captured action.
    if (action?.piece !== best.p || !action.current()) {
      const kit = K, current = visitor(kit), { p: piece, x: px, z: pz } = best;
      action = {
        piece, current,
        run() {
          if (!current() || K !== kit || K.G().scene !== scene || !K.onFoot() || !pieces.includes(piece)) return;
          const { pos } = K.G().st;
          if (hypot(px - pos.x, pz - pos.z) < REACH) read(piece);
        },
      };
    }
    out.push({ kind: 'visit', x: best.x, z: best.z, d: best.d, r: REACH, low: -1, icon: '📋', label: K.L('안내판 읽기'), run: action.run });
  }

  function close() {
    if (!K) return;
    if (joined?.active === near) joined.active = null;
    joined = action = null;
    glass.show([]);
    K.clear();
    K = null;
    pieces = [];
  }

  return {
    close,
    get pieces() { return pieces; },
    /** places: those near the player, from ../places.js */
    tick(places) {
      if (!places.length) { close(); return; }
      const next = places.flatMap(p => p.pieces);
      glass.show(next.filter(p => p.role === 'glass' && p.spot));
      if (!K) {
        K = makeKit({ THREE: env.THREE, scene, place: { id: 'gardens' } });
        const { interact } = K.G();
        if (interact?.register) { joined = providerFor(interact); joined.active = near; }
      }
      pieces = next;
    },
  };
}
