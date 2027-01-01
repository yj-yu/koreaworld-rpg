// Sacheon airport passenger terminal: two storey hall under one long arched roof, glazed toward the road (south east),
// green roof with white ribs and a red annex roof after an aerial view (viewed only),
// departure lounge and ground level gates toward the apron (north west), office annex with a glazed link.
import { addBox, addStrut, edge, ribbon, slab, tube, surface, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, at } from './timber.mjs';
import { bands, curtain, fin, panels, parapet, plant, rect, sheet, walls } from './modern.mjs';

export const FRAME_OF = { x: 6.6, z: -9.8, ry: Math.atan2(.652, .757) };
export const ANNEX = [-42.5, -18.4, 1, 46.5], LINK = [[-18, 21], [-5.6, 10.6], [-.8, 16.2], [-18, 30.4]];
const WHITE = 0xd5d3cb, PANEL = 0xc2c5c4, GREY = 0x8f9493, FRAME = 0xc6caca, PANE = 0x4f7488, ROOF = 0x4f7f69, WARM = 0xe3cfa4, low = -4, y0 = .25;
const X = 22.9, Z = 29.6, arc = v => 8.9 + 4.1 * Math.sin(v * 2.15), Z0 = -31.4, Z1 = 33.4, roofY = z => arc((z - Z0) / (Z1 - Z0));

// Place name in plain strokes, unit cells: [x0, y0, x1, y1] thick lines and [x, y, r] rings.
const NAME = [
  { l: [[.3, .92, .08, .22], [.28, .72, .52, .22], [.72, .02, .72, .98], [.72, .52, .95, .52]] },
  { l: [[.2, .98, .42, .98], [.08, .84, .54, .84], [.32, .82, .1, .46], [.3, .68, .52, .46], [.8, .32, .8, .98], [.58, .66, .8, .66], [.2, .3, .2, .06], [.2, .06, .86, .06]] },
  { l: [[.18, .92, .8, .92], [.8, .92, .8, .68], [.5, .66, .5, .5], [.06, .48, .94, .48]], o: [[.5, .2, .2]] },
  { l: [[.22, .98, .42, .98], [.08, .86, .56, .86], [.74, .4, .74, .98], [.74, .7, .94, .7]], o: [[.32, .6, .16], [.52, .18, .19]] },
];

