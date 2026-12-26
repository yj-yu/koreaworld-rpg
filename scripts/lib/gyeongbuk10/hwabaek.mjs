// Gyeongju Hwabaek International Convention Center (2015), 507 Bomun-ro.
// Outline: OpenStreetMap footprint (ODbL) and aerial view. Front, materials, colours: photograph on
// korean.visitkorea.or.kr. Estimated: heights (28 m block, 41 m hall, from the lean of the roofs in the
// aerial view), the south-west and south-east walls, the exact drawing on the curved wall.
import { createLeveled, addBox, slab, edge, walls, ribbon } from '../leveled-kit.mjs';

const H = 28, T = 41; // metres
const SLATE = 0x54555a, BROWN = 0xa77f6b, GREY = 0xc9c7c2, FIN = 0x44474b, PALE = 0xc6c5bf, ROOF = 0xaea593;
const GLASS = 0xa6c3d6, DGLASS = 0x3f504b, WHITE = 0xd5d4cf;

const N = [16.6, -67.2], E = [65.2, -12.3], S = [4.3, 68.8], W = [-73.8, 11.4];
const CURVE = [N, [7, -52.6], [-2.8, -34.6], [-15.8, -14.6], [-24.5, -5.4], [-38, 1.6], [-55, 7.2], W];
const HALL = [[24.5, -45], [59.6, -16.5], [2.6, 53], [-33.2, 25.2]];

function spline(P, n) {
  const at = i => P[Math.max(0, Math.min(P.length - 1, i))], out = [];
  for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  return [...out, P.at(-1)];
}

