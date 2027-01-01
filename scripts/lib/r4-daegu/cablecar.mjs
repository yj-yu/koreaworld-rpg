// Lower station of the Palgongsan cable car with the first stretch of the line.
// Published: walls faced closely with stone, vivid yellow gondolas with clear windows, 1.2 km
// line, stations at 470 and 820 m (yeongnam.com 2026-02-14); 24 six-seat cars every 40 s
// (ktriptips.com/kor/tourspot/1626349, which also gives the position). Plan and height:
// OpenStreetMap footprint (ODbL). Line direction: from the station plan and the summit.
// Estimated: storeys, roofs, windows, terrace, wheel, two towers and their places, cabin shape.
// Frame of the house: x along the front, +z toward the car park.
import { createLeveled, addBox, addPolyFrustum, addStrut, lathe, ribbon, edge, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts, steps, tone, ramp } from './hanok.mjs';
import { faces, rubble, shedRoof, hipRoof, glazing, lamp, rail } from './site.mjs';

export const F = { x: -1.5, z: 1.3, ry: .046 };
const STONE = 0xa59b8b, ROOF = 0x6d5348, WOOD = 0x8a6547, YELLOW = 0xe0b21e, STEEL = 0x8f979a, DARK = 0x3c4042;
/** Rope path in the frame of the house: z, height. The last point is the second tower. */
export const ROPE = [[-15, 7.9], [-26.5, 8.6], [-53, 16.5], [-94, 29]], AX = -3.8, GA = 2.55;

/** Six-seat gondola hanging below the rope at y. */
function cabin(L, x, y, z) {
  place(L, { x, y: y - 4.1, z }, ({ b, d }) => {
    const ring = [[-.62, -.95], [.62, -.95], [.95, -.62], [.95, .62], [.62, .95], [-.62, .95], [-.95, .62], [-.95, -.62]];
    const lv = [[.82, 0], [1, .28], [1, .95], [.97, 1.75], [.8, 2.1]], hex = [YELLOW, YELLOW, 0x5d7078, YELLOW];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 8; i++) { const p = ring[i], q = ring[(i + 1) % 8], [r0, y0] = lv[k], [r1, y1] = lv[k + 1], c = i % 2 && k === 2 ? YELLOW : hex[k]; b.pushQuad(0, [p[0] * r0, y0, p[1] * r0], [q[0] * r0, y0, q[1] * r0], [q[0] * r1, y1, q[1] * r1], [p[0] * r1, y1, p[1] * r1], c, [p[0] + q[0], .1, p[1] + q[1]]); }
    for (const [yy, r, n] of [[2.1, .8, 1], [0, .82, -1]]) for (let i = 1; i < 7; i++) b.pushTri(0, [ring[0][0] * r, yy, ring[0][1] * r], [ring[i][0] * r, yy, ring[i][1] * r], [ring[i + 1][0] * r, yy, ring[i + 1][1] * r], n > 0 ? YELLOW : DARK, [0, n, 0]);
    addBox(d, -.98, -.9, .32, 1.72, -.02, .02, DARK); addBox(d, .9, .98, .32, 1.72, -.02, .02, DARK); for (const s of [-1, 1]) d.pushQuad(0, [-.6, .5, s * .975], [.6, .5, s * .975], [.6, .56, s * .975], [-.6, .56, s * .975], 0xf0ead8, [0, 0, s]);
    addStrut(b, [0, 2.05, 0], [0, 3.95, 0], .05, STEEL); addBox(b, -.1, .1, 3.9, 4.2, -.35, .35, DARK);
  });
}
/** Line tower: tapered tube, cross arm, wheel batteries, ladder. */
function tower({ b, d }, z, foot, top) {
  addBox(b, AX - 1.2, AX + 1.2, foot - 3, foot + .5, z - 1.2, z + 1.2, 0xa29c91); lathe(b, AX, z, [[.62, foot + .4], [.4, top + .2]], STEEL, { sides: 10 });
  addBox(b, AX - GA - .5, AX + GA + .5, top - .1, top + .35, z - .2, z + .2, STEEL, 0, { bottom: true }); addBox(d, AX - GA - .7, AX + GA + .7, top + .36, top + .4, z - .55, z + .55, 0x777d7f, 0, { bottom: true });
  for (const s of [-1, 1]) { const x = AX + s * GA; addBox(b, x - .1, x + .1, top - .34, top - .06, z - 1.5, z + 1.5, DARK, 0, { bottom: true }); for (let i = 0; i < 5; i++) { const w = z - 1.3 + i * .65; addPolyFrustum(d, { cx: x + .16, cz: w, y0: top - .42, y1: top - .06, r0: .16, r1: .16, sides: 6, hex: 0x2c2f30 }); } }
  for (const s of [-1, 1]) ribbon(d, [[AX + s * .2, foot + .5, z + .68], [AX + s * .2, top, z + .5]], .05, DARK, { across: [1, 0, 0] }); for (let y = foot + .9; y < top; y += .7) ribbon(d, [[AX - .2, y, z + .67 - .16 * (y - foot) / (top - foot)], [AX + .2, y, z + .67 - .16 * (y - foot) / (top - foot)]], .04, DARK);
}

