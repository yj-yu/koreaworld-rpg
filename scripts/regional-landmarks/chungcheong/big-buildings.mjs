// Three large modern buildings: Daejeon station, the Expo tower beside the department store in Daejeon, and the main hall of the
// Culture Factory in Cheongju. Outlines from the map and satellite imagery, fronts compared with public photographs, heights as noted.
// Run: node scripts/regional-landmarks/chungcheong/big-buildings.mjs [id ...]
import { createHeritageBuilder } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, prism, flat, parapet, wallFrame, pane, rib, windows, tube, sheet, letters, ellipse, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {}, { PI, sin, cos, min, max } = Math;
const mk = seed => createHeritageBuilder({ seed, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 } });
const box = (b, x0, x1, z0, z1, y0, y1, hex, o) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, o);
const lerp = (a, c, t) => a + (c - a) * t;
// Walls of a box by the side they face.
const front = (x0, x1, z) => wallFrame([x1, z], [x0, z]), back = (x0, x1, z) => wallFrame([x0, z], [x1, z]);
const west = (x, z0, z1) => wallFrame([x, z1], [x, z0]), east = (x, z0, z1) => wallFrame([x, z0], [x, z1]);
const pick = (b, list) => list[Math.floor(b.rng() * list.length)];
// Glass wall: panes in a few tones, some lit, with floor bands and thin posts.
function glazing(b, f, u0, u1, rows, step, { tones, band = '#d9dcda', post = '#c8cdcd', lit = .25, bh = .3, pd = .16, pw = .1 }) {
  const n = max(1, Math.round((u1 - u0) / step)), s = (u1 - u0) / n;
  for (let k = 0; k + 1 < rows.length; k++) {
    let from = 0, hex = pick(b, tones), kind = b.rng() < lit ? LIT : GLASS;
    for (let i = 1; i <= n; i++) if (i === n || b.rng() < .45) { pane(b, f, u0 + from * s, u0 + i * s, rows[k], rows[k + 1], .04, hex, kind); from = i; hex = pick(b, tones); kind = b.rng() < lit ? LIT : GLASS; }
    rib(b, f, u0, u1, rows[k + 1] - bh, rows[k + 1], 0, .14, band, { ends: false });
  }
  for (let i = 0; i <= n; i++) rib(b, f, u0 + i * s - pw / 2, u0 + i * s + pw / 2, rows[0], rows.at(-1), .04, pd, post, { under: false });
}

