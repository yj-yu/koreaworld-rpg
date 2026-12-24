// Daejeon Dunsan civic centre, Dunsan Grand Park museums and the university hospital. Outlines and headings come from the mapped
// buildings, floors from public records. What the records leave open (facade rhythm, roof plant, colours) is estimated and noted.
// Run: node scripts/regional-landmarks/chungcheong/daejeon-civic.mjs [id ...]
import { createHeritageBuilder } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, outward, inset, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, tube, sheet, letters, stairs, flagpole, farBox, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const pts = P => P.flat().map(v => +v.toFixed(2));
const box = (b, x0, x1, z0, z1, y0, y1, hex, o) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, o);
// Every edge of an outline as a wall frame.
const edges = P => { const Q = outward(P); return Q.map((p, i) => wallFrame(p, Q[(i + 1) % Q.length])); };
// Joints of stone cladding or panels: thin darker lines on the long edges.
function joints(b, P, ys, hex, minEdge = 6) { for (const f of edges(P)) if (f.L > minEdge) for (const y of ys) pane(b, f, 0, f.L, y, y + .07, .03, hex); }
// Stone piers in front of the windows of an outline, one every step metres.
function piers(b, P, y0, y1, step, w, d, hex, minEdge = 8) {
  for (const f of edges(P)) if (f.L > minEdge) { const n = Math.round((f.L - w) / step); for (let i = 0; i <= n; i++) { const u = w / 2 + (f.L - w) * i / n; rib(b, f, u - w / 2, u + w / 2, y0, y1, 0, d, hex, { under: false }); } }
}
// Roof plant: louvred boxes with a coping.
function plant(b, x0, x1, z0, z1, y, h, hex = '#9b9e9d', dark = '#6f7476') {
  const P = rect(x0, x1, z0, z1); prism(b, P, y, y + h, hex);
  for (const f of edges(P)) for (let v = y + .5; v < y + h - .5; v += .7) pane(b, f, .5, f.L - .5, v, v + .25, .04, dark);
}
// Glass doors with frames in a wall facing +z.
function doors(b, x0, x1, z, h = 2.6, hex = '#e4d3a4') {
  const f = wallFrame([x1, z], [x0, z]), n = Math.max(2, Math.round((x1 - x0) / 1.2));
  pane(b, f, 0, f.L, 0, h, .12, hex, LIT);
  for (let i = 0; i <= n; i++) pane(b, f, Math.max(0, f.L * i / n - .05), Math.min(f.L, f.L * i / n + .05), 0, h, .17, '#4d5356');
  rib(b, f, -.2, f.L + .2, h, h + .25, 0, .3, '#5b6164');
}

// A wall as a grid: one sheet of glass, a spandrel at every floor and a pier between the bays, both standing out. Cheap and with real depth.
function gridFace(b, f, { u0 = 0, u1 = f.L, y0, floors, fh, bay = 3.6, band = 1.2, w = .6, d = .45, pd = .6, glass = '#3c4f5b', wall, pier = wall, lit = .2 }) {
  const n = Math.max(1, Math.round((u1 - u0) / bay)), s = (u1 - u0) / n, top = y0 + floors * fh;
  pane(b, f, u0, u1, y0, top, .04, glass, GLASS);
  for (let k = 0; k < floors; k++) for (let i = 0; i < n; i++) if (b.rng() < lit) pane(b, f, u0 + i * s, u0 + (i + 1) * s, y0 + k * fh + band, y0 + (k + 1) * fh, .08, glass, LIT);
  for (let k = 0; k < floors; k++) rib(b, f, u0, u1, y0 + k * fh, y0 + k * fh + band, 0, d, wall, { ends: false, under: k === 0 });
  for (let i = 0; i <= n; i++) { const c = Math.min(u1 - w / 2, Math.max(u0 + w / 2, u0 + i * s)); rib(b, f, c - w / 2, c + w / 2, y0, top, 0, pd, pier, { under: false }); }
}
// Post without its top, and one shelf over the heads of a whole row of posts.
function open3(b, f, u0, u1, y0, y1, d0, d1, hex) {
  pane(b, f, u0, u1, y0, y1, d1, hex);
  b.pushQuad(WALL, f.at(u0, y0, d1), f.at(u0, y0, d0), f.at(u0, y1, d0), f.at(u0, y1, d1), hex); b.pushQuad(WALL, f.at(u1, y1, d1), f.at(u1, y1, d0), f.at(u1, y0, d0), f.at(u1, y0, d1), hex);
}
const lid = (b, f, y, d, hex) => b.pushQuad(WALL, f.at(f.L, y, d), f.at(0, y, d), f.at(0, y, 0), f.at(f.L, y, 0), hex);
// gridFace() for tall towers: the same grid with lit rooms two windows wide, half as many of them, and posts without tops (put a lid on).
function slimGrid(b, f, { y0, floors, fh, bay, band, w, d, pd, glass, wall, pier, lit }) {
  const n = Math.round(f.L / bay), s = f.L / n, top = y0 + floors * fh;
  pane(b, f, 0, f.L, y0, top, .04, glass, GLASS);
  for (let k = 0; k < floors; k++) for (let i = k % 2; i + 1 < n; i += 2) if (b.rng() < lit) pane(b, f, i * s, (i + 2) * s, y0 + k * fh + band, y0 + (k + 1) * fh, .08, glass, LIT);
  for (let k = 0; k < floors; k++) k ? pane(b, f, 0, f.L, y0 + k * fh, y0 + k * fh + band, d, wall) : rib(b, f, 0, f.L, y0, y0 + band, 0, d, wall, { ends: false });
  for (let i = 0; i <= n; i++) { const c = Math.min(f.L - w / 2, Math.max(w / 2, i * s)); open3(b, f, c - w / 2, c + w / 2, y0, top, 0, pd, pier); }
}
const gridAll = (b, P, o) => { for (const f of edges(P)) if (f.L > (o.minEdge ?? 5)) gridFace(b, f, o); };
// Dark ribbed roof panels with pale joints, lying on a roof.
function panels(b, x0, x1, z0, z1, y, step = 3, hex = '#2c3644', line = '#8d97a3') {
  box(b, x0, x1, z0, z1, y, y + .4, hex);
  for (let x = x0 + step; x < x1 - .3; x += step) flat(b, rect(x - .07, x + .07, z0, z1), y + .43, line);
}

// Roof like the hull of a ship: flat on top, a belly that sags from a thin edge on the left and right to its deepest line in the middle, all in square tiles.
function hull(b, X0, X1, Z0, Z1, Y, sag, { n = 20, tile = 2.6, tip = .4, bow = 1, hex = '#e9e6de', under = '#b9b1a6', line = '#a9a59c', dark = '#8b847b' } = {}) {
  const c = (X0 + X1) / 2, hw = (X1 - X0) / 2, s = x => Math.min(1, Math.abs(x - c) / hw), low = x => Y - tip - sag * (1 - s(x) ** 1.9), zf = x => Z1 + bow * (1 - s(x) ** 2), at = i => X0 + (X1 - X0) * i / n;
  for (let i = 0; i < n; i++) { const a = at(i), e = at(i + 1);
    b.pushQuad(WALL, [a, low(a), zf(a)], [e, low(e), zf(e)], [e, Y, zf(e)], [a, Y, zf(a)], hex);
    b.pushQuad(WALL, [e, low(e), Z0], [a, low(a), Z0], [a, Y, Z0], [e, Y, Z0], hex);
    b.pushQuad(WALL, [a, low(a), Z0], [e, low(e), Z0], [e, low(e), zf(e)], [a, low(a), zf(a)], under);
    b.pushQuad(WALL, [a, Y, zf(a)], [e, Y, zf(e)], [e, Y, Z1 - .5], [a, Y, Z1 - .5], hex);
    for (let z = Z1 - tile; z > Z0 + 1; z -= tile * 2) b.pushQuad(WALL, [a, low(a) - .04, z], [e, low(e) - .04, z], [e, low(e) - .04, z + .12], [a, low(a) - .04, z + .12], dark);
    for (let y = Y - tile / 2; y > Y - sag; y -= tile / 2) if (low((a + e) / 2) < y - .1) b.pushQuad(WALL, [a, y - .05, zf(a) + .04], [e, y - .05, zf(e) + .04], [e, y + .05, zf(e) + .04], [a, y + .05, zf(a) + .04], line); }
  for (const [x, f] of [[X0, -1], [X1, 1]]) { const q = [[x, low(x), Z1], [x, low(x), Z0], [x, Y, Z0], [x, Y, Z1]]; b.pushQuad(WALL, ...(f > 0 ? q : q.reverse()), hex); }
  for (let x = X0 + tile; x < X1 - .5; x += tile) { const z = zf(x) + .04, y = low(x);
    b.pushQuad(WALL, [x - .05, y, z], [x + .05, y, z], [x + .05, Y, z], [x - .05, Y, z], line);
    b.pushQuad(WALL, [x - .05, low(x - .05) - .05, Z0], [x + .05, low(x + .05) - .05, Z0], [x + .05, low(x + .05) - .05, z], [x - .05, low(x - .05) - .05, z], dark); }
  return low;
}

