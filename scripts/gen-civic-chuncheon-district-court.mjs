// Chuncheon District Court, main building of the 1975 compound at Gongji-ro 284: a four-storey slab with a tall entrance
// porch on the south side and a wing to the north. Plan from the regional footprint, green roof decks,
// attic and one-storey porch from satellite imagery, facade estimated for the period.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1975, emissive: [0.95, 0.85, 0.62], rough: 0.8 });
const W = -30.9, E = 30.8, S = 7.0, N = -9.4, WX = 13.1, NZ = -33.1; // slab, wing west face, wing north end
const PX0 = 1.5, PX1 = 15.5, PZ = 11.8, H = 14.4, B = 0.9, FH = (H - B) / 4;
const TILE = '#d6d1c4', PIER = '#ded7c8', SPAN = '#a89a83', STONE = '#8e887e', GLASS = '#3a4951', FRAME = '#cfd2cf';

function facade(p, q, bay, { rows = [0, 1, 2, 3], fins = true, lit = 0.24, low = null, skip = () => false } = {}) {
  K.face(p, q, 0, w => {
    const n = Math.round(w / bay), cw = w / n, d = 0.24;
    K.masonry(w, B + 9, { base: -9, course: 1.65, len: 4.6, hex: STONE, relief: 0.08 });
    if (low) for (let i = low[0]; i < Math.min(n, low[1]); i++) { const u = i * cw + 0.45, v = (i + 1) * cw - 0.45; K.box(u - 0.12, v + 0.12, -2.95, -2.8, 0.1, 0.25, PIER, 'sewt'); if (K.rng() < 0.3) K.glow([u, -2.8, 0.13], [v, -2.8, 0.13], [v, -1.1, 0.13], [u, -1.1, 0.13], '#c9b283', 0.45); else K.q([u, -2.8, 0.13], [v, -2.8, 0.13], [v, -1.1, 0.13], [u, -1.1, 0.13], GLASS); K.box((u + v) / 2 - 0.04, (u + v) / 2 + 0.04, -2.8, -1.1, 0.13, 0.18, FRAME, 'sew'); }
    for (const r of rows) for (let i = 0; i < n; i++) {
      const a = i * cw, c = a + cw, y0 = B + r * FH, y1 = y0 + FH, s = y0 + FH * 0.31, h = y0 + FH * 0.86, u = a + 0.32, v = c - 0.32;
      if (skip(r, (a + c) / 2)) continue;
      K.q([a, y0, 0], [c, y0, 0], [c, s, 0], [a, s, 0], r % 2 ? SPAN : TILE); K.q([a, h, 0], [c, h, 0], [c, y1, 0], [a, y1, 0], TILE, 0.95);
      K.q([a, s, 0], [u, s, 0], [u, h, 0], [a, h, 0], TILE); K.q([v, s, 0], [c, s, 0], [c, h, 0], [v, h, 0], TILE);
      K.q([u, h, -d], [v, h, -d], [v, h, 0], [u, h, 0], TILE, 0.45); K.q([u, s, -d], [u, s, 0], [u, h, 0], [u, h, -d], TILE, 0.6); K.q([v, s, 0], [v, s, -d], [v, h, -d], [v, h, 0], TILE, 0.7);
      const g = [[u, s, -d], [v, s, -d], [v, h, -d], [u, h, -d]];
      if (K.rng() < lit) K.glow(...g, '#c9b283', 0.4 + K.rng() * 0.25); else K.q(...g, GLASS, 0.75 + K.rng() * 0.5);
      K.q([(u + v) / 2 - 0.035, s, -d + 0.05], [(u + v) / 2 + 0.035, s, -d + 0.05], [(u + v) / 2 + 0.035, h, -d + 0.05], [(u + v) / 2 - 0.035, h, -d + 0.05], FRAME);
      const m = lerp(s, h, 0.66); K.q([u, m - 0.035, -d + 0.06], [v, m - 0.035, -d + 0.06], [v, m + 0.035, -d + 0.06], [u, m + 0.035, -d + 0.06], FRAME);
      K.q([u - 0.08, s - 0.12, 0.13], [v + 0.08, s - 0.12, 0.13], [v + 0.08, s, 0.13], [u - 0.08, s, 0.13], PIER); K.q([u - 0.08, s, 0.13], [v + 0.08, s, 0.13], [v + 0.08, s, -0.1], [u - 0.08, s, -0.1], PIER, 1.08);
      if (r && K.rng() < 0.13) K.box(u + 0.1, u + 0.95, y0 + 0.12, y0 + 0.75, 0.02, 0.42, '#c4c6c2', 'sewt');
    }
    if (fins) for (let i = 0; i <= n; i++) { const x = Math.min(w - 0.17, Math.max(0.17, i * cw)); if (!skip(1, x)) K.box(x - 0.17, x + 0.17, B, H, 0, 0.42, PIER, 'sew'); }
  });
}
const inPorch = (r, x) => x > PX0 - W + 0.1 && x < PX1 - W - 0.1;
facade([W, S], [E, S], 3.1, { skip: inPorch });
facade([E, S], [E, NZ], 3.35);
facade([E, NZ], [WX, NZ], 3.5);
facade([WX, NZ], [WX, N], 3.4, { fins: false });
facade([WX, N], [W, N], 3.4, { fins: false, low: [5, 13] });
facade([W, N], [W, S], 4.1, { lit: 0.1, low: [0, 9] });

