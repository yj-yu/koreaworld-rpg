// Government Complex Sejong: the whole chain of blocks under one roof garden, its bridges over the streets and the central building.
// Four landmarks that meet exactly: the chain is made as one, every piece goes to the section it stands in, and all four take
// their height from the same point of the ground.
// Outlines follow the mapped buildings and satellite imagery. Roof levels, storeys and facade rhythm are estimates.
// Run: node scripts/regional-landmarks/chungcheong/sejong-complex.mjs
import fs from 'node:fs';
import { ShapeUtils, Vector2 } from 'three';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { createHeritageBuilder, farIndex, latLonToXZ, xzToLatLon } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, outward, inset, flat, prism, parapet, wallFrame, pane, tube, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const { hypot, max, min, round, ceil, abs, PI, cos, sin } = Math, lerp = (a, c, t) => a + (c - a) * t;
// Sections, each with its own middle in plan coordinates (on a roof, so that the circle of cleared trees stays on the building).
const SECTIONS = {
  C: { id: 'sejong-government-complex', at: [300, 24], near: 1600, tree: 45, name: '정부세종청사 옥상정원', en: 'Government Complex Sejong Roof Garden', what: 'The central building, its low wing and the western blocks' },
  NW: { id: 'sejong-government-complex-northwest', at: [45, -345], near: 1400, tree: 12, name: '정부세종청사 북서측 구역', en: 'Government Complex Sejong, Northwest Section', what: 'The north-western blocks, their stream footbridges and street bridges' },
  NE: { id: 'sejong-government-complex-northeast', at: [600, -240], near: 1400, tree: 12, name: '정부세종청사 북동측 구역', en: 'Government Complex Sejong, Northeast Section', what: 'The north-eastern blocks from the northern loop to the lake side' },
  S: { id: 'sejong-government-complex-south', at: [190, 297], near: 1400, tree: 12, name: '정부세종청사 남측 구역', en: 'Government Complex Sejong, South Section', what: 'The south-western loop, the truss bridge and the southern blocks' },
};
for (const s of Object.values(SECTIONS)) s.b = createHeritageBuilder({ seed: 622, emissive: [.86, .76, .56], waterOpts: { rough: .12, metal: .3 } });
let cur = 'C'; // the section that receives what is built now
const { rng } = SECTIONS.C.b, b = { rng, get buckets() { return SECTIONS[cur].b.buckets; }, ...Object.fromEntries(['pushTri', 'pushQuad', 'pushIndexedMesh'].map(k => [k, (...a) => SECTIONS[cur].b[k](...a)])) };
// Plan coordinates are metres east and south of the block at the west side (OX, OZ), as in the survey of that block.
// While it is built, the model has its origin on the plaza of the central building, C.
const [OX, OZ] = latLonToXZ(36.5021377, 127.261712), C = [300, 24];
const ground = P => groundAt(P.map(([x, z]) => [OX + x, OZ + z]));
const G0 = ground([C])[0];
const S = P => P.map(([x, z, ...r]) => [x - C[0], z - C[1], ...r]);
const dem = P => ground(P.map(([x, z]) => [x + C[0], z + C[1]])).map(v => v - G0);

// Level of the garden above the sea in the game's ground model: one surface that rises to the north and sinks towards the lake and the river.
const LEVEL = [[825, 30, 50], [860, -100, 51.5], [800, -185, 55], [700, -215, 58], [600, -230, 60], [515, -260, 61.5], [460, -370, 63.5], [420, -450, 64.5], [355, -380, 63], [270, -210, 62], [205, -300, 62], [100, -400, 61], [45, -450, 60.5], [100, -260, 60.5],
  [-130, -458, 55.5], [-225, -460, 54.5], [-230, -300, 54.5], [-205, -262, 55], [-55, -130, 57.5], [60, -20, 57.5], [60, 70, 57.5], [-60, 125, 58], [-150, 260, 59], [0, 370, 60], [120, 325, 61], [250, 275, 62], [390, 335, 61.5], [390, 440, 59], [345, 530, 57]].map(([x, z, y]) => [x - C[0], z - C[1], y - G0]);
const R = ([x, z]) => { let s = 0, w = 0; for (const [a, c, y] of LEVEL) { const k = 1 / ((x - a) ** 2 + (z - c) ** 2 + 400) ** 1.6; s += k * y; w += k; } return s / w; };

// A third number on a corner is the length cut off each side to round it.
const soft = P => P.flatMap(([x, z, r], i) => {
  if (!r) return [[x, z]];
  const n = P.length, a = P[(i + n - 1) % n], c = P[(i + 1) % n], at = q => { const l = hypot(q[0] - x, q[1] - z), k = min(r, l * .48) / l; return [x + (q[0] - x) * k, z + (q[1] - z) * k]; }, p = at(a), q = at(c);
  return [0, .5, 1].map(t => [0, 1].map(k => p[k] * (1 - t) ** 2 + 2 * [x, z][k] * t * (1 - t) + q[k] * t * t));
});
const inside = ([x, z], P) => { let o = false; P.forEach(([a, c], i) => { const [u, v] = P[(i + P.length - 1) % P.length]; if (c > z !== v > z && x < (u - a) * (z - c) / (v - c) + a) o = !o; }); return o; };

