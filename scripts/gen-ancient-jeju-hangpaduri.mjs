// Hangpaduri anti-Mongol site, Aewol, Jeju: memorial court, exhibition hall and a
// length of the earthen wall. Published: the outer wall was earth, about 5 m high
// and 3 to 4 m wide; the 1977 to 1978 works added the memorial stele (항몽순의비),
// the Sunuimun gate and the hall. The hall and two small buildings stand on their
// mapped outlines, the court on the level terrace of the ground model. A press
// tour describes the 0.7 m stone wall of stepped plan round the stele and about
// ten old gate pivot stones on the plaza before the gate. Gate and
// stele positions, all heights, roofs and joinery are estimated. The earth wall is
// drawn behind the court to show its section; the real line runs further out.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, latticeDoors, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { LAVA, lavaFace, runFrame } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1271), id = 'ancient-jeju-hangpaduri', G = 4; // y = 4 is the ground at the pivot
const lime = 0xcfc6b2, wood = 0x7a3b2b, granite = 0xa9a398, turf = [0x756a50, 0x72674d, 0x796d53], earth = [0x8a6a49, 0x7a5c40, 0x967552, 0x6f5540];
const ax = 6, gz = 9; // axis of gate and stele

// Basalt wall with a tiled coping, following the ground at both ends.
function tiledWall(p, q, y0, y1, h, fine = 1, deep = .5) {
  const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 10)), at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (let i = 0; i < n; i++) { const { l, f } = runFrame(at(i / n), at((i + 1) / n)), y = y0 + (y1 - y0) * (i + .5) / n, back = (u, v, d = 0) => f(l - u, v, -d);
    for (const g of [f, back]) { lavaFace(b, g, 0, l, y - deep, y + h, .35, { course: .56, size: fine * 1.3, hex: LAVA });
      const m = Math.round(l / fine / 1.15), w = l / m; addQuad(b, g(0, y + h - .04, .6), g(l, y + h - .04, .6), g(l, y + h + .42, 0), g(0, y + h + .42, 0), HUE.tile);
      addQuad(b, g(l, y + h - .04, .6), g(0, y + h - .04, .6), g(0, y + h, .35), g(l, y + h, .35), 0x5a5148);
      for (let k = 0; k < m; k++) addQuad(b, g(k * w + .32, y + h + .01, .62), g(k * w + .58, y + h + .01, .62), g(k * w + .58, y + h + .47, .02), g(k * w + .32, y + h + .47, .02), jitter(b, HUE.roll, .1)); }
    bar(b, f, 0, l, y + h + .36, y + h + .6, -.13, .13, HUE.ridge); panel(b, back, 0, l, y + h + .36, y + h + .6, .13, HUE.ridge);
    for (const [g, u] of [[f, l], [back, l]]) addQuad(b, g(u, y - deep, .35), g(u, y - deep, -.35), g(u, y + h + .3, -.2), g(u, y + h + .3, .2), shade(LAVA, .8)); }
}
const post = (x, z, y0, y1, r, head) => { addPolyFrustum(b, { cx: x, cz: z, y0: y0 - .02, y1: y0 + .2, r0: r * 1.7, r1: r * 1.35, sides: 6, hex: granite }); addPolyFrustum(b, { cx: x, cz: z, y0: y0 + .2, y1, r0: r * 1.06, r1: r * .92, sides: 8, hex: wood }); if (head) addPolyFrustum(b, { cx: x, cz: z, y0: y1 - .5, y1: y1 - .06, r0: r, r1: r * .98, sides: 8, hex: head }); };
// Gate: three bays on a stone base.
{ const Y = G + .55, cx = ax, cz = gz, H = 3.5; stoneBase(b, cx - 4.7, cx + 4.7, G - 1.6, Y, cz - 2.5, cz + 2.5, { course: .5, block: 1.1, hex: granite });
  steps(b, { u: cx, w: 3.6, edge: cz + 2.55, y0: G - .75, y1: Y, n: 6, tread: .34, hex: granite, base: G - 2 }); steps(b, { u: cx, w: 3.6, edge: cz - 2.55, y0: G + .1, y1: Y, n: 2, tread: .34, dir: 'z-', hex: granite });
  const xs = [-4, -1.55, 1.55, 4]; for (const x of xs) for (const z of [-1.8, 0, 1.8]) post(cx + x, cz + z, Y, Y + H, .17, HUE.green);
  for (const s of ['front', 'back']) { const f = wallFrame(s, 1.8, cx, cz); bar(b, f, -4.2, 4.2, Y + H - .4, Y + H, -.12, .12, HUE.green); bar(b, f, -4.3, 4.3, Y + H, Y + H + .22, -.2, .2, wood); for (let i = 0; i < 3; i++) for (const k of BOTH) for (const [d, c] of [[.35, HUE.white], [.47, wood], [.59, HUE.gold]]) { const u = (xs[i] + xs[i + 1]) / 2 + k * ((xs[i + 1] - xs[i]) / 2 - d); panel(b, f, u - .045, u + .045, Y + H - .37, Y + H - .03, .128, c); }
    for (let u = -4; u <= 4.01; u += 2) { bar(b, f, u - .11, u + .11, Y + H + .2, Y + H + .52, .1, .55, HUE.teal); panel(b, f, u - .08, u + .08, Y + H + .25, Y + H + .47, .56, HUE.gold); } }
  { const f = wallFrame('front', 0, cx, cz), r = wallFrame('back', 0, cx, cz);
    for (const g of [f, r]) for (let i = 0; i < 3; i++) { const u0 = xs[i] + .15, u1 = xs[i + 1] - .15; if (i === 1) continue; bar(b, g, u0, u1, Y + .02, Y + .2, 0, .1, wood); for (let k = 0; k < 6; k++) { const w = (u1 - u0) / 6; panel(b, g, u0 + k * w + .01, u0 + (k + 1) * w - .01, Y + .2, Y + 2.7, .05, jitter(b, 0x6e4434, .1)); } for (const y of [.8, 1.7]) bar(b, g, u0, u1, Y + y, Y + y + .12, .05, .12, 0x4c2f24); }
    for (const g of [f, r]) { bar(b, g, -4, 4, Y + 2.7, Y + 2.9, -.05, .1, wood); for (let u = -3.8; u < 3.9; u += .42) panel(b, g, u - .035, u + .035, Y + 2.9, Y + H - .38, .03, wood); }
    for (const k of BOTH) { const { l, f: g } = runFrame([cx + k * 1.42, cz + (k > 0 ? -.05 : -1.5)], [cx + k * 1.42, cz + (k > 0 ? -1.5 : -.05)]); for (const h of [g, (u, y, d = 0) => g(l - u, y, -d - .08)]) { for (let i = 0; i < 4; i++) panel(b, h, i * l / 4 + .01, (i + 1) * l / 4 - .01, Y + .06, Y + 2.68, 0, jitter(b, 0x6e4434, .1)); for (const y of [.5, 1.3, 2.1]) bar(b, h, .02, l - .02, Y + y, Y + y + .12, 0, .05, 0x4c2f24); } } // open leaves
    bar(b, f, -.95, .95, Y + H - .5, Y + H + .2, 1.9, 2.12, 0x2c2a28); signText(b, f, '순의문', 0, Y + H - .37, .44, { d: 2.14, hex: 0xe2d6b4, w: .1 }); }
  tiledRoof(b, { X: 5.7, Z: 3.55, eave: Y + H + .55, ridge: Y + H + 2.9, gx: 3.9, cx, cz, pitch: .92, seg: 3, rollR: .13, lift: .45, ridgeH: .45, rafters: { step: .95, r: .085, flying: false, inset: 1.5 } }); }
