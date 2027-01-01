// Sokcho Sinheungsa: Geungnakbojeon on its carved terrace, the court halls, Bojeru, Sacheonwangmun
// and the plainer outer halls of the precinct, each at its surveyed roof position.
// Model axes: +Z is the approach side (east), the origin is the middle of the main court.
import { C, Kit, capWall, hash, isMain, mix, mul } from './gen-yangyang-naksansa-uisangdae.mjs';

const line = (n, w) => Array.from({ length: n + 1 }, (_, i) => (i - n / 2) * w);

export function rosette(k, x, y, z, r, col = mul(C.stone, 1.3), n = 6) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], P = (d, w, o) => [x + u[0] * r * d + v[0] * r * w, y + u[1] * r * d + v[1] * r * w, z + o]; k.face([P(.2, 0, .05), P(.65, -.28, .02), P(1, 0, .015), P(.65, .28, .02)], [mul(col, .7), col, mul(col, .8), col]); }
  k.box(x - r * .2, x + r * .2, y - r * .2, y + r * .2, z, z + .07, mul(col, 1.1), { skip: 'nb' });
}

if (isMain(import.meta.url)) {
  const k = new Kit(1770);
  // Shallow curved tile roof in broad bands, with lifted corners, soffit, gable ends and pale-footed ridges
  const tiled = (W, D, y, H, hip, col, a, b, plate) => {
    const tg = hip ? .45 : 0, hw = t => hip && t < tg ? W - (W - R) * t / tg : R, R = hip ? W - D * .5 : W, n = Math.max(6, Math.round(W / 2.7)), ts = hip ? [0, .45, 1] : [0, 1];
    const f = (t, e) => y + H * ((hip ? .62 : 1) * t + (hip ? .38 : 0) * t * t) + .42 * (1 - t) ** 2 * Math.max(0, Math.abs(e) - .5) ** 2 * 4;
    const P = (u, t, s) => [u * hw(t), f(t, u), s * D * (1 - t)], Q = (v, t, s) => [s * hw(t), f(t, v), v * D * (1 - t)];
    for (const s of [1, -1]) {
      const F = (q, c) => k.face(s > 0 ? q : [...q].reverse(), s > 0 ? c : [...c].reverse());
      for (let i = 0; i < n; i++) { const u = -1 + 2 * i / n, v = u + 2 / n, c = k.v(col, .16); for (let j = 0; j < ts.length - 1; j++) F([P(u, ts[j], s), P(v, ts[j], s), P(v, ts[j + 1], s), P(u, ts[j + 1], s)], [mul(c, .88), mul(c, 1.16), mul(c, 1.16), mul(c, .88)]); }
      for (let i = 0; i < 4; i++) { const u = -1 + i / 2, A = P(u, 0, s), B = P(u + .5, 0, s), d = q => [q[0], q[1] - .24, q[2]]; F([d(A), d(B), B, A], Array(4).fill(mul(C.ridge, 1.5))); F([[(u + .5) * a, plate, s * b], d(B), d(A), [u * a, plate, s * b]].reverse().map(q => q), Array(4).fill(C.redDark)); }
      if (hip) { for (let i = 0; i < 4; i++) { const u = 1 - i / 2, v = u - .5, c = k.v(col, .16); F([Q(u, 0, s), Q(v, 0, s), Q(v, tg, s), Q(u, tg, s)], [mul(c, .88), mul(c, 1.16), mul(c, 1.16), mul(c, .88)]); const A = Q(u, 0, s), B = Q(v, 0, s), d = q => [q[0], q[1] - .24, q[2]]; F([d(A), d(B), B, A], Array(4).fill(mul(C.ridge, 1.5))); } F([[s * a, plate, b], [s * a, plate, -b], Q(-1, 0, s), Q(1, 0, s)].reverse(), Array(4).fill(C.redDark)); }
      const g = s * (R - (hip ? .5 : 1.1)), z = D * (1 - tg); F([[g, hip ? f(tg, 0) - .1 : plate, hip ? z : b], [g, hip ? f(tg, 0) - .1 : plate, hip ? -z : -b], [g, f(tg + .02, 0) - .1, -z * .97], [g, f(1, 0) - .1, 0], [g, f(tg + .02, 0) - .1, z * .97]], Array(5).fill(hip ? C.redDark : C.plaster));
      for (const q of [1, -1]) k.ridge(hip ? [P(s, 1, q), P(s, .45, q), P(s, 0, q)] : [P(s, 1, q), P(s, .02, q)], .32, .3);
    }
    k.ridge([[-R, f(1, 0) + .05, 0], [R, f(1, 0) + .05, 0]], .42, .62);
  };
  const fine = k.roof.bind(k); let grand = true; k.roof = o => !grand ? tiled(o.W, o.D, o.y, o.H, o.gable !== 'matbae', C.tile, o.px, o.pz, o.plate) : fine(o);
  const leaf = k.leaf.bind(k); k.leaf = (...q) => { const e = k.eco; k.eco = !(grand && q[5]?.flower); leaf(...q); k.eco = e; };
  // Main court: gravel on a stone-faced terrace whose east side drops to Bojeru
  k.terrace(-32, 31, -9.6, 12.4, -4.2, 0, { rows: 2, len: 5, top: C.gravel });
  for (let i = 0; i < 8; i++) { const y = .04, a = 1.3 - .1 * hash(i, 1), z = -7.6 + i * 2.04; k.face([[-a, y, z + 1.86], [a, y, z + 1.86], [a, y, z], [-a, y, z]], k.v(C.stone, .12)); }
  // Carved terrace of the main hall
  const FY = 2.35, FZ = -9.9;
  k.terrace(-9.4, 9.4, -25.6, FZ, -2.6, FY, { rows: 3, len: 3, top: mul(C.stone, .95), kerb: .5, sides: 'sew' });
  k.box(-9.6, 9.6, FY - .32, FY - .16, FZ - .02, FZ + .16, mul(C.stone, 1.25), { skip: 'nb' }); k.box(-9.6, 9.6, 0, .24, FZ - .02, FZ + .2, mul(C.stone, 1.1), { skip: 'nb' });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (2.95 + i * 1.75); k.box(x - .76, x + .76, .42, 1.86, FZ + .03, FZ + .09, mul(C.stone, 1.08), { skip: 'nb' }); k.box(x - .66, x + .66, .52, 1.76, FZ + .09, FZ + .095, mul(C.stone, .72), { skip: 'nbtew' }); rosette(k, x, 1.14, FZ + .1, .5, mul(C.stone, 1.35), 6); }
  k.steps(-1.75, 1.75, FZ + .08, FY, 0, 9, { tread: .33, cheek: .42 });
  // curled stone newels at the foot and head of the stair
  for (const s of [-1, 1]) for (const [y, z, r] of [[.42, FZ + 3.2, .3], [FY + .34, FZ + .2, .27]]) { k.tube([[s * 1.96 - .2, y, z], [s * 1.96 + .2, y, z]], r, 6, mul(C.stone, 1.12)); k.tube([[s * 1.96 - .23, y, z], [s * 1.96 + .23, y, z]], r * .45, 4, mul(C.stone, .7)); }
  k.eco = true;
  k.at(0, FY, -17.7, 0, () => k.hall({ xs: [-6.4, -2.35, 2.35, 6.4], zs: [-4.4, -1.5, 1.5, 4.4], h: 3.75, post: .27, sides: { front: 'flower' }, tiers: 2, bk: 1.25, mid: 1, n: 8, leaves: (i, name) => name && name !== 'front' ? 2 : i === 1 ? 4 : 2, plaque: 2.3, roof: { W: 10.1, D: 7.75, y: 4.85, H: 3.75, R: 6.7, tg: .44, lift: .72, pitch: 1.06, rows: 3, plate: 5.15, step: 2.2, big: 1.15, seg: 8, rear: true } }));
  grand = false;
  // Plain hall seen mostly from a distance. w and d are the roof size; front is local +Z.
  const plain = (x, z, ry, w, d, y, bays, { h = 2.9, gable = 'paljak', rise = .25, tile = null, bury = 2.4, open = false } = {}) => k.at(x, y, z, ry, () => {
    const a = w / 2 - 1.5, b = d / 2 - 1.6, p = 2 * a / bays, t = .5, H = t + h;
    k.box(-a - .7, a + .7, -bury, t, -b - .8, b + .8, C.stone, { lo: .7, skip: 'b' });
    k.box(-a, a, t, H, -b, b, C.plaster, { lo: .85, skip: 'tb' });
    for (const s of [1, -1]) k.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      const R = (x0, x1, y0, y1, o, c, glow) => k.face([[x0, y0, b + o], [x1, y0, b + o], [x1, y1, b + o], [x0, y1, b + o]], c, { glow });
      R(-a, a, H - .3, H, .05, C.jade); for (let i = 0; i <= bays; i++) R(-a + i * p - .15, -a + i * p + .15, t, H, .07, C.red);
      for (let i = 0; i < bays; i++) { const l = -a + i * p + .2, m = l + p - .4; if (s > 0) { R(l, m, t + .1, t + 1, .03, open ? C.redDark : C.woodOld); R(l, m, t + 1.05, H - .45, .03, C.paper, true); R((l + m) / 2 - .06, (l + m) / 2 + .06, t + .1, H - .45, .05, C.woodOld); } else if (i % 3 === 1) R(l + .3, m - .3, t + 1.1, H - .7, .03, C.woodOld); }
    });
    k.box(-.9, .9, -.6, t * .5, b + .8, b + 1.3, C.stone, { skip: 'bn' });
    tiled(w / 2, d / 2, H + .1, d * rise, gable === 'paljak', tile || C.tile, a, b, H);
  });
  const SLATE = [.058, .07, .084], E = Math.PI / 2;
  plain(23.4, 2.2, -E, 22.4, 16.4, 0, 5); plain(-27, 6.6, E, 23, 25, 0, 5, { h: 3.2, rise: .17, bury: 3.4 });
  plain(26.5, -17.9, 0, 18.6, 9.6, 2.2, 5, { gable: 'matbae', bury: 3 }); plain(-16, -16.6, 0, 16, 9, 1.4, 5, { gable: 'matbae', tile: SLATE });
  plain(34, 33.5, Math.PI, 23.6, 12.4, -4.9, 7, { gable: 'matbae', bury: 3 });
  plain(1.5, 45.6, 0, 15.4, 9.4, -7.5, 3, { h: 3.2, tile: SLATE }); plain(19.4, 44.6, Math.PI, 12.6, 6.6, -7.4, 3, { gable: 'matbae' });
  // the great south hall with its row of eave stays, and the long quarters across the yard
  plain(-66.5, 11.3, 0, 42.6, 20.4, -.9, 9, { h: 4.6, rise: .24, tile: SLATE, bury: 5.5, open: true });
  for (let i = 0; i < 9; i++) { const u = -49.8 - i * 4.15; k.post(u, 22.6, [[-6, .3], [-4.2, .3], [-4.1, .2], [3.2, .2]], 5, C.wood); k.beam([u, 3.2, 22.8], [u, 3.6, 19.8], .3, .35, C.woodOld, { top: true }); }
  plain(-65.4, 56.8, Math.PI, 44.6, 11.4, -8.2, 9, { gable: 'matbae', bury: 3 });
  // Bojeru: seven bays by two, open below, doors above, plain gable roof
  const bx = line(7, 2.95), bz = [15.4, 19.2, 23], G = -3.05, F = -.85;
  k.terrace(-11.6, 11.6, 12.3, 24.6, -7.6, G, { rows: 2, len: 4.4, sides: 'sew' }); k.steps(-1.9, 1.9, 24.7, G, -5.2, 7, { tread: .36 });
  k.at(0, 0, 12.5, 0, () => k.steps(-1.3, 1.3, 0, 0, G, 9, { tread: .3, cheek: .3 }));
  for (const x of bx) for (const z of bz) { if (z === bz[1] && Math.abs(x) > 2) continue; k.box(x - .3, x + .3, G - .05, G + .3, z - .3, z + .3, C.stone, { skip: 'b' }); k.post(x, z, [[G + .28, .21, .8], [F, .19, .6]], 6, C.red); }
  k.box(-10.9, 10.9, F - .16, F + .04, 14.7, 23.7, C.wood, { lo: .6, skip: '' }); for (const z of [14.7, 23.7]) k.box(-10.95, 10.95, F - .28, F + .06, z - .07, z + .07, C.red, { lo: .7, skip: '' });
  k.at(0, F, 19.2, 0, () => k.hall({ xs: bx, zs: [-3.8, 0, 3.8], h: 2.6, post: .18, n: 7, base: false, tiers: 1, bk: .85, mid: 0, leaves: (i, name) => name === 'back' ? 1 : 2, plaque: 2.4, sides: { front: 'door', back: 'win', left: 'board', right: 'board' }, roof: { W: 12, D: 6, y: 3.15, H: 3.1, gable: 'matbae', lift: .35, pitch: 1.35, rows: 2, plate: 3.45, step: 2.4, dbl: false, seg: 8, big: 1.05 } }));
  // Sacheonwangmun: open middle bay, boarded side bays, flanking walls
  k.at(-22, -7.2, 49.3, 0, () => {
    k.terrace(-9.8, 9.8, -4, 4, -3, .35, { rows: 2, len: 4 }); for (const s of [0, Math.PI]) k.at(0, 0, 0, s, () => k.steps(-1.8, 1.8, 4.05, .35, -.4, 3, { cheek: 0, tread: .36 }));
    k.hall({ xs: [-8.6, -5.3, -2.1, 2.1, 5.3, 8.6], zs: [-2.6, 2.6], y: .35, h: 3.2, post: .2, n: 8, tiers: 1, bk: .95, mid: 0, plaque: 2.1, sides: { front: ['board', 'board', 'open', 'board', 'board'], back: ['board', 'board', 'open', 'board', 'board'], left: 'wall', right: 'wall' }, roof: { W: 10.6, D: 4.9, y: 4.15, H: 2.6, gable: 'matbae', lift: .35, pitch: 1.2, rows: 2, plate: 4.4, step: 2.1, dbl: false, seg: 6 } });
    for (const s of [-1, 1]) k.box(s * 2.15 - .06, s * 2.15 + .06, .35, 3.2, -2.5, 2.5, C.woodOld, { skip: 'tb' });
    capWall(k, [-16.5, .4], [-9.7, 0], .2, 1.9, { buried: 3, rows: 2, len: 1.8, pitch: 1.3 }); capWall(k, [9.7, 0], [16.5, .4], -.2, 1.5, { buried: 3, rows: 2, len: 1.8, pitch: 1.3 });
  });
  // Stone lanterns and a low pagoda-free court, as seen from the stair
  for (const s of [-1, 1]) k.at(s * 4.6, 0, -4.8, 0, () => { k.box(-.42, .42, 0, .22, -.42, .42, C.stone, { skip: 'b' }); k.post(0, 0, [[.22, .3], [.36, .16], [1.15, .14], [1.3, .3, 1.1]], 6, C.stone, { cap: true }); k.box(-.2, .2, 1.3, 1.72, -.2, .2, C.paper, { glow: true }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(a * .2 - .05, a * .2 + .05, 1.3, 1.72, b * .2 - .05, b * .2 + .05, C.stone, { skip: 'tb' }); k.post(0, 0, [[1.7, .5, .8], [1.8, .52], [2.05, .16, 1.1], [2.2, .13], [2.36, .02]], 6, C.stone); });
  void mix; console.log(k.count()); await k.save('sokcho-sinheungsa');
}