// Finishes of the three building stages.
const STONE = { band: '#d8d4c8', fin: '#c9c3b4', step: 10.5, glass: '#48616d' }, PALE = { band: '#d3d7d7', fin: '#bfc6c7', step: 9, glass: '#425b69' }, WHITE = { band: '#e3e4e1', fin: '#cfd3d2', step: 0, glass: '#4e6a77' };
// Triangles of the garden decks: what stands on a deck asks for the height there, not for the smooth surface through its corners.
const decks = [], on = o => { for (const [p, q, r] of decks) { const D = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]), u = ((q[1] - r[1]) * (o[0] - r[0]) + (r[0] - q[0]) * (o[1] - r[1])) / D, v = ((r[1] - p[1]) * (o[0] - r[0]) + (p[0] - r[0]) * (o[1] - r[1])) / D; if (u >= -.001 && v >= -.001 && u + v <= 1.001) return u * R(p) + v * R(q) + (1 - u - v) * R(r); } return R(o); };
const FH = 4.1, bodies = [], queue = [];
const segDist = (o, p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], t = max(0, min(1, ((o[0] - p[0]) * dx + (o[1] - p[1]) * dz) / (dx * dx + dz * dz || 1))); return hypot(o[0] - p[0] - dx * t, o[1] - p[1] - dz * t); };
// Where two parts of the chain meet there is no facade and no rail: the garden runs on.
const joint = (me, p, q) => me.garden && queue.find(k => k !== me && k.garden && [.2, .5, .8].every(t => { const o = [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; return inside(o, k.P) || k.P.some((a, i) => segDist(o, a, k.P[(i + 1) % k.P.length]) < 2.5); }));
// lo: underside of a part that crosses a street. top: own flat roof instead of the garden level.
// Streets that run below a block: cuts are [from, to, half width, underside]. The middle piece stands clear of the street.
const half = (P, d) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], e = d(p), g = d(q), o = e >= 0 ? [p] : []; if (e >= 0 !== g >= 0) o.push([0, 1].map(k => p[k] + (q[k] - p[k]) * e / (e - g))); return o; });
function body(id, P0, style, o = {}) {
  let parts = [{ P: outward(soft(S(P0))), lo: o.lo }];
  for (const [a, c, w, lo] of o.cuts || []) {
    const [p, q] = S([a, c]), l = hypot(q[0] - p[0], q[1] - p[1]), d = v => ((v[0] - p[0]) * (q[1] - p[1]) - (v[1] - p[1]) * (q[0] - p[0])) / l;
    parts = parts.flatMap(k => [{ ...k, P: half(k.P, v => d(v) - w) }, { P: half(half(k.P, v => w - d(v)), v => w + d(v)), lo }, { ...k, P: half(k.P, v => -d(v) - w) }]).filter(k => k.P.length > 2);
  }
  parts.forEach((k, i) => queue.push({ sec: cur, id: id + (i || ''), style, o: { ...o, lo: k.lo }, garden: o.top == null, P: outward(k.P) }));
}
function build(me) {
  cur = me.sec;
  const { id, style, P, o: { lo, top, holes = [], roof = '#79805a', lit = .3, cell = 34, fh: FH0 = FH } } = me, Y = top == null ? R : () => top - G0, floor = lo == null ? null : lo - G0, H = holes.map(h => outward(soft(S(h))).reverse());
  bodies.push({ sec: cur, id, P, floor, h: max(...P.map(Y)) });
  for (const ring of [P, ...H]) {
    const g = dem(ring);
    ring.forEach((p, i) => {
      const j = (i + 1) % ring.length, q = ring[j], f = wallFrame(p, q), y0 = Y(p), y1 = Y(q), hi = u => lerp(y0, y1, u / f.L), low = floor ?? min(g[i], g[j]);
      if (f.L < .3) return;
      const next = joint(me, p, q);
      // the end of a bridge against a block of the same section is never seen
      if (next && floor != null && next.sec === me.sec && next.o.lo == null) return;
      if (next) { b.pushQuad(WALL, [q[0], low, q[1]], [p[0], low, p[1]], [p[0], y0, p[1]], [q[0], y1, q[1]], '#8d979a'); return; }
      // a strip that keeps its distance from the sloping roof edge
      const strip = (u0, u1, d0, d1, d, hex, k = WALL) => b.pushQuad(k, f.at(u1, hi(u1) - d1, d), f.at(u0, hi(u0) - d1, d), f.at(u0, hi(u0) - d0, d), f.at(u1, hi(u1) - d0, d), hex);
      const depth = (y0 + y1) / 2 - low, n = floor != null ? max(1, round((depth - 1.2) / FH)) : max(1, ceil((depth - 1.2) / FH0 - .25)), fh = floor != null ? (depth - 1.2) / n : FH0, cells = max(1, round(f.L / cell));
      for (let k = 0; k < n; k++) {
        const d0 = 1.2 + k * fh, last = k === n - 1 && floor == null; let from = 0, kind = b.rng() < lit ? LIT : GLASS;
        for (let c = 1; c <= cells; c++) { const next = c < cells ? (b.rng() < lit ? LIT : GLASS) : -1; if (next !== kind) { strip(f.L * from / cells, f.L * c / cells, d0, d0 + fh, 0, last ? '#3a4a52' : style.glass, kind); from = c; kind = next; } }
        if (!last) strip(0, f.L, d0 + fh - 1.15, d0 + fh, .18, style.band);
      }
      const end = 1.2 + n * fh;
      if (floor == null) { const deep = min(...g) - 1.6; b.pushQuad(WALL, [q[0], deep, q[1]], [p[0], deep, p[1]], [p[0], y0 - end, p[1]], [q[0], y1 - end, q[1]], '#8f8d85'); }
      if (style.step) for (let u = style.step / 2; u < f.L; u += style.step) strip(u - .28, u + .28, 1.2, end - (floor == null ? FH : 0), .34, style.fin);
      strip(0, f.L, -1.05, 1.25, .3, style.band);
    });
  }
  // garden deck and the white edge around it
  const all = [P, ...H], v = all.flat();
  const face = (y, hex, up) => { for (const t of ShapeUtils.triangulateShape(P.map(p => new Vector2(...p)), H.map(h => h.map(p => new Vector2(...p))))) { let [p, q, r] = t.map(i => v[i]); if (((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0) === up) [q, r] = [r, q]; if (up && me.garden) decks.push([p, q, r]); b.pushTri(WALL, ...[p, q, r].map(o => [o[0], y(o), o[1]]), hex); } };
  face(Y, roof, true); if (floor != null) face(() => floor, '#b7b6af', false);
  for (const ring of all) { const o = inset(ring, ring === P ? .3 : .3), i = inset(ring, -.55); const D = ring === P ? [o, i] : [ring, ring]; if (ring !== P) continue;
    D[0].forEach((p, k) => { const j = (k + 1) % D[0].length, q = D[0][j]; if (joint(me, ring[k], ring[j])) return; const s = D[1][k], t = D[1][j], y = Y(ring[k]), z = Y(ring[j]);
      b.pushQuad(WALL, [p[0], y + 1.05, p[1]], [s[0], y + 1.05, s[1]], [t[0], z + 1.05, t[1]], [q[0], z + 1.05, q[1]], style.band); b.pushQuad(WALL, [s[0], y, s[1]], [t[0], z, t[1]], [t[0], z + 1.05, t[1]], [s[0], y + 1.05, s[1]], style.band); }); }
  return P;
}

// ---------------------------------------------------------------------------------------------------------------------
// The chain from the lake side to the west, then south. Bridges are parts with an underside.
body('central', [[300, -77, 8], [366, -59, 9], [372, -48, 7], [324, 6, 9], [312, 9], [262, -9], [241, -12, 5]], { band: '#a9b4b9', fin: '#c9d1d3', step: 6, glass: '#36505f' }, { top: 84, fh: 3.65, roof: '#6d7274', cell: 15, holes: [[[312, -37], [325, -26], [312, -12], [298, -22]]] });
body('podium', [[190, -10, 7], [232, 2], [244, -9], [262, -7], [258, 3], [237, 20], [235, 40], [272, 41], [281, 56], [315, 88], [300, 86], [222, 56, 9], [167, 37, 5]], WHITE, { top: 51.5, roof: '#97895f' });
body('w4n', [[51.7, -56.8, 16], [-52.1, -141.8], [-65.7, -98.6], [-36.3, -73], [-19.8, -88.6, 6], [4, -69.3, 5], [14.1, -1], [48, 0], [65.6, 0]], PALE);
body('w4b', [[48, .5], [65.8, .5], [66.6, 48], [50, 48]], PALE, { lo: 42.5 });
body('w4s', [[50, 48.5], [66.8, 48.5], [67.2, 65.1, 5], [61.7, 76.4], [-28.8, 134.9], [-69.6, 111.2], [-11.7, 67.2, 9], [47.7, 62.1, 4]], PALE);
body('b283', [[-46.2, 124.9], [-54.7, 119.5], [-90, 143], [-104, 158], [-95, 164], [-83.5, 150]], PALE, { lo: 48 });
cur = 'S';
// The two streets are 18 and 14.4 m wide. Leave 2 m clear on either side,
// plus 30 cm for the facade bands and rounded road and mesh coordinates.
body('ring', [[-95, 163], [-104, 158], [-128, 180, 8], [-147, 212, 12], [-161, 242, 14], [-164, 272, 14], [-154, 296, 12], [-131, 316], [-85, 344], [-36, 371, 12], [14, 376, 14], [48, 368], [64.5, 361], [47.2, 322.3], [30, 334], [0, 329, 10], [-46, 300, 7], [-60, 300], [-109, 249, 4], [-119, 253], [-62, 311], [-72, 326, 6], [-112, 310, 12], [-143, 284, 12], [-146, 256, 12], [-137, 240, 6], [-110, 188]], WHITE, { cuts: [[[-210.6, 193.9], [83.2, 307.7], 11.3, 41], [[-67.4, 516.2], [50, 205.4], 9.5, 48]] });
body('pool', [[-99, 178], [-56, 216], [-75, 236], [-124, 206]], WHITE, { top: 45.5, roof: '#b9a98d' });
const CROSS = [[254.2, 361.2], [387.8, 8.4], 12, 47.5]; // the street under the northern arc
body('arcN', [[166, 287.2], [197, 280], [231, 269], [268, 265.5], [306, 272], [340, 288], [382, 318], [411, 346], [398, 362, 4], [364, 340], [338, 313, 8], [298, 293], [247, 292], [212, 304], [174.4, 314.3]], WHITE, { cuts: [CROSS] });
body('bar', [[252, 303], [336, 335], [350, 330], [361, 341], [360, 364], [330, 353], [250, 317]], WHITE, { cuts: [CROSS] });
body('s0b', [[360, 363], [377, 370], [387, 390], [396, 440], [369.5, 440], [366, 414], [361.5, 386]], WHITE, { lo: 47 });
body('s0', [[369.5, 440.4], [396, 440.4], [397, 444], [397, 486, 10], [372, 521], [357, 538, 9], [342, 538, 9], [271, 404], [280, 400], [292, 418], [315, 418], [346, 502], [376, 478], [370, 444]], WHITE);
cur = 'NW';
body('w28', [[-241, -326], [-222, -324.8], [-222.4, -315, 5], [-181, -274], [-200, -248], [-205, -253], [-230, -225], [-249, -241], [-253, -251], [-234, -274.5], [-242, -287, 8]], PALE);
body('w75', [[-221.6, -325.3], [-241, -326.5], [-238.6, -387], [-210, -386]], PALE, { lo: 42, roof: '#8b8d88' });
body('w18', [[-235.4, -473, 11], [-121.1, -468], [-121.9, -457.2], [-148.1, -428.5], [-154, -429], [-182.5, -446], [-196.1, -442.5, 4], [-209.5, -387], [-238.6, -387.5]], PALE);
body('n3', [[48.5, -477.9], [30.8, -417.8], [57.8, -401.5], [200, -227], [212, -261.3], [195.6, -281.5], [199.7, -292.4], [229, -296.4], [235, -317], [198.4, -311, 10], [179.8, -317.1, 8], [128, -382.6], [79, -455.2]], STONE);
body('n23', [[45, -375, 12], [29, -376, 9], [19.7, -364.4], [49.6, -262.5, 5], [129.6, -233.7, 6], [135, -238.7], [142, -273.2], [129.2, -291.6, 4], [123.5, -287.3], [129.6, -275.9], [124.4, -250, 5], [63, -272, 6], [55, -297.2], [67.4, -331.2], [67, -350, 8]], STONE);
body('b288', [[229.4, -296.6], [235, -316.6], [260.6, -309], [260, -301.4]], STONE, { lo: 54 });
body('b274', [[230.4, -234.3], [224, -216.7], [204, -238], [212, -261.5]], STONE, { lo: 53 });
// The seam between the north-western and the north-eastern section crosses both arms of this block.
body('n6n', [[261, -309], [260.3, -301.2], [294.3, -306], [298.55, -333.39], [268.8, -324]], STONE);
body('n6s', [[284.9, -254.38], [278.1, -236.2, 5], [238.6, -227.9, 5], [230.6, -233.9], [218.4, -202.1], [234.9, -190.6, 8], [289.4, -195, 12], [309.7, -207.5, 9], [320, -233.99]], STONE);
cur = 'NE';
body('n6', [[294.3, -306], [301.7, -299.3], [284.9, -254.38], [320, -233.99], [369, -360], [340, -371], [317.94, -346], [309.12, -338.35], [298.55, -333.39]], STONE);
body('b234', [[369, -360.4], [340, -371.4], [353, -404.6], [383, -393.4]], STONE, { lo: 53 });
body('n8', [[347, -407], [364.7, -452, 14], [384, -473, 14], [412, -479.5, 14], [440, -470, 14], [464, -444, 14], [483, -404, 14], [495, -353], [452, -369], [443.2, -393.5, 6], [432.5, -402, 8], [391.8, -404.2], [383.2, -394.1]], STONE, { holes: [[[371, -440], [388, -454], [414, -458], [440, -450], [460, -428], [438, -443], [413, -449], [390, -446]]] });
body('b162', [[495, -352.6], [459, -366], [470.7, -324.2], [500, -314]], STONE, { lo: 54 });
body('n180', [[500, -313.6], [472, -323.6], [481.8, -279.4], [487.5, -266.8], [495.2, -259.6], [507.8, -253.8], [512.3, -269.5]], STONE, { lo: 52 });
body('n2', [[513, -270], [529, -278, 5], [708, -232], [700, -208, 4], [634, -195], [592, -169, 14], [542, -166, 14], [505, -186, 12], [494, -208], [504, -216], [519, -216, 4], [530, -196, 8], [546, -190], [575, -191, 9], [612, -210, 3], [600, -222, 9], [550, -237], [506, -248]], STONE);
body('b105', [[700, -214], [708, -232], [753, -207], [741.6, -177]], STONE, { lo: 47.5 });
body('n5', [[753.2, -208], [842, -178, 14], [873, -158, 20], [870, -128], [836.2, 41.3], [802, 26.8], [824, -118.9, 9], [808.8, -143.3, 8], [761.9, -146.3], [736.1, -162.6]], STONE);

queue.forEach(build);

// ---------------------------------------------------------------------------------------------------------------------
// Slim footbridges over the stream valley, a glazed tube on round piers.
const spans = [];
function footbridge(id, A, B, w, piers) {
  const [p, q] = S([A, B]), L = hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / L * w / 2, (q[0] - p[0]) / L * w / 2], P = outward([[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [p[0] - n[0], p[1] - n[1]]]);
  const Y = o => { const t = min(1, max(0, ((o[0] - p[0]) * (q[0] - p[0]) + (o[1] - p[1]) * (q[1] - p[1])) / L / L)); return lerp(R(p), R(q), t); };
  P.forEach((a, i) => { const c = P[(i + 1) % 4], f = wallFrame(a, c), N = max(1, round(f.L / 11)); for (let k = 0; k < N; k++) { const u0 = f.L * k / N, u1 = f.L * (k + 1) / N, y0 = Y(f.at(u0, 0).filter((_, m) => m !== 1)), y1 = Y(f.at(u1, 0).filter((_, m) => m !== 1));
    for (const [lo, hi, d, hex, m] of [[-6, -4.9, .1, '#dcdedb', WALL], [-4.9, -1.2, 0, '#5b7682', k % 3 ? GLASS : LIT], [-1.2, 1, .1, '#dcdedb', WALL]]) b.pushQuad(m, f.at(u1, y1 + lo, d), f.at(u0, y0 + lo, d), f.at(u0, y0 + hi, d), f.at(u1, y1 + hi, d), hex);
    b.pushQuad(WALL, f.at(u0 + .25, y0 - 4.9, .12), f.at(u0 - .05, y0 - 4.9, .12), f.at(u0 - .05, y0 - 1.2, .12), f.at(u0 + .25, y0 - 1.2, .12), '#dcdedb'); } });
  b.pushQuad(WALL, ...[0, 1, 2, 3].reverse().map(i => [P[i][0], Y(P[i]), P[i][1]]), '#c4c3bb'); b.pushQuad(WALL, ...[0, 1, 2, 3].map(i => [P[i][0], Y(P[i]) - 6, P[i][1]]), '#a9aaa6');
  for (const t of piers) { const o = [lerp(p[0], q[0], t), lerp(p[1], q[1], t)], [g] = dem([o]); tube(b, [[o[0], g - 1.6, o[1]], [o[0], Y(o) - 6, o[1]]], 1.1, '#b9b9b3', { sides: 8 }); spans.push({ sec: cur, pts: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [o[0] + x, o[1] + z]), h: Y(o) - 6 }); }
  bodies.push({ sec: cur, id, P, floor: min(Y(p), Y(q)) - 6, h: max(Y(p), Y(q)) });
}
cur = 'NW';
footbridge('f1', [-120, -462], [44, -453], 8, [.2, .36, .64]);
footbridge('f2', [-196, -262], [-57, -128], 8, [.22, .47, .7]);
footbridge('f3', [57, -356], [86, -375], 9, []);

