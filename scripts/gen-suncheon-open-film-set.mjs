// Suncheon Open Film Set in Jorye-dong: the whole set as seen from above. A
// 1960s town with curving lanes on the west, a 1980s street with large pale
// shed roofs, and a hillside quarter of small huts on the east. House places,
// sizes, bearings and roof tones were read by eye from the satellite view;
// storeys, fronts, shop order and signs are estimates and carry plain trade
// words only. Heights follow the terrain at the pivot.
import { writeFileSync } from 'node:fs';
import { BOTH, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, jitter, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1965), id = 'suncheon-open-film-set', G = 16.06;   // G: ground at the pivot
const mix = (a, c, t) => a + (c - a) * t;
// Terrain every 12 m, x from -120 to 120 and z from -60 to 60.
const DEM = [[-19.7,-17.2,-14.1,-11.4,-10,-9.4,-8.7,-8.7,-7.6,-5.5,-2.8,0.5,4.4,9.1,13.2,16,17.5,19,21.4,23.5,24.9],[-18.3,-16.5,-14.1,-11.4,-10.1,-9.4,-8.7,-8.7,-7.7,-5.1,-2,1.3,5.9,10.2,14,16.7,18.3,20.4,22.9,24.9,26.4],[-17.4,-15.8,-14.6,-12.9,-11.2,-10.2,-9.4,-8.3,-6.9,-4.5,-1.1,2.8,7,10.8,13.6,15.5,17.7,20.2,22.2,24,26.1],[-16.8,-15.5,-14.9,-13.6,-11.9,-10.4,-9.2,-7.5,-6.1,-3.7,-0.3,3.6,7.6,10.6,12.1,13.4,15.9,18,19.8,22.2,24.9],[-16.4,-15.6,-14.8,-13.3,-11.6,-10.1,-8.5,-6.8,-5.3,-2.9,0.1,3.2,6.9,9.1,10,11.4,13.7,15.4,17.2,19.9,22.9],[-16.5,-15.5,-13.9,-12.3,-10.8,-9.1,-7.5,-6,-4.5,-2.5,0,2.4,4.8,6.7,8,9.8,12.2,13.8,15.4,17.3,19.9],[-16,-14.7,-11.9,-10,-8.6,-6.8,-5.5,-5,-4.4,-2.5,-0.1,1.6,3.4,4.5,5.7,7.6,9.9,11.5,13.5,15.5,17.3],[-14.3,-12.9,-10.1,-7.7,-6.3,-5.1,-4.1,-3.7,-3.5,-2.6,-0.8,0.8,2,2.7,3.8,5.7,7.6,9.6,11.9,13.9,15.4],[-11.6,-10.4,-8.3,-5.9,-4.5,-4,-3.2,-2.2,-2.1,-2,-1.3,-0.1,0.9,1.8,2.7,3.9,5.5,7.8,10.4,12.7,14.5],[-8.4,-7.2,-5.7,-4.1,-3,-2.3,-1.5,-0.6,-0.5,-0.5,-0.7,-0.4,0.9,2,2.2,2.6,4.3,6.6,9.5,12.4,14.5],[-4.5,-3.5,-2.6,-1.7,-0.8,0,0.7,1.5,1.9,1.4,0.7,1,1.9,2.2,2.3,3.2,4.9,7.2,9.7,12.3,14.5]];
const ground = (x, z) => {
  const u = Math.min(19.999, Math.max(0, x / 12 + 10)), v = Math.min(9.999, Math.max(0, z / 12 + 5)), i = u | 0, j = v | 0;
  return G + mix(mix(DEM[j][i], DEM[j][i + 1], u - i), mix(DEM[j + 1][i], DEM[j + 1][i + 1], u - i), v - j);
};
// Reading frames: a = town view (0.1364 m a step), c = hill view (0.1091 m a step).
const KX = .967, A = ([p, q]) => [((p - 550) * .13636 - 68) * KX, (q - 550) * .13636 - 3], C = ([p, q]) => [(85.3 + (p - 550) * .10909) * KX, 8.1 + (q - 550) * .10909];
const dark = 0x4b4549, slate = 0x74727a, red = 0x68473f, pale = 0xb9bdc0, blue = 0x8b9cad, tan = 0x94826a, TONE = { d: dark, g: slate, r: red, w: pale, b: blue, t: tan };
// x, y, width, depth, turn (degrees clockwise), roof tone
const town = `365,290,60,55,0,g 335,350,105,50,0,w 290,425,80,100,0,g 280,505,100,55,10,r 235,580,85,90,15,d 310,565,72,56,0,g 240,645,85,40,0,g 325,655,66,100,-15,g 290,712,60,40,-10,t 360,755,70,62,-20,r 405,790,62,80,-25,d 370,822,56,36,-15,g
520,897,50,45,0,d 565,900,42,42,0,d 610,900,42,42,5,d 690,905,38,58,-20,r 727,942,50,33,0,r 790,962,86,40,0,g 765,888,112,76,25,d 880,915,88,48,2,b
485,283,88,38,0,g 460,345,40,86,0,g 510,350,50,86,0,w 565,335,43,108,3,d 440,445,58,44,0,g 525,445,68,48,0,r 440,490,68,46,0,r 515,505,48,66,0,g 430,547,54,44,0,r 435,597,54,46,0,g 485,555,30,82,0,w 552,612,56,66,-15,t 455,655,62,58,-25,d 506,640,33,52,-20,w 490,717,43,82,-28,g 600,675,62,48,-10,w 545,770,56,52,-30,d 570,818,64,40,25,g 625,762,54,84,-15,g
610,490,48,88,0,d 655,512,38,106,0,g 696,500,34,108,0,g 762,495,82,74,0,d 615,610,56,82,-20,d 690,598,38,82,0,g 735,600,40,66,0,g 777,595,36,52,0,r 765,660,42,56,0,w 685,728,64,128,-18,d 722,684,32,52,0,g
652,325,86,56,0,g 772,345,92,92,0,d 665,378,42,30,0,w 816,378,40,60,0,r 710,210,94,56,6,g 790,215,52,48,4,g 916,255,118,58,10,r 636,252,52,60,0,g 545,225,28,42,0,d
900,365,40,76,-20,w 945,445,60,74,-30,g 880,510,52,104,0,w 1005,510,72,46,0,b 998,595,64,106,0,w 1088,600,106,108,0,b 870,630,74,96,0,b 850,710,42,34,0,r 866,775,46,100,-18,d 940,785,33,50,-25,w 945,835,48,42,0,w 975,707,60,98,-25,d 1040,690,46,64,0,d 780,830,78,70,25,w
1034,888,44,160,0,g 1100,835,80,60,0,g 1118,925,96,40,5,d 1175,795,52,90,-8,g 1218,908,56,50,-40,w 1140,745,60,46,0,d`;
const hill = `570,20,70,45,-30,w 515,75,56,42,-40,d 600,85,76,54,25,d 720,35,48,56,20,w 805,105,108,56,22,d 375,135,66,46,20,d 430,205,86,50,15,d 368,185,42,28,30,w 640,180,58,40,20,w 695,215,66,32,-10,w 655,262,46,42,10,t 705,300,76,46,10,r 810,222,46,34,20,w 800,268,52,46,20,w 865,288,42,56,-15,g 615,305,48,42,10,w 405,300,76,42,25,w 480,310,46,40,0,g 310,340,86,38,-30,w 765,340,36,42,0,w 820,350,52,52,10,d 880,385,44,62,30,d 560,395,74,50,30,d 690,405,52,52,-10,w 640,443,56,40,-20,w 765,440,46,28,15,w 630,498,54,54,-5,w 485,440,54,42,30,r 545,460,42,42,30,w 702,470,56,42,15,g 850,490,66,40,25,w 390,405,46,36,30,g 660,570,64,42,0,r 735,585,64,44,25,t 835,570,62,54,20,d 460,550,64,42,5,g 565,557,38,42,0,w 312,540,54,62,-15,d 230,545,46,50,0,d 235,612,46,66,0,d 320,605,94,36,0,g 340,658,76,44,0,g 345,700,66,36,0,d 475,655,42,52,-10,w 522,640,40,46,-10,w 590,625,54,32,10,w 675,640,38,42,0,w 550,686,54,32,-15,g 435,700,33,84,0,d 520,750,70,54,0,d 584,735,38,54,20,g 560,798,52,38,-15,g 655,758,46,62,-15,d 660,712,54,32,-20,w 815,635,42,82,-35,w 400,940,46,122,30,g`;
const read = (s, f, m) => s.trim().split(/\s+/).map(t => { const v = t.split(','), [x, z] = f(v); return { x, z, w: v[2] * m, d: v[3] * m, a: v[4] * Math.PI / 180, k: v[5], hill: f === C }; });
const homes = [...read(town, A, .13636), ...read(hill, C, .10909)];

