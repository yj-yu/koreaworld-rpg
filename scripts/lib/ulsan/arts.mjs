// Ulsan Culture and Arts Center. 1,484 and 472 seat halls and central steps (ko.wikipedia). Read off
// an aerial view (viewed only): the big hall to the north, the middle block with a green terrace,
// roof lights under slatted beams, the stage house with its sloping side roof, the small hall to
// the south, slatted light courts on the east side and the round open air stage in the north-east.
// Estimated: heights, openings, stone joints, steps, colours of the walls.
import { slab, walls, edge, tube, ribbon, ringWall, prism, grow, circle, roof, panels as sheet, curtain, punched as holes, plant, shade, frame, rect, GLASS, GLOW } from '../r7-a8/blocks.mjs';

const G1 = 0xc6bfb1, G2 = 0xa9a194, WHITE = 0xd5d2c9, ROOF = 0xcfcbc1, GL = 0x486577, DARK = 0x6f716d, GREEN = 0x3f7f62, BLUE = 0x4a6f8e, SLAT = 0x9a988f;
const p = (x, y) => [.1295 * x - 65, .1295 * y - 84.6], R = (...a) => a.map(q => p(...q));
export const PARTS = {
  hallN: [R([25, 175], [125, 135], [145, 170], [320, 252], [400, 240], [435, 320], [250, 400], [140, 490]), 21],
  upper: [R([126, 132], [310, 65], [365, 243], [321, 250], [146, 167]), 18.6],
  northE: [R([312, 65], [490, 28], [515, 122], [560, 400], [310, 470], [252, 402], [434, 321], [401, 241], [366, 242]), 9],
  base: [R([262, 525], [600, 408], [625, 445], [820, 345], [950, 300], [1060, 592], [1100, 582], [1143, 730], [965, 800], [1050, 1030], [725, 1150], [460, 1235], [390, 1000], [398, 920]), 8.4],
  terrace: [R([264, 526], [600, 410], [612, 478], [382, 552], [466, 826], [560, 800], [568, 860], [398, 916]), 12],
  lights: [R([382, 552], [612, 478], [690, 722], [466, 826]), 13.6],
  stage: [R([612, 478], [770, 440], [836, 655], [690, 714]), 25],
  box2: [R([852, 456], [985, 406], [1045, 580], [912, 630]), 17],
  east: [R([922, 636], [1100, 582], [1143, 730], [962, 796]), 14.4],
  mid: [R([692, 716], [925, 640], [940, 745], [760, 800], [568, 858], [560, 802]), 12.6],
  hallS: [R([385, 1000], [610, 925], [680, 1095], [730, 1085], [725, 1150], [460, 1235]), 18],
  stageS: [R([720, 870], [850, 815], [915, 985], [756, 1060]), 16.4],
};

const panels = (L, e, a, h, o = {}) => sheet(L, e, a, h, { ...o, w: (o.w ?? 6) * 1.9, h: (o.h ?? 4) * 1.7 });
const punched = (L, e, a, h, rows, o) => holes(L, e, a, h, rows, { ...o, bay: o.bay * 1.15, w: 12, h: 5.6 });

