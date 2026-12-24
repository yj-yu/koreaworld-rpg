// Research campuses of Daejeon, Osong and Ochang and the Daejeon post office.
// Outlines and headings come from the mapped buildings and satellite comparison, storeys and dates from the source in each note.
// Run: node scripts/regional-landmarks/chungcheong/tech-campus.mjs [id ...]
import { createHeritageBuilder, addKoreanPine } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, outward, inset, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, letters, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { max, round, hypot } = Math;
const cheongju = { gu: '충북 청주시', enGu: 'Cheongju, Chungbuk' };
const builder = seed => createHeritageBuilder({ seed, emissive: [.72, .66, .5], waterOpts: { rough: .16, metal: .35 } });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .5, ...o });
const edges = P => { const Q = outward(P); return Q.map((p, i) => [p, Q[(i + 1) % Q.length]]); };
// A slab with openings: rim, both faces and the inner sides of the holes.
function slab(b, P, holes, y0, y1, hex, roofHex, under = hex) {
  prism(b, P, y0, y1, hex, { top: false }); flat(b, P, y1, roofHex, { holes }); flat(b, P, y0, under, { up: false, holes });
  for (const h of holes) for (const [p, q] of edges(h)) b.pushQuad(WALL, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], hex);
}
// Letters laid flat on a roof, read from the front.
function roofLetters(b, text, { x, z, y, h, hex }) {
  const from = b.buckets.map(k => k.pos.length); letters(b, text, { x, y: 0, z: 0, h, hex, depth: .06 });
  b.buckets.forEach((k, i) => { for (let j = from[i]; j < k.pos.length; j += 3) {
    const [, v, w] = [0, k.pos[j + 1], k.pos[j + 2]], n = k.norm[j + 1], m = k.norm[j + 2]; k.pos[j + 1] = y + w; k.pos[j + 2] = z - v; k.norm[j + 1] = m; k.norm[j + 2] = -n; } });
}