// Lanes, used to choose which side of a house is the front.
const lanes = [[[420, 250], [395, 400], [385, 560], [400, 660], [450, 760], [530, 840], [620, 855], [735, 805]], [[400, 405], [600, 425], [805, 450]], [[605, 270], [590, 400], [575, 470], [580, 570]], [[850, 330], [820, 460], [812, 600], [800, 720], [850, 820], [900, 880]],
  [[420, 250], [470, 210], [640, 165]], [[640, 288], [850, 300], [1000, 310], [1100, 400]], [[910, 420], [950, 520], [925, 640], [990, 790], [1000, 880]], [[480, 860], [640, 872], [700, 850]]].map(l => l.map(A));
const near = (x, z) => Math.min(...lanes.flatMap(l => l.slice(1).map(([bx, bz], i) => { const [ax, az] = l[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); })));

const panel = (f, u0, u1, y0, y1, d, hex) => addQuad(b, f(u0, y0, d), f(u1, y0, d), f(u1, y1, d), f(u0, y1, d), hex);
const words = ['약방', '사진관', '다방', '전파사', '이발관', '쌀집', '서점', '양복점', '여관', '방앗간', '문방구', '국수집', '철물', '미장원', '만화방', '목욕탕'];
const plaster = [0xb3a78f, 0x9d9482, 0xc0b59d, 0x8fa096, 0x8c97a0, 0xa58d72, 0x6e5644, 0x7d6350], hut = [0x9a958a, 0xaea595, 0x87918f, 0x8a7a68, 0x7c8a92, 0xa08a78];
const wood = 0x55402f, glass = 0x35444a, coll = []; let named = 0;
homes.forEach((q, n) => {
  const { x, z, w, d, a, k } = q, c = Math.cos(a), s = Math.sin(a), hall = !q.hill && w * d > 85 && 'wb'.includes(k);
  const P = (u, v) => [x + u * c - v * s, z + u * s + v * c];
  // Four sides: outward normal in local axes, half length, distance.
  const sides = [[0, 1, w / 2, d / 2], [0, -1, w / 2, d / 2], [1, 0, d / 2, w / 2], [-1, 0, d / 2, w / 2]];
  const cost = ([nx, nz, , r]) => { const [px, pz] = P(nx * (r + 1.5), nz * (r + 1.5)); return q.hill ? ground(px, pz) : near(px, pz); };
  const front = sides.reduce((p, r) => cost(r) < cost(p) ? r : p), street = q.hill || cost(front) < 6;
  const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => P(i * w / 2, j * d / 2)), g = corner.map(p => ground(...p));
  const floor = ground(...P(front[0] * front[3], front[1] * front[3])) + .12, two = !q.hill && !hall && street && b.rng() < .42 && k !== 'd';
  const H = hall ? 5.6 : two ? 5.1 : q.hill ? 2.3 + b.rng() * .4 : 2.8 + b.rng() * .5, eave = Math.max(floor + H, Math.max(...g) + 1.7), base = Math.max(0, Math.min(...g) - .7);
  const flat = 'wb'.includes(k), alongU = w >= d, half = (alongU ? d : w) / 2, L = (alongU ? w : d) / 2, rise = flat ? (hall ? .9 : .35) : half * .5, over = flat ? .12 : .4;
  const wall = jitter(b, (q.hill ? hut : plaster)[b.rng() * (q.hill ? hut.length : flat ? 5 : plaster.length) | 0], .07), roof = TONE[k], top = eave + rise;
  const frame = ([nx, nz, , r]) => (u, y, e = 0) => { const [px, pz] = P(nx * (r + e) + nz * u, nz * (r + e) - nx * u); return [px, y, pz]; };
  for (const sd of sides) {
    const f = frame(sd), h = sd[2]; panel(f, -h, h, base, eave, 0, sd === front ? wall : shade(wall, .93));
    if (!q.hill && sd !== front && h > 1.6 && cost(sd) < 5) {   // dado and windows on sides that face a lane
      panel(f, -h, h, base, Math.min(eave - 1.6, floor + .7), .02, shade(wall, .72));
      const p = h > 3.4 ? 2 : 1; for (let i = 0; i < p; i++) { const u = p > 1 ? (i - .5) * h : 0; panel(f, u - .72, u + .72, eave - 1.5, eave - .55, .03, wood); panel(f, u - .62, u + .62, eave - 1.42, eave - .63, .05, jitter(b, glass, .2)); }
    }
    const eaveSide = (sd[1] !== 0) === alongU;
    if (!eaveSide) { addTri(b, f(-h, eave), f(h, eave), f(0, top), shade(wall, .97)); continue; }
    // Roof slope in strips, so sheets and tile courses vary.
    const m = q.hill ? 2 : Math.max(2, Math.round(2 * L / 3)), yo = eave - over * rise / half, e = L + (flat ? .1 : .28);
    for (let i = 0; i < m; i++) { const u0 = mix(-e, e, i / m), u1 = mix(-e, e, (i + 1) / m); addQuad(b, f(u0, yo, over), f(u1, yo, over), f(u1, top, -half), f(u0, top, -half), jitter(b, roof, flat ? .05 : .13)); }
    if (street && !q.hill) panel(f, -e, e, yo - .16, yo, over, flat ? 0x8d9294 : 0x40352c);
  }
  coll.push({ pts: corner.map(p => p.map(v => +v.toFixed(2))), h: +(eave - G).toFixed(2) });
  if (!street) return;
  const f = frame(front), h = front[2], y = floor, door = (h > 2 ? -h * .45 : 0) * (n % 2 ? 1 : -1);
  if (q.hill) { panel(f, door - .5, door + .5, y, y + 1.9, .03, [0x55707a, 0x7a5d43, 0x6b7a63][n % 3]); if (h > 1.8) { panel(f, -door - .62, -door + .62, y + .85, y + 1.7, .03, 0xc3beb0); panel(f, -door - .52, -door + .52, y + .93, y + 1.62, .05, glass); } return; }
  if (hall) { panel(f, -1.8, 1.8, y, y + 3.4, .03, 0x5b6b75); for (const o of BOTH) panel(f, o * h * .68 - .9, o * h * .68 + .9, y + 2.4, y + 3.5, .03, glass); return; }
  // Shop front: glazed sliding doors, kick boards, a sign over them.
  const e = h - .3, m = Math.max(2, Math.round(2 * e / 1.6)), paint = [wood, 0x4f6d62, 0x7a4b41, 0x5d6d7c][n % 4];
  panel(f, -e, e, y, y + 2.15, .02, paint);
  for (let i = 0; i < m; i++) { const u0 = mix(-e, e, i / m) + .09, u1 = mix(-e, e, (i + 1) / m) - .09; panel(f, u0, u1, y + .75, y + 2.05, .045, jitter(b, i % 3 ? glass : 0x6d7f84, .2)); panel(f, u0, u1, y + .1, y + .62, .045, shade(paint, 1.25)); }
  if (two) { panel(f, -e * .86, e * .86, y + 3.3, y + 4.6, .02, 0xb9b2a0); const p = Math.max(2, Math.round(e)); for (let i = 0; i < p; i++) panel(f, mix(-e, e, i / p) * .84 + .07, mix(-e, e, (i + 1) / p) * .84 - .07, y + 3.38, y + 4.52, .045, jitter(b, glass, .25)); }
  if (h > 2.1 && n % 2 === (n > 40 ? 1 : 0) && named < words.length && eave - y > 2.75) {
    const t = words[named++], back = [0xc7bda5, 0x3f5b4c, 0x7a3a32, 0x34506a][named % 4], sw = Math.min(h - .1, t.length * .42 + .25);
    panel(f, -sw, sw, y + 2.2, y + 2.84, .1, back); signText(b, (u, yy, o) => f(u, yy, o), t, 0, y + 2.31, .42, { d: .13, hex: named % 4 ? 0xe6decb : 0x4a332a, w: .13, gap: .3 });
  }
});