// City hall: two 21 storey blocks close together at the back of a wide podium, a recessed glass link between them, green roofs with white rims.
sites['civic-daejeon-city-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 11, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 } });
  const wall = '#c3c0b8', shade = '#96948d', glass = '#3d505c', green = '#62a884', rim = '#e4e4df', H = 20.5, T = 90;
  const pod = [[-75, 14], [-31, 14], [-31, 8.5], [-4.5, 8.5], [-4.5, 14], [46.1, 14], [46.1, 3], [62.9, 3], [62.1, -37.3], [-60, -37.7], [-60, -12], [-75, -12]];
  prism(b, pod, -5, H, wall, { roofHex: '#8e8a80' });
  gridAll(b, pod, { y0: .2, floors: 5, fh: 4.06, bay: 4, band: 1.2, w: .7, d: .3, pd: .6, glass, wall, pier: '#cfccc4', lit: .3 });
  parapet(b, pod, H, 1.1, wall, { t: .6, copeHex: rim });
  const back = rect(-74.9, -60, -37.7, -12); prism(b, back, -5, 8, wall, { roofHex: '#5e7358' }); parapet(b, back, 8, .8, shade);
  for (const [x0, x1] of [[-60, -32.3], [-23.2, 6]]) {
    const P = rect(x0, x1, -41.5, -8.4), F = edges(P);
    prism(b, P, -5, T, wall, { top: false });
    for (const f of F) gridFace(b, f, { y0: H + .4, floors: 16, fh: 4.25, bay: 3.05, band: 1.35, w: .55, d: .35, pd: .75, glass, wall: '#b3b0a8', pier: '#cbc9c2', lit: .2 });
    { const n = wallFrame([x0, -41.5], [x1, -41.5]); gridFace(b, n, { y0: .2, floors: 5, fh: 4.1, bay: 3.05, band: 1.2, w: .55, d: .35, pd: .75, glass, wall: '#b3b0a8', pier: '#cbc9c2', lit: .2 }); if (x0 < -40) gridFace(b, wallFrame([x0, -12], [x0, -37.7]), { y0: 8.4, floors: 3, fh: 4.05, bay: 3.05, band: 1.2, w: .55, d: .35, pd: .75, glass, wall: '#b3b0a8', pier: '#cbc9c2', lit: .2 }); }
    for (const f of F) for (const u of [0, f.L - 1.4]) rib(b, f, u, u + 1.4, H, T, 0, .85, wall, { under: false });
    // crown: a broad white rim round a sunken green roof
    prism(b, inset(P, .9), 88.8, 91.6, rim, { top: false, bottom: true }); parapet(b, inset(P, .9), 91.6, .9, rim, { t: 2.1 });
    flat(b, P, 91.7, green);
    const w = (a, c, e, g, y = 92.3) => box(b, a, c, e, g, 91.7, y, rim), m = (x0 + x1) / 2;
    if (x0 < -40) { // white strips of the roof plan and the helicopter deck
      w(x0 + 3.5, x0 + 4, -37, -12); w(x0 + 9, x0 + 9.5, -37, -20); w(x0 + 3.5, x0 + 17, -37.4, -37); w(x0 + 3.5, x0 + 17, -28.6, -28.2); w(x0 + 3.5, x0 + 10, -18, -17.6);
      const c = [x1 - 10, -17.5], ring = (r, y, hex) => flat(b, Array.from({ length: 28 }, (_, i) => [c[0] + r * Math.cos(i * Math.PI / 14), c[1] + r * Math.sin(i * Math.PI / 14)]), y, hex);
      box(b, c[0] - 6.2, c[0] + 6.2, c[1] - 6.2, c[1] + 6.2, 91.7, 93.3, rim, { roofHex: green }); ring(4.6, 93.34, '#f2f3ee'); ring(4, 93.38, green);
      for (const [a, d, e, g] of [[-2.1, -1.3, -2.6, 2.6], [1.3, 2.1, -2.6, 2.6], [-1.3, 1.3, -.4, .4]]) flat(b, rect(c[0] + a, c[0] + d, c[1] + e, c[1] + g), 93.42, '#f2f3ee');
    } else {
      w(m - 4.5, m - 3.6, -38.5, -13, 94); w(m - 3.6, m + 10, -37.6, -37.2); w(m + 4.5, m + 4.9, -37.4, -13); w(m - 3.6, m + 10, -29, -28.6); w(m - 3.6, m + 10, -20.6, -20.2); w(m - 9, m - 4.5, -20.6, -20.2); w(m - 3.6, m + 10, -13, -12.6);
      plant(b, m - 2, m + 3, -27, -23.4, 91.7, 2.2); tube(b, [[m - 8, 91.7, -35], [m - 8, 101, -35]], .14, '#c6c9ca', { sides: 5 });
    }
  }
  // link: glass, set back from both faces, lower than the towers
  const core = rect(-32.3, -23.2, -31, -14);
  prism(b, core, H, 85, '#4b616d', { bucket: GLASS, roofHex: green }); parapet(b, core, 85, 1, rim, { t: .7 });
  for (const f of [wallFrame([-23.2, -14], [-32.3, -14]), wallFrame([-32.3, -31], [-23.2, -31])]) { for (let k = 0; k < 15; k++) pane(b, f, 0, f.L, H + 3.6 + k * 4.25, H + 4.3 + k * 4.25, .06, '#c4c8c8'); for (const u of [3, 6]) rib(b, f, u - .1, u + .1, H, 85, 0, .3, '#c4c8c8', { under: false }); }
  // podium roof: solar panels in front of the towers, planted terraces, and beams over the east court
  for (const [x0, x1, z0, z1] of [[-57, -38, 1, 10], [-4, 12, 1, 10]]) panels(b, x0, x1, z0, z1, H, 2.2);
  panels(b, -74, -61, -9, 1, H, 2.6);
  box(b, -30.4, -5.2, -6, 7.8, H, H + .5, '#6f7d4b'); box(b, -22.5, -13, 3, 6, H, H + 2.2, '#cfccc2');
  for (const [x0, x1, z0, z1, h] of [[7, 13.5, -36, 11, '#6d7a4a'], [14, 21, -36, -9, '#8a6a52'], [22, 29, -36, 0, '#5d7541'], [30, 37, -36, -11, '#8a6a52'], [30, 40, -4, 4, '#8a6a52']]) { box(b, x0, x1, z0, z1, H, H + .45, h); for (const x of [x0, x1]) box(b, x - .25, x + .25, z0, z1, H, H + .9, '#d5cfbd'); }
  for (let i = 0; i <= 7; i++) box(b, 40, 60.5, -36 + i * 3.6, -35.1 + i * 3.6, H + 2.6, H + 3.6, '#d8d2bf', { bottom: true });
  for (const x of [40, 49.5, 59.6]) box(b, x, x + .9, -36, -10, H + 1.8, H + 2.7, '#d8d2bf', { bottom: true });
  for (const x of [40, 59.6]) for (const z of [-36, -23, -11]) box(b, x, x + .9, z, z + .9, H, H + 2, '#d8d2bf');
  // south entrance between the two wings: slatted canopy, red approach between low walls, glazed roofs of the sunken courts
  const front = wallFrame([-4.5, 8.5], [-31, 8.5]); pane(b, front, 1, front.L - 1, .2, 12.6, .75, '#40565f', GLASS); for (let u = 1; u < front.L; u += 2.7) rib(b, front, u, u + .2, .2, 12.6, .7, 1, '#d2d4d2', { under: false }); pane(b, front, 1, front.L - 1, 4.6, 5.3, .9, '#d2d4d2'); pane(b, front, 1, front.L - 1, 8.9, 9.6, .9, '#d2d4d2');
  for (let i = 0; i < 8; i++) box(b, -23.8 + i * 1.6, -22.9 + i * 1.6, 9, 17.5, 6.2, 6.7, '#e8e8e4', { bottom: true });
  for (const z of [9.4, 17]) box(b, -24.2, -10.8, z, z + .5, 5.6, 6.2, '#d9d8d2', { bottom: true });
  for (const x of [-24.2, -11.4]) { tube(b, [[x + .3, -4, 17.2], [x + .3, 5.6, 17.2]], .32, wall, { sides: 8 }); box(b, x, x + .6, 12, 35, -5, 1.1, '#cfccc4'); }
  box(b, -23.6, -11.4, 8.5, 35, -5, .06, '#b0392f'); doors(b, -21.5, -13.5, 9.55, 2.9);
  for (const [x0, x1] of [[-31, -24.4], [-10.6, -4.5]]) { box(b, x0, x1, 15, 34, -5, .8, '#b9b7b0'); flat(b, rect(x0 + .4, x1 - .4, 15.4, 33.6), .85, '#3f6a70', { bucket: GLASS }); for (let z = 18; z < 33; z += 3) box(b, x0 + .4, x1 - .4, z, z + .14, .8, .95, '#dfe2e0'); }
  box(b, -.5, 20, 15.5, 21, -5, 1.1, '#cfccc4'); flat(b, rect(0, 19.5, 16, 20.5), 1.15, '#a9c4c4', { bucket: GLASS });
  letters(b, '대전광역시청', { x: -17.75, y: 15.6, z: 9.15, h: 2, bucket: LIT, hex: '#e9ecea', depth: .3, weight: .13 });
  for (let i = 0; i < 5; i++) flagpole(b, 24 + i * 2.6, 24, 12, ['#f4f4f2', '#dfe8f4', '#f4f4f2', '#cfe5d4', '#f4f4f2'][i]);
  await finishSite(b, { id: 'civic-daejeon-city-hall', name: '대전광역시청', en: 'Daejeon Metropolitan City Hall', gu: '대전 서구', enGu: 'Seo-gu, Daejeon',
    lat: 36.350415, lon: 127.385031, ry: 0, footprint: [[-76, -43], [7.5, -43], [7.5, -39], [63.5, -39], [64, 5.5], [47.5, 5.5], [47.5, 26], [-4, 26], [-4, 36], [-32, 36], [-32, 15.5], [-76, 15.5]], coll: [{ pts: pts(pod), h: H }, [-74.9, -60, -37.7, -12, 8], [-60, -32.3, -41.5, -8.4, T], [-23.2, 6, -41.5, -8.4, T]],
    notes: 'Podium follows the mapped building. Position and outline of the two towers, the link, the roof gardens and the red approach compared with satellite imagery. The lean of the towers was removed by estimate, so their feet can be off by about 2 m. Two basement and 21 upper floors, each split into an east and a west side with the shared part between them: city floor guide, https://www.daejeon.go.kr/drh/DrhContentsHtmlView.do?menuSeq=1848. Heights, podium floors, window rhythm, colours of the walls, entrance glazing, lettering and night lighting are estimates. Hand-drawn lettering, no imagery or logos.' });
};