// Institute for Basic Science on the old Expo ground: broad flat blocks round square courts, pale walls cut into narrow upright slots.
sites['tech-daejeon-daedeok'] = async () => {
  const b = builder(71), wall = '#b4b8ba', pier = '#c9cccc', slot = '#34444e', roof = '#cfc6b5', grey = '#adb0b1', earth = '#8a7053', dark = '#3d474d', glass = '#54707c', H = 22, n = 5, fh = 4.2;
  // One wall of slots: a window of 1.2 m in every 2.6 m and floor, raised piers between them where people see it.
  const slots = (p, q, { top = H, raised = false, floors = n, step = 2.6 } = {}) => {
    const f = wallFrame(p, q), k = max(1, round((f.L - 1.2) / step)), w = (f.L - 1.2) / k, s = (top - 1) / floors;
    for (let i = 0; i < k; i++) { const u = .6 + i * w;
      for (let j = 0; j < floors; j++) pane(b, f, u + w * .27, u + w * .73, .6 + j * s + .7, .6 + j * s + s - .55, .04, slot, b.rng() < .25 ? LIT : GLASS);
      if (raised && i) rib(b, f, u - .3, u + .3, .4, top - .8, 0, .35, pier, { under: false }); }
  };
  const block = (P, court, seen) => {
    prism(b, P, -7, H, wall, { top: false }); flat(b, P, H, roof, { holes: court ? [court] : [] }); parapet(b, P, H, .7, pier, { t: .5 });
    for (const [p, q] of edges(P)) if (hypot(p[0] - q[0], p[1] - q[1]) > 6) slots(p, q, { raised: seen(p, q) });
    if (court) { for (const [q, p] of edges(court)) { b.pushQuad(WALL, [q[0], 0, q[1]], [p[0], 0, p[1]], [p[0], H, p[1]], [q[0], H, q[1]], wall); slots(p, q); }
      flat(b, court, .15, earth); const c = inset(court, -5); flat(b, c, .25, '#7f8a55'); }
  };
  const front = (p, q) => p[1] === q[1] && p[0] > q[0], A = [[-65, -14], [-6, -14], [-6, 13], [20, 13], [20, 83], [-65, 83]], C = rect(59.6, 128.8, 12, 82);
  block(A, rect(-37, -7.5, 18, 57), front); block(C, rect(78.5, 109.5, 25, 63), (p, q) => front(p, q) || (p[0] === q[0] && p[0] > 100));
  block(rect(67, 126.3, -31, -7), null, (p, q) => front(p, q) || p[0] > 100);
  // Laboratory wing in the north west: plant on an open roof, a higher white slab along its east side, low planted terraces.
  const N = rect(-61.5, -7, -70, -18); prism(b, N, -7, 18, wall, { roofHex: roof }); parapet(b, N, 18, 1.2, pier, { t: .5 });
  for (const [p, q] of edges(N)) slots(p, q, { top: 18, floors: 4 });
  box(b, -7, 4.8, -7, 21, -70, -36, '#c6c9c8', { roofHex: '#e2dfd6' }); slots([4.8, -36], [4.8, -70], { top: 21 });
  box(b, -7, 4.8, -7, 8.6, -36, 12.4, wall, { roofHex: earth }); windows(b, [4.8, 12.4], [4.8, -36], { floors: 2, fh: 4.2, bay: 2.4, style: 'curtain', glass, frame: pier, lit: .3 });
  box(b, -61, -8, -7, 13, -18.2, -13.8, '#a9adae', { roofHex: '#b3b9ba' });
  for (let i = 0; i < 6; i++) box(b, -57, -47, 18, 20.4, -66 + i * 7.6, -61 + i * 7.6, i % 2 ? '#8f979b' : '#a9afb1'); box(b, -42, -35, 18, 21, -60, -50, '#747a7d');
  // Metal roofs on the west block and the great name on the south one.
  box(b, -64, -42, H, H + 2.6, -11, 62, '#a4a9ab', { roofHex: grey }); box(b, -40, 5, H, H + 2.8, 61.5, 77, '#9fa4a6', { roofHex: '#9fa2a4' });
  roofLetters(b, '기초과학연구원', { x: -12, z: 71.5, y: H + 2.84, h: 4.2, hex: '#eef0ef' });
  for (const [x, z, w, d] of [[-20, -8, 10, 8], [-2, 24, 12, 6], [0, 38, 9, 9], [8, 62, 8, 12]]) box(b, x, x + w, H, H + 1.9, z, z + d, '#a7a698');
  // East block: dark louvred skylights and three blue glass roofs.
  for (const [x0, x1, z0, z1] of [[82, 106, 14, 21.5], [61, 90, 65, 73]]) { box(b, x0, x1, H, H + .5, z0, z1, '#2f3436'); for (let x = x0 + 1.4; x < x1; x += 2.2) box(b, x, x + .22, H + .5, H + .95, z0, z1, '#8a8f91'); }
  for (let i = 0; i < 3; i++) box(b, 117.5, 125, H, H + 1.6, 28 + i * 10.4, 37 + i * 10.4, '#8ba5b1', { bucket: GLASS, roofHex: '#7f9cab' });
  // Tall glass bays that stand out of the south fronts, the glass hall under the terrace between the blocks.
  const bay = (x0, x1, z) => { box(b, x0, x1, -7, H + 1.6, z - 5, z + 2.4, dark, { roofHex: '#747d80' }); windows(b, [x1, z + 2.4], [x0, z + 2.4], { floors: n, fh: 4.4, y0: .6, bay: 2.4, style: 'curtain', glass, frame: '#5e6a70', lit: .5, margin: .3 }); };
  bay(-8, 4, 83); bay(101, 115, 82);
  box(b, 20, 59.6, -7, 8.4, 13.4, 33.6, '#a9a79c', { roofHex: '#b9a78c' }); windows(b, [59.6, 33.6], [20, 33.6], { floors: 2, fh: 4.1, bay: 3, style: 'curtain', glass, frame: pier, lit: .5 }); windows(b, [20, 13.4], [59.6, 13.4], { floors: 2, fh: 4.1, bay: 3, style: 'curtain', glass, frame: pier, lit: .4 });
  for (const [x0, x1, z0, z1] of [[22, 30, 15, 21], [44, 56, 15, 22]]) box(b, x0, x1, 8.4, 9, z0, z1, '#6f5d45', { roofHex: '#8b8556' });
  for (let i = 0; i < 4; i++) flat(b, rect(33, 58, 23 + i * 2.6, 24.2 + i * 2.6), 8.45, '#d6cbb8');
  box(b, 67, 84, -7, 5, -7, 12, '#a9a79c', { roofHex: earth }); windows(b, [67, -7], [67, 12], { floors: 1, fh: 4.6, bay: 3, style: 'curtain', glass, frame: pier });
  // Plaza between the two blocks with its long lawn.
  box(b, 20.2, 59.4, -7, .12, 33.8, 84, '#cbc3b5'); box(b, 27, 52, .12, .35, 41, 82, '#8a7855', { roofHex: '#8c7e55' });
  await finishSite(b, { id: 'tech-daejeon-daedeok', near: 1200, name: '대덕연구개발특구 기초과학연구원', en: 'Institute for Basic Science, Daedeok Innopolis', gu: '대전 유성구', enGu: 'Yuseong-gu, Daejeon', lat: 36.37715, lon: 127.38465, ry: 0,
    footprint: [[-66, -71], [5.5, -71], [5.5, -36], [5.5, 5], [66, 5], [66, -32], [130, -32], [130, 86], [-66, 86]],
    coll: [[-64.8, -6.2, -13.8, 18, H], [-64.8, -37, 18, 82.8, H], [-37, 19.8, 57, 82.8, H], [-7.5, 19.8, 13.2, 57, H], [-61.3, -7, -69.8, -18, 18], [-7, 4.6, -69.8, -36, 21], [-7, 4.6, -36, 12.2, 8.6], [20, 59.6, 13.6, 33.4, 8.4], [59.8, 78.5, 12.2, 81.8, H], [109.5, 128.6, 12.2, 81.8, H], [78.5, 109.5, 12.2, 25, H], [78.5, 109.5, 63, 81.8, H], [67.2, 126.1, -30.8, -7.2, H], [67, 84, -7, 12, 5]],
    notes: 'Headquarters of the Institute for Basic Science on the former Expo Science Park, opened 2018, a group of theory, experiment, animal resource, administration, science culture buildings and dormitory with about 72,000 m2 in all (http://www.boannews.com/news/articleView.html?idxno=68639). The place formerly stood as a nameless square at an estimated point 1.8 km away; it now shows a real building of the Daedeok research district. Position and outline compared with satellite imagery and the mapped outlines: two blocks round square courts, slab in the north east, laboratory wing in the north west, terrace link and plaza between them, metal roofs, skylights, name in white on the south roof, narrow upright window slots in the south and east walls and the glass bays that stand out of the south fronts. Which building serves which use is not shown. No ground photograph was available: storey count (five), heights, window sizes, wall colours, north and west walls, link and roof plant are estimates. No imagery or logos.' });
};