// Court wall: a stepped plan, narrow at the gate and wide round the stele, 0.7 m thick.
const near = G - .5;
tiledWall([-5, gz], [ax - 4.75, gz], G - .6, G - .5, 1.75); tiledWall([ax + 4.75, gz], [17, gz], near, G - .75, 1.75);
tiledWall([-5, -4], [-5, gz], G, G - .6, 1.7); tiledWall([17, gz], [17, -4], G - .75, G - .1, 1.7);
tiledWall([-14, -4], [-5, -4], G - .1, G, 1.7, 1.3); tiledWall([17, -4], [27, -4], G - .1, G - .5, 1.7, 1.3);
tiledWall([27, -4], [27, -34], G - .5, G + .1, 1.7, 1.6); tiledWall([-14, -34], [-14, -4], G + .1, G - .1, 1.7, 1.6); tiledWall([27, -34], [-14, -34], G + .1, G + .1, 1.7, 1.6);
for (const [x, z, y] of [[-5, gz, -.62], [17, gz, -.75], [-14, -4, -.1], [27, -4, -.5], [27, -34, .1], [-14, -34, .1]]) { addBox(b, x - .46, x + .46, G + y - .9, G + y + 2.05, z - .46, z + .46, jitter(b, LAVA, .05)); addBox(b, x - .62, x + .62, G + y + 2.05, G + y + 2.2, z - .62, z + .62, HUE.tile); addPolyFrustum(b, { cx: x, cz: z, y0: G + y + 2.2, y1: G + y + 2.55, r0: .6, r1: .16, sides: 8, hex: HUE.ridge }); }
// Path and stele terrace.
paving(b, ax - 1.6, ax + 1.6, -13.4, gz - 3.6, G + .16, { size: 1.05, hex: 0x8f8a80 }); for (const k of BOTH) addBox(b, ax + k * 1.72 - .12, ax + k * 1.72 + .12, G - .3, G + .2, -13.4, gz - 3.6, 0x7e7a72);
{ const cz = -20, L = [[6.4, .1, .55], [4.6, .55, 1], [2.7, 1, 1.4]]; for (const [r, y0, y1] of L) stoneBase(b, ax - r, ax + r, G + (y0 < .2 ? -.8 : y0), G + y1, cz - r, cz + r, { course: .45, block: 2.6, hex: granite, cap: .14 });
  for (const [r, y0, y1] of L.slice(0, 2)) steps(b, { u: ax, w: 2.8, edge: cz + r + .02, y0: G + y0, y1: G + y1, n: 2, tread: .34, hex: granite, base: G });
  steps(b, { u: ax, w: 2.4, edge: cz + 2.72, y0: G + 1, y1: G + 1.4, n: 2, tread: .34, hex: granite, base: G + .9, cheek: false });
  for (const s of ['front', 'back', 'left', 'right']) { const f = wallFrame(s, 6.05, ax, cz), y = G + .55; for (let u = -6.05; u < 6; u += 2.42 / 1.2) { const v = u + 2.42 / 1.2, gap = s === 'front' && u < 1.5 && v > -1.5; if (s === 'front' && Math.abs(u) < 1) continue; bar(b, f, u - .13, u + .13, y, y + 1.02, -.13, .13, 0xb3ada1); panel(b, f, u - .09, u + .09, y + 1.02, y + 1.03, .1, granite); if (gap) continue; for (const h of [.3, .72]) { const p = f(u + .13, 0, -.06), q = f(v - .13, 0, .06); addBox(b, Math.min(p[0], q[0]), Math.max(p[0], q[0]), y + h, y + h + .12, Math.min(p[2], q[2]), Math.max(p[2], q[2]), 0xa39d92); } } }
  const y = G + 1.4; addBox(b, ax - 1.55, ax + 1.55, y, y + .38, cz - .95, cz + .95, 0x8f8a80); addBox(b, ax - 1.36, ax + 1.36, y + .36, y + .62, cz - .78, cz + .78, 0xa8a297);
  addBox(b, ax - 1.2, ax + 1.2, y + .36, y + 1.05, cz - .62, cz + .62, 0x9d978b); addBox(b, ax - .92, ax + .92, y + 1.05, y + 4.35, cz - .27, cz + .27, 0x3f4042); // dark stele
  const f = (u, v, d) => [ax + u, v, cz + .27 + d], bk = (u, v, d) => [ax - u, v, cz - .27 - d]; for (const [u0, u1, v0, v1] of [[-.82, -.79, 1.2, 4.22], [.79, .82, 1.2, 4.22], [-.79, .79, 1.2, 1.23], [-.79, .79, 4.19, 4.22]]) panel(b, f, u0, u1, y + v0, y + v1, .006, 0x7d7a72);
  [...'항몽순의비'].forEach((c, i) => signText(b, f, c, 0, y + 3.58 - i * .57, .46, { d: .012, hex: 0xd7d0bd, w: .1 }));
  for (let i = 0; i < 9; i++) for (let k = 0; k < 1; k++) panel(b, bk, -.66 + i * .15, -.62 + i * .15, y + 1.5 + k * 1.3, y + 3.9 + k * 1.3, .006, 0x6f6d68); // carved record, not legible
  addBox(b, ax - 1.2, ax + 1.2, y + 4.35, y + 4.58, cz - .5, cz + .5, 0xaaa498); for (let i = 0; i < 6; i++) { const w = 1.25 - i * i * .035, h = .14; addBox(b, ax - w, ax + w, y + 4.58 + i * h, y + 4.6 + (i + 1) * h, cz - .55 + i * .07, cz + .55 - i * .07, shade(0xaaa498, 1 - (i % 2) * .08)); }
  addBox(b, ax - .75, ax + .75, y, y + .62, cz + 1.45, cz + 2.05, 0xb3ada1); addPolyFrustum(b, { cx: ax, cz: cz + 1.75, y0: y + .62, y1: y + .9, r0: .16, r1: .26, sides: 10, hex: 0x918b7c }); }
