// Stamp centre of the Jeju Fantasy Bicycle Route at the Yongduam rest stop on the
// coast road, Jeju City, start and finish of the 234 km ring. Seen from above: a
// worn concrete lookout on a grassy spur over the rocks, a slab in front of it, a
// slatted pergola beside the road and a red paved way up from the kerb. The red
// stamp booth, the island map board, the bicycle rack and the route sign follow
// riders' notes; their places, the rails, seats and all heights are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(234, [.62, .52, .34]), id = 'bike-jeju-yongduam';
const FL = 6.7, LO = 5.1;   // ground at the pivot is y = 6; pergola level, lookout level
const red = 0x8f2c25, redDark = 0x6a201b, white = 0xe6e2d8, basalt = 0x54534f, steel = 0x8a9195, dark = 0x34383b, blue = 0x2b5f8c, wood = 0x86654a;
const mix = (a, c, t) => a + (c - a) * t;

// Two levels on basalt walls: the slab by the road and the lookout beyond it.
stoneBase(b, -8, 4.2, 0, FL, -8.6, 3.4, { course: .5, block: 1.1, hex: basalt, cap: .14, lip: .08 });
stoneBase(b, -12.4, -.6, 0, LO, -20.4, -8.6, { course: .5, block: 1.1, hex: basalt, cap: .14, lip: .08 });
const slab = (x0, x1, z0, z1, y, nx, nz, hex, j = .08) => { const w = (x1 - x0) / nx, d = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const x = x0 + i * w, z = z0 + k * d; addQuad(b, [x + .012, y, z + d - .012], [x + w - .012, y, z + d - .012], [x + w - .012, y, z + .012], [x + .012, y, z + .012], jitter(b, hex, j)); } };
slab(-12.35, -.65, -20.35, -8.65, LO + .012, 6, 6, 0x76736c, .12);
slab(-2.8, 4.15, -8.55, 3.35, FL + .012, 5, 8, 0x8f8a80);
slab(-7.95, -2.85, -8.55, -1.2, FL + .012, 4, 6, 0x938e84);
slab(-7.95, -2.85, -1.2, 3.35, FL + .012, 6, 6, 0x8a5a4e, .1);                                   // red paving from the kerb
steps(b, { u: -4.6, w: 4, edge: -8.6, y0: LO + .012, y1: FL + .012, n: 8, tread: .34, dir: 'z-', hex: 0x88837a, base: LO - .2 });

// Slatted pergola: four steel posts, two beams, close slats, benches below.
{
  const cx = -.5, cz = -.7, hw = 3.05, hd = 3.55, a = -.17, c = Math.cos(a), q = Math.sin(a), P = (u, y, v) => [cx + u * c - v * q, FL + y, cz + u * q + v * c], st = 0xb9b7ae, plank = 0x6f5a48;
  const beam = (u0, u1, y0, y1, v0, v1, hex) => { const A = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; addQuad(b, P(u0, y1, v1), P(u1, y1, v1), P(u1, y1, v0), P(u0, y1, v0), hex); addQuad(b, P(u0, y0, v0), P(u1, y0, v0), P(u1, y0, v1), P(u0, y0, v1), shade(hex, .8)); for (let i = 0; i < 4; i++) { const [p, r] = [A[(i + 1) % 4], A[i]]; addQuad(b, P(p[0], y0, p[1]), P(r[0], y0, r[1]), P(r[0], y1, r[1]), P(p[0], y1, p[1]), shade(hex, .92)); } };
  for (const u of [-hw + .25, hw - .25]) for (const v of [-hd + .3, hd - .3]) { beam(u - .1, u + .1, 0, 2.62, v - .1, v + .1, plank); beam(u - .22, u + .22, 0, .16, v - .22, v + .22, 0x77756f); }
  for (const v of [-hd, hd]) beam(-hw, hw, 2.62, 2.9, v - .09, v + .09, st);                       // pale edge beams front and back
  for (const u of [-hw + .25, hw - .25]) beam(u - .07, u + .07, 2.6, 2.84, -hd + .1, hd - .1, plank);
  for (let i = 0; i < 17; i++) { const v = -hd + .35 + i * (2 * hd - .7) / 16; beam(-hw, hw, 2.84, 2.98, v - .07, v + .07, jitter(b, plank, .1)); }
  for (const s of BOTH) { const u = s * (hw - .75); for (let i = 0; i < 4; i++) beam(u - .24 + i * .125, u - .14 + i * .125, .42, .47, -2.4, 2.4, jitter(b, wood, .12)); for (const v of [-1.9, 0, 1.9]) beam(u - .2, u + .2, 0, .42, v - .1, v + .1, basalt); }
}

