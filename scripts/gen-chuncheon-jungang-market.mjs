// Chuncheon Jungang Market (also called Nangman Market): two long commercial blocks with a roofed shopping lane between them.
// Origin is the lane centre, long axis on Z; the wide main street lies at -Z. Block plans follow the regional footprints.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1960, emissive: [0.95, 0.72, 0.42], rough: 0.8 });
// ground heights over the origin on a coarse grid, sampled from the terrain
const GX = [-41, -22, -2.5, 2.5, 18, 35], GZ = [-51, -34, -17, 0, 17, 34, 51], G0 = 93.9;
const G = [[93.01, 91.7, 90.78, 90.55, 90.35, 91.02], [93.77, 92.49, 91.57, 91.33, 91.17, 91.93], [94.96, 93.65, 92.69, 92.45, 92.33, 92.74], [94.82, 94.75, 93.95, 93.82, 93.74, 93.68], [93.42, 93.45, 93.91, 94, 94, 94], [91.7, 92.38, 93.6, 93.88, 94, 93.82], [91.45, 92.33, 93.49, 93.75, 93.77, 93.02]];
const cell = (A, v) => { let i = 0; while (i < A.length - 2 && v > A[i + 1]) i++; return [i, Math.min(1, Math.max(0, (v - A[i]) / (A[i + 1] - A[i])))]; };
const ground = (x, z) => { const [i, u] = cell(GX, x), [j, v] = cell(GZ, z); return lerp(lerp(G[j][i], G[j][i + 1], u), lerp(G[j + 1][i], G[j + 1][i + 1], u), v) - G0; };

const WALLS = ['#c9c1b0', '#b9b4aa', '#d2cab8', '#a9a59c', '#c0b096', '#9f8d7c'], GLASS = '#3b4a52';
const SIGNS = ['#a8322a', '#1f5f8c', '#d9a92c', '#2f7a4d', '#e8e4d8', '#b9552a', '#5b3b7c', '#1c6f73'], AWN = ['#b4402f', '#2f6d93', '#3c7d53', '#c98f2e', '#7c7f86'];
const GOODS = ['#a34b31', '#c7a042', '#5f7f46', '#8c6a4b', '#b8b2a4', '#6d4c74'];
const WORDS = ['건어물', '곡물', '한복', '그릇', '방앗간', '정육', '이불', '국수', '과일', '신발', '반찬', '약초'];
const TOP = 10.4; // roof level over the origin
let word = 0;

