// Inje Baekdamsa: the long stone bridge over a bed of stacked-stone cairns, the gates and the Geungnakbojeon court.
// Origin near the west end of the bridge, model +Z runs east along the temple axis, +X north. Height 0 is 469 m on the elevation tile.
import { C, Kit, capWall, hash, isMain, mix, mul, noise, pagoda } from './gen-yangyang-naksansa-uisangdae.mjs';

const line = (n, w) => Array.from({ length: n + 1 }, (_, i) => (i - n / 2) * w);
// Terrain in metres above sea level: rows are x = 60 to -60 (north to south), columns z = -10 to 90.
const G = [
  [472.1, 471.8, 470.9, 469.5, 468.1, 467.1, 467, 467.1, 467, 466.6, 466.2], [472.1, 471.5, 470.1, 468.7, 467.6, 467.1, 467, 467, 467.1, 467, 467],
  [471.9, 470.5, 468.8, 467.8, 467.3, 467.1, 467, 467.3, 467.6, 467.6, 467.8], [471.3, 469.7, 467.7, 466.5, 466.5, 466.8, 466.7, 467, 467.8, 468.1, 468.7],
  [470.5, 469.1, 467, 465.4, 465.3, 466, 466.1, 466.2, 467.1, 468.2, 469.3], [469.5, 467.8, 466.3, 465.2, 464.9, 465.3, 465.8, 466.3, 467, 467.9, 468.9],
  [468.9, 467, 465.9, 465.3, 465, 465, 465.4, 466.1, 466.7, 467.3, 468.4], [468.6, 467.2, 466, 465.3, 465, 465, 465, 465.3, 466.1, 467.2, 468.8],
  [467.9, 466.9, 466, 465.2, 464.8, 464.9, 465.3, 465.7, 466.5, 467.7, 469.4], [467.6, 466.7, 465.9, 465.4, 465.1, 465.2, 465.9, 466.6, 467.4, 468.4, 470],
  [468.4, 467.2, 466.1, 465.9, 465.9, 466, 466.5, 467.3, 467.9, 469.1, 470.8], [469, 467.8, 466.6, 466.5, 466.6, 466.7, 467.2, 467.9, 468.6, 470.1, 472], [470, 468.8, 467.7, 467.3, 467.3, 467.4, 467.9, 468.6, 469.5, 471.4, 473.5]];