// Government complex: four square towers of 20 floors standing on their corners round a low eight-sided hall with a dark glass roof, and concrete frames in the gaps.
sites['daejeon-government-complex'] = async () => {
  const b = createHeritageBuilder({ seed: 23, emissive: [.74, .62, .4], waterOpts: { rough: .18, metal: .3 } });
  const wall = '#aea497', pier = '#bcb2a5', shade = '#8c8378', glass = '#36444d', roof = '#77756f', frame = '#b9ab99';
  const T = [ // mapped outlines
    [[-41.1, -73.1], [-10.7, -42.7], [-40, -13.4], [-70.4, -43.8]], [[39.3, -72], [69.6, -40.9], [39.9, -11.9], [9.5, -43.1]],
    [[-40.4, 11.2], [-10, 42.3], [-39.7, 71.3], [-70.1, 40.2]], [[40, 12.3], [70.7, 43], [41.4, 72.4], [10.6, 41.6]]];
  const oct = (x, z, X, Z) => [[-x, -Z], [x, -Z], [X, -z], [X, z], [x, Z], [-x, Z], [-X, z], [-X, -z]], hall = oct(9.7, 11, 39.2, 41.8), eye = oct(9.7, 9.7, 23.5, 23.5);
  T.forEach((P, k) => {
    prism(b, P, -12, 88, wall, { roofHex: roof });
    for (const f of edges(P)) {
      slimGrid(b, f, { y0: 4, floors: 20, fh: 4.2, bay: 3.05, band: 1.3, w: .6, d: .4, pd: .8, glass, wall, pier, lit: .16 });
      pane(b, f, .8, f.L - .8, .1, 4, .05, '#33424b', GLASS); pane(b, f, f.L / 2 - 3, f.L / 2 + 3, .2, 3.2, .12, '#d9c99c', LIT);
      for (let i = 0; i <= 7; i++) { const u = .8 + (f.L - 1.6) * i / 7; open3(b, f, u - .7, u + .7, -3, 4, 0, .9, pier); }
      lid(b, f, 4, .9, pier); lid(b, f, 88, .8, pier);
      rib(b, f, 0, f.L, 83.8, 84.7, 0, 1.5, pier); // sun shade under the top floor
    }
    // crown: a wide stone rim, a ring of open cells and the plant square in the middle
    parapet(b, P, 88, 4, pier, { t: 2.4 }); const A = outward(inset(P, -8.4)), B = outward(inset(P, -2.4)), W = outward(inset(P, -13));
    parapet(b, A, 88, 4, pier, { t: 1 });
    A.forEach((p, i) => { const q = A[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], o = [u[1], -u[0]];
      for (let j = 0; j <= 4; j++) { const s = L * j / 4, c = [p[0] + u[0] * s, p[1] + u[1] * s], R = (a, e) => [c[0] + u[0] * a + o[0] * e, c[1] + u[1] * a + o[1] * e]; const v = (p, y) => [p[0], y, p[1]], [k, l, m, n] = [R(-.35, 0), R(.35, 0), R(.35, 6.1), R(-.35, 6.1)]; // no ends: they stand between the two rims
        b.pushQuad(WALL, v(l, 91.9), v(m, 91.9), v(n, 91.9), v(k, 91.9), pier); b.pushQuad(WALL, v(m, 90.6), v(l, 90.6), v(l, 91.9), v(m, 91.9), pier); b.pushQuad(WALL, v(k, 90.6), v(n, 90.6), v(n, 91.9), v(k, 91.9), pier); } });
    prism(b, W, 88, 92.8, k === 1 ? '#dcdcd8' : '#8d908f', { roofHex: k === 1 ? '#e9e9e5' : '#969998' }); parapet(b, W, 92.8, .7, '#a9a49b', { t: .6 });
    const cx = (P[0][0] + P[2][0]) / 2, cz = (P[0][1] + P[2][1]) / 2;
    for (const [dx, dz, s] of [[-2, -7, 1.6], [6, 1, 1.3], [-1, 6.5, 1.5]]) box(b, cx + dx - s, cx + dx + s, cz + dz - s, cz + dz + s, 92.8, 94.6, '#e3e4e1');
    if (k < 2) tube(b, [[cx, 92, cz], [cx, 104, cz]], .14, '#c6c9ca', { sides: 5 });
  });
  // hall: eight sides that touch the four towers, a pale flat roof round an eight-sided skylight of dark glass
  prism(b, hall, -12, 21, wall, { top: false }); flat(b, hall, 21, '#a9a7a1', { holes: [eye] }); parapet(b, hall, 21, .9, pier, { t: .8 });
  for (const f of edges(hall)) if (f.L < 25) gridFace(b, f, { y0: .2, floors: 5, fh: 4.15, bay: 3.2, band: .9, w: .5, d: .3, pd: .6, glass: '#40545f', wall, pier, lit: .5 });
  prism(b, eye, 20.9, 22, '#c4c1ba', { top: false });
  const E = outward(eye), S = E.map(([x, z]) => [x * .3, z * .3]);
  E.forEach((p, i) => { const j = (i + 1) % 8, q = E[j], r = S[j], s = S[i];
    b.pushQuad(GLASS, [q[0], 22, q[1]], [p[0], 22, p[1]], [s[0], 25.2, s[1]], [r[0], 25.2, r[1]], '#17323c');
    for (const t of [0, .5]) { const l = (a, c) => a + (c - a) * t; tube(b, [[l(p[0], q[0]), 22.05, l(p[1], q[1])], [l(s[0], r[0]), 25.25, l(s[1], r[1])]], .1, '#4d6870', { sides: 3 }); } });
  flat(b, S, 25.2, '#17323c', { bucket: GLASS });
  // open concrete frames that step down through the gaps between the towers
  const lattice = (x0, x1, z0, z1, y, nx, nz) => {
    for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0 - .6) * i / nx; const e = [[x, y - .9], [x + .6, y - .9], [x + .6, y], [x, y]]; e.forEach((p, k) => { const q = e[(k + 1) % 4]; b.pushQuad(WALL, [p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], frame); }); }
    for (let i = 0; i <= nz; i++) { const z = z0 + (z1 - z0 - .6) * i / nz; box(b, x0, x1, z, z + .6, y - .85, y + .05, frame, { bottom: true }); }
    const X = x1 - x0 > z1 - z0, n = 3; for (let i = 0; i <= n; i++) for (const e of [0, 1]) { const x = X ? x0 + (x1 - x0 - .7) * i / n : e ? x1 - .7 : x0, z = X ? (e ? z1 - .7 : z0) : z0 + (z1 - z0 - .7) * i / n; box(b, x, x + .7, z, z + .7, -12, y - .8, frame, { top: false }); }
  };
  lattice(-9.8, 9.8, 42.4, 50.6, 19, 6, 1); lattice(-18, 18, 51, 60, 14.5, 9, 1); lattice(-26.5, 26.5, 60.4, 65, 10, 12, 1);
  lattice(-9.6, 9.6, -50, -42.4, 19, 6, 1); lattice(-17.5, 17.5, -58, -50.4, 13, 8, 1);
  for (const s of [-1, 1]) { const a = (p, q) => (s > 0 ? [p, q] : [-q, -p]); lattice(...a(40, 48), -10.8, 10.8, 17, 1, 6); lattice(...a(48.4, 58), -18.5, 18.5, 11, 1, 9); }
  // the long south canopy: dark glass between two open frames
  lattice(-8.9, -4.2, 65, 84.5, 9.8, 1, 8); lattice(4.2, 8.9, 65, 84.5, 9.8, 1, 8);
  box(b, -4.2, 4.2, 61, 84.5, 9.3, 9.75, '#3a4248', { bucket: GLASS, bottom: true }); for (let i = 0; i <= 6; i++) box(b, -4.2, 4.2, 61 + i * 3.85, 61.3 + i * 3.85, 9.6, 9.95, frame);
  doors(b, -6, 6, 42.5, 3);
  await finishSite(b, { id: 'daejeon-government-complex', near: 1400,
    farShapes: [[-40.5, -43], [39.6, -42], [-40, 41.7], [40.7, 42.4]].map(([x, z]) => farBox(x, z, 43, 41, -2, 92, '#a9a69c', 0, Math.PI / 4)), name: '정부대전청사', en: 'Government Complex Daejeon', gu: '대전 서구', enGu: 'Seo-gu, Daejeon',
    lat: 36.361268, lon: 127.384903, ry: 0, footprint: [[-41, -75], [-24, -59.5], [23, -59.5], [41, -75], [73, -42], [59.5, -27], [59.5, 27], [73, 43], [41, 75], [28, 66.5], [10, 66.5], [10, 86], [-10, 86], [-10, 66.5], [-28, 66.5], [-41, 75], [-73, 41], [-59.5, 27], [-59.5, -27], [-73, -43]],
    coll: [...T.map(P => ({ pts: pts(P), h: 90 })), { pts: pts(hall), h: 21 }], notes: 'The four towers stand on their mapped outlines, turned 45 degrees to the streets. The eight-sided hall, its dark glass roof, the open frames in the gaps, the south canopy and the crowns of the towers follow a comparison of position and outline with satellite imagery. Four main buildings of 20 floors, completed in December 1997: https://en.wikipedia.org/wiki/Government_Complex,_Daejeon. About 90 m is the height of the map data. Height of the hall and frames, size of the window grid, wall colour and entrances are estimates. No emblems.' });
};