/** One shop front in a face frame: u runs a..c, y is the floor there. */
function shop(a, c, y, { lane = false, text = false, open = true, wall }) {
  const w = c - a, sg = SIGNS[Math.floor(K.rng() * SIGNS.length)], y1 = y + 2.75, y2 = y + 3.65, d = 0.7;
  K.q([a, y - 3, 0], [c, y - 3, 0], [c, y + 0.05, 0], [a, y + 0.05, 0], '#77736b');
  for (const x of [a, c - 0.22]) K.q([x, y, 0], [x + 0.22, y, 0], [x + 0.22, y2, 0], [x, y2, 0], wall, 0.85);
  const p = a + 0.22, q = c - 0.22;
  if (open) {
    K.glow([p, y + 0.9, -d], [q, y + 0.9, -d], [q, y1, -d], [p, y1, -d], '#c9a878', 0.42 + K.rng() * 0.3);
    K.q([p, y, -d], [q, y, -d], [q, y + 0.9, -d], [p, y + 0.9, -d], '#6b5a48', 0.6);
    for (const x of [p, q]) K.q([x, y, 0], [x, y, -d], [x, y1, -d], [x, y1, 0], wall, 0.45);
    // stepped stalls with crates
    const n = 2;
    for (let i = 0; i < n; i++) { const x = lerp(p, q, (i + 0.12) / n), e = lerp(p, q, (i + 0.88) / n); K.box(x, e, y, y + 0.62 + K.rng() * 0.2, -0.45, 0.5, '#8a7a66', 'sew', 0.8); K.box(x + 0.05, e - 0.05, y + 0.6, y + 0.95, -0.4, 0.4, GOODS[Math.floor(K.rng() * 6)], 'st'); }
  } else {
    for (let i = 0; i < 4; i++) K.q([p, y + i * 0.69, -0.12], [q, y + i * 0.69, -0.12], [q, y + i * 0.69 + 0.66, -0.12], [p, y + i * 0.69 + 0.66, -0.12], '#8d9296', i % 2 ? 0.9 : 1.05);
  }
  K.box(a + 0.06, c - 0.06, y1, y2, 0, 0.24, sg, 'sewtb');
  if (text) K.sign(WORDS[word++ % WORDS.length], (a + c) / 2, y1 + 0.18, 0.56, 0.252, sg === '#e8e4d8' || sg === '#d9a92c' ? '#2a2623' : '#f1ece0', { glow: false, weight: 0.07 });
  if (!lane) { const col = AWN[Math.floor(K.rng() * AWN.length)], n = 1; for (let i = 0; i < n; i++) { const x = lerp(a, c, i / n), e = lerp(a, c, (i + 1) / n); K.q([x, y1 - 0.42, 1.5], [e, y1 - 0.42, 1.5], [e, y1 + 0.02, 0.24], [x, y1 + 0.02, 0.24], col, i ? 1 : 0.82); } K.q([a, y1 - 0.66, 1.5], [c, y1 - 0.66, 1.5], [c, y1 - 0.42, 1.5], [a, y1 - 0.42, 1.5], col, 1.1); }
  return w;
}

/** Street cladding above the shops: pale square panels, a low window strip, louvres or tan roundels, teal coping. */
function cladding(a, c, b, top, i, n) {
  const W = '#d3d4cf', J = '#a7aaa7', s = b + 0.35, h = b + 1.75, m = (a + c) / 2, kind = i % 3, strip = i % 2 === 0;
  K.q([a, b, 0], [c, b, 0], [c, top, 0], [a, top, 0], W, 0.97 + (i % 2) * 0.05);
  for (const y of [h + 0.55, (h + 0.55 + top) / 2]) K.q([a, y - 0.025, 0.02], [c, y - 0.025, 0.02], [c, y + 0.025, 0.02], [a, y + 0.025, 0.02], J);
  for (const x of [a, m]) K.q([x - 0.025, h + 0.3, 0.02], [x + 0.025, h + 0.3, 0.02], [x + 0.025, top, 0.02], [x - 0.025, top, 0.02], J);
  if (strip) { K.q([a + 0.2, s, 0.04], [c - 0.2, s, 0.04], [c - 0.2, h, 0.04], [a + 0.2, h, 0.04], '#3f7f93', 0.85 + K.rng() * 0.3); for (const x of [lerp(a, c, 0.33), lerp(a, c, 0.67)]) K.q([x - 0.04, s, 0.06], [x + 0.04, s, 0.06], [x + 0.04, h, 0.06], [x - 0.04, h, 0.06], '#c9d0d0'); }
  else K.box(a + 0.4, c - 0.4, s, h, 0.02, 0.18, SIGNS[Math.floor(K.rng() * SIGNS.length)], 'sewtb');
  const y0 = h + 0.75, y1 = top - 0.55, r = (y1 - y0) / 2;
  if (kind === 1) for (const x of [m - 1.7, m, m + 1.7]) for (let j = 1; j < 2; j++) K.q([x - 0.78, y0 + 0.4 + j * (r - 0.4), 0.05], [x + 0.78, y0 + 0.4 + j * (r - 0.4), 0.05], [x + 0.78, y0 + 0.34 + (j + 1) * (r - 0.4), 0.05], [x - 0.78, y0 + 0.34 + (j + 1) * (r - 0.4), 0.05], '#85827e', 0.95 + j * 0.1);
  if (kind === 2) {
    const e = r + 0.25, y = (y0 + y1) / 2; K.box(m - e, m + e, y - e, y + e, 0, 0.12, '#d2a274', 'sewt');
    for (const [q, col, z] of [[r * 0.86, '#b98a5e', 0.14], [r * 0.72, '#dcdcd6', 0.16]]) for (let j = 0; j < 10; j++) { const t = v => [m + Math.cos(v / 10 * 6.2832) * q, y + Math.sin(v / 10 * 6.2832) * q, z]; K.t([m, y, z], t(j), t(j + 1), col); }
    const d = r * 0.34; K.q([m - d, y, 0.18], [m, y - d, 0.18], [m + d, y, 0.18], [m, y + d, 0.18], '#c98f58');
  }
  K.box(a, c, top - 0.02, top + 0.16, -0.12, 0.1, '#2e6f86', 'st');
}

