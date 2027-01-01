// Star observatory of the Hanusan highland in Uiryeong (Hanusan Byeolcheonji).
// Published: a building shaped like a spaceship crossing the night sky, with star observing rooms, a
// lookout, an astronomy class space and lodging, on the 4,980 square metre site of the old eco car park,
// San 200, Byeokgye-ri; built April 2023 to December 2025 (view.asiae.co.kr/en/article/2026021216003357021).
// Position: end of the car park loop on the mapped road (OpenStreetMap, ODbL) below the summit.
// Estimated: everything about the building itself: long oval hull, two decks, legs, dome, roof terrace,
// lodge floor in the slope, sizes, colours. No drawing or photograph was available.
// Frame: x along the hull, bow to +x, +z down the slope to the south.
import { createLeveled, addBox, addStrut, addPolyFrustum, lathe, ribbon, slab, surface, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts, faces, glazing, rail, bench, floor, steps, tone, dome, lamp, ramp } from './parts.mjs';

export const F = { ry: .12 };
const HULL = 0xc9cccd, UNDER = 0x868e92, DARK = 0x343b40, WIN = 0x3f5663, CONC = 0xa39e95, WOOD = 0x8f7050;
const A = 16.5, B = 7.6;
/** Hull outline at parameter u, k = size: rounded stern, pointed bow. */
const oval = (u, k = 1) => { const c = Math.cos(u), s = Math.sin(u); return [k * A * (c > 0 ? c : .86 * c), k * B * s * (c > 0 ? 1 - .22 * c * c : 1)]; };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .5, metal: .22 }, emissive: [.8, .88, 1], seed: 53 });
  place(L, F, L => {
    const { b, d } = L, N = 36, T = Math.PI * 2, at3 = (u, [k, y]) => { const [x, z] = oval(u, k); return [x, y, z]; };
    // Terrace cut into the slope, with the lodge rooms opening to the south below it.
    const X0 = -15, X1 = 13, Z0 = -7.5, Z1 = 7.5, fc = faces(X0, X1, Z0, Z1), y0 = -8.5;
    fc.forEach((e, i) => { e.quad(b, 0, e.len, y0, 0, 0, CONC); e.bar(b, 0, e.len, -.3, .05, 0, .16, tone(CONC, 1.12)); for (let y = -6.4; y < -.5; y += 1.4) if (i) e.quad(d, 0, e.len, y, y + .03, .012, tone(CONC, .8)); });
    floor(b, X0, X1, Z0, Z1, .05, 0xaaa69c); for (let x = X0 + 2; x < X1; x += 2) d.pushQuad(0, [x, .057, Z1], [x + .03, .057, Z1], [x + .03, .057, Z0], [x, .057, Z0], 0x837e75, [0, 1, 0]);
    const f = fc[0]; for (let i = 0; i < 5; i++) { const s = 1 + i * 5.3; f.quad(b, s, s + 4.7, -3.2, -.55, .02, tone(WOOD, 1.05)); glazing(L, f, { s0: s + .5, s1: s + 4.2, y0: -3.05, y1: -.75, n: 3, o: .05, glass: WIN, frame: DARK, lit: j => (i === 1 || i === 4) && j > 0, rows: [] }); for (const q of [s - .15, s + 4.7]) f.bar(b, q, q + .15, -3.2, -.3, 0, 1.6, tone(CONC, 1.05)); }
    addBox(b, X0, X1, -3.45, -3.2, Z1, Z1 + 2.2, 0xa9a59b, 0, { bottom: true }); addBox(b, X0 + .4, X1 - .4, y0, -3.45, Z1, Z1 + 1.8, tone(CONC, .9)); rail(b, [[X0 + .1, -3.2, Z1 + 2.1], [X1 - .1, -3.2, Z1 + 2.1]], { hex: 0x5c6468, gap: 2.8 });
    rail(b, [[X0 + .15, .05, Z0 + 5], [X0 + .15, .05, Z1 - .1], [X1 - .15, .05, Z1 - .1], [X1 - .15, .05, Z0 + 5]], { hex: 0x5c6468, gap: 2.8 });
    // Glazed ground drum set back under the hull.
    const drum = .56; for (let i = 0; i < N; i++) { const u = i * T / N, v = (i + 1) * T / N, m = (u + v) / 2, n = [Math.cos(m) * .5, 0, Math.sin(m)], on = i % 7 === 3 || i % 7 === 4; b.pushQuad(on ? GLOW : GLASS, at3(u, [drum, .35]), at3(v, [drum, .35]), at3(v, [drum, 3.6]), at3(u, [drum, 3.6]), on ? 0x6b7680 : WIN, n); b.pushQuad(0, at3(u, [drum + .006, .05]), at3(v, [drum + .006, .05]), at3(v, [drum + .006, .4]), at3(u, [drum + .006, .4]), DARK, n); const p = at3(u, [drum + .004, 0]); addBox(d, p[0] - .05, p[0] + .05, .35, 3.6, p[2] - .05, p[2] + .05, 0xb4babc); }
    // Hull: under shell, bright belt with a window ribbon, upper shell.
    const shell = (pts, hex, g = b, bucket = 0) => surface(g, (u, v) => { const n = pts.length - 1, t = Math.min(n - 1e-9, v * n), i = Math.floor(t), q = t - i; return at3(-u * T, [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q]); }, N, pts.length - 1, hex, bucket);
    shell([[.5, 3.45], [.76, 3.62], [.93, 4.15], [1, 4.75]], UNDER); shell([[1, 4.75], [1, 5.1]], HULL); shell([[1, 5.1], [.985, 5.16], [.972, 6.55], [.985, 6.62]], WIN);
    shell([[1.012, 6.6], [1, 7.05], [.93, 7.62], [.8, 8], [.74, 8.05]], HULL); shell([[.985, 6.6], [1.012, 6.6]], UNDER);
    for (let i = 0; i < N; i++) { const u = i * T / N, v = u + T / N, n = [Math.cos(u) * .5, 0, Math.sin(u)]; if (i % 2 === 0) { const q = oval(u, .99), w = .09; b.pushQuad(0, [q[0] + n[2] * w, 5.1, q[1] - n[0] * w], [q[0] - n[2] * w, 5.1, q[1] + n[0] * w], [q[0] - n[2] * w, 6.62, q[1] + n[0] * w], [q[0] + n[2] * w, 6.62, q[1] - n[0] * w], HULL, n); }
      if ([4, 5, 9, 12, 13, 22, 27, 28].includes(i)) b.pushQuad(GLOW, at3(u + .02, [.988, 5.2]), at3(v - .02, [.988, 5.2]), at3(v - .02, [.976, 6.5]), at3(u + .02, [.976, 6.5]), 0x7b868d, n);
      b.pushQuad(GLOW, at3(u, [1.003, 4.8]), at3(v, [1.003, 4.8]), at3(v, [1.003, 4.9]), at3(u, [1.003, 4.9]), 0xdfe6ea, n); // light line under the belt
      for (const [k0, a, k1, c] of [[1.003, 7.05, .934, 7.63], [.934, 7.63, .804, 8.01]]) { const s = .004; d.pushQuad(0, at3(u - s, [k0, a]), at3(u + s, [k0, a]), at3(u + s, [k1, c]), at3(u - s, [k1, c]), 0x8d9497, [n[0], 1, n[2]]); } }
    // Legs splayed like landing gear, standing on the terrace.
    for (const [x, z] of [[-9.5, 4.6], [-9.5, -4.6], [8.6, 3.9], [8.6, -3.9]]) { const s = Math.sign(z), t = Math.sign(x); addStrut(b, [x, .1, z + s * 1.2], [x - t * 1.6, 3.9, z - s * .9], .26, 0xb9bec0); addPolyFrustum(b, { cx: x, cz: z + s * 1.2, y0: 0, y1: .32, r0: .8, r1: .55, sides: 10, hex: DARK }); }
    // Roof terrace with rail, dome drum and dome, small stair house.
    const ring = []; for (let i = 0; i < N; i++) ring.push(oval(i * T / N, .745)); slab(b, ring, 8.04, 0x94826b); for (let x = -9; x < 11; x += .6) { const h = Math.sqrt(Math.max(0, 1 - (x / (x > 0 ? A : .86 * A) / .74) ** 2)) * B * .7; d.pushQuad(0, [x, 8.05, h], [x + .025, 8.05, h], [x + .025, 8.05, -h], [x, 8.05, -h], 0x5e4c3b, [0, 1, 0]); }
    rail(b, [...ring.filter((_, i) => i % 2 === 0), ring[0]].map(([x, z]) => [x * .97, 8.05, z * .97]), { hex: 0xd6dadb, gap: 9, bars: [.55, 1.05], h: 1 });
    lathe(b, -4.2, 0, [[3.45, 8], [3.45, 9.3], [3.6, 9.35], [3.6, 9.6], [3.2, 9.6]], HULL, { sides: 24 }); dome(L, -4.2, 0, 9.55, 3.2, 1.0, { hex: 0xd4d8d9, sides: 24, rows: 6, slit: .28 });
    addBox(b, .9, 3.1, 8, 10.3, -1.2, 1.2, HULL); addBox(b, .7, 3.4, 10.3, 10.46, -1.4, 1.4, DARK, 0, { bottom: true }); addBox(b, 3.1, 3.14, 8.08, 10.1, -.55, .55, WIN);
    for (const [x, z] of [[6.2, 1.7], [6.2, -1.7], [8.6, 0]]) { addStrut(b, [x, 8.05, z], [x, 9.15, z], .07, DARK); addStrut(b, [x - .3, 9.05, z], [x + .45, 9.5, z], .13, 0xe2e4e2); } bench(L, 5.1, 3, 8.05); bench(L, 5.1, -3, 8.05);
    // Boarding ramp from the car park in the north to the hull door.
    addBox(b, -1.6, 1.6, 0, 3.6, -5.2, -4.2, UNDER); { const z1 = -7.3, z0 = -15, y = 4.75, q = (x, z, yy) => [x, yy, z]; for (const [yy, s] of [[0, 1], [-.28, -1]]) b.pushQuad(0, q(-1.5, z1, y + yy), q(1.5, z1, y + yy), q(1.5, z0, 4.5 + yy), q(-1.5, z0, 4.5 + yy), s > 0 ? 0x9b9d9a : UNDER, [0, s, 0]); for (const s of [-1, 1]) { b.pushQuad(0, q(s * 1.5, z1, y - .28), q(s * 1.5, z1, y), q(s * 1.5, z0, 4.5), q(s * 1.5, z0, 4.22), HULL, [s, 0, 0]); rail(b, [[s * 1.42, y, z1], [s * 1.42, 4.5, z0]], { hex: 0xd6dadb, gap: 2 }); ribbon(b, [q(s * 1.52, z1, y - .1), q(s * 1.52, z0, 4.4)], .07, 0xdfe6ea, { bucket: GLOW }); addStrut(b, [s * 1.1, -1, -13.2], [s * 1.1, 4.3, -13.2], .13, 0xb9bec0); }
      addBox(b, -1.9, 1.9, 1, 4.5, -17, z0, CONC); addBox(b, -1.15, 1.15, 4.78, 6.85, -7.62, -6.6, HULL, 0, { bottom: true }); b.pushQuad(GLOW, [-.85, 4.85, -7.64], [.85, 4.85, -7.64], [.85, 6.65, -7.64], [-.85, 6.65, -7.64], 0x7f8a90, [0, 0, -1]); addBox(b, -1.5, 1.5, 6.85, 7.02, -8.4, -6.5, DARK, 0, { bottom: true }); addBox(d, -.03, .03, 4.85, 6.65, -7.7, -7.64, DARK); }
    lamp(L, -13.6, 6.4, 0, .9); lamp(L, 11.6, 6.4, 0, .9);
  });
  const c = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h }), o = []; for (let i = 0; i < 10; i++) o.push(at(F, oval(i * Math.PI / 5, .58)));
  return { L, plat: [{ pts: boxPts(F, -15, 13, -7.5, 7.5), h: .05 }, ramp(boxPts(F, -1.5, 1.5, -15, -7.6), at(F, [0, -7.3]), 4.75, at(F, [0, -15]), 4.5), { pts: boxPts(F, -1.9, 1.9, -17, -15), h: 4.5 }], coll: [{ pts: o, h: 12.5 }, c(-1.6, 1.6, -7.2, -4.2, 7)],
    poly: [[-16, 10.5], [-16, -8.5], [-3, -9], [-3, -17.5], [3, -17.5], [3, -9], [14, -8.5], [17.5, 0], [14, 10.5]].map(p => at(F, p)) };
}
