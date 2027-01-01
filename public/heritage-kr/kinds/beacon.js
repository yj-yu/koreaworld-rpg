// Beacons. Documented: name, place, and the forms as such: inland beacons had five chimneys in a row, one to five lit by the state of the
// border; coast beacons were one big stone mound with a fire pit on top; the yeondae of Jeju are square basalt platforms of about 3 to 4 m.
// By the name: "yeondae" is the Jeju platform, the coast of the south and east mostly the mound, "-ji" and "-daeji" a fallen one.
// Which of the inland ones are rebuilt with five chimneys, and all sizes, are estimates.
import { hash, tint } from '../../nature/kit.js';
import { BASALT, DARK, GRANITE, PALE, steps, worn } from '../stone.js';
import { drum, face, hollow, rubble, run } from '../parts/masonry.js';
import { grass, mound } from '../parts/mound.js';
import { block, home } from '../parts/lay.js';
const { PI, abs, max, min, floor } = Math;

const COAST = /거제|통영|남해|기장|주전|천내|유포|이길|하산|어달산|대소산|각산|가을포|사화랑/;
const SOOT = [.13, .12, .11];

/** 'platform' (Jeju), 'five' chimneys, 'mound' or 'fallen'. */
export function formOf(name = '', seed = 0) {
  if (/연대(지)?$/.test(name)) return 'platform';
  if (/지$/.test(name)) return 'fallen';
  const pick = hash(seed, 1);
  if (COAST.test(name)) return pick < .85 ? 'mound' : 'five';
  return pick < .65 ? 'five' : pick < .9 ? 'mound' : 'fallen';
}

export const foot = ({ name, seed }) => ({ five: [13, 5.4], platform: [9.5, 11], mound: [10.5, 11], fallen: [9, 9] })[formOf(name, seed)];

const lowest = (at, list) => min(...list.map(p => at.ground(...p)));

// Four faces of a rectangular terrace with a level top at y; returns the height over the lowest ground.
function terrace(S, at, w, d, y, o) {
  const [a, b] = [w / 2, d / 2], corners = [[-a, b], [a, b], [a, -b], [-a, -b]], y0 = lowest(at, [...corners, [0, b], [0, -b], [a, 0], [-a, 0]]) - .45;
  const high = y - y0, rise = high / max(1, Math.round(high / o.rise)), lean = h => h * o.lean, k = lean(high);
  const mitre = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, p = corners[i], q = corners[j], mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const R = run(at, [p, mid, q], { level: true, y0, ends: [mitre[i], mitre[j]] });
    face(S, R, { ...o, rise, lean, top: () => high + rise * .99, seed: o.seed + i, deep: 0 });
  }
  const t = mitre.map(([u, v]) => [u * (a - k), y, v * (b - k)]);
  S.quad(t[0], t[1], t[2], t[3], o.floor);
  return [a - k, b - k];
}

function* five({ far, near, out, at, seed }) {
  const col = hash(seed, 2) < .5 ? GRANITE : PALE, w = 12.4, d = 4.4, y = max(at.ground(0, 0), at.ground(-4, 0), at.ground(4, 0)) + .75;
  home(far, at); home(near, at);
  terrace(far, at, w, d, y, { rise: .4, size: 1.3, lean: .06, col, seed, floor: tint(col, .92) });
  yield;
  const square = hash(seed, 3) < .3, high = 2.7 + .7 * hash(seed, 4);
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) * 2.42, o = { cx: u, cz: -.25, y0: y - .05, y1: y + high, r0: square ? 1.05 : .98, r1: square ? .72 : .5, sides: square ? 4 : 10, rise: .45, col, seed: seed + i };
    if (square) { far.box(u, y - .05, -.25, 1.65, .7, 1.65, worn(col, seed, i)); far.box(u, y + .65, -.25, 1.5, high - .65, 1.5, worn(col, seed, i + 9), { taper: .62 }); }
    else drum(far, o);
    const rim = square ? .47 : .5;
    if (square) far.box(u, y + high, -.25, rim * 2 + .16, .16, rim * 2 + .16, tint(col, .95), { bottom: true, top: SOOT });
    else hollow(far, { cx: u, cz: -.25, y: y + high, r: rim, rim: .16, deep: .35, sides: 10, col });
    // the fire mouth at the foot, with a lintel
    const z = square ? .575 : .7;
    near.box(u, y, z - .1, .5, .55, .16, SOOT);
    near.box(u, y + .55, z - .08, .78, .16, .26, tint(col, 1.05), { bottom: true });
    block(out, at, u, -.25, .9, y + high - at.ground(u, -.25));
    yield;
  }
  steps(near, 1.2, at.ground(0, d / 2 + .8), y, d / 2 - .1, col, { rise: .2 });
  for (const u of [-5, -3, -1, 1, 3, 5]) for (const v of [-1.2, 1.2]) block(out, at, u, v, 1, y - at.ground(u, v));
}

