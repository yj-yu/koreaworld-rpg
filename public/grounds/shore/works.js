// What is fixed to the edges of quays and solid piers, from near by: kerb, bollards, tyres, ladders, the joints between caissons.
//   ESTIMATED: sizes as usual in fishing harbours (bollards for 5 to 10 t, some 40 cm high, every 8 m; old lorry tyres on chains), and where each one is.
import { hash, tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { DARK, STEEL, YELLOW } from '../standing/colours.js';
import { NOTE } from './format.js';
import { UP, capOf, crownOf, facing, parapetAt } from './body.js';

const KERB = { high: .2, wide: .22, gap: .5 };
const EVERY = { bollard: 8, tyre: 3.2, ladder: 26, joint: 22 };
const TYRE = [.13, .13, .13];
const TYRES = 11; // on one piece

const add = (p, v, t) => [p[0] + v[0] * t, p[1] + v[1] * t, p[2] + v[2] * t];
const rise = (p, h) => [p[0], p[1] + h, p[2]];

/** Edges over upright walls: { p, q, out, long, way, from: metres along the run }. The parapet stands on some: { shut } */
function edgesOf(site, crown = crownOf(site)) {
  const list = [];
  const edge = (p, q, out, from, shut) => {
    const long = Math.hypot(q[0] - p[0], q[2] - p[2]);
    if (long > .3) list.push({ p, q, out, long, way: [(q[0] - p[0]) / long, (q[1] - p[1]) / long, (q[2] - p[2]) / long], from, shut });
  };
  let from = site.from || 0;
  for (let i = 1; i < crown.length; i++) {
    const [a, b] = [crown[i - 1], crown[i]];
    ['left', 'right'].forEach((side, k) => {
      const e = k ? -1 : 1;
      if (site.faces[k] === 'wall' && !(site.open[i - 1] & (k + 1))) edge(a[side], b[side], [b.n[0] * e, 0, b.n[2] * e], from, !!(site.notes & (k ? NOTE.right : NOTE.left)));
    });
    from += Math.hypot(b.left[0] + b.right[0] - a.left[0] - a.right[0], b.left[2] + b.right[2] - a.left[2] - a.right[2]) / 2;
  }
  if (site.faces.every(f => f === 'wall')) {
    for (const end of [0, 1]) {
      if (!(site.notes & (end ? NOTE.head : NOTE.tail))) continue;
      const [s, o] = end ? [crown.at(-1), crown.at(-2)] : [crown[0], crown[1]];
      const d = [s.left[0] - o.left[0], 0, s.left[2] - o.left[2]];
      const l = Math.hypot(...d) || 1;
      edge(s.left, s.right, d.map(v => v / l), 0, false);
    }
  }
  return list;
}

/** Places every `step` metres of the run on an edge, wherever it was cut: metres from its beginning */
function* every({ from, long }, step, shift = 0) {
  for (let n = Math.ceil((from - shift) / step); n * step + shift < from + long - .01; n++) yield [n * step + shift - from, n];
}

function bollard(S, near, p, colour) {
  S.bar(p, rise(p, .3), .14, .12, 6, colour);
  S.bar(rise(p, .28), rise(p, .4), .19, .16, 6, colour, 1);
  near.box(p[0], p[1], p[2], .5, .04, .5, tint(DARK, 1.2));
}

function tyre(S, p, out, look) {
  const c = tint(TYRE, .8 + .5 * hash(look, 3));
  S.bar(p, add(p, out, .2), .42, .4, 7, c, 1);
  S.bar(add(p, out, .195), add(p, out, .21), .2, .2, 5, tint(TYRE, .35), 1);
  strip(S, rise(p, .4), rise(p, .95), .02, [out[2], 0, -out[0]], tint(STEEL, .6));
}

function rungs(S, p, { out, way }, water) {
  const at = (y, side) => [p[0] + out[0] * .1 + way[0] * side, y, p[2] + out[2] * .1 + way[2] * side];
  for (const e of [-.22, .22]) strip(S, at(water - .6, e), at(p[1] + .05, e), .025, way, STEEL);
  for (let y = water + .1; y < p[1]; y += .3) strip(S, at(y, -.22), at(y, .22), .018, UP, STEEL);
}

export function* works(site, out) {
  const far = out.far.at(site.x, 0, site.z);
  const near = out.near.at(site.x, 0, site.z);
  const list = edgesOf(site);
  const cap = capOf(site);
  let tyres = 0;
  const low = site.water + .9; // no bollards or tyres where the pier dips into the water
  for (const e of list) {
    const { p, out: o, way, long, shut } = e;
    const at = t => add(p, way, t);
    if (site.kind === 'caisson') {
      for (const [t] of every(e, EVERY.joint, 7)) {
        const [a, b] = [add(at(t), o, .012), add(at(t), o, .012)];
        facing(near, [add(a, way, -.06), add(a, way, .06), [b[0] + way[0] * .06, site.water, b[2] + way[2] * .06], [b[0] - way[0] * .06, site.water, b[2] - way[2] * .06]], o, tint(cap, .35));
      }
    }
    if (shut || p[1] < low) continue;
    // the kerb that keeps wheels on the quay, in lengths with gaps for the water, black and yellow in turn from near by
    const side = add([0, 0, 0], o, -KERB.wide);
    const [a, b] = [at(KERB.gap / 2), at(Math.max(KERB.gap, long - KERB.gap / 2))];
    const up = KERB.high;
    facing(far, [rise(a, up), rise(b, up), rise(add(b, side, 1), up), rise(add(a, side, 1), up)], UP, tint(YELLOW, .9));
    facing(far, [a, b, rise(b, up), rise(a, up)], o, tint(YELLOW, .75));
    facing(far, [add(a, side, 1), add(b, side, 1), rise(add(b, side, 1), up), rise(add(a, side, 1), up)], o.map(v => -v), tint(YELLOW, .7));
    for (const [t] of every(e, 2, .3)) {
      if (t < KERB.gap || t + 1 > long - KERB.gap) continue;
      facing(near, [rise(at(t), up + .006), rise(at(t + 1), up + .006), rise(add(at(t + 1), side, 1.02), up + .006), rise(add(at(t), side, 1.02), up + .006)], UP, DARK);
    }
    for (const [t] of every(e, EVERY.bollard, 3)) bollard(far, near, add(at(t), o, -.7), site.look % 3 ? tint(YELLOW, .95) : DARK);
    if (site.kind === 'caisson') continue;
    for (const [t, n] of every(e, EVERY.tyre, 1.4)) if (hash(n, site.look, 1) < .8 && tyres++ < TYRES) tyre(near, [at(t)[0], site.water + .35, at(t)[2]], o, n);
    for (const [t] of every(e, EVERY.ladder, 12)) rungs(near, at(t), e, site.water);
  }
  yield;
  // joints across the cap, where it was poured in lengths
  if (site.notes & NOTE.bare) return;
  const crown = crownOf(site);
  for (let i = 1; i < crown.length; i++) {
    const [a, b] = [crown[i - 1], crown[i]];
    const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + .006, p[2] + (q[2] - p[2]) * t];
    const long = Math.hypot(b.left[0] - a.left[0], b.left[2] - a.left[2]);
    const n = Math.max(1, Math.round(long / 5));
    const w = .02 / (long || 1);
    for (let k = 0; k < n; k++) facing(near, [mix(a.left, b.left, k / n), mix(a.right, b.right, k / n), mix(a.right, b.right, k / n + w), mix(a.left, b.left, k / n + w)], UP, tint(cap, .6));
  }
}

/** Middle of the parapet at a station, for the board that warns of the armour behind it */
export function parapetPlace(site) {
  const side = site.notes & NOTE.left ? 0 : 1;
  const s = crownOf(site)[0];
  const { inner } = parapetAt(site, s, side);
  return { p: inner, n: side ? s.n : s.n.map(v => -v) };
}
