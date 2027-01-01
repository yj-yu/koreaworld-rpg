// Beds of flowers in their mapped outline: soil, a kerb of stone where the bed ends, flowers in stripes. Beds of roses are rectangles with the same means.
// ESTIMATED: the kerb and its sorts, height of the soil, the stripes.
import { hash, mix, tint } from '../../nature/kit.js';
import { latitude } from '../../countryside/field/calendar.js';
import { northness } from '../../countryside/dryfield/calendar.js';
import { sheet } from '../../countryside/hill/frame.js';
import { cut as cells, dense, grow, lay } from '../golf/surface.js';
import { LIFT } from '../drape.js';
import { bloomsOn, roseOn } from './blooms.js';

const SOIL = [.36, .28, .21];
const STRAW = [.66, .57, .38];
const KERBS = [[.62, .61, .58], [.55, .42, .34], [.5, .5, .47]]; // granite, brick, field stone
const EARTH = .14;  // metres the soil lies above the ground
const STRIPE = 1.5;
const MOST = 380;   // triangles of near flowers: two each

/** The part of a convex or slightly bent outline between two lines along u */
function between(P, v0, v1) {
  const side = (Q, at, s) => Q.flatMap((a, i) => {
    const b = Q[(i + 1) % Q.length];
    const [p, q] = [(a[1] - at) * s, (b[1] - at) * s];
    const x = p * q < 0 ? [[a[0] + (b[0] - a[0]) * p / (p - q), at]] : [];
    return p >= 0 ? [a, ...x] : x;
  });
  return side(side(P, v0, 1), v1, -1);
}

const signed = P => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
const size = P => Math.abs(signed(P));

/** Kerb along the edges whose bit is set */
function kerbs(S, f, P, edges, colour) {
  f.zero(S);
  P.forEach((a, i) => {
    if (!(edges / 2 ** i & 1)) return;
    const b = P[(i + 1) % P.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < .1) return;
    const n = Math.max(1, Math.ceil(l / 4));
    const turn = Math.sign(signed(P));
    const out = [(b[1] - a[1]) / l * turn, (a[0] - b[0]) / l * turn];
    sheet(S, Array.from({ length: n + 1 }, (_, k) => {
      const [u, v] = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
      const y = f.ground(u, v);
      return [[0, -.08], [0, .2], [-.13, .2], [-.13, .08]].map(([w, h]) => [u + out[0] * w, y + h, v + out[1] * w]);
    }), k => tint(colour, .93 + .12 * hash(i, k, 95)), { flat: true });
  });
}

/** Leaves and flowers of one stripe: a low cushion, single flowers on it near by */
function cushion(site, f, { far, near }, P, now, petal, part) {
  const inset = -(.08 + .22 * now.high) * Math.sign(signed(P)); // the map draws outlines either way round
  const Q = grow(P, inset);
  if (size(Q) < .25 || size(Q) > size(P)) return null;
  const top = LIFT + EARTH + now.high * .8;
  const colour = mix(now.leaf, petal, Math.min(.8, now.share + .1));
  lay(far, f, Q, top, tint(colour, .95 + .1 * hash(site.seed, part, 96)), 24);
  const rim = dense(P, 5);
  const inner = grow(rim, inset);
  f.zero(far);
  sheet(far, [rim.map(([u, v]) => [u, f.ground(u, v) + LIFT + EARTH - .02, v]), inner.map(([u, v]) => [u, f.ground(u, v) + top, v])], tint(now.leaf, .88), { closed: true });
  return Q;
}

function* plant(site, f, out, P, now) {
  const vs = P.map(p => p[1]);
  const [v0, v1] = [Math.min(...vs), Math.max(...vs)];
  const n = now.petals.length > 1 ? Math.max(1, Math.min(6, Math.round((v1 - v0) / STRIPE))) : 1;
  const first = Math.floor(hash(site.seed, 4, 97) * now.petals.length);
  const whole = size(P);
  for (let i = 0; i < n; i++) {
    const stripe = between(P, v0 + (v1 - v0) * i / n, v0 + (v1 - v0) * (i + 1) / n);
    const petal = now.petals[(first + i) % now.petals.length];
    const Q = stripe.length > 2 && cushion(site, f, out, stripe, now, petal, i);
    yield;
    if (!Q) continue;
    const S = out.near;
    f.zero(S);
    const tris = cells(Q, 3);
    for (const [k, [a, b, c]] of tris.entries()) {
      const count = Math.min(24, Math.floor(MOST * size([a, b, c]) / whole));
      for (let m = 0; m < count; m++) {
        const [q, r] = [hash(site.seed + k, m, 98 + i), hash(site.seed + k, m, 108 + i)];
        const [s, t] = q + r > 1 ? [1 - q, 1 - r] : [q, r];
        const [u, v] = [0, 1].map(e => a[e] + (b[e] - a[e]) * s + (c[e] - a[e]) * t);
        const flower = hash(m, k, 118) < now.share + .1;
        S.blade(u, f.ground(u, v) + LIFT + EARTH + now.high * .78, v, flower ? .08 + .04 * r : .06 + now.high * .3, .15, q * 6, .08, flower ? tint(petal, .88 + .25 * r) : tint(now.leaf, 1 + .3 * r));
      }
    }
    yield;
  }
}

const southOf = site => 1 - northness(latitude(site.z));

function* bed(site, f, out, P, edges, now) {
  const ground = now.cover === 'straw' ? STRAW : SOIL;
  lay(out.far, f, P, LIFT + EARTH, tint(ground, .95 + .1 * hash(site.seed, 5, 97)), 50);
  yield;
  kerbs(out.far, f, P, edges, KERBS[site.look % KERBS.length]);
  yield;
  if (!now.cover) yield* plant(site, f, out, P, now);
}

export function* flowers(site, f, env, out) {
  yield* bed(site, f, out, site.P, site.kerb, bloomsOn(env.day, site.look * 7 + 1, southOf(site)));
}

/** A bed of roses, all of one colour */
export function* rose(site, f, env, out) {
  const [a, b] = [site.long / 2, site.wide / 2];
  const P = [[-a, -b], [a, -b], [a, b], [-a, b]];
  const now = roseOn(env.day);
  const petals = now.petals && [now.petals[site.look % now.petals.length]];
  yield* bed(site, f, out, P, 15, { ...now, petals });
  if (!now.cover) return;
  f.zero(out.far);
  for (let i = 0; i < Math.floor(site.long / .7); i++) {
    const u = -a + .35 + i * .7;
    for (const v of [-.32, .32]) out.far.bar([u, f.ground(u, v), v], [u + .06, f.ground(u, v) + .55, v + .04], .06, .1, 4, STRAW, 1); // wrapped against the cold
  }
}