/** Street or lane elevation from p to q, floors of shops over ground that slopes. */
function front(p, q, { lane = false, unit = 6.2, texts = 3, back = false } = {}) {
  K.face(p, q, 0, w => {
    const n = Math.round(w / unit), at = u => ground(lerp(p[0], q[0], u / w), lerp(p[1], q[1], u / w)); let wall = WALLS[0];
    for (let i = 0; i < n; i++) {
      const a = w * i / n, c = w * (i + 1) / n, y = Math.max(at(a), at(c)) + 0.1, m = (a + c) / 2;
      if (i % 4 === 0) wall = WALLS[Math.floor(K.rng() * WALLS.length)];
      shop(a, c, y, { lane, wall, text: i % texts === 1, open: K.rng() > (back ? 0.4 : 0.12) });
      const b = y + 3.65, top = TOP + (lane ? 0 : 0.55), fh = (TOP - 0.3 - b) / 2;
      if (!lane) { cladding(a, c, b, top, i, n); continue; }
      // upper storeys: ribbon windows between piers, projecting sills
      for (let f = 0; f < 2; f++) {
        const y0 = b + f * fh, s = y0 + fh * 0.34, h = y0 + fh * 0.84;
        K.q([a, y0, 0], [c, y0, 0], [c, s, 0], [a, s, 0], wall, 0.95); K.q([a, h, 0], [c, h, 0], [c, y0 + fh, 0], [a, y0 + fh, 0], wall, 0.9);
        for (const x of [a, c - 0.35]) K.q([x, s, 0], [x + 0.35, s, 0], [x + 0.35, h, 0], [x, h, 0], wall);
        const g = [[a + 0.35, s, -0.16], [c - 0.35, s, -0.16], [c - 0.35, h, -0.16], [a + 0.35, h, -0.16]];
        if (K.rng() < 0.2) K.glow(...g, '#a99468', 0.45); else K.q(...g, GLASS, 0.75 + K.rng() * 0.5);
        for (const x of lane ? [m] : [lerp(a, c, 0.36), lerp(a, c, 0.64)]) K.q([x - 0.05, s, -0.1], [x + 0.05, s, -0.1], [x + 0.05, h, -0.1], [x - 0.05, h, -0.1], '#d5d6d1');
        if (!lane) { K.q([a, s, 0.14], [c, s, 0.14], [c, s, 0], [a, s, 0], wall, 1.1);  }
      }
      K.q([a, TOP - 0.3, 0.12], [c, TOP - 0.3, 0.12], [c, top, 0.12], [a, top, 0.12], '#a7a39a', 0.95 + (i % 2) * 0.06);
      if (!lane && K.rng() < 0.4) { const x = m + (K.rng() - 0.5) * 2, z = b + fh * 0.05; K.box(x - 0.42, x + 0.42, z, z + 0.62, 0.02, 0.4, '#c8cac6', 'sewt'); }
      if (!lane && i % 5 === 3) { const cc = SIGNS[Math.floor(K.rng() * SIGNS.length)]; K.box(a - 0.09, a + 0.09, b + 0.4, b + 3.4, 0.1, 0.95, cc, 'sewtb'); }
    }
  });
}

