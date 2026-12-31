// Things that stand about in the streets of the fabric market and the shoe arcade: loaded motorbikes, bolts of cloth, sacks, cartons, parasols, awnings.
// All go into the one mesh of their part (dongdaemun-art.js builder). Sizes from the road view of June 2026 by eye, no brand of any vehicle.
import { shade } from './dongdaemun-art.js';
import { BIKE } from './dongdaemun-bike.js';
const { sin, cos, max, round, floor } = Math, TAU = Math.PI * 2;
export const CARTON = ['#b08a5c', '#a57f52', '#bd9a6c', '#c9a678'], CLOTHS = ['#a2513a', '#e9e0c9', '#27324f', '#7d8a5c', '#d9d6cf', '#b23a55', '#5a5148', '#93a7b8', '#d9b45a', '#3f6f5a'];
export const pick = (r, a) => a[floor(r() * a.length)];
/** Awning of w metres, from y at the wall to R metres out, sagging between its arms, with a waving hem. cloth: awn0 green, awn1 pink, awn2 thin lines, awn3 black, awn5 teal stripes, or a colour for plain cloth */
export function awning(B, x, w, y, R, cloth, fall = .3, hem = .24) {
  const plain = cloth[0] === '#', n = plain ? 'awn4' : cloth, hex = plain ? cloth : cloth === 'awn5' ? '#a3c8ff' : '#ffffff', lip = y - fall * R, m = max(1, round(w / 1.2)), e = w / m, N = 4, q = t => [y + (lip - y) * t - sin(t * Math.PI) * .05 * R, .08 + (R - .08) * t];
  for (let k = 0; k < m; k++) {
    const l = x - w / 2 + e * k, r = l + e; for (let i = 0; i < N; i++) { const [ya, za] = q(i / N), [yb, zb] = q((i + 1) / N); B.quad([l, yb, zb], [r, yb, zb], [r, ya, za], [l, ya, za], hex, B.pic(n, 0, 1 - (i + 1) / N, 1, 1 - i / N)); }
    for (let i = 0; i < 3; i++) { const a = l + e * i / 3, b = a + e / 3, z = v => R + .015 + .02 * sin(v * 7), d = v => hem * (.92 + .08 * sin(v * 9)); B.quad([a, lip - d(a), z(a)], [b, lip - d(b), z(b)], [b, lip, R + .012], [a, lip, R + .012], shade(hex, .9), B.pic(n, i / 3, .02, (i + 1) / 3, .16)); }
  }
  B.box(x, lip - .02, R - .01, w, .045, .04, '#d9dbda', { sides: 'fut' }); B.box(x, y - .02, .06, w, .09, .1, '#c9cbca', { sides: 'fut' });
  for (const s of [-1, 1]) { B.quad([x + s * w / 2, lip, R], [x + s * w / 2, lip - .02, R], [x + s * w / 2, y - .22, .08], [x + s * w / 2, y, .08], plain ? shade(hex, .8) : '#6f7f78'); B.rod([x + s * (w / 2 - .06), lip - .03, R - .03], [x + s * (w / 2 - .06), y - .42, .06], .012, .012, 4, '#b4b8ba'); }
}
/** the outer unit of an air conditioner on its bracket */
export function outdoor(B, x, y, z = .28) { B.box(x, y, z, .8, .55, .3, '#dcdcd6', { sides: 'flrtu' }); for (let k = 0; k < 8; k += 2) { const p = i => [x - .12 + cos(i / 8 * TAU) * .2, y + .28 + sin(i / 8 * TAU) * .2, z + .155]; B.quad([x - .12, y + .28, z + .155], p(k), p(k + 1), p(k + 2), '#6a6d6e'); } }
/** a pile of cartons with tape and labels; hex: plain boxes of these colours instead */
export function cartons(B, r, x, z, n, hex, w = .5) { let y = 0; for (let k = 0; k < n; k++) { const h = .24 + r() * .14, a = w * (.8 + r() * .3), c = '#ae8354'; B.box(x + (r() - .5) * .08, y, z + (r() - .5) * .08, a, h, a * .8, hex ? pick(r, hex) : c, { sides: 'lrt' }); const zz = z + a * .4 + .045; if (hex) B.box(x, y, zz - .05, a, h, .02, pick(r, hex), { sides: 'f' }); else B.face(x, y, zz, a, h, '#ffffff', B.pic('box1')).quad([x - a / 2, y, zz], [x - a / 2, y, zz - .09], [x - a / 2, y + h, zz - .09], [x - a / 2, y + h, zz], shade(c, .9)).quad([x + a / 2, y, zz - .09], [x + a / 2, y, zz], [x + a / 2, y + h, zz], [x + a / 2, y + h, zz - .09], shade(c, .9)).quad([x - a / 2, y + h, zz], [x + a / 2, y + h, zz], [x + a / 2, y + h, zz - .09], [x - a / 2, y + h, zz - .09], c); y += h; } return y; }
/** a bolt of cloth in a thin bag, leaning (lean metres to the wall) or lying */
export function bolt(B, x, z, h, lean, hex, rr = .09) { B.rod([x, .02, z], [x + lean * .2, h, z - lean], rr, rr, 6, hex, shade(hex, 1.15)); B.rod([x + lean * .2, h - .02, z - lean], [x + lean * .21, h + .05, z - lean * 1.02], .022, .022, 5, '#c9b28a', '#c9b28a'); }
export function sack(B, x, z, r, h, hex = '#e4e2da') { const n = 8, R = [[0, .8], [.25, 1.05], [.7, 1], [.92, .62], [1, .2]]; for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) { const q = (a, b) => [x + cos(a / n * TAU) * R[b][1] * r * (1 + .07 * sin(a * 2.4 + b)), R[b][0] * h, z + sin(a / n * TAU) * R[b][1] * r]; B.quad(q(k + 1, j), q(k, j), q(k, j + 1), q(k + 1, j + 1), (k + j) & 1 ? hex : shade(hex, .94)); } }
export function parasol(B, x, z, hexes, h = 2.3, r = 1.25) { B.rod([x, 0, z], [x, h, z], .022, .022, 5, '#d8d8d4'); B.rod([x, 0, z], [x, .1, z], .24, .2, 8, '#6f7274', '#7d8082'); const n = 8; for (let k = 0; k < n; k++) { const p = (i, q, y) => [x + cos(i / n * TAU) * q, y, z + sin(i / n * TAU) * q]; B.quad(p(k + 1, r, h - .42), p(k, r, h - .42), p(k, r * .5, h - .12), p(k + 1, r * .5, h - .12), hexes[k % hexes.length]).quad(p(k + 1, r * .5, h - .12), p(k, r * .5, h - .12), [x, h, z], [x, h, z], hexes[k % hexes.length]).quad(p(k + 1, r, h - .6), p(k, r, h - .6), p(k, r, h - .42), p(k + 1, r, h - .42), shade(hexes[k % hexes.length], .88)); } }
export function stool(B, x, z, hex = '#2f6fb0', h = .36) { B.rod([x, 0, z], [x, h, z], .17, .13, 7, hex, shade(hex, 1.1)); }
/** Every fifth merchant sits, on a stool that is there; the others stay on their feet */
export function seats(B, folk) { let n = 0; for (const f of folk) if (!f.guest) { if (n++ % 5 === 2) { f.seat = .4; f.work = undefined; B.at(f.x, f.y, f.z, f.yaw).part('both'); stool(B, 0, -.04, ['#2f6fb0', '#c23b34', '#e8e6de'][n % 3], .39); } else f.work = (f.work || ['shelve', 'shelve', null, 'call']).filter(w => w !== 'sit'); } }
/** A delivery motorbike 1.9 m long, front towards +z of the last at(), with a rack over the back wheel and what it carries */
export function bike(B, r, x, z) {
  const hex = pick(r, ['#b23a34', '#26292d', '#d9dadb', '#27466f', '#3a3d41', '#7a2f2a']), steel = '#8f9497', { p, i, k: K, c } = BIKE, at = n => [x + (p[n * 3] - 128) / 200, p[n * 3 + 1] / 200, z + (p[n * 3 + 2] - 250) / 200];
  for (let n = 0; n < K.length; n++) { const q = c[K[n]]; B.tri(at(i[n * 3]), at(i[n * 3 + 1]), at(i[n * 3 + 2]), q === '#fff' ? hex : '#' + q[1] + q[1] + q[2] + q[2] + q[3] + q[3]); }
  // rack: a steel frame over the seat back, as the porters of the market weld on
  const t = .82, l = .78, zc = z - .62; for (const s of [-.24, .24]) B.rod([x + s, t, zc - l / 2], [x + s, t, zc + l / 2], .012, .012, 4, steel).rod([x + s, .36, zc + .1], [x + s, t, zc - .1], .01, .01, 3, steel); B.box(x, t, zc, .54, .02, l, '#6d7275', { sides: 'tu' });
  const k = r(); if (k < .4) { for (let i = 0, n = 2 + floor(r() * 4); i < n; i++) { const h = pick(r, CLOTHS), y = t + .1 + (i > 2 ? .17 : 0), xx = x - .18 + (i % 3) * .18; B.rod([xx, y, zc - .62], [xx, y, zc + .5], .085, .085, 6, h, shade(h, 1.15)); } }
  else if (k < .62) { let y = t; const h = pick(r, ['#2f6fb0', '#e8e4d8', '#d9d6cf', '#4a8f7a']); B.box(x, y + .02, zc, .62, .5, .72, h, { sides: 'flrtb' }); }
  else if (k < .82) { let y = t + .02; for (let i = 0; i < 2 + r() * 2; i++) { const h = .26 + r() * .1; B.box(x + (r() - .5) * .06, y, zc, .52, h, .5, pick(r, CARTON), { sides: 'flrtb', front: B.pic('box1') }); y += h; } }
  else { B.quad([x - .27, t, zc + l / 2], [x + .27, t, zc + l / 2], [x + .27, t + .45, zc + l / 2], [x - .27, t + .45, zc + l / 2], '#5a5f62'); }
}