// ---- Daejeon station ------------------------------------------------------------------------------------------------
// Local -x looks at the plaza on Jungang-ro, +x at the east plaza, the tracks run along z under the hall and the car deck.
sites['daejeon-station-ktx'] = async () => {
  const b = mk(31), coll = [], white = '#e6e6e1', steel = '#aeb7bb', dark = '#33424d', red = '#c01f27', SOF = 10.8;
  const tones = ['#2f5f8a', '#3b6f99', '#274f74', '#4a7fa6', '#22435f'];
  const solid = (x0, x1, z0, z1, h, hex) => { box(b, x0, x1, z0, z1, -5, h, hex); coll.push([x0, x1, z0, z1, h]); };
  // Parts that stand on the ground. The rails and the road below the deck stay open.
  solid(-75, -48, -55, 24, 15.6, '#d5d5d0'); solid(78, 89, -54, 24, 14.6, '#d3d0c8'); solid(-51, -48, 56, 85, SOF, '#a9a9a3');
  for (const x of [-28, -6, 21.5, 40]) for (const z of [-47, -16, 15, 59, 77]) {
    box(b, x - .75, x + .75, z - .72, z + .72, -5, SOF, '#a5a8a6', { top: false }); box(b, x - 2, x + 2, z - 1.6, z + 1.6, SOF - 1.2, SOF, '#c3c5c2', { top: false, bottom: true });
    coll.push([x - .75, x + .75, z - .72, z + .72, SOF]);
  }
  box(b, 77.99, 79.4, 58.3, 59.7, -5, SOF, '#a5a8a6', { top: false }); coll.push([77.99, 79.4, 58.3, 59.7, SOF]);
  // Hall over the tracks, in the parts that show from above: beige flat roofs, a barrel of grey metal and the large brown roof.
  box(b, -48, 78, -57, 15, SOF, 14.4, '#d2d3cf', { bottom: true, roofHex: '#b9ab92' });
  prism(b, [[-48, -57], ...Array.from({ length: 9 }, (_, i) => [-46 + i * 6, -57 - 7 * sin(PI * (i + .6) / 9.2)]), [4, -57]], SOF, 14.2, '#d8d4c9', { bottom: true, roofHex: '#c2ad8b' });
  box(b, 5, 74, -50, 8, 14.4, 19.2, '#dcdcd7', { roofHex: '#8d7450' }); parapet(b, rect(5, 74, -50, 8), 19.2, .7, '#e3e3de', { t: .5 });
  for (let i = 1; i < 11; i++) flat(b, rect(5.5 + i * 6.2, 5.62 + i * 6.2, -49, 7), 19.24, '#a58d68');
  for (let i = 1; i < 9; i++) flat(b, rect(6, 73.5, -49.5 + i * 6.3, -49.38 + i * 6.3), 19.26, '#a58d68');
  glazing(b, front(5, 74, 8), 1, 68, [14.8, 18.4], 4.2, { tones, lit: .3 }); glazing(b, back(5, 74, -50), 1, 68, [14.8, 18.4], 4.2, { tones, lit: .3 });
  box(b, -39, 5, -32, 9, 14.4, 15.4, '#c9ccca');
  sheet(b, (u, v) => [-39 + 43.6 * u, 15.4 + 5.4 * sin(PI * v) ** .8, 9 - 41 * v], 1, 12, (u, v) => (v < .3 ? '#c3bdb2' : v < .6 ? '#8d9294' : '#6e7477'));
  for (const x of [-39, 4.6]) for (let i = 0; i < 12; i++) { const p = v => [x, 15.4 + 5.4 * sin(PI * v) ** .8, 9 - 41 * v], q = [p(i / 12), p((i + 1) / 12)]; b.pushTri(GLASS, [x, 15.4, -11.5], ...(x > 0 ? q : q.reverse()), '#4b626e'); }
  for (const x of [-35.5, -17.2, .4]) sheet(b, (u, v) => [x + 2.4 * u, 15.5 + 5.4 * sin(PI * (.1 + v * .8)) ** .8, 9 - 41 * (.1 + v * .8)], 1, 9, '#2a3a40', { bucket: GLASS });
  box(b, -39, 5, -36, -33, 14.4, 18, '#8b8aa6'); for (let i = 0; i < 5; i++) box(b, -38 + i * 8.7, -31 + i * 8.7, -48, -38, 14.4, 15.5, i % 2 ? '#39525a' : '#526c70', { bucket: GLASS });
  box(b, -56, -37, -52, -20, 14.4, 19.6, '#dcd9d0', { roofHex: '#a08c6c' }); parapet(b, rect(-56, -37, -52, -20), 19.6, .8, white);
  for (const z of [-44, -36, -28]) box(b, -51, -43, z - 2.6, z + 2.6, 19.6, 21.6, '#c9cccc');
  box(b, -73, -57, -7, 7, 15.6, 18.2, '#cfc7b8', { roofHex: '#a48f72' }); box(b, -72, -50, 12, 23.6, 15.6, 16.6, '#efede6'); for (let i = 0; i < 8; i++) box(b, -71 + i * 2.7, -70.4 + i * 2.7, 12.2, 23.4, 16.6, 16.9, '#d8d6cf');
  box(b, -48, 76, 8, 15.2, 14.4, 15.4, '#f0eee7');
  glazing(b, front(-48, 78, 15.2), 1, 125, [11.8, 14.2], 5, { tones, lit: .3 });
  // West front: two rows of blue glass over a white band, a darker ground floor, a red beam that turns down at the right.
  const W = west(-75, -55, 24), Lz = z => 24 - z;
  glazing(b, W, .4, 78.6, [.6, 3.6, 6.3], 2.6, { tones: ['#1f3d57', '#2a5073', '#1b3247', '#345f82'], band: '#5b6b75', lit: .45 });
  rib(b, W, 0, 79, 6.3, 7.5, 0, .7, '#f0f0ec'); glazing(b, W, .4, 78.6, [7.5, 11, 14.8], 2.6, { tones, band: '#9fb0ba', lit: .3 });
  rib(b, W, 0, 79, -4, .6, 0, .3, '#9a9c98');
  for (const z of [-34, -6, 6]) { rib(b, W, Lz(z) - 3.4, Lz(z) + 3.4, 3.2, 3.6, 0, 2.2, white); pane(b, W, Lz(z) - 3, Lz(z) + 3, .62, 3.1, .22, '#ffe7b6', LIT); for (let i = 0; i <= 5; i++) pane(b, W, Lz(z) - 3 + i * 1.2 - .06, Lz(z) - 3 + i * 1.2 + .06, .62, 3.1, .26, dark); }
  rib(b, W, Lz(-34.6), Lz(-51.4), 9.2, 14.5, 0, .5, '#1f3a57'); // plain board, so that the lit letters stay readable at night
  letters(b, '대전역', { x: -75.8, y: 11.2, z: -43, h: 2.9, hex: '#f6f8f8', bucket: LIT, dir: [0, 1], weight: .14, depth: .3 });
  letters(b, 'DAEJEON STATION', { x: -75.8, y: 9.5, z: -43, h: 1, hex: '#eef3f5', bucket: LIT, dir: [0, 1], weight: .13, depth: .15 });
  box(b, -78.4, -76, -14, 24.6, 8.3, 9.9, red, { bottom: true });
  { const P = y => [[-78.4, lerp(21.6, 17.4, (y + 4) / 12.3)], [-76, lerp(21.6, 17.4, (y + 4) / 12.3)], [-76, 24.6], [-78.4, 24.6]], A = P(-4), B = P(8.3); // the leg widens upwards
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(WALL, [A[j][0], -4, A[j][1]], [A[i][0], -4, A[i][1]], [B[i][0], 8.3, B[i][1]], [B[j][0], 8.3, B[j][1]], red); } coll.push([-78.4, -76, 19.5, 24.6, 9.9]); }
  // The long white wing over the front. It runs past the building to the south, thin at the north tip.
  { const Z0 = -61, Z1 = 58, top = z => 17.9 + 1.1 * (z - Z0) / (Z1 - Z0), t = z => .7 + 2.1 * min(1, (z - Z0) / 60), n = 20, at = i => lerp(Z0, Z1, i / n), X = z => -89 + 3 * max(0, (-40 - z) / 21);
    sheet(b, (u, v) => { const z = lerp(Z0, Z1, v), x = lerp(X(z), -74.4, u); return [x, top(z) - .5 - t(z) * sin(u * PI / 2) ** 1.3, z]; }, 6, n, '#dedfdc');
    for (let i = 0; i < n; i++) { const a = at(i), c = at(i + 1);
      b.pushQuad(WALL, [X(a), top(a) - .5, a], [X(c), top(c) - .5, c], [X(c), top(c), c], [X(a), top(a), a], '#f4f3ee');
      for (const [p, q, hex] of [[X, () => -79, i % 2 ? '#f3f1ea' : '#eeece4'], [() => -79, () => -74.4, '#c9c1ae']]) b.pushQuad(WALL, [p(c), top(c), c], [q(c), top(c), c], [q(a), top(a), a], [p(a), top(a), a], hex);
      b.pushQuad(WALL, [-74.4, top(c) - .5 - t(c), c], [-74.4, top(a) - .5 - t(a), a], [-74.4, top(a), a], [-74.4, top(c), c], '#d9d8d1'); }
    for (const z of [Z0, Z1]) for (let i = 0; i < 6; i++) { const y = u => top(z) - .5 - t(z) * sin(u * PI / 2) ** 1.3, x = u => lerp(X(z), -74.4, u), p = i / 6, q = (i + 1) / 6, V = [[x(p), y(p), z], [x(q), y(q), z], [x(q), top(z), z], [x(p), top(z), z]]; b.pushQuad(WALL, ...(z > 0 ? V : V.reverse()), '#ecebe5'); }
    for (let z = -52; z < 24; z += 7) box(b, -84.2, -83.8, z, z + 3, top(z) - 1.4 - t(z) * .4, top(z) - 1.36 - t(z) * .4, '#fff0cf', { bucket: LIT, bottom: true, top: false });
    for (const x of [-79.6, -76.6]) { tube(b, [[x, -4, 55.3], [x, 17, 55.3]], .4, '#d9dbd9', { sides: 8 }); coll.push([x - .4, x + .4, 54.9, 55.7, 16]); } }
  // Green glass shelter from the plaza to the doors.
  { const x0 = -110, x1 = -91, z0 = -17, z1 = -7, y = x => 3.9 + .5 * (x - x0) / (x1 - x0);
    b.pushQuad(GLASS, [x0, y(x0), z1], [x1, y(x1), z1], [x1, y(x1), z0], [x0, y(x0), z0], '#5f8f7c'); b.pushQuad(GLASS, [x0, y(x0) - .06, z0], [x1, y(x1) - .06, z0], [x1, y(x1) - .06, z1], [x0, y(x0) - .06, z1], '#557f70');
    for (let i = 0; i <= 6; i++) { const x = lerp(x0, x1, i / 6); tube(b, [[x, y(x), z0 - .3], [x, y(x), z1 + .3]], .09, '#3f6a5b', { sides: 4 }); for (const z of [z0 + .4, z1 - .4]) if (i % 2 === 0) { tube(b, [[x, -1.5, z], [x, y(x), z]], .1, '#54645f', { sides: 6 }); coll.push([x - .12, x + .12, z - .12, z + .12, 3.8]); } }
    for (const z of [z0, z1]) tube(b, [[x0, y(x0), z], [x1, y(x1), z]], .12, '#3f6a5b', { sides: 4 }); }
  // East front.
  const E = east(89, -54, 24);
  glazing(b, E, .4, 77.6, [.6, 4.8, 9, 13.6], 3, { tones, lit: .35, bh: .5 }); rib(b, E, 0, 78, 4.9, 5.3, 0, 4, white); rib(b, E, 0, 78, 13.6, 14.8, 0, 1.6, white); rib(b, E, 0, 78, -4, .6, 0, .3, '#9a9c98');
  for (let z = -48; z < 24; z += 11) { tube(b, [[92.4, -4, z], [92.4, 4.9, z]], .32, '#c2c6c6', { sides: 8 }); coll.push([92.1, 92.7, z - .3, z + .3, 4.9]); }
  rib(b, E, 34, 44, 9.4, 13, 0, .9, '#1f3a57');
  letters(b, '대전역', { x: 90.7, y: 10, z: -15, h: 2.4, hex: '#f6f8f8', bucket: LIT, dir: [0, -1], weight: .14, depth: .3 });
  // Return wall over the three subway exits.
  { const f = front(-75, -48, 24); pane(b, f, 8, 19, 2.8, 6.4, .1, '#365e77', GLASS); for (const x of [-67, -63, -59, -56]) pane(b, f, -48 - x - .06, -48 - x + .06, 2.8, 6.4, .14, steel); rib(b, f, 7.6, 19.4, 6.4, 6.8, 0, .7, white); pane(b, f, 8, 19, 6.45, 6.7, .74, '#ffefcd', LIT); windows(b, [-48, 24], [-75, 24], { y0: 7.4, floors: 2, fh: 3.8, bay: 3, style: 'ribbon', glass: '#365e77' }); }
  // Car deck over the southern tracks with three rows of solar roofs.
  { const D = [[-54, 15.2], [79.4, 15.2], [79.4, 88], [-54, 88]]; prism(b, D, SOF, 11.7, '#b8b9b4', { bottom: true, roofHex: '#55585a' }); parapet(b, D, 11.7, 1.1, '#cfcfc9', { t: .25 });
    const bay = (x, z) => flat(b, rect(x - .06, x + .06, z, z + 4.8), 11.74, '#d5d6d2');
    for (const [z, a, c] of [[20, -50, 72], [31, -48, 6], [36.4, -48, 6], [48, -28, 6], [53.4, -28, 6], [64, -28, 6], [69.4, -28, 6], [82, -50, 76]]) for (let x = a; x < c; x += 5.2) bay(x, z);
    for (const z of [34, 50, 66]) { for (let i = 0; i < 6; i++) { const x = 8 + i * 8.6; b.pushQuad(GLASS, [x, 14.2, z + 5.4], [x + 8.2, 14.2, z + 5.4], [x + 8.2, 15.1, z - .6], [x, 15.1, z - .6], '#27384d'); b.pushQuad(WALL, [x, 14.12, z - .6 + 0], [x + 8.2, 14.12, z - .6], [x + 8.2, 14.1, z + 5.4], [x, 14.1, z + 5.4], '#8d9498'); box(b, x + 4, x + 4.2, z + 2.3, z + 2.5, 11.7, 14.6, steel, { top: false }); } }
    const paint = ['#e4e5e4', '#24272b', '#8f9598', '#e9e9e6', '#3a4149', '#7d2a2a', '#b9bdbd'];
    for (const [z, a, c] of [[20.2, -47.4, 72], [31.2, -45.4, 6], [48.2, -25.4, 6], [69.6, -25.4, 6], [82.2, -47.4, 74]]) for (let x = a; x < c; x += 2.6) if (b.rng() < .36) { const h = pick(b, paint); box(b, x - .85, x + .85, z, z + 4.3, 12, 12.75, h); box(b, x - .72, x + .72, z + 1, z + 3.4, 12.75, 13.35, '#1d2429', { bucket: GLASS }); } }
  await finishSite(b, { id: 'daejeon-station-ktx', name: '대전역 KTX 역사', en: 'Daejeon KTX Station', gu: '대전 동구', enGu: 'Dong-gu, Daejeon', lat: 36.3322422, lon: 127.4345185, ry: PI / 8, near: 2200, coll,
    footprint: [[-92, -57], [-50, -57], [-46, -65], [8, -65], [10, -58], [92, -58], [94, 25], [80, 26], [80, 60], [73, 60], [73, 89], [-55, 89], [-55, 59], [-92, 59], [-92, -5], [-113, -5], [-113, -18], [-92, -18]],
    notes: 'Original model by scripts/regional-landmarks/chungcheong/big-buildings.mjs. Station outline from OpenStreetMap contributors (ODbL), way 254986473. Position, roof parts, car deck and the long white wing compared with satellite imagery. West front (blue glass over a white band, red beam with one leg, white wing roof, sign place, green shelter) compared with a public photograph at korean.visitkorea.or.kr (subway trip article on Daejeon). All heights, the supports between the tracks, the east front, inner sides, cars, solar roofs and night lighting are estimates. The curved car ramp and the flower clock are left out. Rails and platforms are drawn by the game.' });
};

