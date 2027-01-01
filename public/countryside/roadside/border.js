// The border of two counties: a green sign with the name of the county that begins, on the right for each direction, and a stone that greets.
// Names come from the villages of the game (public/data/country, from public/data/kr-dong-points.json).
// ESTIMATED: the place. The border is taken half way between the last village of one county and the first of the next, and may be off by a few hundred
// metres. Sizes of sign and stone, and which side the stone is on.
import { hash } from '../../nature/kit.js';
import { beside, towards } from './lines.js';
import { villageCounty } from './regions.js';
import { GREEN, LAYER, WHITE, face, letters, oblong, plate, post } from './signs.js';

const FOOT = 2;
const WIDE = 2.2;
const TALL = .8;
const OFF = 1.6; // metres from the edge of the road
const STONE = [.63, .62, .59];
const PLINTH = [.5, .49, .47];

const same = (a, b) => a.sido === b.sido && a.county === b.county;

/** Station index after which the county changes, between two stations known to differ */
function change(S, lo, hi, at) {
  const first = at(S[lo]);
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    const t = at(S[mid]);
    if (t && same(t, first)) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function find(env, s, region, draw) {
  const at = p => villageCounty(env, p.x, p.z);
  for (const road of s.roads) {
    const lo = road.at[0];
    const hi = road.at.at(-1);
    const [a, b] = [at(road.S[lo]), at(road.S[hi])];
    if (!a || !b || same(a, b)) continue;
    const i = change(road.S, lo, hi, at);
    const p = road.S[i];
    const places = [1, -1].map(way => ({ way, ...beside(p, road.half + OFF, way), yaw: towards(p, way) })).filter(q => env.free(q.x, q.z, 1.2));
    if (!places.length) continue;
    const stone = beside(road.S[Math.min(i + 1, road.S.length - 1)], road.half + 3, draw(40) < .5 ? 1 : -1);
    // who drives along the line comes from a and enters b
    return {
      x: p.x, z: p.z, r: road.half + 9,
      signs: places.map(q => ({ x: q.x, z: q.z, yaw: q.yaw, name: (q.way > 0 ? b : a).county })),
      stone: { x: stone.x, z: stone.z, yaw: stone.yaw, name: (Math.sign((stone.x - p.x) * -p.uz + (stone.z - p.z) * p.ux) > 0 ? b : a).county },
    };
  }
  return null;
}

function sign(env, out, q) {
  const { far } = out;
  const y = env.H(q.x, q.z);
  far.at(q.x, y, q.z, q.yaw);
  for (const x of [-.75, .75]) post(far, FOOT + TALL - .05, { x, r: .055 });
  const z = .055 + LAYER * 2;
  plate(far, oblong(WIDE, TALL, 0, FOOT + TALL / 2), z, GREEN, { border: WHITE, inner: .94 });
  letters(out, q.name, q, { b: z, half: WIDE * .42, y: y + FOOT + .2, h: .42, col: WHITE });
  out.solid(q.x, q.z, .6, y + FOOT + TALL);
}

/** A standing stone, roughly split at the back and dressed flat at the front, on a plinth */
function stone(env, out, q) {
  if (!env.free(q.x, q.z, 1.3)) return;
  const { far } = out;
  const y = env.H(q.x, q.z);
  far.at(q.x, y, q.z, q.yaw);
  far.box(0, -.5, 0, 2.5, .75, 1.1, PLINTH);
  const lean = i => .06 * hash(Math.round(q.x), i, 41);
  const L = [[-1, .25], [1, .25], [.94 - lean(1), 1.5], [.55, 1.95 + lean(2)], [-.45, 2.05 - lean(3)], [-.93 + lean(4), 1.55]];
  face(far, L, .24, STONE);
  const rough = L.map(([x, v]) => [x * .93, .25 + (v - .25) * .95]);
  L.forEach((p, i) => {
    const j = (i + 1) % L.length;
    far.quad([...rough[i], -.26], [...rough[j], -.26], [...L[j], .24], [...p, .24], STONE);
  });
  for (let i = 1; i + 1 < rough.length; i++) far.tri([...rough[0], -.26], [...rough[i + 1], -.26], [...rough[i], -.26], STONE);
  letters(out, '어서 오십시오', q, { b: .24, half: .7, y: y + 1.4, h: .22, col: [.16, .16, .16] });
  letters(out, q.name, q, { b: .24, half: .8, y: y + .72, h: .46, col: [.16, .16, .16] });
  out.solid(q.x, q.z, .9, y + 2);
}

export function* build(site, env, out) {
  for (const q of site.signs) if (env.free(q.x, q.z, .8)) sign(env, out, q);
  yield;
  stone(env, out, site.stone);
}
