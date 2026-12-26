// Flower beds that villages sow along the road: tickseed (금계국) in early summer, cosmos in autumn, rapeseed in spring on Jeju and the south coast.
// Their growth and flowering are in calendar.js, the warm counties in regions.js.
// ESTIMATED: which stretch is sown, beds 24 m long and 1.6 m wide, plants of 1.1 m (cosmos), 0.6 m (tickseed) and 0.8 m (rapeseed), colours.
import { hash, mix, tint } from '../../nature/kit.js';
import { STEP, along, beside } from './lines.js';
import { flowering } from './calendar.js';
import { warm } from './regions.js';

const REACH = 2; // stations either way
const OFF = 1.7; // metres from the edge of the road to the middle of the bed
const WIDE = .8; // half its width
const PARTS = 14; // pieces of the bed along the road
const PLANTS = 130;
const KINDS = {
  cosmos: { high: 1.1, leaf: [.3, .45, .2], heads: [[.93, .5, .72], [.97, .9, .94], [.78, .16, .45], [.9, .62, .8]], size: .075 },
  tickseed: { high: .6, leaf: [.3, .43, .18], heads: [[.98, .76, .08], [.96, .7, .05]], size: .06 },
  rape: { high: .8, leaf: [.36, .5, .24], heads: [[.95, .87, .15], [.92, .82, .1]], size: .07 },
};
const HEIGHT = .3; // a bed that is only sprouting is no sight yet

/** The bed of a region on a day: the kind that flowers most, or null */
export function bedOf(region, day, draw) {
  const grown = (warm(region) ? ['rape', 'cosmos', 'tickseed'] : ['cosmos', 'tickseed']).map(kind => ({ kind, ...flowering(kind, day) })).filter(b => b.h >= HEIGHT);
  if (!grown.length) return null;
  const most = Math.max(...grown.map(b => b.bloom));
  const best = grown.filter(b => b.bloom >= most - .01);
  return best[Math.floor(draw * best.length)];
}

export function find(env, s, region, draw) {
  const bed = bedOf(region, env.day, draw(80));
  if (!bed) return null;
  const [road] = s.roads;
  const i = road.at[road.at.length >> 1];
  const line = road.S.slice(Math.max(0, i - REACH), i + REACH + 1);
  if (line.length < REACH * 2 + 1) return null;
  for (const side of draw(81) < .5 ? [1, -1] : [-1, 1]) {
    const free = line.filter(p => { const q = beside(p, road.half + OFF, side); return env.free(q.x, q.z, WIDE); });
    if (free.length < line.length) continue;
    const q = beside(road.S[i], road.half + OFF, side);
    return { x: q.x, z: q.z, r: REACH * STEP + 3, line, half: road.half, side, bed: bed.kind, seed: Math.floor(draw(82) * 1000) };
  }
  return null;
}

/** Place k metres along the bed and b metres across it, on the ground */
function spot(env, site, m, b) {
  const { x, z } = beside(along(site.line, m), site.half + OFF + b, site.side);
  return [x, env.H(x, z), z];
}

/** Two triangles that look up, whichever way round the corners come */
function upward(S, a, b, c, d, col) {
  const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  return ny > 0 ? S.quad(a, b, c, d, col) : S.quad(a, d, c, b, col);
}

/** The mass of leaves: a low bank along the bed, uneven, speckled with the colour of the flowers. It runs out where the ground is not free */
function* mass(S, env, site, open, tall, length, paint) {
  const PROFILE = [[-WIDE, 0], [-WIDE * .55, .6], [WIDE * .5, .66], [WIDE, 0]];
  const cut = k => PROFILE.map(([b, h], i) => {
    const thick = open[k - 1] && open[k] ? h * (.75 + .5 * hash(site.seed + k, i, 11)) : 0;
    const [x, y, z] = spot(env, site, k / PARTS * length - length / 2, b * (.85 + .3 * hash(site.seed + k, i, 12)));
    return [x, y - .06 + thick * tall, z];
  });
  let last = cut(0);
  for (let k = 0; k < PARTS; k++) {
    const next = cut(k + 1);
    if (open[k]) for (let i = 0; i < 3; i++) upward(S, last[i], next[i], next[i + 1], last[i + 1], paint(k, i));
    last = next;
    yield;
  }
}

export function* build(site, env, out) {
  const { far, near } = out;
  const { high, leaf, heads, size } = KINDS[site.bed];
  const { h, bloom } = flowering(site.bed, env.day);
  const tall = high * h;
  const length = REACH * STEP * 2;
  const open = Array.from({ length: PARTS }, (_, k) => {
    const [x, , z] = spot(env, site, (k + .5) / PARTS * length - length / 2, 0);
    return env.free(x, z, WIDE * .8);
  });
  yield;
  far.at(0, 0, 0);
  yield* mass(far, env, site, open, tall, length, (k, i) => {
    const q = site.seed + k * 3 + i;
    return mix(tint(leaf, .8 + .25 * hash(q, 2)), heads[Math.floor(hash(q, 9) * heads.length)], (i === 1 ? .5 : .14) * bloom);
  });
  const face = beside(along(site.line, 0), 1, site.side).yaw;
  const n = Math.round(PLANTS * (.4 + .6 * bloom));
  for (let i = 0; i < n; i++) {
    const q = i + site.seed * 7;
    const t = (i + hash(q, 3)) / n;
    if (!open[Math.min(PARTS - 1, Math.floor(t * PARTS))]) continue;
    const [x, y, z] = spot(env, site, (t - .5) * length, (hash(q, 4) * 2 - 1) * WIDE * .9);
    const top = tall * (.8 + .3 * hash(q, 5));
    near.at(x, y, z, face + (hash(q, 6) - .5) * 1.8).mark(0, 0, tall);
    near.blade(0, 0, 0, top, .06, 0, .04, tint(leaf, .8 + .3 * hash(q, 7)));
    // a flower is a small square that leans back and looks up at the road
    const s = size * (.8 + .5 * hash(q, 10));
    const [low, up, front, behind] = [top - s * .7, top + s * .7, .04 + s * .7, .04 - s * .7];
    if (hash(q, 8) < bloom) near.quad([-s, low, front], [s, low, front], [s, up, behind], [-s, up, behind], heads[i % heads.length]);
    if (i % 12 === 11) yield;
  }
  near.mark();
}