function* platform({ far, near, out, at, seed }) {
  const w = 7.4 + 1.6 * hash(seed, 2), d = w * (.85 + .2 * hash(seed, 3)), high = 2.7 + 1.2 * hash(seed, 4), cz = -.9, y = at.ground(0, 0) + high;
  const shifted = { ...at, ground: (u, v) => at.ground(u, v + cz) }, [x, z] = at.at(0, cz);
  far.at(x, at.y, z, at.yaw); near.at(x, at.y, z, at.yaw);
  const [a, b] = terrace(far, shifted, w, d, y, { rise: .5, size: .72, lean: .1, col: BASALT, seed, floor: tint(BASALT, .95) });
  yield;
  // low parapet round the top, open where the steps arrive
  const gate = .75, t = .5, h = .7, c = i => worn(BASALT, seed, 500 + i);
  far.box(0, y, -b + t / 2, a * 2, h, t, c(0));
  for (const e of [-1, 1]) {
    far.box(e * (a - t / 2), y, 0, t, h, b * 2 - t * 2, c(1 + e));
    far.box(e * (a + gate) / 2, y, b - t / 2, a - gate, h, t, c(4 + e));
  }
  // the hearth in the middle
  drum(near, { y0: y - .05, y1: y + .4, r0: .95, r1: .85, sides: 8, rise: .25, col: BASALT, seed });
  hollow(near, { y: y + .4, r: .85, rim: .25, deep: .25, sides: 8, col: BASALT });
  yield;
  // a flight of rough steps against the front
  const g = shifted.ground(0, d / 2 + 1.6), n = Math.round((y - g) / .3), rise = (y - g) / n, start = b - .1;
  for (let i = 0; i < n; i++) far.box(0, g - .5, start + (n - i - .5) * .27, 1.35, .5 + rise * (i + 1), .27, c(20 + i));
  for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) block(out, at, i * w / 3, cz + k * d / 3, w / 6, y + h - at.ground(i * w / 3, cz + k * d / 3));
  block(out, at, 0, cz + b + n * .1, .6, high * .6);
}

function* bigMound({ far, near, out, at, seed }) {
  const col = hash(seed, 2) < .4 ? DARK : GRANITE, tall = hash(seed, 5) < .35, r = tall ? 2.8 : 3.4 + .7 * hash(seed, 3), high = tall ? 3.8 : 2.6 + .8 * hash(seed, 4), g = at.ground(0, 0);
  const low = lowest(at, [[r, 0], [-r, 0], [0, r], [0, -r]]) - .4, y = g + high;
  home(far, at); home(near, at);
  drum(far, { y0: low, y1: y, r0: r + (y - low) * .14, r1: r, sides: 18, rise: .46, col, seed });
  hollow(far, { y, r, rim: .75, deep: .5, sides: 18, col, floor: [.33, .29, .24] });
  yield;
  drum(near, { y0: y - .55, y1: y - .05, r0: .9, r1: .8, sides: 8, rise: .25, col, seed: seed + 1 });
  hollow(near, { y: y - .05, r: .8, rim: .2, deep: .25, sides: 8, col });
  // steps up the front, then the ring wall that kept fire from the wood, broken down to a low line of stones
  const foot = at.ground(0, r + 1.8), n = Math.round((y - foot) / .28);
  for (let i = 0; i < n; i++) far.box(0, foot - .5, r - .25 + (n - i - .5) * .25, 1.2, .5 + (y - foot) * (i + 1) / n, .25, worn(col, seed, 600 + i));
  yield;
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * 2 * PI, u = Math.sin(a) * (r + 1.9), v = Math.cos(a) * (r + 1.9);
    if (abs(u) < 1.2 && v > 0) continue;
    const s = .3 + .16 * hash(seed, i, 7);
    near.rock(u, at.ground(u, v), v, s * 1.9, s * 1.2, s * 1.3, worn(col, seed, i + 50, .4), { seed: seed % 991 + i, rows: 2, sides: 5, sunk: .3 });
  }
  block(out, at, 0, 0, r * .86, high);
}

function* fallen({ far, near, out, at, env, seed }) {
  const r = 3.6 + .6 * hash(seed, 3), h = 1.5 + .5 * hash(seed, 4), col = hash(seed, 2) < .5 ? DARK : GRANITE;
  home(far, at); home(near, at);
  mound(far, at, { rx: r, h, col: grass(env, seed), flat: .35, full: .9, sides: 16 });
  yield;
  // what is left of the stone facing: an arc of two or three courses on the front
  const arc = Array.from({ length: 9 }, (_, i) => { const a = -1.25 + i * .31; return [Math.sin(a) * (r + .25), Math.cos(a) * (r + .25)]; }), R = run(at, arc);
  const top = s => .55 + 1.1 * min(1, (s + .6) / 2, (R.length - s + .6) / 2) * (.6 + .5 * hash(seed, floor(s / 1.1), 6));
  face(far, R, { top, rise: .38, size: .62, col, seed, lean: q => q * .2 });
  yield;
  rubble(near, at, 0, r + .5, 16, r * .9, col, seed, .3);
  block(out, at, 0, 0, r * .75, h);
}

export function* make(site) {
  yield* ({ five, platform, mound: bigMound, fallen })[formOf(site.name, site.seed)](site);
}
