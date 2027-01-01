// Pyochungbi stele shrine, Muan, Miryang (stele of the monk Samyeong, 1742). Published:
// encykorea.aks.ac.kr E0060274: about 4 m tall in all, body 270 by 96 by 54.5 cm, dark stone on a plain
// base with a capstone, in a one-storey shelter with a hipped and gabled roof; E0020406: the old juniper,
// 1.5 m high, girth 1.1 m, flat crown spread wide on props. Position from the map point of
// ktriptips.com 126598. Shelter, juniper, gate and wall lines stand where aerial views show them (viewed
// only): the stele looks east south east down a long court to the gate. Estimated: shelter 7.2 by 5 m,
// its heights and red picket sides, gate and wall details.
// World axes: x east, z south; y = 0 at 19.45 m. The court is built in FRAME: its z runs to the gate.
import { createLeveled, addBox, addPolyFrustum, tube, surface } from '../leveled-kit.mjs';
import { C, steps, tone, masonry, outEdges, rock, noise } from './hanok.mjs';
import { place, tileWall, wing, board, heights, line } from './parts.mjs';
import { lightRoof } from './light.mjs';

export const RY = 0;
export const world = heights(-30, -25, 5, [[1.9,1.6,1.3,0.9,0.7,0.4,0.1,-0.3,-0.6,-1.3,-1.9,-2.8,-3.8,-4.8],[1.4,1.2,0.9,0.8,0.6,0.4,0.1,-0.3,-0.6,-1.3,-1.8,-2.8,-3.9,-4.9],[0.9,0.8,0.7,0.7,0.7,0.4,0.2,-0.3,-0.6,-1.1,-1.8,-2.8,-3.9,-5],[0.4,0.4,0.4,0.6,0.6,0.4,0.1,-0.3,-0.8,-1.3,-2.1,-2.9,-3.9,-4.8],[-0.1,0.2,0.3,0.4,0.3,0.2,-0.1,-0.6,-1.1,-1.8,-2.4,-3.1,-3.9,-4.6],[-0.4,-0.3,-0.1,0.1,-0.1,-0.3,-0.6,-0.8,-1.4,-2.1,-2.8,-3.4,-3.9,-4.3],[-1.1,-0.8,-0.6,-0.4,-0.4,-0.6,-0.8,-1.3,-1.8,-2.4,-3.1,-3.5,-3.8,-4.1],[-1.8,-1.6,-1.1,-0.9,-0.8,-1.1,-1.3,-1.6,-2.1,-2.6,-3.3,-3.5,-3.8,-4.1],[-2.6,-2.3,-1.8,-1.6,-1.3,-1.3,-1.6,-1.8,-2.3,-2.8,-3.3,-3.5,-3.8,-4.3],[-2.9,-2.6,-2.1,-1.8,-1.6,-1.6,-1.8,-2.3,-2.6,-3.1,-3.3,-3.6,-3.9,-4.3],[-3.1,-2.8,-2.3,-2.1,-1.8,-1.9,-2.1,-2.6,-2.9,-3.3,-3.6,-3.8,-4.1,-4.3],[-3.1,-2.6,-2.3,-2.1,-2.1,-2.3,-2.6,-2.8,-3.3,-3.8,-4,-4.1,-4.3,-4.3]]);
export const FRAME = { x: -9.6, z: -5.8, ry: 73 * Math.PI / 180 };
/** From the court frame to world axes. */
export const out = ([x, z]) => [FRAME.x + x * Math.cos(FRAME.ry) + z * Math.sin(FRAME.ry), FRAME.z - x * Math.sin(FRAME.ry) + z * Math.cos(FRAME.ry)];
export const ground = (x, z) => world(...out([x, z]));
export const GATE = { x: -1, z: 33.1, y: -2.95 }, TREE = { x: -8.3, z: 18.3 };
const RED = 0x773b2f, GREEN = 0x4f7565, PALE = 0xc9b98f;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 }, emissive: [.95, .74, .44], seed: 7 }), { b, d } = L, g = ground, n = noise(5);
  place(L, FRAME, () => {
  // Shelter: three bays by two on a two-step stone base, pickets on all sides so the stele shows through.
  place(L, { z: -3 }, () => {
    const y = 1.35, x0 = 3.6, z0 = 2.5, xs = [-3.6, -1.35, 1.35, 3.6], zs = [-z0, 0, z0], h = 3.2, top = y + h;
    outEdges(-4.7, 4.7, -3.6, 3.6).forEach((e, i) => { masonry(b, e, { y0: -.7, y1: y - .15, course: .5, len: 1.5, seed: 41 + i, hex: 0xa9a296 }); e.quad(b, 0, e.len, -2.6, -.7, 0, 0x8f897d); e.bar(b, -.08, e.len + .08, y - .15, y, -.5, .08, 0xb7b0a3); });
    b.pushQuad(0, [-4.5, y - .01, -3.4], [-4.5, y - .01, 3.4], [4.5, y - .01, 3.4], [4.5, y - .01, -3.4], 0xa8a093, [0, 1, 0]); steps(b, -1.2, 1.2, 3.68, 5.6, -.2, y - .02, 5, 0xaea798);
    for (const x of xs) for (const z of zs) { if (z === 0 && Math.abs(x) < 3) continue; addPolyFrustum(b, { cx: x, cz: z, y0: y - .02, y1: y + .22, r0: .36, r1: .27, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .22, y1: top, r0: .19, r1: .17, sides: 8, hex: RED, capTop: false }); }
    outEdges(-x0, x0, -z0, z0).forEach((e, i) => { const cut = i % 2 ? [0, 2.5, 5] : [0, 2.25, 4.95, 7.2];
      e.bar(b, -.35, e.len + .35, top - .34, top, -.11, .11, GREEN); e.quad(b, -.35, e.len + .35, top - .34, top, -.11, GREEN); e.bar(b, 0, e.len, top - .78, top - .6, -.07, .07, RED); e.quad(b, 0, e.len, top - .6, top - .34, 0, PALE); e.bar(b, 0, e.len, y + .1, y + .3, -.08, .08, RED);
      for (const s of cut) { for (const [o, w] of [[.13, .16], [.32, .07]]) for (const k of [-1, 1]) { const c = s + k * o; if (c > 0 && c < e.len) e.quad(d, c - w / 2, c + w / 2, top - .33, top - .01, .118, o < .2 ? 0xb1573e : 0xd6c9a4); } addWing(b, e, s, top); }
      for (let c = 0; c + 1 < cut.length; c++) { const door = i === 0 && c === 1, a = cut[c] + .2, z = cut[c + 1] - .2, m = Math.round((z - a) / .3), hi = door ? top - .78 : top - .78;
        for (let k = 0; k <= m; k++) { const s = a + (z - a) * k / m; e.quad(k % 2 ? d : b, s - .035, s + .035, y + .3, hi, 0, RED); }
        for (const v of [y + 1.05, y + 1.75]) e.bar(b, a - .1, z + .1, v, v + .09, -.03, .04, RED); if (door) { const c0 = (a + z) / 2; e.bar(b, c0 - .07, c0 + .07, y + .3, hi, -.02, .07, tone(RED, .85)); e.quad(d, c0 - .16, c0 + .16, y + 1.32, y + 1.46, .08, 0x35322c); } } });
    // Painted ends of the rafters show as a dotted pale line under the eaves, close range only.
    wing(L, 5.75, 4.65, top - .02, 3, { kind: 'paljak', nu: 6, wx: x0, wz: z0, g: .46, gap: .62, ribW: .1, lift: .62, ridgeLift: .24, ridgeH: .44, ridgeW: .36, ornament: .34, soffit: GREEN, rafter: 0x8a4a35, rafters: .62, rafterR: .06, gable: 0x9b5a43 });
    board(L, 0, top - .12, z0 + .3, 1.7, .62);
    // The stele: plain base, dark polished body, roof-shaped capstone.
    addBox(b, -.95, .95, y, y + .55, -.68, .68, 0xa39d92); addBox(b, -.78, .78, y + .55, y + .68, -.52, .52, 0xada79b); addBox(b, -.48, .48, y + .68, y + 3.38, -.272, .272, 0x35383a);
    for (const s of [-1, 1]) for (let r = 0; r < 7; r++) d.pushQuad(0, [-.38 + r * .115, y + .95, s * .278], [-.36 + r * .115, y + .95, s * .278], [-.36 + r * .115, y + 3.1 - .1 * (r % 3), s * .278], [-.38 + r * .115, y + 3.1 - .1 * (r % 3), s * .278], 0x54585a, [0, 0, s]);
    addBox(b, -.62, .62, y + 3.38, y + 3.52, -.4, .4, 0x9d978b, 0, { bottom: true }); const q = y + 3.52; for (const [a, c] of [[[-.72, -.5], [.72, -.5]], [[.72, -.5], [.72, .5]], [[.72, .5], [-.72, .5]], [[-.72, .5], [-.72, -.5]]]) b.pushQuad(0, [a[0], q, a[1]], [c[0], q, c[1]], [c[0] * .5, q + .4, c[1] * .12], [a[0] * .5, q + .4, a[1] * .12], 0x969084, [a[0] + c[0], 1, a[1] + c[1]]);
  });
  // Old juniper: a low trunk, a crown trained flat like an umbrella, held up on props.
  place(L, { ...TREE, y: g(TREE.x, TREE.z) + .05 }, () => {
    const R = a => 5 * (1 + .1 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 5)), Y = (r, a) => 1.52 + .24 * n(r * 1.6, a * 3) - .3 * (r / 5) ** 4;
    surface(b, (u, v) => { const a = -u * Math.PI * 2, r = R(a) * v; return [Math.cos(a) * r, Y(r, a), Math.sin(a) * r]; }, 22, 4, (u, v) => tone(0x55643f, .94 + .2 * n(u * 30, v * 6)));
    for (let i = 0; i < 22; i++) { const [p, q] = [i, i + 1].map(k => { const a = k / 22 * Math.PI * 2, r = R(a); return [Math.cos(a) * r, Y(r, a), Math.sin(a) * r]; }), f = v => [v[0] * .93, v[1] - .34, v[2] * .93]; b.pushQuad(0, p, q, f(q), f(p), tone(0x465437, 1 + .08 * (i % 3)), [p[0], 0, p[2]]); b.pushTri(0, f(p), f(q), [0, 1.05, 0], 0x4a4a35); }
    for (let i = 0; i < 150; i++) { const a = i * 2.4, r = (i < 40 ? .97 : Math.sqrt((i - 40) / 110) * .92) * R(a), s = .42 + .16 * n(i * 1.7), x = Math.cos(a) * r, z = Math.sin(a) * r, y = Y(r, a) - .12; const k = i % 3 && i >= 40 ? d : b, c = tone(0x5d6d45, 1 + .16 * n(i * 2.3, 4)), P = [0, 1, 2, 3].map(j => [x + Math.cos(j * 1.57 + i) * s, y - .02, z + Math.sin(j * 1.57 + i) * s]); P.forEach((p, j) => k.pushTri(0, p, P[(j + 1) % 4], [x, y + .21 + .07 * n(i), z], tone(c, .92 + .05 * j))); }
    tube(b, [[0, -.5, 0], [.06, .3, .05], [-.08, .75, 0], [.05, 1.2, .08]], t => .26 - .07 * t, 0x6b5747, { sides: 6 });
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; tube(i % 2 ? d : b, [[0, .62 + .05 * i, 0], [Math.cos(a) * 1.3, 1.02, Math.sin(a) * 1.3], [Math.cos(a + .15) * 3.6, 1.2, Math.sin(a + .15) * 3.6]], t => .12 - .07 * t, 0x6b5747, { sides: 4 }); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .2, r = i % 2 ? 3.9 : 2.7, x = Math.cos(a) * r, z = Math.sin(a) * r; addBox(b, x - .045, x + .045, -1.4, 1.2, z - .045, z + .045, 0x7a6a55); addBox(d, x - .3, x + .3, 1.14, 1.22, z - .05, z + .05, 0x7a6a55, 0, { bottom: true }); }
  });
  // Low stone kerb and rail round the tree.
  const pts = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2, x = TREE.x + Math.cos(a) * 6.1, z = TREE.z + Math.sin(a) * 6.1; return [x, g(x, z), z]; });
  pts.forEach((p, i) => { const q = pts[(i + 1) % 12]; addBox(b, p[0] - .1, p[0] + .1, p[1] - .5, p[1] + .75, p[2] - .1, p[2] + .1, 0xa8a297); for (const y of [.35, .62]) (y > .5 ? b : d).pushQuad(0, [p[0], p[1] + y - .05, p[2]], [q[0], q[1] + y - .05, q[2]], [q[0], q[1] + y + .05, q[2]], [p[0], p[1] + y + .05, p[2]], 0x9e988c); });
  // Three-door gate toward the town.
  place(L, GATE, () => {
    const xs = [-3.5, -1.3, 1.3, 3.5], t = 3.1; for (const e of outEdges(-4, 4, -1.1, 1.1)) e.quad(b, 0, e.len, -2.2, .2, 0, 0x9d978b); b.pushQuad(0, [-4, .2, -1.1], [-4, .2, 1.1], [4, .2, 1.1], [4, .2, -1.1], 0xaea798, [0, 1, 0]); steps(b, -2.6, 2.6, 1.1, 2.7, -.75, .02, 4, 0xa59d8e);
    for (const x of xs) addPolyFrustum(b, { cx: x, cz: 0, y0: .2, y1: t, r0: .17, r1: .16, sides: 7, hex: RED, capTop: false });
    addBox(b, -3.75, 3.75, t - .28, t, -.1, .1, GREEN, 0, { bottom: true }); addBox(b, -3.5, 3.5, t - .62, t - .46, -.07, .07, RED, 0, { bottom: true }); b.pushQuad(0, [-3.5, t - .46, 0], [3.5, t - .46, 0], [3.5, t - .28, 0], [-3.5, t - .28, 0], PALE, [0, 0, 1]);
    for (let i = 0; i < 3; i++) for (const s of [0, 1]) { const x = s ? xs[i + 1] - .17 : xs[i] + .17, w = (xs[i + 1] - xs[i]) / 2 - .18, open = i === 1, a = open ? [x, -w] : [x + (s ? -w : w), 0];
      b.pushQuad(0, [x, .3, 0], [a[0], .3, a[1]], [a[0], t - .62, a[1]], [x, t - .62, 0], tone(RED, .86 + .1 * s), open ? [s ? -1 : 1, 0, 0] : [0, 0, 1]); if (!open) for (const v of [.8, 1.6, 2.2]) d.pushQuad(0, [x, v, .02], [a[0], v, .02], [a[0], v + .08, .02], [x, v + .08, .02], tone(RED, .65), [0, 0, 1]); }
    for (const s of [-1, 1]) for (const x of xs) addWing(b, { p: (k, y, o) => [x + k, y, s * o] }, 0, t);
    lightRoof(L, { X: 4.55, Z: 1.75, y: t + .02, h: 1.35, wx: 3.7, wz: .16, gap: .6, lift: .3, gable: 0x9b5a43 }); board(L, 0, t - .14, .36, 1.3, .4);
  });
  // Walls, two later stone tablets and a notice board.
  for (const [x, z, h] of [[-8.6, -4.6, 1.75], [-8.6, -2.6, 1.45]]) { const y = g(x, z); addBox(b, x - .32, x + .32, y - .4, y + .28, z - .5, z + .5, 0x9c968a); addBox(b, x - .1, x + .1, y + .28, y + h, z - .3, z + .3, 0x85817a); addBox(b, x - .16, x + .16, y + h, y + h + .16, z - .38, z + .38, 0x9c968a, 0, { bottom: true }); }
  { const x = 6.6, z = 16.8, y = g(x, z); for (const s of [-.85, .85]) addBox(b, x + s - .05, x + s + .05, y - .5, y + 1.9, z - .05, z + .05, 0x5b4a3a); addBox(b, x - .8, x + .8, y + .75, y + 1.75, z - .03, z + .03, 0xc9c4b6, 0, { bottom: true }); for (let i = 0; i < 6; i++) d.pushQuad(0, [x - .65, y + 1.55 - i * .12, z + .04], [x + .6 - .2 * (i % 3), y + 1.55 - i * .12, z + .04], [x + .6 - .2 * (i % 3), y + 1.59 - i * .12, z + .04], [x - .65, y + 1.59 - i * .12, z + .04], 0x77736a, [0, 0, 1]); }
  });
  tileWall(L, [[20.5, 8.9], [15, 20.5], [-5.5, 11.3], [-24.5, 6], [-18.5, -19.7]], world, { seed: 1, h: 1.35, len: 7, deep: 1 }); tileWall(L, [[-18.5, -19.7], [2, -13.8], [24, -8.4], [23, .7]], world, { seed: 2, h: 1.35, len: 7, deep: 1 });
  return L;
}
/** Small painted bracket under the eave at s along an edge. */
function addWing(b, e, s, y) { for (const [v, o, c] of [[y - .02, .62, GREEN], [y - .24, .42, 0xb1573e]]) for (const k of [-.06, .06]) b.pushQuad(0, e.p(s + k, v - .2, .08), e.p(s + k, v - .12, o), e.p(s + k, v, o + .06), e.p(s + k, v, .08), c); }
