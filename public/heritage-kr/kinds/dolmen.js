// Dolmens (goindol, jiseongmyo). Three common types: the northern table, a wide thin capstone high on two parallel slabs; the southern go board, a thick
// capstone on low boulders; and the capstone that lies on the ground over its grave. On Jeju upright slabs stand all round under the capstone.
// Documented: the name. Typical: tables on Ganghwa and in the north of Gyeonggi, go boards and capstones in the south; so the name of the place and
// a hash choose the type. The giant of Gusan-dong is as long as the open ground allows, not its true ten metres. Other sizes are estimates.
import { hash, mix, tint } from '../../nature/kit.js';
import { BASALT, DARK, GRANITE, PALE } from '../stone.js';
import { boulder, lowRim, stone } from '../parts/crag.js';
const { PI, cos, max, min, sin } = Math;

export const foot = ({ name = '' }) => many(name) ? [5.6, 4.4] : [4, 3];
const many = name => /(군$|군\s|묘군|돌군)/.test(name);

/** form: 'table', 'board', 'cap', 'ring' or 'giant'; many: a cemetery of several. */
export function plan(name = '', seed = 1) {
  const q = i => hash(seed, i, 280), north = /(강화|연천|파주|포천|양주|학곡리)/.test(name), jeju = /(제주|광령|도련|용담|동일리|가시리|창천리|외도|하귀|삼양)/.test(name);
  const form = /구산동/.test(name) ? 'giant' : jeju ? 'ring' : q(1) < (north ? .85 : /고인돌/.test(name) ? .3 : .06) ? 'table' : q(2) < .62 ? 'board' : 'cap';
  return { form, many: many(name), size: .8 + .4 * q(3), col: jeju ? tint(BASALT, 1.25) : [GRANITE, PALE, mix(GRANITE, DARK, .6)][q(4) * 3 | 0] };
}

/** Capstone whose underside lies at y: half sizes a, b, thickness t. */
function capstone(S, u, v, y, a, b, t, col, seed, flat = false) {
  const tilt = [.07 * (hash(seed, 1, 281) - .5), .08 * (hash(seed, 2, 281) - .5)], k = flat ? .93 : .74;
  const rows = [[y, a * .82, b * .82, u, v], [y + t * (flat ? .3 : .22), a, b, u, v], [y + t * (flat ? .75 : .68), a * (flat ? 1 : .96), b * .97, u, v], [y + t, a * k, b * k, u, v]];
  stone(S, rows, { n: 11, rough: .2, pow: 2.8, seed, col, moss: 0, tilt, ends: 'both' });
}

function table({ far, at }, u, v, k, col, seed) {
  const h = 1.75 * k, a = 2.35 * k, b = 1.75 * k, gap = .78 * k, y = max(at.ground(u, v), at.ground(u - gap, v), at.ground(u + gap, v)) + h;
  for (const e of [-1, 1]) {
    const x = u + e * gap, low = lowRim(at, x, v, 1.1 * k) - .4, lean = e * .06 * h;
    stone(far, [[low, .2 * k, 1.15 * k, x + lean, v], [y - h * .5, .21 * k, 1.12 * k, x + lean * .4, v], [y + .09 * k, .17 * k, 1 * k, x, v]], { n: 10, rough: .1, pow: 5, seed: seed + e, col, moss: .4 });
  }
  if (hash(seed, 3, 281) < .5) stone(far, [[lowRim(at, u, v - k, .6) - .4, .55 * k, .13 * k, u, v - .95 * k], [y - h * .25, .5 * k, .12 * k, u, v - .95 * k]], { n: 8, rough: .15, pow: 5, seed: seed + 4, col, moss: .4 });
  capstone(far, u, v, y, a, b, .5 * k, col, seed, true);
  return y + .5 * k;
}