// White steel truss bridge between the ring and the northern arc: two tall trusses, lattice over the top, a walk along one side.
cur = 'S';
{
  const Q = S([[47.2, 322.3], [166, 287.2], [174.4, 314.3], [64.5, 361]]), [a, c, d, e] = Q, m = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)], w = '#e6e7e5', N = 9;
  const bar = (p, y0, q, y1, r = .5) => tube(b, [[p[0], y0, p[1]], [q[0], y1, q[1]]], r, w, { sides: 4 });
  for (const [p, q] of [[a, c], [e, d]]) { bar(p, R(p) + .5, q, R(q) + .5, .85); bar(p, R(p) - 9, q, R(q) - 9, .85);
    for (let i = 0; i < N; i++) { const s = m(p, q, i / N), t = m(p, q, (i + 1) / N), up = i % 2; bar(s, R(s) - (up ? 9 : 0), t, R(t) - (up ? 0 : 9)); } }
  for (let i = 0; i < 6; i++) { const s = m(...(i % 2 ? [a, c] : [e, d]), i / 6), t = m(...(i % 2 ? [e, d] : [a, c]), (i + 1) / 6); bar(s, R(s) + .4, t, R(t) + .4, .4); }
  const P = [m(a, e, .06), m(c, d, .06), m(c, d, .42), m(a, e, .42)], F = outward(P);
  F.forEach((p, i) => { const q = F[(i + 1) % 4], f = wallFrame(p, q), k = round(f.L / 13) || 1; for (let j = 0; j < k; j++) { const u0 = f.L * j / k, u1 = f.L * (j + 1) / k, y0 = lerp(R(p), R(q), j / k), y1 = lerp(R(p), R(q), (j + 1) / k); for (const [lo, hi, o, hex, mt] of [[-9.4, -8, .1, w, WALL], [-8, -4.9, 0, '#5b7682', b.rng() < .4 ? LIT : GLASS], [-4.9, -4, .1, w, WALL]]) b.pushQuad(mt, f.at(u1, y1 + lo, o), f.at(u0, y0 + lo, o), f.at(u0, y0 + hi, o), f.at(u1, y1 + hi, o), hex); } });
  b.pushQuad(WALL, ...[...F].reverse().map(p => [p[0], R(p) - 4, p[1]]), '#d9d3c4'); b.pushQuad(WALL, ...F.map(p => [p[0], R(p) - 9.4, p[1]]), '#a9aaa6');
  bodies.push({ sec: cur, id: 'b25', P: outward(Q), floor: min(...Q.map(R)) - 9.4, h: max(...Q.map(R)) - 4 });
}