// ---- Expo tower -----------------------------------------------------------------------------------------------------
sites['daejeon-expo-tower'] = async () => {
  const b = mk(47), coll = [], H = 190, N = 43, fh = H / N, E = 23.2, W0 = -27.5, W1 = -4.8, Z0 = -18.4, Z1 = 19;
  const X = y => lerp(W0, W1, max(0, y) / H), champ = '#c9b299', pale = '#d8d0c4', bronze = ['#4a3d30', '#5a4a38', '#3b332b', '#66543e'];
  const sky = ['#7f929e', '#91a3ad', '#6c818f', '#a3b1b8', '#5d7483'], warm = ['#8b8580', '#9a9087', '#7b7a7b', '#a89b8d'];
  // Frame between two leaning corners, u in metres at the foot.
  const lean = (p, q) => { const a = p(0), c = q(0), L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = [(c[1] - a[1]) / L, -(c[0] - a[0]) / L];
    return { L, at: (u, y, d = 0) => { const P = p(y), Q = q(y); return [lerp(P[0], Q[0], u / L) + n[0] * d, y, lerp(P[1], Q[1], u / L) + n[1] * d]; } }; };
  const SE = () => [E, Z1], NE = () => [E, Z0], SW = y => [X(y), Z1], NW = y => [X(y), Z0];
  const faces = { s: lean(SE, SW), w: lean(SW, NW), n: lean(NW, NE), e: lean(NE, SE) };
  for (const [k, f] of Object.entries(faces)) {
    const side = k === 's' || k === 'n';
    pane(b, f, 0, f.L, -3, .4, 0, '#8d8981');
    for (let i = 0; i < N; i++) {
      const y = .4 + i * (H - .4) / N, t = y + (H - .4) / N, plant = i > 19 && i < 25 && !side, low = i < 7 && k === 'w';
      const tones = plant ? (k === 'w' ? ['#4b3e35', '#584a3f'] : ['#b4b6b4', '#a4a8a8']) : low ? bronze : side ? warm : sky, m = plant ? 1 : 5;
      for (let j = 0; j < m; j++) { const c = f.L / m, s = m > 1 && j && j < m ? (b.rng() - .5) * 4 : 0; pane(b, f, j * c, (j + 1) * c + (j + 1 < m ? 0 : 0) + s * 0, y, t, .03, pick(b, tones), plant ? WALL : b.rng() < (i ? .24 : .8) ? LIT : GLASS); }
      rib(b, f, 0, f.L, t - .5, t, 0, .55, side ? champ : pale, { ends: false }); // ledge at every floor
      if (side) pane(b, f, 0, f.L, t - 1.25, t - .5, .07, champ);
    }
    const n = side ? 30 : 24;
    for (let i = 0; i <= n; i++) { const u = min(f.L - .12, max(.12, f.L * i / n)); b.pushQuad(WALL, f.at(u + .12, .4, .36), f.at(u - .12, .4, .36), f.at(u - .12, H, .36), f.at(u + .12, H, .36), side ? champ : pale); b.pushQuad(WALL, f.at(u, .4, .36), f.at(u, .4, 0), f.at(u, H, 0), f.at(u, H, .36), side ? '#a8927a' : '#a59d92'); }
  }
  // Roof: a ring of white frames around plant rooms and the landing pad.
  const x1 = W1, R = rect(x1, E, Z0, Z1);
  flat(b, R, H - 2.2, '#b9bbb7'); for (const f of [front(x1, E, Z1), back(x1, E, Z0), west(x1, Z0, Z1), east(E, Z0, Z1)]) { pane(b, f, 0, f.L, H, H + .02, 0, pale); b.pushQuad(WALL, f.at(0, H - 2.2, -.5), f.at(f.L, H - 2.2, -.5), f.at(f.L, H, -.5), f.at(0, H, -.5), pale); b.pushQuad(WALL, f.at(f.L, H, .1), f.at(0, H, .1), f.at(0, H, -.5), f.at(f.L, H, -.5), pale);
    for (let u = 1; u < f.L; u += 3) b.pushQuad(WALL, f.at(u + .4, H - 1.6, -.5), f.at(u, H - 1.6, -.5), f.at(u, H - 1.6, -3), f.at(u + .4, H - 1.6, -3), '#e6e6e1'); }
  box(b, -2.4, 3, -15, -6, H - 2.2, H + .6, '#d9c6a2'); box(b, 5, 19.5, -15.4, -11, H - 2.2, H + .8, '#dfe2e0'); box(b, 0, 18, 9.6, 15, H - 2.2, H + .4, '#d5d8d6'); box(b, 17.6, 20, -10, 8, H - 2.2, H, '#c5cac9');
  box(b, 3.9, 16.5, -8.6, 7.5, H + 2.2, 193, '#dccdb0', { bottom: true }); for (const x of [5, 15.4]) for (const z of [-7.4, 6.3]) box(b, x - .3, x + .3, z - .3, z + .3, H - 2.2, H + 2.2, '#b3b7b6', { top: false });
  flat(b, ellipse(10.2, -.5, 4.6, 4.6, 20), 192.95 + .04, '#f1efe9', { holes: [ellipse(10.2, -.5, 4, 4, 20)] }); for (const x of [8.7, 11.3]) flat(b, rect(x, x + .5, -2.4, 1.4), 192.99, '#f1efe9'); flat(b, rect(9.2, 11.3, -.8, -.2), 192.99, '#f1efe9');
  // River side: a white canopy over the doors, planters left and right.
  { const f = front(W0, E, Z1); box(b, 1, 9.8, Z1, 25, 4.1, 4.6, '#f3f3f0', { bottom: true }); box(b, 1.6, 9.2, Z1 + .5, 24.4, 4.02, 4.08, '#fff0d0', { bucket: LIT, top: false, bottom: true });
    pane(b, f, E - 9.4, E - 1.4, .4, 3.6, .4, '#ffe6b8', LIT); for (let i = 0; i <= 6; i++) pane(b, f, E - 9.4 + i * 1.33, E - 9.3 + i * 1.33, .4, 3.6, .45, '#5b5046');
    box(b, 0, 10.8, Z1, 25.6, -3, .14, '#c9c4b9'); for (const [a, c] of [[-25, -1.6], [12.4, 23.2]]) { box(b, a, c, 21.6, 24.6, -3, .55, '#b7b1a5'); box(b, a + .25, c - .25, 21.85, 24.35, .55, 1.15, '#4f6d3a'); } }
  for (let i = 0; i < 6; i++) coll.push([+X(H * i / 6).toFixed(2), E, Z0, Z1, i < 5 ? +(H * (i + 1) / 6).toFixed(1) : H]);
  await finishSite(b, { id: 'daejeon-expo-tower', name: '대전 엑스포 타워', en: 'Daejeon Expo Tower', gu: '대전 유성구', enGu: 'Yuseong-gu, Daejeon', lat: 36.37497, lon: 127.38332, ry: 0, h: 193, near: 2200, coll,
    farShapes: [['b', -11, -2, 1, 22, 195, 34, 0, 6389649], ['b', 11, -2, -1, 22, 195, 34, 0, 6455443]],
    footprint: [[-22.4, -18.5], [23.8, -18.5], [23.8, 26], [-28, 26], [-28, 14], [-22.4, 14]],
    notes: 'Original model by scripts/regional-landmarks/chungcheong/big-buildings.mjs. Anchor and foot from OpenStreetMap contributors (way 923326998, ODbL). HanmiGlobal project 121 gives the 193 m height and 43 floors above ground. Position, foot, roof size (about 28 by 38 m over a foot of about 51 by 37 m) and landing pad compared with satellite imagery. Fronts compared with a public photograph at korean.visitkorea.or.kr (hotel page): a ledge at every floor, fine posts, warm metal on the river side, grey glass and a dark band of plant floors on the west side. That the whole taper lies on the west side is read from the lean of the satellite picture and stays an estimate, as do the north side, floor heights, post spacing, roof plant, door group and night lighting. The adjoining department store is a separate building.' });
};

