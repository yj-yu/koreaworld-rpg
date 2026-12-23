// Sokcho Sinheungsa: Geungnakbojeon on its carved terrace, the two court halls, Bojeru and Sacheonwangmun.
// Model axes: +Z is the approach side (east), the origin is the middle of the main court.
import { C, Kit, capWall, hash, isMain, mix, mul } from './gen-yangyang-naksansa-uisangdae.mjs';

const line = (n, w) => Array.from({ length: n + 1 }, (_, i) => (i - n / 2) * w);

export function rosette(k, x, y, z, r, col = mul(C.stone, 1.3), n = 6) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], P = (d, w, o) => [x + u[0] * r * d + v[0] * r * w, y + u[1] * r * d + v[1] * r * w, z + o]; k.face([P(.2, 0, .05), P(.65, -.28, .02), P(1, 0, .015), P(.65, .28, .02)], [mul(col, .7), col, mul(col, .8), col]); }
  k.box(x - r * .2, x + r * .2, y - r * .2, y + r * .2, z, z + .07, mul(col, 1.1), { skip: 'nb' });
}

if (isMain(import.meta.url)) {
  const k = new Kit(1770);
  // Main court: gravel on a stone-faced terrace whose east side drops to Bojeru
  k.terrace(-32, 31, -9.6, 12.4, -4.2, 0, { rows: 3, len: 3.4, top: C.gravel });
  for (let i = 0; i < 12; i++) { const y = .04, a = 1.3 - .1 * hash(i, 1), z = -7.6 + i * 1.36; k.face([[-a, y, z + 1.2], [a, y, z + 1.2], [a, y, z], [-a, y, z]], k.v(C.stone, .12)); }
  // Carved terrace of the main hall
  const FY = 2.35, FZ = -9.9;
  k.terrace(-9.4, 9.4, -25.6, FZ, -2.6, FY, { rows: 3, len: 2.1, top: mul(C.stone, .95), kerb: .5, sides: 'sew' });
  k.box(-9.6, 9.6, FY - .32, FY - .16, FZ - .02, FZ + .16, mul(C.stone, 1.25), { skip: 'nb' }); k.box(-9.6, 9.6, 0, .24, FZ - .02, FZ + .2, mul(C.stone, 1.1), { skip: 'nb' });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (2.95 + i * 1.75); k.box(x - .76, x + .76, .42, 1.86, FZ + .03, FZ + .09, mul(C.stone, 1.08), { skip: 'nb' }); k.box(x - .66, x + .66, .52, 1.76, FZ + .09, FZ + .095, mul(C.stone, .72), { skip: 'nbtew' }); rosette(k, x, 1.14, FZ + .1, .5, mul(C.stone, 1.35), 6); }
  k.steps(-1.75, 1.75, FZ + .08, FY, 0, 9, { tread: .33, cheek: .42 });
  // curled stone newels at the foot and head of the stair
  for (const s of [-1, 1]) for (const [y, z, r] of [[.42, FZ + 3.2, .3], [FY + .34, FZ + .2, .27]]) { k.tube([[s * 1.96 - .2, y, z], [s * 1.96 + .2, y, z]], r, 6, mul(C.stone, 1.12)); k.tube([[s * 1.96 - .23, y, z], [s * 1.96 + .23, y, z]], r * .45, 4, mul(C.stone, .7)); }
  k.at(0, FY, -17.7, 0, () => k.hall({ xs: [-6.4, -2.35, 2.35, 6.4], zs: [-4.4, -1.5, 1.5, 4.4], h: 3.75, post: .27, sides: { front: 'flower' }, tiers: 2, bk: 1.25, mid: 1, n: 8, leaves: i => i === 1 ? 4 : 3, plaque: 2.3, roof: { W: 10.1, D: 7.75, y: 4.85, H: 3.75, R: 6.7, tg: .44, lift: .72, pitch: .76, rows: 4, plate: 5.15, step: 1.1, big: 1.15, rear: true } }));
  k.eco = true;
  // Court halls, low and plain
  const side = (x, z, ry, w, d, bays) => k.at(x, 0, z, ry, () => { k.terrace(-w / 2 + 1, w / 2 - 1, -d / 2 + 1.1, d / 2 - 1.1, -1.2, .55, { rows: 1, len: 2, sides: 'sew' }); const p = (w - 3.6) / bays; k.steps(-1, 1, d / 2 - 1.05, .55, 0, 3, { cheek: 0 }); k.hall({ xs: line(bays, p), zs: [-d / 2 + 2, d / 2 - 2], y: .55, h: 2.75, post: .17, n: 7, tiers: 0, leaves: 2, sides: { front: 'door', left: 'wall', right: 'wall' }, roof: { W: w / 2, D: d / 2, y: 3.35, H: d * .23, R: w / 2 - d * .24, tg: .45, lift: .42, pitch: 1.1, rows: 2, plate: 3.62, step: 2.1, dbl: false, seg: 8, rear: true } }); });
  side(20.6, .5, -Math.PI / 2, 21, 12.4, 5); side(-21.2, .8, Math.PI / 2, 21, 13, 5);
  // Bojeru: seven bays by two, open below, doors above, plain gable roof
  const bx = line(7, 2.95), bz = [15.4, 19.2, 23], G = -3.05, F = -.85;
  k.terrace(-11.6, 11.6, 12.3, 24.6, -7.6, G, { rows: 4, len: 2.4, sides: 'sew' }); k.steps(-1.9, 1.9, 24.7, G, -5.2, 7, { tread: .36 });
  k.at(0, 0, 12.5, 0, () => k.steps(-1.3, 1.3, 0, 0, G, 9, { tread: .3, cheek: .3 }));
  for (const x of bx) for (const z of bz) { if (z === bz[1] && Math.abs(x) > 2) continue; k.box(x - .3, x + .3, G - .05, G + .3, z - .3, z + .3, C.stone, { skip: 'b' }); k.post(x, z, [[G + .28, .21, .8], [F, .19, .6]], 6, C.red); }
  k.box(-10.9, 10.9, F - .16, F + .04, 14.7, 23.7, C.wood, { lo: .6, skip: '' }); for (const z of [14.7, 23.7]) k.box(-10.95, 10.95, F - .28, F + .06, z - .07, z + .07, C.red, { lo: .7, skip: '' });
  k.at(0, F, 19.2, 0, () => k.hall({ xs: bx, zs: [-3.8, 0, 3.8], h: 2.6, post: .18, n: 7, base: false, tiers: 1, bk: .85, mid: 0, leaves: 2, plaque: 2.4, sides: { front: 'door', back: 'win', left: 'board', right: 'board' }, roof: { W: 12, D: 6, y: 3.15, H: 3.1, gable: 'matbae', lift: .35, pitch: .96, rows: 3, plate: 3.45, step: 1.4, dbl: false, seg: 8, big: 1.05 } }));
  // Sacheonwangmun: open middle bay, boarded side bays, flanking walls
  k.at(-22, -7.2, 49.3, 0, () => {
    k.terrace(-9.8, 9.8, -4, 4, -3, .35, { rows: 3, len: 2.2 }); for (const s of [0, Math.PI]) k.at(0, 0, 0, s, () => k.steps(-1.8, 1.8, 4.05, .35, -.4, 3, { cheek: 0, tread: .36 }));
    k.hall({ xs: [-8.6, -5.3, -2.1, 2.1, 5.3, 8.6], zs: [-2.6, 2.6], y: .35, h: 3.2, post: .2, n: 8, tiers: 1, bk: .95, mid: 0, plaque: 2.1, sides: { front: ['board', 'board', 'open', 'board', 'board'], back: ['board', 'board', 'open', 'board', 'board'], left: 'wall', right: 'wall' }, roof: { W: 10.6, D: 4.9, y: 4.15, H: 2.6, gable: 'matbae', lift: .35, pitch: 1.2, rows: 2, plate: 4.4, step: 2.1, dbl: false, seg: 6 } });
    for (const s of [-1, 1]) k.box(s * 2.15 - .06, s * 2.15 + .06, .35, 3.2, -2.5, 2.5, C.woodOld, { skip: 'tb' });
    capWall(k, [-16.5, .4], [-9.7, 0], .2, 1.9, { buried: 3, rows: 4, len: .9 }); capWall(k, [9.7, 0], [16.5, .4], -.2, 1.5, { buried: 3, rows: 4, len: .9 });
  });
  // Stone lanterns and a low pagoda-free court, as seen from the stair
  for (const s of [-1, 1]) k.at(s * 4.6, 0, -4.8, 0, () => { k.box(-.42, .42, 0, .22, -.42, .42, C.stone, { skip: 'b' }); k.post(0, 0, [[.22, .3], [.36, .16], [1.15, .14], [1.3, .3, 1.1]], 8, C.stone, { cap: true }); k.box(-.2, .2, 1.3, 1.72, -.2, .2, C.paper, { glow: true }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(a * .2 - .05, a * .2 + .05, 1.3, 1.72, b * .2 - .05, b * .2 + .05, C.stone, { skip: 'tb' }); k.post(0, 0, [[1.7, .5, .8], [1.8, .52], [2.05, .16, 1.1], [2.2, .13], [2.36, .02]], 8, C.stone); });
  void mix; console.log(k.count()); await k.save('sokcho-sinheungsa');
}