// ---------------------------------------------------------------------------------------------------------------------
// The garden: one walk from end to end with planting and small trees beside it.
const deck = o => bodies.some(k => k.id !== 'central' && k.id !== 'podium' && k.id !== 'pool' && inside(o, k.P) && [0, 1, 2, 3].every(i => inside([o[0] + 2.4 * cos(i * PI / 2), o[1] + 2.4 * sin(i * PI / 2)], k.P)));
const nearest = o => bodies.filter(k => k.id !== 'pool').map(k => [inside(o, k.P) ? 0 : min(...k.P.map((p, i) => segDist(o, p, k.P[(i + 1) % k.P.length]))), k.sec]).sort((p, q) => p[0] - q[0])[0][1];
const GREEN = ['#4d6a3a', '#5e7a42', '#6f7f45', '#87683f', '#56703c'];
function walk(L0, w = 3, gap = 12.8) {
  const L = S(L0).flatMap((p, i, A) => { const q = A[i + 1], n = q ? ceil(hypot(q[0] - p[0], q[1] - p[1]) / 24) : 1; return Array.from({ length: n }, (_, k) => (k ? [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)] : p)); }), nrm = (i) => { const p = L[max(0, i - 1)], q = L[min(L.length - 1, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
  const at = (i, d, y) => { const n = nrm(i), o = [L[i][0] + n[0] * d, L[i][1] + n[1] * d]; return [o[0], max(on(o), on(L[i])) + y, o[1]]; };
  for (let i = 0; i + 1 < L.length; i++) {
    // The paving is cut where it passes from one section to the next.
    const E = [at(i, w / 2, .3), at(i + 1, w / 2, .3), at(i + 1, -w / 2, .3), at(i, -w / 2, .3)], mid = (p, q, t) => p.map((v, k) => lerp(v, q[k], t)), home = t => nearest([lerp(L[i][0], L[i + 1][0], t), lerp(L[i][1], L[i + 1][1], t)]), cuts = [0, 1];
    if (home(0) !== home(1)) { let lo = 0, hi = 1; for (let k = 0; k < 16; k++) { const t = (lo + hi) / 2; if (home(t) === home(0)) lo = t; else hi = t; } cuts.splice(1, 0, lo); }
    for (let k = 0; k + 1 < cuts.length; k++) { const [t, u] = [cuts[k], cuts[k + 1]]; cur = home((t + u) / 2); b.pushQuad(WALL, mid(E[0], E[1], t), mid(E[0], E[1], u), mid(E[3], E[2], u), mid(E[3], E[2], t), '#cdbfa5'); }
    const l = hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]), n = [-(L[i + 1][1] - L[i][1]) / l, (L[i + 1][0] - L[i][0]) / l];
    for (let u = gap / 2; u < l; u += gap) for (const s of [-1, 1]) {
      const t = u / l, k = s * (w / 2 + 2.2 + b.rng() * 4), o = [lerp(L[i][0], L[i + 1][0], t) + n[0] * k, lerp(L[i][1], L[i + 1][1], t) + n[1] * k];
      if (!deck(o)) continue;
      cur = nearest(o);
      const y = on(o), r = 1.1 + b.rng() * .9, h = b.rng() < .45 ? 2.6 + b.rng() * 1.6 : .9, hex = GREEN[b.rng() * 5 | 0], a0 = b.rng() * 3, v = [0, 1, 2, 3].map(j => [o[0] + r * cos(a0 + j * PI / 2), y + .1, o[1] + r * sin(a0 + j * PI / 2)]);
      for (let j = 0; j < 4; j++) b.pushTri(WALL, v[(j + 1) % 4], v[j], [o[0], y + h, o[1]], hex);
    }
  }
}
walk([[830, 10], [846, -60], [853, -120], [845, -155], [800, -180], [755, -190]]);
walk([[725, -205], [690, -222], [600, -243], [530, -262], [500, -285], [483, -335], [470, -375], [452, -418], [430, -435], [400, -436], [375, -425], [355, -385], [330, -335], [308, -270], [290, -215], [240, -207], [215, -238], [180, -285], [120, -365], [70, -440], [50, -455]]);
walk([[600, -212], [570, -180], [545, -179], [512, -199]], 2.4);
walk([[38, -355], [50, -300], [60, -268], [130, -244]], 2.4);
walk([[-130, -462], [-215, -457], [-226, -440], [-226, -330], [-226, -300], [-205, -265]]);
walk([[-52, -130], [-5, -98], [45, -50], [57, -10], [58, 55], [50, 72], [-45, 118], [-80, 142], [-100, 160], [-125, 195], [-150, 240], [-155, 270], [-140, 300], [-80, 332], [-30, 356], [10, 362], [50, 345]]);
walk([[172, 300], [230, 283], [268, 279], [305, 285], [335, 299], [357, 330], [368, 368], [377, 400], [384, 445], [385, 482], [350, 528], [318, 470], [300, 436]]);

