// Haenam County Hall: seven storeys and one basement, 18,597 m2, finished in
// September 2021 (Haema Architects). The plan is the mapped outline: a 70 m bar
// and a bent west wing, used here for the five-storey council. Published design
// idea: Haenamnu, a gate pavilion on a restored piece of the town wall, joins
// the citizens' plaza to the second floor. Facade pattern, colours, storey
// heights and the exact place of the pavilion are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, column, finishModel, handrail, jitter, latticeDoors, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(2021, [.6, .5, .34]), id = 'county-haenam-hall';
const G = 4.1, H1 = 4.6, H = 3.9, F2 = G + H1; // plaza level, storeys, second floor; y = 0 is buried
const stone = 0xb9b3a6, pale = 0xc9c5ba, dark = 0x565b5e, glass = 0x415a68, frame = 0x6b7276, terra = 0x8a6650, wallStone = 0x8d8678;
// Wall frame along an outline edge, seen from outside from left to right.
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], f = (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]; f.L = l; return f; };
const pane = (f, u0, u1, y0, y1, d, lit) => { const on = b.rng() < lit; panel(b, f, u0, u1, y0, y1, d, on ? shade(HUE.glassPale, .75 + b.rng() * .4) : jitter(b, glass, .2), on ? GLOW : 0); };
// One office storey: a stone band, deep window reveals and an upright fin.
function storey(f, u0, u1, y, h, { w = 3.5, fin = .5, sill = 1, col = stone, lit = .3, finCol = pale, mull = 1, back = -.35, up = '', run = 0 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / w)), W = (u1 - u0) / n;
  bar(b, f, u0, u1, y - .25, y + sill, back, 0, col);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * W, c = a + W;
    pane(f, a, c, y + sill, y + h - .25, back, lit);
    for (let k = 1; k <= mull; k++) { const m = a + W * k / (mull + 1); panel(b, f, m - .04, m + .04, y + sill, y + h - .25, back + .05, frame); }
    panel(b, f, a, c, y + sill + (h - sill - .25) * .72, y + sill + (h - sill - .25) * .72 + .07, back + .055, frame);
    if (sill > .3) panel(b, f, a + W / 2 - .02, a + W / 2 + .02, y - .25, y + sill, .01, shade(col, .72));
    if (up) { if (up === 'first') bar(b, f, a - fin / 2, a + fin / 2, y + sill, y + sill + run, back, fin > .4 ? .02 : .3, finCol); } else bar(b, f, a - fin / 2, a + fin / 2, y + sill, y + h - .25, back, fin > .4 ? .02 : .3, finCol);
  }
}
const flat = (pts, y, hex) => addQuad(b, ...pts.map(([x, z]) => [x, y, z]), hex);
// Roof slab with a parapet that has a pale coping.
function roof(pts, y, up = 1.2, hex = 0x8b8c88) {
  flat(pts, y, hex);
  pts.forEach((p, i) => { const f = edge(p, pts[(i + 1) % pts.length]); bar(b, f, 0, f.L, y - .3, y + up, -.3, .05, pale); addQuad(b, f(f.L, y, -.3), f(0, y, -.3), f(0, y + up, -.3), f(f.L, y + up, -.3), shade(pale, .7)); });
}