export function airport(L) {
  place(L, FRAME_OF, L => {
    const { b, d } = L;
    // Hall walls: closed panels on the long sides with window bands, glass toward road and apron.
    walls(rect(-X, X, -Z, Z), (e, i) => {
      const side = i % 2 === 1; e.quad(b, 0, e.len, low, y0, .04, GREY);
      if (side) {
        panels(L, e, 0, e.len, y0, 8.6, WHITE, { w: 2.45, h: 1.2, joint: 0x9b9e9c });
        const runs = i === 1 ? [[1.5, 13.5], [16, 40], [43, 57.5]] : [[1.5, 16], [19, 43], [45.7, 57.5]];
        for (const [a, c] of runs) for (const [u, v] of [[1.5, 3.6], [5.7, 7.8]]) { const n = Math.round((c - a) / 2.4); e.quad(b, a, c, u, v, .04, PANE, GLASS); e.bar(b, a, c, u - .14, u, 0, .16, FRAME); e.bar(b, a, c, v, v + .14, 0, .16, FRAME);
          for (let k = 0; k <= n; k++) fin(k % 2 ? d : b, e, a + (c - a) * k / n - .06, a + (c - a) * k / n + .06, u, v, .04, .14, FRAME); for (let k = 0; k < n; k++) if ((k * 5 + u * 2) % 7 < 2) e.quad(b, a + (c - a) * k / n + .08, a + (c - a) * (k + 1) / n - .08, u + .05, v - .05, .06, WARM, GLOW); }
        fin(b, e, 0, e.len, 4.35, 4.95, 0, .12, 0x4c7c98);
        // Gable strip up to the arched roof, glazed.
        const n = 12; for (let k = 0; k < n; k++) { const s0 = e.len * k / n, s1 = e.len * (k + 1) / n, h = s => roofY(e.p(s, 0)[2]) - .3; b.pushQuad(GLASS, e.p(s0, 8.6, -.1), e.p(s0, h(s0), -.1), e.p(s1, h(s1), -.1), e.p(s1, 8.6, -.1), PANE); fin(d, e, s0 - (k ? .05 : 0), s0 + .05, 8.6, h(s0), -.1, .04, FRAME); }
        fin(b, e, 0, e.len, 8.35, 8.7, 0, .2, WHITE);
        for (const s of i === 1 ? [14.8, 41.5] : [17.5, 44.3]) { e.quad(b, s - .55, s + .55, y0, 2.4, .05, GREY); fin(d, e, s - .7, s + .7, 2.5, 2.62, 0, .8, FRAME); }
        return;
      }
      const front = e.p(1, 0)[2] > 0, top = roofY(front ? Z : -Z) - .3;
      curtain(L, e, 0, e.len, y0, top, { step: 1.9, rows: front ? 6 : 5, depth: .15, glass: PANE, frame: FRAME, major: 4, lit: front ? (c, r) => r === 0 && c % 4 !== 2 || r === 2 && (c * 3) % 5 < 2 : (c, r) => r === 0 && c % 5 === 1 || r === 2 && c % 3 === 0, glow: WARM });
      fin(b, e, 0, e.len, 4.3, 4.95, -.15, .25, WHITE); for (const s of [.35, e.len - .35]) fin(b, e, s - .35, s + .35, y0, top, -.15, .3, WHITE);
    });
    slab(b, rect(-X, X, -Z, Z), y0, 0xa9a69e);
    // Roof: one thin arched shell with standing seams, deep eaves front and back.
    const shell = (u, v) => [-X - 1.4 + u * (2 * X + 2.8), arc(v), Z0 + v * (Z1 - Z0)];
    sheet(b, shell, 1, 14, .45, ROOF, 0xc4c1b8, WHITE);
    for (let k = 1; k < 24; k++) ribbon(d, Array.from({ length: 9 }, (_, i) => { const p = shell(k / 24, i / 8); return [p[0], p[1] + .04, p[2]]; }), .07, 0x446e5b);
    for (const z of [Z0 + .3, -20.8, -15.1, 12.2, 22.2, Z1 - .3]) { const y = roofY(z), w = X + 1.4; addBox(b, -w, w, y - .3, y + .38, z - .22, z + .22, WHITE); } for (const s of [-1, 1]) ribbon(b, Array.from({ length: 11 }, (_, i) => { const p = shell(s < 0 ? .008 : .992, i / 10); return [p[0], p[1] + .3, p[2]]; }), .5, WHITE);
    // Low screen and machines by the south west edge.
    for (const z of [-2, 2.4, 6.8]) { const y = roofY(z); addBox(b, -17, -13.6, y - .4, y + 1.1, z - 1.3, z + 1.3, 0xb9bdb9); for (let k = 0; k < 3; k++) addBox(d, -17.03, -13.57, y + .2 + k * .28, y + .28 + k * .28, z - 1.33, z + 1.33, 0x7c817f, 0, { top: false }); }
    addBox(b, -11.6, -11.3, roofY(3) - .8, roofY(3) + .9, -5, 11, WHITE); addBox(b, -22, -11.6, roofY(-5) - .5, roofY(-5) + .5, -5.15, -4.85, WHITE);
    // Slanted columns holding the front eave.
    for (let i = 0; i < 6; i++) { const x = -17.5 + i * 7; for (const s of [-1, 1]) tube(b, [[x, y0, 31.6], [x + s * 1.9, roofY(32.4) - .4, 32.4]], .15, WHITE, { sides: 6 }); addBox(b, x - .4, x + .4, low, .75, 31.2, 32, 0xa39f96); }
    // Drop off canopy along the front with lights, sign field with the place name above it.
    addBox(b, -19, 19, 4.45, 4.9, 29.7, 38.6, WHITE, 0, { bottom: true }); addBox(b, -19.02, 19.02, 4.55, 4.8, 38.6, 38.68, 0x4c7c98);
    for (let i = 0; i < 6; i++) { const x = -17 + i * 6.8; addBox(b, x - .22, x + .22, low, 4.45, 37.2, 37.64, PANEL, 0, { top: false }); addBox(b, x + 2.9, x + 3.9, 4.37, 4.43, 34.4, 34.8, 0xf0e2c0, GLOW, { bottom: true, top: false }); }
    for (let i = 1; i < 10; i++) addBox(d, -19 + i * 3.8 - .04, -19 + i * 3.8 + .04, 4.4, 4.45, 33, 38.6, 0x9da3a3, 0, { bottom: true });
    addBox(b, -21, 21, low, .16, Z, 39.6, 0xa9a69e); for (let i = 1; i < 20; i++) addBox(d, -21 + i * 2.1, -20.96 + i * 2.1, .16, .172, Z + .3, 39.6, 0x85827a); for (let i = 0; i < 27; i++) addBox(d, -20.4 + i * 1.5, -19.2 + i * 1.5, .16, .175, 38.95, 39.3, 0xb99d52);
    for (const x of [-14, 0, 14]) { addBox(b, x - 2.1, x + 2.1, y0, 3.15, Z, 31.2, 0x64828e, GLASS); addBox(b, x - 2.25, x + 2.25, 3.15, 3.4, Z, 31.35, FRAME, 0, { bottom: true }); for (const q of [-2.1, -1, 0, 1, 2.1]) addBox(d, x + q - .05, x + q + .05, y0, 3.15, 31.18, 31.28, FRAME); }
    addBox(b, -6.75, 6.75, 6.1, 9.1, 33.7, 34.1, WHITE, 0, { bottom: true }); addBox(b, -6.6, 6.6, 6.25, 8.95, 34.1, 34.16, 0xdcdcd4, GLOW); for (const x of [-5.6, 0, 5.6]) addBox(b, x - .1, x + .1, 4.9, 6.1, 33.8, 34, GREY, 0, { top: false });
    const u = 2.05, S = .15; NAME.forEach((c, i) => { const X0 = -6.1 + i * 3.35, z = 34.2, P = (x, y) => [X0 + x * u * 1.08, 6.7 + y * u, z];
      for (const [a, m, e, n] of c.l || []) { const p = P(a, m), q = P(e, n), l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l * S, dy = (q[1] - p[1]) / l * S; b.pushQuad(0, [p[0] - dx - dy, p[1] - dy + dx, z], [q[0] + dx - dy, q[1] + dy + dx, z], [q[0] + dx + dy, q[1] + dy - dx, z], [p[0] - dx + dy, p[1] - dy - dx, z], 0x2f5f86, [0, 0, 1]); }
      for (const [x, y, r] of c.o || []) for (let k = 0; k < 14; k++) { const g = (j, o) => { const t = j / 14 * Math.PI * 2, p = P(x, y); return [p[0] + Math.cos(t) * (r * u + o), p[1] + Math.sin(t) * (r * u + o), z]; }; b.pushQuad(0, g(k, -S), g(k, S), g(k + 1, S), g(k + 1, -S), 0x2f5f86, [0, 0, 1]); } });
    // Apron side: gate doors with small canopies, baggage hatches, guard posts.
    for (const x of [-15, -5, 5, 15]) { addBox(b, x - 1.7, x + 1.7, 3.1, 3.3, -32.4, -Z, WHITE, 0, { bottom: true }); addBox(b, x - 1.3, x + 1.3, y0, 2.9, -Z - .12, -Z, 0x6f8c97, GLASS); addBox(d, x - .04, x + .04, y0, 2.9, -Z - .2, -Z - .1, FRAME); for (const s of [-1.6, 1.6]) addBox(b, x + s - .07, x + s + .07, -.5, 3.1, -32.3, -32.16, PANEL); addBox(b, x - .5, x + .5, 3.32, 3.9, -Z - .3, -Z - .16, 0xc79f3c); }
    for (let i = 0; i < 10; i++) if (i !== 4) addBox(d, -20.5 + i * 4.5, -20.3 + i * 4.5, -.3, 1, -34, -33.8, 0xbf9a3a);
    addBox(b, -X, X, low, .12, -34.4, -Z, 0x9d9b95);
  });
  // Office annex on its own axis and the glazed link to the hall.
  const { b, d } = L, [x0, x1, z0, z1] = ANNEX, H = y0 + 2 * 3.9;
  walls(rect(x0, x1, z0, z1), (e, i) => bands(L, e, { y0, floors: 2, h: 3.9, low, bay: 4, band: 1.5, wall: WHITE, pier: PANEL, pierW: .8, out: .18, glass: PANE, frame: FRAME, mull: 2, lit: (c, f) => (c * 3 + f * 5 + i) % 6 === 0 }));
  parapet(b, rect(x0, x1, z0, z1), H, .9, 0xc08a84, 0x8c4a48); for (const [u, v] of [[x0 + 2.2, x0 + 2.6], [x1 - 2.6, x1 - 2.2]]) addBox(b, u, v, H, H + .1, z0 + 2.2, z1 - 2.2, 0xc08a84); plant(L, x1 - 5, z0 + 9, H, 3, 4, 1.4);
  addBox(b, -32.5, -28.5, 3.2, 3.5, z1, z1 + 2.2, WHITE, 0, { bottom: true }); addBox(b, -31.6, -29.4, y0, 2.9, z1 + .1, z1 + .28, 0x64828e, GLASS); addBox(b, -32.5, -28.5, low, .2, z1, z1 + 2.2, 0xa9a69e);
  walls(LINK, (e, i) => { if (i % 2) return; e.quad(b, 0, e.len, low, y0, .03, GREY); curtain(L, e, 0, e.len, y0, 3.7, { step: 1.8, rows: 2, depth: 0, glass: PANE, frame: FRAME, major: 2, lit: (c, r) => !r && c % 3 === 0, glow: WARM }); fin(b, e, 0, e.len, 3.7, 4.3, 0, .3, WHITE); }); slab(b, LINK, 4.3, 0x5a8570); slab(b, LINK, y0, 0xa9a69e);
}
export { at };
