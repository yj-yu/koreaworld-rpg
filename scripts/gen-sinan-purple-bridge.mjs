// Purple Bridge, Sinan: the painted footbridge between Duri and Bakji islet
// (547 m published). Here it runs 495 m, between the two mapped shore roads.
// Width, pile spacing, railings, rest decks and gates are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(547), id = 'sinan-purple-bridge', S = 3;      // the sea surface is y 3
const L = 247.5, V = 1.35, plum = 0x8260a4, lilac = 0x9f86b8, deep = 0x644a82, board = 0x82699b, pile = 0x77698a;
const key = [[-L, 3.15], [-L + 25, 4.3], [-42, 4.3], [-14, 5.7], [14, 5.7], [42, 4.3], [150, 4.3], [L, 6.45]];  // deck level over the sea
const deckY = x => { let i = 0; while (i < key.length - 2 && key[i + 1][0] < x) i++; const [a, u] = key[i], [c, v] = key[i + 1]; return S + u + (v - u) * Math.max(0, Math.min(1, (x - a) / (c - a))); };
const xs = [...new Set([...Array.from({ length: 100 }, (_, i) => -L + i * 5), ...key.map(k => k[0])])].sort((a, c) => a - c).filter((x, i, a) => !i || x - a[i - 1] > 1.2 || key.some(k => k[0] === x));
const rest = [-150, -75, 75, 160], wide = 1.7;                      // rest decks, on alternate sides
const open = (x, s) => rest.some((r, i) => (i % 2 ? 1 : -1) === s && Math.abs(x - r) < 5);
for (let i = 0; i + 1 < xs.length; i++) {
  const x0 = xs[i], x1 = xs[i + 1], y0 = deckY(x0), y1 = deckY(x1), n = Math.max(1, Math.round((x1 - x0) / 1.8));
  for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n, c = x0 + (x1 - x0) * (k + 1) / n, p = deckY(a), q = deckY(c); addQuad(b, [a, p, V], [c, q, V], [c, q, -V], [a, p, -V], jitter(b, board, .12)); }
  addQuad(b, [x0, y0 - .3, -V + .15], [x1, y1 - .3, -V + .15], [x1, y1 - .3, V - .15], [x0, y0 - .3, V - .15], deep);
  for (const s of BOTH) {
    const put = (z, lo, hi, hex, both) => { const v = [[x0, y0 + lo, z], [x1, y1 + lo, z], [x1, y1 + hi, z], [x0, y0 + hi, z]]; if (s > 0 || both) addQuad(b, ...v, hex); if (s < 0 || both) addQuad(b, ...[...v].reverse(), hex); };
    put(s * V, -.36, .03, plum);
    if (open((x0 + x1) / 2, s)) continue;
    const z = s * (V - .07), t = .06;
    addQuad(b, [x0, y0 + 1.15, z + t], [x1, y1 + 1.15, z + t], [x1, y1 + 1.15, z - t], [x0, y0 + 1.15, z - t], lilac);
    for (const e of BOTH) { const v = [[x0, y0 + 1.05, z + e * t], [x1, y1 + 1.05, z + e * t], [x1, y1 + 1.15, z + e * t], [x0, y0 + 1.15, z + e * t]]; addQuad(b, ...(e > 0 ? v : v.reverse()), plum); }
    for (const h of [.35, .7]) put(z, h - .035, h + .035, lilac, true);
    for (const x of [x0, (x0 + x1) / 2]) if (x > x0 || !open(x - 3, s)) addPolyFrustum(b, { cx: x, cz: z, y0: deckY(x) - .05, y1: deckY(x) + 1.24, r0: .1, r1: .1, sides: 3, hex: plum, capTop: false });
  }
}
// Pile bents every 10 m, with a cap beam and one brace; closer pairs at the hump.
for (let x = -L + 5; x < L; x += 10) {
  const y = deckY(x) - .3;
  for (const s of BOTH) addPolyFrustum(b, { cx: x, cz: s * (V - .1), y0: 0, y1: y - .2, r0: .17, r1: .17, sides: 5, hex: pile, capTop: false });
  addBox(b, x - .16, x + .16, y - .28, y, -V - .15, V + .15, deep);
  if (Math.abs(x) < 140 && Math.round((x + L) / 10) % 2) addStrut(b, [x, S + .4, -V + .1], [x, y - .3, V - .1], .06, pile);
}
// Rest decks with a bench under a small lilac shade frame.
rest.forEach((x, i) => {
  const s = i % 2 ? 1 : -1, y = deckY(x), z0 = s * V, z1 = s * (V + wide * 1.5), a = Math.min(z0, z1), c = Math.max(z0, z1);
  addBox(b, x - 5, x + 5, y - .3, y + .01, a, c, board, 0, { bottom: true });
  for (const u of [-4.7, 4.7]) addPolyFrustum(b, { cx: x + u, cz: z1 - s * .2, y0: 0, y1: y, r0: .17, r1: .17, sides: 5, hex: pile, capTop: false });
  for (const [p, q] of [[[x - 5, z0], [x - 5, z1]], [[x - 5, z1], [x + 5, z1]], [[x + 5, z1], [x + 5, z0]]]) for (const h of [.35, .7, 1.12]) addStrut(b, [p[0], y + h, p[1]], [q[0], y + h, q[1]], h > 1 ? .06 : .03, h > 1 ? lilac : plum);
  for (let u = -5; u <= 5; u += 2.5) addPolyFrustum(b, { cx: x + u, cz: z1, y0: y, y1: y + 1.24, r0: .085, r1: .085, sides: 4, hex: plum, capTop: false });
  addBox(b, x - 2.2, x + 2.2, y + .38, y + .46, z1 - s * .65 - .22, z1 - s * .65 + .22, lilac); for (const u of [-1.8, 1.8]) addBox(b, x + u - .07, x + u + .07, y, y + .4, z1 - s * .65 - .18, z1 - s * .65 + .18, deep);
  for (const u of [-2.8, 2.8]) for (const v of [.3, 1.9]) addStrut(b, [x + u, y, z1 - s * v], [x + u, y + 2.6, z1 - s * v], .07, plum);
  for (let k = 0; k < 9; k++) addBox(b, x - 3 + k * .75 - .05, x - 3 + k * .75 + .05, y + 2.6, y + 2.74, Math.min(z1, z1 - s * 2.3), Math.max(z1, z1 - s * 2.3), lilac);
  for (const v of [.3, 1.9]) addBox(b, x - 3.1, x + 3.1, y + 2.5, y + 2.62, z1 - s * v - .05, z1 - s * v + .05, plum);
});
// Gates on both shores: a round-headed frame that carries the name.
for (const s of BOTH) {
  const x = s * (L - 5), y = deckY(x), R = 2.15, f = wallFrame(s > 0 ? 'right' : 'left', Math.abs(x) + .18);
  for (const k of BOTH) addBox(b, x - .18, x + .18, 0, y + 2.4, k * R - .2, k * R + .2, plum);
  const N = 12, P = (r, i) => [Math.cos(Math.PI * i / N) * r, y + 2.4 + Math.sin(Math.PI * i / N) * r * .72];
  for (let i = 0; i < N; i++) { const [A, B, C, D] = [P(R + .2, i), P(R + .2, i + 1), P(R - .2, i + 1), P(R - .2, i)];
    for (const e of BOTH) { const v = [A, B, C, D].map(p => [x + e * .18, p[1], p[0]]); addQuad(b, ...(e > 0 ? v.reverse() : v), plum); }
    const t = [[x - .18, A[1], A[0]], [x - .18, B[1], B[0]], [x + .18, B[1], B[0]], [x + .18, A[1], A[0]]]; addQuad(b, ...t.reverse(), lilac);
    const u = [[x - .18, D[1], D[0]], [x - .18, C[1], C[0]], [x + .18, C[1], C[0]], [x + .18, D[1], D[0]]]; addQuad(b, ...u, deep); }
  addBox(b, x - .12, x + .12, y + 2.5, y + 3.25, -1.9, 1.9, lilac, 0, { bottom: true });
  for (const [side, d] of [['right', x + .12], ['left', -x + .12]]) signText(b, wallFrame(side, d), '퍼플교', 0, y + 2.62, .5, { d: .02, hex: 0xe6dfea, gap: .28 });
  // Paved landing down into the shore, between low purple walls.
  const g = s * (L + 6), h = y - (s > 0 ? -.55 : 1.5), e = deckY(s * L), v = [[s * L, e, 2.2], [g, h, 2.2], [g, h, -2.2], [s * L, e, -2.2]]; addQuad(b, ...(s > 0 ? v : v.reverse()), 0x9a948c);
  for (const k of BOTH) for (const m of BOTH) { const w = [[s * L, 0, k * 2.2], [g, 0, k * 2.2], [g, h + .45, k * 2.2], [s * L, e + .45, k * 2.2]].map(p => [p[0], p[1], p[2] + m * .12]); addQuad(b, ...(s * m > 0 ? w : w.reverse()), 0x8b77a0); }
  for (const k of BOTH) addStrut(b, [s * L, e + .45, k * 2.2], [g, h + .45, k * 2.2], .16, lilac);
  addQuad(b, ...(s > 0 ? [[g, 0, 2.2], [g, 0, -2.2], [g, h, -2.2], [g, h, 2.2]] : [[g, 0, -2.2], [g, 0, 2.2], [g, h, 2.2], [g, h, -2.2]]), 0x8b857c);
}
await finishModel(b, id, { quantum: .008, fine: 1 });