// Korea Basic Science Institute at Ochang: a concave three storey front under a dark metal roof that flies out over an open terrace.
sites['tech-cheongju-ochang'] = async () => {
  const b = builder(72), stone = '#b7b6b3', metal = '#565a5f', fin = '#e2e4e4', teal = '#8fb3ae', pane2 = '#46558a', blue = '#1d5f9f', green = '#467f82', brick = '#a8472a', roof = '#d9dedd', dark = '#24282c';
  const E = 11.6, T = 13.4, F = [[-32, 18.6], [-27, 14.4], [-21.6, 11.4], [-18, 10.4], [-14.4, 9.8], [-10.7, 9.5], [-7, 9.5], [18.6, 9.1]], back = [[18.6, -8.2], [6, -8.4], [-8.7, -8.5], [-16.3, -3.1], [-20.9, -1.1], [-31.8, .6], [-41, 8.7]];
  const M = [...F, ...back]; prism(b, M, -5, E, stone, { top: false });
  // Roof plate with the four square openings over the terrace and the leaning end frame.
  const R = [[-33, 19.8], [-27.4, 15.5], [-21.9, 12.5], [-14.6, 10.9], [-7, 10.5], [18.6, 10.1], [34.2, 9.6], [33.2, -10.2], [6, -9.4], [-9, -9.4], [-16.8, -4], [-21.2, -2], [-32, -.4], [-42.2, 8.4]];
  slab(b, R, [rect(21.6, 25, -5, -2), rect(26, 29.4, -5, -2), rect(21.6, 25, -1, 2.2), rect(26, 29.4, -1, 2.2)], E, T, metal, roof, '#3c3f43');
  flat(b, [[18.8, 9.9], [33.6, 9.4], [32.7, -9.8], [18.8, -9.4]].reverse(), T + .03, '#83888b', { holes: [rect(21.6, 25, -5, -2), rect(26, 29.4, -5, -2), rect(21.6, 25, -1, 2.2), rect(26, 29.4, -1, 2.2)] });
  for (const [p, q] of edges(R)) { const f = wallFrame(p, q), k = round(f.L / 1.1); if (p[1] > 5 || q[1] > 5) for (let i = 1; i < k; i++) pane(b, f, f.L * i / k - .035, f.L * i / k + .035, E, T, .03, '#6d7277'); }
  const end = (z0, z1, y0, y1) => { const x = y => 30.6 + y / E * 3.1, t = .7, q = (a, c) => b.pushQuad(WALL, ...a, c), P = (y, z, o) => [x(y) - o, y, z];
    q([P(y0, z1, 0), P(y0, z0, 0), P(y1, z0, 0), P(y1, z1, 0)], metal); q([P(y0, z0, t), P(y0, z1, t), P(y1, z1, t), P(y1, z0, t)], metal); q([P(y0, z1, t), P(y0, z1, 0), P(y1, z1, 0), P(y1, z1, t)], metal); q([P(y0, z0, 0), P(y0, z0, t), P(y1, z0, t), P(y1, z0, 0)], metal); };
  end(-9.6, 8.8, -1, 7.4); end(6, 8.8, 7.4, E); end(-9.6, -5.6, 7.4, E);
  // Rooms below the terrace, its stone rail.
  const W = [[18.6, 8.6], [29.8, 8.4], [29.8, -8.2], [18.6, -8.2]]; prism(b, W, -5, 8, stone, { roofHex: '#9c9a94' }); parapet(b, W, 8, .7, stone, { t: .4, copeHex: '#d9d9d6' }); windows(b, [18.6, -8.2], [18.6, 8.6], { y0: 8, floors: 1, fh: 3.6, bay: 2.6, style: 'curtain', glass: '#3f5358', frame: metal });
  // Front, bay by bay from the left. Uprights run from the ground to the roof between all bays.
  const joints = f => { for (let y = 1; y < E; y += .95) pane(b, f, 0, f.L, y, y + .05, .015, '#9d9c99'); }, run = [];
  const at = (a, c, k, m) => [a[0] + (c[0] - a[0]) * k / m, a[1] + (c[1] - a[1]) * k / m];
  for (let i = 0; i < 6; i++) run.push([F[i], F[i + 1], i < 2 ? 'stone' : 'blue']);
  for (let i = 0; i < 8; i++) run.push([at(F[6], F[7], i, 8), at(F[6], F[7], i + 1, 8), 'strip']);
  for (const [l, r, kind] of run) { const f = wallFrame(r, l), L = f.L; rib(b, f, L - .1, L + .1, 0, E, 0, .3, fin, { under: false });
    if (kind === 'stone') { joints(f); const u = L * .42; pane(b, f, u, u + 1.9, .2, 3, .05, '#35424c', GLASS); pane(b, f, u, u + 1.9, 3, 4.6, .05, teal, LIT); pane(b, f, u, u + 1.9, 4.6, 7.8, .05, '#8b8881'); for (const y of [1, 2]) pane(b, f, u, u + 1.9, y, y + .08, .09, fin); pane(b, f, u + .92, u + 1, .2, 7.8, .09, '#c5c5c1'); }
    else if (kind === 'blue') { pane(b, f, 0, L, 4.7, E, .06, blue, GLASS); pane(b, f, 0, L, 9.6, E, .08, '#2f78b4', GLASS); for (const y of [7, 9.6, 10.6]) pane(b, f, 0, L, y, y + .06, .12, '#5794c4'); pane(b, f, 0, L, .1, 4.4, .06, '#22343f', GLASS); pane(b, f, .2, L - .2, 2.6, 2.85, .1, '#c9cbc9'); }
    else { joints(f); const u = L - 2, w = 1.7; pane(b, f, u, u + w, 4.7, E, .05, teal, b.rng() < .5 ? LIT : GLASS); for (const y of [5, 8.7]) { pane(b, f, u, u + w, y, y + 1.8, .09, pane2, GLASS); pane(b, f, u + w / 2 - .04, u + w / 2 + .04, y, y + 1.8, .12, fin); } for (const y of [6.8, 7.7, 8.6, 10.5]) pane(b, f, u, u + w, y, y + .07, .12, fin);
      pane(b, f, 0, L, .15, 4.1, .06, '#2b464c', b.rng() < .4 ? LIT : GLASS); for (const s of [.33, .66]) pane(b, f, L * s, L * s + .07, .15, 4.1, .1, '#aab4b4'); } }
  // Entrance: glass doors between white columns under a long black canopy with the name of the building on it.
  prism(b, [[-22, 11.2], [-14.5, 9.6], [-1, 9.6], [-1, 13.2], [-6, 15], [-13, 15.8], [-20, 14.6]], 4.4, 4.95, dark, { bottom: true }); for (const [x, z] of [[-18.6, 13.6], [-13.6, 14.6], [-8.4, 14.2], [-2, 12.4]]) box(b, x - .22, x + .22, -3, 4.4, z - .22, z + .22, fin, { top: false });
  for (const x of [-15.4, -12.4]) { const f = wallFrame([x + 1.2, 10.4], [x - 1.2, 10.4]); pane(b, f, 0, 2.4, .1, 2.5, .3, '#b7c9c6', LIT); pane(b, f, 1.17, 1.23, .1, 2.5, .33, fin); }
  letters(b, '연구행정동', { x: -9, y: 5.05, z: 15, h: .62, hex: '#eceeee', depth: .1 }); 
  // The number of the building in plain strokes.
  for (const [x, z, w, y, h] of [[17, 10.16, .18, 0, 1], [17.6, 10.15, .18, 0, 1], [18.12, 10.13, .18, 0, 1], [17.6, 10.14, .7, 0, .18], [17.6, 10.14, .7, .82, .18], [19.12, 10.09, .18, 0, 1], [18.7, 10.1, .6, 0, .18], [18.7, 10.1, .6, .41, .18], [18.7, 10.1, .6, .82, .18]]) box(b, x, x + w, 12 + y, 12 + y + h, z - .1, z + .06, '#2456a6');
  box(b, -21, 3, -3, .1, 9, 19, '#b9b8b3');
  // Low glass hall that curves out in front of the right wing.
  const G = [[3.4, 9.2], [7, 11.8], [11.5, 13.6], [16.5, 14.6], [21.5, 15], [26.5, 14.8], [31, 13.6], [34, 11.8], [34, 9.2], [30, 8.6]]; prism(b, G, -5, 5.7, green, { bucket: GLASS, roofHex: '#b9bdbb' });
  for (let i = 0; i < 8; i++) { const f = wallFrame(G[i + 1], G[i]), k = round(f.L / 1.5); pane(b, f, 0, f.L, 4.2, 5.7, .04, '#8fc0bd', i % 3 ? LIT : GLASS); for (let j = 0; j < k; j++) pane(b, f, f.L * j / k - .04, f.L * j / k + .04, 0, 5.7, .08, '#c3d3d1'); rib(b, f, 0, f.L, 5.7, 5.95, -.1, .15, '#a9b6b5'); pane(b, f, 0, f.L, -.5, .3, .1, '#8c8d8a'); }
  // Left wing: two storeys, grey piers, broad dark roof band, then the brick box.
  const L = [[-55.6, 22.4], [-41.3, 8.7], [-30, 22.8], [-45.4, 35.6]]; prism(b, L, -5, 6.6, stone, { top: false }); prism(b, inset(L, .3), 6.6, 8.9, '#5f6266', { bottom: true, roofHex: roof });
  for (const [p, q] of edges(L)) { const f = wallFrame(p, q), k = round(f.L / 4.6), w = f.L / k; for (let i = 0; i < k; i++) { rib(b, f, i * w, i * w + 1, 0, 6.6, 0, .14, '#74777b', { under: false }); pane(b, f, i * w + 1, i * w + 2.4, 4.4, 6.4, .05, teal, GLASS); pane(b, f, i * w + 1, i * w + 2.4, .8, 2.7, .05, '#5b7f83', b.rng() < .4 ? LIT : GLASS); } }
  const B = [[-35.6, 25.8], [-28.2, 18.2], [-24.2, 22], [-31.2, 29.2]]; prism(b, B, -5, 9.3, brick, { roofHex: '#8f4531' }); for (const [p, q] of edges(B)) { const f = wallFrame(p, q); for (let y = .8; y < 9.2; y += .8) pane(b, f, 0, f.L, y, y + .05, .02, '#8d3a22'); }
  // Behind: plant box, planted passage, paved court, east stair and the long laboratory slab.
  prism(b, [[-40, -2], [-26.6, -9.1], [-20.9, -1.1], [-31.8, .8], [-36.4, 4.6]], -5, 9.4, '#c7c9c7', { roofHex: roof });
  prism(b, [[-20.5, -27.4], [-11.2, -27.4], [-9.2, -8.4], [-16.3, -3.1]], -5, 4.6, stone, { roofHex: '#b0a68f' }); for (let i = 0; i < 9; i++) box(b, -19 + i * .4, -11.4 + i * .1, 6.9, 7.1, -26 + i * 1.9, -25.8 + i * 1.9, '#9a8f7c'); for (const [x, z] of [[-18.8, -26], [-11.6, -26], [-15.6, -10.6], [-10.7, -10.6]]) box(b, x - .1, x + .1, 4.6, 7, z - .1, z + .1, '#8a806e');
  prism(b, [[-9.6, -26.6], [18, -28], [18, -8.4], [-8, -8.4]], -4, .2, '#d9c8b4'); for (const [x, z] of [[-2, -20], [4, -14], [11, -20]]) box(b, x - 1.9, x + 1.9, .2, .75, z - 1.9, z + 1.9, '#7c5a48');
  prism(b, [[18.6, -8.2], [18.6, -16.4], [30.6, -15.6], [30, -8.2]], -5, 5, '#c7c9c7', { roofHex: roof });
  const S = [[-55, -40], [26.6, -45.4], [27.6, -29.4], [-28, -26.6], [-54, -25]]; prism(b, S, -5, 12, stone, { roofHex: roof }); parapet(b, S, 12, .5, metal, { t: .4 }); windowsAll(b, S, { floors: 3, fh: 3.9, bay: 3.2, style: 'ribbon', sill: 1, head: .9, glass: '#4a6670', frame: fin, lit: .3 });
  prism(b, [[27.6, -29.4], [26.6, -45.4], [33, -43], [33.4, -31]], -5, 4.2, '#9a9c9c');
  for (const [x, z, s] of [[-39, 37, 1.15], [-32.5, 33.5, 1], [-24.5, 29.4, 1.2]]) addKoreanPine(b, { x, z, y: 0, scale: s, seed: round(x + 90), detail: 'low' });
  await finishSite(b, { id: 'tech-cheongju-ochang', name: '오창과학산업단지 한국기초과학지원연구원', en: 'Korea Basic Science Institute, Ochang Science Complex', ...cheongju, lat: 36.72213, lon: 127.43745, ry: -.62,
    footprint: [[-57, -42], [27, -47], [34.6, -44], [34.6, 12.4], [27, 15.6], [16, 15.4], [-1, 14], [-13, 16.4], [-22, 22], [-31, 30], [-45, 37], [-57, 23], [-42, 7], [-41, -3], [-30, -10], [-30, -24], [-56, -24]],
    coll: [{ pts: M, h: T }, { pts: G, h: 5.7 }, { pts: W, h: 8.7 }, { pts: L, h: 8.9 }, { pts: B, h: 9.3 }, { pts: S, h: 12.5 }, { pts: [[-20.5, -27.4], [-11.2, -27.4], [-9.2, -8.4], [-16.3, -3.1]], h: 4.6 }, { pts: [[-40, -2], [-26.6, -9.1], [-20.9, -1.1], [-31.8, .8], [-36.4, 4.6]], h: 9.4 }],
    notes: 'Building 103 of the Ochang site of the Korea Basic Science Institute, Yeonguindanji-ro 162 in the Ochang Science Industrial Complex (address and coordinates of the site from https://www.ktriptips.com/kor/tourspot/2554350). The place formerly stood on an estimated point in the shopping streets 0.8 km away; it now shows a real institute of the complex. Position, outline, curved front, flying roof with four openings, low curved glass hall, brick coloured block, rear slab, passage and paved court compared with satellite imagery and the mapped outline. Front compared with a public photograph (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=2d9fad1f-737e-4751-a452-dda8f7536c7e): three storeys, pale stone with tall window strips and white uprights, four blue glass bays over a black canopy, dark metal roof band with the number 103, green glass hall, two storey left wing, tall pines on the lawn. The name on the canopy is read from a small and unclear picture. Heights are read off by proportion and are estimates; the back, sides, laboratory slab, passage and pine positions are estimates too. No imagery or logos.' });
};

