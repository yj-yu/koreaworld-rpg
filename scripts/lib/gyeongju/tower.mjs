// Gyeongju Tower. 82 m glass slab with the nine-storey wooden pagoda of
// Hwangnyongsa cut out through it. Slab width, depth and void steps estimated.
import { edge, tube, slab, addBox, GLASS, GLOW } from '../leveled-kit.mjs';
import { block, kit } from './parts.mjs';

export function build() {
  const L = kit({ glass: { rough: .16, metal: .42 }, emissive: [1, .8, .5], seed: 21 }), { b, d } = L;
  const W = 19.5, D = 8.6, H = 82, G = .3;
  // Half width of the void at height y: nine bodies with swept roofs, then a finial.
  const cut = [];
  let y = G, w = 11.4;
  for (let i = 0; i < 9; i++) {
    const h = 7.7 - i * .36, next = w - .86, out = 3.7 - i * .15;
    cut.push([y, w], [y + h * .55, w], [y + h * .66, w + out], [y + h * .7, w + out + .12], [y + h * .78, w + out * .5], [y + h * .88, w + out * .16]);
    y += h; w = next;
    if (i < 8) cut.push([y, w]);
  }
  cut.push([y - .05, 2.2], [y + .9, .75]);
  const tip = 71.2, n = 6;
  for (let i = 0; i < n; i++) { const t = y + 1.3 + i * (tip - y - 2.6) / n; cut.push([t, .4], [t + .3, 1.05 - i * .09], [t + .62, .4]); }
  cut.push([tip - .6, .3], [tip, .04]);
  const hw = q => { if (q >= tip) return 0; let i = 1; while (cut[i][0] < q) i++; const [a, u] = cut[i - 1], [e, v] = cut[i]; return u + (v - u) * (q - a) / (e - a || 1); };
  const rows = []; for (let r = 0; r <= 19; r++) rows.push(G + r * (H - G) / 19);
  const levels = [...rows, ...cut.map(c => c[0])].sort((p, q) => p - q).filter((v, i, a) => !i || v - a[i - 1] > .004);
  const cols = 15, step = 2 * W / cols, xs = Array.from({ length: cols + 1 }, (_, i) => -W + i * step);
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
        q(b, s * x0, s * a, s * e, s * x0, y0, y1, lit(r, s > 0 ? c : 20 - c) ? { glow: 1, c: r > 15 ? 0x7f9ba2 : 0x708d96 } : { c: paneOf(r, s > 0 ? c : cols - 1 - c) });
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
      tube(b, line, .17, 0xd8d8d3, { sides: 4 });
      for (let i = 0; i + 1 < cut.length; i++) {
        const [y0, h0] = cut[i], [y1, h1] = cut[i + 1], l = Math.hypot(y1 - y0, h1 - h0) || 1, nx = (y1 - y0) / l * .13, ny = -(h1 - h0) / l * .13, zz = z + f * .31;
        b.pushQuad(GLOW, [s * (h0 + nx), y0 + ny, zz], [s * (h0 - nx), y0 - ny, zz], [s * (h1 - nx), y1 - ny, zz], [s * (h1 + nx), y1 + ny, zz], 0xf4e2b8, [0, 0, f]);
      }
    }
  }
  // Faces of the cut running through the depth.
  for (let i = 0; i + 1 < cut.length; i++) for (const s of [-1, 1]) {
    const [y0, h0] = cut[i], [y1, h1] = cut[i + 1], c = i % 7 === 0 ? 0xc3c8c7 : (h1 > h0 ? 0xb3b9b9 : 0xced1cd);
    b.pushQuad(0, [s * h0, y0, D], [s * h0, y0, -D], [s * h1, y1, -D], [s * h1, y1, D], c);
    if (Math.abs(h1 - h0) < .01 && y1 - y0 > 2) for (let k = 1; k < 6; k++) { const z = -D + k * 2 * D / 6; addBox(d, s * h0 - s * .06, s * h0, y0, y1, z - .05, z + .05, 0x8f9696); }
  }
  // End walls, corner frames, roof.
  for (const s of [-1, 1]) {
    const e = edge([s * W, s * D], [s * W, -s * D], 1), nc = 7;
    for (let r = 0; r < 19; r++) for (let c = 0; c < nc; c++) { const on = r === 16 || r === 17; e.quad(b, c * 2 * D / nc, (c + 1) * 2 * D / nc, rows[r], rows[r + 1], 0, on ? 0x7f9ba2 : paneOf(r + 2, c), on ? GLOW : GLASS); }
    for (let c = 1; c < nc; c++) addBox(d, s * W, s * (W + .14), G, H, -D + c * 2 * D / nc - .06, -D + c * 2 * D / nc + .06, 0xcfd3d2);
    for (let r = 1; r < 19; r++) addBox(b, s * W, s * (W + .18), rows[r] - .13, rows[r] + .13, -D, D, 0xd2d5d3);
    for (const f of [1, -1]) addBox(b, s * (W - .1), s * (W + .24), G, H + .5, f * (D - .1), f * (D + .24), 0xd6d7d3);
  }
  slab(b, [[-W, -D], [W, -D], [W, D], [-W, D]], H - .15, 0x9da2a0);
  for (const [x0, x1, z0, z1] of [[-W, W, D - .3, D + .25], [-W, W, -D - .25, -D + .3], [-W - .25, -W + .3, -D, D], [W - .3, W + .25, -D, D]]) addBox(b, x0, x1, H - .5, H + .6, z0, z1, 0xd4d5d1, 0, { bottom: true });
  addBox(b, -8, 8, H - .2, H + 2.4, -4, 4, 0xb9bdbb); addBox(d, -13, -10, H - .2, H + 1.6, -3, 3, 0xa9adab); addBox(d, 10, 13, H - .2, H + 1.6, -3, 3, 0xa9adab);
  for (const x of [-7, 7]) tube(b, [[x, H + 2, 0], [x, H + 3, 0]], .07, 0xc8cac8, { sides: 5 });
  // Podium on the mapped square, with steps on the two open sides.
  addBox(b, -23.4, 23.4, -4, G, -23.4, 23.4, 0xb5b0a5);
  for (const f of [1, -1]) for (let i = 1; i < 8; i++) addBox(b, -9, 9, -4, G - i * .16, f * 23.4, f * (23.4 + i * .38), i % 2 ? 0xaaa59a : 0xb7b2a7);
  for (let i = -4; i <= 4; i++) { addBox(d, i * 5 - .04, i * 5 + .04, G, G + .012, -23.4, -10, 0x918c82); addBox(d, i * 5 - .04, i * 5 + .04, G, G + .012, 10, 23.4, 0x918c82); }
  for (const k of [-20, -15, 15, 20]) for (const [x0, x1, z0, z1] of [[-23.4, 23.4, k - .04, k + .04]]) addBox(d, x0, x1, G, G + .012, z0, z1, 0x918c82);
  // Lobby fronts inside the open passage and at the slab feet.
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      addBox(b, s * 13.2, s * 17.4, 3.35, 3.6, f * D, f * (D + 2.2), 0xd2d3cf, 0, { bottom: true });
      for (const x of [13.5, 17.1]) block(d, s * x, G, f * (D + 1.9), .14, 3.05, .14, 0xc4c8c7);
      b.pushQuad(GLOW, [s * 13.6, G, f * (D + .22)], [s * 17, G, f * (D + .22)], [s * 17, 3.2, f * (D + .22)], [s * 13.6, 3.2, f * (D + .22)], 0xe2cf9f, [0, 0, f]);
      for (let k = 0; k <= 4; k++) addBox(d, s * (13.6 + k * .85) - .05, s * (13.6 + k * .85) + .05, G, 3.2, f * (D + .22), f * (D + .3), 0x7b8486);
    }
    // slim bronze lamp posts along the passage
    for (const z of [-7, 0, 7]) { block(d, s * 10.6, G, z, .22, .75, .22, 0x6e7272); block(d, s * 10.6, G + .75, z, .24, .1, .24, 0xf4e2b8); }
  }
  return L;
}