// Roof houses, solar fields and skylights where the imagery shows them. [cx, cz, half length, half width, heading, height, colour, glass]
const house = (cx, cz, l, w, a, h, hex, m = WALL, base) => { const [o] = S([[cx, cz]]), u = [cos(a), sin(a)]; cur = nearest(o); const P = [[-l, -w], [l, -w], [l, w], [-l, w]].map(([x, z]) => [o[0] + x * u[0] - z * u[1], o[1] + x * u[1] + z * u[0]]), y = base == null ? min(...P.map(on)) - .2 : base - G0; prism(b, P, y, max(...P.map(p => base == null ? on(p) : y)) + h, hex, { bucket: m, roofHex: m === GLASS ? '#7d99a2' : hex }); };
for (const [x, z, l, w, a, h, hex, m] of [[-45, -112, 17, 7, .72, 3, '#dcddda'], [24, -45, 5, 13, .15, 3, '#c9cbc8'], [30, -18, 5, 10, .05, 2.4, '#59666d', GLASS], [-15, 93, 14, 6, -.6, 3, '#9aa1a3'], [-38, 108, 8, 4, -.6, 2.6, '#cfd1ce'],
  [-228, -425, 9, 16, .05, 3.2, '#a5644e'], [-233, -345, 7, 17, .05, 1.6, '#4a555b', GLASS], [108, -388, 6, 6, .9, 3.2, '#6b8594', GLASS], [128, -357, 13, 4, .92, 3, '#c8c9c4'], [143, -335, 12, 4, .92, 3, '#b8bab6'], [172, -300, 9, 4, .9, 3.4, '#b09d80'],
  [540, -262, 11, 4, .26, 3, '#56656c', GLASS], [580, -268, 22, 5, .26, 4, '#c3c6c4'], [610, -245, 10, 4, .26, 2.6, '#8f9690'], [820, -85, 6, 3, 1.75, 1.1, '#84a4ae', GLASS],
  [-128, 296, 16, 6, .74, 5, '#dfe3e2'], [-122, 185, 5, 13, .62, 4, '#d2d4d1'], [352, 325, 6, 10, .3, 3, '#e3e4e1'], [-50, 343, 14, 4, .5, 3, '#c4c8c7'], [330, 470, 4, 9, -.45, 1, '#c3bba6'], [317, 440, 4, 9, -.45, 1, '#c3bba6']]) if (deck(S([[x, z]])[0])) house(x, z, l, w, a, h, hex, m);
