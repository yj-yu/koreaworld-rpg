// Gates in a channel or at the mouth of a river (수문): piers of concrete, lift gates between them, a bridge over the piers and above it the hoists under a roof.
//   MEASURED: line and name. ESTIMATED: bays of about 8 m, the gate 1.2 m over the water, the hoist floor.
import { tint } from '../../nature/kit.js';
import { block } from '../stand.js';
import { DARK, GLASS, PALE, STEEL, gateColour, poured } from './colours.js';
import { lift } from './gates.js';
import { partFrame } from './line.js';
import { weirOf } from './weir.js';

const PIER = 1.4;
const DEEP = 5; // metres of a pier along the water

export function* sluice(part, env, out) {
  const { dam, from, to } = part;
  const fit = weirOf(dam, env);
  if (fit.top === -Infinity) return;
  const f = partFrame(part, env);
  const { far, near } = out;
  const water = fit.top;
  const [[u0], [u1]] = [f.uv(from, 0), f.uv(to, 0)];
  const long = u1 - u0;
  const n = Math.max(1, Math.round(long / 8));
  const bay = long / n;
  // the bridge lies at the height of the banks
  const deck = Math.max(water + 2.2, fit.ground(0, 0) + .3, fit.ground(dam.line.last, 0) + .3);
  const hoist = deck + 3.4;
  const bed = Math.min(...[from, (from + to) / 2, to].map(i => fit.ground(i, 0))) - 1.2;
  const tone = poured(dam.look, from, 1);
  f.zero(far);
  f.zero(near);
  for (let k = 0; k <= n; k++) {
    const u = u0 + k * bay;
    far.box(u, bed, 0, PIER, deck - bed, DEEP, tone);
    for (const e of [-1, 1]) far.box(u, deck, e * .8, .5, hoist - deck, .5, tint(tone, 1.05));
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => f.world(u + a * PIER / 2, b * DEEP / 2));
    block(out, c, deck - .3);
  }
  yield;
  for (let k = 0; k < n; k++) {
    const u = u0 + (k + .5) * bay;
    lift(far, near, { u, v: -.3, y: bed + .3, wide: bay - PIER, high: water + 1.2 - bed - .3, colour: gateColour(dam.look) });
    far.box(u, hoist + .3, 0, Math.min(3, bay * .4), 1.2, 1.4, tint(PALE, .95), { top: DARK });
    near.box(u, hoist + .7, .72, .8, .5, .04, GLASS, { bottom: true });
    for (const e of [-1, 1]) near.bar([u + e * bay * .25, water + 1.1, -.3], [u + e * bay * .25, hoist, -.3], .05, .05, 4, STEEL);
  }
  yield;
  const middle = (u0 + u1) / 2;
  far.box(middle, hoist, 0, long + PIER, .3, 2.6, tint(PALE, .9), { bottom: true, top: PALE });
  far.box(middle, deck - .35, 1.6, long + PIER, .35, 2, tint(PALE, .92), { bottom: true, top: PALE });
  for (const y of [.55, 1.05]) (y > 1 ? far : near).box(middle, deck + y, 2.5, long, .06, .06, STEEL, { bottom: true });
  for (let k = 0; k <= n * 3; k++) near.box(u0 + k * bay / 3, deck, 2.5, .06, 1.05, .06, STEEL);
  const [x, z] = f.world(u0 - PIER / 2, 1.6);
  out.path(x, z, deck, part.yaw, [[0, 0], [long / 2, 0], [long + PIER, 0]], 1);
}
