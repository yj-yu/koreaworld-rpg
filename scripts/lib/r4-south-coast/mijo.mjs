// Mijo harbour, Namhae: the former ice and cold store by the south harbour, reopened in 2022 as a culture space.
// Sources: built 1986, reopened 2022, four floors, concrete frame, large picture windows, roof light, rusted refrigerant pipes kept at the entrance
// (https://www.knnews.co.kr/news/articleView.php?idxno=1545752, https://knnews.co.kr/news/articleView.php?idxno=1423054, https://xn--ok0b236bp0a.com/place/26832).
// Plan 17 x 45 m and height 18 m from OpenStreetMap (ODbL). Estimated: which windows sit where, stair, pipes, dock, roof plant and colours.
import { createLeveled, addBox, addStrut, ribbon, tube, walls, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, rail, lampPost, TAU } from './parts.mjs';

const WALL = 0xc6c3ba, WALL2 = 0xbcb9b0, CONC = 0xa6a298, RUST = 0x8d5a42, STEEL = 0x8f999c, DARK = 0x3d464a, PANE = 0x587480, WARM = 0xf0dbb0, WHITE = 0xd6d4cd;
export function mijo() {
  const R = createLeveled({ seed: 74, flat: true }), L = placedL(R, { ry: .051 }), { b, d } = L, X = 8.45, Z = 22.45, H = 17;
  const ring = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], F = [0, 4.6, 8.8, 13, H];
  // Openings [from, to, low, high, kind]. Edge 1 is the harbour side, running north to south; edge 2 the south end.
  const OPEN = {
    0: [[2, 4, 9.8, 12, 'w'], [12.6, 15, 1.2, 3.2, 'w'], [12.6, 15, 14.2, 16, 'w']],
    1: [[2.2, 5.8, 0, 3.6, 'gate'], [7.4, 11, 0, 3.6, 'gate'], [14, 25.5, .45, 4, 'glass'], [28.2, 31.4, .05, 3.3, 'door'], [34, 42.6, .45, 4, 'glass'], [15.5, 25.5, 9.4, 12.6, 'pic'], [33.2, 42.4, 9.4, 16, 'pic'], [3, 4.6, 5.8, 7.6, 'w'], [6.6, 8.2, 5.8, 7.6, 'w'], [10.2, 11.8, 5.8, 7.6, 'w'], [15.6, 17.2, 5.8, 7.6, 'w'], [19.2, 20.8, 5.8, 7.6, 'w'], [22.8, 24.4, 5.8, 7.6, 'w']],
    2: [[2, 9.4, .45, 4, 'glass'], [2, 9.4, 9.4, 12.6, 'pic'], [12.6, 14.4, 14.2, 16, 'w']],
    3: [[4, 5.8, 9.8, 11.6, 'w'], [12, 13.8, 9.8, 11.6, 'w'], [24, 32, 5.4, 8.2, 'pic'], [38, 39.8, 9.8, 11.6, 'w']],
  };
  const glow = new Set(['1:2', '1:5', '1:6', '2:0', '3:2', '1:9']);
  walls(ring, (e, i) => {
    const o = OPEN[i], xs = [...new Set([0, e.len, ...o.flatMap(v => [v[0], v[1]])])].sort((a, c) => a - c);
    // Wall cut into strips between opening edges, so nothing overlaps.
    for (let k = 0; k + 1 < xs.length; k++) {
      const s = xs[k], t = xs[k + 1], cut = o.filter(v => v[0] <= s + 1e-6 && v[1] >= t - 1e-6).sort((a, c) => a[2] - c[2]); let y = 0;
      for (const v of cut) { if (v[2] > y + .01) e.quad(b, s, t, y, v[2], 0, WALL); y = v[3]; } e.quad(b, s, t, y, H, 0, WALL);
    }
    e.quad(b, 0, e.len, -4, 0, .04, CONC); if (i !== 1) e.quad(b, 0, e.len, 0, .55, .035, CONC); else for (const [s, t] of [[0, 2.2], [5.8, 7.4], [11, 28.2], [31.4, e.len]]) e.quad(b, s, t, 0, .44, .035, CONC);
    o.forEach(([s, t, y0, y1, kind], k) => {
      const D = kind === 'pic' ? .7 : kind === 'gate' ? .35 : .22, on = glow.has(`${i}:${k}`), M = kind === 'pic' ? DARK : WHITE;
      for (const [a, m] of [[s, 1], [t, -1]]) b.pushQuad(0, e.p(a, y0, 0), e.p(a, y1, 0), e.p(a, y1, -D), e.p(a, y0, -D), kind === 'pic' ? 0x6b5a4c : WALL2, [e.dx * m, 0, e.dz * m]);
      b.pushQuad(0, e.p(s, y1, 0), e.p(t, y1, 0), e.p(t, y1, -D), e.p(s, y1, -D), WALL2, [0, -1, 0]); b.pushQuad(0, e.p(s, y0, 0), e.p(t, y0, 0), e.p(t, y0, -D), e.p(s, y0, -D), WALL2, [0, 1, 0]);
      if (kind === 'gate') { e.quad(b, s, t, y0, y1, -D, 0x7f9296); for (let y = .3; y < y1; y += .3) e.bar(d, s, t, y, y + .04, -D, -D + .04, 0x6d7f83); return; }
      // Large glass: a lit lower part and ceiling line, so night shows rooms and not a flat panel.
      const n = Math.max(1, Math.round((t - s) / (kind === 'w' ? .9 : 1.9)));
      for (let q = 0; q < n; q++) { const a = s + (t - s) * q / n, c = s + (t - s) * (q + 1) / n, lit = on && (q * 7 + k) % 3 !== 1; e.quad(b, a, c, y0, y1, -D, lit ? WARM : PANE, lit ? GLOW : GLASS); if (q) e.bar(kind === 'w' ? d : b, a - .04, a + .04, y0, y1, -D, -D + .1, M); }
      for (const [a, c] of [[y0, y0 + .08], [y1 - .08, y1]]) e.bar(d, s, t, a, c, -D, -D + .1, M); if (y1 - y0 > 2.6) e.bar(d, s, t, y0 + 2.3, y0 + 2.37, -D, -D + .09, M);
      if (kind === 'w') e.bar(b, s - .1, t + .1, y0 - .1, y0, 0, .1, WHITE);
      if (kind === 'door') { for (const q of [.47, .53]) e.bar(d, s + (t - s) * q - .02, s + (t - s) * q + .02, .9, 1.7, -D, -D + .12, STEEL); }
    });
    // Floor lines, formwork joints and long stains under the sills.
    for (const y of [4.6, 8.8, 13]) e.bar(b, 0, e.len, y - .1, y + .1, 0, .05, WALL2);
    const free = (s, y0, y1) => !o.some(v => s > v[0] - .3 && s < v[1] + .3 && y1 > v[2] && y0 < v[3]);
    for (let s = 1.8, k = 0; s < e.len; s += 1.8, k++) for (let f = 0; f < 4; f++) if (free(s, F[f], F[f + 1])) e.quad(d, s - .012, s + .012, F[f] + .1, F[f + 1] - .1, .006, 0xa3a097);
    for (let k = 0; k < Math.round(e.len / 2.4); k++) { const s = 1 + ((k * 7.3 + i * 3.1) % (e.len - 2)), h = 1.2 + (k * 1.9 % 2.4), w = .18 + (k % 3) * .14; if (free(s, H - h, H)) { b.pushQuad(0, e.p(s, H - .02, .012), e.p(s + w, H - .02, .012), e.p(s + w * .75, H - h, .012), e.p(s + w * .3, H - h, .012), k % 4 ? 0xaeaaa0 : 0xa8917c, [e.dz, 0, -e.dx]); } }
  });
  // Roof after an aerial view (viewed only): white decks, a deep open light court, a flat glass roof to the north of it and a long raised hall on the harbour side.
  const cap = .28, Y = H - .05, C = [-6, .4, -4.6, 7.4], S = [-7, -.8, -14.4, -8.6], B = [1.3, X, -10.4, 18.2], top = H + 2.3, deck = (x0, x1, z0, z1, y = Y, hex = 0xcdccc6) => b.pushQuad(0, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], hex, [0, 1, 0]);
  deck(-X, X, -Z, S[2]); deck(-X, S[0], S[2], S[3]); deck(S[1], X, S[2], B[2]); deck(S[1], B[0], B[2], S[3]); deck(-X, B[0], S[3], C[2]); deck(-X, C[0], C[2], C[3]); deck(C[1], B[0], C[2], C[3]); deck(-X, B[0], C[3], Z); deck(B[0], X, B[3], Z); deck(C[0], C[1], C[2], C[3], Y - 8, 0x75796c);
  for (const [p, q, n] of [[[C[0], C[2]], [C[1], C[2]], [0, 0, 1]], [[C[0], C[3]], [C[1], C[3]], [0, 0, -1]], [[C[0], C[2]], [C[0], C[3]], [1, 0, 0]], [[C[1], C[2]], [C[1], C[3]], [-1, 0, 0]]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), P = (t, y, o) => [p[0] + (q[0] - p[0]) * t + n[0] * o, y, p[1] + (q[1] - p[1]) * t + n[2] * o], m = Math.round(l / 2.2); b.pushQuad(0, P(0, Y - 8, 0), P(1, Y - 8, 0), P(1, H + .7, 0), P(0, H + .7, 0), WALL2, n); for (let k = 0; k < m; k++) for (const [u, v] of [[-7.4, -4.6], [-3.6, -.9]]) b.pushQuad(k % 3 === 1 ? GLOW : GLASS, P((k + .1) / m, Y + u, .03), P((k + .9) / m, Y + u, .03), P((k + .9) / m, Y + v, .03), P((k + .1) / m, Y + v, .03), k % 3 === 1 ? WARM : PANE, n); b.pushQuad(0, P(0, Y, -.25), P(1, Y, -.25), P(1, H + .7, -.25), P(0, H + .7, -.25), WALL, n.map(v => -v)); b.pushQuad(0, P(0, H + .7, -.25), P(1, H + .7, -.25), P(1, H + .7, 0), P(0, H + .7, 0), WHITE, [0, 1, 0]); }
  addBox(b, S[0], S[1], Y, H + .5, S[2], S[3], WALL2); b.pushQuad(GLASS, [S[0], H + .52, S[2]], [S[0], H + .52, S[3]], [S[1], H + .52, S[3]], [S[1], H + .52, S[2]], 0x9fb4b8, [0, 1, 0]); for (let k = 0; k <= 6; k++) { const x = S[0] + (S[1] - S[0]) * k / 6, z = S[2] + (S[3] - S[2]) * k / 6; addBox(b, x - .05, x + .05, H + .5, H + .6, S[2], S[3], WHITE); addBox(d, S[0], S[1], H + .5, H + .59, z - .04, z + .04, WHITE); }
  addBox(b, S[0], S[1], Y, H + .35, -8.2, -5.6, 0xc9c8c1);
  for (const [x0, x1, z0, z1] of [[-X, X, -Z, -Z + cap], [-X, X, Z - cap, Z], [-X, -X + cap, -Z + cap, Z - cap], [X - cap, X, -Z + cap, B[2]], [X - cap, X, B[3], Z - cap]]) addBox(b, x0 - .02, x1 + .02, H, H + .8, z0 - .02, z1 + .02, WALL);
  addBox(b, B[0], X + .01, Y, top, B[2], B[3], WALL); addBox(b, B[0] - .15, X + .12, top, top + .22, B[2] - .15, B[3] + .15, WHITE, 0, { bottom: true }); for (let k = 1; k < 16; k++) addBox(d, B[0], X, top + .22, top + .25, B[2] + k * 1.79 - .03, B[2] + k * 1.79 + .03, 0xb9b8b1);
  for (let k = 0; k < 9; k++) { const z = B[2] + 1.4 + k * 3; b.pushQuad(k % 4 === 1 ? GLOW : GLASS, [B[0] - .03, H + .7, z], [B[0] - .03, H + .7, z + 2], [B[0] - .03, H + 1.8, z + 2], [B[0] - .03, H + 1.8, z], k % 4 === 1 ? WARM : PANE, [-1, 0, 0]); }
  addBox(b, 5.2, 7.6, top + .2, top + .7, -8.4, -5.6, 0xa9a29a); addBox(d, 5.4, 7.4, top + .7, top + .74, -8.2, -5.8, 0x7e8380); addBox(b, -7.4, .4, H - .02, H + .25, 20.6, 21.3, 0x757a79);
  addBox(b, -7.4, -4.6, Y, H + 2.4, -20.6, -16.8, WALL); addBox(b, -7.6, -4.4, H + 2.4, H + 2.6, -20.8, -16.6, CONC, 0, { bottom: true }); addBox(b, -4.6, -4.54, H, H + 2, -19.2, -18.2, 0x6b7f86);
  for (const z of [-19.5, -17]) { addBox(b, 3.4, 5.6, H + .3, H + 1.8, z - 1, z + 1, 0xb3b6b2); tube(d, Array.from({ length: 10 }, (_, i) => [4.5 + Math.cos(i / 10 * TAU) * .7, H + 1.83, z + Math.sin(i / 10 * TAU) * .7]), .04, DARK, { sides: 4, closed: true }); }
  // Entrance: concrete canopy, wide steps, kept refrigerant coils on a frame.
  addBox(b, X, X + 2.1, 3.95, 4.2, 5.2, 9.6, CONC, 0, { bottom: true }); addBox(b, X + .05, X + 2, 3.88, 3.95, 6.1, 8.7, WARM, GLOW, { bottom: true });
  for (let k = 0; k < 2; k++) addBox(b, X, X + 1.9 - k * .5, -2, -.02 + (k - 1) * .16, 5.4, 9.4, CONC);
  const cz = 12.4, xo = X + .55; for (let k = 0; k < 9; k++) { const y = 4.5 + k * .42; tube(b, [[xo, y, cz], [xo, y, cz + 7.2]], .07, k % 3 === 1 ? 0x9c6a4c : RUST, { sides: 5 }); const z = k % 2 ? cz : cz + 7.2, s = k % 2 ? -1 : 1; if (k < 8) tube(d, [[xo, y, z], [xo, y + .1, z + s * .18], [xo, y + .32, z + s * .18], [xo, y + .42, z]], .07, RUST, { sides: 5 }); }
  for (const z of [cz + 1, cz + 6.2]) { addStrut(b, [xo + .12, 4.2, z], [xo + .12, 8.3, z], .05, DARK); for (const y of [4.9, 7.9]) addStrut(d, [X, y, z], [xo + .12, y, z], .04, DARK); }
  tube(b, [[xo, 4.5, cz + 7.2], [xo, 2.4, cz + 7.9], [xo, -2, cz + 7.9]], .09, RUST, { sides: 6 }); tube(b, [[xo, 7.86, cz], [xo, 8.05, cz - 2.1], [xo, 13.6, cz - 2.25], [X - .1, 13.9, cz - 2.25]], .09, RUST, { sides: 6 });
  // Ice delivery side: steel hood, dock edge with buffers, hoist beam and hook.
  addBox(b, X, X + 2.6, 3.85, 4.02, -21.2, -10.6, 0x718186, 0, { bottom: true }); for (const z of [-20.8, -16, -11]) addStrut(b, [X + 2.4, 3.9, z], [X, 5.3, z], .045, STEEL);
  for (let k = 0; k < 4; k++) addBox(b, X + .02, X + .22, -.8, -.1, -20.5 + k * 2.6 - .15, -20.5 + k * 2.6 + .15, 0x2f3437);
  addBox(b, X - .2, X + 2.2, 15.2, 15.5, -14.2, -13.95, 0xb98a3f, 0, { bottom: true }); addStrut(b, [X + 1.8, 15.2, -14.08], [X + 1.8, 12.4, -14.08], .025, DARK); addBox(b, X + 1.6, X + 2, 14.7, 15.2, -14.3, -13.86, 0xb98a3f); addBox(d, X + 1.7, X + 1.9, 12.1, 12.4, -14.2, -13.96, DARK);
  // Blank name panel, steel stair on the south end, down pipes, lamps.
  addBox(b, X, X + .12, 5.4, 7.5, 2.3, 4.6, 0x46606b, 0, { bottom: true }); addBox(d, X + .12, X + .14, 6.2, 6.4, 2.6, 4.3, WHITE); addBox(d, X + .12, X + .14, 5.9, 5.98, 2.6, 3.7, WHITE);
  const sx = [-7.6, -2.4], w = 1.15; [[0, 4.6], [4.6, 8.8]].forEach(([y0, y1], k) => { const a = k % 2 ? sx[1] : sx[0], c = k % 2 ? sx[0] : sx[1], z0 = Z + .12, n = 13, z1 = z0 + w;
    for (let j = 0; j < n; j++) { const x = a + (c - a) * j / n, y = y0 + (y1 - y0) * (j + 1) / n; b.pushQuad(0, [x, y, z0], [x, y, z1], [x + (c - a) / n * 1.05, y, z1], [x + (c - a) / n * 1.05, y, z0], 0x7d878a, [0, 1, 0]); }
    for (const z of [z0, z1]) { ribbon(b, [[a, y0, z], [c, y1, z]], .28, DARK); rail(L, [[a, y0 + .1, z], [c, y1 + .1, z]], { h: 1, gap: 1.3, hex: STEEL }); }
    addBox(b, Math.min(c, c + Math.sign(c - a) * 1.1), Math.max(c, c + Math.sign(c - a) * 1.1), y1 - .1, y1, z0, z1, 0x7d878a, 0, { bottom: true }); for (const z of [z1 - .06]) addStrut(b, [c + Math.sign(c - a), -4, z], [c + Math.sign(c - a), y1, z], .06, DARK); });
  for (const [x0, y] of [[-2.35, 4.6], [-8.35, 8.8]]) addBox(b, x0, x0 + .9, y + .02, y + 2.1, Z, Z + .06, 0x6b7f86);
  for (const z of [-22.1, 4.8, 21.9]) addBox(b, X + .02, X + .16, -2, H, z - .07, z + .07, 0x9fa19b);
  for (const z of [-9.6, 10.6]) lampPost(L, X + 1.6, z, 3.4, -1);
  return R;
}