// Osong medical complex: the long seven storey block on the main road with a low hall under a pale roof at its east end.
sites['tech-cheongju-osong-bio'] = async () => {
  const b = builder(73), wall = '#cfccc3', stone = '#a9a498', roof = '#c9bda8', frame = '#d9dad6', glass = '#46616d', H = 29.4, fh = 4.2;
  const P = [[-46, -17.4], [18.6, -17.4], [18.6, 12.6], [-46, 12.6]]; prism(b, P, -5, H, wall, { roofHex: roof }); parapet(b, P, H, 1.1, '#dcdad2', { t: .5 });
  // Ground floor glass, six floors of window bands, solid stair cores near both ends.
  for (const [p, q] of edges(P)) { const long = p[1] === q[1]; windows(b, p, q, { y0: .3, floors: 1, fh: 4, bay: 3.2, style: 'curtain', glass, frame: stone, lit: .5, margin: 1 }); windows(b, p, q, { y0: fh, floors: 6, fh, bay: 3.2, style: 'ribbon', sill: 1, head: 1, glass, frame, lit: .35, margin: long ? 1.4 : 3 });
    const f = wallFrame(p, q); if (long) for (const u of [7, f.L - 13]) rib(b, f, u, u + 5.4, 0, H + .4, 0, .5, stone, { under: false }); }
  // Front layer: a slim glass screen over the lower floors that runs on as the wall of the hall garden.
  box(b, -30, 18.6, -5, 9, 12.4, 15.2, frame, { roofHex: '#8c948f' }); windows(b, [18.6, 15.2], [-30, 15.2], { y0: .4, floors: 2, fh: 4.2, bay: 2.7, style: 'curtain', glass: '#4d6e79', frame, lit: .55 });
  // Roof: long plant storey, two glazed skylights, machines.
  box(b, -44, -6, H, H + 3.4, -6.4, 2.2, '#a9aaa4', { roofHex: '#a19f94' }); for (const z of [-15, 3.6]) { box(b, -5, 6, H, H + 2.4, z, z + 6.6, '#5b747c', { bucket: GLASS, roofHex: '#6d8890' }); for (let i = 0; i < 6; i++) box(b, -4.8 + i * 1.9, -4.6 + i * 1.9, H + 2.4, H + 2.6, z, z + 6.6, frame); }
  for (const [x, z, w, d] of [[-40, -14, 5, 3], [-28, -13, 4, 5], [9, -12, 5, 5], [9, -2, 6, 4], [8, 6, 4, 4]]) box(b, x, x + w, H, H + 1.7, z, z + d, '#8e938f');
  // Lower link with a planted roof and the hall with its garden wall.
  box(b, 18.6, 27.6, -5, 12.6, -15, 12.6, wall, { roofHex: '#8e8566' }); windows(b, [27.6, 12.6], [18.6, 12.6], { floors: 3, fh, bay: 2.8, style: 'curtain', glass, frame, lit: .5 }); for (const x of [23.4, 25.6]) box(b, x, x + .5, 12.6, 14, -14, 12, frame);
  box(b, 27.6, 53, -5, 9.6, -14.5, 7.1, stone, { roofHex: '#dfe2e2' }); prism(b, rect(27.2, 53.4, -14.9, 7.5), 9.6, 10.4, '#dfe2e2', { bottom: true });
  for (const [p, q] of [[[53, 7.1], [27.6, 7.1]], [[53, -14.5], [53, 7.1]], [[27.6, -14.5], [53, -14.5]]]) { const f = wallFrame(p, q), k = round(f.L / 3.1); for (let i = 0; i < k; i++) rib(b, f, f.L * i / k + .4, f.L * i / k + .75, 0, 9.6, 0, .3, wall, { under: false }); }
  windows(b, [50, 7.1], [31, 7.1], { y0: .2, floors: 1, fh: 4.4, bay: 2.4, style: 'curtain', glass, frame, lit: .7 });
  box(b, 27.6, 53, -5, .12, 7.1, 17.7, '#8a6a52'); box(b, 18.6, 53, -5, 1.6, 17.1, 17.7, frame); box(b, 18.6, 27.6, -5, .12, 12.6, 17.1, '#bdb8ad');
  // Entrance under a flat canopy.
  box(b, -15, -1, 4.2, 4.8, 15.2, 19, '#e3e4e0'); box(b, -14.4, -1.6, 4.14, 4.2, 15.6, 18.6, '#efe7cf', { bucket: LIT, bottom: true }); for (const x of [-14.2, -1.8]) box(b, x - .25, x + .25, -4, 4.2, 18.2, 18.7, frame);
  { const f = wallFrame([-4, 15.2], [-12, 15.2]); pane(b, f, 0, 8, .2, 3.4, .22, '#d6cba8', LIT); for (let i = 0; i <= 4; i++) pane(b, f, i * 2 - .05, i * 2 + .05, .2, 3.4, .26, '#6a7175'); }
  box(b, -17, 1, -4, .1, 15.2, 20, '#bdb8ad'); letters(b, '오송첨단의료복합단지', { x: -8, y: 4.95, z: 18.9, h: .85, hex: '#33434c', depth: .12 });
  await finishSite(b, { id: 'tech-cheongju-osong-bio', name: '청주 오송첨단의료복합단지', en: 'Osong Advanced Medical Complex, Cheongju', ...cheongju, lat: 36.633997, lon: 127.324856, ry: -.4,
    footprint: [[-47, -19], [54, -19], [54, 18.4], [2, 20], [-18, 20], [-47, 14]], coll: [[-45.9, 18.6, -17.2, 12.6, H], [-30, 18.6, 12.4, 15, 9], [18.6, 27.6, -15, 12.6, 12.6], [27.6, 52.8, -14.4, 7, 10.4]],
    notes: 'The tallest block of the core campus of the Osong medical complex, on the main road. Taken to be the Communication and Venture Research Centre: 20,383 m2, seven storeys and one basement, planned for forums, research and teaching (https://www.ajunews.com/view/20121014000270); storeys, floor area, the hall at its end and the long shadow fit, but no source names this very outline, so the building carries only the name of the complex. The place formerly stood on an estimated point 0.3 km away. Position, outline, roof plant, two skylights, lower link, pale roofed hall and the front layer compared with satellite imagery and the mapped outline. No ground photograph was available: heights, windows, wall materials and colours, stair cores, canopy, entrance and lettering are estimates. No imagery or logos.' });
};

