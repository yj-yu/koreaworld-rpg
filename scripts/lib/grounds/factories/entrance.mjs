// The way into a site: the place on its outline where a road comes nearest, hut, barrier and height frame, what stands beside them, and a wall or fence round the rest.
// ESTIMATED: all of it but the road. A barrier or height frame is only put across a drive that the map does not know: on its roads the traffic of the game runs.
import { hash } from '../../../../public/nature/kit.js';
import { FORMS } from '../../../../public/grounds/factories/format.js';
import { alongRing } from '../pits/plot.mjs';
import { placer } from '../shapes.mjs';
import { before, sidesOf } from './halls.mjs';
import { sized } from './things.mjs';
import { BUILT, FREE, ROAD } from './yard.mjs';

const DRIVE = 8;    // metres of a drive
const OUT = 9;      // metres from the outline to the road at most
const DEEP = 16;    // metres of the drive that stay open
const PIECE = [38, 38, 24, 19]; // metres of one piece at most, by its form: walls and sheets take more triangles
const LEAST = 3.5;  // and at least
const INSET = .5;   // metres from the outline to the fence
const MAPPED = 3;   // metres round a wall or fence of the map within which none is added

/** The drive at a place of the outline: { box, own } or null. own: the map has no road there */
function driveAt(yard, p, crossing) {
  const out = Math.atan2(-p.nx, -p.nz);
  const box = { x: p.x + p.nx * (DEEP / 2 - 1), z: p.z + p.nz * (DEEP / 2 - 1), yaw: out, w: DRIVE, d: DEEP + 2 };
  if (!yard.open(box)) return null;
  for (let k = 0; k <= OUT; k++) {
    const code = yard.codeAt(p.x - p.nx * k, p.z - p.nz * k);
    if (code >= BUILT) return null;
    if (code !== ROAD) continue;
    const inner = [3, 6, 9].filter(d => yard.codeAt(p.x + p.nx * d, p.z + p.nz * d) === ROAD).length;
    return !crossing === !inner ? { ...p, box, out, own: !inner, road: k } : null;
  }
  return null;
}

/** The gate of a site: where a road of the map leads in, else the drive with the shortest way to the road */
export function gateOf(yard, ring, others) {
  const places = alongRing(ring, 4);
  for (const crossing of [true, false]) {
    let best = null;
    for (const p of places) {
      const gate = driveAt(yard, p, crossing);
      if (gate && gate.road < (best?.road ?? Infinity) && !others.taken(p.x, p.z)) best = gate;
    }
    if (best) return best;
  }
  return null;
}

/** What stands at the gate. put(thing, options): keeps it if there is room, and answers whether it did */
export function atGate(yard, gate, { seed, shift, size, put }) {
  const place = placer({ x: gate.x, z: gate.z, yaw: gate.out }); // +v to the road
  const at = (u, v, turn, thing) => {
    const [x, z] = place(u, v);
    return { ...sized(thing), x, z, yaw: gate.out + turn };
  };
  yard.take({ ...gate.box, x: place(0, -DEEP / 2)[0], z: place(0, -DEEP / 2)[1], d: DEEP }, { ahead: 0, lane: true });
  const look = Math.floor(hash(seed, 3, 124) * 16);
  const hand = hash(seed, 4, 124) < .5 ? 1 : -1;
  const some = (n, share) => hash(seed, n, 125) < share;
  let hut = false;
  for (const v of [-4, -6, -9]) for (const s of [hand, -hand]) hut ||= size > 1500 && put(at(s * (DRIVE / 2 + 2.1), v, -s * Math.PI / 2, { kind: 'hut', look, shift }), { ahead: 0 });
  if (gate.own) {
    if (hut) put(at(0, -2.4, 0, { kind: 'arm', look, long: DRIVE - 1.6 }), { ahead: 0, over: true });
    if (size > 5000 && some(1, .45)) put(at(0, -11, 0, { kind: 'portal', look, long: DRIVE - 1.4 }), { ahead: 0, over: true });
  }
  if (size > 4000 && some(2, .6)) for (const s of [-hand, hand]) if (put(at(s * (DRIVE / 2 + 3), -2, 0, { kind: 'stone', look }), { ahead: 0 })) break;
  const beside = (thing, ahead) => {
    for (const v of [-8, -13, -18, -24]) for (const s of [-hand, hand]) if (put(at(s * (DRIVE / 2 + 2), v, -s * Math.PI / 2, thing), { ahead })) return;
  };
  if (size > 3000 && some(3, .5)) beside({ kind: 'bikes', look, n: 3 + look % 4 }, 1.5);
  if (size > 6000 && some(4, .5)) beside({ kind: 'shelter', look, shift }, 1.5);
}

/** Lawns with trees along the inside of the fence next to the gate */
export function greens(gate, ring, { seed, size, put }) {
  if (size < 5000 || hash(seed, 5, 126) < .3) return;
  const sides = sidesOf(ring, -1, 14).filter(s => Math.hypot(s.x - gate.x, s.z - gate.z) < s.long / 2 + 30);
  let n = 0;
  for (const side of sides) {
    const wide = 2.6;
    for (let t = -side.long / 2 + 9; t <= side.long / 2 - 9; t += 17) {
      if (n > 3) return;
      const thing = sized({ kind: 'green', look: Math.floor(hash(seed, n, 127) * 16), long: 16, wide, trees: 3 });
      if (put({ ...thing, ...before(side, t, 1.2, thing) }, { ahead: 0 })) n++;
    }
  }
}

/** Pieces of wall or fence along the inside of the outline, where nothing of the map or the game does it already */
export function* fences(yard, ring, { seed, forms, others }) {
  const form = FORMS.indexOf(forms[Math.floor(hash(seed, 6, 128) * forms.length)]);
  const high = Math.round((form === 3 ? 2.6 + .8 * hash(seed, 7, 128) : 1.8 + .4 * hash(seed, 7, 128)) * 10) / 10;
  const look = Math.floor(hash(seed, 8, 128) * 16);
  for (const side of sidesOf(ring, -1, LEAST)) {
    const at = t => [side.x + side.ux * t + side.nx * INSET, side.z + side.uz * t + side.nz * INSET];
    const free = t => {
      const p = at(t);
      return yard.codeAt(...p) === FREE && !yard.kept(...p) && !others.fenced(...p, MAPPED) && !others.taken(...p);
    };
    let from = null;
    const half = side.long / 2 - .1;
    for (let t = -half; t <= half + .5; t += .5) {
      const good = t <= half && free(t);
      if (good && from === null) from = t;
      if (from === null || (good && t - from < PIECE[form])) continue;
      const to = good ? t : t - .5;
      if (to - from >= LEAST) {
        const [x, z] = at((from + to) / 2);
        yield { ...sized({ kind: 'fence', long: to - from - .2, high, form, look }), x, z, yaw: side.yaw };
      }
      from = good ? t : null;
    }
  }
}