// cornice, parapet and roof
const plan = [[W, S], [E, S], [E, NZ], [WX, NZ], [WX, N], [W, N]];
const off = d => [[W - d, S + d], [E + d, S + d], [E + d, NZ - d], [WX - d, NZ - d], [WX - d, N - d], [W - d, N - d]];
K.prism(off(0.62), H, H + 0.42, PIER, { top: null, bottom: true }); K.prism(off(0.45), H + 0.42, H + 1.35, TILE, { top: null });
K.prism(off(0.05), H + 0.42, H + 0.5, '#4f9159', { sides: false }); K.prism(off(0.1).reverse(), H + 0.42, H + 1.35, TILE, { top: null, k: 0.75 });
plan.forEach((p, i) => { const a = off(0.45)[i], b = off(0.45)[(i + 1) % 6], c = off(0.1)[(i + 1) % 6], d = off(0.1)[i]; K.q([a[0], H + 1.35, a[1]], [b[0], H + 1.35, b[1]], [c[0], H + 1.35, c[1]], [d[0], H + 1.35, d[1]], '#e6e1d4'); });
K.box(-0.8, 29.6, H + 0.4, H + 2.9, -9.2, 0.6, TILE, 'nsew'); K.box(-0.8, 29.6, H + 2.8, H + 2.9, -9.2, 0.6, '#86ab93', 't'); for (const z of [-9.2, 0.35]) K.box(-0.9, 29.7, H + 2.9, H + 3.15, z - 0.05, z + 0.3, PIER, 'nsewt'); K.box(24.6, 29.6, H + 2.9, H + 4.15, -8.4, -1.6, TILE);
for (const [x, z] of [[-12, -5], [-9, -5], [21, -20]]) K.cyl(x, z, H + 0.5, H + 2.5, 1.05, 1, 10, '#c9b85a');
for (let i = 0; i < 2; i++) K.box(-6 + i * 2.2, -4.7 + i * 2.2, H + 0.5, H + 1.5, -7.6, -6.6, '#b9bcb8');

// entrance porch: one storey on square columns with a green deck, recessed glazed hall, name on the porch front
const cx = (PX0 + PX1) / 2, L = 1.35;
const CT = L + 3.6; K.box(PX0 - 0.5, PX1 + 0.5, H - 1.95, H + 0.4, S - 0.2, S + 0.06, TILE, 'sewb'); K.box(PX0 - 0.5, PX1 + 0.5, CT, CT + 1.35, S - 0.2, PZ + 0.4, PIER, 'nsewb'); K.box(PX0 - 0.5, PX1 + 0.5, CT + 1, CT + 1.05, S, PZ + 0.1, '#8fb58c', 't'); K.box(PX0 - 0.65, PX1 + 0.65, CT + 1.35, CT + 1.55, PZ, PZ + 0.55, '#efeade', 'nsewtb');
for (let i = 0; i < 5; i++) { const x = lerp(PX0 + 0.45, PX1 - 0.45, i / 4); if (i !== 2) { K.box(x - 0.45, x + 0.45, L - 0.1, CT, PZ - 0.9, PZ, PIER, 'nsew'); K.box(x - 0.6, x + 0.6, L, L + 0.5, PZ - 1.05, PZ + 0.15, STONE); } K.box(x - 0.3, x + 0.3, L, H - 1.9, S - 0.02, S + 0.25, TILE, 'sew', 0.85); }
for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
  const a0 = lerp(PX0 + 0.75, PX1 - 0.45, i / 4), a = a0 + j * 1.44, c = a + 1.44, y0 = r ? lerp(L + 3.5, H - 1.9, (r - 1) / 3) : L, y1 = r ? lerp(L + 3.5, H - 1.9, r / 3) : L + 3.5, z = S - 0.15;
  const g = [[a, y0, z], [c, y0, z], [c, y1, z], [a, y1, z]]; if (r === 0 || K.rng() < 0.35) K.glow(...g, '#d8c194', r ? 0.45 : 0.6); else K.q(...g, GLASS, 0.8 + K.rng() * 0.4);
  K.box(a - 0.04, a + 0.04, y0, y1, z, z + 0.1, FRAME, 'sew'); K.box(a, c, y0 - 0.12, y0 + 0.12, z, z + 0.14, r ? PIER : FRAME, 'stb');
  if (!r) K.box(a + 0.55, a + 0.89, L + 1.05, L + 1.12, z, z + 0.1, '#d9dcda', 'st');
}
for (let i = 0; i < 4; i++) K.glow([lerp(PX0 + 1.4, PX1 - 2.6, i / 3), CT - 0.02, 9.6], [lerp(PX0 + 1.4, PX1 - 2.6, i / 3) + 1.2, CT - 0.02, 9.6], [lerp(PX0 + 1.4, PX1 - 2.6, i / 3) + 1.2, CT - 0.02, 9.2], [lerp(PX0 + 1.4, PX1 - 2.6, i / 3), CT - 0.02, 9.2], '#fff2d2');
K.sign('춘천지방법원', cx, CT + 0.2, 0.95, PZ + 0.42, '#4b4338', { weight: 0.075, gap: 0.3 });
K.box(PX0 - 1, PX1 + 1, -2.2, L, S - 0.1, PZ + 1, '#b6b0a4'); K.steps(PX0 - 1, PX1 + 1, 0, L, PZ + 1, PZ + 3.4, '#bfb9ad', { cheek: 0.45, skirt: 1.6 });
// ramp and rail to the west of the steps
K.box(PX0 - 1.0, PX0 - 1, 0, 0.1, 9, 10, STONE, ''); { const z0 = 9.2, z1 = 10.9, a = PX0 - 1, b = PX0 - 14; K.q([b, 0.04, z1], [a, L, z1], [a, L, z0], [b, 0.04, z0], '#a7a196'); for (const z of [z0, z1]) K.q([b, -1.5, z], [a, -1.5, z], [a, L, z], [b, 0.04, z], STONE); K.rail([[b, 0.04, z1], [a, L, z1]], 0.95, '#b9bdbd', { step: 2.2, bars: 2 }); }