// Daejeon post office: a long seven storey block along Daejeon-ro with a rounded corner, a pale frame round its roof and a red strip at the street.
sites['civic-daejeon-central-post'] = async () => {
  const b = builder(74), pale = '#c8c9c6', band = '#a5a8a8', glass = '#3a4c58', red = '#c2382c', H = 29.4, fh = 4.2, x0 = -26.4, x1 = 26.6, z0 = -11.8, z1 = 11.8, r = 8;
  const arc = ellipse(x1 - r, z1 - r, r, r, 9, 0, Math.PI / 2), P = [[x0, z0], [x1, z0], ...arc, [x0, z1]];
  prism(b, P, -4.5, H, pale, { roofHex: '#b7b3a9' });
  // Glass front and rounded corner, floor bands on every side, solid back.
  for (const [p, q] of edges(P)) { const L = hypot(p[0] - q[0], p[1] - q[1]), f = wallFrame(p, q), back = p[1] === z0 && q[1] === z0, end = p[0] === q[0] && p[0] === x0;
    if (L < 6 || (p[1] === z1 && q[1] === z1)) { for (let k = 1; k < 7; k++) { pane(b, f, 0, f.L, k * fh, k * fh + 3.3, .05, glass, b.rng() < .3 ? LIT : GLASS); rib(b, f, 0, f.L, k * fh + 3.3, (k + 1) * fh, 0, .16, band, { ends: false, under: false }); } pane(b, f, 0, f.L, .2, 3.6, .05, '#34505c', b.rng() < .6 ? LIT : GLASS);
      const m = max(1, round(L / 1.6)); for (let i = 0; i < m; i++) pane(b, f, L * i / m - .04, L * i / m + .04, .2, H - .4, .18, '#8f9ba1'); }
    else windows(b, p, q, { floors: 7, fh, bay: end ? 2.4 : 3.2, style: 'ribbon', sill: 1.1, head: .9, glass: '#38464f', frame: end ? band : pale, lit: .3, margin: back ? 3 : .7 }); }
  // Pale double frame round the front, the corner and the north end, running on past the back.
  const o = inset(P, .5), i = inset(P, -2.2); prism(b, o, H, H + 2, '#d5d6d3', { top: false }); flat(b, o, H, '#b2b4b2', { up: false, holes: [inset(P, -.05)] }); flat(b, o, H + 2, '#d9dad7', { holes: [i] });
  for (const [q, p] of edges(i)) b.pushQuad(WALL, [q[0], H, q[1]], [p[0], H, p[1]], [p[0], H + 2, p[1]], [q[0], H + 2, q[1]], pale);
  box(b, x1 - 3.4, x1 + .4, H, H + 2, z0 - 8.5, z0 - .4, '#d5d6d3', { bottom: true });
  // Roof: planted patch, plant rooms and tanks.
  flat(b, rect(-5, 10, z0 + 2.6, z0 + 7.6), H + .08, '#84934e'); box(b, -14, -3, H, H + 3.6, -2, 5, '#a29f97'); box(b, 9, 15, H, H + 2.8, 0, 5, '#aaa79e'); for (const [x, z] of [[-22, -7], [-22, -2], [-17, -7], [18, -6], [2, 1]]) box(b, x, x + 3, H, H + 1.8, z, z + 2.6, '#8b8f8e');
  // Street side: red strip over the shop front, glazed entrance near the corner.
  box(b, x0 + .4, 6, 3.7, 4.5, z1, z1 + 1.7, red); box(b, 15.4, 19, 3.7, 4.5, z1, z1 + 1.7, red, { ends: false }); box(b, 6.4, 15, 4.2, 4.9, z1, z1 + 3.2, '#d9dad7'); box(b, 6.8, 14.6, 4.14, 4.2, z1 + .3, z1 + 2.9, '#efe7cf', { bucket: LIT });
  for (const x of [6.8, 14.6]) box(b, x - .2, x + .2, -3, 4.2, z1 + 2.5, z1 + 2.9, pale, { top: false }); { const f = wallFrame([14, z1], [7.4, z1]); pane(b, f, 0, f.L, .1, 3.3, .24, '#d8cda9', LIT); for (let k = 0; k <= 4; k++) pane(b, f, f.L * k / 4 - .05, f.L * k / 4 + .05, .1, 3.3, .28, '#59636a'); }
  box(b, 6, 15.4, -4, .12, z1, z1 + 3.4, '#b1aca2'); letters(b, '대전우체국', { x: -10, y: H + .35, z: z1 + .52, h: 1.3, hex: '#b5362b', depth: .16 }); letters(b, '우체국', { x: 10.7, y: 4.98, z: z1 + 3, h: .8, hex: '#b5362b', depth: .1 });
  await finishSite(b, { id: 'civic-daejeon-central-post', name: '대전우체국', en: 'Daejeon Post Office', gu: '대전 동구', enGu: 'Dong-gu, Daejeon', lat: 36.328489, lon: 127.433786, ry: 2.0003,
    footprint: [[-27, -12.4], [23, -12.4], [23, -20.4], [27.4, -20.4], [27.4, 6], [22, 12.6], [15.5, 15.2], [6, 15.2], [6, 13.6], [-27, 13.6]], coll: [{ pts: P, h: H + 2 }],
    notes: 'Daejeon Post Office, Daejeon-ro 757 in Won-dong, Dong-gu, about 400 m from exit 1 of Daejeon station (https://www.koreapost.go.kr/300/subIndex/2276.do); building of 2005 with seven storeys, two basements and 13,942 m2 on the site used since 1922 (https://www.koreapost.go.kr/300/subIndex/4682.do). The place formerly stood on an estimated point in Jung-gu 0.8 km away. The building is identified by road, distance from the station, storeys and floor area against the mapped outline, not by a labelled map. Position, outline, rounded corner, pale roof frame that runs on past the north west corner, roof garden, dark glass on the street side, seven bands of windows on the south end and the red strip at street level compared with satellite imagery. No ground photograph was available: heights, window divisions, entrance, back, wall colours and the place of the lettering are estimates. No imagery, emblem or logos.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
