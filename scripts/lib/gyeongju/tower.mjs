// Gyeongju Tower. 82 m square glass tower with the nine-storey wooden pagoda of
// Hwangnyongsa cut out through it from north to south. Read off an aerial view (looked at
// only, not stored): 35 m square plan, white roof ring round a 19 by 21 m opening, braced
// steel bay between glass corners on the east side, two window rows in the top fifth,
// paved base. The west side is taken as a copy of the east one. Void steps estimated.
import { edge, tube, slab, addBox, addStrut, GLASS, GLOW } from '../leveled-kit.mjs';
import { block, kit } from './parts.mjs';

export function build() {
  const L = kit({ flat: true, glass: { rough: .16, metal: .42 }, emissive: [1, .8, .5], seed: 21 }), { b, d } = L;
  const W = 17.6, D = 17.6, SX = 9.3, SZ = 10.5, H = 82, G = .3;
  // Half width of the void at height y: nine bodies with swept roofs, then a finial.
  const cut = [];
  let y = G, w = 11.4;
  for (let i = 0; i < 9; i++) {
    const h = 7.7 - i * .36, next = w - .86, out = 3.7 - i * .15;
    cut.push([y, w], [y + h * .55, w], [y + h * .66, w + out], [y + h * .7, w + out + .12], [y + h * .8, w + out * .4]);
    y += h; w = next;
    if (i < 8) cut.push([y, w]);
  }
  cut.push([y - .05, 2.2], [y + .9, .75]);
  const tip = 71.2, n = 4;
  for (let i = 0; i < n; i++) { const t = y + 1.3 + i * (tip - y - 2.6) / n; cut.push([t, .4], [t + .3, 1.05 - i * .09], [t + .62, .4]); }
  cut.push([tip - .6, .3], [tip, .04]);
  const hw = q => { if (q >= tip) return 0; let i = 1; while (cut[i][0] < q) i++; const [a, u] = cut[i - 1], [e, v] = cut[i]; return u + (v - u) * (q - a) / (e - a || 1); };
  const rows = []; for (let r = 0; r <= 19; r++) rows.push(G + r * (H - G) / 19);
  const levels = [...rows, ...cut.map(c => c[0])].sort((p, q) => p - q).filter((v, i, a) => !i || v - a[i - 1] > .004);
  const cols = 11, step = 2 * W / cols, xs = Array.from({ length: cols + 1 }, (_, i) => -W + i * step);
  const tint = [0x64838f, 0x6d8c97, 0x5c7b88, 0x75949d];
  const paneOf = (r, c) => tint[(r * 7 + c * 3 + ((r * c) >> 1)) % 4];
  const lit = (r, c) => r === 17 || r === 16 || ((r * 13 + c * 7) % 41 === 0 && r > 0 && r < 15);
  for (const f of [1, -1]) {
    const z = f * D, q = (k, x0, x1, x2, x3, y0, y1, hex, o = 0) => k.pushQuad(hex.glow ? GLOW : hex.m ? 0 : GLASS, [x0, y0, z + f * o], [x1, y0, z + f * o], [x2, y1, z + f * o], [x3, y1, z + f * o], hex.c, [0, 0, f]);
    for (let i = 0; i + 1 < levels.length; i++) {
      const y0 = levels[i], y1 = levels[i + 1], h0 = hw(y0), h1 = hw(y1), r = rows.findIndex((v, k) => rows[k + 1] > y0 + .002);
      for (const s of [-1, 1]) for (let c = 0; c < cols; c++) {
        // columns counted from the outer edge toward the void
        const x0 = W - c * step, x1 = W - (c + 1) * step, hi = Math.max(h0, h1);
        if (x0 <= 0) break;
        const last = x1 < hi || x1 <= 0, a = last ? h0 : x1, e = last ? h1 : x1;
        q(b, s * x0, s * a, s * e, s * x0, y0, y1, lit(r, s > 0 ? c : 10 - c) ? { glow: 1, c: r > 15 ? 0x7f9ba2 : 0x708d96 } : { c: paneOf(r, s > 0 ? c : cols - 1 - c) });
        if (last) break;
      }
    }
    // Mullions and floor bands stop at the cut edge.
    for (const x of xs) {
      let open = null;
      for (const v of [...levels, H]) {
        const free = Math.abs(x) >= hw(Math.min(v, H)) + .02 && v < H;
        if (free && open === null) open = v;
        if (!free && open !== null) { if (v - open > .4) edgeBar(Math.abs(x) > W - .1 ? b : d, x, open, v); open = null; }
      }
    }
    function edgeBar(k, x, y0, y1) { addBox(k, x - .07, x + .07, y0, y1, z, z + f * .16, 0xcfd3d2); }
    rows.forEach((v, r) => {
      if (r === 0) return;
      for (const s of [-1, 1]) for (const [v0, t, k, o] of [[v, .13, b, .2], [v - (H - G) / 38, .05, d, .1]]) {
        const h = Math.max(hw(v0 - t), hw(Math.min(v0 + t, H)));
        q(k, s * W, s * h, s * h, s * W, v0 - t, v0 + t, { m: 1, c: 0xd2d5d3 }, o);
        for (const e of [-1, 1]) k.pushQuad(0, [s * W, v0 + e * t, z], [s * h, v0 + e * t, z], [s * h, v0 + e * t, z + f * o], [s * W, v0 + e * t, z + f * o], 0xc6cac8, [0, e, 0]);
      }
    });
    // Bright metal trim around the cut, with a thin light line for the night.
    for (const s of [-1, 1]) {
      const line = cut.map(([v, h]) => [s * h, v, z + f * .12]);
      tube(b, line, .17, 0xd8d8d3, { sides: 3 });
      for (let i = 0; i + 1 < cut.length; i++) {
        const [y0, h0] = cut[i], [y1, h1] = cut[i + 1], l = Math.hypot(y1 - y0, h1 - h0) || 1, nx = (y1 - y0) / l * .13, ny = -(h1 - h0) / l * .13, zz = z + f * .31;
        b.pushQuad(GLOW, [s * (h0 + nx), y0 + ny, zz], [s * (h0 - nx), y0 - ny, zz], [s * (h1 - nx), y1 - ny, zz], [s * (h1 + nx), y1 + ny, zz], 0xf4e2b8, [0, 0, f]);
      }
    }
  }
  // Faces of the cut: whole depth where the void is wider than the roof shaft, else only
  // through the north and south walls. The shaft takes over between them.
  const all = [...cut, [H, 0]];
  for (let i = 0; i + 1 < all.length; i++) for (const s of [-1, 1]) {
    const [y0, h0] = all[i], [y1, h1] = all[i + 1], c = i % 5 === 0 ? 0xc3c8c7 : (h1 > h0 ? 0xb3b9b9 : 0xced1cd), k = y0 > 55 ? d : b;
    const face = (q0, q1, z0, z1, hex) => b.pushQuad(0, [s * q0, y0, z0], [s * q0, y0, z1], [s * q1, y1, z1], [s * q1, y1, z0], hex);
    if (y1 <= tip) for (const f of [-1, 1]) (k === d && y0 > tip - 6 ? d : b).pushQuad(0, [s * h0, y0, f * D], [s * h0, y0, f * SZ], [s * h1, y1, f * SZ], [s * h1, y1, f * D], c);
    if (Math.max(h0, h1) > SX) face(Math.max(h0, SX), Math.max(h1, SX), -SZ, SZ, c);
    if (Math.min(h0, h1) < SX && y1 - y0 > .01) for (const f of [-1, 1]) b.pushQuad(0, [s * Math.min(h0, SX), y0, f * SZ], [s * SX, y0, f * SZ], [s * SX, y1, f * SZ], [s * Math.min(h1, SX), y1, f * SZ], 0xb9bfbe, [0, 0, -f]);
  }
  for (const s of [-1, 1]) for (let i = 0, y0 = null; i < all.length; i++) {
    const free = i + 1 < all.length && Math.max(all[i][1], all[i + 1][1]) <= SX;
    if (free && y0 === null) y0 = all[i][0];
    if (!free && y0 !== null) { b.pushQuad(0, [s * SX, y0, -SZ], [s * SX, y0, SZ], [s * SX, all[i][0], SZ], [s * SX, all[i][0], -SZ], 0xb0b7b6, [-s, 0, 0]); y0 = null; }
  }
  // East and west sides: glass corners, a braced steel bay set back between them, and the
  // glazed top storeys across the full width.
  const TOP = rows[15], V = 10.5, cw = (D - V) / 2;
  for (const s of [-1, 1]) {
    const e = edge([s * W, s * D], [s * W, -s * D], -1), len = 2 * D;
    for (let r = 0; r < 19; r++) {
      const on = r === 16 || r === 17, n = r < 15 ? 2 : 5;
      for (const [s0, s1] of r < 15 ? [[0, D - V], [D + V, len]] : [[0, len]]) for (let c = 0; c < n; c++) e.quad(b, s0 + (s1 - s0) * c / n, s0 + (s1 - s0) * (c + 1) / n, rows[r], rows[r + 1], 0, on ? 0x7f9ba2 : paneOf(r + 2, c + (s0 ? 3 : 0)), on ? GLOW : GLASS);
      if (r) for (const [s0, s1] of r < 15 ? [[0, D - V], [D + V, len]] : [[0, len]]) e.bar(b, s0, s1, rows[r] - .13, rows[r] + .13, 0, .18, 0xd2d5d3);
      if (r < 15) e.quad(b, D - V, D + V, rows[r], rows[r + 1], -2.2, r % 3 === 0 ? 0x4a5a5e : 0x56686c, GLASS);
    }
    for (const c of [cw, 2 * cw, D + V, D + V + cw]) e.quad(d, c - .07, c + .07, G, TOP, .12, 0xcfd3d2);
    for (let c = 1; c < 20; c++) e.quad(d, len * c / 20 - .07, len * c / 20 + .07, TOP, H, .12, 0xcfd3d2);
    // Posts, beams and braces of the open bay.
    const x = s * (W - .5), lv = [G, 13, 26, 39, 52, TOP], posts = [-V + .3, -3.5, 3.5, V - .3];
    for (const z of posts) addBox(b, x - .3, x + .3, G, TOP, z - .3, z + .3, 0xb7bdbb);
    for (let i = 1; i < lv.length - 1; i++) addBox(b, x - .4, x + .4, lv[i] - .4, lv[i] + .4, -V, V, 0xe4e5e1, 0, { bottom: true });
    for (let i = 0; i + 1 < lv.length; i++) for (let j = 0; j < 3; j++) { const m = (posts[j] + posts[j + 1]) / 2; for (const z of [posts[j], posts[j + 1]]) addStrut(b, [x, lv[i] + .3, z], [x, lv[i + 1] - .4, m], .16, 0xc9cdca); }
    for (const f of [1, -1]) addBox(b, s * (W - .1), s * (W + .24), G, H + .5, f * (D - .1), f * (D + .24), 0xd6d7d3);
    b.pushQuad(0, [s * W, TOP, -V], [s * W, TOP, V], [s * (W - 2.2), TOP, V], [s * (W - 2.2), TOP, -V], 0x9ea5a4, [0, -1, 0]);
    for (const f of [-1, 1]) b.pushQuad(0, [s * W, G, f * V], [s * (W - 2.2), G, f * V], [s * (W - 2.2), TOP, f * V], [s * W, TOP, f * V], 0xaab1b0, [0, 0, -f]);
  }
  // White roof ring with parapets on both edges and a few small hatches.
  for (const [x0, x1, z0, z1] of [[-W, W, SZ, D], [-W, W, -D, -SZ], [-W, -SX, -SZ, SZ], [SX, W, -SZ, SZ]]) slab(b, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], H - .05, 0xd3d6cf);
  const ring = (a, c, t, h) => { for (const f of [-1, 1]) { addBox(b, -a, a, H - .5, H + h, Math.min(f * c, f * (c - t)), Math.max(f * c, f * (c - t)), 0xe6e7e2, 0, { bottom: true }); addBox(b, Math.min(f * a, f * (a - t)), Math.max(f * a, f * (a - t)), H - .5, H + h, -c + Math.abs(t), c - Math.abs(t), 0xe6e7e2, 0, { bottom: true }); } };
  ring(W + .25, D + .25, .55, .7); ring(SX + .4, SZ + .4, .4, .55);
  for (const [x, z] of [[-13, -14.6], [-13, 13.4], [12, -13.4], [12, 13.8], [12.4, -2]]) addBox(b, x - 1.1, x + 1.1, H - .05, H + .5, z - .45, z + .45, 0x7e8684);
  // Podium on the mapped square, with steps on the two open sides.
  addBox(b, -23.4, 23.4, -4, G, -23.4, 23.4, 0xb5b0a5);
  for (const f of [1, -1]) for (let i = 1; i < 8; i++) addBox(b, ...(f > 0 ? [23.4, 23.4 + i * .38] : [-23.4 - i * .38, -23.4]), -4, G - i * .16, -9, 9, i % 2 ? 0xaaa59a : 0xb7b2a7);
  for (let i = -4; i <= 4; i++) { addBox(d, i * 5 - .04, i * 5 + .04, G, G + .012, -23.4, -D, 0x918c82); addBox(d, i * 5 - .04, i * 5 + .04, G, G + .012, D, 23.4, 0x918c82); }
  for (const k of [-20, -15, 15, 20]) for (const [x0, x1, z0, z1] of [[-23.4, 23.4, k - .04, k + .04]]) addBox(d, x0, x1, G, G + .012, z0, z1, 0x918c82);
  // Entrance fronts at the two feet of the north and south walls.
  for (const s of [-1, 1]) for (const f of [-1, 1]) {
    addBox(b, s > 0 ? 12.4 : -16.8, s > 0 ? 16.8 : -12.4, 3.35, 3.6, f > 0 ? D : -D - 2.2, f > 0 ? D + 2.2 : -D, 0xd2d3cf, 0, { bottom: true });
    for (const x of [12.7, 16.5]) block(d, s * x, G, f * (D + 1.9), .14, 3.05, .14, 0xc4c8c7);
    b.pushQuad(GLOW, [s * 12.8, G, f * (D + .22)], [s * 16.4, G, f * (D + .22)], [s * 16.4, 3.2, f * (D + .22)], [s * 12.8, 3.2, f * (D + .22)], 0xe2cf9f, [0, 0, f]);
    for (let k = 0; k <= 4; k++) d.pushQuad(0, [s * (12.8 + k * .9) - .05, G, f * (D + .25)], [s * (12.8 + k * .9) + .05, G, f * (D + .25)], [s * (12.8 + k * .9) + .05, 3.2, f * (D + .25)], [s * (12.8 + k * .9) - .05, 3.2, f * (D + .25)], 0x7b8486, [0, 0, f]);
  }
  for (const s of [-1, 1]) for (const z of [-14, 0, 14]) { block(d, s * 10.6, G, z, .22, .75, .22, 0x6e7272); block(d, s * 10.6, G + .75, z, .24, .1, .24, 0xf4e2b8); }
  return L;
}