export function build() {
  const L = createLeveled({ flat: 'all', seed: 10, glass: { rough: .3, metal: .2 } }), { b, d } = L;
  const curve = spline(CURVE, 3);

  // Roof ring round the hall with a parapet.
  const G = 27; // the glass corner covers the first 27 m of the front
  const f = edge(N, E, 1), at = (s, o = 0) => { const p = f.p(s, 0, o); return [p[0], p[2]]; };
  const ring = [...curve, [-47.8, 34.4], [-31.9, 47.7], S, [7.4, 58.2], [2.6, 53], HALL[3], HALL[0], HALL[1], at(73.3)];
  slab(b, ring, H - .5, ROOF);

  // Curved wall: dark fins, some of them pale so that together they draw clouds.
  let len = 0; const acc = [0];
  for (let i = 1; i < curve.length; i++) acc.push(len += Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]));
  const arcs = [[17, 13, 9.5, 5], [17, 13, 3.4, 3], [35, 20, 8, 4.6], [47, 11.5, 11, 5.4], [47, 12, 4.6, 3.4], [66, 17.5, 9, 5], [66, 17, 3.4, 3], [79, 10, 8, 4.6], [94, 14, 9.5, 5], [94, 14, 3.6, 3], [106, 8, 6, 3.4]];
  const pale = (s, y) => arcs.some(([cx, cy, r, w], k) => {
    const dx = (s - cx) * (k % 2 ? 1 : -1), dy = y - cy, a = Math.atan2(dy, dx), q = Math.hypot(dx, dy);
    return a > -2.4 && a < 2.7 && Math.abs(q - r * (1 - (a + 2.4) * .13)) < w * (.35 + .65 * Math.sin((a + 2.4) / 5.1 * Math.PI)) * .5 + .25;
  });
  for (let i = 0; i + 1 < curve.length; i++) {
    const e = edge(curve[i], curve[i + 1], -1), low = i < 5 ? 5.2 : 4.4;
    e.quad(b, 0, e.len, low, H, 0, FIN);
    e.quad(b, 0, e.len, -3, low, -.6, i % 3 === 1 ? 0x5c6a70 : 0x55534f);
    b.pushQuad(0, e.p(0, low, -.6), e.p(e.len, low, -.6), e.p(e.len, low, 0), e.p(0, low, 0), 0x6f6d69, [0, -1, 0]);
    e.bar(b, 0, e.len, H, H + .6, -.5, .35, 0x8e8c87);
    const n = Math.round(e.len / 1.05);
    for (let k = 0; k < n; k++) {
      const s = (k + .5) * e.len / n, x = acc[i] + s;
      // One pale strip for each run of the drawing.
      for (let y = low + .4, from = null; y <= H; y += .4) {
        const on = y < H - .8 && pale(x, y);
        if (on && from === null) from = y;
        if (!on && from !== null) { if (y - from > .5) e.quad(b, s - .3, s + .3, from, y, .07, PALE); from = null; }
      }
      d.pushQuad(0, e.p(s + .5, low, 0), e.p(s + .5, H, 0), e.p(s + .5, H, .32), e.p(s + .5, low, .32), 0x5a5d61);
    }
  }

  // Front: glass corner leaning out over the entrance.
  const lean = y => (y - 5.4) / (H - 5.4) * 1.4 - 1.2;
  const pane = (s0, s1, y0, y1, hex, o = 0) => b.pushQuad(0, f.p(s0, y0, lean(y0) + o), f.p(s0, y1, lean(y1) + o), f.p(s1, y1, lean(y1) + o), f.p(s1, y0, lean(y0) + o), hex);
  const cols = 14, rows = 6, yt = 21.2;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const y0 = 5.4 + r * (yt - 5.4) / rows, v = ((c * 7 + r * 5) % 4) * 0x040404;
    pane(c * G / cols, (c + 1) * G / cols, y0, y0 + (yt - 5.4) / rows, GLASS - v + (r > 2 ? 0x060606 : 0));
  }
  for (let c = 0; c < cols; c++) { pane(c * G / cols, (c + 1) * G / cols, yt, 24.6, DGLASS + (c % 3) * 0x050605); pane(c * G / cols, (c + 1) * G / cols, 24.6, H, 0x5a6864 - (c % 2) * 0x060606); }
  for (let c = 0; c <= cols; c++) { const s = c * G / cols; ribbon(d, [[0, 0, 0], [0, 0, 0]].map((_, k) => f.p(s, k ? H : 5.4, lean(k ? H : 5.4) + .06)), .1, 0x7e8a8e, { across: [f.dx, 0, f.dz] }); }
  for (const y of [5.4, yt, 24.6, H]) ribbon(b, [f.p(0, y, lean(y) + .1), f.p(G, y, lean(y) + .1)], .35, 0x6d7576);
  for (let r = 1; r < rows; r++) { const y = 5.4 + r * (yt - 5.4) / rows; ribbon(d, [f.p(0, y, lean(y) + .06), f.p(G, y, lean(y) + .06)], .1, 0x7e8a8e); }
  for (let k = 0; k < 40; k++) { const s = (k + .5) * G / 40; ribbon(d, [f.p(s, 24.7, lean(24.7) + .25), f.p(s, H, lean(H) + .25)], .14, 0xaab0ac, { across: [f.dx, 0, f.dz] }); }
  b.pushQuad(0, f.p(0, 5.4, -4), f.p(G, 5.4, -4), f.p(G, 5.4, lean(5.4)), f.p(0, 5.4, lean(5.4)), 0x8a8883, [0, -1, 0]);
  f.quad(b, 0, G, -3, 5.4, -4, 0x4d5558);
  for (let c = 0; c < 9; c++) f.quad(b, 1 + c * 2.9, 3.4 + c * 2.9, .3, 3.6, -3.95, c % 3 ? 0x6f838c : 0xb9ae94);
  for (const s of [3, 10, 17.5, 25]) { const p = f.p(s, 0, -1.7); addBox(b, p[0] - .4, p[0] + .4, -3, 5.4, p[2] - .4, p[2] + .4, 0xb9b7b1, 0, { top: false, bottom: false }); }
  // Glass box roof and return.
  b.pushQuad(0, f.p(G, 5.4, -4), f.p(G, H, -4), f.p(G, H, .2), f.p(G, 5.4, -1.2), DGLASS, [f.dx, 0, f.dz]);
  f.bar(b, 0, G, H, H + .6, -.5, .35, 0x7b817f);

  // Front: slate wall inside a brown metal frame with a rounded inner corner.
  const D = -1, F = 73.4, inner = [[G, 22.8], [50, 22.8], [53, 22.3], [55.2, 21], [56.6, 19], [64, 0]];
  const outer = [[G, H], [50, H], [54, H], [60, H], [F, H], [F + 1.4, -3]];
  const face = (pts, hex) => { for (let i = 0; i + 1 < inner.length; i++) b.pushQuad(0, ...pts(i), hex(i), [f.dz, 0, -f.dx]); };
  face(i => [f.p(...inner[i], .3), f.p(...outer[i], .3), f.p(...outer[i + 1], .3), f.p(...inner[i + 1], .3)], i => [BROWN, 0xa37b67, BROWN, 0xab836f, BROWN][i]);
  b.pushTri(0, f.p(64, 0, .3), f.p(F + 1.4, -3, .3), f.p(65, -3, .3), BROWN);
  for (let i = 0; i + 1 < inner.length; i++) b.pushQuad(0, f.p(...inner[i], D), f.p(...inner[i], .3), f.p(...inner[i + 1], .3), f.p(...inner[i + 1], D), 0x6c5044, i < 2 ? [0, -1, 0] : [-f.dx, -.3, -f.dz]);
  // Slate in courses with a few lighter stones, two window slots and the thin light lines of the photograph.
  const right = y => y > 19 ? 56.6 - (y - 19) * .9 + 1.6 : 64 - y * 7.4 / 19 + .6;
  const course = [-3, 4.4, 8, 11.6, 15.2, 19, 22.8];
  for (let i = 0; i + 1 < course.length; i++) {
    const [y0, y1] = [course[i], course[i + 1]], end = i === 5 ? 53 : right(y1);
    const r0 = i === 5 ? 57 : right(y0), n = 5;
    for (let k = 0; k < n; k++) {
      const a = t => G + (r0 - G) * t, c = t => G + (end - G) * t;
      b.pushQuad(0, f.p(a(k / n), y0, D), f.p(c(k / n), y1, D), f.p(c((k + 1) / n), y1, D), f.p(a((k + 1) / n), y0, D), SLATE + ((k * 3 + i * 5) % 4 - 1) * 0x040404, [f.dz, 0, -f.dx]);
    }
  }
  for (let k = 0; k < 26; k++) { const s = 28 + (k * 7.3) % 25, y = 5.5 + (k * 3.7) % 15.5; f.quad(d, s, s + 1.6, y, y + .6, D + .04, k % 2 ? 0x595a5e : 0x34353a); }
  const line = (s0, y0, s1, y1) => s0 === s1 ? f.quad(b, s0, s0 + .16, y0, y1, D + .06, 0x9fa1a2) : f.quad(b, s0, s1, y0, y0 + .16, D + .06, 0x9fa1a2);
  line(38, 6.4, 38, 20); line(45.4, 6.4, 45.4, 20); line(38, 20, 45.5, 20); line(29, 12, 38, 12); line(45.4, 13.6, 58, 13.6); line(33, 12, 33, 22.8); line(50, 5, 50, 13.6);
  f.quad(b, 32.6, 36.6, 5.4, 20.6, D + .16, 0x2b2529); f.quad(b, 33, 36.2, 9.5, 10.6, D + .2, 0x8e3a3c);
  for (const [a, c, y] of [[28.2, 31.6, 16.5], [46.5, 49, 15.6], [51.5, 54, 10]]) f.quad(b, a, c, y, y + .8, D + .06, 0xb8cdd6);
  // Side doors with their glass canopies.
  for (const [s0, s1] of [[29, 34], [44, 52]]) {
    f.quad(b, s0, s1, 0, 3.2, D + .08, 0x6b8089); f.bar(b, s0 - .5, s1 + .5, 3.4, 3.75, D, 1.8, 0xc6ccce);
    for (let s = s0 + 1.25; s < s1; s += 1.25) f.quad(d, s - .05, s + .05, 0, 3.2, D + .12, WHITE);
  }
  for (let s = G + 1.5; s < 52; s += 1.5) f.quad(d, s, s + .05, 22.8, H, .33, 0x7a5a4b);
  for (const y of [24.5, 26.2]) f.quad(d, G, F, y, y + .05, .33, 0x7a5a4b);
  for (let y = 2; y < 24; y += 2) f.quad(d, 64.6 - Math.min(y, 19) * .39, F + 1.1 - y * .045, y, y + .05, .33, 0x7a5a4b);
  f.bar(b, G, F, H, H + .5, -.6, .3, 0x84614f);

  // South-west side: slate over a glazed ground floor (estimated).
  const sw = [W, [-47.8, 34.4], [-31.9, 47.7], S, [10.2, 60.7], [7.4, 58.2]];
  for (let i = 0; i + 1 < sw.length; i++) {
    const e = edge(sw[i], sw[i + 1], -1);
    e.quad(b, 0, e.len, -3, 4.2, 0, 0x5b5a57); e.quad(b, 0, e.len, 4.2, 15, 0, SLATE); e.quad(b, 0, e.len, 15, H, 0, 0x4c4d50);
    e.bar(b, 0, e.len, H, H + .6, -.5, .2, 0x8e8c87);
    if (e.len > 15) for (const y of [7, 13, 19]) { e.quad(b, 3, e.len - 3, y, y + 2, .05, 0x5f7680); for (let s = 5.4; s < e.len - 3; s += 2.4) e.quad(d, s, s + .1, y, y + 2, .09, 0x9ba0a0); }
  }
  // South-east side: lower service strip with loading doors, plant on its roof.
  const se = [HALL[1], [65.2, -12.3], [7.4, 58.2], [2.6, 53]], SH = 16;
  slab(b, se, SH, 0x9d9a93);
  const e = edge(se[1], se[2], 1);
  e.quad(b, 0, e.len, -3, 5.4, 0, 0x6e6c69); e.quad(b, 0, e.len, 5.4, SH, 0, 0xa19f9a); e.bar(b, 0, e.len, SH, SH + .5, -.4, .2, 0x807e79);
  for (let k = 0; k < 9; k++) { const s = 6 + k * 9.4; e.quad(b, s, s + 5, 0, 4.4, .05, k % 3 === 2 ? 0x57666d : 0x8f9396); e.quad(b, s, s + 6.4, 9, 11, .05, 0x566a74); }
  e.bar(b, 4, e.len - 4, 5, 5.35, 0, 2.6, 0xb8b6b0);
  const nook = edge(se[2], se[3], 1); nook.quad(b, 0, nook.len, SH, H, 0, SLATE);
  for (let k = 0; k < 9; k++) { const p = e.p(10 + k * 9, SH, -3.4); addBox(b, p[0] - 1.6, p[0] + 1.6, SH, SH + 2 + k % 3 * .5, p[2] - 1.3, p[2] + 1.3, 0xb5b4af, 0, { bottom: false }); }
  // Brown end of the front frame above the strip.
  const end = edge(E, HALL[1], 1); end.quad(b, 0, end.len, SH, H, 0, 0x8a6654);

  // Exhibition hall.
  walls(HALL, (h, i) => {
    const y0 = i === 1 ? SH : H - .5, hex = i === 3 ? 0x94705e : GREY;
    h.quad(b, 0, h.len, y0, T, 0, hex); h.bar(b, 0, h.len, T, T + .5, -.5, .12, 0xb3b1ab);
    const line = i === 3 ? 0x7a5a4b : 0xa5a39e;
    for (let y = y0 + 2.2; y < T; y += 2.2) h.quad(d, 0, h.len, y, y + .06, .03, line);
    for (let s = 4.6; s < h.len; s += 4.6) h.quad(d, s, s + .06, y0, T, .03, line);
  });
  slab(b, HALL, T, 0xcfccc3);
  const r = edge(HALL[3], HALL[0], 1);
  for (let k = 0; k < 18; k++) { const s = 4 + k * 4.75; b.pushQuad(0, r.p(s, T + .12, -3), r.p(s, T + .12, -42.5), r.p(s + 1.9, T + .12, -42.5), r.p(s + 1.9, T + .12, -3), 0x77716a, [0, 1, 0]); }

  // White steel and glass canopy at the corner entrance.
  const c = edge([9, -56], [1, -42], -1);
  for (const s of [0, 7.8, 15.6]) for (const o of [2, 9]) { const p = c.p(s, 0, o); addBox(b, p[0] - .16, p[0] + .16, -3, 4.3, p[2] - .16, p[2] + .16, WHITE, 0, { top: false, bottom: false }); }
  c.bar(b, -.6, 16.2, 4.3, 4.65, 1, 9.6, WHITE);
  for (let k = 0; k < 8; k++) b.pushQuad(0, c.p(k * 2, 4.7, 1.4), c.p(k * 2, 4.7, 9.2), c.p(k * 2 + 1.7, 4.7, 9.2), c.p(k * 2 + 1.7, 4.7, 1.4), 0xa9bdc6, [0, 1, 0]);
  return L;
}