// Main bar: seven storeys, x -10 to 60.5, z -12 to 6.4.
const X0 = -10.1, X1 = 60.4, Zf = 6.4, Zb = -12, TOP = F2 + 6 * H;
const front = edge([X0, Zf], [X1, Zf]), right = edge([X1, Zf], [X1, Zb]), back = edge([X1, Zb], [X0, Zb]);
addBox(b, X0, X1, 0, G + .3, Zb, Zf, 0x77756f);
{ // Two civic storeys of glass behind round columns, under the office block.
  const D = -2.6, n = 20, W = front.L / n;
  addQuad(b, front(0, F2 + H - .25, D), front(front.L, F2 + H - .25, D), front(front.L, F2 + H - .25, 0), front(0, F2 + H - .25, 0), 0x9c8d78);
  for (let i = 0; i < n; i++) {
    const a = i * W, c = a + W, door = i === 6 || i === 7 || i === 14;
    for (const [y0, y1] of [[G + .3, F2 - .35], [F2 + .1, F2 + H - .25]]) {
      pane(front, a, c, y0, y1, D, .5);
      panel(b, front, a - .05, a + .05, y0, y1, D + .06, frame); panel(b, front, a + W / 2 - .035, a + W / 2 + .035, y0, y1, D + .05, frame);
      panel(b, front, a, c, y0 + 2.45, y0 + 2.53, D + .055, frame);
    }
    bar(b, front, a, c, F2 - .35, F2 + .1, D, D + .5, pale);
    if (door) { bar(b, front, a + .2, c - .2, G + 2.75, G + 2.95, D, D + 1.7, dark); panel(b, front, a + .35, c - .35, G + .3, G + 2.7, D + .08, 0x7f959c, GLOW); for (const u of [a + W / 2 - .12, a + W / 2 + .12]) panel(b, front, u - .025, u + .025, G + 1, G + 2, D + .13, 0xb7bcbd); }
    if (i % 2 === 0) { const p = front(a + (i ? 0 : .5), 0, -.55); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G, y1: F2 + H - .2, r0: .36, r1: .36, sides: 10, hex: pale, capTop: false }); }
  }
  for (const s of [0, 1]) { const f = s ? right : edge([X0, Zb], [X0, Zf]); storey(f, 0, f.L, G + .3, H1 - .3, { col: 0x8c877c, sill: .5 }); storey(f, 0, f.L, F2, H, { col: 0x8c877c, sill: .5 }); }
}
for (let k = 1; k < 6; k++) {
  const y = F2 + k * H;
  // Offices: pale uprights on the long front, a terracotta louvred field in the middle.
  const up = k === 1 ? 'first' : 'on', run = 5 * H - .5;
  storey(front, 0, 17.6, y, H, { w: 3.5, sill: 1, up, run: run - .75 });
  storey(front, 17.6, 45.8, y, H, { w: 1.76, fin: .22, sill: .55, col: 0x7d7a73, finCol: terra, mull: 0, up, run: run - .3 });
  storey(front, 45.8, front.L, y, H, { w: 3.5, sill: 1, up, run: run - .75 });
  storey(right, 0, right.L, y, H, { w: 6.1, fin: 2, sill: 1.1, mull: 1 });
}
for (let k = 0; k < 7; k++) storey(back, 0, back.L, k ? F2 + (k - 1) * H : G + .3, k ? H : H1 - .3, { w: 7.05, sill: 1.25, fin: 1.8, lit: .25, mull: 2 });
{ // Raised frame round the louvred field.
  for (const u of [17.6, 45.8]) bar(b, front, u - .35, u + .35, F2 + H - .25, TOP + .9, -.2, .85, pale);
  bar(b, front, 17.95, 45.45, TOP - .25, TOP + .9, -.2, .85, pale); bar(b, front, 17.95, 45.45, F2 + H - .5, F2 + H - .05, -.2, .85, pale);
}
for (const [f, a, c] of [[front, 0, 17.25], [front, 46.15, front.L], [right, 0, right.L], [back, 0, back.L]]) bar(b, f, a, c, TOP - .25, TOP + .2, -.3, 0, stone);
{ const f = edge([X0, Zb], [X0, Zf]); for (let k = 1; k < 6; k++) storey(f, 0, f.L, F2 + k * H, H, { w: 6.1, fin: 2.4, sill: 1.1, mull: 1 }); }
roof([[X0, Zf], [X1, Zf], [X1, Zb], [X0, Zb]], TOP);
// Plant rooms, louvres and solar panels on the roof.
addBox(b, 4, 20, TOP, TOP + 3.2, -10.6, -3, 0x9b9a93); { const f = wallFrame('front', 0, 12, -2.98); for (let i = 0; i < 9; i++) panel(b, f, -7.4, 7.4, TOP + .5 + i * .28, TOP + .62 + i * .28, .02, dark); }
for (const x of [24, 29, 34, 39, 44, 49, 54]) { addQuad(b, [x, TOP + .5, -1], [x + 4.2, TOP + .5, -1], [x + 4.2, TOP + 1.7, -4], [x, TOP + 1.7, -4], 0x2f3d50); addQuad(b, [x + 4.2, TOP + .45, -1], [x, TOP + .45, -1], [x, TOP + 1.65, -4], [x + 4.2, TOP + 1.65, -4], 0x777b7d); for (const u of [.3, 3.9]) addStrut(b, [x + u, TOP, -3.7], [x + u, TOP + 1.6, -3.7], .05, frame); }