// Arts centre: a round glass foyer under a great tiled roof shaped like the hull of a ship, the stage tower turned 45 degrees at its north-west corner, low stone blocks around, broad steps.
sites['arts-daejeon-center'] = async () => {
  const b = createHeritageBuilder({ seed: 31, emissive: [.86, .66, .4], waterOpts: { rough: .12, metal: .3 } });
  const wall = '#c4b8a3', shade = '#9c917f', white = '#e9e9e5', glass = '#465e69', roof = '#857b6c', Y = 24;
  const P = [[-43, 56.4], [-41.3, 45.9], [-55.6, 45.8], [-42.4, 22.6], [-38.3, -1.9], [-38.6, -19.6], [-45.4, -26.4], [.1, -55.8], [10.2, -64.8], [32.5, -54.9], [93, -54.2], [66.1, -22.9], [66.3, 34.8], [18.5, 39.4], [18.2, 56.2]];
  prism(b, P, -14, .12, '#b5aa98');
  // low blocks of stone: square to the stage tower on the north and west, square to the streets on the south
  const low = (Q, h, wins = true) => { prism(b, Q, -14, h, wall, { roofHex: roof }); joints(b, Q, [2.4, 4.8, 7.2, 9.6].filter(y => y < h - .8), shade, 7); parapet(b, Q, h, .8, '#d2c8b5', { t: .5 }); if (wins) windowsAll(b, Q, { y0: .4, floors: Math.max(1, Math.floor(h / 4.8)), fh: 4.6, bay: 5, gap: 3.4, sill: 1.1, head: 1.1, glass, frame: shade, lit: .25, minEdge: 9 }); };
  low([[-39.5, -18], [-28.1, -28.4], [-20.5, -20.7], [-31.9, -9.3]], 12); low([[-34, -7], [-21, -20], [-15, -14], [-15, 12], [-21.5, 6.8]], 10, false); low([[-44.5, -11], [-39, -16.5], [-29, -5], [-34.5, 1]], 5, false);
  low([[4.6, -44.2], [17.2, -55.6], [35, -36.6], [30, -27], [17, -27]], 12); low([[35, -54.6], [92, -54], [79, -38.6], [36.5, -38.6]], 8);
  low(rect(-35, -15, 9, 18), 7, false); low(rect(-44.7, -26.4, 18, 41), 8.4); low(rect(-22, -1, 27, 47.5), 8.4); low(rect(-34, -1, 47.5, 55.5), 3.6, false);
  { const S = rect(-39.8, -30.4, 24.6, 34); prism(b, S, 8.4, 10, white, { top: false }); parapet(b, S, 10, .1, white, { t: 1.6 }); flat(b, inset(S, -1.5), 9.7, '#5d7480', { bucket: GLASS }); }
  for (let i = 0; i < 9; i++) box(b, -33 + i * 3.7, -32.5 + i * 3.7, 47.8, 55.3, 3.6, 4.7, '#d2c8b5');
  // great roof: dark weathered felt in broad waves between white side bands, white tiles on its front and belly, no columns
  const X0 = -17.5, X1 = 65.2, Z0 = -31.8, Z1 = 34.4, belly = hull(b, X0, X1, Z0, Z1, Y, 6.6);
  sheet(b, (u, v) => [X0 + 7 + (X1 - X0 - 14) * u, Y + .05, Z1 - .4 - (Z1 - Z0 - .8) * v], 3, 24, (u, v) => { const s = .5 + .5 * Math.sin(v * 22 + Math.sin(u * 5) * .9); return ['#33302e', '#3d312e', '#4a302c', '#56322d'][Math.min(3, Math.floor(s * 4))]; });
  for (const [a, c] of [[X0, X0 + 7], [X1 - 7, X1]]) flat(b, rect(a, c, Z0, Z1 - .4), Y + .05, white);
  // under it: the round foyer, all glass with fine bars, a tiled collar that carries on up to the belly, and the stone body of the hall behind
  const drum = Array.from({ length: 36 }, (_, i) => { const a = i * Math.PI / 18; return [24 + 25.5 * Math.cos(a), 3 + 25.5 * Math.sin(a)]; }), hallBody = rect(-10, 50, -29, 2);
  prism(b, hallBody, -14, belly, wall, { top: false }); for (const x of [-10, 50]) for (const y of [4, 8, 12]) pane(b, x < 0 ? wallFrame([x, 2], [x, -29]) : wallFrame([x, -29], [x, 2]), 0, 31, y, y + .07, .03, shade);
  prism(b, drum, 15.6, belly, '#cfc8bc', { top: false });
  edges(drum).forEach((f, i, F) => { const [x, , z] = f.at(f.L / 2); if (z < 1) return;
    pane(b, f, 0, f.L, -14, 15.6, 0, '#6f939d', GLASS); if (i % 2) pane(b, f, 0, f.L, 5.2, 9.8, .02, '#86a6ab', LIT); if (i % 3 === 0) pane(b, f, 0, f.L, .5, 4.2, .02, '#8fa9a8', LIT);
    rib(b, f, 0, f.L, 15.4, 16.3, 0, .6, '#e6e1d8', { ends: false });
    for (const u of [0, f.L / 3, f.L * 2 / 3]) pane(b, f, u, u + .1, .1, 15.4, .07, '#d5dbda');
    for (const y of [2.6, 5, 7.6, 10.2, 12.8]) pane(b, f, 0, f.L, y, y + .1, .06, '#d5dbda'); });
  box(b, 26.5, 29.5, -.2, .8, Y, Y + .9, white); for (const [x, z] of [[31, -16], [33, -18], [0, 10], [29, 11], [31, 9]]) box(b, x, x + .6, z, z + .6, Y, Y + .8, '#b9b9b5');
  // stage tower, turned 45 degrees
  const fly = [[-22.9, -24.5], [-1.7, -45.8], [22, -22.6], [1.8, -.2]]; prism(b, fly, -14, 36, wall, { roofHex: '#b7aa91' }); joints(b, fly, [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33], shade); parapet(b, fly, 36, .9, '#d2c8b5', { t: .6 });
  { const f = edges(fly).sort((a, c) => c.at(c.L / 2, 0)[2] + c.at(c.L / 2, 0)[0] - a.at(a.L / 2, 0)[2] - a.at(a.L / 2, 0)[0])[0]; for (const u of [6, 8.4, 20, 22.4]) rib(b, f, u, u + 1.3, 32, 33.4, 0, .5, white); }
  // forecourt: half round skylight, glazed stair to the basement, doors, steps
  const disc = Array.from({ length: 11 }, (_, i) => { const a = Math.PI / 2 + Math.PI * i / 10; return [14 + 6.6 * Math.cos(a), 44 + 6.6 * Math.sin(a)]; }); prism(b, disc, .1, 1, '#d2c8b5', { top: false }); flat(b, disc, 1, '#3f6975', { bucket: GLASS }); parapet(b, disc, 1, .2, white, { t: .35 });
  box(b, 14.6, 18, 42, 55.5, -14, 1.9, '#4a7672', { bucket: GLASS }); for (let i = 0; i <= 5; i++) box(b, 14.5, 18.1, 42 + i * 2.65, 42.2 + i * 2.65, 1.85, 2.05, white);
  box(b, 19, 29, 24, 30.6, -14, 3.1, '#8fa9a8', { bucket: GLASS, roofHex: '#e6e1d8' }); doors(b, 19.4, 28.6, 30.65, 2.7); stairs(b, 0, 14, 56, -3, .12, '#c0b6a4');
  prism(b, [[18.5, 38], [66, 36], [66, 41], [18.5, 41]], -14, .12, '#a99c93'); stairs(b, 18.5, 66, 41, -3, .12, '#a99c93', { tread: .42 });
  letters(b, '대전예술의전당', { x: -11.5, y: 4.5, z: 47.55, h: 1.5, bucket: LIT, hex: '#4f5557', depth: .2 });
  await finishSite(b, { id: 'arts-daejeon-center', name: '대전예술의전당', en: 'Daejeon Arts Center', gu: '대전 서구', enGu: 'Seo-gu, Daejeon',
    lat: 36.366591, lon: 127.383584, ry: 0, town: false, yOff: 1, footprint: [[-45, 63], [-45, 47.5], [-59, 47.5], [-46, 18], [-46, -9], [-41, -18], [-48, -27], [10, -67], [33, -56.5], [96, -56], [68, -22], [68, 37], [20, 41], [20, 63]],
    coll: [{ pts: pts(drum.filter((_, i) => i % 3 === 0)), h: 16 }, { pts: pts(hallBody), h: 17 }, { pts: pts(fly), h: 36 }, [-44.7, -26.4, 18, 41, 8.4], [-22, -1, 27, 47.5, 8.4], [-34, -1, 47.5, 55.5, 3.6], { pts: pts([[-39.5, -18], [-28.1, -28.4], [-20.5, -20.7], [-31.9, -9.3]]), h: 12 }, { pts: pts([[4.6, -44.2], [17.2, -55.6], [35, -36.6], [30, -27], [17, -27]]), h: 12 }, { pts: pts([[35, -54.6], [92, -54], [79, -38.6], [36.5, -38.6]]), h: 8 }], notes: 'Stands on the mapped outline. Position and outline of the great roof, the turned stage tower and the low blocks compared with satellite imagery, the lean of the picture removed by estimate. A 1,546 seat hall with a full stage and a 634 seat second hall: https://www.daejeon.go.kr/english/EngContentsHtmlView.do?menuSeq=7049. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=366736bd-80ec-434e-96c1-46ff92abaab9): they confirm the round glass foyer with fine bars, the tiled roof that sags like a hull from thin ends and stands without columns in front, the stone side blocks and the broad granite steps. All heights, the exact radius of the foyer, the sag, doors, position of the steps and lettering are estimates. Hand-drawn lettering, no imagery.' });
};