export function arts(L) {
  const { b, d } = L, Q = PARTS;
  const body = (k, y0, o = {}) => { const [r, h] = Q[k]; walls(r, (e, i) => { if (o.skip?.(i)) return; if (o.face?.(e, i, y0, h)) return; if (e.len < 4) return panels(L, e, y0, h, { hex: o.hex ?? G1, w: 3, h: 3, foot: y0 < 1 }); panels(L, e, y0, h, { hex: o.hex ?? G1, w: o.w ?? 6, h: 3.4, foot: y0 < 1 }); if (h - y0 > 6 && e.len > 9) e.bar(b, 0, e.len, h - 1, h, 0, .25, WHITE); }); roof(L, r, h, { h: .8, cap: WHITE, hex: o.roof ?? ROOF }); };
  for (const k of ['hallN', 'northE', 'base']) ringWall(b, grow(Q[k][0], .25), -4, .4, G2);
  // Big hall: blank stone with tall slots on the street side, wide window rows elsewhere.
  body('hallN', .4, { w: 7, face: (e, i, a, h) => { if (i === 7) { panels(L, e, a, h, { hex: G1, w: 5, h: 3.4 }); const n = Math.floor(e.len / 5); for (let k = 0; k < n; k++) { const s = (k + .5) * e.len / n; e.quad(b, s - .8, s + .8, 2, h - 3, .04, k % 3 === 1 ? 0xaaa48f : GL, k % 3 === 1 ? GLOW : GLASS); e.bar(b, s - 1.05, s - .8, 1.6, h - 2.6, 0, .4, WHITE); e.bar(b, s + .8, s + 1.05, 1.6, h - 2.6, 0, .4, WHITE); for (let y = 4; y < h - 3; y += 2.4) e.quad(d, s - .8, s + .8, y, y + .1, .08, 0xaab0b1); } e.bar(b, 0, e.len, h - 1, h, 0, .3, WHITE); return true; } return false; } });
  body('upper', .4, { skip: i => i === 3 || i === 4, w: 7 }); { const F = frame(...p(262, 150), -.4); prism(b, rect(F, -3.4, 3.4, -2.6, 2.6), 18.6, 21.4, WHITE); prism(b, rect(F, -2, 5, -5.6, -2.8), 18.6, 20.4, SLAT); plant(L, F, 7, 4, 3, 2.4, 18.6, 1.8); }
  body('northE', .4, { roof: 0x9a9a93, skip: i => i > 4, face: (e, i, a, h) => { punched(L, e, a, h, [[1.6, 3.6], [5.4, 7.4]], { hex: G1, bay: 5, win: 2.6, glass: GL }); return true; } }); { const r = R([388, 62], [486, 36], [508, 112], [414, 140]); prism(b, r, 9, 12.4, WHITE); } for (let k = 0; k < 8; k++) { const [x, z] = p(345 + (k % 4) * 12, 128 + (k >> 2) * 40 + (k % 4) * 3); prism(d, circle(x, z, .5, 6), 9, 10, SLAT); }
  // Common base with foyer glass to the street, windows round the back.
  body('base', .4, { face: (e, i, a, h) => { if (i === 13) { curtain(L, e, a, h, { floors: 2, bay: 4.4, band: .9, pier: .8, out: .6, hex: G1, glass: GL, lit: .4, fine: 3 }); return true; } if (i === 11 || i === 12) return false; punched(L, e, a, h, [[1.4, 3.4], [5, 7]], { hex: G1, bay: 4.6, win: 2.2, glass: GL, h: 2.7 }); return true; } });
  // Terrace block: columns along the front, green roof, rail.
  body('terrace', 8.4, { roof: GREEN, skip: i => i > 1 && i < 6, face: (e, i) => { if (i !== 7) return false; e.quad(b, 0, e.len, 8.4, 12, 0, GL, GLASS); for (let s = .6; s < e.len; s += 4.4) e.bar(b, s - .4, s + .4, 8.4, 12, 0, .6, G1); e.bar(b, 0, e.len, 10.9, 12, 0, .7, WHITE); return true; } });
  // Roof lights: blue sloped glass with three slatted beams across.
  { const [r, h] = Q.lights, m = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t), W = t => m(r[0], r[3], t), E = t => m(r[1], r[2], t); ringWall(b, r, 12, h, WHITE); slab(b, r, h - .1, G2); parapetBar(r, h);
    for (const [a, c] of [[.27, .43], [.6, .74]]) { const q = [W(a), E(a), E(c), W(c)]; b.pushQuad(GLASS, [q[0][0], h + .5, q[0][1]], [q[1][0], h + .5, q[1][1]], [q[2][0], h + .1, q[2][1]], [q[3][0], h + .1, q[3][1]], BLUE, [0, 1, 0]); }
    for (const t0 of [.03, .44, .76]) for (let k = 0; k < 7; k++) { const t = t0 + k * .033, [a, c] = [W(t), E(t)]; ribbon(b, [[a[0], h + .75, a[1]], [c[0], h + .75, c[1]]], .55, k % 2 ? SLAT : shade(SLAT, .85), { across: [0, .9, .42] }); }
    for (const t0 of [.03, .44, .76]) for (let k = 0; k < 9; k++) { const u = (k + .5) / 9, a = m(W(t0 - .01), E(t0 - .01), u), c = m(W(t0 + .21), E(t0 + .21), u); ribbon(k % 4 ? d : b, [[a[0], h + 1.05, a[1]], [c[0], h + 1.05, c[1]]], .2, WHITE, { across: [1, 0, 0] }); } }
  function parapetBar(r, h) { walls(r, e => e.bar(b, 0, e.len, h - .1, h + .9, -.4, 0, WHITE)); }
  // Stage house and its sloping side roof.
  body('stage', 8.4, { w: 5, hex: WHITE }); { const q = R([770, 440], [848, 446], [928, 640], [836, 655]), hs = [25, 15.6, 15.6, 25]; b.pushQuad(0, ...q.map((v, i) => [v[0], hs[i], v[1]]), DARK, [0, 1, 0]); b.pushQuad(0, [q[0][0], 8.4, q[0][1]], [q[0][0], 25, q[0][1]], [q[1][0], 15.6, q[1][1]], [q[1][0], 8.4, q[1][1]], G1); b.pushQuad(0, [q[3][0], 8.4, q[3][1]], [q[3][0], 25, q[3][1]], [q[2][0], 15.6, q[2][1]], [q[2][0], 8.4, q[2][1]], WHITE); for (let k = 1; k < 12; k++) { const t = k / 12, a = [0, 1].map(i => q[0][i] + (q[3][i] - q[0][i]) * t), c = [0, 1].map(i => q[1][i] + (q[2][i] - q[1][i]) * t); ribbon(d, [[a[0], 25.05, a[1]], [c[0], 15.65, c[1]]], .1, SLAT, { across: [.3, 0, .95] }); }
    const F = frame(...p(745, 555), -.32); prism(b, rect(F, -2, 2, -3, 3), 25, 27, 0x8b8c86); plant(L, F, 5, 5, 2.4, 2, 25, 1.6); plant(L, F, -5, -6, 2.4, 2, 25, 1.6); }
  body('box2', 8.4, { w: 5 }); { const F = frame(...p(925, 505), -.36); prism(b, rect(F, -3, 2.4, -4.6, -1), 17, 18.8, DARK); plant(L, F, 0, 3, 3.4, 2.4, 17, 1.8); }
  body('east', 8.4, { w: 5, face: (e, i, a, h) => { if (i !== 1 && i !== 2) return false; punched(L, e, a, h, [[9.6, 12]], { hex: G1, bay: 4, win: 2, glass: GL }); return true; } });
  body('mid', 8.4, { w: 5 }); { const r = R([570, 800], [606, 790], [614, 824], [578, 838]); slab(b, r, 12.66, GREEN); const F = frame(...p(850, 720), -.32); plant(L, F, -3, 0, 4, 2.6, 12.6, 2); plant(L, F, 3.4, -1, 2.6, 2.2, 12.6, 1.6); }
  // Small hall and its stage.
  body('hallS', .4, { w: 6.4, face: (e, i, a, h) => { if (i !== 5 && i !== 4) return false; panels(L, e, a, h, { hex: G1, w: 6.4, h: 3.4 }); const n = Math.floor(e.len / 5.4); for (let k = 0; k < n; k++) { const s = (k + .5) * e.len / n, on = k % 3 === 1; e.quad(b, s - .8, s + .8, 2, h - 3, .04, on ? 0xaaa48f : GL, on ? GLOW : GLASS); for (const o of [-1.05, .8]) e.bar(b, s + o, s + o + .25, 1.6, h - 2.6, 0, .4, WHITE); for (let y = 4; y < h - 3; y += 2.4) e.quad(d, s - .8, s + .8, y, y + .1, .08, 0xaab0b1); } e.bar(b, 0, e.len, h - 1, h, 0, .3, WHITE); return true; } });
  { const F = frame(...p(572, 1080), .3), t = [0, 1, 2, 3].map(k => { const [x, z] = F(k === 1 || k === 2 ? 3.2 : -3.2, k > 1 ? 3 : -3); return [x, 18, z]; }), c = F(0, 0); for (let k = 0; k < 4; k++) b.pushTri(0, t[k], t[(k + 1) % 4], [c[0], 20.6, c[1]], 0x7f9689); plant(L, frame(...p(590, 1005), -.32), 0, 0, 3.4, 2.2, 18, 1.8); }
  body('stageS', 8.4, { w: 5, roof: 0x8f8d86 });
  // Slatted light courts along the south and east edges.
  for (const r of [R([742, 1070], [905, 1015], [912, 1062], [738, 1112]), R([858, 795], [938, 768], [946, 838], [880, 862]), R([890, 880], [955, 858], [985, 940], [915, 965]), R([915, 1010], [970, 985], [985, 1045], [930, 1060])]) { slab(b, r, 8.6, 0x4a5a63); walls(r, e => e.bar(b, 0, e.len, 8.4, 9.9, -.3, .1, WHITE)); const n = 9; for (let k = 0; k < n; k++) { const t = (k + .5) / n, a = [0, 1].map(i => r[0][i] + (r[3][i] - r[0][i]) * t), c = [0, 1].map(i => r[1][i] + (r[2][i] - r[1][i]) * t); ribbon(b, [[a[0], 9.75, a[1]], [c[0], 9.75, c[1]]], .34, SLAT, { across: [0, 1, 0] }); } }
  // Wide central steps up to the foyer from the street plaza.
  { const e = edge(p(398, 920), p(262, 525), 1), f = e.p(0, 0, 1)[0] < e.p(0, 0, 0)[0] ? e : edge(p(398, 920), p(262, 525), -1); for (let k = 0; k < 5; k++) f.bar(b, 6 - k * .3, f.len - 6 + k * .3, -3, .38 - k * .16, 0, 4 + k * .45, k % 2 ? 0xada79b : 0xb9b4a8); f.bar(b, 14, f.len - 14, 5.2, 6, 0, 4, WHITE); for (let s = 15; s < f.len - 14; s += (f.len - 30) / 5) { const [x, , z] = f.p(s, 0, 3.5); tube(b, [[x, .3, z], [x, 5.2, z]], .3, G1, { sides: 8 }); } for (let s = 15; s < f.len - 15; s += 1.6) f.bar(d, s, s + .07, .4, 3, .62, .7, 0x555d61); f.quad(b, 15, f.len - 15, .5, 3, .61, 0xa8a48f, GLOW); }
  // Open air stage: stone tiers in a fan and a blue canopy.
  { const c = p(705, 95), a0 = 1.3, a1 = 3.5; for (let k = 0; k < 6; k++) { const r0 = 11.5 + k * 2, r1 = r0 + 2, y = .1 + k * .42, n = 12; for (let i = 0; i < n; i++) { const A = a0 + (a1 - a0) * i / n, B = a0 + (a1 - a0) * (i + 1) / n, at = (r, a, h) => [c[0] + Math.cos(a) * r, h, c[1] + Math.sin(a) * r]; b.pushQuad(0, at(r0, A, y), at(r1, A, y), at(r1, B, y), at(r0, B, y), shade(0x8f8c84, .95 + (i * 5 + k) % 3 * .05), [0, 1, 0]); b.pushQuad(0, at(r0, A, k ? y - .42 : -2), at(r0, A, y), at(r0, B, y), at(r0, B, k ? y - .42 : -2), 0x7d7a72); if (k === 5) b.pushQuad(0, at(r1, A, -2), at(r1, A, y), at(r1, B, y), at(r1, B, -2), G2); } }
    const s = R([630, 86], [690, 34], [778, 82], [764, 158], [708, 152]), m = p(716, 100); prism(b, s, -1.5, .9, G2, { top: 0x8a7d6c }); s.forEach((v, i) => { const w = s[(i + 1) % s.length]; b.pushTri(0, [v[0], 5 + (i % 2), v[1]], [w[0], 5 + ((i + 1) % 5 % 2), w[1]], [m[0], 8.6, m[1]], shade(0x7fa0bf, .96 + (i % 2) * .06), [0, 1, 0]); tube(b, [[v[0], -1, v[1]], [v[0], 5 + (i % 2), v[1]]], .2, 0xb9bfc1, { sides: 6 }); }); }
}