// Exhibition hall on the mapped outline, ridge north to south, doors to the path.
{ const cx = -12.2, cz = 32.6, Y = G - .95, H = 3.6, hx = 4.7, hz = 8.6; stoneBase(b, cx - 5.5, cx + 5.5, 0, Y, cz - 9.6, cz + 9.6, { course: .8, block: 1.9, hex: granite });
  for (const [s, U, D, n] of [['right', hz, hx, 5], ['left', hz, hx, 5], ['front', hx, hz, 3], ['back', hx, hz, 3]]) { const f = wallFrame(s, D, cx, cz), w = 2 * U / n; panel(b, f, -U, U, Y, Y + H, -.05, lime);
    for (let i = 0; i < n; i++) { const u0 = -U + i * w, u1 = u0 + w, mid = i === (n - 1) / 2;
      if (s === 'right' || (s === 'front' && mid)) latticeDoors(b, f, u0 + .22, u1 - .22, Y + .12, Y + 2.65, { leaves: mid ? 4 : 2, vert: 3, horiz: 3, frame: 0x7c4a35, lat: 0x5b3527, solid: mid ? .28 : .42 }); else { bar(b, f, u0 + .55, u1 - .55, Y + 1.15, Y + 2.45, -.04, .06, 0x7c4a35); panel(b, f, u0 + .68, u1 - .68, Y + 1.27, Y + 2.33, .068, HUE.paper, i % 2 ? GLOW : 0); for (let k = 1; k < 5; k++) { const u = u0 + .68 + (w - 1.36) * k / 5; panel(b, f, u - .018, u + .018, Y + 1.27, Y + 2.33, .076, 0x5b3527); } }
      bar(b, f, u0, u1, Y + 2.72, Y + 2.9, -.02, .1, wood); }
    bar(b, f, -U, U, Y, Y + .14, -.02, .12, wood); bar(b, f, -U - .1, U + .1, Y + H - .42, Y + H, -.05, .15, HUE.green); bar(b, f, -U - .2, U + .2, Y + H, Y + H + .2, -.1, .22, wood);
    for (let i = 0; i <= n; i++) for (const [d, c] of [[.3, HUE.white], [.42, HUE.gold], [.54, HUE.red]]) for (const k of BOTH) { const u = -U + i * w + k * d; if (Math.abs(u) < U) panel(b, f, u - .045, u + .045, Y + H - .38, Y + H - .04, .158, c); }
    for (let i = 0; i < n; i++) { const p = f(-U + i * w, 0, .02); post(p[0], p[2], Y, Y + H, .19); } }
  const f = wallFrame('right', hx, cx, cz); bar(b, f, -1.25, 1.25, Y + H - .78, Y + H - .06, .16, .34, 0x2c2a28); signText(b, f, '전시관', 0, Y + H - .64, .46, { d: .36, hex: 0xe2d6b4, w: .1 });
  tiledRoof(b, { X: hz + 1.75, Z: hx + 1.65, gx: hz - 1.3, eave: Y + H + .25, ridge: Y + H + 3.75, cx, cz, turn: true, pitch: 1.12, seg: 3, rollR: .15, lift: .5, ridgeH: .5, rafters: { step: 1.9, r: .11, flying: false, inset: 1.7 } });
  steps(b, { u: cz, w: 4.2, edge: cx + 5.55, y0: G - 2.05, y1: Y, n: 5, tread: .33, dir: 'x+', hex: granite, base: G - 3.5 }); }