// Museum of art: a long gallery bar at the back, a taller square hall in the middle with a wing on each side, a low front with a waving glass wall, and curved terraces.
sites['daejeon-museum-of-art'] = async () => {
  const b = createHeritageBuilder({ seed: 41, emissive: [.84, .7, .46], waterOpts: { rough: .14, metal: .25 } });
  const wall = '#cfc3b1', shade = '#a89c8a', white = '#e8e8e4', glass = '#465c67', roof = '#d9d9d5', fr = '#d9dbd9';
  const block = (Q, h, long = 7) => { prism(b, Q, -14, h, wall, { roofHex: roof }); joints(b, Q, [1.5, 3, 4.5, 6, 7.5, 9, 10.5, 12, 13.5, 15].filter(y => y < h - .6), shade, long); parapet(b, Q, h, .8, white, { t: .5 }); };
  const slots = (p, q, y0, y1, step = 5) => { const f = wallFrame(p, q), n = Math.round(f.L / step); for (let i = 0; i < n; i++) { const u = f.L * (i + .5) / n; pane(b, f, u - .7, u + .7, y0, y1, .06, glass, i % 3 ? GLASS : LIT); for (const s of [-.9, .7]) rib(b, f, u + s, u + s + .2, y0 - .2, y1, 0, .25, shade, { under: false }); } };
  // gallery bar with two rows of roof lights, broken by the lift and stair block
  const bar = rect(-44.4, 42.2, -31.2, -16.2); block(bar, 14);
  for (const [x0, x1, z0, z1] of [[-43.4, -11.3, -30.6, -24.6], [14, 40.8, -30.6, -24.6], [-43.4, 4.6, -21.6, -17.2], [14, 40.8, -21.6, -17.2]]) panels(b, x0, x1, z0, z1, 14, 2.4);
  block(rect(5.4, 13, -34.6, -18), 15.6); slots([-44, -31.2], [4, -31.2], 2, 10.5); slots([14, -31.2], [42, -31.2], 2, 10.5); slots([42.2, -30], [42.2, -17.5], 2, 10.5); slots([-12, -16.2], [-43, -16.2], 7.5, 12.6);
  // middle: link, wings with paired roof lights and the raised square
  block(rect(-18, -13.5, -16.4, -7.5), 9); block(rect(-4.6, 24.4, -16.4, 7.8), 13); block(rect(-30.4, -4.6, -8, 7.8), 13); block(rect(24.4, 37.2, -8, 7.8), 13);
  for (const [x0, x1] of [[-29.6, -11.4], [24, 36.4]]) { panels(b, x0, x1, -7.4, -1, 13, 2.4); panels(b, x0, x1, .2, 6.8, 13, 2.4); } panels(b, -11.4, -4.4, -1, 1.2, 13, 9);
  { const low = hull(b, -4.6, 22, -11.4, 8.4, 19.4, 4.2, { n: 14, tile: 2.2, tip: .25, bow: .9, hex: '#eeeeea', under: '#b7b5b0' }), C = rect(-.5, 18, -9.5, 5.4); flat(b, rect(-4, 21.4, -10.8, 7.8), 19.45, '#cfd9dd');
    prism(b, C, 13, low, '#3f545f', { bucket: GLASS, top: false }); for (const f of edges(C)) for (let i = 0; i <= 6; i++) pane(b, f, Math.max(0, f.L * i / 6 - .08), Math.min(f.L, f.L * i / 6 + .08), 13, 15, .05, fr); }
  slots([-30.4, -8], [-30.4, 7.8], 2, 9); slots([37.2, 7.8], [37.2, -8], 2, 9);
  // small pavilion on the west
  block(rect(-51.5, -42, .4, 7.6), 5.5); panels(b, -50.6, -43, 1, 7, 5.5, 2.4); block(rect(-42, -30.4, 1, 7.6), 4.2);
  // front: a low white roofed lobby, and beside it a glass wall that runs in waves under a white roof
  const lob = rect(-2.4, 30.4, 7.8, 18); block(lob, 8.6); panels(b, -.8, 22, 9.2, 13.4, 8.6, 2.4);
  gridFace(b, wallFrame([30.4, 18], [-2.4, 18]), { u0: 1.2, u1: 31.6, y0: .2, floors: 2, fh: 3.8, bay: 2.5, band: .45, w: .16, d: .15, pd: .35, glass, wall: fr, lit: .55 });
  const wave = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [-24 + 21.6 * t, 9.6 + 9.6 * t + 1.1 * Math.sin(t * 13)]; }), W = [...wave, [-2.4, 7.8], [-24, 7.8]];
  prism(b, W, -14, 7.4, '#4c656f', { bucket: GLASS, top: false }); prism(b, W.map(([x, z], i) => [x, i < 15 ? z + .7 : z]), 7.4, 8.2, white, { bottom: true, roofHex: '#e4e4e0' });
  for (let i = 0; i < 14; i++) { const f = wallFrame(wave[i + 1], wave[i]); rib(b, f, 0, .14, .1, 7.4, 0, .22, fr, { under: false }); pane(b, f, 0, f.L, 3.6, 3.9, .08, fr); if (i % 3) pane(b, f, .1, f.L, .3, 3.5, .06, '#cfbd90', LIT); }
  // entrance court: beams on slender posts, seats, and the curved terraces that lead down to the pond
  doors(b, 6, 13, 18.35, 2.8); box(b, 4.5, 14.5, 18, 22.5, 3.4, 3.8, white, { bottom: true }); for (const x of [5, 14]) tube(b, [[x, 0, 22], [x, 3.4, 22]], .15, '#8b9092', { sides: 6 });
  box(b, -2.4, 31, 18, 25, -14, .1, '#b9ab98'); 
  // tall open frame of stone in front of the lobby: square posts that rise above the beams, exhibition banners (plain colours) between them
  for (let i = 0; i < 6; i++) { const x = 13.6 + i * 3.3; box(b, x, x + .95, 24.2, 25.15, -14, 10.4, wall); box(b, x + .15, x + .8, 18, 24.2, 8, 9.5, wall, { bottom: true }); }
  box(b, 13.7, 30.9, 24.35, 25, 8, 9.5, wall, { bottom: true }); [['#ece8e4', '#e0568c'], ['#34303c', '#e0568c'], ['#f0cf4c', '#e8793a']].forEach(([c, d], i) => { const f = wallFrame([20.85 + i * 3.3, 25.05], [17.85 + i * 3.3, 25.05]); pane(b, f, .15, 2.55, 3, 9.3, .1, c); pane(b, wallFrame([17.85 + i * 3.3, 24.3], [20.85 + i * 3.3, 24.3]), .45, 2.85, 3, 9.3, .02, c); for (const y of [4, 5.6, 7.4]) pane(b, f, .5, 2.2, y, y + .7, .13, d); });
  letters(b, '대전시립미술관', { x: -13.2, y: 9.2, z: 8, h: 1.5, hex: '#4b4f50', depth: .2 });
  for (const [r0, r1, y] of [[52.5, 56.5, .55], [48.5, 52.5, .35], [44.5, 48.5, .18]]) { const at = (r, t) => { const a = -(2.42 - .92 * t); return [10 + r * Math.cos(a), 79 + r * Math.sin(a)]; }, N = 9; prism(b, [...Array.from({ length: N }, (_, i) => at(r1, i / (N - 1))), ...Array.from({ length: N }, (_, i) => at(r0, 1 - i / (N - 1)))], -14, y, '#c9b59c'); }
  await finishSite(b, { id: 'daejeon-museum-of-art', name: '대전시립미술관', en: 'Daejeon Museum of Art', gu: '대전 서구', enGu: 'Seo-gu, Daejeon',
    lat: 36.366836, lon: 127.38572, ry: 0, town: false, yOff: -1, footprint: [[-46, -33], [4, -33], [4, -36], [14.5, -36], [14.5, -33], [43.5, -33], [43.5, 10], [33, 27], [18, 37], [-22, 50], [-34, 42], [-22, 25], [-26, 9.5], [-53, 9.5], [-53, -1], [-46, -4]],
    coll: [[-44.4, 42.2, -31.2, -16.2, 14], [-4.6, 24.4, -16.4, 7.8, 18], [-30.4, -4.6, -8, 7.8, 13], [24.4, 37.2, -8, 7.8, 13], [-2.4, 30.4, 7.8, 18, 8.6], { pts: pts(W), h: 7.4 }, [-51.5, -30.4, .4, 7.6, 5.5]], notes: 'Position and outline of the gallery bar, raised middle square, wings, front lobby, waving glass wall and curved terraces compared with satellite imagery, the lean of the picture removed by estimate. Opened on 15 April 1998 with about 8,400 m2 of floor and five exhibition halls: https://en.wikipedia.org/wiki/Daejeon_Museum_of_Art and https://encykorea.aks.ac.kr/Article/E0069284. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=5e9a066c-e236-4b40-91d7-291804562fe8): they confirm the white panelled roof that sags like a hull over a band of dark glass, the beige stone walls and the tall open stone frame with banners in front of the lobby. All heights, stone colour, windows, size and place of the frame, the entrance and lettering are estimates. Hand-drawn lettering, no artworks or imagery.' });
};

