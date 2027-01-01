// Yangyang Naksansa: Wontongbojeon inside its patterned wall, the seven storey pagoda, and the halls below it down to the gate pavilion.
// Origin at the inner gate, model +Z runs downhill along the temple axis (east-south-east).
import { C, Kit, capWall, isMain, mul, pagoda } from './gen-yangyang-naksansa-uisangdae.mjs';

const line = (n, w) => Array.from({ length: n + 1 }, (_, i) => (i - n / 2) * w);

if (isMain(import.meta.url)) {
  const k = new Kit(671), LY = -2.35;
  // Upper court
  // The court is not square: its north side opens towards the gate, as in satellite imagery.
  const A = [-11, -39.4], B = [13.4, -39.4], E = [18, -5], D = [-11, -5], up = (q, y) => [q[0], y, q[1]];
  for (const [a, b] of [[D, E], [E, B], [A, D]]) k.ashlar(a, b, -4.6, 0, { rows: 3, len: 2.6 });
  k.face([D, E, B, A].map(q => up(q, 0)), C.gravel);
  for (let i = 0; i < 11; i++) { const z = -20 + i * 1.32; if (Math.abs(z + 11.6) > 1.9) k.face([[-1.1, .035, z + 1.2], [1.2, .035, z + 1.2], [1.2, .035, z], [-1.1, .035, z]], k.v(C.stone, .12)); }
  // Wontongbojeon
  k.at(1, 0, -27.5, 0, () => {
    k.terrace(-8, 8, -7.4, 7.4, -1.5, 1.15, { rows: 2, len: 1.6, top: mul(C.stone, .95), kerb: .45, sides: 'sew' }); k.steps(-1.6, 1.6, 7.5, 1.15, 0, 6, { tread: .32, cheek: .36 });
    k.hall({ xs: [-5.7, -2.05, 2.05, 5.7], zs: [-5.1, -1.7, 1.7, 5.1], y: 1.15, h: 3.75, post: .26, n: 6, tiers: 2, bk: 1.2, mid: 1, leaves: 3, plaque: 2.3, sides: { front: 'flower' }, roof: { W: 9.1, D: 8.7, y: 5.95, H: 4.1, R: 5.7, tg: .42, lift: .72, pitch: .92, rows: 4, plate: 6.3, step: 1.4, big: 1.15, rear: true, brick: true } });
  });
  k.eco = true;
  k.at(1.2, 0, -11.9, 0, () => pagoda(k, [[1.25, .24], [1.02, .12], [.95, .3, 1], [.72, .38], [.86, .14]], [[.5, .42, .84, .34], [.47, .36, .79, .33], [.44, .34, .75, .32], [.415, .32, .71, .31], [.39, .3, .67, .3], [.365, .28, .63, .29], [.34, .27, .59, .28]], { steps: 2 }));
  // Patterned inner face, rubble outer face, tile cap
  const o = { th: .75, inner: 'wonjang', outer: 'rubble', rows: 2, len: 2.1, pitch: 1.95, space: 2.3, seg: 6, buried: 2, ends: false }, H = 3.1, GX = 1.9, GZ = -5.6;
  capWall(k, [-10.6, -39], [13.1, -39], .3, H, o); capWall(k, [13.1, -39], [17.6, GZ], 0, H - .2, o); capWall(k, [-10.6, GZ], [-10.6, -39], 0, H - .2, o);
  capWall(k, [GX - 3.55, GZ], [-10.6, GZ], 0, H - .35, o); capWall(k, [17.6, GZ], [GX + 3.55, GZ], 0, H - .35, o);
  // Daeseongmun, a three bay gate in the front wall
  k.at(GX, 0, GZ, 0, () => { k.box(-3.6, 3.6, -.2, .16, -2, 2, C.stone, { skip: 'b' }); k.hall({ xs: [-3.1, -1.25, 1.25, 3.1], zs: [-1.3, 1.3], y: .16, h: 2.75, post: .16, tiers: 1, bk: .8, mid: 0, plaque: 1.5, sides: { front: ['board', 'open', 'board'], back: ['board', 'open', 'board'], left: 'wall', right: 'wall' }, roof: { W: 4.3, D: 2.75, y: 3.45, H: 1.7, gable: 'matbae', lift: .25, pitch: .8, rows: 2, plate: 3.65, step: 1.2, dbl: false, seg: 6 } }); });
  // A narrow step of ground in front of the gate, then the middle court
  const SY = -.75; k.terrace(-11, 18, -5, 2.4, -5.4, SY, { rows: 3, len: 2.6, top: C.gravel, sides: 'sew' });
  k.at(GX, 0, GZ + 2, 0, () => k.steps(-1.7, 1.7, 0, 0, SY, 3, { tread: .34, cheek: .34 })); k.at(GX, 0, 2.45, 0, () => k.steps(-2.2, 2.2, 0, SY, LY, 5, { tread: .34, cheek: .34 }));
  // Middle court with its two residences
  k.terrace(-20.5, 18.5, 2.4, 28.6, -6.8, LY, { rows: 3, len: 2.8, top: C.gravel, sides: 'sew' });
  const wing = (x, z, ry, len, d) => k.at(x, LY, z, ry, () => { k.box(-len / 2 + .9, len / 2 - .9, 0, .5, -d / 2 + 1, d / 2 - .9, C.stone, { lo: .8, skip: 'b' }); k.hall({ xs: line(4, (len - 3) / 4), zs: [-d / 2 + 1.75, d / 2 - 1.75], y: .5, h: 2.6, post: .15, tiers: 0, leaves: 2, roof: { W: len / 2, D: d / 2, y: 3.15, H: d * .25, R: len / 2 - d * .24, tg: .45, lift: .4, pitch: 1.35, rows: 2, plate: 3.38, step: 2.6, dbl: false, seg: 6, rear: true } }); });
  wing(-13.5, 14.8, Math.PI / 2, 15.8, 9.8); wing(11.6, 14.4, -Math.PI / 2, 16, 9.6);
  // Long front range with an open middle bay
  k.at(-1.7, LY - .1, 26.4, 0, () => { k.box(-14.2, 14.2, -.1, .3, -2.4, 2.4, C.stone, { skip: 'b' }); k.hall({ xs: line(7, 3.92), zs: [-1.75, 1.75], y: .3, h: 2.65, post: .15, tiers: 0, leaves: 2, sides: { front: ['win', 'win', 'win', 'open', 'win', 'win', 'win'], back: ['wall', 'wall', 'wall', 'open', 'wall', 'wall', 'wall'] }, roof: { W: 15, D: 3.1, y: 2.95, H: 1.75, gable: 'matbae', lift: .2, pitch: 1.3, rows: 2, plate: 3.2, step: 2.4, dbl: false, seg: 8, rear: true } }); });
  // Binillu: two storeys, walk through below
  const G = -5.7, F = -2.95;
  k.terrace(-7, 6, 34.6, 45.6, -9.2, G, { rows: 3, len: 1.8, sides: 'sew' }); k.steps(-2, 1, 45.7, G, -7, 5, { cheek: .3 }); k.at(-.5, 0, 28.7, 0, () => k.steps(-1.4, 1.4, 0, LY, G, 11, { tread: .3, cheek: .3 }));
  k.at(-.7, 0, 40, 0, () => {
    const xs = [-4.4, -1.55, 1.55, 4.4], zs = [-3.5, 0, 3.5]; for (const x of xs) for (const z of zs) { k.box(x - .33, x + .33, G - .05, G + .35, z - .33, z + .33, C.stone, { skip: 'b' }); k.post(x, z, [[G + .33, .24, .8], [F, .22, .6]], 7, C.red); }
    k.box(-5.1, 5.1, F - .2, F, -4.2, 4.2, C.wood, { lo: .6, skip: '' });
    k.hall({ xs, zs, y: F, h: 2.75, post: .19, base: false, tiers: 1, bk: .95, mid: 0, plaque: 2, sides: { front: 'open', back: 'open', left: 'open', right: 'open' }, roof: { W: 7, D: 6.1, y: F + 3.4, H: 2.9, R: 4.3, tg: .44, lift: .55, pitch: 1, rows: 3, plate: F + 3.65, step: 1.1, dbl: false, seg: 8 } });
    for (const [a, b] of [[[-5, 4.1], [5, 4.1]], [[5, 4.1], [5, -4.1]], [[5, -4.1], [-5, -4.1]], [[-5, -4.1], [-5, 4.1]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); k.at(a[0], F, a[1], ry, () => { k.box(0, L, .62, .7, -.05, .05, C.red, { skip: 'ew' }); k.box(0, L, .06, .3, -.03, .03, C.jade, { skip: 'btew' }); const n = Math.round(L / 1.7); for (let i = 0; i <= n; i++) k.box(L * i / n - .04, L * i / n + .04, 0, .65, -.04, .04, C.red, { skip: 'tb' }); }); }
    k.lantern(0, F + 2.6, 0, 1.3);
  });
  console.log(k.count()); await k.save('yangyang-naksansa');
}