// Two small site offices on their outlines.
for (const [x0, x1, z0, z1, y, h] of [[-18.6, -13.1, 6.4, 13.7, G - .7, 2.8], [-17.1, -13.8, 14.9, 19, G - .95, 2.5]]) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, U = (z1 - z0) / 2 - .35, D = (x1 - x0) / 2 - .35;
  addBox(b, x0, x1, G - 3, y, z0, z1, 0x8a857b); for (const [s, a, d] of [['right', U, D], ['left', U, D], ['front', D, U], ['back', D, U]]) { const f = wallFrame(s, d, cx, cz); lavaFace(b, f, -a, a, y, y + .85, .06, { course: .4, size: .75 }); panel(b, f, -a, a, y + .85, y + h + (s === 'front' || s === 'back' ? .2 : 0), 0, lime); for (const k of [-1, 1]) bar(b, f, k * a - .1, k * a + .1, y, y + h, 0, .1, wood); bar(b, f, -a, a, y + h - .2, y + h, 0, .1, wood);
    if (s === 'right') { latticeDoors(b, f, -.7, .7, y + .05, y + 2.15, { vert: 3, horiz: 5 }); if (a > 2) for (const k of BOTH) { bar(b, f, k * 2.2 - .6, k * 2.2 + .6, y + 1.05, y + 2.1, 0, .08, 0x7c4a35); panel(b, f, k * 2.2 - .5, k * 2.2 + .5, y + 1.15, y + 2, .09, 0x4d6470, GLOW); } } }
  tiledRoof(b, { X: U + .85, Z: D + .85, gx: U + .85, eave: y + h, ridge: y + h + 1.55, cx, cz, turn: true, pitch: 1.1, seg: 2, lift: .15, rollR: .11, ridgeH: .35, gable: lime }); }