const A = { x0: 2.5, x1: 35, z0: -51, z1: 50.9 }, B = { x0: -41, x1: -2.5, z0: -50.5, z1: 49.1 };
for (const [b, lane] of [[A, 'w'], [B, 'e']]) {
  const { x0, x1, z0, z1 } = b;
  front([x0, z1], [x1, z1], { texts: 2 });
  front([x1, z0], [x0, z0], { texts: 5, back: true });
  if (lane === 'w') { front([x1, z1], [x1, z0], { texts: 6 }); front([x0, z0], [x0, z1], { lane: true, texts: 4 }); }
  else { front([x1, z1], [x1, z0], { lane: true, texts: 4 }); front([x0, z0], [x0, z1], { texts: 6 }); }
  // roof deck, parapet backs, stair heads, tanks and sheds
  for (let i = 0; i < 6; i++) { const a = lerp(z0, z1, i / 6), c = lerp(z0, z1, (i + 1) / 6); K.q([x0, TOP - 0.05, c], [x1, TOP - 0.05, c], [x1, TOP - 0.05, a], [x0, TOP - 0.05, a], i % 2 ? '#6f706a' : '#7d7f79'); }
  for (const x of lane === 'w' ? [x1 - 0.15] : [x0 + 0.15]) K.q([x, TOP - 0.1, z0], [x, TOP - 0.1, z1], [x, TOP + 0.55, z1], [x, TOP + 0.55, z0], '#8f8b83', 0.8);
  for (let i = 0; i < 7; i++) { const x = lerp(x0 + 3, x1 - 3, K.rng()), z = lerp(z0 + 3, z1 - 3, K.rng()); K.box(x, x + 1.1, TOP, TOP + 1, z, z + 0.8, '#bfc1bc'); }
}

// patchwork of sheet-roofed lean-tos on the decks, laid out after the satellite picture [x0, x1, z0, z1, height, colour]
for (const [a, c, e, f, h, col] of [
  [-38, -27, -38, -9, 1.6, '#2f4a78'], [-38, -9, -8, -2, 1.9, '#5a86ae'], [-38.5, -33.5, -2, 21, 1.7, '#5583ab'], [-32, -20, -1, 9, 1.4, '#557f9f'], [-33, -26, 9, 20, 2.1, '#7f9cba'], [-25, -18, 14, 24, 1.8, '#6f97b8'],
  [-39, -30, -48.5, -41, 1.5, '#4d8a5c'], [-26, -10, -26, -10, 1.2, '#85877c'], [-25, -18, -33, -26, 2.4, '#9c948a'], [-17, -10, -33, -26, 1.6, '#4f79a4'], [-15, -9, -48, -41, 1.8, '#8fa7b3'], [-9, -3.5, -48, -40, 1.7, '#365a94'],
  [-9, -3.5, -26, -20, 1.6, '#34508c'], [-9, -4, 2, 14, 1.5, '#4a6da4'], [-9, -3.5, 18, 34, 1.4, '#9b9685'], [-17, -10.5, 13, 23, 1.9, '#a9795f'], [-19, -11, 33, 46, 1.8, '#33509a'], [-33, -27, 22, 31, 1.6, '#6b5148'], [-37, -30, 32, 47, 1.3, '#75909c'], [-29, -20, 34, 47, 1.2, '#77736a'],
  [21, 26, -35, 45, 1.5, '#7f9aa6'], [8, 14, -48, -42, 1.6, '#6d9fb8'], [29, 34.5, -46, -36, 1.7, '#8d9399'], [9, 19, -28, -20, 1.8, '#33508a'], [8, 14, -37, -29, 2.2, '#a29c92'], [14, 20.5, -18, -9, 2, '#8c8279'], [30, 34.5, 3, 9, 1.8, '#3353a0'], [27, 32, 9, 18, 1.6, '#93adc0'], [28, 34, 22, 30, 1.5, '#b3b5b0'], [27, 34, 34, 40, 1.4, '#4d7d56'], [21, 33, 45, 49, 2.2, '#a39d92'], [8, 13, 20, 30, 1.6, '#8f8d82'], [9, 19, 4, 17, 1.3, '#736d63'], [14, 20, 32, 42, 1.5, '#6c7a84'], [6, 13, 42, 49, 1.5, '#7389a6'],
]) {
  const y = TOP - 0.05, zr = f - e > c - a, m = zr ? (a + c) / 2 : (e + f) / 2, r = h + 0.55;
  K.box(a + 0.2, c - 0.2, y, y + h, e + 0.2, f - 0.2, '#a19c90', 'nsew');
  if (zr) { K.q([a, y + h, f], [m, y + r, f], [m, y + r, e], [a, y + h, e], col, 1.05); K.q([m, y + r, f], [c, y + h, f], [c, y + h, e], [m, y + r, e], col, 0.92); for (const z of [e, f]) K.t(...(z === f ? [[a, y + h, z], [c, y + h, z]] : [[c, y + h, z], [a, y + h, z]]), [m, y + r, z], '#a19c90'); }
  else { K.q([a, y + h, f], [c, y + h, f], [c, y + r, m], [a, y + r, m], col, 1.05); K.q([a, y + r, m], [c, y + r, m], [c, y + h, e], [a, y + h, e], col, 0.92); for (const x of [a, c]) K.t(...(x === c ? [[x, y + h, f], [x, y + h, e]] : [[x, y + h, e], [x, y + h, f]]), [x, y + r, m], '#a19c90'); }
}

