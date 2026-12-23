// Seoraksan Gwongeumseong cable car: lower station beside the Sogongwon path, with one cabin docked and one climbing.
// Model +Z is the entrance (north), +X is west. Tiled front range, open roof deck behind it, and the white flat-roofed
// boarding hall at the south-west corner from which the line leaves toward -Z.
import { C, Kit, glazing, hash, isMain, letters, mul } from './gen-yangyang-naksansa-uisangdae.mjs';

if (isMain(import.meta.url)) {
  const k = new Kit(1971), W = 12, D = 12, steel = [.42, .43, .44], dark = [.1, .11, .12], white = [.72, .71, .67], roofC = [.12, .15, .14], F2 = 4.6, F3 = 8.6;
  // Ground storey in split granite
  const S = [[-W, D], [W, D], [W, -D], [-W, -D]];
  k.ashlar(S[0], [-5.2, D], -2, F2 - .3, { rows: 9, len: .95, col: C.rock, rough: .03 }); k.ashlar([5.2, D], S[1], -2, F2 - .3, { rows: 9, len: .95, col: C.rock, rough: .03 });
  const HX = 5.65, HW = 7.85, HZ0 = -22.4, HZ1 = -4.7, EZ = -16.5, wallS = { len: 1.25, col: C.rock, rough: .03 };
  k.ashlar(S[1], [W, HZ1], -5, F2 - .3, { rows: 10, ...wallS }); k.ashlar([-W, EZ], S[0], -5, F2 - .3, { rows: 10, ...wallS });
  k.ashlar([HX - HW, EZ], [-W, EZ], -6, F2 - .3, { rows: 8, len: 1.7, col: mul(C.stone, .85), rough: .01 });
  k.ashlar([HX + HW, HZ1], [HX + HW, HZ0], -6, 3, { rows: 8, ...wallS }); k.ashlar([HX + HW, HZ0], [HX - HW, HZ0], -6.5, 2.9, { rows: 8, len: 1.7, col: mul(C.stone, .85), rough: .01 }); k.ashlar([HX - HW, HZ0], [HX - HW, EZ], -6.5, 3, { rows: 8, ...wallS });
  // Recessed entrance with ticket windows
  k.box(-5.2, 5.2, -1.2, .12, 8.6, D + 2.4, C.stone, { skip: 'b' }); k.steps(-5.2, 5.2, D + 2.42, .12, -.55, 4, { tread: .36, cheek: .35 });
  k.face([[-5.2, .12, 8.6], [5.2, .12, 8.6], [5.2, F2 - .3, 8.6], [-5.2, F2 - .3, 8.6]], white); for (const s of [-1, 1]) k.face(s > 0 ? [[5.2, .12, 8.6], [5.2, .12, D], [5.2, F2 - .3, D], [5.2, F2 - .3, 8.6]].reverse() : [[-5.2, .12, 8.6], [-5.2, .12, D], [-5.2, F2 - .3, D], [-5.2, F2 - .3, 8.6]], mul(white, .8));
  k.face([[-5.2, F2 - .32, D], [5.2, F2 - .32, D], [5.2, F2 - .32, 8.6], [-5.2, F2 - .32, 8.6]].reverse(), mul(white, .6), { n: [0, -1, 0] });
  glazing(k, -1.8, 1.8, .14, 3.1, 8.64, 4, 2); for (const s of [-1, 1]) { glazing(k, s > 0 ? 2.4 : -4.8, s > 0 ? 4.8 : -2.4, 1.15, 2.5, 8.64, 2, 1); k.box(s > 0 ? 2.3 : -4.9, s > 0 ? 4.9 : -2.3, 1, 1.13, 8.6, 9.05, C.woodOld, { skip: '' }); }
  for (const x of [-3.4, 0, 3.4]) k.lantern(x, F2 - .45, 10.4, .9);
  for (const x of [-5, -1.75, 1.75, 5]) k.box(x - .24, x + .24, .12, F2 - .3, D - .4, D + .08, C.stone, { lo: .8, skip: 'bt' });
  // Queue rails
  for (const x of [-2.6, -.9, .9, 2.6]) { k.tube([[x, 1, D - .3], [x, 1, D + 2.1]], .035, 5, steel); for (const z of [D - .2, D + 2]) k.box(x - .03, x + .03, .12, 1, z - .03, z + .03, steel, { skip: 'bt' }); }
  // Upper storeys: terrace cafe with a glazed front, pale walls
  k.box(-W - .5, W + .5, F2 - .3, F2, HZ1, D + 1.6, mul(C.stone, 1.05), { lo: .8, skip: '' });
  const wall = (y0, y1, x, z0, z1) => { k.box(-x, x, y0, y1, z0, z1, white, { lo: .92, hi: .75, skip: 'btn' }); };
  wall(F2, F3, W - .4, HZ1, D - .9); wall(F3, F3 + 1.6, W - .4, 5.6, D - .9);
  k.box(-W + .4, HX - HW, F2 - .3, F3, EZ, HZ1, white, { lo: .92, hi: .85, skip: 'btsw' });
  // Paved roof deck: light stone on the east wing, darker boards in the middle, with a parapet rail
  k.box(-W, HX - HW, F3, F3 + .14, EZ - .1, 5.6, mul(C.stone, 1.35), { skip: 'b' }); k.box(HX - HW, W, F3, F3 + .14, HZ1, 5.6, [.13, .125, .1], { skip: 'b' }); k.box(HX - HW - .15, HX - HW + .15, F3 + .14, F3 + .45, HZ1, 5.6, white, { skip: 'b' });
  for (const [x0, z0, x1, z1] of [[-W + .1, 5.6, -W + .1, EZ], [-W + .1, EZ, HX - HW, EZ], [W - .1, 5.6, W - .1, HZ1]]) { k.tube([[x0, F3 + 1.2, z0], [x1, F3 + 1.2, z1]], .04, 4, steel, { cap: false }); const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; k.box(x - .03, x + .03, F3 + .1, F3 + 1.2, z - .03, z + .03, steel, { skip: 'bt' }); } }
  glazing(k, -10.6, 10.6, F2 + .12, F3 - .9, D - .86, 14, 2, { seed: 4 }); glazing(k, -10.6, 10.6, F3 + .1, F3 + 1.35, D - .86, 14, 1, { seed: 5, lit: .7 }); k.box(-W + .3, W - .3, F3 - .55, F3 - .2, D - .95, D - .7, C.woodOld, { skip: 'n' });
  for (const s of [-1, 1]) k.at(0, 0, 0, s * Math.PI / 2, () => { for (const [a, b] of [[-9.6, -5.2], [-4.4, 0], [.8, 5.2]]) { const u = s > 0 ? [-b, -a] : [a, b], c = s > 0 ? [Math.min(u[0], u[1]), Math.max(u[0], u[1])] : u; glazing(k, c[0], c[1], F2 + .9, F3 - 1, W - .36, 4, 1, { seed: a }); if (a > 0) glazing(k, s > 0 ? -10.6 : 6.2, s > 0 ? -6.2 : 10.6, F3 + .2, F3 + 1.2, W - .36, 4, 1, { seed: b, lit: .5 }); } });
  // Terrace rail and tables
  k.tube([[-W - .4, F2 + 1.1, D + 1.5], [W + .4, F2 + 1.1, D + 1.5]], .04, 5, steel); for (let i = 0; i <= 16; i++) { const x = -W - .4 + i * (2 * W + .8) / 16; k.box(x - .03, x + .03, F2, F2 + 1.1, D + 1.47, D + 1.53, steel, { skip: 'b' }); if (i < 16) k.face([[x + .08, F2 + .12, D + 1.5], [x + 1.44, F2 + .12, D + 1.5], [x + 1.44, F2 + .98, D + 1.5], [x + .08, F2 + .98, D + 1.5]], [.2, .27, .28]); }
  // Broad metal hip roof with standing seams, stepped over the boarding hall
  const seamRoof = (x, z0, z1, y, h, inset) => { const zc = (z0 + z1) / 2, r = [[-x + inset, zc], [x - inset, zc]]; const P = [[-x, z1], [x, z1], [x, z0], [-x, z0]].map(([a, b]) => [a, y, b]), T = r.map(([a, b]) => [a, y + h, b]); k.face([P[0], P[1], T[1], T[0]], roofC); k.face([P[2], P[3], T[0], T[1]], mul(roofC, .9)); k.face([P[1], P[2], T[1]], mul(roofC, 1.05)); k.face([P[3], P[0], T[0]], mul(roofC, 1.05));
    const n = Math.round(2 * x / .95); for (let i = 1; i < n; i++) { const u = -x + 2 * x * i / n, t = Math.min(1, (x - Math.abs(u)) / inset); for (const [z, q] of [[z1, 1], [z0, -1]]) k.beam([u, y + .04, z], [u, y + h * t + .04, z + (zc - z) * t], .06, .09, mul(roofC, 1.5), { end: false, flat: false }); void z0; }
    k.box(-x, x, y - .38, y, z0, z1, mul(roofC, 1.35), { lo: .7, skip: 't' }); k.box(-x + inset - .1, x - inset + .1, y + h - .05, y + h + .18, zc - .18, zc + .18, mul(roofC, 1.6), { skip: 'b' }); for (const [p, q] of [[P[0], T[0]], [P[1], T[1]], [P[2], T[1]], [P[3], T[0]]]) k.beam(p, q, .2, .16, mul(roofC, 1.6), { top: true }); };
  seamRoof(W + .9, 5, D + 1, F3 + 2, 1.7, 1.2);
  // Boarding hall at the back: open portal, steel frame, platform and guide rails
  const B0 = -13.5, B1 = 4.2, PY = 3.4, T = 10.2, slope = d => .3 * d + .00022 * d * d, HOOK = 9.2, tx = 4.1, line = (x, d) => [x, HOOK + slope(d), -10.5 - d];
  k.at(HX, 0, -8.9, 0, () => {
  k.box(-7.85, 7.85, PY - .5, PY, -8.6, B1 + .6, C.stone, { lo: .7, skip: '' });
  for (const s of [-1, 1]) { k.box(s * 7.85 - .15, s * 7.85 + .15, F2 - .3, T, B0, B1, white, { lo: .85, skip: 'b' }); for (const z of [B0 + .2, B0 + 3.4, B0 + 8]) k.box(s * 7.9 - .2, s * 7.9 + .2, PY, T, z - .2, z + .2, steel, { skip: 'b' }); for (let i = 0; i < 3; i++) k.beam([s * 7.9, PY + i * 2.2, B0 + .3], [s * 7.9, PY + (i + 1) * 2.2, B0 + 3.3], .1, .1, steel, { end: false }); }
  k.box(-HW - .2, HW + .2, T, T + .5, B0 - .4, B1 + .3, mul(C.white, 1.1), { lo: .7, skip: '' }); k.box(-7.85, 7.85, T - .9, T - .4, B0, B0 + .3, steel, { lo: .8, skip: '' });
  k.face([[-8, PY, B1 + .3], [8, PY, B1 + .3], [8, T, B1 + .3], [-8, T, B1 + .3]].reverse(), mul(white, .55)); k.at(0, 0, 0, Math.PI, () => { glazing(k, -6.8, 6.8, PY + .1, PY + 2.9, -B1 - .22, 8, 1, { seed: 8 }); letters(k, '타는곳', 0, PY + 3.7, -B1 - .2, .8, C.white); });
  k.box(-.9, .9, PY, PY + 1.05, B0 + .3, -8.6, steel, { skip: 'b' });
  // Track, haul and counterweight gear
  for (const s of [-1, 1]) {
    for (const o of [-.35, .35]) k.tube(Array.from({ length: 11 }, (_, i) => line(s * tx + o, i * 23)), .045, 4, dark, { cap: false }); k.tube(Array.from({ length: 11 }, (_, i) => { const p = line(s * tx, i * 23); return [p[0], p[1] - .7, p[2]]; }), .03, 3, dark, { cap: false });
    k.tube([[s * tx - .5, HOOK, -10.5], [s * tx + .5, HOOK, -10.5]], .8, 14, steel); k.tube([[s * tx - .55, HOOK, -10.5], [s * tx + .55, HOOK, -10.5]], .3, 10, dark); k.box(s * tx - .75, s * tx + .75, HOOK + .4, T, -11, -10, dark, { skip: 't' });
  }
  // 50 person cabin hung from a carriage. o: floor centre
  const cabin = (x, y, z, hang) => k.at(x, y, z, 0, () => {
    const a = 1.55, b = 2.45, h = 2.5, body = [.72, .33, .02];
    k.box(-a, a, 0, .85, -b, b, body, { lo: .8, skip: '' }); k.box(-a - .03, a + .03, .85, .97, -b - .03, b + .03, white, { skip: '' }); k.box(-a, a, h - .3, h, -b, b, dark, { skip: '' }); k.box(-a + .3, a - .3, h, h + .18, -b + .4, b - .4, steel, { skip: 'b' }); k.box(-a + .1, a - .1, -.16, 0, -b + .2, b - .2, dark, { skip: 't' });
    for (const [ry, w, d, n] of [[0, a, b, 2], [Math.PI, a, b, 2], [Math.PI / 2, b, a, 4], [-Math.PI / 2, b, a, 4]]) k.at(0, 0, 0, ry, () => glazing(k, -w + .06, w - .06, .97, h - .3, d - .03, n, 1, { frame: dark, bar: .1, depth: .05, glass: [.09, .14, .16], seed: ry }));
    for (const s of [-1, 1]) { k.box(-.95 * 0 + s * a - .03, s * a + .03, .05, h - .35, -.05, .05, dark, { skip: '' }); k.beam([0, h + .1, s * 1.1], [0, h + hang * .55, 0], .14, .2, dark); }
    k.box(-.13, .13, h + hang * .5, h + hang, -.16, .16, dark, { skip: '' }); k.box(-.55, .55, h + hang - .1, h + hang + .14, -1.7, 1.7, steel, { skip: '' }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.tube([[s * .3, h + hang + .16, -1.35 + i * .9], [s * .42, h + hang + .16, -1.35 + i * .9]], .2, 8, dark);
  });
  { const p = line(-tx, 1.2); cabin(-tx, p[1] - 2.5 - 3.1, p[2] - .2, 3); const d = 96, q = line(tx, d); cabin(tx, q[1] - 2.5 - 3.6, q[2], 3.5); }
  });
  // Sign on the front edge and planting
  k.box(-5.4, 5.4, F2 + .12, F2 + 1.02, D + 1.56, D + 1.66, [.02, .09, .13], { skip: 'b' }); letters(k, '케이블카 매표소', 0, F2 + .24, D + 1.68, .66, C.white);
  for (const [x, z] of [[-9.6, D + 1.4], [9.6, D + 1.4]]) { k.box(x - 1.7, x + 1.7, -.9, .3, z - .6, z + .6, C.rock, { skip: 'b' }); for (let i = 0; i < 4; i++) k.foliage(x - 1.2 + i * .8, .32, z, .55, .5, i + x); }
  [[-15.6, 8, 11, 4], [17.2, 5, 12, 8]].forEach(([x, z, h, seed]) => k.pine(x, -.6, z, { h, lean: .8, dir: seed, r: .28, pads: 8, spread: 2.5, seed, sink: 2.5 }));
  void hash; console.log(k.count()); await k.save('cablecar-seoraksan-gwongeumseong');
}