// Lee Ungno Museum: one flat white roof over glass rooms and small courts, with a frame of white beams all the way round and long white walls.
sites['daejeon-leeungno-museum'] = async () => {
  const b = createHeritageBuilder({ seed: 53, emissive: [.88, .74, .5], waterOpts: { rough: .08, metal: .2 } });
  const white = '#e2ded4', shade = '#bdb8ad', glass = '#34454c', brick = '#7b4437', Y = 7.4;
  box(b, -29.5, 29.5, -15.2, 17, -14, .02, '#b9b5ab');
  // rooms: a closed white bar at the back, glazed galleries in front, the long court and the tree court between them
  const rooms = [[-24, 23.5, -10, -1, .4], [-24, -7.6, -1, 11.5, .6], [-2.6, 10.5, -1, 11.5, .6], [10.5, 23.5, 5.4, 11.5, .6]];
  rooms.forEach(([x0, x1, z0, z1, lit], k) => { const Q = rect(x0, x1, z0, z1); prism(b, Q, 0, Y, white, { top: false }); if (k === 1) windows(b, [x1, z0], [x1, z1], { y0: .15, floors: 1, fh: Y - .2, bay: 1.9, style: 'curtain', glass, frame: '#eceae5', lit }); else if (k) windowsAll(b, Q, { y0: .15, floors: 1, fh: Y - .2, bay: 1.9, style: 'curtain', glass, frame: '#eceae5', fin: .1, finDepth: .2, lit, minEdge: 5 }); });
  { const f = wallFrame([23.5, -10], [23.5, -1]); pane(b, f, 1, 8, .3, 6.6, .06, glass, GLASS); for (let u = 1; u <= 8.1; u += 1.75) rib(b, f, u - .05, u + .05, .3, 6.6, 0, .2, '#eceae5', { under: false }); }
  // west room: a closed white wall to the garden with a low band of glass
  { const f = wallFrame([-7.6, 11.5], [-24, 11.5]); pane(b, f, .3, 12, .2, 3.1, .05, glass, GLASS); for (let u = .3; u <= 12.1; u += 1.95) rib(b, f, u - .06, u + .06, .2, 3.1, 0, .2, '#eceae5', { under: false }); for (let u = 2.05; u < f.L; u += 2.05) pane(b, f, u - .02, u + .02, 3.2, Y, .02, shade); }
  // long white walls, in the manner of the walls and courts of a Korean house
  const W = [[-29.4, -28.9, -15, 5.4, Y - .1], [28.8, 29.3, 4, 13.4, 4.4], [28.8, 29.3, -15, 1, 4.4], [-29.3, -5.5, -15, -14.5, 5], [1, 29.3, -15, -14.5, 4]];
  for (const [x0, x1, z0, z1, y] of W) { box(b, x0, x1, z0, z1, -14, y, white); if (x1 - x0 > 3) { const f = wallFrame([x1, z1], [x0, z1]); for (let u = 3; u < f.L; u += 3) pane(b, f, u - .02, u + .02, 0, y, .02, shade); pane(b, f, 0, f.L, y / 2, y / 2 + .03, .02, shade); } }
  // the entrance wall that runs out to the west, with a long low opening and an exhibition banner (plain colours)
  for (const [x0, x1, y0, y1] of [[-41, -29.4, -14, .9], [-41, -29.4, 2.2, 5.2], [-41, -40.4, .9, 2.2], [-31.5, -29.4, .9, 2.2]]) box(b, x0, x1, 1, 1.5, y0, y1, white, { bottom: true });
  { const f = wallFrame([-31.5, 1.5], [-40.4, 1.5]); pane(b, f, .2, 8.7, 2.5, 5, .06, '#eef1f2'); for (const [u, w, y] of [[3.4, 2.4, 4.2], [1.2, 1.6, 3.4], [4.2, 3, 3.4], [2.6, 2, 2.75]]) pane(b, f, u, u + w, y, y + .45, .09, '#3a7fae'); }
  // roof: one thin plane, open over the two courts, with strips of roof light running front to back
  const R = rect(-26.2, 25.7, -11.9, 13.9), courts = [rect(-7, -3.2, 2.8, 14 - .6), rect(11.6, 23, -.6, 5)];
  prism(b, R, Y, Y + .5, '#efede8', { top: false }); flat(b, R, Y + .5, '#e3e2de', { holes: courts }); flat(b, R, Y, '#efede8', { up: false, holes: courts });
  for (const C of courts) { const O = outward(C); O.forEach((p, i) => { const q = O[(i + 1) % 4]; b.pushQuad(WALL, [p[0], Y, p[1]], [q[0], Y, q[1]], [q[0], Y + .5, q[1]], [p[0], Y + .5, p[1]], '#efede8'); }); }
  for (const x of [-14.6, -12.1, -9.6, -2.1, .4, 2.9, 5.4, 11.8, 14.4, 16.8, 19.2, 21.6, 23.9]) { const far = x > 10; box(b, x, x + 1.2, far ? 6.2 : -.6, 12.4, Y + .5, Y + 1, '#8e9197', { roofHex: '#7b7f8a' }); for (const s of [-.12, 1.2]) box(b, x + s, x + s + .12, far ? 6.2 : -.6, 12.4, Y + .5, Y + 1.15, '#f1efea'); }
  for (let x = 11.8; x < 17.5; x += 1.1) box(b, x, x + .2, -.6, 5, Y, Y + .4, '#f1efea', { bottom: true });
  for (const [x0, x1, z0, z1, h] of [[-10.5, -1, -4.4, -3.6, .7], [1, 4.8, -4, -2, 1], [1.2, 2, -11, -8, .9], [19.8, 23, -3, -1.2, .8], [-1.4, -.6, -9, -5, .7]]) box(b, x0, x1, z0, z1, Y + .5, Y + .5 + h, '#6c7175');
  // the frame of beams round the roof, on slender posts
  const beam = (x0, x1, z0, z1, y = Y - .35, t = .75) => box(b, x0, x1, z0, z1, y, y + t, white, { bottom: true });
  for (let x = -29.2; x < 29.2; x += 1.38) { beam(x, x + .42, -15.2, -11.9); beam(x, x + .42, 13.9, 16.8); }
  for (const z of [-15.3, 16.7]) beam(-29.5, 29.5, z, z + .45, Y - .15, .8); for (let z = -11.4; z < 13.6; z += 1.38) { beam(25.7, 29.1, z, z + .42); beam(-29.1, -26.2, z, z + .42); }
  beam(29.05, 29.5, -15.2, 17, Y - .15, .8); beam(-29.5, -29.05, -15.2, 17, Y - .15, .8);
  // square concrete posts along the garden, a brick plinth and a free brick wall beside the court
  for (const x of [1.4, 6.8, 12.2, 17.6, 23, 28.4]) box(b, x, x + .75, 13.6, 14.35, -14, Y, white); box(b, -29.4, -28.7, 13.6, 16.8, -14, Y - .1, white);
  box(b, 28.5, 29.2, -.4, .3, -14, Y, white); box(b, -2.6, -2.1, 11.6, 16.6, -14, 3.6, brick); for (const y of [.7, 1.4, 2.1, 2.8]) for (const [p, q] of [[[-2.6, 11.6], [-2.6, 16.6]], [[-2.1, 16.6], [-2.6, 16.6]]]) pane(b, wallFrame(...(p[0] === q[0] ? [q, p].reverse() : [p, q])), 0, Math.hypot(p[0] - q[0], p[1] - q[1]), y, y + .06, .02, '#5f3429');
  box(b, -2.1, 29.4, 14.6, 17.2, -14, .45, brick); for (const x of [5, 15.6, 26]) box(b, x, x + 2, 17.6, 18.2, -4, .5, '#8d8b85');
  // entrances on the south and the west
  doors(b, -1, 5, 11.6, 2.7); { const f = wallFrame([-24, -1], [-24, 11.5]); pane(b, f, 1, 5, .1, 2.8, .25, '#e4d3a4', LIT); for (const u of [1, 2, 3, 4, 5]) pane(b, f, u - .05, u + .05, .1, 2.8, .3, '#4d5356'); rib(b, f, .6, 5.4, 2.8, 3.05, 0, 1.6, white); }
  letters(b, '이응노미술관', { x: 25.6, y: 7.34, z: 17.15, h: .55, hex: '#4a4c4c', depth: .05 });
  stairs(b, -8, -2.8, 17, -3.2, .02, '#bdb9af');
  // bamboo at the open court
  for (let i = 0; i < 26; i++) { const x = -7.2 + b.rng() * 4.4, z = 12.2 + b.rng() * 3.6, h = 4.6 + b.rng() * 1.6, r = .5 + b.rng() * .4, a = b.rng() * 3; for (const t of [a, a + 1.57]) { const dx = r * Math.cos(t), dz = r * Math.sin(t), c = i % 3 ? '#4f6b30' : '#667f3b'; for (const s of [1, -1]) b.pushQuad(WALL, [x - dx * s, .3, z - dz * s], [x + dx * s, .3, z + dz * s], [x + dx * .5 * s, h, z + dz * .5 * s], [x - dx * .5 * s, h, z - dz * .5 * s], c); } }
  // a tree in the court and small pines by the walls
  const pine = (x, z, h) => { tube(b, [[x, -1, z], [x + .3, h * .45, z + .15], [x - .1, h * .8, z]], .17, '#6e4f3c', { sides: 6 });
    for (const [dx, y, dz, r] of [[0, h, 0, 1.5], [1.1, h * .82, .5, 1.25], [-1, h * .74, -.5, 1.2]]) sheet(b, (u, v) => { const a = u * 2 * Math.PI, p = (v - .5) * Math.PI; return [x + dx - r * Math.cos(p) * Math.cos(a), y + r * .5 * Math.sin(p), z + dz + r * Math.cos(p) * Math.sin(a)]; }, 9, 4, (u, v) => (v > .5 ? '#4d6a45' : '#36503a')); };
  pine(19.6, 2.2, 8.4); pine(-5.1, 8, 4.4);
  await finishSite(b, { id: 'daejeon-leeungno-museum', name: '이응노미술관', en: 'Lee Ungno Museum', gu: '대전 서구', enGu: 'Seo-gu, Daejeon',
    lat: 36.3668804, lon: 127.387023, ry: 0, yOff: 1.5, footprint: rect(-30.5, 30.5, -16.2, 23), coll: [...rooms.map(([x0, x1, z0, z1]) => [x0, x1, z0, z1, Y]), ...W],
    notes: 'Site outline from the map, moved 2.4 m to the south after a comparison of position and outline with satellite imagery. The single roof with its two open courts, roof light strips and the frame of beams follow the same comparison. Architect Laurent Beaudouin: https://en.wikipedia.org/wiki/Lee_Ungno_Museum. One basement and two upper floors, 1,139.87 m2 building area, 1,703.20 m2 of floor, mostly glazed walls, a lattice ceiling and a roof that filters daylight, walls and courtyards of the Korean house (sources follow). Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=a6018ca7-9b22-4a30-9398-95e2ac18a8bf): they confirm the deep off-white beams along the roof edge, square posts, the closed white wall with low glass at the west end, brick walls and plinth, bamboo at the court and the entrance wall that runs out to the west. Building data: https://junglim.com/en/?p=2367 and https://artsandculture.google.com/story/pwXBSDJCA1gHIw. White colour, heights, room divisions, number of posts and beams, positions of the free walls, trees and doors are estimates. Hand-drawn lettering, no artworks.' });
};

