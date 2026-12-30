// The inside of a greenhouse as one sees it between skirt and rolled up curtain, and the hoops on its film: 10 m of a house at a time. It is the third site module of the
// group, with the shortest reach: a park has so many houses that their insides would take the place of the houses behind them. The bays are no rows of the data; they are found from the houses that the store hands out and stay the same objects as long as those do.
import { hash, tint } from '../../nature/kit.js';
import { frame } from '../../countryside/hill/frame.js';
import { strip } from '../barriers/lay.js';
import { CROPS } from './format.js';
import { cropOn, stageOf } from './crops.js';
import { drawOf } from './climate.js';
import { bodyOf, nowOf, versionOf } from './houses.js';
import { store } from './real.js';
import { drawRow } from './crop-rows.js';
import { SKIRT, TOP, floorAt } from './skin.js';
import { SPAN, arch } from './standards.js';

export const id = 'farms-inside';
export const R = 12;
export const FINE = 8;

const LONG = 10;
const ROWS = 2.4;       // rows of a crop that are drawn in full, the leaves of more are shared out
const PIPE = [.6, .62, .62];
const made = new WeakMap(); // house -> its bays

function baysOf(house) {
  if (made.has(house)) return made.get(house);
  const n = Math.max(1, Math.round(house.long / LONG));
  const wide = house.kind === 'tunnel' ? 0 : house.spans * SPAN / 2 - SPAN / 2; // of a wide house only the two spans at its sides are seen
  const [s, c] = [Math.sin(house.yaw), Math.cos(house.yaw)];
  const out = [];
  for (let i = 0; i < n; i++) {
    for (const v of wide ? [-wide, wide] : [0]) {
      const u = ((i + .5) / n - .5) * house.long;
      out.push({ kind: 'bay', house, u, v, long: house.long / n, x: house.x + c * u + s * v, z: house.z - s * u + c * v, yaw: house.yaw, r: Math.hypot(house.long / n, SPAN) / 2 + .8, k: `${house.k}:${i}${v > 0 ? 'b' : 'a'}`, seed: house.seed + i * 31 });
    }
  }
  made.set(house, out);
  return out;
}

export const load = () => store;
export const away = () => {
  store.clear();
  return [];
};

export function sites(_, x, z, r, env) {
  const out = [];
  for (const h of store.near(x, z, r)) {
    if (h.kind !== 'tunnel' && h.kind !== 'multi') continue;
    const version = versionOf(nowOf(h, env)) + stageOf(CROPS[h.crop], env.day, drawOf(h));
    for (const b of baysOf(h)) {
      if (Math.hypot(b.x - x, b.z - z) > r + b.r) continue;
      b.version = version;
      out.push(b);
    }
  }
  return out;
}

export function* build(site, env, { near }) {
  const { house, u, v, long, seed } = site;
  const f = frame(house, env);
  const body = bodyOf(house, f);
  if (!body) return;
  const { type, wide, P } = body;
  const now = nowOf(house, env);
  const [a, b] = [u - long / 2, u + long / 2];
  const floor = t => floorAt(P, t);
  yield;
  // hoops under the film, seen as thin lines on it
  const L = arch(type, 7);
  const lift = L.map(([w, y]) => [w * 1.004 + v, y + .025]);
  f.zero(near);
  for (let k = 0; k < 5; k++) {
    const t = a + (k + .5) / 5 * long;
    const y = floor(t);
    for (let i = 1; i < lift.length; i++) {
      const [p, q] = [lift[i - 1], lift[i]];
      const A = [t - .02, y + p[1], p[0]];
      near.quad([t - .02, y + q[1], q[0]], A, [t + .02, y + p[1], p[0]], [t + .02, y + q[1], q[0]], tint(PIPE, .95), Array(4).fill([0, 1, 0]));
    }
  }
  yield;
  // the pipe that the curtain is rolled on, and the rail that holds the film at the eaves
  for (const e of [-1, 1]) {
    const w = e * wide / 2;
    if (Math.abs(w - v) > SPAN * .6) continue;
    const top = now.open < .05 ? SKIRT : Math.min(SKIRT + now.open, type.eaves - .08, TOP);
    near.bar([a, floor(a) + top, w + e * .07], [b, floor(b) + top, w + e * .07], .055, .055, 5, tint(PIPE, 1.15));
    strip(near, [a, floor(a) + type.eaves - .02, w + e * .03], [b, floor(b) + type.eaves - .02, w + e * .03], .025, [0, 1, 0], PIPE);
  }
  if (now.open < .05) return; // nothing is seen of the inside
  const crop = cropOn(CROPS[house.crop], env.day, drawOf(house));
  yield;
  if (!crop) return;
  const n = Math.max(1, Math.floor((type.w - 1) / crop.pitch));
  for (let j = 0; j < n; j++) {
    const at = v + (j - (n - 1) / 2) * crop.pitch;
    drawRow(near, crop, { a, b, v: at, floor, seed: seed + j * 7, share: Math.min(1, ROWS / n), draw: hash(seed, j, 421) });
    yield;
  }
}
