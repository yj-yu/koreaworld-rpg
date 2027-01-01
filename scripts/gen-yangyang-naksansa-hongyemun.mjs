// Yangyang Naksansa Hongyemun: granite arch gate in a boulder wall with a three bay pavilion on top.
import { C, Kit, hash, isMain, mul, noise } from './gen-yangyang-naksansa-uisangdae.mjs';

if (isMain(import.meta.url)) {
  const k = new Kit(1466), R = 1.8, SP = 2.0, H = 4.75, D = 2.1, HW = 3.45, WX = 11.5, WH = 4.5, crown = SP + R + .52;
  const edge = y => y < SP ? R : y < crown ? Math.sqrt(Math.max(0, (R + .5) ** 2 - (y - SP) ** 2)) : 0;
  for (const s of [0, Math.PI]) k.at(0, 0, 0, s, () => {
    // boulder courses fitted around the opening
    k.face([[-HW, -2.5, D - .08], [-R, -2.5, D - .08], [-R, H, D - .08], [-HW, H, D - .08]], mul(C.rock, .35)); k.face([[R, -2.5, D - .08], [HW, -2.5, D - .08], [HW, H, D - .08], [R, H, D - .08]], mul(C.rock, .35)); k.face([[-R, SP + R + .1, D - .08], [R, SP + R + .1, D - .08], [R, H, D - .08], [-R, H, D - .08]], mul(C.rock, .35));
    const rows = 10, y0 = -1.6, h = (H - y0) / rows;
    for (let j = 0; j < rows; j++) for (const q of [-1, 1]) { let x = Math.max(edge(y0 + (j + .3) * h), j * h + y0 < SP ? R + .55 : 0); while (x < HW - .1) {
      const e = Math.min(HW, x + .55 + .55 * k.r()), a = y0 + j * h, w = () => (k.r() - .5) * .07, c = k.v([.5, .43, .31], .16), o = D + .015 + .035 * k.r(), P = (u, v, z) => [q * u, v, z], m = [(x + e) / 2, a + h / 2, o + .02];
      const L = [P(x + .03, a + .06 + w(), D - .02), P(x + .1, a + .02 + w(), D), P(e - .08, a + .03 + w(), D), P(e - .02, a + .09 + w(), D - .02), P(e - .03, a + h - .06 + w(), D - .02), P(e - .12, a + h - .02 + w(), D), P(x + .1, a + h - .02 + w(), D), P(x + .02, a + h - .08 + w(), D - .02)], M = P(...m);
      for (let i = 0; i < 8; i++) { const t = [M, L[i], L[(i + 1) % 8]]; k.face(q > 0 ? t : [t[0], t[2], t[1]], [mul(c, 1.05), mul(c, i < 4 ? .8 : 1), mul(c, i < 3 ? .8 : 1)]); } x = e; } }
    // dressed jambs: three square stones on two rough footings, then the ring of voussoirs
    for (const q of [-1, 1]) { for (let i = 0; i < 3; i++) k.box(q > 0 ? R : -R - .55, q > 0 ? R + .55 : -R, i * SP / 3 + .012, (i + 1) * SP / 3 - .012, D - .3, D + .13, k.v([.5, .44, .33], .08), { lo: .85, skip: 'n' }); k.box(q > 0 ? R - .06 : -R - .75, q > 0 ? R + .75 : -R + .06, -.6, .02, D - .3, D + .24, mul(C.rock, .95), { skip: 'bn' }); }
    const N = 13; for (let i = 0; i < N; i++) { const a = Math.PI * i / N + .012, b = Math.PI * (i + 1) / N - .012, m = (a + b) / 2, r1 = R + .5, c = k.v([.55, .47, .33], .1), P = (t, r, z) => [Math.cos(t) * r, SP + Math.sin(t) * r, z], z = D + .13, bk = D - .1; k.face([P(a, R, z), P(a, r1, z), P(m, r1, z), P(b, r1, z), P(b, R, z), P(m, R, z)], c); k.face([P(a, r1, z), P(a, r1, bk), P(m, r1, bk), P(m, r1, z)], mul(c, .8)); k.face([P(m, r1, z), P(m, r1, bk), P(b, r1, bk), P(b, r1, z)], mul(c, .8)); }
  });
  // Barrel vault and passage floor
  for (let j = 0; j < 5; j++) { const z0 = -D - .12 + j * (2 * D + .24) / 5, z1 = z0 + (2 * D + .24) / 5; for (let i = 0; i < 13; i++) { const a = Math.PI * i / 13, b = Math.PI * (i + 1) / 13, P = (t, z) => [Math.cos(t) * R, SP + Math.sin(t) * R, z], c = mul(k.v(C.stone, .1), .62); k.face([P(a, z0), P(b, z0), P(b, z1), P(a, z1)], c); } for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const y = i * SP / 3, c = mul(k.v(C.stone, .1), .68), f = [[q * R, y, z0], [q * R, y, z1], [q * R, y + SP / 3, z1], [q * R, y + SP / 3, z0]]; k.face(q > 0 ? f.reverse() : f, c); } }
  for (let j = -7; j < 7; j++) for (let i = 0; i < 4; i++) { const x = -1.6 + i * .8; k.face([[x + .02, .03, j * .8 + .78], [x + .78, .03, j * .8 + .78], [x + .78, .03, j * .8 + .02], [x + .02, .03, j * .8 + .02]], k.v(C.stone, .16)); }
  k.box(-2.3, 2.3, -2.4, 0, -6.2, 6.2, mul(C.gravel, .7), { skip: 'b' });
  // Parapet kerb over the gate, set back in two low courses
  k.box(-HW - .12, HW + .12, H, H + .2, -D - .14, D + .14, [.5, .45, .35], { lo: .7, skip: '' }); k.box(-HW + .25, HW - .25, H + .2, H + .42, -D + .2, D - .2, [.47, .42, .33], { lo: .8 });
  for (const q of [-1, 1]) k.face((q > 0 ? [[HW, WH, D], [HW, WH, -D], [HW, H, -D], [HW, H, D]] : [[-HW, WH, -D], [-HW, WH, D], [-HW, H, D], [-HW, H, -D]]), C.rock);
  // Many sided boulders fitted without courses on both wings, finished with a level row and no tile
  for (const f of [0, Math.PI]) k.at(0, 0, 0, f, () => { for (const q of [-1, 1]) {
    const X = u => q * (HW + u), L = WX - HW, zf = D - .45, F = (p, c) => k.face(q > 0 ? p : [...p].reverse(), c, { n: [0, 0, 1] });
    F([[X(0), -3, zf], [X(L), -3, zf], [X(L), WH, zf], [X(0), WH, zf]], mul(C.rock, .35));
    const nx = 8, ny = 7, J = (i, j, s) => (hash(i + (q > 0 ? 40 : 0), j, s + f) - .5), P = (i, j) => [L * (i + (j % 2) * .5 + (i > 0 && i < nx ? J(i, j, 1) * .5 : 0)) / nx, -1.4 + (WH + 1.1) * (j + (j > 0 && j < ny ? J(i, j, 2) * .55 : 0)) / ny];
    for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) {
      const lim = p => [Math.max(.02, Math.min(L, p[0])), Math.min(WH - .28, p[1])], c4 = [lim(P(i, j)), lim(P(i + 1, j)), lim(P(i + 1, j + 1)), lim(P(i, j + 1))], m = [0, 1].map(a => c4.reduce((t, p) => t + p[a], 0) / 4); if (c4[1][0] - c4[0][0] < .12 && c4[2][0] - c4[3][0] < .12) continue;
      const pts = []; c4.forEach((p, a) => { const n = c4[(a + 1) % 4]; for (const t of [.16, .84]) pts.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]); });
      const h = hash(i, j, q + 7), c = k.v(h > .82 ? [.4, .31, .21] : h > .45 ? [.42, .36, .26] : [.33, .31, .25], .14), O = zf + .05 + .05 * hash(i, j, 3), w = pts.map(p => [X(m[0] + (p[0] - m[0]) * .93), m[1] + (p[1] - m[1]) * .93, O]);
      F(w, w.map(p => mul(c, p[1] < m[1] ? .82 : 1.06)));
    }
    for (let i = 0; i < 9; i++) k.box(Math.min(X(L * i / 9), X(L * (i + 1) / 9)) + .015, Math.max(X(L * i / 9), X(L * (i + 1) / 9)) - .015, WH - .28, WH, zf - .3, zf + .1, k.v([.4, .36, .28], .12), { skip: 'bn' });
  } });
  for (const q of [-1, 1]) { k.face([[q * HW, WH - .01, D - .7], [q * WX, WH - .01, D - .7], [q * WX, WH - .01, .7 - D], [q * HW, WH - .01, .7 - D]].slice()[q > 0 ? 'slice' : 'reverse'](), C.grass, { n: [0, 1, 0] }); k.box(q > 0 ? WX : -WX - .01, q > 0 ? WX + .01 : -WX, -3, WH, .45 - D, D - .45, C.rock, { skip: 'bnst' }); }
  // Pavilion
  const F = H + .5;
  k.hall({ xs: [-2.55, -1.15, 1.15, 2.55], zs: [-1.2, 1.2], y: F - .06, h: 2.25, post: .15, n: 9, base: false, tiers: 2, bk: .8, mid: 1, plaque: 0, sides: { front: 'open', back: 'open', left: 'open', right: 'open' }, roof: { W: 4.55, D: 2.85, y: F + 2.85, H: 1.75, R: 2.75, tg: .45, lift: .62, pitch: .36, rows: 5, plate: F + 3.08, step: .42, seg: 10 } });
  k.lantern(0, F + 2.2, 0, 1.1);
  [[-8.6, 3.9, 9.5, 5], [9, 3.7, 11, 9], [8.6, -4.4, 10, 13], [-9.6, -4.6, 11.5, 21]].forEach(([x, z, h, seed]) => k.pine(x, 0, z, { h, lean: 1.1, dir: seed, r: .27, pads: 8, spread: 2.6, seed, sink: 2.5 }));
  void hash; void noise; console.log(k.count()); await k.save('yangyang-naksansa-hongyemun');
}
