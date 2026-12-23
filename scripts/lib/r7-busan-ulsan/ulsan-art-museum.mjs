// Ulsan Art Museum (opened 2022): stacked white slabs with deep eaves over teal glass, beside the old Ulsan Dongheon.
// South front, eaves, glass bands, lower forecourt, sign plinth and boards: visitor photos (Korea Tourism Organization)
// and, for the west side, photos taken from the Dongheon yard, looked at only. Roof plan, solar panels, planting
// strips, lower court and the south and north blocks from aerial views. Estimated: heights (from people on the
// balcony), depth of the lower court (kept shallow over the terrain model), the north block, the south block walls.
import { createLeveled, addBox, addBlob, ribbon, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { faces, rect, tone, curtain, doors, letters } from './kit.mjs';
import { place, range } from './shared.mjs';

const W = 0xcfd0cd, W2 = 0xb9bab8, CON = 0xa3a3a0, PAV = 0xb5b3ab, GL = 0x4f858c, FR = 0x86999c, DRY = 0x857559, PANEL = 0x2f3b46;

export function build() {
  const L = createLeveled({ flat: true, seed: 75, emissive: [1, .87, .66], matte: { rough: .7, metal: .02 } }), { b, d } = L;
  /** Slab with a deep fascia, its joints and underside. */
  const eave = (x0, x1, z0, z1, y0, y1, top = W2) => { const g = faces(x0, x1, z0, z1); for (const k in g) { g[k].quad(b, 0, g[k].len, y0, y1, 0, W); const n = Math.round(g[k].len / 4); for (let i = 1; i < n; i++) g[k].quad(d, i * g[k].len / n - .02, i * g[k].len / n + .02, y0, y1, .012, 0x9c9d9b); } slab(b, rect(x0, x1, z0, z1), y1, top); slab(b, rect(x0, x1, z0, z1), y0, 0xa6a7a4, { down: true }); };
  const glass = (e, s0, s1, y0, y1, cols, o = {}) => curtain(L, e, s0, s1, y0, y1, { cols, levels: [], glass: GL, frame: FR, depth: 0, w: .035, glow: 0xc9bd98, lit: (c, r) => (c * 7 + 3) % 11 === 0, ...o });
  const rail = (pts, y) => { for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.6)), nr = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l]; for (const s of [1, -1]) b.pushQuad(GLASS, [p[0], y + .08, p[1]], [q[0], y + .08, q[1]], [q[0], y + 1.05, q[1]], [p[0], y + 1.05, p[1]], 0x9dbab8, nr.map(v => v * s)); ribbon(b, [[p[0], y + 1.1, p[1]], [q[0], y + 1.1, q[1]]], .06, 0xa9b3b3); for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; ribbon(d, [[x, y, z], [x, y + 1.1, z]], .05, 0xa9b3b3, { across: [(q[0] - p[0]) / l, 0, (q[1] - p[1]) / l] }); } } };

  // Main block: glass entrance storey facing south and east, white wall to the Dongheon, two stacked eaves, set-back top.
  { const lo = faces(-23, 0, -63, -27), S = 4.6, T = 8.4;
    glass(lo.f, 0, 23, 0, S - 1.1, 18); glass(lo.r, 0, 20, 0, S - 1.1, 15); lo.r.quad(b, 20, lo.r.len, 0, S - 1.1, 0, W); lo.l.quad(b, 0, lo.l.len, -4, S - 1.1, 0, W); lo.k.quad(b, 0, 23, -4, S - 1.1, 0, W); for (const y of [-1, 1.4]) lo.l.quad(d, 0, lo.l.len, y, y + .03, .012, 0x9c9d9b); for (let s = 4; s < 36; s += 4) lo.l.quad(d, s, s + .03, -2, S - 1.1, .012, 0x9c9d9b);
    lo.f.quad(b, 3.5, 7.8, 0, 2.9, .05, 0xc2b48e, GLOW); for (const s of [14.2, 17.4, 19.7]) doors(L, lo.f, s, .02, { w: 2.1, h: 2.5, o: .06, frame: 0xc3c7c6 });
    eave(-25, 1.6, -65, -25.2, S - 1.1, S);
    const up = faces(-23, 0, -63, -27); glass(up.f, 0, 23, S, T - 1, 22); glass(up.r, 0, 36, S, T - 1, 30); up.k.quad(b, 0, 23, S, T - 1, 0, W2); up.l.quad(b, 0, 36, S, S + .9, .02, 0x8f9290); glass(up.l, 0, 36, S + .9, T - 1, 22);
    rail([[-24.7, -25.5], [1.3, -25.5], [1.3, -45]], S);
    eave(-25, 1.6, -65, -25.2, T - 1, T, 0xb7b8b4); letters(b, faces(-25, 1.6, -65, -25.2).f, '울산시립미술관', 21, T - .85, .68, .05, 0x3a3f42, { weight: .14 }); faces(-25, 1.6, -65, -25.2).f.quad(b, 19.8, 20.6, T - .85, T - .2, .04, 0x5a6063); rail([[-24.7, -27], [-24.7, -25.5], [1.3, -25.5], [1.3, -64]], T);
    const t = faces(-21.6, -4.2, -61.5, -29); for (const k in t) glass(t[k], 0, t[k].len, T, T + 1.8, Math.round(t[k].len / 1.3), { lit: null }); eave(-23, -2.6, -63, -27.4, T + 1.8, T + 2.6, 0xaab0ae);
    // Solar panel rows and the open plant court on the roof.
    const y = T + 3.1; for (const [x0, x1] of [[-22, -17.6], [-16.9, -12.6], [-11.7, -7.5], [-6.9, -3.4]]) for (const [z0, z1] of x0 < -12 ? [[-62, -54.6], [-46.8, -28.6]] : [[-62, -51.2], [-50.6, -28.6]]) { addBox(b, x0, x1, T + 2.7, y, z0, z1, 0x7f8689); slab(b, rect(x0 + .05, x1 - .05, z0 + .05, z1 - .05), y + .02, PANEL); for (let z = z0 + 1; z < z1; z += 1.02) ribbon(d, [[x0, y + .04, z], [x1, y + .04, z]], .05, 0x69747c, { across: [0, 0, 1] }); for (const u of [.33, .66]) ribbon(d, [[x0 + (x1 - x0) * u, y + .04, z0], [x0 + (x1 - x0) * u, y + .04, z1]], .04, 0x69747c, { across: [1, 0, 0] }); }
    addBox(b, -21, -18.6, T + 2.6, y, -53.4, -48, 0x8c9291); for (const [x, z] of [[-16, -52], [-14, -49.5], [-16.4, -48.6]]) addBox(b, x - .8, x + .8, T + 2.6, T + 4, z - .7, z + .7, 0xc4c6c3); }

  // Deck: paving, planting strips, skylight, garden and its retaining walls.
  slab(b, [[-25, -76], [14, -76], [14, 1], [4, 1], [4, 44], [-25, 44]], 0, PAV);
  { const w = (p, q, y1, hex = W) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nr = [(p[1] - q[1]) / l, 0, (q[0] - p[0]) / l]; b.pushQuad(0, [p[0], -5, p[1]], [q[0], -5, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], hex, nr); const n = Math.round(l / 5); for (let i = 1; i < n; i++) { const x = p[0] + (q[0] - p[0]) * i / n + nr[0] * .012, z = p[1] + (q[1] - p[1]) * i / n + nr[2] * .012; ribbon(d, [[x, -4, z], [x, y1, z]], .04, 0x9c9d9b, { across: [nr[2], 0, nr[0]] }); } };
    w([-25, -76], [-25, 44], 0); w([-25, 44], [4, 44], 0, CON); w([14.6, 1], [14.6, -76], .9); addBox(b, 14, 14.6, -1, .9, -76, 1, W); }
  for (const [x0, x1, z0, z1] of [[5.2, 8.4, -64, -21], [-23, 8.4, -23.4, -21], [-23, 12, -18.2, -15.6]]) { addBox(b, x0 - .15, x1 + .15, 0, .4, z0 - .15, z1 + .15, 0xbdbcb6); slab(b, rect(x0, x1, z0, z1), .44, DRY); }
  addBox(b, 2.6, 3.9, 0, .7, -62, -34, W); slab(b, rect(2.75, 3.75, -61.8, -34.2), .73, GL, { bucket: GLASS }); for (let z = -60; z < -35; z += 2) ribbon(d, [[2.7, .76, z], [3.8, .76, z]], .06, FR, { across: [0, 0, 1] });
  addBox(b, -17.3, -1.7, 0, .3, -6.3, 19.3, 0xc3c1b8); slab(b, rect(-17, -2, -6, 19), .34, DRY);
  for (const i of range(14)) { const a = i * 2.4, x = i < 14 ? 6.8 + Math.sin(a) * .8 : -20 + (i - 14) * 2.6, z = i < 14 ? -62 + i * 3 : -16.9 + Math.cos(a) * .4; addBlob(i % 2 ? b : d, { x, y: .75, z, rx: .6, ry: .5, rz: .6, hex: [0x6d7a45, 0x8b7f4c, 0x5b6f3e][i % 3], jit: .25, seed: i }); }
  for (let x = -20; x < 14; x += 4) for (const [z0, z1] of [[-15.2, -6.6]]) ribbon(d, [[x, .012, z0], [x, .012, z1]], .04, 0x8f8d86, { across: [1, 0, 0] }); for (const z of [-12, -9]) ribbon(d, [[-25, .012, z], [14, .012, z]], .04, 0x8f8d86, { across: [0, 0, 1] });

  // Lower forecourt: glass under the deck, overhanging deck edge with a glass rail, stair and the tall east wall.
  const Y = -1.75; slab(b, rect(4, 15, 1, 44), Y, PAV); { const n = faces(4, 14, -4, 1).f; n.quad(b, 0, 10, -.75, 0, .02, W); glass(n, 0, 10, Y, -.75, 7, { lit: null }); b.pushQuad(0, [14, -5, 1], [15, -5, 1], [15, 0, 1], [14, 0, 1], W2, [0, 0, 1]); }
  { const e = faces(-20, 4, 1, 44).r; e.quad(b, 0, 43, Y, -.6, 0, CON); addBox(b, 4, 5.2, -.75, .02, 7.5, 44, W); rail([[5.1, 44], [5.1, 7.5], [4, 7.5], [4, 1], [14, 1]], .02); }
  for (const i of range(10)) { const h = -Y / 10, z = 13 - i * .55; b.pushQuad(0, [4, Y + i * h, z], [7, Y + i * h, z], [7, Y + (i + 1) * h, z], [4, Y + (i + 1) * h, z], 0x96948c, [0, 0, 1]); b.pushQuad(0, [4, Y + (i + 1) * h, z], [7, Y + (i + 1) * h, z], [7, Y + (i + 1) * h, z - .55], [4, Y + (i + 1) * h, z - .55], PAV, [0, 1, 0]); } b.pushTri(0, [7, Y, 13], [7, Y, 7.5], [7, 0, 7.5], CON, [1, 0, 0]); slab(b, rect(4, 7, 1, 7.6), .01, PAV); { const f = faces(4, 7, 1, 7.6); f.r.quad(b, 0, 6.6, Y, .01, 0, CON); }
  ribbon(b, [[7, Y + 1, 13], [7, .95, 7.5]], .06, 0xc3c7c6); for (const t of [0, .5, 1]) ribbon(b, [[7, Y - Y * t, 13 - 5.5 * t], [7, Y - Y * t + 1, 13 - 5.5 * t]], .06, 0xc3c7c6, { across: [0, 0, 1] });
  addBox(b, 15, 17.2, -5, 1.5, 1, 30, W); { const g = faces(15, 17.2, 1, 30); for (const [e, n] of [[g.l, 6], [g.r, 6]]) { for (const i of range(n)) e.quad(d, i * 29 / n, i * 29 / n + .04, -3, 1.5, .012, 0x9c9d9b); e.quad(d, 0, 29, -.4, -.36, .012, 0x9c9d9b); } } addBox(b, 15, 15.6, -5, Y + .5, 30, 44, W);
  for (const x of [9.2]) { addBox(b, x, x + 5, Y, Y + .45, 5, 27, 0xc3c1b8); slab(b, rect(x + .15, x + 4.85, 5.15, 26.85), Y + .48, 0xa07f6a); }
  for (const i of range(6)) { const y = Y - i * .17, z = 44 + i * .36; b.pushQuad(0, [4, y - .17, z], [15.6, y - .17, z], [15.6, y, z], [4, y, z], 0x96948c, [0, 0, 1]); b.pushQuad(0, [4, y - .17, z], [15.6, y - .17, z], [15.6, y - .17, z + .36], [4, y - .17, z + .36], PAV, [0, 1, 0]); }
  // Sign plinth with standing letters, information boards.
  addBox(b, 7, 15, Y, Y + 1, 40.4, 41.6, 0x2b2d2f); { const e = faces(7, 15, 40.4, 41.1).f; letters(b, e, '울산시립미술관', .45, Y + 1.05, .98, 0, 0xe6e6e2, { weight: .2, gap: 1.05 }); letters(b, e, '울산시립미술관', .47, Y + 1.05, .98, -.25, 0xaeb0ae, { weight: .2, gap: 1.05 }); const f = faces(7, 15, 40.4, 41.6).f; for (const [i, w] of [1.3, .9, 1.5].entries()) f.quad(b, .8 + i * 1.7, .8 + i * 1.7 + w * .95, Y + .42, Y + .62, .02, 0xc9cac8); }
  for (const [x, w] of [[4.9 + .5, 1], [6.7, 2.3]]) { addBox(b, x, x + w, Y, Y + 2.6, 34.4, 34.65, 0x33241f); const e = faces(x, x + w, 34.4, 34.65).f; for (const i of range(5)) e.quad(d, .18, .18 + w * (.35 + .1 * (i % 3)), Y + .7 + i * .33, Y + .78 + i * .33, .012, 0xcfc9c2); if (w > 2) { e.quad(d, 1.1, 2.1, Y + 1.7, Y + 2.2, .02, 0x9a948d); } }

  // South block with the cafe and the north block running into the hill.
  { const g = faces(-25.5, -7, 26.5, 41.5); glass(g.k, 0, 18.5, 0, 4.4, 14); glass(g.r, 0, 15, 0, 4.4, 11); g.f.quad(b, 0, 18.5, -5, 4.4, 0, W2); glass(g.f, 1.5, 17, .4, 3.6, 11, { depth: -.03 }); g.l.quad(b, 0, 15, -5, 4.4, 0, W2); eave(-27, -5, 25, 43.4, 4.4, 5.5, 0xa9b4b4); addBox(b, -19, -11, 5.5, 5.62, 38.8, 40, 0x59636a); addBox(b, -17.3, -15.6, 5.5, 6.5, 32.5, 34.2, 0x9fa5a4); for (const x of [-19.6, -12.3]) ribbon(d, [[x, 5.52, 25.4], [x, 5.52, 43]], .06, 0x8b9696, { across: [1, 0, 0] }); }
  { const g = faces(-13, 3.8, -104.5, -75.8), y0 = 2.3; for (const k in g) { g[k].quad(b, 0, g[k].len, -4, y0, 0, W); glass(g[k], 0, g[k].len, y0, 5.6, Math.round(g[k].len / 1.5), { lit: null }); } eave(-14.6, 5.4, -106, -74.4, 1.3, y0); eave(-14.6, 5.4, -106, -74.4, 5.6, 6.6, 0xa9b0ae);
    addBox(b, -4.6, 3.6, 6.7, 7.1, -104, -75.6, 0x7f8689); slab(b, rect(-4.5, 3.5, -103.9, -75.7), 7.12, PANEL); for (let z = -103; z < -76; z += 1.02) ribbon(d, [[-4.6, 7.14, z], [3.6, 7.14, z]], .05, 0x69747c, { across: [0, 0, 1] }); for (const x of [-2.5, -.5, 1.5]) ribbon(d, [[x, 7.14, -104], [x, 7.14, -75.6]], .04, 0x69747c, { across: [1, 0, 0] });
    addBox(b, -12.4, -6, 6.6, 6.9, -104, -78, 0x8b908f); for (const i of range(7)) addBox(b, -11.6 + (i % 2) * 3, -9.6 + (i % 2) * 3, 6.9, 8, -102 + i * 3.4, -100 + i * 3.4, i > 4 ? 0xd2d3d0 : 0xa3a8a6); }
  place(L, 4 * Math.PI / 180);
  return L;
}
