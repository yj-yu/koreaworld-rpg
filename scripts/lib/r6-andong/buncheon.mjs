// Buncheon Station, Bonghwa (Santa village station). Form from the earlier study of public forecourt
// photographs (audit/regional-landmarks/bonghwa-buncheon-station.md): long low white house, red gable
// roof, entrance cross gable right of the middle with a flat hood, narrow sidelights, ramp from the
// left, one small and two tall windows to the left. Plan 21 by 9.5 m, place and direction from the
// map footprint beside the tracks (ODbL). Estimated: heights, platform side, roof seams, all of the
// Christmas display in front (the village shows a sleigh, reindeer and trees; these are plain ones).
import { createLeveled, addBox, addPolyFrustum, addStrut, addBlob, edge, ribbon, tube, GLOW } from '../leveled-kit.mjs';
import { place, tone, stroke, boxPts } from './hanok.mjs';

export const F = { ry: .616 };
const WALL = 0xd9d5cb, BASE = 0xa99c86, RED = 0x8f3029, SEAM = 0x742720, TRIM = 0xdedbd2, WOOD = 0x7b5534, GLASS = 0x43525a, GREY = 0x9a9a95;
const E = 3.45, R = 5.85, X = 10.5, Z = 4.4, ZF = 5.2, AX = 5.2, H = 3.75, pm = (R - E) / Z, pc = (R - E) / H;
/** Wall with openings: [s0, s1, y0, y1, cols, rows, kind]. */
function facade({ b, d }, e, holes, top = E - .1) {
  let s = 0; const wall = (a, c, y0, y1) => { if (c - a < .01 || y1 - y0 < .01) return; if (y0 < .7) e.quad(b, a, c, y0, Math.min(.7, y1), .03, BASE); if (y1 > .7) e.quad(b, a, c, Math.max(.7, y0), y1, 0, WALL); };
  for (const [a, c, y0, y1, cols, rows, kind] of holes) {
    wall(s, a, -.6, top); wall(a, c, -.6, y0); wall(a, c, y1, top); s = c;
    e.quad(b, a, c, y0, y1, -.14, kind === 'lit' ? 0xb39a6e : GLASS, kind === 'lit' ? GLOW : 0);
    b.pushQuad(0, e.p(a, y0, .05), e.p(a, y0, -.14), e.p(c, y0, -.14), e.p(c, y0, .05), TRIM, [0, 1, 0]);
    for (const [u, k] of [[a, 1], [c, -1]]) b.pushQuad(0, e.p(u, y0, 0), e.p(u, y1, 0), e.p(u, y1, -.14), e.p(u, y0, -.14), tone(WALL, .85), [e.dx * k, 0, e.dz * k]);
    for (let i = 0; i <= cols; i++) { const u = a + (c - a) * i / cols; e.quad(i % cols ? d : b, Math.max(a, u - .045), Math.min(c, u + .045), y0, y1, -.1, WOOD); }
    for (let i = 0; i <= rows; i++) { const v = y0 + (y1 - y0) * i / rows; e.quad(i % rows ? d : b, a, c, Math.max(y0, v - .04), Math.min(y1, v + .04), -.09, WOOD); }
    e.bar(d, a - .06, c + .06, y0 - .08, y0, 0, .07, TRIM);
  }
  wall(s, e.len, -.6, top);
}
const HAN = [ // rough strokes of the three syllables of the station name, 10 by 10 field
  [[[2.4, 9.6], [2.4, 6.2], [7.6, 6.2], [7.6, 9.6]], [[2.4, 8], [7.6, 8]], [[.8, 4.8], [9.2, 4.8]], [[5, 4.8], [5, 3]], [[2.2, 3], [2.2, .6], [8, .6]]],
  [[[2.4, 9.8], [4.2, 9.8]], [[.8, 8.4], [5.6, 8.4]], [[3.4, 8.4], [.8, 4.6]], [[3.3, 7], [5.6, 4.8]], [[8, 9.8], [8, 3.6]], [[5.8, 7], [8, 7]], [[2.4, 3], [2.4, .6], [8.4, .6]]],
  [[[3, 9.2], [1.2, 7.2], [3, 5.2], [4.8, 7.2], [3, 9.2]], [[8, 9.8], [8, 4]], [[5.2, 8], [8, 8]], [[5.2, 6.2], [8, 6.2]], [[1.8, 3.2], [8, 3.2], [8, .3]]],
];
export function build() {
  const L = createLeveled({ flat: true, seed: 15, matte: { rough: .8, metal: 0 }, emissive: [1, .78, .46] });
  place(L, F, () => {
    const { b, d } = L, W0 = -10, W1 = 10, S = 1.95, G = 8.45, zf = 3.95, gf = 4.75, zb = -3.95;
    // Front, entrance wing, ends and platform side.
    facade(L, edge([W0, zf], [S, zf], -1), [[4.7, 5.75, 1.65, 2.3, 2, 1], [6.95, 8.45, .9, 2.7, 2, 3, 'lit'], [9.25, 10.75, .9, 2.7, 2, 3, 'lit']]);
    facade(L, edge([S, gf], [G, gf], -1), [[.75, 1.1, .8, 2.7, 1, 3], [2.05, 4.45, .16, 2.85, 4, 3, 'lit'], [5.4, 5.75, .8, 2.7, 1, 3]]);
    facade(L, edge([S, zf], [S, gf], 1), []); facade(L, edge([G, gf], [G, zf], -1), []); facade(L, edge([G, zf], [W1, zf], -1), []);
    facade(L, edge([W1, zf], [W1, zb], -1), [[3, 4.6, .9, 2.4, 2, 2]]); facade(L, edge([W0, zf], [W0, zb], 1), [[3.2, 4.4, 1.2, 2.4, 2, 2]]);
    facade(L, edge([W1, zb], [W0, zb], -1), [[2, 3.6, .9, 2.6, 2, 3, 'lit'], [4.3, 6.5, .16, 2.75, 4, 3, 'lit'], [7.4, 9, .9, 2.6, 2, 3], [11, 12.4, .9, 2.4, 2, 2], [14, 15.4, .9, 2.4, 2, 2], [17, 17.9, .16, 2.3, 1, 2]]);
    // Double doors: solid lower panels, push bars, floor sill.
    const g = edge([S, gf], [G, gf], -1); for (const [p, q] of [[2.1, 3.22], [3.28, 4.4]]) { e4(b, g, p, q); g.bar(d, p + .3, q - .3, 1.12, 1.17, -.1, .02, 0xc8c8c4); }
    // Gable triangles.
    for (const [x, k] of [[W0, -1], [W1, 1]]) { b.pushTri(0, [x, E - .1, zf], [x, E - .1, zb], [x, E - .1, 0], WALL, [k, 0, 0]); b.pushQuad(0, [x, E - .1, zf], [x, E - .1, zb], [x, R - .12, -.05], [x, R - .12, .05], WALL, [k, 0, 0]); }
    b.pushTri(0, [S, E - .1, gf], [G, E - .1, gf], [AX, E - .1 + 3.25 * pc + .15, gf], WALL, [0, 0, 1]);
    for (const [x, k] of [[S, -1], [G, 1]]) b.pushQuad(0, [x, E - .12, zf - 1], [x, E - .12, gf], [x, E + .16, gf], [x, E + .16, zf - 1], WALL, [k, 0, 0]);
    // Roof planes with a white edge, seams up close.
    const V = [AX, R, 0], w = AX - H, e = AX + H, T = .17;
    const plane = p => { const n = p.length, up = [0, 1, 0]; if (n === 4) { b.pushQuad(0, ...p, RED, up); b.pushQuad(0, ...p.map(v => [v[0], v[1] - T, v[2]]), TRIM, [0, -1, 0]); } };
    const rim = (p, q) => b.pushQuad(0, p, q, [q[0], q[1] - T - .04, q[2]], [p[0], p[1] - T - .04, p[2]], TRIM);
    plane([[-X, E, Z], [w, E, Z], V, [-X, R, 0]]); plane([[e, E, Z], [X, E, Z], [X, R, 0], V]); plane([[-X, R, 0], [X, R, 0], [X, E, -Z], [-X, E, -Z]]);
    plane([[w, E, ZF], [AX, R, ZF], V, [w, E, Z]]); plane([[AX, R, ZF], [e, E, ZF], [e, E, Z], V]);
    rim([-X, E, Z], [w, E, Z]); rim([e, E, Z], [X, E, Z]); rim([X, E, -Z], [-X, E, -Z]); rim([w, E, ZF], [w, E, Z]); rim([e, E, ZF], [e, E, Z]); rim([w, E, ZF], [AX, R, ZF]); rim([AX, R, ZF], [e, E, ZF]);
    for (const s of [-1, 1]) for (const q of [-1, 1]) rim([s * X, E, q * Z], [s * X, R, 0]);
    addBox(b, -X, X, R - .05, R + .07, -.13, .13, SEAM); addBox(b, AX - .13, AX + .13, R - .05, R + .07, 0, ZF + .03, SEAM);
    const seam = (p, q) => ribbon(d, [[p[0], p[1] + .03, p[2]], [q[0], q[1] + .03, q[2]]], .06, SEAM);
    for (let x = -X + .5; x < X; x += .5) { seam([x, E, -Z], [x, R, 0]); if (x < w || x > e) seam([x, E, Z], [x, R, 0]); else { const t = 1 - Math.abs(x - AX) / H; if (t < .98) seam([x, E + t * (R - E), Z * (1 - t)], [x, R, 0]); } }
    for (const s of [-1, 1]) for (let z = ZF - .4; z > .3; z -= .5) { const u = z > Z ? 0 : 1 - z / Z; seam([AX + s * H * (1 - u), E + u * (R - E), z], [AX, R, z]); }
    for (const s of [-1, 1]) ribbon(b, [[AX + s * H, E + .04, Z], [AX, R + .04, 0]], .16, SEAM, { across: [s * .5, .3, .5] });
    // Gutters and downpipes.
    for (const [x0, x1, z] of [[-X, w, Z + .07], [e, X, Z + .07], [-X, X, -Z - .07]]) addBox(d, x0, x1, E - .22, E - .1, z - .06, z + .06, 0xc9c7c0);
    for (const [x, z] of [[-9.9, zf + .08], [9.9, zf + .08], [-9.9, zb - .08], [9.9, zb - .08]]) addBox(b, x - .05, x + .05, 0, E - .15, z - .05, z + .05, 0xc9c7c0);
    // Hood, landing, ramp with rails, step.
    addBox(b, AX - 1.75, AX + 1.75, 2.98, 3.14, gf, gf + 1, 0xc2bfb6, 0, { bottom: true });
    addBox(b, AX - 2.4, AX + 2.4, -.6, .15, gf, gf + 1.7, 0xb0aca2); addBox(b, AX - 1.5, AX + 1.5, -.6, .07, gf + 1.7, gf + 2.05, 0xa39f95);
    b.pushQuad(0, [AX - 2.4, .15, gf + .1], [AX - 2.4, .15, gf + 1.4], [AX - 6.2, 0, gf + 1.4], [AX - 6.2, 0, gf + .1], 0xaaa69c, [0, 1, 0]); b.pushTri(0, [AX - 2.4, .15, gf + 1.4], [AX - 6.2, 0, gf + 1.4], [AX - 2.4, -.1, gf + 1.4], 0x9c988e, [0, 0, 1]);
    for (const z of [gf + .16, gf + 1.36]) { const y = x => (x - AX + 6.2) / 3.8 * .15; for (const h of [.45, .85]) addStrut(h > .5 ? b : d, [AX - 6.1, y(AX - 6.1) + h, z], [AX - 2.4, .15 + h, z], .025, GREY); for (let k = 0; k < 4; k++) { const x = AX - 6.1 + k * 1.22; addStrut(b, [x, 0, z], [x, y(x) + .85, z], .025, GREY); } }
    // Name board on the gable, letters as strokes.
    addBox(b, AX - 1.55, AX + 1.55, 3.5, 4.25, gf, gf + .1, 0xe4e1d8);
    HAN.forEach((ch, i) => ch.forEach(s => stroke(b, s.map(([x, y]) => [AX - 1.32 + i * .95 + x * .074, 3.6 + y * .055]), .075, 0x3c4a44, (x, y) => [x, y, gf + .125])));
    // Clock-free platform side: plain canopy on two posts, a bench.
    addBox(b, -.2 - 7, 5.8, 2.95, 3.08, zb - 2.3, zb, 0xb5b2a9, 0, { bottom: true }); for (const x of [-6.6, -1, 5.2]) addBox(b, x - .06, x + .06, -.3, 2.95, zb - 2.15, zb - 2.03, 0x7d8380);
    addBox(b, -7.4, 6.4, -.6, .12, zb - 2.6, zb, 0xa8a59b); addBox(d, -4.8, -2.8, .5, .57, zb - .9, zb - .45, WOOD); for (const x of [-4.6, -3]) addBox(d, x - .04, x + .04, .12, .5, zb - .85, zb - .5, GREY);
    // String of small lamps under the front eaves.
    const bulb = (x, y, z) => addPolyFrustum(b, { cx: x, cz: z, y0: y - .1, y1: y, r0: .02, r1: .06, sides: 3, hex: 0xffdc9a, bucket: GLOW });
    for (let x = -X + .4; x < w; x += .9) bulb(x, E - .25, Z + .02); for (const s of [-1, 1]) for (let t = .08; t < 1; t += .17) bulb(AX + s * H * (1 - t), E - .26 + t * (R - E), ZF + .03);
    // Display in the forecourt: tree with lamps, sleigh, two reindeer.
    const tx = -8.2, tz = 9.4; addBox(b, tx - .75, tx + .75, -.2, .5, tz - .75, tz + .75, 0x8a5a3c); addPolyFrustum(b, { cx: tx, cz: tz, y0: .5, y1: 1.1, r0: .14, r1: .14, sides: 6, hex: 0x5d4632 });
    [[1.5, 1.7, .95], [1.32, 1.6, 1.6], [1.13, 1.5, 2.25], [.93, 1.4, 2.9], [.72, 1.3, 3.55], [.5, 1.4, 4.2]].forEach(([r, h, y], i) => addPolyFrustum(b, { cx: tx, cz: tz, y0: y, y1: y + h * .75, r0: r, r1: .1, sides: 10, rotY: i * .3, hex: [0x34503a, 0x3b5840][i % 2] }));
    for (let i = 0; i < 26; i++) { const a = i * 2.4, k = i / 26, y = 1.15 + k * 3.7, r = 1.42 * (1 - k) + .16; bulb(tx + Math.cos(a) * r, y + .08, tz + Math.sin(a) * r); }
    addPolyFrustum(b, { cx: tx, cz: tz, y0: 5.3, y1: 5.6, r0: .05, r1: .22, sides: 5, hex: 0xffdc9a, bucket: GLOW }); addPolyFrustum(b, { cx: tx, cz: tz, y0: 5.6, y1: 5.85, r0: .22, r1: .02, sides: 5, hex: 0xffdc9a, bucket: GLOW });
    place(L, { x: -3.2, z: 9.6, ry: -.15 }, () => {
      const red = 0x9c3329, gold = 0xb58c4a;
      for (const s of [-1, 1]) { tube(b, [[-1.2, .1, s * .5], [.9, .1, s * .5], [1.35, .22, s * .5], [1.55, .6, s * .5]], .04, gold, { sides: 4 }); for (const x of [-.7, .5]) addStrut(b, [x, .1, s * .5], [x, .5, s * .45], .03, gold);
        b.pushQuad(0, [-1.15, .45, s * .55], [1, .45, s * .5], [1.15, .95, s * .52], [-1.35, 1.45, s * .62], red, [0, 0, s]); b.pushQuad(0, [-1.15, .45, s * .49], [1, .45, s * .44], [1.15, .95, s * .46], [-1.35, 1.45, s * .56], tone(red, .8), [0, 0, -s]); ribbon(b, [[1.15, .96, s * .53], [-1.35, 1.46, s * .63]], .08, gold); }
      b.pushQuad(0, [-1.15, .45, -.55], [-1.15, .45, .55], [-1.35, 1.5, .62], [-1.35, 1.5, -.62], red, [-1, 0, 0]); b.pushQuad(0, [1, .45, -.5], [1, .45, .5], [1.15, .95, .52], [1.15, .95, -.52], red, [1, 0, 0]); addBox(b, -1.15, 1, .43, .48, -.5, .5, tone(red, .8)); addBox(b, -.95, -.35, .48, .82, -.47, .47, 0x6d4a35);
      for (const [x, z] of [[3, -.45], [3.1, .5]]) { const c = 0x7d5f42; addBlob(b, { x, y: 1.0, z, rx: .55, ry: .27, rz: .24, hex: c, jit: 0, sub: 1 }); for (const p of [-.36, .36]) for (const q of [-.12, .12]) addStrut(b, [x + p, .9, z + q], [x + p * 1.05, 0, z + q], .045, tone(c, .8));
        addStrut(b, [x + .42, 1.12, z], [x + .72, 1.6, z], .1, c); addBox(b, x + .62, x + 1.05, 1.5, 1.72, z - .1, z + .1, c); addBox(b, x + 1.04, x + 1.1, 1.58, 1.68, z - .05, z + .05, 0x9c3329);
        for (const s of [-1, 1]) { ribbon(b, [[x + .7, 1.7, z + s * .06], [x + .55, 2.05, z + s * .26], [x + .72, 2.35, z + s * .32]], .05, 0x5b4632, { across: [1, 0, 0] }); ribbon(d, [[x + .55, 2.05, z + s * .26], [x + .9, 2.2, z + s * .3]], .04, 0x5b4632); } }
      for (const s of [-1, 1]) ribbon(d, [[1.1, .8, s * .4], [2.6, 1.05, s * .5]], .04, 0x5a3a2a);
    });
  });
  return L;
}
const e4 = (b, g, p, q) => g.quad(b, p, q, .18, .95, -.08, WOOD);
const q = (x0, x1, z0, z1, h, low) => ({ pts: boxPts(F, x0, x1, z0, z1), h, ...(low == null ? {} : { low }) });
export const coll = [q(-10, 10, -3.95, 3.95, 5), q(1.95, 8.45, 3.9, 4.75, 5), q(2.8, 7.6, 4.75, 6.5, .15), q(-7.4, 6.4, -6.55, -3.95, .12), q(-9, -7.4, 8.6, 10.2, 5), q(-4.6, -1.8, 9, 10.4, 1.4), q(-.8, .9, 8.4, 10.4, 1.4)];