// Lanes and yards laid on the slope, between the outer edges of each quarter.
function lay(poly, size, hex) {
  const zs = poly.map(p => p[1]), lo = Math.min(...zs), hi = Math.max(...zs), n = Math.round((hi - lo) / size);
  const span = z => { const X = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; if (p[1] > z !== q[1] > z) X.push(p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1])); }); return [Math.min(...X), Math.max(...X)]; };
  for (let j = 0; j < n; j++) {
    const z0 = mix(lo + .01, hi - .01, j / n), z1 = mix(lo + .01, hi - .01, (j + 1) / n), S = span(z0), T = span(z1), m = Math.max(1, Math.round((Math.max(S[1], T[1]) - Math.min(S[0], T[0])) / size));
    const P = (s, z, t) => { const x = mix(s[0], s[1], t); return [x, ground(x, z) + .13, z]; };
    for (let i = 0; i < m; i++) addQuad(b, P(T, z1, i / m), P(T, z1, (i + 1) / m), P(S, z0, (i + 1) / m), P(S, z0, i / m), jitter(b, hex, .035));
  }
}
lay([[300, 262], [430, 190], [640, 162], [850, 170], [1000, 262], [1130, 420], [1215, 560], [1265, 760], [1250, 960], [1090, 985], [820, 1000], [660, 935], [480, 930], [370, 850], [215, 690], [175, 560], [225, 420]].map(A), 7, 0x8a8276);
lay([[330, 95], [560, -5], [760, 15], [940, 210], [930, 420], [870, 600], [720, 780], [560, 840], [430, 815], [260, 790], [200, 690], [200, 520], [240, 330]].map(C), 7, 0x7f7466);
lay([[290, 800], [440, 818], [330, 960], [180, 1035], [120, 1030], [220, 900]].map(C), 7, 0xa8957a);