// Red stamp booth with a rounded head.
{
  const cx = -4.85, cz = .4, w = .62, H = FL + 2.35;
  addBox(b, cx - w - .08, cx + w + .08, FL, FL + .12, cz - w - .08, cz + w + .08, 0x77756f);
  for (const i of BOTH) for (const j of BOTH) addBox(b, cx + i * w - .06, cx + i * w + .06, FL + .12, H, cz + j * w - .06, cz + j * w + .06, red);
  for (const s of ['front', 'back', 'left', 'right']) {
    const f = wallFrame(s, w, cx, cz), open = s === 'front';
    bar(b, f, -w, w, H - .2, H, -.04, .06, red); bar(b, f, -w, w, FL + .12, FL + .22, -.04, .05, red);
    if (!open) { panel(b, f, -w, w, FL + .22, FL + .85, 0, red); panel(b, f, -w + .06, w - .06, FL + .85, H - .2, .004, 0x8fa9ae, s === 'back' ? 0 : GLOW); for (const u of [-.2, .2]) bar(b, f, u - .018, u + .018, FL + .85, H - .2, 0, .035, red); for (const y of [1.3, 1.75]) bar(b, f, -w, w, FL + y, FL + y + .035, 0, .035, red); bar(b, f, -w, w, FL + .85, FL + .91, 0, .045, redDark); }
    // Rounded head board.
    const n = 10, arc = i => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * (w + .1), H + .12 + Math.sin(a) * .34]; };
    panel(b, f, -w - .1, w + .1, H, H + .12, .1, red);
    for (let i = 0; i < n; i++) { const [p, q] = [arc(i), arc(i + 1)]; addTri(b, f(0, H + .12, .1), f(q[0], q[1], .1), f(p[0], p[1], .1), red); addQuad(b, f(p[0], p[1], .1), f(q[0], q[1], .1), f(q[0], q[1], -w), f(p[0], p[1], -w), redDark); }
    signText(b, f, '인증센터', 0, H + .03, .25, { d: .112, hex: white, bucket: open ? GLOW : 0 });
  }
  addBox(b, cx - w + .05, cx + w - .05, FL + .98, FL + 1.03, cz - .5, cz + .02, 0xb0aca2);                    // stamp desk
  addBox(b, cx - w + .05, cx + w - .05, FL + .12, FL + .98, cz - .5, cz - .46, redDark);
  addPolyFrustum(b, { cx: cx - .22, cz: cz - .16, y0: FL + 1.03, y1: FL + 1.13, r0: .07, r1: .06, sides: 8, hex: dark }); addPolyFrustum(b, { cx: cx - .22, cz: cz - .16, y0: FL + 1.13, y1: FL + 1.22, r0: .025, r1: .035, sides: 6, hex: wood });
  addBox(b, cx + .05, cx + .4, FL + 1.03, FL + 1.06, cz - .34, cz - .1, white);
}

// Island map board: outline of Jeju, the ring route and its ten stamp points.
{
  const cx = -5.5, cz = -6.9, f = wallFrame('front', 0, cx, cz), k = (u, y, d) => wallFrame('back', .12, cx, cz)(u, y, d), y0 = FL + .75, y1 = FL + 2.75;
  for (const u of [-1.95, 1.95]) { addBox(b, cx + u - .08, cx + u + .08, FL, y1 + .2, cz - .14, cz + .02, wood); }
  bar(b, f, -1.87, 1.87, y0, y1, -.1, 0, 0x3d5f6e); panel(b, k, -1.87, 1.87, y0, y1, 0, 0x6e6a60);
  for (const [u0, u1, a, c] of [[-1.87, 1.87, y1, y1 + .1], [-1.87, 1.87, y0 - .1, y0]]) bar(b, f, u0, u1, a, c, -.12, .05, wood);
  const E = (t, q) => { const x = Math.cos(t) * 1.42 * q * (1 + .06 * Math.cos(3 * t)), y = Math.sin(t) * .62 * q * (1 + .05 * Math.sin(5 * t)); return [x * .985 - y * .17, y0 + .9 + y * .985 + x * .17]; };
  const n = 30, P = (t, q, d) => { const [u, y] = E(t, q); return f(u, y, d); };
  for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, e = (i + 1) / n * 2 * Math.PI; addTri(b, f(0, y0 + .9, .01), P(t, 1, .01), P(e, 1, .01), 0x8f9f6b); addTri(b, f(0, y0 + .92, .014), P(t, .42, .014), P(e, .42, .014), 0x5f7d55); addQuad(b, P(t, .9, .018), P(t, .945, .018), P(e, .945, .018), P(e, .9, .018), blue); }
  for (let i = 0; i < 10; i++) { const [u, y] = E(Math.PI / 2 - i / 10 * 2 * Math.PI, .92), s = i ? .045 : .08, h = i ? white : red; addQuad(b, f(u - s, y - s, .026), f(u + s, y - s, .026), f(u + s, y + s, .026), f(u - s, y + s, .026), h); }
  signText(b, f, '제주환상 자전거길', 0, y1 - .3, .2, { d: .02, hex: white });
}

