// Gyeongbuk provincial office, plan read from an aerial view: a hall under one great
// tiled roof in front of a flat roofed block around a court, two tiled forward wings
// and a tiled cloister gate that closes the front lawn. Heights are estimated.
import { createLeveled, addBox, addPolyFrustum, slab, ringArea, edge, GLOW, GLASS } from '../leveled-kit.mjs';
import { C, place, giwaRoof, outEdges, masonry, steps, tone } from './hanok.mjs';
import { facade } from './facade.mjs';

export const SPEC = { ry: -.0914 };
export const HALL = { x: 40.5, z: 16.5, eave: 27.6, h: 9.6 };
export const WINGS = [{ x0: -61, x1: -42.3, z0: 0, z1: 37.4 }, { x0: 50.2, x1: 70.4, z0: -.4, z1: 37.2 }].map(w => ({ ...w, eave: 19, h: 6.2 }));
// Flat roofed parts: ring, height. The first one closes three sides of the court.
export const FLATS = [
  { h: 21.6, ring: [[-57, -69], [80, -69], [80, -20], [47.5, -20], [47.5, -50], [-31, -50], [-31, -17], [-40.5, -17], [-40.5, -20], [-57, -20]] },
  { h: 13.6, ring: [[72.8, -20], [80, -20], [80, 37.4], [72.8, 37.4]] },
  { h: 13.6, ring: [[-40, 16.5], [-27, 16.5], [-27, 37.4], [-40, 37.4]] },
  { h: 9.6, ring: [[-57, -20], [-52, -20], [-52, 0], [-57, 0]] },
];
export const GATE = { z: 94, y: -3.2, x0: -22, x1: 49 };
const STONE = 0xc8c2b4, base = 0xa29d93, wood = 0x8a6c50, green = 0x5b7568;

function frieze({ b, d }, e, top) {
  e.quad(b, 0, e.len, top - 1.5, top, .02, 0xb7a58a); e.bar(b, 0, e.len, top - 1.55, top - 1.25, 0, .3, wood); e.bar(b, 0, e.len, top - .35, top, 0, .35, green);
  const k = Math.round(e.len / 3.6); for (let j = 0; j <= k; j++) { const s = e.len * j / k; e.quad(b, Math.max(0, s - .28), Math.min(e.len, s + .28), top - 1.25, top - .35, .1, wood); if (j % 2) e.bar(d, Math.max(0, s - .5), Math.min(e.len, s + .5), top - .75, top - .35, .2, .9, green); }
}
const foot = ({ b }, e, y0 = -5) => { e.quad(b, 0, e.len, y0, 1.2, .1, base); b.pushQuad(0, e.p(0, 1.2, 0), e.p(0, 1.2, .1), e.p(e.len, 1.2, .1), e.p(e.len, 1.2, 0), base, [0, 1, 0]); };