// Entrance arch where the lane leaves the forecourt.
{ const [x, z] = A([452, 222]), a = -.75, c = Math.cos(a), s = Math.sin(a), y = ground(x, z), f = (u, yy, d = 0) => [x + u * c - d * s, yy, z + u * s + d * c], back = (u, yy, d = 0) => f(-u, yy, -d);
  for (const o of BOTH) { const p = f(o * 4.2, 0); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: y - 1.5, y1: y + 5.2, r0: .42, r1: .36, sides: 6, hex: 0x6b4238 }); }
  for (const g of [f, back]) { panel(g, -4.6, 4.6, y + 3.9, y + 5.1, .2, 0xc9c0a9); signText(b, g, '순천드라마촬영장', 0, y + 4.15, .72, { d: .23, hex: 0x6e2c25, w: .13, gap: .3 }); }
  addQuad(b, f(-4.6, y + 5.1, .2), f(4.6, y + 5.1, .2), f(4.6, y + 5.1, -.2), f(-4.6, y + 5.1, -.2), 0x8f8875); addQuad(b, f(-4.6, y + 3.9, -.2), f(4.6, y + 3.9, -.2), f(4.6, y + 3.9, .2), f(-4.6, y + 3.9, .2), 0x8f8875); }
// Timber poles with cross arms and sagging wires along the two main lanes.
for (const L of [[[412, 300], [388, 420], [378, 560], [408, 690], [462, 800], [560, 862]], [[838, 330], [826, 460], [818, 580], [806, 700], [838, 800]], [[470, 412], [598, 418], [720, 442]]]) L.map(A).forEach(([x, z], i, T) => {
  const y = ground(x, z); addPolyFrustum(b, { cx: x, cz: z, y0: y - .5, y1: y + 7, r0: .15, r1: .1, sides: 5, hex: 0x5b4838 }); addBox(b, x - .7, x + .7, y + 6.4, y + 6.52, z - .06, z + .06, 0x4e3e31);
  if (i) { const [p, r] = T[i - 1], y0 = ground(p, r), M = [(x + p) / 2, (y + y0) / 2 + 5.7, (z + r) / 2]; for (const o of [-.6, .6]) { addStrut(b, [p + o, y0 + 6.5, r], [M[0] + o, M[1], M[2]], .02, 0x2c2c2b); addStrut(b, [M[0] + o, M[1], M[2]], [x + o, y + 6.5, z], .02, 0x2c2c2b); } } });