// Bicycles in a hoop rack.
function bike(x, z, turn, hex, lean = .06) {
  const c = Math.cos(turn), s = Math.sin(turn), P = (u, h, o = 0) => [x + u * c + (o + h * lean) * s, FL + .02 + h, z - u * s + (o + h * lean) * c], r = .335, n = 12;
  for (const w of [-.51, .51]) {
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, e = (i + 1) / n * 2 * Math.PI; for (const [o, k] of [[.02, 1], [-.02, -1]]) { const q = [P(w + Math.cos(a) * (r - .038), r + Math.sin(a) * (r - .038), o), P(w + Math.cos(a) * r, r + Math.sin(a) * r, o), P(w + Math.cos(e) * r, r + Math.sin(e) * r, o), P(w + Math.cos(e) * (r - .038), r + Math.sin(e) * (r - .038), o)]; addQuad(b, ...(k > 0 ? q : q.reverse()), 0x2a2b2c); } addQuad(b, P(w + Math.cos(a) * r, r + Math.sin(a) * r, .02), P(w + Math.cos(a) * r, r + Math.sin(a) * r, -.02), P(w + Math.cos(e) * r, r + Math.sin(e) * r, -.02), P(w + Math.cos(e) * r, r + Math.sin(e) * r, .02), 0x2a2b2c); }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + .2; addStrut(b, P(w + Math.cos(a) * r * .9, r + Math.sin(a) * r * .9), P(w - Math.cos(a) * r * .9, r - Math.sin(a) * r * .9), .005, steel); }
  }
  const T = [[[-.08, .3], [-.22, .82]], [[-.2, .76], [.32, .8]], [[-.08, .3], [.36, .66]], [[-.51, .335], [-.08, .3]], [[-.51, .335], [-.2, .74]], [[.51, .335], [.34, .74]], [[.34, .74], [.3, .96]]];
  T.forEach(([p, q], i) => addStrut(b, P(...p), P(...q), i < 3 ? .02 : .013, hex));
  addStrut(b, P(-.36, .87), P(-.1, .87), .035, 0x27282a); addStrut(b, P(-.22, .82), P(-.23, .87), .013, steel); addStrut(b, P(.33, .96, -.26), P(.33, .96, .26), .015, 0x27282a); addPolyFrustum(b, { cx: P(-.08, 0)[0], cz: P(-.08, 0)[2], y0: FL + .2, y1: FL + .42, r0: .05, r1: .05, sides: 5, hex: dark });
}
for (let i = 0; i < 6; i++) { const x = -7.2 + i * .72; let p; for (let j = 0; j <= 5; j++) { const a = Math.PI * j / 5, q = [x, FL + (j % 5 ? .55 + Math.sin(a) * .25 : 0), -4 - Math.cos(a) * .3]; if (p) addStrut(b, p, q, .025, steel); p = q; } }
for (const z of [-4.3, -3.7]) addBox(b, -7.5, -3.3, FL + .01, FL + .05, z - .04, z + .04, steel);
[[-7, 0x3a6a8a], [-5.56, 0xb9b3a4], [-4.84, 0x7d3a2c]].forEach(([x, h], i) => bike(x + .1, -3.6, Math.PI / 2 + (i - 1.5) * .05, h, i % 2 ? .07 : -.05));

// Stone grandfathers either side of the walk.
function hareubang(x, z, side) {
  const h = 0x5d5c58, f = (u, y, d = 0) => [x + u, y, z + d], F = (y0, y1, r0, r1, c = h, o = 0) => addPolyFrustum(b, { cx: x, cz: z + o, y0: FL + y0, y1: FL + y1, r0, r1, sides: 10, hex: c });
  addBox(b, x - .5, x + .5, FL, FL + .3, z - .5, z + .5, 0x7c7a73); F(.3, .95, .4, .42); F(.95, 1.3, .42, .34); F(1.3, 1.42, .34, .27); F(1.4, 1.62, .29, .33); F(1.62, 1.98, .33, .3); F(1.94, 2.02, .43, .43, 0x54534f); F(2.02, 2.26, .3, .23, 0x54534f);
  for (const s of BOTH) { addBlob(b, { x: x + s * .13, y: FL + 1.78, z: z + .3, rx: .085, ry: .075, rz: .06, midHex: 0x6e6d68, sub: 0, jit: 0, seed: 4 }); const y = FL + (s === side ? 1.12 : .82); addStrut(b, [x + s * .42, FL + 1.15, z + .05], [x + s * .1, y, z + .42], .075, 0x67665f); addBlob(b, { x: x + s * .06, y, z: z + .42, rx: .13, ry: .07, rz: .05, midHex: 0x6e6d68, sub: 0, jit: 0, seed: 5 }); }
  addQuad(b, f(-.05, FL + 1.58, .36), f(.05, FL + 1.58, .36), f(.03, FL + 1.8, .33), f(-.03, FL + 1.8, .33), 0x7a7972); addBox(b, x - .05, x + .05, FL + 1.58, FL + 1.68, z + .28, z + .38, 0x6e6d68); addBox(b, x - .11, x + .11, FL + 1.49, FL + 1.52, z + .3, z + .33, 0x3e3d3a);
}
hareubang(3.4, 2.65, -1);