// Earthen wall: 5 m high, 3.6 m crest, winter turf; the near end is cut to show the rammed layers.
{ const N = 16, prof = [[6.4, -1], [5, .7], [3.6, 2.7], [2.5, 4.3], [1.8, 5], [-1.8, 5], [-2.8, 4.1], [-4.3, 2.2], [-6.2, -1]], c = t => [-20 + 52 * t, -42 - 3.4 * Math.sin(Math.PI * t) + (t < .3 ? 14 * (.3 - t) ** 2 : 0)], hi = t => .97 + .02 * Math.sin(t * 13) + .012 * Math.sin(t * 31 + 1), end = t => Math.min(1, (1 - t) / .13);
  const at = (i, j) => { const t = i / N, [x, z] = c(t), s = Math.max(.12, end(t)) ** .8, w = 1 + .05 * Math.sin(i * 1.7 + j * 2.3); return [x, G + .15 + (prof[j][1] > 0 ? prof[j][1] * s * (j > 2 && j < 7 ? hi(t) : 1) : -1), z + prof[j][0] * w]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < 8; j++) { addQuad(b, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), jitter(b, j === 4 ? 0x86724f : turf[(j + (i >> 1)) % 3], .035)); }
  // Cut end, layer by layer.
  const L = 14, edge = (y, s) => { const p = s > 0 ? [0, 1, 2, 3, 4] : [8, 7, 6, 5]; for (let k = 1; k < p.length; k++) { const A = at(0, p[k - 1]), B = at(0, p[k]); if (y <= B[1] + .001) return A[2] + (B[2] - A[2]) * Math.max(0, (y - A[1]) / (B[1] - A[1])); } return at(0, p.at(-1))[2]; };
  const yb = G - .8, yt = Math.min(at(0, 4)[1], at(0, 5)[1]); for (let k = 0; k < L; k++) { const y0 = yb + (yt - yb) * k / L, y1 = yb + (yt - yb) * (k + 1) / L, x = c(0)[0] - .02; addQuad(b, [x, y0, edge(y0, -1)], [x, y0, edge(y0, 1)], [x, y1, edge(y1, 1)], [x, y1, edge(y1, -1)], jitter(b, earth[k % 4], .06));
    for (let i = 0; i < 3; i++) { const m = edge(y1, -1) + (edge(y1, 1) - edge(y1, -1)) * b.rng(), s = .07 + b.rng() * .09; addQuad(b, [x - .02, y0 + .05, m - s], [x - .02, y0 + .05, m + s], [x - .02, y0 + .05 + s, m + s * .7], [x - .02, y0 + .05 + s, m - s * .6], 0x5f5b56); } }
  for (let i = 0; i < 4; i++) { const { l, f } = runFrame([-20 - 1.2, -47 + i * 2.6], [-20 - 1.2, -47 + (i + 1) * 2.6]); bar(b, f, -.04, .04, G - .5, G + .9, 0, .08, 0x6b5138); bar(b, f, 0, l, G + .72, G + .8, 0, .06, 0x6b5138); } }