// Stair and lift cores behind the bar.
for (const [a, c, z, h] of [[3, 21, -19.9, TOP + 1.2], [-39.8, -19.8, -21.8, F2 + 4 * H + 1]]) {
  addBox(b, a, c, 0, h, z, z + 10, stone);
  const f = edge([c, z], [a, z]);
  for (let y = G + 1; y < h - 3; y += H) { for (let u = 1.5; u < f.L - 2; u += 5) pane(f, u, u + 1.2, y, y + 2, .02, .3); panel(b, f, 0, f.L, y - .6, y - .5, .012, shade(stone, .72)); }
}

// Council wing: five storeys on the bent plan.
const A = [-51.6, 19.7], B = [-10.1, 6.4], C = [-60.1, -8.5], D = [-19.7, -14], T5 = F2 + 4 * H;
const wf = edge(A, B), wl = edge(C, A), wb = edge(D, C);
flat([A, B, D, C], G + .3, 0x77756f); for (const f of [wf, wl, wb]) bar(b, f, 0, f.L, 0, G + .3, -.3, .02, 0x77756f);
for (const [f, m] of [[wf, 0], [wl, 1], [wb, 2]]) for (let k = 0; k < 5; k++) {
  const y = k ? F2 + (k - 1) * H : G + .3, h = k ? H : H1 - .3;
  if (!m && k > 2) { storey(f, 0, 14, y, h, { w: 3.5, sill: .9, col: 0x8f8779 }); storey(f, 14, f.L - 1.5, y, h, { w: 1.72, fin: .26, sill: .1, col: 0x7d7a73, finCol: pale, mull: 0, lit: .45, up: k === 3 ? 'first' : 'on', run: 2 * H - .35 }); }
  else storey(f, 0, m ? f.L : f.L - 1.5, y, h, m ? { w: 5.8, fin: 2.5, sill: 1.1, mull: 1, col: 0x8f8779, finCol: 0x9d9585 } : { w: 3.6, sill: .7, col: 0x8f8779, finCol: 0x9d9585, lit: .4 });
}
{ const e = edge(B, D); panel(b, e, 0, e.L, 0, T5 + .1, -.02, 0x8f8779); for (let k = 0; k < 4; k++) for (const u of [5, 13]) pane(e, u, u + 2.6, F2 + k * H + 1, F2 + k * H + 2.9, .02, .3); }
bar(b, wf, 13.6, wf.L - 1.2, F2 + 2 * H - .55, F2 + 2 * H - .1, -.2, .9, pale); bar(b, wf, 13.6, wf.L - 1.2, T5 - .3, T5 + 1.3, -.2, .9, pale); for (const u of [13.6, wf.L - 1.8]) bar(b, wf, u, u + .6, F2 + 2 * H - .1, T5 - .3, -.2, .9, pale);
for (const f of [wf, wl, wb]) bar(b, f, 0, f.L, T5 - .25, T5 + .2, -.3, 0, 0x8f8779);
roof([A, B, D, C], T5, 1.1);
addBox(b, -42, -30, T5, T5 + 2.6, -6, 2, 0x9b9a93);
{ // Council door with a canopy, and signs.
  bar(b, wf, 5, 12.5, G + 3.1, G + 3.45, 0, 2.6, dark); for (const u of [5.6, 11.9]) bar(b, wf, u - .12, u + .12, G, G + 3.1, 2.1, 2.34, dark);
  for (const u of [6.9, 8.75, 10.6]) panel(b, wf, u - .85, u + .85, G + .32, G + 2.8, .06, 0x7f959c, GLOW);
  bar(b, wf, 5, 12.5, G, G + .3, 0, 1.5, 0x9b978d); bar(b, wf, 6.1, 11.4, G + 3.45, G + 4.4, 1.9, 2.05, 0x474c4e); signText(b, wf, '해남군의회', 8.75, G + 3.62, .62, { d: 2.07, hex: 0xddd8ca, gap: .2 });
}
signText(b, front, '해남군청', 31.7, TOP + 1.12, 1.9, { d: .4, hex: 0x3b5b74, w: .13 });
for (let i = 0; i < 4; i++) for (const y of [TOP + .95]) panel(b, front, 26.8 + i * 3.2, 27 + i * 3.2, y - .1, y + 1.9, .3, frame);