// ---- Culture Factory, main hall --------------------------------------------------------------------------------------
// Local +z is the plaza in the west, +x is south, the long white side at -z faces the avenue in the east.
sites['cheongju-culture-factory'] = async () => {
  const b = mk(59), coll = [], H = 29.5, white = '#dfe3e2', panel = '#d3dadb', grey = '#8f9698', darkm = '#3a4248', teal = ['#2f6a72', '#3d7c84', '#28575f', '#4c8a90'];
  const A = [[77, -43.2], [77, 6.2], [68.3, 6.2], [68.3, 12.3], [-16.2, 12.3], [-16.2, 43.2], [-81, 43.2], [-81, -43.2]];
  prism(b, A, -8, H, white, { roofHex: '#bfc4c3' }); parapet(b, A, H, .8, '#e8eae8', { t: .4, copeHex: '#4a5156' });
  coll.push([-81, 77, -43.2, 6.2, H], [-81, 68.3, 6.2, 12.3, H], [-81, -16.2, 12.3, 43.2, H]);
  const slit = (f, u0, u1, y, h = 1.3, lit = .3) => { pane(b, f, u0, u1, y, y + h, .05, '#3f6470', b.rng() < lit ? LIT : GLASS); rib(b, f, u0 - .1, u1 + .1, y - .14, y, 0, .16, '#c4cac9', { under: false }); for (let u = u0 + 1.1; u < u1 - .4; u += 1.1) pane(b, f, u - .05, u + .05, y, y + h, .08, '#cfd5d4'); };
  const louvre = (f, u0, u1, y0, y1, hex = '#878e91') => { pane(b, f, u0, u1, y0, y1, .1, hex); for (let y = y0 + .7; y < y1; y += 1.15) pane(b, f, u0, u1, y, y + .4, .14, '#a7adaf'); };
  const rows = [11.4, 17.6, 22.4, 26.4];
  // East side, 19 bays from the north end: posts, small windows, metal screens, one glass shaft.
  { const f = back(-81, 77, -43.2), s = 158 / 19, screens = [2, 5, 15, 16];
    for (let i = 0; i < 19; i++) { const u = i * s, a = u + .5, c = u + s - .1;
      if (i === 8 || i === 9) continue;
      if (screens.includes(i)) { louvre(f, a, c, 6.6, H - .8); louvre(f, a, c, .6, 5); continue; }
      for (const y of rows) if (i === 18 || i === 0) slit(f, a + .4, c - .6, y); else if (i === 17) { for (const v of [a + 1.6, a + 4.7]) pane(b, f, v, v + 1.2, y, y + 1.5, .05, '#3f6470', b.rng() < .3 ? LIT : GLASS); } else slit(f, a + 4.2, c - .7, y);
      if (i % 3 === 0) slit(f, a + .5, c - .6, 3.6, 1); else { pane(b, f, a + .8, c - .8, .3, 4.4, .06, '#c0c7c8'); pane(b, f, a + .8, c - .8, 2.3, 2.42, .09, '#9aa3a5'); } }
    for (let i = 0; i <= 19; i++) rib(b, f, max(0, i * s - .3), min(158, i * s + .4), 0, H, 0, .5, '#eceeec', { under: false });
    rib(b, f, 0, 158, 5.3, 6.1, 0, 2.6, '#eff0ee'); rib(b, f, 0, 158, H - .9, H + .9, 0, .7, '#f0f1ef'); pane(b, f, 0, 158, H + .55, H + .9, .74, darkm);
    // Glass shaft between the two halves and dark rooms on the northern half.
    box(b, -14.4, 1.8, -45.8, -31, -4, 32.6, '#39606a', { bucket: GLASS, roofHex: '#5f8a8e' }); coll.push([-14.4, 1.8, -45.8, -43.2, 32.6]);
    const g = back(-14.4, 1.8, -45.8); glazing(b, g, .1, 16.1, [.4, 5.4, 11, 16.6, 22, 27.2, 32.5], 1.8, { tones: teal, band: '#8fb0b2', post: '#c3d2d1', lit: .22, bh: .18 });
    for (const w of [west(-14.4, -45.8, -31), east(1.8, -45.8, -31)]) glazing(b, w, .1, 14.7, [30.4, 32.5], 2.4, { tones: teal, lit: .2, bh: .18 });
    box(b, -52, -16.5, -42, -31, H, 33.8, '#6c7f8c', { roofHex: '#8397a5' }); for (const w of [back(-52, -16.5, -42), front(-52, -16.5, -31)]) louvre(w, .6, 34.9, H + 1, 33.4, '#565f66');
    for (let i = 0; i < 6; i++) box(b, -49 + i * 5, -46.6 + i * 5, -38, -35.4, 33.8, 34.5, '#bcc6cb'); box(b, -30, -17, -42, -31, 33.8, 35, darkm);
    // Dark sign box on the southern corner.
    box(b, 66.4, 78, -44.4, -41, 27.8, 31.8, '#33393e', { bottom: true }); letters(b, '문화제조창 본관', { x: 72, y: 29.1, z: -44.4, h: 1.25, dir: [-1, 0], hex: '#f2f3f2', bucket: LIT, depth: .1, track: .1 }); }
  // South end: a brick core with a dark recess, a green glass wall, white panels.
  { const f = east(77, -43.2, 6.2), u = z => z + 43.2;
    box(b, 66, 79.6, -37.5, -23.5, -8, 33.6, '#b9b3aa', { roofHex: '#aeb2b1' }); coll.push([77, 79.6, -37.5, -23.5, 33.6]); const g = east(79.6, -37.5, -23.5);
    for (let y = .8; y < 33; y += 1.1) pane(b, g, 0, 14, y, y + .06, .02, '#a29b91'); pane(b, g, 2.6, 12.2, .2, 28.4, .05, '#4a4744');
    for (const y of [11.4, 17.4, 23.4]) { pane(b, g, 3.4, 8.2, y, y + 4.4, .1, '#a9c0c6', b.rng() < .6 ? LIT : GLASS); for (const v of [4.6, 5.8, 7]) pane(b, g, v - .05, v + .05, y, y + 4.4, .14, '#e6e9e8'); // each bay stands on a sloping dark hood
      b.pushQuad(WALL, g.at(8.6, y - 2, .1), g.at(3, y - 2, .1), g.at(3, y - .1, 1.3), g.at(8.6, y - .1, 1.3), '#5f5b56'); b.pushQuad(WALL, g.at(8.6, y - .1, 1.3), g.at(3, y - .1, 1.3), g.at(3, y - .1, .1), g.at(8.6, y - .1, .1), '#6d6963'); }
    pane(b, g, 3, 11.8, .3, 6.2, .1, '#2c3236', GLASS); pane(b, g, 3.6, 11, 6.9, 9.2, .1, '#ffe2ad', LIT); rib(b, g, 2.4, 12.4, 6.2, 6.7, 0, 2.6, '#e4e5e2');
    for (const [z0, z1] of [[-37.5, -23.5]]) for (const y of [34.1, 34.7]) { tube(b, [[79.4, y, z0], [79.4, y, z1]], .05, '#d9dcdb', { sides: 4 }); tube(b, [[66.2, y, z0], [79.4, y, z0]], .05, '#d9dcdb', { sides: 4 }); } for (let z = -37.5; z <= -23.4; z += 2) tube(b, [[79.4, 33.6, z], [79.4, 34.7, z]], .05, '#d9dcdb', { sides: 4 });
    pane(b, f, u(-43), u(-37.5), 0, H, .06, '#eceeed');
    glazing(b, f, u(-23), u(-7), [5.8, 9.6, 13.4, 17.2, 21, 24.8, 28.4], 1.6, { tones: teal, band: '#8fb0b2', post: '#c9d6d5', lit: .25, bh: .16 }); pane(b, f, u(-23), u(-7), .3, 5, .05, '#33454b', GLASS);
    box(b, 77, 87, -6.6, 6.2, -8, 26, '#d6dada', { roofHex: '#8d979a' }); coll.push([77, 87, -6.6, 6.2, 26]); const k = east(87, -6.6, 6.2); louvre(k, .8, 6, 7, 11, grey); louvre(k, .8, 6, 19, 23.6, grey); for (const y of [6, 12, 18, 24]) pane(b, k, 0, 12.8, y, y + .14, .04, '#aab2b3'); louvre(k, 7.4, 12.4, 1, 5, '#6c7579'); }
  // Plaza side: glass at the foot, a band of open brickwork, windows in white panels.
  const plaza = (f, n) => { const s = f.L / n; glazing(b, f, .4, f.L - .4, [.3, 5.2, 10.4], 2.1, { tones: teal, band: '#6f9a93', post: '#c3cfcd', lit: .4, bh: .6 });
    pane(b, f, .3, f.L - .3, 11.2, 15, .06, '#a87762'); for (let y = 11.5; y < 14.8; y += .62) for (let i = 0; i < n; i++) pane(b, f, i * s + 1, (i + 1) * s - 1, y, y + .26, .09, y % 1.24 < .62 ? '#7d5142' : '#8c5d4c');
    for (let i = 0; i < n; i++) { slit(f, i * s + .8, (i + 1) * s - .6, 16.6, 1.6, .4); slit(f, i * s + .8, (i + 1) * s - .6, 21.6, 1.6, .4); if (i % 3 !== 1) slit(f, i * s + .8, (i + 1) * s - .6, 26, 1.3); }
    for (let i = 0; i <= n; i++) rib(b, f, max(0, i * s - .35), min(f.L, i * s + .35), 0, H, 0, .55, '#eceeec', { under: false }); };
  plaza(front(-81, -16.2, 43.2), 8); plaza(front(5.8, 68.3, 12.3), 8);
  { const f = east(-16.2, 12.3, 43.2); pane(b, f, 3, 30, 1, H - 1, .05, '#3b6068', GLASS); // white frame with large panes
    for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) if (b.rng() < .6) pane(b, f, 3 + i * 6.75, 9.75 + i * 6.75, 1 + k * 4.58, 5.58 + k * 4.58, .08, pick(b, teal), b.rng() < .35 ? LIT : GLASS);
    for (let i = 0; i <= 4; i++) rib(b, f, 2.75 + i * 6.75, 3.25 + i * 6.75, .4, H - .6, 0, .6, '#f0f1ef', { under: false }); for (let k = 0; k <= 6; k++) rib(b, f, 2.8, 30.2, .8 + k * 4.58, 1.2 + k * 4.58, 0, .5, '#f0f1ef'); }
  letters(b, '문화제조창', { x: -28, y: 28.2, z: 43.3, h: 1.7, hex: '#30363a', depth: .7 });
  // Atrium of green glass that cuts through the hall, with its doors on the plaza.
  box(b, -14.6, 5.8, -23, 16.6, -8, 32, '#39606a', { bucket: GLASS, roofHex: '#3f747a' }); coll.push([-14.6, 5.8, 12, 16.6, 32]);
  { const f = front(-14.6, 5.8, 16.6); glazing(b, f, .1, 20.3, [4.6, 9.2, 13.8, 18.4, 23, 27.5, 31.8], 2, { tones: teal, band: '#8fb0b2', post: '#c9d6d5', lit: .3, bh: .18 }); pane(b, f, 1, 19.4, .2, 4, .1, '#ffe4b4', LIT); for (let i = 0; i <= 10; i++) pane(b, f, .95 + i * 1.84, 1.05 + i * 1.84, .2, 4, .14, '#4a5a5c');
    for (const w of [west(-14.6, -23, 16.6), east(5.8, -23, 16.6)]) glazing(b, w, .2, 39.4, [29.6, 31.8], 3, { tones: teal, lit: .3, bh: .18 });
    for (let i = 1; i < 9; i++) box(b, -14.4, 5.6, -23 + i * 4.4, -22.8 + i * 4.4, 32, 32.2, '#79a5a6'); box(b, -10.6, 1.8, 16.6, 20.1, 4.2, 4.6, '#eef0ee', { bottom: true }); box(b, -10, 1.2, 17, 19.7, 4.12, 4.18, '#fff0d0', { bucket: LIT, bottom: true, top: false }); }
  // Roofs: two dark sheds, a roof garden, the stair core in the far corner.
  const shed = (x0, x1, z0, z1, h) => { box(b, x0, x1, z0, z1, H, H + h, '#5c6b6c', { roofHex: '#40585a' }); for (let x = x0 + 1.6; x < x1; x += 3) box(b, x, x + .14, z0, z1, H + h, H + h + .12, '#54696b'); };
  shed(21, 60, -36, 2, 2.2); shed(-79, -43, -26, 4, 4.2);
  for (const [x0, x1, z0, z1, h] of [[-78, -19, 6, 41, '#8d5f45'], [-41, -17, -28, 5, '#8d5f45']]) box(b, x0, x1, z0, z1, H, H + .15, h);
  for (const [x0, x1, z0, z1] of [[-76, -66, 8, 18], [-62, -46, 12, 24], [-44, -30, 8, 20], [-60, -44, 28, 38], [-40, -26, 26, 38], [-38, -28, -22, -10]]) { box(b, x0, x1, z0, z1, H, H + .6, '#c9c2b3', { roofHex: '#5f7a3f' }); }
  for (const [x, z] of [[-70, 24], [-24, 14], [-23, -16]]) { for (const s of [-1, 1]) box(b, x - 2.4, x + 2.4, z + s * 2, z + s * 2 + .2, H, H + 2.8, '#dcdcd6'); box(b, x - 2.6, x + 2.6, z - 2.2, z + 2.4, H + 2.8, H + 3, '#e6e6e1'); }
  box(b, -81.6, -71, 33.4, 43.8, -8, 33, '#cdc3b6', { roofHex: '#dcd3c4' }); { const f = front(-81.6, -71, 43.8); glazing(b, f, 3.8, 7, [1, 6, 11, 16, 21, 26, 31], 1.6, { tones: teal, lit: .4, bh: .2 }); for (let y = 2; y < 33; y += 2.2) { pane(b, f, 0, 3.6, y, y + .06, .02, '#b3a99c'); pane(b, f, 7.2, 10.6, y, y + .06, .02, '#b3a99c'); } coll.push([-81.6, -71, 33.4, 43.8, 33]); }
  { const f = west(-81, -43.2, 33.4); for (const y of rows) windows(b, [-81, 33.4], [-81, -43.2], { y0: y - .9, floors: 1, fh: 2.7, bay: 4, style: 'ribbon', head: .5, glass: '#3f6470' }); for (let i = 0; i <= 9; i++) rib(b, f, max(0, i * 8.51 - .3), min(76.6, i * 8.51 + .3), 0, H, 0, .5, '#eceeec', { under: false }); for (let i = 1; i < 9; i += 2) louvre(f, i * 8.51 + .8, i * 8.51 + 7.6, .6, 5, '#6c7579'); }
  await finishSite(b, { id: 'cheongju-culture-factory', name: '청주 문화제조창 본관', en: 'Cheongju Culture Factory Main Hall', gu: '충북 청주시', enGu: 'Cheongju, Chungbuk', lat: 36.6562702, lon: 127.4907645, ry: -1.483, near: 1800, coll,
    farShapes: [['b', -4.7507, -8, -48.2694, 65, 37.5, 85, -1.483, 11709088], ['b', 17.222, -8, 24.5846, 84, 37.5, 54, -1.483, 12103588], ['b', 24.2877, -8, 70.6425, 9, 37.5, 48, -1.483, 11446686], ['b', 7.6662, -8, 81.3913, 9.5, 37.2, 13, -1.483, 11249309], ['b', -8.1068, -8, -6.5644, 16.5, 40, 19, -1.483, 5864592], ['b', -39.5088, 29.5, -72.495, 10.64, 3.5, 20, -1.483, 10065293]],
    footprint: [[79.8, -46], [79.8, -6.8], [87.4, -6.8], [87.4, 5.9], [68, 5.9], [68, 12.8], [6.2, 13], [6.2, 20.4], [-15, 20.4], [-15.4, 44], [-82, 44], [-82, -46]],
    notes: 'Original model by scripts/regional-landmarks/chungcheong/big-buildings.mjs. Outline from OpenStreetMap contributors (ODbL). SPACE Group documents the 2019 conversion with five floors above ground, ribbon windows, perforated brick and a central atrium (https://www.spacea.com/renew/works_detail.html?idx=884&p_gbn=prize). Roof sheds, roof garden, atrium roof and glass shaft compared with satellite imagery. The avenue side and the south end (white bays with small windows, metal screens, long ledge, dark sign box, brick core with a dark recess, green glass wall) compared with a public photograph at korean.visitkorea.or.kr (Culture Factory page). Heights, bay count, the plaza side, the north side, roof plant and night lighting are estimates. The ring ramp at the south end and the striped chimney of the neighbouring museum are not part of this model.' });
};

for (const id of only.length ? only : Object.keys(sites)) await sites[id]();