// Sauce jars, crates and benches beside the shop fronts.
for (const [px, py, t] of [[405, 330, 0], [372, 470, 1], [405, 575, 0], [430, 640, 1], [505, 775, 2], [640, 418, 2], [742, 430, 1], [833, 402, 0], [806, 540, 2], [812, 655, 1], [830, 770, 0], [660, 838, 1], [935, 560, 0]]) {
  const [x, z] = A([px, py]), y = ground(x, z);
  if (t === 0) for (let i = 0; i < 3; i++) addPolyFrustum(b, { cx: x + (i % 2) * .5, cz: z + i * .55, y0: y - .2, y1: y + .62, r0: .27, r1: .22, sides: 6, hex: 0x5a4032 });
  else if (t === 1) { addBox(b, x - .4, x + .4, y - .2, y + .5, z - .3, z + .3, 0x7a6247); addBox(b, x - .3, x + .3, y + .5, y + .82, z - .25, z + .25, 0x8a7353); }
  else { addBox(b, x - .8, x + .8, y + .4, y + .46, z - .2, z + .2, 0x7b5d42); for (const o of BOTH) addBox(b, x + o * .65 - .05, x + o * .65 + .05, y - .2, y + .4, z - .17, z + .17, wood); } }
if (process.env.COLL) writeFileSync(process.env.COLL, JSON.stringify(coll));
await finishModel(b, id, { fine: 1, quantum: .004 });