// Restored town wall with an arch, carrying Haenamnu; a deck leads to the second floor.
const gx = 5, W0 = 19.4, W1 = 24.4, WL = 16, m = 2.1, WT = F2 + .1;
function townWall(x0, x1, y0, y1) {
  for (const side of ['front', 'back']) {
    const f = wallFrame(side, (W1 - W0) / 2, (x0 + x1) / 2, (W0 + W1) / 2), L = (x1 - x0) / 2; panel(b, f, -L, L, y0, y1, -.04, shade(wallStone, .5));
    let y = y0; while (y < y1 - .1) { const h = Math.min(y1 - y, .42 + b.rng() * .34); let u = -L; while (u < L - .05) { let w = side === 'front' ? .5 + b.rng() * .7 : 1.1 + b.rng() * 1.1; if (L - u - w < .4) w = L - u; panel(b, f, u + .025, u + w - .025, y + .025, y + h - .025, b.rng() * .05, jitter(b, wallStone, .17)); u += w; } y += h; }
  }
}
townWall(gx - WL, gx - m, 1.6, WT); townWall(gx + m, gx + WL, 1.6, WT);
townWall(gx - m, gx + m, G + 3.5, WT);
for (const s of BOTH) { // jambs and the arch ring
  const f = wallFrame(s < 0 ? 'right' : 'left', 0, gx + s * m, (W0 + W1) / 2); for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) panel(b, f, -2.5 + k * 1.67 + .02, -.83 + k * 1.67 - .02, G - .1 + i * .52, G + .4 + i * .52, .03, jitter(b, 0xa39c8e, .1));
  const e = wallFrame(s < 0 ? 'left' : 'right', WL, gx, (W0 + W1) / 2); for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) panel(b, e, -2.5 + k * 1.25 + .02, -1.25 + k * 1.25 - .02, 1.6 + i * .8 + .02, 2.38 + i * .8, .02, jitter(b, wallStone, .15));
}
for (let i = 0; i < 9; i++) { // barrel vault and voussoirs
  const a0 = Math.PI * i / 9, a1 = Math.PI * (i + 1) / 9, p = (a, r) => [gx - Math.cos(a) * r, G + 2.5 + Math.sin(a) * r * .62], q = p(a0, m), r = p(a1, m), o = p(a0, m + .6), t = p(a1, m + .6);
  addQuad(b, [q[0], q[1], W1], [q[0], q[1], W0], [r[0], r[1], W0], [r[0], r[1], W1], jitter(b, 0x8b8577, .1));
  for (const [z, s] of [[W1 + .08, 1], [W0 - .08, -1]]) { const v = [[q[0], q[1], z], [r[0], r[1], z], [t[0], t[1], z], [o[0], o[1], z]]; addQuad(b, ...(s > 0 ? v : v.reverse()), jitter(b, 0xa8a193, .09)); }
}
addBox(b, gx - WL, gx + WL, WT - .1, WT + .02, W0, W1, 0x9b9487); // walk on top
for (let i = 0; i < 16; i++) { const x = gx - WL + i * 2 * WL / 16; addBox(b, x + .12, x + 2 * WL / 16 - .12, WT, WT + (i % 2 ? .95 : 1.1), W1 - .55, W1 - .05, jitter(b, 0x999183, .1)); addQuad(b, [x + .05, WT + 1.02, W1 + .02], [x + 1.95, WT + 1.02, W1 + .02], [x + 1.95, WT + 1.25, W1 - .3], [x + .05, WT + 1.25, W1 - .3], 0x55595c); }
{ // The pavilion: three bays by two, open between red columns.
  const cz = (W0 + W1) / 2 - .1, X = 4.7, Z = 1.95, y0 = WT + .42, y1 = y0 + 2.75;
  stoneBase(b, gx - X - .6, gx + X + .6, WT, y0, cz - Z - .45, cz + Z + .4, { course: .3, block: 1.4, cap: .14 });
  for (const x of [-X, -X / 3, X / 3, X]) for (const s of BOTH) column(b, gx + x, cz + s * Z, y0, y1, .17, { head: HUE.green, sides: 8, footH: .15 });
  for (const s of ['front', 'back']) { const f = wallFrame(s, Z, gx, cz); bar(b, f, -X - .3, X + .3, y1 - .34, y1 - .04, -.12, .14, HUE.green); bar(b, f, -X - .5, X + .5, y1 - .04, y1 + .3, -.15, .2, HUE.redDark);
    for (let i = 0; i <= 9; i++) { const u = -X + i * 2 * X / 9; bar(b, f, u - .09, u + .09, y1, y1 + .36, .2, .62, i % 3 ? HUE.teal : HUE.green); panel(b, f, u - .07, u + .07, y1 + .05, y1 + .28, .63, HUE.gold); }
    for (let i = 0; i < 3; i++) { const a = -X + i * 2 * X / 3 + .2, c = a + 2 * X / 3 - .4; bar(b, f, a, c, y0 + .62, y0 + .72, -.04, .04, HUE.red); bar(b, f, a, c, y0 + .05, y0 + .15, -.04, .04, HUE.red); for (let k = 0; k <= 5; k++) panel(b, f, a + k * (c - a) / 5 - .03, a + k * (c - a) / 5 + .03, y0 + .15, y0 + .62, .03, HUE.redDark); } }
  for (const s of ['left', 'right']) { const f = wallFrame(s, X, gx, cz); bar(b, f, -Z - .3, Z + .3, y1 - .34, y1 + .3, -.14, .14, HUE.green); bar(b, f, -Z + .2, Z - .2, y0 + .62, y0 + .72, -.04, .04, HUE.red); }
  tiledRoof(b, { cx: gx, cz, X: X + 1.5, Z: Z + 1.45, eave: y1 + .42, ridge: y1 + 2.5, gx: X - .5, zg: 1.35, lift: .45, pitch: .52, seg: 3, rollR: .1, ridgeH: .42, ridgeW: .3, rafters: { step: .75, inset: 1.35, r: .07, flying: false } });
  const f = wallFrame('front', Z, gx, cz); addQuad(b, f(-1.15, y1 - .22, .66), f(1.15, y1 - .22, .66), f(1.15, y1 + .56, .92), f(-1.15, y1 + .56, .92), 0x2e2b29); signText(b, (u, y, d) => f(u, y, .7 + (y - y1 + .22) * .33 + d), '해남루', 0, y1 - .08, .5, { d: .01, hex: 0xd9cfae, gap: .3 });
}
// Deck from the wall to the second floor, with stairs down to the plaza on both sides.
addBox(b, gx - 5, gx + 5, WT - .35, WT, Zf - 2.4, W0, 0xa49c8d, 0, { bottom: true });
for (const x of [gx - 4.2, gx + 4.2]) for (const z of [9.6, 13, 16.4]) addPolyFrustum(b, { cx: x, cz: z, y0: G - .5, y1: WT - .35, r0: .28, r1: .28, sides: 8, hex: pale, capTop: false });
for (const s of BOTH) {
  const n = 28, dir = s > 0 ? 'x+' : 'x-'; steps(b, { u: 13.9, w: 5.4, edge: gx + s * 5, y0: G, y1: WT, n, tread: .33, dir, hex: 0x9f998c, cheek: false, base: G - .3 });
  for (const z of [11.1, 16.7]) handrail(b, [[gx + s * 5, WT, z], [gx + s * (5 + n * .33), G + .15, z]], { rails: 2, step: 2.4 });
  handrail(b, [[gx + s * 4.9, WT, 11.1], [gx + s * 4.9, WT, 6.5]], { rails: 3, step: 1.6 }); handrail(b, [[gx + s * 4.9, WT, 16.7], [gx + s * 4.9, WT, W0]], { rails: 3, step: 1.5 });
}
paving(b, -16, 32, Zf - 2.6, 29.6, G + .07, { size: 2.4, hex: 0x9d978b });
for (const x of [-13, 24, 31]) for (const z of [11, 28.6]) { addStrut(b, [x, G - .3, z], [x, G + 4.2, z], .06, dark); addBox(b, x - .5, x + .5, G + 4.2, G + 4.32, z - .12, z + .12, dark); addBox(b, x - .42, x + .42, G + 4.14, G + 4.2, z - .09, z + .09, 0xe8dab6, GLOW, { bottom: true }); }
for (const x of [25, 27.2, 29.4]) { addBox(b, x - .3, x + .3, G, G + .35, 27.7, 28.3, 0x8f897c); addStrut(b, [x, G + .3, 28], [x, G + 9, 28], .055, 0xaeb2b3); }
nameStone();
function nameStone() { const f = wallFrame('front', .3, -11.5, 28); addBox(b, -14.9, -8.1, G - .4, G + .35, 27.3, 28.7, 0x8f897c); addBox(b, -14.3, -8.7, G + .35, G + 1.75, 27.7, 28.3, 0xa9a294); signText(b, f, '해남군청', 0, G + .62, .9, { d: .02, hex: 0x3b3833, gap: .3 }); }
await finishModel(b, id, { quantum: .002, fine: 1 });