function board({ far, at }, u, v, k, col, seed) {
  const a = (1.5 + .5 * hash(seed, 4, 281)) * k, b = a * (.62 + .2 * hash(seed, 5, 281)), t = (.75 + .5 * hash(seed, 6, 281)) * k, n = k > .7 ? 5 : 4, spots = [];
  for (let i = 0; i < n; i++) { const f = i / n * 2 * PI + .6; spots.push([u + sin(f) * a * .58, v + cos(f) * b * .58]); }
  const y = max(at.ground(u, v), ...spots.map(s => at.ground(...s))) + (.2 + .16 * hash(seed, 7, 281)) * k;
  spots.forEach(([x, z], i) => { const r = (.36 + .12 * hash(seed, i, 282)) * k; stone(far, [[lowRim(at, x, z, r) - .3, r, r, x, z], [y - .1 * k, r * 1.05, r, x, z], [y + .16 * k, r * .7, r * .7, x, z]], { n: 7, seed: seed + i, col: tint(col, .92), moss: .5 }); });
  capstone(far, u, v, y, a, b, t, col, seed);
  return y + t;
}

function cap({ far, near, at }, u, v, k, col, seed) {
  const a = (1.4 + .5 * hash(seed, 4, 281)) * k, b = a * .72, t = (.7 + .35 * hash(seed, 6, 281)) * k;
  boulder(far, at, u, v, a, t, b, col, seed, { n: 10, rough: .22, pow: 2.8 });
  if (k > .7) for (let i = 0; i < 7; i++) { const f = i / 7 * 2 * PI; boulder(near, at, u + sin(f) * a * 1.12, v + cos(f) * b * 1.2, .24, .16, .2, tint(col, .9), seed + i, { n: 6 }); }
  return at.ground(u, v) + t;
}

function ring({ far, at }, u, v, k, col, seed) {
  const a = 1.55 * k, b = 1.2 * k, n = k > .7 ? 9 : 6, at0 = i => { const f = i / n * 2 * PI + .3; return [u + sin(f) * a * .7, v + cos(f) * b * .7, f]; };
  const y = max(...Array.from({ length: n }, (_, i) => at.ground(...at0(i)))) + .5 * k;
  for (let i = 0; i < n; i++) { const [x, z, f] = at0(i), r = .42 * k, d = .1 + .4 * Math.abs(cos(f)); stone(far, [[lowRim(at, x, z, r) - .3, r * (.45 + d), r * (.95 - d), x, z], [y + .1 * k, r * (.4 + d), r * (.88 - d), x, z]], { n: 7, rough: .12, pow: 4, seed: seed + i, col: tint(col, .94) }); }
  capstone(far, u, v, y, a, b, .55 * k, col, seed);
  return y + .55 * k;
}

function giant({ far, near, at }, u, v, k, col, seed) {
  const t = 2.2, g = at.ground(u, v), low = lowRim(at, u, v, 2.6) - .4;
  stone(far, [[low, 2.5, 1.35, u, v], [g + .5, 2.85, 1.6, u, v], [g + t * .8, 2.7, 1.5, u, v], [g + t, 2.1, 1.1, u, v]], { n: 13, rough: .13, pow: 3.2, seed, col, moss: .3 });
  for (let i = 0; i < 12; i++) { const f = i / 12 * 2 * PI; boulder(near, at, u + sin(f) * 2.8, v + cos(f) * 1.85, .3, .15, .25, tint(col, .9), seed + i, { n: 6 }); }
  return g + t;
}

const FORMS = { table, board, cap, ring, giant };

export function* make({ far, near, out, at, seed, name }) {
  const p = plan(name, seed), o = { far, near, at };
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  if (!p.many) {
    const top = FORMS[p.form](o, 0, 0, p.form === 'giant' ? 1 : p.size, p.col, seed), r = p.form === 'giant' ? 1.4 : 1.05 * p.size;
    for (const e of [-1, 1]) out.solid(...at.at(e * r * .75, 0), r, at.y + top);
    return;
  }
  for (let i = 0; i < 6; i++) { // a cemetery: the largest in front of the middle, no two alike
    const u = (i % 3 - 1) * 2 + .5 * (hash(seed, i, 283) - .5), v = (i < 3 ? 1.05 : -1.15) + .4 * (hash(seed, i, 284) - .5), k = i === 1 ? .62 : .36 + .16 * hash(seed, i, 285);
    const form = i === 1 && p.form !== 'giant' ? p.form : p.form === 'ring' ? 'ring' : hash(seed, i, 286) < .5 ? 'board' : 'cap', top = FORMS[form](o, u, v, k, p.col, seed + i * 11);
    out.solid(...at.at(u, v), min(.95, 1.5 * k), at.y + top);
    yield;
  }
}
