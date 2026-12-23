// Yangyang Naksansa Hongyemun: granite arch gate in a boulder wall with a three bay pavilion on top.
import { C, Kit, capWall, hash, isMain, mul, noise } from './gen-yangyang-naksansa-uisangdae.mjs';

if (isMain(import.meta.url)) {
  const k = new Kit(1466), R = 1.55, SP = 1.75, H = 4.9, D = 2.35, HW = 5.6, crown = SP + R + .52;
  const edge = y => y < SP ? R : y < crown ? Math.sqrt(Math.max(0, (R + .5) ** 2 - (y - SP) ** 2)) : 0;
  for (const s of [0, Math.PI]) k.at(0, 0, 0, s, () => {
    // boulder courses fitted around the opening
    k.face([[-HW, -2.5, D - .08], [-R, -2.5, D - .08], [-R, H, D - .08], [-HW, H, D - .08]], mul(C.rock, .35)); k.face([[R, -2.5, D - .08], [HW, -2.5, D - .08], [HW, H, D - .08], [R, H, D - .08]], mul(C.rock, .35)); k.face([[-R, SP + R + .1, D - .08], [R, SP + R + .1, D - .08], [R, H, D - .08], [-R, H, D - .08]], mul(C.rock, .35));
    const rows = 11, y0 = -1.6, h = (H - y0) / rows;
    for (let j = 0; j < rows; j++) for (const q of [-1, 1]) { let x = Math.max(edge(y0 + (j + .3) * h), j * h + y0 < SP ? R + .55 : 0); while (x < HW - .1) {
      const e = Math.min(HW, x + .42 + .62 * k.r()), a = y0 + j * h, w = () => (k.r() - .5) * .07, c = k.v(mul(C.rock, 1.12), .28), o = D + .015 + .035 * k.r(), P = (u, v, z) => [q * u, v, z], m = [(x + e) / 2, a + h / 2, o + .02];
      const L = [P(x + .03, a + .06 + w(), D - .02), P(x + .1, a + .02 + w(), D), P(e - .08, a + .03 + w(), D), P(e - .02, a + .09 + w(), D - .02), P(e - .03, a + h - .06 + w(), D - .02), P(e - .12, a + h - .02 + w(), D), P(x + .1, a + h - .02 + w(), D), P(x + .02, a + h - .08 + w(), D - .02)], M = P(...m);
      for (let i = 0; i < 8; i++) { const t = [M, L[i], L[(i + 1) % 8]]; k.face(q > 0 ? t : [t[0], t[2], t[1]], [mul(c, 1.05), mul(c, i < 4 ? .8 : 1), mul(c, i < 3 ? .8 : 1)]); } x = e; } }
    // dressed jambs: three square stones on two rough footings, then the ring of voussoirs
    for (const q of [-1, 1]) { for (let i = 0; i < 3; i++) k.box(q > 0 ? R : -R - .55, q > 0 ? R + .55 : -R, i * SP / 3 + .012, (i + 1) * SP / 3 - .012, D - .3, D + .13, k.v(mul(C.stone, 1.12), .08), { lo: .85, skip: 'n' }); k.box(q > 0 ? R - .06 : -R - .75, q > 0 ? R + .75 : -R + .06, -.6, .02, D - .3, D + .24, mul(C.rock, .95), { skip: 'bn' }); }
    const N = 13; for (let i = 0; i < N; i++) { const a = Math.PI * i / N + .012, b = Math.PI * (i + 1) / N - .012, m = (a + b) / 2, r1 = R + .5, c = k.v(mul(C.stone, 1.15), .1), P = (t, r, z) => [Math.cos(t) * r, SP + Math.sin(t) * r, z], z = D + .13, bk = D - .1; k.face([P(a, R, z), P(a, r1, z), P(m, r1, z), P(b, r1, z), P(b, R, z), P(m, R, z)], c); k.face([P(a, r1, z), P(a, r1, bk), P(m, r1, bk), P(m, r1, z)], mul(c, .8)); k.face([P(m, r1, z), P(m, r1, bk), P(b, r1, bk), P(b, r1, z)], mul(c, .8)); }
  });
  // Barrel vault and passage floor
  for (let j = 0; j < 5; j++) { const z0 = -D - .12 + j * (2 * D + .24) / 5, z1 = z0 + (2 * D + .24) / 5; for (let i = 0; i < 13; i++) { const a = Math.PI * i / 13, b = Math.PI * (i + 1) / 13, P = (t, z) => [Math.cos(t) * R, SP + Math.sin(t) * R, z], c = mul(k.v(C.stone, .1), .62); k.face([P(a, z0), P(b, z0), P(b, z1), P(a, z1)], c); } for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const y = i * SP / 3, c = mul(k.v(C.stone, .1), .68), f = [[q * R, y, z0], [q * R, y, z1], [q * R, y + SP / 3, z1], [q * R, y + SP / 3, z0]]; k.face(q > 0 ? f.reverse() : f, c); } }
  for (let j = -7; j < 7; j++) for (let i = 0; i < 4; i++) { const x = -1.6 + i * .8; k.face([[x + .02, .03, j * .8 + .78], [x + .78, .03, j * .8 + .78], [x + .78, .03, j * .8 + .02], [x + .02, .03, j * .8 + .02]], k.v(C.stone, .16)); }
  k.box(-2.3, 2.3, -2.4, 0, -6.2, 6.2, mul(C.gravel, .7), { skip: 'b' });
  // Ends, parapet kerb and the wall running out on both sides
  for (const q of [-1, 1]) k.face(q > 0 ? [[HW, -2.5, D], [HW, -2.5, -D], [HW, H, -D], [HW, H, D]] : [[-HW, -2.5, -D], [-HW, -2.5, D], [-HW, H, D], [-HW, H, -D]], mul(C.rock, .8));
  k.box(-HW - .1, HW + .1, H, H + .2, -D - .14, D + .14, mul(C.stone, 1.05), { lo: .7, skip: '' }); k.face([[-HW, H + .21, D], [HW, H + .21, D], [HW, H + .21, -D], [-HW, H + .21, -D]], C.soil);
  capWall(k, [-15, -.6], [-HW, 0], -.4, 3, { th: .9, rows: 6, len: .72, buried: 3.5 }); capWall(k, [HW, 0], [15, -.6], -.4, 3, { th: .9, rows: 6, len: .72, buried: 3.5 });
  // Pavilion
  const F = H + .5; for (const x of [-3.7, -1.35, 1.35, 3.7]) for (const z of [-1.45, 1.45]) k.box(x - .24, x + .24, H + .18, F - .1, z - .24, z + .24, C.stone, { skip: 'b' });
  k.box(-4.25, 4.25, F - .14, F, -1.95, 1.95, C.wood, { lo: .6, skip: '' });
  k.hall({ xs: [-3.7, -1.35, 1.35, 3.7], zs: [-1.45, 1.45], y: F, h: 2.45, post: .15, n: 9, base: false, tiers: 2, bk: .75, mid: 1, plaque: 1.4, sides: { front: 'open', back: 'open', left: 'open', right: 'open' }, roof: { W: 5.6, D: 3.35, y: F + 3.15, H: 2.05, R: 3.9, tg: .45, lift: .5, pitch: .36, rows: 5, plate: F + 3.38, step: .42, seg: 10 } });
  for (const [a, b] of [[[-4.15, 1.85], [4.15, 1.85]], [[4.15, 1.85], [4.15, -1.85]], [[4.15, -1.85], [-4.15, -1.85]], [[-4.15, -1.85], [-4.15, 1.85]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); k.at(a[0], F, a[1], ry, () => { k.tube([[-.1, .62, 0], [L + .1, .62, 0]], .045, 6, C.red); k.box(0, L, .05, .28, -.025, .025, C.jade, { skip: 'btew' }); const n = Math.round(L / .7); for (let i = 0; i <= n; i++) k.box(L * i / n - .035, L * i / n + .035, 0, .6, -.035, .035, i % 2 ? C.jade : C.red, { skip: 'tb' }); }); }
  k.lantern(0, F + 2.2, 0, 1.1);
  [[-9.5, 3.6, 9.5, 5], [9.8, 3.4, 11, 9], [8.6, -4.2, 10, 13], [-10.5, -4.6, 11.5, 21]].forEach(([x, z, h, seed]) => k.pine(x, 0, z, { h, lean: 1.1, dir: seed, r: .27, pads: 8, spread: 2.6, seed, sink: 2.5 }));
  void hash; void noise; console.log(k.count()); await k.save('yangyang-naksansa-hongyemun');
}