// University hospital, main building: a long ward slab with a taller block in its middle, a ward tower behind it and three storey clinics around, front to the north.
sites['hospital-cnuh-daejeon'] = async () => {
  const b = createHeritageBuilder({ seed: 61, emissive: [.8, .76, .62], waterOpts: { rough: .16, metal: .25 } });
  const wall = '#c9bba8', pier = '#d6cab9', shade = '#a39684', glass = '#42525c', beige = '#cdbfa6', green = '#2f6a4c', dark = '#3c3a34', blue = '#3c66a8';
  const N = (x0, x1, z0, z1) => rect(-x1, -x0, -z1, -z0); // east and south metres of the map, turned to the front
  const ward = (P, y0, floors, fh = 4.2) => gridAll(b, P, { y0, floors, fh, bay: 3.4, band: 1.9, w: 1.05, d: .3, pd: .42, glass, wall, pier, lit: .5 });
  const mass = (P, h, roofHex, cope = pier) => { prism(b, P, -9, h, wall, { roofHex }); parapet(b, P, h, 1.1, cope, { t: .4 }); };
  // clinics: north front with its east wing, and the two low blocks on either side of the tower
  const north = [[-62.8, -4], [-53, -4], [-53, 27], [8, 27], [8, 52], [-62.8, 52]]; mass(north, 12, beige);
  const se = N(13.5, 52.6, -2, 22.7), sw = N(-49.6, -11.4, -2, 17.7), w = N(-62.6, -47, -24.2, -10.6); mass(se, 12.6, beige); mass(sw, 12.6, beige); mass(w, 11, '#3d5a58');
  for (const P of [north, se, sw, w]) gridAll(b, P, { y0: .3, floors: 3, fh: 3.95, bay: 3.8, band: 1.5, w: .6, d: .25, pd: .4, glass, wall, pier, lit: .5 });
  // ward slab, the block on its middle and the tower to the south
  const slab = N(-47, 53, -27, -2), mid = N(-13.5, 25, -24.5, -7.5), tower = N(-11.4, 13.5, -3, 35.8);
  mass(slab, 34.4, green); ward(slab, 13, 5); mass(mid, 38.8, green, '#b9b8b0'); mass(tower, 40.2, dark); ward(tower, 2.2, 9);
  gridFace(b, wallFrame([47, 27], [8, 27]), { y0: .3, floors: 3, fh: 4.2, bay: 3.4, band: 1.9, w: 1.05, d: .3, pd: .42, glass, wall, pier, lit: .5 });
  for (const f of edges(mid)) gridFace(b, f, { y0: 35.4, floors: 1, fh: 3.4, bay: 4, band: .9, w: .8, d: .15, pd: .3, glass, wall, pier, lit: .3 });
  const R = (x0, x1, z0, z1, y, st) => { const P = N(x0, x1, z0, z1); panels(b, P[0][0], P[1][0], P[0][1], P[2][1], y, st); };
  for (const [x0, x1] of [[-45, -19], [30, 47]]) { R(x0, x1, -26, -21, 34.4, 2.4); R(x0, x1, -10, -3, 34.4, 2.4); } R(-12.6, 3.6, -23.6, -9, 38.8, 2.6); R(4.8, 21, -23.6, -9, 38.8, 2.6);
  // red stair ends of the slab, green south end and stair house of the tower
  { const P = N(48, 52.6, -26.6, -2.4); box(b, P[0][0], P[1][0], P[0][1], P[2][1], 34.4, 35, '#7d3c33'); const Q = N(-11, 13.1, 28.5, 35.4); box(b, Q[0][0], Q[1][0], Q[0][1], Q[2][1], 40.2, 40.8, green); const S = N(-3.5, 6, 23, 30); mass(S, 43.6, green, '#d5d4cc'); }
  // blue roofs and plant on the clinics
  const bl = (x0, x1, z0, z1, y, h, hex = blue) => { const P = N(x0, x1, z0, z1); box(b, P[0][0], P[1][0], P[0][1], P[2][1], y, y + h, hex); };
  bl(-49.2, -38, -1.6, 17.3, 12.6, 1.5); bl(-29, -24, 3, 11, 12.6, 2.4); bl(-36, -31, 5, 14, 12.6, 1.8, '#9a9b97'); bl(43, 48, 7, 15.5, 12.6, 2.6); bl(30, 32, 4, 11, 12.6, 1.2, '#55595a'); bl(33.5, 35.5, 4, 11, 12.6, 1.2, '#55595a');
  for (const z of [-43, -30, -21, -11, -2]) bl(54.5, 59.5, z, z + 6.5, 12, 2.6); bl(19, 27, -48, -43, 12, 2.6); bl(0, 8, -48, -44, 12, 1.6, '#a7a59d'); bl(32, 52, -51.4, -49.6, 12, .8, '#5b5f60');
  { bl(53.4, 66, 6, 22, -9, 12.6, '#5c7a6c'); }
  // north entrance: glass front, wide canopy for cars, steps, lit name on the parapet
  const f = wallFrame([-6, 52], [-28, 52]); pane(b, f, 0, f.L, .2, 11.4, .5, '#5b7480', GLASS); for (let i = 0; i <= 9; i++) rib(b, f, f.L * i / 9 - .1, f.L * i / 9 + .1, .2, 11.6, 0, .75, '#dcdedb', { under: false }); for (const y of [3.7, 7.6, 11.4]) rib(b, f, 0, f.L, y, y + .45, 0, .7, '#dcdedb');
  box(b, -29, -5, 52, 60, 4.7, 5.5, '#e3e1da', { bottom: true }); for (const x of [-27.4, -17, -6.6]) tube(b, [[x, -9, 58.6], [x, 4.7, 58.6]], .4, '#d5d2ca', { sides: 10 });
  pane(b, wallFrame([-5, 60], [-29, 60]), .3, 23.7, 4.9, 5.3, .04, '#5f8f9b', LIT);
  box(b, -29, -5, 52, 60.4, -9, .02, '#aeaba3'); stairs(b, -28, -6, 60.4, -1.6, .02, '#b8b5ad'); doors(b, -25, -19, 52.55, 2.8); doors(b, -15, -9, 52.55, 2.8);
  { box(b, -34, -6, 26.6, 27.1, 34.4, 38, shade); letters(b, '충남대학교병원', { x: -20, y: 34.9, z: 27.1, h: 2.7, bucket: LIT, hex: '#3f7f8e', depth: .3, weight: .13 }); }
  await finishSite(b, { id: 'hospital-cnuh-daejeon', name: '충남대학교병원', en: 'Chungnam National University Hospital', gu: '대전 중구', enGu: 'Jung-gu, Daejeon',
    lat: 36.316853, lon: 127.415395, ry: Math.PI, yOff: -.6, footprint: [[-64.5, 54], [-64.5, -5.5], [-67, -5.5], [-67, -23], [-54, -24.3], [-15, -24.3], [-15, -37.4], [12.8, -37.4], [13, -19.2], [51, -19.2], [51.2, 9.8], [64, 9.8], [64, 25.6], [48.5, 28.5], [9.5, 28.5], [9.5, 54], [-3.5, 54], [-3.5, 65], [-30.5, 65], [-30.5, 54]],
    coll: [{ pts: pts(north), h: 12 }, { pts: pts(se), h: 12.6 }, { pts: pts(sw), h: 12.6 }, { pts: pts(w), h: 11 }, { pts: pts(slab), h: 35 }, { pts: pts(tower), h: 41 }], notes: 'Stands on the mapped outline. Position and outline of the ward slab, the block on it, the south tower, the clinics and the coloured roofs compared with satellite imagery, the lean of the picture removed by estimate. The north clinics reach about 10 m further than the older map outline. The hospital magazine gives eight floors above two basements and 46,643 m2 for the main building: https://plus.cnu.ac.kr/Upl/kr/70y/20.pdf. Heights and the nine floors of the tower are estimates from the lean, facade, wall colour, entrance and roof sign are estimates. The other hospital buildings stay as mapped blocks. Hand-drawn lettering, no emblem.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