// lane roof: steel hoops, translucent sheets, a raised vent strip and hanging lamps
const S = 6, R = 3.3, hoop = (i, z, dy = 0) => { const t = Math.PI * i / S; return [Math.cos(t) * R, TOP - 0.1 + Math.sin(t) * 1.9 + dy, z]; };
const N = 17, zAt = i => lerp(-51.5, 51.5, i / N);
for (let i = 0; i < N; i++) for (let s = 0; s < S; s++) K.q(hoop(s, zAt(i)), hoop(s + 1, zAt(i)), hoop(s + 1, zAt(i + 1)), hoop(s, zAt(i + 1)), s % 2 ? '#c3c0d6' : '#d6d2e2', 1);
for (let i = 0; i <= N; i += 2) for (let s = 0; s < S; s++) { const a = hoop(s, zAt(i), 0.07), c = hoop(s + 1, zAt(i), 0.07), w = 0.07, u = p => [p[0], p[1], p[2] + w], v = p => [p[0], p[1], p[2] - w], d = p => [p[0] * 0.93, p[1] - 0.2, p[2]]; K.q(u(a), u(c), v(c), v(a), '#e4e5e0'); K.q(d(a), d(c), u(c), u(a), '#c9ccc9', 0.85); }
for (let i = 0; i < N; i++) { const z = (zAt(i) + zAt(i + 1)) / 2; K.beam([-2.5, TOP - 1.6, zAt(i)], [2.5, TOP - 1.6, zAt(i)], 0.07, 0.1, '#c9ccc9'); K.box(-0.9, 0.9, TOP - 2.35, TOP - 2.2, z - 0.1, z + 0.1, '#d8d8d2', 'nsewt'); K.glow([-0.9, TOP - 2.36, z - 0.1], [0.9, TOP - 2.36, z - 0.1], [0.9, TOP - 2.36, z + 0.1], [-0.9, TOP - 2.36, z + 0.1], '#fff0cf', 0.95); }
// lane paving, two tones, following the ground
for (let i = 0; i < 24; i++) { const a = lerp(-51, 51, i / 24), c = lerp(-51, 51, (i + 1) / 24), h = (x, z) => ground(x, z) + 0.09; K.q([-2.5, h(-2.5, c), c], [2.5, h(2.5, c), c], [2.5, h(2.5, a), a], [-2.5, h(-2.5, a), a], i % 2 ? '#8f877b' : '#a59c8d'); K.q([-0.35, h(0, c) + 0.012, c], [0.35, h(0, c) + 0.012, c], [0.35, h(0, a) + 0.012, a], [-0.35, h(0, a) + 0.012, a], '#6f6a62'); }