const T = (x, z) => { const u = Math.min(11.999, Math.max(0, (60 - x) / 10)), v = Math.min(9.999, Math.max(0, (z + 10) / 10)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; return (G[i][j] * (1 - g) + G[i][j + 1] * g) * (1 - f) + (G[i + 1][j] * (1 - g) + G[i + 1][j + 1] * g) * f - 469; };

if (isMain(import.meta.url)) {
  const k = new Kit(809), BX = 4, HW = 1.9, Z0 = -6, Z1 = 82, DY = .15;
  // Stream bed: pale cobbles with two braided channels
  const wet = (x, z) => { const a = 24 + 4 * Math.sin(x * .07), b = 41 + 3 * Math.sin(x * .09 + 1.5); return Math.max(1 - Math.abs(z - a) / 3.4, .8 - Math.abs(z - b) / 2.4); };
  const bx = Array.from({ length: 21 }, (_, i) => -39 + i * 3.9), bz = Array.from({ length: 18 }, (_, i) => 8 + i * 2.85), bed = (x, z) => T(x, z) + (Math.abs(x) > 38 || z < 8.1 || z > 56 ? -.5 : .2 + .1 * noise(x * .7, z * .7, 2));
  const bc = (x, z) => { const w = wet(x, z); return w > .3 ? mix([.09, .16, .15], [.05, .11, .11], w) : mul(mix(C.gravel, C.stone, hash(x, z)), 1 + .28 * noise(x * .4, z * .4)); };
  for (let i = 0; i < 20; i++) for (let j = 0; j < 17; j++) { const q = [[bx[i], bz[j + 1]], [bx[i + 1], bz[j + 1]], [bx[i + 1], bz[j]], [bx[i], bz[j]]]; k.face(q.map(([x, z]) => [x, bed(x, z), z]), q.map(([x, z]) => bc(x, z))); }
  // Visitors' cairns: small towers of flat stones
  for (let i = 0, n = 0; n < 50 && i < 600; i++) {
    const x = -36 + 72 * hash(i, 1, 4), z = 11 + 42 * hash(i, 2, 4); if (wet(x, z) > .05 || Math.abs(x - BX) < 3.4) continue; n++;
    const y = bed(x, z) - .08, h = .55 + .95 * hash(i, 3), r = .2 + h * .2, c = mul(C.stone, .8 + .5 * hash(i, 4)), m = 3, L = [];
    for (let j = 0; j < m; j++) { const q = r * (1 - j * .26), dx = (hash(i, j, 7) - .5) * .1, dz = (hash(i, j, 8) - .5) * .1; L.push([y + h * j / m, q * .8, .55, dx, dz], [y + h * (j + .85) / m, q, 1.15, dx, dz]); }
    k.post(x, z, L, 4, c, { wob: .3, cap: true });
  }
  for (let i = 0; i < 9; i++) { const x = -36 + 72 * hash(i, 11), z = 10 + 44 * hash(i, 12), s = .5 + .7 * hash(i, 13); if (Math.abs(x - BX) > 3.6) k.rock(x, bed(x, z) - .1, z, s, s * .7, s * .85, mul(C.stone, .95), i); }
  // The bridge: slab deck on rows of cut stone piers
  k.at(BX, 0, 0, 0, () => {
    const n = 11, w = (Z1 - Z0) / n;
    k.box(-HW, HW, DY - .5, DY - .06, Z0, Z1, C.stone, { lo: .55, skip: 't' }); k.box(-HW - .16, HW + .16, DY - .16, DY, Z0, Z1, mul(C.stone, 1.12), { lo: .8, skip: 't' });
    for (let i = 0; i < 44; i++) for (const s of [0, 1]) { const z = Z0 + i * 2; k.face([[s ? .01 : -HW - .16, DY, z + 1.98], [s ? HW + .16 : -.01, DY, z + 1.98], [s ? HW + .16 : -.01, DY, z], [s ? .01 : -HW - .16, DY, z]], k.v(mul(C.stone, 1.12), .1)); }
    for (let i = 1; i < n; i++) { const z = Z0 + i * w, g = T(BX, z) - 1.6; k.box(-HW - .1, HW + .1, DY - .85, DY - .48, z - .55, z + .55, C.stone, { lo: .75, skip: 't' }); for (const x of [-1.25, 1.25]) { const m = Math.max(1, Math.round((DY - .85 - g) / .9)); for (let j = 0; j < m; j++) k.box(x - .5, x + .5, g + (DY - .85 - g) * j / m + .02, g + (DY - .85 - g) * (j + 1) / m, z - .42, z + .42, k.v(C.stone, .12), { lo: .8, skip: 'bt' }); } k.box(-HW - .4, HW + .4, g, g + 1.75, z - .8, z + .8, mul(C.stone, .8), { skip: 'b' }); }
    for (const [z, s] of [[Z0, -1], [Z1, 1]]) k.box(-HW - .4, HW + .4, -4, DY - .5, z - (s < 0 ? .8 : 0), z + (s > 0 ? .8 : 0), mul(C.stone, .85), { skip: 'bt' });
    for (const s of [-1, 1]) {
      const x = s * HW; for (let i = 0; i <= 44; i++) { const z = Z0 + i * 2, big = i % 44 === 0, r = big ? .17 : .11, h = big ? 1.25 : .98; k.box(x - r, x + r, DY, DY + h, z - r, z + r, k.v(mul(C.stone, 1.15), .07), { lo: .85, skip: 'b' }); if (i % 11 === 0) k.post(x, z, [[DY + h, r * .6], [DY + h + .09, r * 1.05, 1.2], [DY + h + .26, .02, 1.3]], 6, C.stone); }
      k.box(x - .09, x + .09, DY + .72, DY + .86, Z0, Z1, mul(C.stone, 1.2), { lo: .8, skip: 'ns' }); k.box(x - .05, x + .05, DY + .36, DY + .45, Z0, Z1, C.stone, { lo: .8, skip: 'ns' });
    }
    // east approach ramp and west landing
    const E = Z1 + 9; k.face([[-2.4, -1, E], [2.4, -1, E], [2.06, DY, Z1], [-2.06, DY, Z1]], mul(C.gravel, .95)); for (const s of [-1, 1]) { const a = [s * 2.06, DY, Z1], b = [s * 2.4, -1, E], q = [a, b, [b[0], -3, E], [a[0], -4, Z1]]; k.face(s > 0 ? q : q.reverse(), mul(C.rock, .9)); }
  });
  k.face([[-3, .12, -5.8], [6, .12, -5.8], [6, .12, -9.4], [-3, .12, -9.4]], C.gravel); k.box(-3, 6, -2.4, .12, -9.4, -5.8, C.stone, { lo: .7, skip: 'bt' });
  k.eco = true;
  // Geumgangmun, then Burimun on the same axis
  const gate = (x, y, z, xs, d, roof) => k.at(x, y, z, 0, () => { const e = xs.at(-1) + .7; k.terrace(-e, e, -d - .8, d + .8, -2.8, 0, { rows: 2, len: 2.2 }); k.hall({ xs, zs: [-d, d], h: 2.9, post: .18, tiers: 1, bk: .85, mid: 0, plaque: 1.6, sides: { front: ['board', 'open', 'board'], back: ['board', 'open', 'board'], left: 'wall', right: 'wall' }, roof: { y: 3.55, H: 2, gable: 'matbae', lift: .3, pitch: 1, rows: 2, plate: 3.8, step: 1.2, dbl: false, seg: 6, ...roof } }); });
  gate(-1, 1.6, -13.7, [-3.4, -1.3, 1.3, 3.4], 2, { W: 4.7, D: 3.9 }); k.at(-1, 0, -10.85, 0, () => k.steps(-1.6, 1.6, 0, 1.6, .12, 5, { tread: .3, cheek: .3 }));
  gate(3, 3.1, -29, [-3.1, -1.2, 1.2, 3.1], 1.5, { W: 4.2, D: 3.2 }); k.at(3, 0, -26.65, 0, () => k.steps(-1.6, 1.6, 0, 3.1, 2, 4, { tread: .32, cheek: .3 }));
  // Paved walk between the gates
  const P = z => z > -20 ? 1.72 : z > -30 ? 1.72 + (-20 - z) * .07 : 2.45 + (-30 - z) * .1; for (let i = 0; i < 22; i++) { const z = -17.2 - (i < 6 ? i : i + 4.6) * 1.32, x = i < 6 ? -1 + i * .7 : Math.max(0, 3 - (i - 6) * .22), y = P(z) + .1, e = P(z - 1.24) + .1; k.face([[x - 1.2, y, z], [x + 1.2, y, z], [x + 1.2, e, z - 1.24], [x - 1.2, e, z - 1.24]], k.v(C.stone, .14)); }
  // Main court, rising gently westward behind a stone retaining wall
  const cy = z => 6.6 + (-56 - z) * .045; k.box(-17.5, 17.5, 2.2, 6.5, -80, -56, C.stone, { skip: 'btsn' });
  k.ashlar([-17.5, -56], [17.5, -56], 2.4, 6.5, { rows: 4, len: 2.2, col: C.rock, rough: .05 }); k.box(-17.5, 17.5, 6.42, 6.62, -56.5, -55.92, mul(C.stone, 1.1), { skip: 'b' });
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const x = -17.5 + i * 5, a = -56 - j * 4.8, b = a - 4.8, q = [[x, a], [x + 5, a], [x + 5, b], [x, b]]; k.face(q.map(([u, v]) => [u, cy(v), v]), q.map(([u, v]) => mul(C.gravel, .85 + .3 * hash(u, v)))); }
  k.at(0, 0, -56, 0, () => k.steps(-1.8, 1.8, 0, 6.6, 4.6, 8, { tread: .34, cheek: .36 }));
  for (let i = 0; i < 9; i++) { const z = -58 - i * 1.3; k.face([[-1, cy(z) + .05, z], [1, cy(z) + .05, z], [1, cy(z - 1.2) + .05, z - 1.2], [-1, cy(z - 1.2) + .05, z - 1.2]], k.v(C.stone, .14)); }
  k.at(0, cy(-71.4), -71.4, 0, () => pagoda(k, [[1.1, .22], [.92, .1], [.82, .62, 1], [.92, .12], [.62, .55], [.74, .12]], [[.46, .62, .86, .4], [.4, .3, .74, .36], [.35, .26, .62, .34]], { steps: 3 }));
  k.eco = false;
  // Geungnakbojeon
  k.at(1, 8.9, -83.6, 0, () => {
    k.terrace(-7.9, 7.9, -4.6, 4.7, -3, 0, { rows: 3, len: 2.2, sides: 'sew' }); k.steps(-1.6, 1.6, 4.8, 0, -1.2, 5, { tread: .3, cheek: .32 });
    k.hall({ xs: [-6, -2.1, 2.1, 6], zs: [-3.1, 3.1], h: 3.3, post: .22, n: 8, tiers: 2, bk: 1, mid: 0, leaves: i => i === 1 ? 4 : 2, plaque: 2.1, sides: { front: 'flower' }, roof: { W: 8.5, D: 5.6, y: 4.3, H: 3, R: 5.8, tg: .44, lift: .6, pitch: .85, rows: 2, plate: 4.55, step: 1.8, rear: true } });
  });
  k.eco = true;
  // Beophwasil to the north and Hwaeomsil to the south face each other over the court
  const side = (x, z, ry, len, d) => k.at(x, cy(-65), z, ry, () => { k.terrace(-len / 2 + .9, len / 2 - .9, -d / 2 + 1, d / 2 - .9, -1, .55, { rows: 1, len: 2, sides: 'sew' }); k.steps(-.9, .9, d / 2 - .8, .55, 0, 2, { cheek: 0 }); k.hall({ xs: line(4, (len - 3) / 4), zs: [-d / 2 + 1.6, d / 2 - 1.6], y: .55, h: 2.55, post: .15, tiers: 0, leaves: 2, sides: { front: 'door' }, roof: { W: len / 2, D: d / 2, y: 3.1, H: d * .24, R: len / 2 - d * .23, tg: .45, lift: .38, pitch: 1.3, rows: 2, plate: 3.36, step: 1.9, dbl: false, seg: 6, rear: true } }); });
  side(9.6, -65, -Math.PI / 2, 15, 8.5); side(-10.2, -65, Math.PI / 2, 15, 10.6);
  // Low tile-capped rubble walls beside Burimun
  for (const s of [-1, 1]) { const a = [3 + s * 3.9, -29], b = [3 + s * 9, -29]; capWall(k, s > 0 ? a : b, s > 0 ? b : a, 2.4, 4.4, { th: .5, buried: 2, rows: 3, len: 1.4, pitch: 1.1 }); }
  for (const [x, z, h, s] of [[-5, -23, 11, 3], [9.5, -22, 12, 8]]) k.pine(x, 1.8 - (z + 20) * .075, z, { h, lean: .9, dir: s, r: .26, pads: 5, spread: 2.4, seed: s, sink: 2 });
  console.log(k.count()); await k.save('inje-baekdamsa');
}