// Low parapet of loose basalt round the lookout, with a rail above; an opening at the steps.
for (const [len, at] of [[11.8, (u, d) => [-12.4 + u, -20.05 + d]], [11.4, (u, d) => [-.95 - d, -20.4 + u]], [11.4, (u, d) => [-12.05 + d, -20.4 + u]], [3.6, (u, d) => [-12.4 + u, -8.95 - d]]]) for (let j = 0; j < 2; j++) for (let u = j * .2; u < len - .2;) {
  const w = .42 + b.rng() * .38, e = Math.min(len, u + w), t = .19 + b.rng() * .04, p = at(u + .02, -t), q = at(e - .02, t), y = LO + j * .32;
  addBox(b, Math.min(p[0], q[0]), Math.max(p[0], q[0]), y, y + .29 + b.rng() * .06, Math.min(p[1], q[1]), Math.max(p[1], q[1]), jitter(b, basalt, .28)); u = e;
}
handrail(b, [[-8.8, LO + .6, -8.95], [-12.05, LO + .6, -8.95], [-12.05, LO + .6, -20.05], [-.95, LO + .6, -20.05], [-.95, LO + .6, -9]], { h: .62, step: 2.2, rails: 2, hex: 0x6d7376, r: .028 });
handrail(b, [[-2.5, FL, -8.4], [4, FL, -8.4], [4, FL, 3.2]], { h: 1.1, step: 1.6, rails: 3, hex: 0x6d7376, r: .028 });
handrail(b, [[-6.7, FL, -8.4], [-7.8, FL, -8.4], [-7.8, FL, 1.6]], { h: 1.1, step: 1.6, rails: 3, hex: 0x6d7376, r: .028 });
// Sea benches, coin telescope, air pump, route post and lamp.
for (const x of [-9.3, -4.2]) { for (let i = 0; i < 4; i++) addBox(b, x - .9, x + .9, LO + .42, LO + .47, -18.6 + i * .13, -18.5 + i * .13, jitter(b, wood, .12), 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .7 - .06, x + s * .7 + .06, LO, LO + .42, -18.6, -18.12, basalt); }
addPolyFrustum(b, { cx: -6.7, cz: -19, y0: LO, y1: LO + 1.25, r0: .11, r1: .07, sides: 8, hex: 0x4b6470 }); addStrut(b, [-6.7, LO + 1.32, -18.6], [-6.7, LO + 1.42, -19.45], .11, 0x56717d);
addBox(b, 3.2, 3.5, FL, FL + 1.15, -7.9, -7.6, blue); addStrut(b, [3.2, FL + .9, -7.75], [3, FL + .2, -7.75], .015, dark); addPolyFrustum(b, { cx: 3.35, cz: -7.75, y0: FL + 1.15, y1: FL + 1.2, r0: .16, r1: .16, sides: 8, hex: steel });
{ const x = -6.75, z = 2.85, f = wallFrame('front', .05, x, z), k = wallFrame('back', .05, x, z); addPolyFrustum(b, { cx: x, cz: z, y0: FL, y1: FL + 3.5, r0: .06, r1: .05, sides: 8, hex: steel }); for (const g of [f, k]) { bar(b, g, -1.15, 1.15, FL + 2.75, FL + 3.35, -.05, .03, 0x5a4632); signText(b, g, '용두암 쉼터', 0, FL + 2.9, .32, { d: .045, hex: white }); bar(b, g, -1.15, 1.15, FL + 2.15, FL + 2.62, -.05, .03, blue); signText(b, g, '자전거길', 0, FL + 2.26, .26, { d: .045, hex: white }); } }
{ const x = -7.55, z = -2.4; addPolyFrustum(b, { cx: x, cz: z, y0: FL, y1: FL + 3.7, r0: .07, r1: .045, sides: 8, hex: 0x3f4447 }); addPolyFrustum(b, { cx: x, cz: z, y0: FL + 3.45, y1: FL + 3.75, r0: .13, r1: .17, sides: 8, hex: 0xe8d8ae, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: FL + 3.75, y1: FL + 3.85, r0: .24, r1: .08, sides: 8, hex: 0x3f4447 }); }
await finishModel(b, id, { fine: 1 });