export function provinceOffice() {
  const L = createLeveled({ matte: { rough: .76, metal: 0 }, glass: { rough: .2, metal: .4 }, emissive: [1, .82, .55], seed: 8 });
  const eaves = { flat: true, vo: .7, rafterR: .2, soffit: 0x8f7b62, rafter: 0x6d5540, gable: 0xbcb3a1 };
  place(L, SPEC, L => {
    const { b, d } = L;
    // Flat blocks with roof gardens behind the parapet.
    FLATS.forEach(({ h, ring }, n) => {
      const out = ringArea(ring) > 0 ? 1 : -1, floors = Math.round((h - 2) / 3.9);
      ring.forEach((p, i) => {
        const e = edge(p, ring[(i + 1) % ring.length], out); if (e.len < 4 && n < 1) { e.quad(b, 0, e.len, -5, h, 0, STONE); return; }
        if (n === 0 && (i === 6 || i === 7)) { e.quad(b, 0, e.len, -5, h, 0, STONE); return; }
        if (n === 1 && i === 0 || n === 2 && i === 0 || n === 3 && i !== 3) return;
        foot(L, e); facade(L, e, { y0: 1.2, y1: h - 1.1, floors, bay: n ? 3.4 : 4.4, wall: STONE, pier: .95, band: 1.25, seed: 61 + n * 11 + i, lit: .08, pierOut: .14 });
        e.quad(b, 0, e.len, h - 1.1, h, .2, tone(STONE, 1.03));
        const m = Math.round(e.len / 3.4); for (let k = 0; k < m; k++) { const s = (k + .5) * e.len / m; e.bar(d, s - .3, s + .3, h - .55, h, .2, 1.3, tone(STONE, .96)); }
      });
      slab(b, ring, h - .9, n ? 0xb4ada0 : 0xaaa396);
    });
    // Planting beds, paths and plant rooms on the ring roof.
    const bed = (x0, x1, z0, z1, c) => addBox(b, x0, x1, 20.7, 21.15, z0, z1, c);
    bed(-53, -42, -45, -30, 0x7f7a50); bed(-54, -30, -66, -62, 0x8a7a52); bed(20, 60, -67, -63.5, 0x8a6b48); bed(62, 76, -58, -44, 0x787a4e); bed(64, 77, -40, -26, 0x80724a); bed(50, 57, -44, -25, 0x9a9484);
    addBox(b, -6, 14, 20.7, 24.4, -64, -55, 0xb7b1a5); addBox(b, 71, 78, 20.7, 23.6, -67, -61, 0xc9c5bb); addBox(b, -56, -48, 20.7, 23.6, -67, -55, 0xc9c5bb);
    // Court floor with a low glazed hall.
    b.pushQuad(0, [-31, .3, -50], [-31, .3, -16], [47.5, .3, -16], [47.5, .3, -50], 0x8d877b); addBox(b, 21, 28, .3, 6, -44, -34, 0x9aa0a0);
    addBox(b, -31, 47.5, .3, 4.6, -20.5, -16.5, 0xa7a093);

    // Great hall. Tall round columns stand before the glazed middle of the front.
    const top = HALL.eave - 1.2, mid = 21.6;
    outEdges(-HALL.x, HALL.x, -HALL.z, HALL.z).forEach((e, i) => {
      const front = i === 0; foot(L, e);
      if (front) {
        const s0 = e.len / 2 - mid, s1 = e.len / 2 + mid;
        for (const [a, t] of [[0, s0], [s1, e.len]]) facade(L, e, { s0: a, s1: t, y0: 1.2, y1: top - 1.5, floors: 6, bay: 3.7, wall: STONE, pier: 1, band: 1.2, seed: 5 + a, lit: .1, pierOut: .16 });
        e.quad(b, s0, s1, .2, top - 1.5, -3.2, 0x4d5e66, GLASS);
        for (const s of [s0, s1]) b.pushQuad(0, e.p(s, .2, 0), e.p(s, top - 1.5, 0), e.p(s, top - 1.5, -3.2), e.p(s, .2, -3.2), STONE);
        b.pushQuad(0, e.p(s0, top - 1.5, 0), e.p(s1, top - 1.5, 0), e.p(s1, top - 1.5, -3.2), e.p(s0, top - 1.5, -3.2), 0x8f7b62, [0, -1, 0]);
        const n = 16; for (let k = 0; k <= n; k++) e.bar(k % 2 ? d : b, s0 + (s1 - s0) * k / n - .1, s0 + (s1 - s0) * k / n + .1, .2, top - 1.5, -3.2, -2.95, 0x6f6a62);
        for (let f = 1; f < 6; f++) e.bar(b, s0, s1, .2 + f * 4.1, .75 + f * 4.1, -3.2, -2.8, f % 2 ? 0xb3ab9b : 0x8a8375);
        for (let k = 5; k < 11; k++) e.quad(b, s0 + (s1 - s0) * k / n + .2, s0 + (s1 - s0) * (k + 1) / n - .2, .3, 3.9, -3.18, 0xf1d9a4, GLOW);
        for (let k = 0; k <= 8; k++) { const [x, , z] = e.p(s0 + (s1 - s0) * k / 8, 0, -.2); addPolyFrustum(b, { cx: x, cz: z, y0: -5, y1: 1.1, r0: 1.05, r1: .95, sides: 8, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: z, y0: 1.1, y1: top - 1.5, r0: .72, r1: .64, sides: 12, hex: 0xbdb6a8, capTop: false }); }
      } else {
        // Behind the ring roofs only the upper floors show.
        const y0 = i === 2 ? 4.6 : 1.2; facade(L, e, { y0, y1: top - 1.5, floors: i === 2 ? 5 : 6, bay: i === 2 ? 4.4 : 3.7, wall: STONE, pier: 1, band: 1.2, seed: 9 + i, lit: .08, pierOut: .16 });
      }
      frieze(L, e, top);
    });
    giwaRoof(L, { ...eaves, X: 44, Z: 20, y: HALL.eave, h: HALL.h, g: .44, lift: 1.1, ridgeLift: .6, wx: HALL.x, wz: HALL.z, nu: 8, gap: 1.9, ribW: .26, rafters: 3, ridgeH: 1.05, ridgeW: .8, ornament: 1.6 });
    addBox(b, -4, 4, top - 3.3, top - 1.7, HALL.z + .75, HALL.z + .9, 0x39342e);

    // Forward wings with their ridge along the depth.
    for (const w of WINGS) {
      const t = w.eave - 1.1, cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2, X = (w.z1 - w.z0) / 2, Z = (w.x1 - w.x0) / 2;
      outEdges(w.x0, w.x1, w.z0, w.z1).forEach((e, i) => { foot(L, e, -7); facade(L, e, { y0: 1.2, y1: t - 1.5, floors: 4, bay: 3.5, wall: STONE, pier: .95, band: 1.2, seed: 31 + i + w.x1, lit: .1, pierOut: .14 }); frieze(L, e, t); });
      place(L, { x: cx, z: cz, ry: Math.PI / 2 }, L => giwaRoof(L, { ...eaves, X: X + 2.1, Z: Z + 2.1, y: w.eave, h: w.h, g: .46, lift: .8, ridgeLift: .4, wx: X, wz: Z, nu: 6, gap: 1.9, ribW: .26, rafters: 3.2, ridgeH: .85, ridgeW: .65, ornament: .9 }));
    }
    // Entrance terrace and steps.
    outEdges(-26, 26, 14, 25).forEach((e, i) => { if (i !== 2) masonry(b, e, { y0: -6, y1: .18, course: 2.2, len: 6, hex: base, seed: 20 + i }); });
    b.pushQuad(0, [-26, .19, 13], [-26, .19, 25], [26, .19, 25], [26, .19, 13], 0xb2ada2); steps(b, -20, 20, 25, 27.8, -1.2, .18, 8, 0xaaa59a);

    // Cloister gate at the foot of the lawn, open on both faces, raised in the middle.
    place(L, { y: GATE.y }, L => {
      const roof = { kind: 'matbae', ridgeLift: .1, flat: true, rafters: 2.3, rafterR: .12, soffit: 0x8f7b62, rafter: 0x6d5540, ribW: .18, gap: 1.2 };
      const run = (len, y, half, f, hi) => place(L, f, L => {
        const n = Math.round(len / 5.2);
        for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const x = -len / 2 + .5 + (len - 1) * i / n, z = s * half; addBox(d, x - .42, x + .42, -3, .5, z - .42, z + .42, C.granite); addPolyFrustum(b, { cx: x, cz: z, y0: -3, y1: y - .7, r0: .3, r1: .27, sides: 6, hex: 0x79584a, capTop: false }); }
        for (const s of [-1, 1]) addBox(b, -len / 2, len / 2, y - .75, y - .2, s * half - .2, s * half + .2, wood, 0, { bottom: true });
        for (let i = 1; i < n; i += 3) { const x = -len / 2 + len * (i + .5) / n; addBox(b, x - .2, x + .2, y - .5, y - .1, -.2, .2, 0xf1d9a4, GLOW, { bottom: true, top: false }); }
        giwaRoof(L, { ...roof, X: len / 2 + (hi ? 1.6 : .3), Z: half + 1.7, y, h: hi ? 3.1 : 2.6, lift: hi ? .4 : .05, wx: len / 2, wz: half, nu: hi ? 4 : 2, ridgeH: .5, ridgeW: .4, ornament: hi ? .6 : 0 });
      });
      const { x0, x1, z } = GATE, m = (x0 + x1) / 2;
      run(m - 11 - x0, 6, 2.6, { x: (x0 + m - 11) / 2, z }); run(x1 - m - 11, 6, 2.6, { x: (x1 + m + 11) / 2, z }); run(21.4, 8.2, 3.4, { x: m, z }, true);
      for (const x of [x0 + 2.6, x1 - 2.6]) run(12, 6, 2.6, { x, z: z - 8.6, ry: Math.PI / 2 });
      // Patterned brick flower walls between the columns.
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = m + s * (14.6 + i * 5.6), p = a - 2, q = a + 2; addBox(b, p, q, -2.6, .7, z - .3, z + .3, base); addBox(b, p, q, .7, 2.5, z - .22, z + .22, 0xa9745a); addBox(b, p - .12, q + .12, 2.5, 2.75, z - .4, z + .4, C.tile);
        for (const f of [-1, 1]) for (let k = 0; k < 4; k++) { const x = p + .5 + k; d.pushQuad(0, [x - .3, 1.58, z + f * .24], [x, 1.3, z + f * .24], [x + .3, 1.58, z + f * .24], [x, 1.86, z + f * .24], 0xd0c4ab); } }
    });
  });
  return { L };
}