// striped solar roof at the south end of the first block
house(834, -12, 9, 22, .16, 3.4, '#d9dcda'); for (let i = 0; i < 6; i++) house(833 - i * .5, -28 + i * 6, 8, 1.6, .16, 4.3, '#4b5a62');
// white oval roofs on the northern arc
cur = 'S';
for (const [x, z] of [[248, 280], [318, 290]]) { const [o] = S([[x, z]]), y = R(o) + 3.4, P = Array.from({ length: 12 }, (_, i) => [o[0] + 9 * cos(i * PI / 6), o[1] + 5.6 * sin(i * PI / 6)]); prism(b, P, y, y + .5, '#f0f1ef', { bottom: true }); for (const s of [-5, 5]) tube(b, [[o[0] + s, y - 3.5, o[1]], [o[0] + s, y, o[1]]], .25, '#d9dbd9', { sides: 4 }); }
// central building: roof houses, pool, and the lawn ring of its low wing
house(330, -48, 13, 10, .72, 4, '#dadad4', WALL, 84); house(283, -20, 12, 7, .72, 4, '#d2d3cd', WALL, 84); house(216, 28, 14, 11, .16, .5, '#6fa3b5', GLASS, 51.5);

// ---------------------------------------------------------------------------------------------------------------------
// One outline for each section, joined by seams of no width between neighbours, so that only the parts' own ground is cleared.
function outline(parts) {
  const kids = new Map(parts.map(k => [k, []])), linked = [parts[0]], rest = new Set(parts.slice(1));
  while (rest.size) {
    let m = [Infinity]; for (const k of linked) for (const c of rest) k.P.forEach((p, i) => c.P.forEach((q, j) => { const d = hypot(p[0] - q[0], p[1] - q[1]); if (d < m[0]) m = [d, k, i, c, j]; }));
    kids.get(m[1]).push([m[2], m[3], m[4]]); linked.push(m[3]); rest.delete(m[3]);
  }
  const tour = (k, from = 0) => {
    const n = k.P.length, at = Array.from({ length: n }, () => []);
    for (const [i, c, j] of kids.get(k)) at[i].push([c, j]);
    const out = []; for (let s = 0; s <= n; s++) { const i = (from + s) % n; out.push(k.P[i]); if (s < n) for (const [c, j] of at[i]) out.push(...tour(c, j), k.P[i]); }
    return out;
  };
  return tour(parts[0]);
}
const FAR = .25, io = new NodeIO().registerExtensions([KHRMeshQuantization]);
for (const [key, s] of Object.entries(SECTIONS)) {
  // From here on the section has its own origin, on the ground below its middle.
  const { id, name, en, near } = s, dx = s.at[0] - C[0], dz = s.at[1] - C[1], up = ground([s.at])[0] - G0, move = P => P.map(([x, z]) => [x - dx, z - dz]);
  for (const { pos } of s.b.buckets) for (let i = 0; i < pos.length; i += 3) { pos[i] -= dx; pos[i + 1] -= up; pos[i + 2] -= dz; }
  const own = bodies.filter(k => k.sec === key), [lat, lon] = xzToLatLon(OX + s.at[0], OZ + s.at[1]);
  const coll = [...own.map(k => ({ pts: move(k.P), h: k.h - up, ...(k.floor != null && { low: +(k.floor - up).toFixed(2) }) })), ...spans.filter(k => k.sec === key).map(k => ({ pts: move(k.pts), h: k.h - up }))];
  const entry = await finishSite(s.b, { id, name, en, gu: '세종특별자치시', enGu: 'Sejong Special Self-Governing City', lat, lon, near, clear: 0, night: .84, footprint: move(outline(own)), coll,
    notes: `${s.what}: one of four sections that together show the whole chain of linked blocks, its street and stream bridges and the central building. The borders between the sections are only for drawing and follow no administrative line. Outlines, headings and streets come from mapped buildings and roads (OpenStreetMap contributors, ODbL, and Overture Maps), and position and outline were compared with satellite imagery; the south-western loop, the truss bridge, the southern blocks and the central building, whose mapped outlines are too coarse, were redrawn by hand from that comparison. Documented: one low, long complex joined by bridges with a roof garden of about 3.6 km and 88,279 m2 (https://www.kyeongin.com/article/1771026), and 15 storeys above ground for the central building (https://m.korea.kr/news/policyNewsView.do?newsId=148873012). No photograph of the fronts could be consulted: storeys and heights of all blocks, the garden level and its slope, bridge undersides, piers, facade bands, fins, glass and colours, the walk, planting, roof houses and night lighting are estimates. No imagery, lettering or logos.` });
  // One circle cannot describe a chain of blocks: it would clear the trees of the park between them. The outline clears each block by itself,
  // so the circle only covers the building at the middle.
  entry.treeClear[2] = s.tree;
  // All sections stand on the ground measured at the plaza of the central building: the garden stays level across their borders when finer terrain arrives.
  if (key !== 'C') entry.meta.groundOffset = [+(-dx).toFixed(2), +(-dz).toFixed(2), +(-up).toFixed(2)];
  fs.writeFileSync(new URL(`../bespoke/${id}.json`, import.meta.url), JSON.stringify(entry, null, 1) + '\n');
  // Lighter from afar: what moves by less than FAR metres, from 300 m beyond the edge of the section on. Replaces the finer one of finishSite.
  const file = new URL(`../../../public/${entry.meta.glb}`, import.meta.url), doc = await io.readBinary(fs.readFileSync(file)), root = doc.getRoot(), node = root.listNodes().find(n => n.getMesh());
  for (const a of root.listAccessors()) if (a.getName() === 'far') a.dispose();
  node.setExtras({});
  const n = await farIndex(doc, node, node.getScale()[0], 300 + entry.hero.exclusionRadius, FAR);
  fs.writeFileSync(file, await io.writeBinary(doc));
  console.log(`  ${n / 3} triangles from ${300 + entry.hero.exclusionRadius} m on, ${entry.meta.near} m near`);
}