// levelled forecourt held by a retaining wall over the falling ground, steps down to the car park
const FZ = 21; K.box(W, E, -0.6, 0, S, FZ, '#b0a99c', 't');
K.face([W, S], [W, FZ], 0, w => K.masonry(w, 9, { base: -9, course: 1.3, len: 2.6, hex: STONE }));
K.face([W, FZ], [-3, FZ], 0, w => K.masonry(w, 9, { base: -9, course: 1.3, len: 3, hex: STONE })); K.face([18.5, FZ], [E, FZ], 0, w => K.masonry(w, 4, { base: -4, course: 1.3, len: 3, hex: STONE }));
for (let i = 0; i < 5; i++) K.q([W + 0.3, 0.015, 9.6 + i * 2.6], [E - 0.3, 0.015, 9.6 + i * 2.6], [E - 0.3, 0.015, 9.45 + i * 2.6], [W + 0.3, 0.015, 9.45 + i * 2.6], '#8d867a');
K.steps(-3, 18.5, -2.9, 0, FZ, FZ + 5.4, '#bbb5a9', { cheek: 0.5, skirt: 2 });
K.rail([[W + 0.2, 0, S + 0.4], [W + 0.2, 0, FZ - 0.2], [-3.4, 0, FZ - 0.2]], 1.1, '#a9aeae', { step: 2.6, bars: 3 }); K.rail([[18.9, 0, FZ - 0.2], [E - 0.2, 0, FZ - 0.2]], 1.1, '#a9aeae', { step: 2.6, bars: 3 });
// kerbed planting with clipped shrubs and pines, three plain flagpoles
for (const [x0, x1] of [[-28, -13.5], [19.5, 29.5]]) {
  K.box(x0, x1, -1.8, 0.32, 11, 15.5, STONE); K.q([x0 + 0.25, 0.34, 15.25], [x1 - 0.25, 0.34, 15.25], [x1 - 0.25, 0.34, 11.25], [x0 + 0.25, 0.34, 11.25], '#5a6a3c');
  const n = Math.round((x1 - x0) / 3.4); for (let i = 0; i < n; i++) { const x = lerp(x0 + 1.6, x1 - 1.6, n > 1 ? i / (n - 1) : 0.5); if (i % 2) K.tree(x, 0.3, 13, 5.2, 1.7, { pine: true, hex: '#3f5b39' }); else { K.cyl(x, 13.4, 0.3, 0.95, 1.05, 1.15, 8, '#57733f', { cap: false }); K.cyl(x, 13.4, 0.95, 1.4, 1.15, 0.5, 8, '#648248'); } }
}
for (let i = 0; i < 3; i++) { const x = 21.5 + i * 1.8; K.box(x - 0.35, x + 0.35, -1.5, 0.5, 17.2, 17.9, '#b8b2a6'); K.cyl(x, 17.55, 0.5, i === 1 ? 10.6 : 9.6, 0.075, 0.045, 6, '#d5d8d8'); }
await K.save('civic-chuncheon-district-court');
