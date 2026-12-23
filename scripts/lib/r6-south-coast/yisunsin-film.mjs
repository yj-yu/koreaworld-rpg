// Yi Sun-sin film museum at Gwaneumpo, Namhae: a dome theatre with 138 seats in the park where the admiral fell in 1598.
// Facts: address, coordinate, domed theatre, exhibition floor: https://info.koreacharts.com/tour/2606761/contents.html
// Form: ship shaped plan, low silver metal roof, two masts with fans of cables, glass walls over a red brown base and the entrance frame
//   follow the visitor photo listed there and the aerial view (both only looked at). Plan size: OpenStreetMap footprint (ODbL), set right after the aerial view.
// Estimated: heights (from the photo against the known length), roof curve, bay count, cable ends, back side.
import { createLeveled, addBox, addPolyFrustum, addStrut, ribbon, surface, edge, slab, GLOW, GLASS } from '../leveled-kit.mjs';
import { place, tone, rail } from './parts.mjs';

const ROOF = 0x98a4ac, BASE = 0x64483c, WOOD = 0x8a6a4e, STONE = 0xa8a296, FRAME = 0x3f4446, MAST = 0xcdbfb6;

export function filmMuseum() {
  const L = createLeveled({ flat: true, matte: { rough: .48, metal: .15 }, emissive: [1, .84, .58], seed: 1598 }), { b, d } = L;
  place(L, { ry: -.045 }, () => {
    const HL = 31.2, F = 1.9, W = z => 14.7 - 4.7 * Math.pow(Math.min(1, Math.abs(z) / HL), 2.1);
    const E = z => 6.9 - .5 * (z / HL) ** 2, C = z => 10.5 - 2.4 * Math.pow(Math.abs(z) / HL, 2.2);
    const top = (u, z, o = 0) => [u * W(z), E(z) + (C(z) - E(z)) * (1 - Math.pow(Math.abs(u), 2.2)) + o, z];
    // Standing seam roof: one smooth skin, raised seams across, thick edge and a boarded soffit back to the glass.
    const nz = 24, nu = 12, zz = j => -HL + 2 * HL * j / nz;
    surface(b, (u, v) => top(-1 + 2 * u, -HL + v * 2 * HL), nu, nz, (u, v) => tone(ROOF, .97 + .03 * Math.sin(v * 77) + .05 * u));
    for (let j = 1; j < 72; j++) { const z = -HL + 2 * HL * j / 72; ribbon(d, Array.from({ length: 9 }, (_, i) => top(-1 + i / 4, z, .035)), .09, tone(ROOF, j % 2 ? 1.12 : .8), { across: [0, .6, 1] }); }
    const wall = z => W(z) - 2.1, ZE = HL - 1.7;
    const ring = (f, e, n = 16) => { const r = []; for (let i = 0; i <= n; i++) { const z = -e + 2 * e * i / n; r.push([f(z), z]); } for (let i = n; i >= 0; i--) { const z = -e + 2 * e * i / n; r.push([-f(z), z]); } return r; };
    const rim = ring(W, HL, 16), hull = ring(wall, ZE, 16), foot = ring(z => wall(z) + .5, ZE + .5, 16), n = rim.length;
    const yr = ([x, z]) => E(z) - .02, end = i => i === 16 || i === n - 1;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = rim[i], q = rim[j], e = edge(p, q, 1), N = [e.dz, 0, -e.dx]; if (end(i)) continue;
      b.pushQuad(0, [p[0], yr(p) - .42, p[1]], [q[0], yr(q) - .42, q[1]], [q[0], yr(q), q[1]], [p[0], yr(p), p[1]], tone(ROOF, .72), N);
      b.pushQuad(0, [p[0], yr(p) - .42, p[1]], [q[0], yr(q) - .42, q[1]], [hull[j][0], yr(q) - .1, hull[j][1]], [hull[i][0], yr(p) - .1, hull[i][1]], 0x9a7450, [0, -1, 0]); }
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const u0 = -1 + i / 5, u1 = u0 + .2, a = top(u0, s * HL), c = top(u1, s * HL), g = (p, u) => [u * wall(ZE), p[1] - .55, s * ZE], lo = p => [p[0], p[1] - .42, p[2]];
      b.pushQuad(0, lo(a), lo(c), c, a, tone(ROOF, .72), [0, 0, s]); b.pushQuad(0, lo(a), lo(c), g(c, u1), g(a, u0), 0x9a7450, [0, -1, 0]);
      const x0 = u0 * wall(ZE), x1 = u1 * wall(ZE); b.pushQuad(GLASS, [x0, F, s * ZE], [x1, F, s * ZE], [x1, c[1] - .55, s * ZE], [x0, a[1] - .55, s * ZE], 0x5a6d74, [0, 0, s]); addStrut(b, [x0, F, s * (ZE + .05)], [x0, a[1] - .5, s * (ZE + .05)], .07, FRAME); }
    // Base clad in red brown boards, then tall glass in dark frames.
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, g = edge(foot[i], foot[j], 1), e = edge(hull[i], hull[j], 1), T = yr(hull[i]) - .1;
      g.quad(b, 0, g.len, -4, F, 0, BASE); for (let y = .25; y < F; y += .4) g.quad(d, 0, g.len, y, y + .04, .012, tone(BASE, .66)); g.bar(b, 0, g.len, F - .14, F + .04, 0, .12, tone(BASE, .8));
      b.pushQuad(0, [foot[i][0], F, foot[i][1]], [foot[j][0], F, foot[j][1]], [hull[j][0], F, hull[j][1]], [hull[i][0], F, hull[i][1]], STONE, [0, 1, 0]);
      if (end(i)) continue; const east = i < 16, door = east && (i === 7 || i === 8), k = 2;
      for (let m = 0; m < k; m++) { const on = (i * 2 + m) % 5 === 0; e.quad(b, e.len * m / k, e.len * (m + 1) / k, F, T, 0, on ? 0x6c6d62 : 0x55686f, on ? GLOW : GLASS); e.bar(b, e.len * m / k - .05, e.len * m / k + .05, F, T, 0, .09, FRAME); }
      if (!door) e.quad(b, 0, e.len, F + 2.9, F + 3.02, .05, FRAME); e.quad(d, 0, e.len, F + .02, F + .16, .05, FRAME); if (!door) ribbon(d, [e.p(0, F + 1, .3), e.p(e.len, F + 1, .3)], .05, 0x9ea3a3);
      // Timber props lean out from the base to the edge of the roof.
      const p = rim[i]; if (i % 2 === 0 && i % 17 !== 16 && !door) addStrut(b, [foot[i][0], F - .1, foot[i][1]], [p[0] * .985, yr(p) - .35, p[1] * .985], .14, WOOD); }
    slab(b, hull, F + .02, 0x8d8474);
    // Two masts with fans of cables; the taller one stands at the middle.
    const M = [[-1.2, 0, 21], [-1.2, -11, 17.8]];
    for (const [x, z, h] of M) { addPolyFrustum(b, { cx: x, cz: z, y0: 9.5, y1: h, r0: .34, r1: .24, sides: 10, hex: MAST }); addPolyFrustum(b, { cx: x, cz: z, y0: h, y1: h + .5, r0: .42, r1: .3, sides: 10, hex: 0x7f7470 }); addPolyFrustum(b, { cx: x, cz: z, y0: 10, y1: 10.75, r0: .75, r1: .5, sides: 10, hex: tone(ROOF, .8) }); }
    const line = (m, u, z) => { const p = top(u, z, .1); ribbon(b, [[m[0], m[2] - .1, m[1]], p], .075, 0x8f8b88); ribbon(d, [[m[0], m[2] - .1, m[1]], p], .075, 0x8f8b88, { across: [1, 0, 0] }); addBox(b, p[0] - .15, p[0] + .15, p[1] - .2, p[1] + .12, p[2] - .15, p[2] + .15, 0x767c7e); };
    for (const s of [-1, 1]) { for (const z of [24, 18.5, 13, 7.5, -4, -8]) line(M[0], s * .72, z); for (const z of [-15, -20, -25]) line(M[1], s * .72, z); line(M[1], s * .72, -7); }
    ribbon(b, [[M[0][0], M[0][2], 0], [M[1][0], M[1][2], -11]], .075, 0x8f8b88);
    // East entrance: broad low steps, rails, a portal with a blank sign beam and a leaning steel frame.
    const x0 = wall(0) + .4, zc = .5, hw = 3; for (let i = 0; i < 8; i++) { const a = x0 + 1.5 + i * 1.75; addBox(b, i ? a : x0, a + 1.75, -2.5, F - .04 - i * .24, zc - hw, zc + hw, tone(STONE, i % 2 ? .95 : 1.02)); for (const s of [-1, 1]) addBox(b, a, a + 1.75, -2.5, F + .1 - i * .24, zc + s * hw - .14, zc + s * hw + .14, tone(BASE, .9)); }
    for (const s of [-1, 1]) rail(b, [[x0 + 1.5, F, zc + s * (hw - .05)], [x0 + 15, F - 1.7, zc + s * (hw - .05)]], { h: 1, gap: 2.2, hex: 0xb4b7b4, bars: [.5, 1] });
    const xp = x0 + 4.2; for (const s of [-1, 1]) addBox(b, xp - .25, xp + .25, -1, 5.4, zc + s * 3.6 - .25, zc + s * 3.6 + .25, 0x8d8a84);
    addBox(b, x0 - .6, xp + .6, 5.4, 5.7, zc - 4.2, zc + 4.2, 0xa9a69f, 0, { bottom: true }); addBox(b, xp + .35, xp + .6, 5.4, 6.3, zc - 4.2, zc + 4.2, 0xb5b1a8); addBox(d, xp + .6, xp + .64, 5.65, 6.1, zc - 2.6, zc + 2.6, 0x4a4742);
    for (const o of [0, 1]) { addStrut(b, [xp - .4 - o, 5.7, zc - 1.2], [xp - .4 - o, 10.2, zc - 5], .11, 0x6b7072); addStrut(b, [xp - .4 - o, 5.7, zc - 3.4], [xp - .4 - o, 10.2, zc - 5], .09, 0x6b7072); } for (let k = 1; k < 7; k++) { const y = 5.7 + k * .64, z = zc - 1.2 - k * .54; addBox(d, xp - 1.4, xp - .4, y, y + .07, z - .04, z + .04, 0x6b7072); }
    for (let i = 0; i < 4; i++) b.pushQuad(GLOW, [x0 + .5 + i * 1.1, 5.38, zc - .3], [x0 + 1 + i * 1.1, 5.38, zc - .3], [x0 + 1 + i * 1.1, 5.38, zc + .3], [x0 + .5 + i * 1.1, 5.38, zc + .3], 0xe6d6ae, [0, -1, 0]);
    // Flag poles south of the path, without flags.
    for (let i = 0; i < 3; i++) addPolyFrustum(b, { cx: x0 + 16, cz: zc + 6 + i * 2, y0: -.5, y1: i === 1 ? 10 : 9, r0: .07, r1: .035, sides: 6, hex: 0xb9bcbb });
  });
  return L;
}