// Old gate pivot stones in a gravel bed, name stone, information board.
addBox(b, -5.4, -.6, G - 2, G - .78, 11.6, 17.4, 0x77736b); for (let i = 0; i < 10; i++) { const x = -4.6 + (i % 4) * 1.15 + (i >> 2 & 1) * .5, z = 12.6 + (i >> 2) * 1.6, r = .34 + b.rng() * .14, y = G - .78; addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + .32, r0: r, r1: r * .82, sides: 6, hex: jitter(b, 0x6b6862, .1) }); addPolyFrustum(b, { cx: x + .05, cz: z, y0: y + .3, y1: y + .345, r0: .12, r1: .11, sides: 6, hex: 0x232322 }); }
{ const x = 13.4, z = 21, y = G - 1.35; addBox(b, x - 2.4, x + 2.4, y - 1, y + .25, z - .6, z + .6, 0x5e5c58); const p = [[-2.1, .2], [2.15, .2], [2.3, 1.15], [1.6, 1.85], [.2, 2.05], [-1.5, 1.8], [-2.25, 1]]; for (const s of BOTH) for (let k = 1; k < 6; k++) { const v = [p[0], p[k], p[k + 1]].map(([u, h]) => [x + u, y + h, z + s * .32]); if (s < 0) v.reverse(); addQuad(b, ...v, v[2], shade(0x64615d, 1)); } p.forEach((q, k) => { const r = p[(k + 1) % 7]; addQuad(b, [x + q[0], y + q[1], z + .32], [x + q[0], y + q[1], z - .32], [x + r[0], y + r[1], z - .32], [x + r[0], y + r[1], z + .32], jitter(b, 0x565450, .08)); });
  signText(b, (u, v, d) => [x + u, v, z + .32 + d], '항몽유적지', 0, y + .72, .62, { d: .02, hex: 0xd7d0bd, w: .11 }); }
{ const x = -3, z = 19, y = G - 1.15; for (const k of BOTH) addBox(b, x + k * 1.05 - .06, x + k * 1.05 + .06, y - .6, y + 2, z - .06, z + .06, 0x5c4a3a); addBox(b, x - 1, x + 1, y + .8, y + 1.85, z - .04, z + .05, 0xc9c2ae); panel(b, (u, v, d) => [x + u, v, z + .05 + d], -.9, -.05, y + .9, y + 1.75, .008, 0x7d8468); for (let i = 0; i < 4; i++) panel(b, (u, v, d) => [x + u, v, z + .05 + d], .06, .85 - (i % 3) * .1, y + 1 + i * .12, y + 1.04 + i * .12, .008, 0x55524b); addBox(b, x - 1.25, x + 1.25, y + 1.98, y + 2.08, z - .25, z + .25, 0x4b3f35); }
await finishModel(b, id, { quantum: .002, fine: 1 });