export function cablecar() {
  const L = createLeveled({ flat: true, matte: { rough: .76, metal: .05 }, emissive: [1, .8, .5], seed: 43 });
  place(L, F, L => {
    const { b, d } = L, X = 11.9, Z = 11.2, Y1 = 3.9, Y2 = 7.6, fc = faces(-X, X, -Z, Z), lo = -5;
    // Main house: stone all round, storey band, window bands with timber frames.
    fc.forEach((e, i) => {
      rubble(L, e, { y0: 0, y1: Y2 + .1, course: .62, len: 1.05, hex: STONE, seed: 30 + i }); e.quad(b, 0, e.len, lo, 0, .06, tone(STONE, .8)); e.bar(b, 0, e.len, Y1 - .18, Y1 + .1, 0, .12, 0xc2bbab);
      const n = i % 2 ? 6 : 7, w = e.len / n;
      for (let k = 0; k < n; k++) { const m = (k + .5) * w; if (i === 0 && k > 1 && k < 5) continue;
        for (const [u, v, up] of [[1, 3, 0], [Y1 + .95, Y2 - .55, 1]]) { if ((i === 2 && k < 5) || (i === 1 && k > 1 && !up)) continue; // the slope covers these
          e.bar(b, m - 1.12, m + 1.12, u - .16, u, 0, .16, 0xc9c2b2); e.bar(b, m - 1.12, m + 1.12, v, v + .24, 0, .1, WOOD); glazing(L, e, { s0: m - 1, s1: m + 1, y0: u, y1: v, n: 2, o: .025, frame: 0x5b4632, lit: j => (k * 5 + i * 3 + up * 2 + j) % 5 === 0 }); } }
    });
    // Entrance: three glazed bays under a deep terrace, wide stone steps.
    const f = fc[0], w = f.len / 7; glazing(L, f, { s0: 2 * w + .3, s1: 5 * w - .3, y0: .02, y1: 3.2, n: 7, o: .04, frame: 0x5b4632, lit: j => j > 0 && j < 6 && j % 2 === 1, rows: [.75] }); glazing(L, f, { s0: 2 * w + .3, s1: 5 * w - .3, y0: Y1 + .15, y1: Y2 - .45, n: 7, o: .04, frame: 0x5b4632, lit: j => j === 2 || j === 5, rows: [.3] });
    addBox(b, -9, 9, Y1 - .32, Y1 - .02, Z + .13, Z + 3.4, 0xb3ab9c, 0, { bottom: true }); for (const x of [-8.6, -4.4, 4.4, 8.6]) { addBox(b, x - .32, x + .32, -5, Y1 - .3, Z + 2.6, Z + 3.24, STONE); const e = edge([x - .32, Z + 3.24], [x + .32, Z + 3.24], -1); for (let y = 0; y < 3.3; y += .5) e.quad(d, 0, .64, y, y + .03, .01, 0x77716a); }
    rail(b, [[-8.9, Y1, Z + .3], [-8.9, Y1, Z + 3.3], [8.9, Y1, Z + 3.3], [8.9, Y1, Z + .3]], { hex: WOOD, gap: 1.5, bars: [.35, .68, 1], r: .04 });
    for (const x of [-6, 0, 6]) b.pushQuad(GLOW, [x - .2, Y1 - .33, Z + 1.6], [x + .2, Y1 - .33, Z + 1.6], [x + .2, Y1 - .33, Z + 2], [x - .2, Y1 - .33, Z + 2], 0xf0e2c0, [0, -1, 0]);
    addBox(b, -9, 9, -5, -.02, Z, Z + 3.4, 0xaaa294); steps(b, -4, 4, Z + 3.4, Z + 5.6, -1.6, -.02, 6, 0xb0a899); addBox(b, -3.4, 3.4, Y1 - .3, Y1 + .55, Z + 3.4, Z + 3.5, 0x54473a, 0, { bottom: true }); d.pushQuad(0, [-3.25, Y1 - .18, Z + 3.51], [3.25, Y1 - .18, Z + 3.51], [3.25, Y1 + .43, Z + 3.51], [-3.25, Y1 + .43, Z + 3.51], 0xcfc4a6, [0, 0, 1]);
    // Roof with a timber cross gable over the entrance.
    hipRoof(L, { X: X + 1.1, Z: Z + 1.1, y: Y2, h: 4, wx: X, wz: Z, hex: ROOF });
    { const G = 5.2, zg = Z + 1.35, y0 = Y2 - .05, y1 = Y2 + 3.55, zb = 2.6; for (const s of [-1, 1]) { const N = [s * 3.6, G, 0]; b.pushQuad(0, [s * G, y0 + .2, zg], [s * G, y0 + .2, zb + 8], [0, y1 + .2, zb - .8], [0, y1 + .2, zg], ROOF, N); b.pushQuad(0, [s * G, y0, zg], [0, y1, zg], [0, y1 + .2, zg], [s * G, y0 + .2, zg], tone(ROOF, .6), [0, 0, 1]); b.pushQuad(0, [s * G, y0, zg], [0, y1, zg], [0, y1, Z], [s * G, y0, Z], 0x8a6f55, N.map(v => -v)); }
      b.pushTri(0, [-G + .3, y0, Z + .15], [G - .3, y0, Z + .15], [0, y1 - .15, Z + .15], WOOD, [0, 0, 1]); for (let x = -4.6; x <= 4.6; x += .55) d.pushQuad(0, [x - .015, y0, Z + .165], [x + .015, y0, Z + .165], [x + .015, y0 + (y1 - y0 - .1) * (1 - Math.abs(x) / G), Z + .165], [x - .015, y0 + (y1 - y0 - .1) * (1 - Math.abs(x) / G), Z + .165], tone(WOOD, .7), [0, 0, 1]);
      b.pushQuad(0, [-1.1, y0 + .7, Z + .18], [1.1, y0 + .7, Z + .18], [1.1, y0 + 1.9, Z + .18], [-1.1, y0 + 1.9, Z + .18], 0x50646e, [0, 0, 1]); for (const x of [-1.1, 0, 1.1]) addBox(b, x - .05, x + .05, y0 + .65, y0 + 1.95, Z + .16, Z + .26, 0xc9c2b2); }
    // Chimney.
    addBox(b, 6.6, 7.8, 9.5, 12.4, -3.6, -2.6, tone(STONE, .95)); addBox(b, 6.45, 7.95, 12.4, 12.6, -3.75, -2.45, 0xc2bbab);
    // Lower west bay, flat roof.
    { const e = faces(-15.5, -X, -9.4, 2.2); [e[0], e[2], e[3]].forEach((q, i) => { rubble(L, q, { y0: -1, y1: 6, course: .62, len: 1.05, hex: STONE, seed: 50 + i }); q.quad(b, 0, q.len, -6, -1, .06, tone(STONE, .8)); q.bar(b, 0, q.len, 6, 6.3, -.3, .12, 0xc2bbab); if (i === 2) for (const m of [2.2, 5.8, 9.4]) for (const u of [.8, 3.6]) glazing(L, q, { s0: m - .8, s1: m + .8, y0: u, y1: u + 1.6, n: 2, o: .025, frame: 0x5b4632, lit: j => m > 9 && !j && u > 2 }); }); b.pushQuad(0, [-15.5, 6.05, -9.4], [-X, 6.05, -9.4], [-X, 6.05, 2.2], [-15.5, 6.05, 2.2], 0x8d887e, [0, 1, 0]); }
    // Boarding hall: stone base, open steel shed over the platform, open to the line.
    const P = 3.7, z0 = -Z, zm = -18.4, ze = -26.5, xl = -11, xr = 3.4;
    for (const [e, i] of [[edge([xl, zm], [xl, z0], -1), 1], [edge([xr, z0], [xr, zm], -1), 2], [edge([-8.1, zm], [xl, zm], -1), 3], [edge([xr, zm], [.5, zm], -1), 4], [edge([-8.1, ze], [-8.1, zm], -1), 5], [edge([.5, zm], [.5, ze], -1), 6], [edge([.5, ze], [-8.1, ze], -1), 7]]) { e.quad(b, 0, e.len, -4, 1, .05, tone(STONE, .8)); rubble(L, e, { y0: 1, y1: P + (i < 5 ? 1 : 0), course: .62, len: 1.05, hex: STONE, seed: 60 + i }); if (i < 3) glazing(L, e, { s0: .1, s1: e.len - .1, y0: P + 1, y1: 7.3, n: 4, o: 0, lit: j => j === 1, rows: [.5] }); }
    b.pushQuad(0, [xl, P, zm], [xr, P, zm], [xr, P, z0], [xl, P, z0], 0x99958b, [0, 1, 0]); b.pushQuad(0, [-8.1, P, ze], [.5, P, ze], [.5, P, zm], [-8.1, P, zm], 0x99958b, [0, 1, 0]);
    for (const x of [-7.9, .3]) for (const z of [-26.2, -22.4, -18.6]) addBox(b, x - .14, x + .14, P, 9.4, z - .14, z + .14, STEEL); for (const x of [xl + .15, xr - .15]) addBox(b, x - .14, x + .14, P, 9.2, zm + .1, zm + .38, STEEL);
    rail(d, [[-7.95, P, ze + .2], [-7.95, P, zm]], { hex: YELLOW }); rail(d, [[.35, P, ze + .2], [.35, P, zm]], { hex: YELLOW });
    // Shed roof turned so its ridge follows the line.
    place(L, { x: AX, z: 0, ry: Math.PI / 2 }, L => shedRoof(L, { x0: 9.9, x1: 27.6, z0: -7.9, z1: 7.9, y0: 9.1, yr: 10.9, hex: ROOF, under: 0x9aa09f, seam: 1.1 }));
    for (const z of [-26.2, -22.4, -18.6]) addBox(b, -7.9, .3, 9.05, 9.3, z - .1, z + .1, STEEL, 0, { bottom: true });
    b.pushTri(0, [AX - 7.7, 9.15, -27.3], [AX + 7.7, 9.15, -27.3], [AX, 10.9, -27.3], 0xb7b9b4, [0, 0, -1]); d.pushQuad(0, [AX - 2.4, 9.35, -27.32], [AX + 2.4, 9.35, -27.32], [AX + 2.4, 9.9, -27.32], [AX - 2.4, 9.9, -27.32], YELLOW, [0, 0, -1]);
    // Drive wheel, housing, ropes, cars.
    lathe(b, AX, ROPE[0][0], [[GA - .35, 7.78], [GA, 7.84], [GA, 7.98], [GA - .35, 8.04]], 0xb08a2a, { sides: 20 }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; addStrut(d, [AX, 7.91, ROPE[0][0]], [AX + Math.cos(a) * GA * .9, 7.91, ROPE[0][0] + Math.sin(a) * GA * .9], .08, 0xb08a2a); }
    addPolyFrustum(b, { cx: AX, cz: ROPE[0][0], y0: P, y1: 8.5, r0: .45, r1: .4, sides: 8, hex: 0x5f7d6a }); addBox(b, AX - .9, AX + .9, 8.2, 9.3, ROPE[0][0] - 1.4, ROPE[0][0] + 1.4, 0x5f7d6a, 0, { bottom: true });
    const rope = (z, s) => { let i = 0; while (i < ROPE.length - 2 && z < ROPE[i + 1][0]) i++; const [a, c] = [ROPE[i], ROPE[i + 1]], t = (z - a[0]) / (c[0] - a[0]); return a[1] + (c[1] - a[1]) * t - (i ? 1.1 : 0) * 4 * t * (1 - t); };
    for (const s of [-1, 1]) { const pts = [], q = []; for (let i = 0; i <= 12; i++) { const z = -15 - 79 * i / 12; pts.push([AX + s * GA, rope(z), z]); } ribbon(b, pts, .09, 0x4a4d4f); ribbon(b, pts, .09, 0x4a4d4f, { across: [1, 0, 0] }); }
    tower(L, -53, 5.8, 16.6); tower(L, -94, 16.1, 29.1);
    for (const [z, s] of [[-20.5, 1], [-23.6, -1], [-44, 1], [-68, -1], [-84, 1]]) cabin(L, AX + s * GA, rope(z), z);
    lamp(L, -6.4, 15.6, -1.8, 4); lamp(L, 6.4, 15.6, -1, 4);
  });
  const c = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h });
  const plat = [{ pts: boxPts(F, -9, 9, 11.2, 14.6), h: 0 }, ramp(boxPts(F, -4, 4, 14.6, 16.8), at(F, [0, 14.6]), 0, at(F, [0, 16.8]), -1.6)];
  return { L, plat, coll: [c(-11.9, 11.9, -11.2, 11.3, 11), c(-15.5, -11.9, -9.4, 2.2, 6.3), c(-11, 3.4, -18.4, -11.2, 10), c(-8.1, .5, -26.5, -18.4, 10), c(-8.9, -8.3, 13.8, 14.5, 4), c(8.3, 8.9, 13.8, 14.5, 4), c(AX - 1.2, AX + 1.2, -54.2, -51.8, 17), c(AX - 1.2, AX + 1.2, -95.2, -92.8, 30)],
    poly: [[-16.5, 4], [-16.5, -10.5], [-12, -19.5], [-9.5, -28], [-8.5, -96.5], [1, -96.5], [2, -28], [5, -19.5], [13, -12.4], [13, 14.6], [7, 17], [-7, 17], [-13, 14.6]].map(p => at(F, p)) };
}
