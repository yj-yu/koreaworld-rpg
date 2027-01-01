// Water culture hall of Hapcheon dam: a pale two-storey bar bent along the lake shore, a low curved
// foyer on its inner side and a second bar set back to the south. Plan, bends and roof levels drawn after
// aerial views, which were only looked at. Heights, window layout, entrance, rails and colours are estimated.
import { addBox, ribbon, slab, tube, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { bands, fin, panels, parapet, plant, steps, walls } from './modern.mjs';

export const NORTH = [[12.5, -23.5], [20, -8.5], [8.5, 0], [-3.5, .5], [-7, -3.5]], WEST = [[-7, -3.5], [-3.5, .5], [-6, 4], [-9.5, 12], [-13.3, 21], [-19.5, 17.8], [-14.5, 8], [-10.5, .5]];
export const COURT = [[-3.5, .5], [-1, 3.5], [-4.8, 9.5], [-4.8, 17.5], [-10, 26.5], [-15, 24], [-13.3, 21], [-9.5, 12], [-6, 4]], FOYER = [[-3.5, .5], [8.5, 0], [9.4, 3], [3.4, 5], [-1.4, 11], [-4.8, 9.5], [-1, 3.5]];
export const SOUTH = [[-4.8, 17.5], [.2, 19.8], [-8, 34], [-13.5, 42.5], [-20, 36], [-10, 26.5]];
const WHITE = 0xd3d0c7, STONE = 0xb3a996, DARK = 0x6f6d67, FRAME = 0xb4babb, PANE = 0x526f7c, LOW = -13, WARM = 0xe8d3a4, ROOF = 0xc4bfb2, TOP = 8.4;

export function hapcheonHall(L) {
  const { b, d } = L;
  const base = e => { e.quad(b, 0, e.len, LOW, 0, .05, 0x8f897c); fin(b, e, 0, e.len, -.14, .06, 0, .14, DARK); const n = Math.round(e.len / 1.3); for (let i = 1; i < n; i++) e.quad(d, e.len * i / n - .02, e.len * i / n + .02, -5, -.14, .07, 0x736e64); for (let k = 1; k < 6; k++) e.quad(d, 0, e.len, -.14 - k * .85, -.1 - k * .85, .07, 0x736e64); };
  const office = (e, i) => bands(L, e, { y0: 0, floors: 2, h: TOP / 2, low: 0, bay: 3, band: .95, wall: WHITE, pier: STONE, pierW: .5, out: .18, glass: PANE, frame: FRAME, mull: 2, lit: (c, f) => (c * 2 + f + i) % 5 === 1 });
  // Lake side: tall glass between slender piers with a deep white head.
  const lake = (e, i) => { const n = Math.max(2, Math.round(e.len / 2.4)), w = e.len / n; e.quad(b, 0, e.len, 0, .6, 0, STONE); e.quad(b, 0, e.len, .6, TOP - .9, -.35, PANE, GLASS); fin(b, e, 0, e.len, TOP - .9, TOP, -.35, .3, WHITE); fin(b, e, 0, e.len, 3.9, 4.3, -.35, .02, WHITE);
    b.pushQuad(0, e.p(0, .6, 0), e.p(0, .6, -.35), e.p(e.len, .6, -.35), e.p(e.len, .6, 0), STONE, [0, 1, 0]);
    for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .16, Math.max(.16, k * w)); fin(b, e, s - .16, s + .16, .6, TOP - .9, -.35, .22, WHITE); if (k < n) { e.quad(d, s + w / 2 - .03, s + w / 2 + .03, .6, TOP - .9, -.3, FRAME); if ((k + i) % 3 === 0) e.quad(b, k * w + .25, (k + 1) * w - .25, 4.4, TOP - 1, -.31, 0x7f9296, GLOW); } }
    for (const y of [1.7, 5.6]) e.quad(d, 0, e.len, y, y + .06, -.3, FRAME); };
  const blank = e => panels(L, e, 0, e.len, 0, TOP, WHITE, { w: 1.9, h: 1.05, joint: 0xa9a69c });

  walls(NORTH, (e, i) => { if (i === 3) return; if (i === 2) { e.quad(b, 0, e.len, 4, TOP, 0, WHITE); fin(b, e, 1, e.len - 1, 5.6, 7, 0, .05, PANE); return; } base(e);
    if (i === 4) lake(e, i); else if (i === 1) office(e, i); else { blank(e); e.quad(b, 5, e.len - 4, 1, 7, .03, PANE, GLASS); fin(b, e, 4.8, e.len - 3.8, .8, 1, 0, .3, WHITE); fin(b, e, 4.8, e.len - 3.8, 7, 7.2, 0, .3, WHITE); for (let s = 7; s < e.len - 4.5; s += 2) fin(b, e, s - .06, s + .06, 1, 7, .03, .14, FRAME); fin(b, e, 5, e.len - 4, 3.9, 4.1, .03, .14, FRAME); } });
  walls(WEST, (e, i) => { if (i === 0) return; if (i < 4) { e.quad(b, 0, e.len, 4, TOP, 0, WHITE); const n = Math.max(1, Math.round(e.len / 2)); for (let k = 0; k < n; k++) { const a = (k + .25) * e.len / n, c = (k + .75) * e.len / n; e.quad(b, a, c, 5.4, 7.2, .03, (k + i) % 3 ? PANE : 0x7f9296, (k + i) % 3 ? GLASS : GLOW); fin(b, e, a - .1, c + .1, 5.25, 5.4, 0, .1, STONE); } return; }
    base(e); if (i === 4) blank(e); else lake(e, i); });
  // Foyer: curved low glass front under a broad flat eave, doors in the middle.
  walls(FOYER, (e, i) => { if (i === 0 || i > 4) return; base(e); if (i === 1) { e.quad(b, 0, e.len, 0, 4.2, 0, STONE); return; } if (i === 4) { panels(L, e, 0, e.len, 0, 4.2, STONE, { w: 1.4, h: .7, joint: 0x8b8374 }); return; }
    e.quad(b, 0, e.len, 0, 3.7, -.2, PANE, GLASS); e.quad(b, 0, e.len, 3.7, 4.2, 0, WHITE); const n = Math.round(e.len / 1.5); for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .06, Math.max(.06, e.len * k / n)); fin(b, e, s - .06, s + .06, 0, 3.7, -.2, .06, FRAME); if (k < n && k % 2) e.quad(b, s + .1, s + 1.2, 3, 3.6, -.16, WARM, GLOW); } e.quad(d, 0, e.len, 2.5, 2.58, -.14, FRAME);
    if (i === 3) { const m = e.len / 2; e.quad(b, m - 1.7, m + 1.7, 0, 2.6, -.14, 0x33424a, GLASS); for (const s of [-1.7, -.85, 0, .85, 1.7]) e.bar(b, m + s - .05, m + s + .05, 0, 2.6, -.14, -.02, 0x50565a);
      e.bar(b, m - 3.2, m + 3.2, 2.95, 3.3, 0, 3.6, WHITE); for (const s of [-2.8, 2.8]) { const p = e.p(m + s, 0, 3.2); tube(b, [[p[0], -3, p[2]], [p[0], 2.95, p[2]]], .11, FRAME, { sides: 7 }); }
      for (const s of [-1.6, 1.6]) e.bar(b, m + s - .2, m + s + .2, 2.88, 2.95, 1.4, 1.8, WARM, GLOW);
      e.bar(b, m - 3.6, m + 3.6, LOW + 8, -.02, 0, 4.4, 0xa8a398); for (let k = 1; k < 5; k++) e.bar(b, m - 3.6, m + 3.6, -5, -.02 - k * .16, 4.4 + (k - 1) * .36, 4.4 + k * .36, 0xaeaa9e); } });
  parapet(b, FOYER, 4.2, .45, WHITE, 0xcbc7bb);
  // Sunken link roof with timber deck strips.
  slab(b, COURT, 4, 0x8c8272); walls(COURT, (e, i) => { if (i === 3 || i === 4 || i === 2) { base(e); if (i === 2) { e.quad(b, 0, e.len, 0, 3.4, -.1, PANE, GLASS); e.quad(b, 0, e.len, 3.4, 4.6, 0, WHITE); for (let s = 1.6; s < e.len; s += 1.6) fin(b, e, s - .05, s + .05, 0, 3.4, -.1, .05, FRAME); } else { e.quad(b, 0, e.len, 0, 4.6, 0, i === 3 ? STONE : WHITE); } } });
  { const A = [[-4.6, 3.2], [-8, 11.6], [-11.8, 20.6], [-13.6, 23.4]], B = [[-1.6, 4], [-5.4, 10], [-6.4, 17.8], [-10.4, 25]]; for (let i = 0; i < 3; i++) for (let k = 0; k < 7; k++) { const f = (P, t) => P[i].map((v, n) => v + (P[i + 1][n] - v) * t), m = f(A, k / 7), n = f(B, k / 7), u = f(A, (k + .86) / 7), v = f(B, (k + .86) / 7); (k % 2 ? d : b).pushQuad(0, [m[0], 4.06, m[1]], [n[0], 4.06, n[1]], [v[0], 4.06, v[1]], [u[0], 4.06, u[1]], k % 2 ? 0x75654f : 0x7f6e57, [0, 1, 0]); } }
  // South bar.
  walls(SOUTH, (e, i) => { if (i === 5) { e.quad(b, 0, e.len, 0, TOP, 0, WHITE); return; } base(e); if (i === 1 || i === 2) office(e, i + 1); else if (i === 4) lake(e, i); else { blank(e); if (e.len > 5) { e.quad(b, 1.8, e.len - 1.8, 4.9, 7.1, .03, PANE, GLASS); fin(b, e, 1.6, e.len - 1.6, 4.75, 4.9, 0, .15, STONE); } } });
  for (const r of [NORTH, WEST, SOUTH]) { parapet(b, r, TOP, .8, WHITE, ROOF, .5); }
  // Roof details: hatch, small lights, membrane seams, plant.
  plant(L, 9.6, -5.6, TOP, 3, 1.2, .5, 0x9b988f); plant(L, -12.5, 9.5, TOP, 1.2, 1.2, .9); plant(L, -9.6, 32, TOP, 2.6, 2, 1.1);
  for (const [x, z] of [[4.4, -9.4], [8.4, -13], [12.4, -16.4], [-13, 13.6], [-8.4, 27]]) { addBox(b, x - .5, x + .5, TOP, TOP + .4, z - .5, z + .5, 0xb9b6ac); slab(d, [[x - .4, z - .4], [x + .4, z - .4], [x + .4, z + .4], [x - .4, z + .4]], TOP + .42, 0x6f8c96); }
  for (let k = 1; k < 7; k++) { const t = k / 7, p = [12.5 - 19.5 * t, -23.5 + 20 * t], q = [20 - 11.5 * Math.min(1, t), -8.5 + 8.5 * t]; ribbon(d, [[p[0] + .4, TOP + .03, p[1] + .3], [q[0] - .5, TOP + .03, q[1] - .3]], .06, 0x9f9b90, { across: [.7, 0, -.7] }); }
  // Lake terrace on the west: paving, glass rail and viewing scopes.
  { const T = [[-19.5, 17.8], [-13.3, 21], [-15, 24], [-10, 26.5], [-20, 36], [-27, 27]], y = -.5; slab(b, T, y, 0x9a9184); walls(T, (e, i) => { if (i < 3) return; if (i > 3) { e.quad(b, 0, e.len, LOW, y, 0, 0x8f897c); e.quad(b, 0, e.len, y + .1, y + 1.05, -.08, 0x86a0a8, GLASS); fin(b, e, 0, e.len, y + 1.05, y + 1.13, -.12, 0, FRAME); const n = Math.round(e.len / 1.6); for (let k = 0; k <= n; k++) fin(k % 2 ? d : b, e, Math.max(0, e.len * k / n - .03), Math.min(e.len, e.len * k / n + .03), y, y + 1.05, -.12, -.02, FRAME); } });
    L.terrace = T; for (const [x, z] of [[-24.6, 26.4], [-22, 30]]) { tube(d, [[x, y, z], [x, y + 1.1, z]], .06, DARK, { sides: 6 }); tube(d, [[x - .45, y + 1.3, z - .1], [x + .35, y + 1.15, z + .1]], .11, 0x4d7f95, { sides: 6 }); } for (const [x, z] of [[-20.5, 24], [-18, 28.5]]) { addBox(b, x - .9, x + .9, y + .4, y + .47, z - .25, z + .25, 0x8a6d4d, 0, { bottom: true }); addBox(b, x - .7, x + .7, y, y + .4, z - .15, z + .15, 0x6b6a65); } }
  for (const [x, z] of [[10.5, 6], [3.5, 14], [2.6, 22]]) { addBox(b, x - .08, x + .08, -3, 3.4, z - .08, z + .08, DARK); addBox(b, x - .14, x + .14, 3.4, 3.7, z - .14, z + .14, WARM, GLOW); }
}