// entrance at both ends: brown arch on the pale cladding, green glass canopy, navy blind over the opening
for (const s of [1, -1]) K.in(-0.1, 0, s > 0 ? 51 : -51.1, s > 0 ? 0 : Math.PI, () => {
  const g = ground(0, s * 51), W = '#d3d4cf', by = TOP - 3.0, ay = by + 0.75, R = 4.1, n = 16, pt = (r, i, z) => [Math.cos(i / n * Math.PI) * r, ay + Math.sin(i / n * Math.PI) * r * 0.98, z];
  K.box(-3.4, 3.4, by - 3.2, TOP + 0.55, -0.4, 0.05, W, 'sb');
  for (const x of [-2.75, 2.75]) K.box(x - 0.3, x + 0.3, g - 2, by - 3.1, -0.4, 0.1, '#b9bab5');
  for (let i = 0; i < n; i++) {
    K.q(pt(R, i, 0.6), pt(R, i + 1, 0.6), pt(R - 0.4, i + 1, 0.6), pt(R - 0.4, i, 0.6), '#4e3a37');
    K.q(pt(R, i, 0.6), pt(R, i, -0.5), pt(R, i + 1, -0.5), pt(R, i + 1, 0.6), '#4e3a37');
    K.q(pt(R - 0.4, i, 0.45), pt(R - 0.4, i + 1, 0.45), pt(R - 1.25, i + 1, 0.45), pt(R - 1.25, i, 0.45), '#8d918e');
    K.t([0, ay, 0.45], pt(R - 1.25, i, 0.45), pt(R - 1.25, i + 1, 0.45), i % 2 ? '#e2d3d2' : '#e6dbd6');
    K.t([0, ay, -0.5], pt(R, i + 1, -0.5), pt(R, i, -0.5), '#8b8c88');
  }
  K.box(-R - 0.05, R + 0.05, by, ay, 0, 0.66, '#4e3a37', 'sewtb');
  [...'춘천중앙시장'].forEach((ch, i) => { const t = Math.PI * (1 - (i + 1.15) / 7.3), r = R - 0.83; K.sign(ch, Math.cos(t) * r, ay + Math.sin(t) * r * 0.98 - 0.32, 0.64, 0.5, '#3a2c2a', { weight: 0.09 }); });
  K.sign('춘천중앙시장', 0, by + 0.17, 0.42, 0.68, '#dcd6cc', { weight: 0.08, gap: 0.5 });
  // canopy
  const cp = [[0.15, by - 0.1], [1.0, by - 0.3], [1.5, by - 0.8], [1.6, by - 1.25]];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const a = -4.1 + i * 1.025, c = a + 1.025; K.q([a, cp[j + 1][1], cp[j + 1][0]], [c, cp[j + 1][1], cp[j + 1][0]], [c, cp[j][1], cp[j][0]], [a, cp[j][1], cp[j][0]], '#2f8f7c', 0.85 + (i % 2) * 0.15); K.q([c, cp[j + 1][1] - 0.03, cp[j + 1][0]], [a, cp[j + 1][1] - 0.03, cp[j + 1][0]], [a, cp[j][1] - 0.03, cp[j][0]], [c, cp[j][1] - 0.03, cp[j][0]], '#1f5a50'); }
  K.box(-4.15, 4.15, by - 1.33, by - 1.23, 1.55, 1.65, '#d5d8d4', 'nsewtb'); for (const x of [-4.1, 4.1]) K.beam([x, by - 1.28, 0], [x, by - 1.28, 1.6], 0.08, 0.08, '#d5d8d4');
  K.box(-3.3, 3.3, by - 3.25, by - 1.35, 0.05, 0.14, '#263c70', 'nsewb');
});
await K.save('chuncheon-jungang-market');
