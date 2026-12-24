// Sejong: library, presidential archives, arboretum greenhouse, city hall, arts centre, lake stage and the ring footbridge.
// Outlines and headings come from the map, forms from published descriptions, heights and facade details are estimates.
// Run: node scripts/regional-landmarks/chungcheong/sejong.mjs [id ...]
import { ShapeUtils, Vector2 } from 'three';
import { createHeritageBuilder } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, inset, flat, prism, parapet, lathe, outward, wallFrame, pane, rib, windows, windowsAll, tube, sheet, letters, stairs, flagpole, toLocal, finishSite } from '../../lib/modern-kit.mjs';
import { farFrom } from './far-from.mjs';

const only = process.argv.slice(2), sites = {}, { sin, cos, PI, hypot, min, max, abs, round, sqrt } = Math;
const gu = '세종특별자치시', enGu = 'Sejong Special Self-Governing City';
const lerp = (a, c, t) => a + (c - a) * t;
// Triangles of an outline, each turned so that it faces up.
const tri = P => ShapeUtils.triangulateShape(P.map(p => new Vector2(...p)), []).map(([i, j, k]) => ((P[j][0] - P[i][0]) * (P[k][1] - P[i][1]) - (P[j][1] - P[i][1]) * (P[k][0] - P[i][0]) > 0 ? [i, k, j] : [i, j, k]));
const box = (b, x0, x1, z0, z1, y0, y1, hex, o) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, o);

// Glass wall whose head and foot follow curves: top(u) and bot(u) in metres along the wall. Panes, floor bands, slim fins.
function curvedWall(b, p, q, { top, bot = () => 0, fh = 4.5, bay = 2.6, y0 = 0, glass = '#4d6674', frame = '#d5d9da', fin = .3, band = .5, lit = .35 }) {
  const f = wallFrame(p, q), n = max(1, round(f.L / bay)), w = f.L / n;
  for (let i = 0; i < n; i++) {
    const u0 = i * w, u1 = u0 + w, t0 = top(u0), t1 = top(u1), b0 = bot(u0), b1 = bot(u1);
    for (let y = y0; y < max(t0, t1); y += fh) for (const [lo, hi, d, hex, bucket] of [[y, y + fh - band, 0, glass, b.rng() < lit ? LIT : GLASS], [y + fh - band, y + fh, .05, frame, WALL]]) {
      const a0 = max(lo, b0), a1 = max(lo, b1), c0 = min(hi, t0), c1 = min(hi, t1);
      if (c0 <= a0 + .01 && c1 <= a1 + .01) continue;
      b.pushQuad(bucket, f.at(u1, a1, d), f.at(u0, a0, d), f.at(u0, max(a0, c0), d), f.at(u1, max(a1, c1), d), hex);
    }
  }
  if (fin) for (let i = 0; i <= n; i++) { const u = i * w, lo = max(y0, bot(u)); if (top(u) > lo + .3) rib(b, f, u - .07, u + .07, lo, top(u), 0, fin, frame, { under: false }); }
}
const doors = (b, x, z, n, h = 2.6) => { for (let i = 0; i < n; i++) { const u = x + (i - n / 2) * 1.7, f = wallFrame([u + 1.6, z], [u, z]); pane(b, f, .05, 1.55, .1, h, .06, '#7f97a0', LIT); } };

// ---------------------------------------------------------------------------------------------------------------------
// National Library: an open book, the roof sheet sags in the middle and curls up at both ends, glass between.
sites['lib-national-sejong'] = async () => {
  const b = createHeritageBuilder({ seed: 21, emissive: [.8, .7, .5], waterOpts: { rough: .1, metal: .35 } });
  const white = '#dedad0', shade = '#aaa598', grey = '#a9adab', X = 43.4, Zf = 30.4, H = 26.5, E = X + 3, gx = 35, gz = 21.8;
  const roof = x => 17.5 + (H - 17.5) * (abs(x) / X) ** 2.1;                 // top of the page
  const low = x => 2.5 + 11 * (abs(x) / E) ** 2.1;                            // the lower page: near the ground in the middle, high at the ends
  const zf = 27.4, cx = [-14.8, 18.9], cz = [-11.2, 11.4], deckY = 11;     // the open court in the middle of the roof
  // roof sheet in four fields around the court
  for (const [x0, x1, z0, z1, n] of [[-X, cx[0], -Zf, Zf, 14], [cx[1], X, -Zf, Zf, 13], [...cx, -Zf, cz[0], 8], [...cx, cz[1], Zf, 8]])
    sheet(b, (u, v) => { const x = lerp(x0, x1, u); return [x, roof(x), lerp(z0, z1, v)]; }, n, 1, white, { thick: 1.3, underHex: shade });
  // lower page, its stone underside open to the plaza, and the leaning end walls between the two pages
  sheet(b, (u, v) => { const x = lerp(-E, E, u); return [x, low(x), lerp(-Zf, Zf, v)]; }, 20, 1, white, { thick: 1.1, underHex: '#b3ada0' });
  for (const s of [-1, 1]) sheet(b, (u, v) => [s * lerp(E, X + .5, u), lerp(low(E) - .9, H + .02, u), lerp(-Zf, Zf, s > 0 ? 1 - v : v)], 1, 1, white, { thick: 1.2, underHex: shade });
  // tall narrow panes with joints at uneven heights between slim fins, a dark strip under the roof
  for (const s of [-1, 1]) {
    const e = X + .4, f = wallFrame([-s * e, s * zf], [s * e, s * zf]), n = 48, w = f.L / n, xa = u => abs(u - e), T = u => roof(min(X, xa(u))) - 1.2, B = u => low(xa(u)) - .1;
    const q = (u0, u1, a0, a1, c0, c1, hex, m) => b.pushQuad(m, f.at(u0, a0, 0), f.at(u1, a1, 0), f.at(u1, c1, 0), f.at(u0, c0, 0), hex);
    for (let i = 0; i < n; i++) { const u0 = i * w, u1 = u0 + w, d0 = T(u0) - 1.7, d1 = T(u1) - 1.7, k = .3 + .42 * b.rng(), g = (u, d) => lerp(B(u), d, k), G = ['#8c9da5', '#98a8ae', '#7d9099', '#a3b0b4', '#6d808a'];
      q(u0, u1, B(u0), B(u1), g(u0, d0), g(u1, d1), G[(b.rng() * 5) | 0], b.rng() < .5 ? LIT : GLASS); q(u0, u1, g(u0, d0), g(u1, d1), d0, d1, G[(b.rng() * 5) | 0], b.rng() < .35 ? LIT : GLASS); q(u0, u1, d0, d1, T(u0), T(u1), '#39444a', GLASS);
      if (i && xa(u0) < X - 1.1) { const y0 = B(u0), y1 = T(u0), a = u0 - .1, c = u0 + .1; for (const [p, r, dp, dr] of [[a, c, .3, .3], [a, a, 0, .3], [c, c, .3, 0]]) b.pushQuad(WALL, f.at(p, y0, dp), f.at(r, y0, dr), f.at(r, y1, dr), f.at(p, y1, dp), '#dfe2e2'); }
    }
  }
  // ground floor: glass set far back under the lower page, stone at both ends
  { const g = 30, y = x => low(x) - .7, W = [[-g, gz, g, gz], [g, -gz, -g, -gz]];
    for (const [x0, z0, x1, z1] of W) { const f = wallFrame([x0, z0], [x1, z1]), n = 18, w = f.L / n; for (let i = 0; i < n; i++) { const u0 = i * w, u1 = u0 + w; b.pushQuad(i % 3 ? GLASS : LIT, f.at(u0, 0, 0), f.at(u1, 0, 0), f.at(u1, y(u1 - g), 0), f.at(u0, y(u0 - g), 0), ['#4f626b', '#5b6e77', '#465860'][i % 3]); } }
    for (const s of [-1, 1]) prism(b, rect(...(s > 0 ? [g, gx] : [-gx, -g]), -gz, gz), -9, y(g), '#c0ab98', { top: false }); box(b, -g, g, -gz + .1, gz - .1, -9, .02, '#a9aaa6', { top: false }); }
  // court: lawn, timber deck, planting, glazed walls all round
  flat(b, rect(...cx, ...cz), deckY, '#77736c'); box(b, cx[0], 3, -.5, cz[1], deckY, deckY + .12, '#8f9466'); box(b, 3, 14, 0, cz[1], deckY, deckY + .08, '#c3bfb4'); box(b, 13.5, cx[1], -6, 5, deckY, deckY + .9, '#5f7a45');
  { const C = [[cx[0], cz[0]], [cx[0], cz[1]], [cx[1], cz[1]], [cx[1], cz[0]]]; C.forEach((p, i) => { const q = C[(i + 1) % 4], f = wallFrame(p, q); curvedWall(b, p, q, { top: u => roof(f.at(u, 0)[0]) - .6, y0: deckY, fh: 4, bay: 2.8, fin: .15, band: .4, glass: '#57707b', frame: shade, lit: .45 }); }); }
  // roof blocks beside the court: two louvred plant houses, a long bar, a sunken terrace
  const house = (x0, x1, z0, z1, top, n, i0 = 1) => { const y = min(roof(x0), roof(x1)) - 1.6; box(b, x0, x1, z0, z1, y, top, i0 ? '#8fb0ae' : '#c9bda6', { roofHex: grey, bucket: i0 ? GLASS : WALL }); parapet(b, rect(x0, x1, z0, z1), top, .6, '#cfd2d0', { t: .5 }); for (let i = 0; i < n; i++) { const x = lerp(x0 + .8, x1 - .8, (i + .22) / n), w = (x1 - x0) / n * .42; box(b, x, x + w, z0 + 1, z1 - 1, top, top + .12, '#3d474c'); } };
  house(-33.2, -16.8, 1.7, 18.3, 23, 3); house(20, 33.4, -7.7, 11.2, 25.6, 3); house(33.4, 41.8, -7.7, 11.2, 25.6, 2, 0);
  house(-28, 22.6, -20, -11.4, 20.6, 0, 0); for (const [x, z] of [[-26, -17], [-24.4, -17], [-22.8, -17], [9, -14], [11, -17], [13, -14], [15, -17.5], [18, -15]]) box(b, x, x + 1.1, z, z + 1.2, 20.6, 21.7, '#d9dbd8');
  box(b, 22.6, 33.4, -18, -8.4, 18, 20.4, '#d5d6d2', { roofHex: '#dddcd6' }); parapet(b, rect(22.6, 33.4, -18, -8.4), 20.4, 1.1, shade); box(b, 27, 30, -16, -13.4, 20.4, 21.8, '#8e9496');
  box(b, -29.6, -23.4, -8.4, 3, 19, 21.4, '#d9dad6'); 
  // long glazed recess at each short end and the skylights over the reading rooms
  const slot = (x0, x1, z0, z1, hex) => { const y = x => roof(x) + .07; b.pushQuad(GLASS, [x0, y(x0), z1], [x1, y(x1), z1], [x1, y(x1), z0], [x0, y(x0), z0], hex); };
  for (const [a, c, z0, z1] of [[-41, -35.6, -9.6, -4.6], [-35.6, -30.2, -9.6, -4.6], [38.6, 42.4, 15, 20.2]]) slot(a, c, z0, z1, '#46545b');
  for (const [x, z, w] of [[-10, 14.4, 2.3], [-5.6, 15.6, 1.6], [-5.6, 13.1, 1.6], [0, 14.2, 1.4], [1.5, 20, 1.1], [7.5, 17, 1.1]]) { const y = roof(x); box(b, x - w, x + w, z - w * .8, z + w * .8, y - .5, y + .35, '#cbcdca', { roofHex: '#6f8188' }); }
  for (let i = 0; i < 5; i++) for (const z of [19.5, 23.5]) { const x = -31 + i * 3.6; slot(x, x + 1.4, z, z + 1.5, '#c0c3c1'); }
  // shallow terrace cut into the roof on the park side
  for (let i = 0; i < 6; i++) { const x0 = -26 + i * 7.4, x1 = x0 + 7.4, y = x => roof(x) + .05; b.pushQuad(WALL, [x0, y(x0), -20.4], [x1, y(x1), -20.4], [x1, y(x1), -28.4], [x0, y(x0), -28.4], i % 2 ? '#d6d7d3' : '#d9dad6'); }
  // plaza under and before the lower page, a white door frame in the recessed glass, a low granite name wall on the lawn
  box(b, -X, X, gz, Zf + 6, -9, .1, '#aaa79e'); box(b, -X, X, -Zf, -gz, -9, .06, '#a9a69c');
  box(b, -28, -19, gz - .1, gz + .9, .1, 3.9, '#e8e9e6'); box(b, -27.6, -19.4, gz + .8, gz + 1, .1, 3.1, '#5d7079', { bucket: LIT, top: false }); for (let i = 0; i < 6; i++) box(b, -27.7 + i * 1.62, -27.55 + i * 1.62, gz + .9, gz + 1.1, .1, 3.1, '#e8e9e6', { top: false });
  box(b, -21, -3, Zf + 1.4, Zf + 5.9, 0, .22, '#6f8350'); box(b, -19, -5, Zf + 3, Zf + 3.7, 0, 2.3, '#b9b5ac'); letters(b, '국립세종도서관', { x: -12, y: .8, z: Zf + 3.7, h: 1.05, hex: '#f1f1ee', depth: .08 });
  for (const [x0, x1] of [[2, 14], [19, 33], [-40, -26]]) { box(b, x0, x1, Zf + 1.4, Zf + 5.9, 0, .22, '#6f8350'); box(b, x0, x1, Zf + 5, Zf + 5.8, .2, .9, '#4c6738'); }
  await finishSite(b, { id: 'lib-national-sejong', name: '국립세종도서관', en: 'National Library of Korea, Sejong', gu, enGu, lat: 36.498839, lon: 127.26835, ry: -1.939, clear: 3,
    footprint: rect(-X - .3, X + .3, -Zf - .3, Zf + 6.1), coll: [[-gx, gx, -gz, gz, 18]],
    notes: 'Heading and position from the mapped building. The roof plan with its open court, plant houses, long bar, terrace and skylights was compared with satellite imagery. Documented: a curved form like a page being turned, a glazed curtain wall front with a pedestrian plaza, four storeys above ground (https://www.arch2o.com/?p=62505, https://www.re-thinkingthefuture.com/2023/03/13/a9564-national-library-of-sejong-city-by-samoo-architects-engineers/). The fronts were compared with public photographs, which confirm a sagging roof page and a lower page that nearly touches the ground in the middle and rises at the ends, leaning stone end walls, a tall wall of narrow panes with uneven joints between them, a recessed glazed ground floor with the doors under the raised end and a low granite name wall. The height, how far both pages curve, the rear front, the level of the court, heights of the roof blocks, pane widths, place of the doors and the name wall, planting, colours and night lighting are estimates. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Presidential Archives: a latticed glass box holding a closed box, after the royal seal casket, over a planted crescent.
sites['sejong-presidential-archives'] = async () => {
  const b = createHeritageBuilder({ seed: 22, emissive: [.78, .66, .44], waterOpts: { rough: .08, metal: .4 } }), ry = -.3804;
  // Outlines are written in metres east and south of the pin and turned to the axes of the box.
  const L = P => P.map(([x, z]) => [x * cos(ry) - z * sin(ry), x * sin(ry) + z * cos(ry)]);
  const stone = '#c4bba9', steel = '#b9c9bd', green = '#8b8460', H = 30, P = 7.4, G = 6;
  const crescent = outward(L([[-40, -108], [-31, -113], [-20, -111], [-7, -100], [12, -82], [30, -60], [40, -42], [46, -22], [47.5, -6], [45.5, 14], [38, 37], [27, 53], [12, 66], [-6, 74], [-24, 76.5], [-40, 74], [-52, 67], [-38, 31], [-27, 13], [-24.5, -16], [-24, -33], [-25.5, -62], [-31, -88]]));
  const lobe = outward(L([[-71.1, -2.3], [-40.2, 9.9], [-38, -9.8], [-39.5, -20.8], [-42.8, -32.1], [-46.5, -39.3], [-52.9, -46.4], [-58.4, -49.9], [-65, -51.6], [-69.4, -50.8], [-74.2, -48.9], [-81, -40.6]]));
  for (const [Q, h] of [[crescent, P], [lobe, G]]) {
    prism(b, Q, -7, h, stone, { roofHex: green });
    Q.forEach((p, i) => {
      const f = wallFrame(p, Q[(i + 1) % Q.length]), n = max(1, round(f.L / 2.2)), w = f.L / n; if (f.L < 3) return;
      pane(b, f, 0, f.L, .5, h - .9, .03, ['#5f7a80', '#6b868b', '#54707a'][i % 3], b.rng() < .35 ? LIT : GLASS);
      for (let k = 0; k <= n; k++) pane(b, f, max(0, k * w - .07), min(f.L, k * w + .07), .5, h - .9, .2, '#d9dcd6');
      rib(b, f, 0, f.L, 3.5, 3.7, .03, .14, '#9aa5a3', { ends: false, under: false });
    });
    parapet(b, inset(Q, -.35), h - .1, .7, '#a9b2b0', { t: 1.5, copeHex: '#b9c0bd' });
  }
  // paths, beds and the sunken court on the planted roof
  const strip = (pts, w, hex, y = P + .05) => { const A = L(pts); for (let i = 0; i + 1 < A.length; i++) { const [p, q] = [A[i], A[i + 1]], l = hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * w, (q[0] - p[0]) / l * w]; flat(b, outward([[p[0] - n[0], p[1] - n[1]], [p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]]]), y, hex); } };
  strip([[2, -78], [14, -60], [26, -38], [33, -10], [31, 18], [20, 40], [0, 58], [-20, 64]], .9, '#b7a98f'); strip([[-10, -84], [-6, -60], [-8, -40]], 1.6, '#c2b08e', P + .08); strip([[24, 18], [30, 26]], 2.5, '#a59a80', P + .1);
  { const C = outward(L([[-1, -72], [5, -74], [10, -58], [18, -42], [12, -39], [3, -45]])); prism(b, C, P - .1, P + 1.1, '#aeb6b3', { top: false }); flat(b, C, P + 1.1, '#5d7076', { bucket: GLASS }); }
  for (const [x, z] of [[20, -26], [25, -22], [38, -8], [36, 8], [28, 32], [12, 48], [-12, 60], [-32, 62], [-16, -98], [-22, -80]]) { const [[u, v]] = L([[x, z]]); prism(b, ellipse(u, v, 1.5, 1.5, 7), P, P + 1.8, '#5a6740'); }
  // solar roof beside the north-east edge of the crescent
  { const [[u, v]] = L([[3, -106]]); box(b, u - 7, u + 7, v - 6, v + 6, 4.6, 5, '#2c3a4c', { bottom: true }); for (const i of [-1, 1]) for (const j of [-1, 1]) box(b, u + i * 6 - .2, u + i * 6 + .2, v + j * 5 - .2, v + j * 5 + .2, -4, 4.6, '#8f9596', { top: false }); }
  // the casket: a glass box in a diagonal steel lattice, a dark closed box showing through it
  const c0 = -18.5, c1 = 19.5, d0 = -18.8, d1 = 18.8, Q = [[c1, d0], [c1, d1], [c0, d1], [c0, d0]], W = 3.2, D = 4.6;
  box(b, c0 - .3, c1 + .3, d0 - .3, d1 + .3, -7, .4, '#a8a59d');
  for (let i = 0; i < 4; i++) {
    const f = wallFrame(Q[i], Q[(i + 1) % 4]), F = f.L, foot = i === 2 ? .4 : i === 1 ? .4 : P, m = 3, t = H - 4, h = H - foot;
    pane(b, f, 0, m, foot, t, 0, '#8ea8a0', LIT); pane(b, f, F - m, F, foot, t, 0, '#86a098', LIT); pane(b, f, 0, F, t, H, 0, '#a3bab2', GLASS);
    for (let k = 0; k < 4; k++) pane(b, f, lerp(m, F - m, k / 4), lerp(m, F - m, (k + 1) / 4), foot, t, 0, ['#51625e', '#596a65', '#4c5c59', '#566762'][k], GLASS);
    const g = h * W / D, n = Math.ceil((F + g) / W);
    for (const s of [1, -1]) for (let k = 1; k < n; k++) { const a = -g + k * W, ua = max(0, a), uc = min(F, a + g), ya = foot + (ua - a) * D / W, yc = foot + (uc - a) * D / W, e = .15 * hypot(W, D) / D, d = s > 0 ? .24 : .18, at = (u, y) => f.at(max(0, min(F, s > 0 ? u : F - u)), y, d), q = [at(ua - e, ya), at(ua + e, ya), at(uc + e, yc), at(uc - e, yc)]; b.pushQuad(WALL, ...(s > 0 ? q : q.reverse()), steel); }
    for (const y of [foot + .1, lerp(foot, t, .5), t, H - .1]) pane(b, f, 0, F, y - .12, y + .12, .26, steel, WALL);
    for (const u of [0, F]) rib(b, f, max(0, u - .3), min(F, u + .3), foot, H, 0, .34, '#c3d1c6', { under: false });
  }
  // roof: a latticed glass deck round a slightly lower square
  { const R = rect(c0, c1, d0, d1), I = inset(R, -8); flat(b, R, H, '#7f9d97', { bucket: GLASS }); parapet(b, R, H - .1, .5, steel, { t: .4 }); for (const S of [I, inset(R, -7.2)]) parapet(b, S, H, .35, '#c3d1c6', { t: .3 });
    for (let k = -36; k <= 36; k += 4) for (const s of [1, -1]) { const x = u => s * u + .5, p0 = max(-18.6, k - 18.6), p1 = min(18.6, k + 18.6); if (p1 - p0 < 2) continue; const q = [[x(p0) - .12, p0 - k], [x(p0) + .12, p0 - k], [x(p1) + .12, p1 - k], [x(p1) - .12, p1 - k]]; flat(b, outward(q), H + .08 + (s > 0 ? .03 : 0), steel); } }
  // way in from the plaza in the south-west: steps, dark canopy, doors, name and flags
  box(b, c0 - 5, c0 - .2, -3, 9, 4.2, 4.6, '#4a4a46', { bottom: true }); for (const z of [-2.6, 8.6]) box(b, c0 - 4.8, c0 - 4.4, z - .2, z + .2, -4, 4.2, '#8f9596', { top: false });
  box(b, c0 - 7, c0, -5, 11, -5, .3, '#b1ada3'); box(b, c0 - .35, c0 - .05, -1, 7, .4, 3.8, '#7894a0', { bucket: LIT, top: false });
  letters(b, '대통령기록관', { x: c0 - 5.1, y: 4.75, z: 3, h: 1, hex: '#4b4a45', depth: .22, dir: [0, 1] }); for (let i = 0; i < 3; i++) flagpole(b, c0 - 13, -4 + i * 2.6, 11, ['#f4f4f2', '#e4ebf3', '#f4f4f2'][i]);
  await finishSite(b, { id: 'sejong-presidential-archives', name: '대통령기록관', en: 'Presidential Archives', gu, enGu, lat: 36.501583, lon: 127.273193, ry, town: false,
    footprint: outward([...L([[-42, -110], [-31, -115], [-19, -113], [8, -115], [14, -100], [14, -82], [32, -60], [42, -42], [48, -22], [49.5, -6], [47.5, 14], [40, 38], [28, 55], [13, 68], [-6, 76], [-24, 78.5], [-41, 76], [-54, 68], [-46, 32], [-73, -1], [-83, -41], [-70, -53], [-58, -52], [-44, -40], [-27, -60]])]),
    coll: [{ pts: crescent.flat(), h: P }, { pts: lobe.flat(), h: G }, [c0, c1, d0, d1, H]],
    notes: 'Moved about 220 m from a neighbouring building to the outline that OpenStreetMap (ODbL) names as the Presidential Archives. The square of the box and the western lobe follow mapped outlines; the long planted crescent, its paths, the court and the solar roof follow satellite imagery. Documented: a cube-like box of stone and glass after a royal seal casket, beside the lake park, four floors above ground and two below, a rooftop garden (https://m.go.seoul.co.kr/news/2015/05/13/20150513012014, https://www.designboom.com/?p=279847). The pale green diagonal steel lattice with a dark closed box behind it was compared with two public photographs. Heights are estimates, the box from its lean in the imagery; the entrance, sign and colours are estimates too. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Arboretum greenhouse: three glass petals of an iris around a low hall.
sites['arboretum-sejong'] = async () => {
  const b = createHeritageBuilder({ seed: 23, emissive: [.62, .62, .48], waterOpts: { rough: .08, metal: .3 } }), ry = -1.0926;
  const steel = '#eceeed', white = '#e3e2dc', tone = ['#7f9a9b', '#76918f', '#88a2a1', '#6f8a8c'], cx = -5, cz = -8.2, ring = 23.4;
  // outlines: straight flanks from the court, a wide rounded end outside. w: angle range of the inner arc.
  const petals = [
    { low: 10.5, high: 30, a: [1.32, -.33], P: [[.6, 15.2], [29.1, 44.7], [35.5, 47], [41.1, 46.6], [47, 43.4], [51.6, 38.9], [55.8, 33.2], [59.1, 27.1], [62.2, 21], [64.5, 14.3], [65.7, 7.7], [65.3, 1.6], [63.3, -3.4], [59.4, -7.2], [54.8, -9.8], [49.6, -11.7], [18.6, -15.4]] },
    { low: 10.5, high: 28, a: [-.42, -2.3], P: [[18, -18.4], [32, -40.9], [36.4, -47], [37.7, -51.8], [37.6, -56.6], [35.8, -60.7], [32.8, -63.8], [29, -65.9], [21.6, -68.7], [13.8, -70.3], [4.8, -71.6], [-4.5, -72], [-11.8, -71.8], [-18.3, -70.4], [-23.2, -68.6], [-26.3, -65.8], [-28.7, -62.6], [-29.6, -58.8], [-20.6, -26.4]] },
    { low: 10, high: 26, a: [-3.32, -4.31], P: [[-28.2, -12.9], [-58.7, -4.3], [-64, -1.6], [-67.8, 1.4], [-69.8, 7], [-70, 14.2], [-67.8, 23.8], [-64.1, 32.9], [-61.4, 41.2], [-58.1, 48.2], [-52.5, 50], [-46.3, 49.1], [-40.6, 48.2], [-35.9, 45.8], [-13.9, 13.6]] }];
  const cutLine = (P, o, d) => { const T = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], ex = q[0] - p[0], ez = q[1] - p[1], D = d[0] * ez - d[1] * ex; if (abs(D) < 1e-9) return; const s = ((p[0] - o[0]) * d[1] - (p[1] - o[1]) * d[0]) / D, t = ((p[0] - o[0]) * ez - (p[1] - o[1]) * ex) / D; if (s >= 0 && s < 1) T.push(t); }); return T.sort((m, n) => m - n); };
  const colls = [];
  for (const { low, high, a, P } of petals) {
    const inner = Array.from({ length: 9 }, (_, i) => { const t = lerp(a[1], a[0], i / 8); return [cx + ring * cos(t), cz + ring * sin(t)]; }), O = outward([...P, ...inner.slice(1, -1)]);
    const am = (a[0] + a[1]) / 2, ax = [cos(am), sin(am)], bx = [-ax[1], ax[0]], along = ([x, z]) => (x - cx) * ax[0] + (z - cz) * ax[1], far = max(...O.map(along)), near = min(...O.map(along));
    const Y = p => low + (high - low) * (along(p) - near) / (far - near), at = (u, v) => [cx + ax[0] * u + bx[0] * v, cz + ax[1] * u + bx[1] * v]; // one tilted plane, highest at the outer end
    prism(b, inset(O, .5), -6, .9, '#b5b3aa', { roofHex: '#6d7f58' }); prism(b, O, -6, .5, '#b5b3aa', { top: false });
    const T = O.map(p => [...p]); for (const [i, j, k] of tri(T)) b.pushTri(GLASS, ...[i, j, k].map(n => [T[n][0], Y(T[n]), T[n][1]]), '#6d8787');
    // walls: glass between white steel ribs, following the slope of the roof
    O.forEach((p, i) => { const q = O[(i + 1) % O.length], f = wallFrame(p, q); curvedWall(b, p, q, { top: u => lerp(Y(p), Y(q), u / f.L) - .1, y0: .5, fh: 5.2, bay: 4.2, fin: .35, band: .28, glass: tone[(i * 3) % 4], frame: steel, lit: .22 }); });
    // square grid of the roof with a darker and a lighter pane here and there
    const G = 4.6, up = ([x, z], d = .1) => [x, Y([x, z]) + d, z], inP = p => { let c = false; for (let i = 0, j = O.length - 1; i < O.length; j = i++) if ((O[i][1] > p[1]) !== (O[j][1] > p[1]) && p[0] < (O[j][0] - O[i][0]) * (p[1] - O[i][1]) / (O[j][1] - O[i][1]) + O[i][0]) c = !c; return c; };
    for (let u = near + G / 2; u < far; u += G) for (let v = -11 * G; v < 11 * G; v += G) { const C = [at(u, v), at(u + G, v), at(u + G, v + G), at(u, v + G)]; if (C.every(inP)) b.pushQuad(GLASS, ...C.map(p => up(p, .05)).reverse(), tone[(b.rng() * 4) | 0]); }
    const bar = (o, d, w) => { const S = cutLine(O, o, d), n = [-d[1] * w, d[0] * w]; for (let i = 0; i + 1 < S.length; i += 2) { const p = [o[0] + d[0] * S[i], o[1] + d[1] * S[i]], q = [o[0] + d[0] * S[i + 1], o[1] + d[1] * S[i + 1]]; const V = [[p[0] - n[0], p[1] - n[1]], [p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]]]; b.pushQuad(WALL, ...V.map(v => up(v, .14)), steel); } };
    let c = 0; for (let u = near + G / 2; u < far; u += G) bar(at(u, 0), bx, c++ % 2 ? .13 : .22); c = 0; for (let v = -11 * G; v <= 11 * G; v += G) bar(at(near, v), ax, c++ % 2 ? .22 : .13);
    tube(b, [...O, O[0]].map(p => up(p, .1)), .45, '#f4f5f2', { sides: 5 });
    // glazed lean-to between the court roof and the petal
    for (let i = 0; i < 12; i++) { const m = lerp(a[1] + .06, a[0] - .06, i / 12), n = lerp(a[1] + .06, a[0] - .06, (i + 1) / 12), p = (r, t, y) => [cx + r * cos(t), y, cz + r * sin(t)]; b.pushQuad(GLASS, p(17.6, m, 6.9), p(17.6, n, 6.9), p(ring, n, 9.4), p(ring, m, 9.4), i % 2 ? '#5c7a86' : '#6b8993'); const w = .012; b.pushQuad(WALL, p(17.5, m - w, 7), p(17.5, m + w, 7), p(ring, m + w, 9.5), p(ring, m - w, 9.5), steel); }
    colls.push({ pts: O.filter((_, i) => i % 2 === 0).flat().map(v => +v.toFixed(1)), h: +low.toFixed(1) + 6 });
  }
  // round court roof with the open ring in the middle and a small garden below
  const disc = ellipse(cx, cz, ring + .2, ring + .2, 48), eye = ellipse(cx, cz, 6, 6, 28), dy = 6.6;
  flat(b, disc, dy, white, { holes: [eye] }); for (let i = 0; i < 28; i++) { const p = eye[i], q = eye[(i + 1) % 28]; b.pushQuad(GLASS, [p[0], .2, p[1]], [q[0], .2, q[1]], [q[0], dy, q[1]], [p[0], dy, p[1]], i % 2 ? '#4f6871' : '#5c7680'); }
  lathe(b, cx, cz, [[6, dy], [6, dy + .9], [6.5, dy + .9], [6.5, dy]], '#d3d2cb', { sides: 28, smooth: false }); flat(b, eye, .2, '#6a7550'); for (const [x, z, r] of [[-2, 1, 1.6], [2, -1.6, 1.9], [1, 2.6, 1.2], [-1.6, -2.6, 1.3]]) lathe(b, cx + x, cz + z, [[r * .7, .2], [r, 1.6], [r * .7, 3], [0, 3.6]], '#566b3c', { sides: 7 });
  prism(b, disc, -6, dy, '#cfd0cb', { top: false });
  windows(b, [.6, 15.4], [-13.9, 14.4], { y0: .2, floors: 1, fh: 5.8, bay: 2.1, style: 'curtain', glass: '#64808a', frame: steel, lit: .7 });
  // service wing on the far side, white roof terrace
  const wing = [[-65.4, -21.7], [-48.7, -53.1], [-36.1, -46.2], [-22, -23.6], [-25.8, -12.6], [-46.1, -11.7]]; prism(b, wing, -6, dy, '#cfd0cb', { roofHex: white }); windowsAll(b, wing, { y0: .4, fh: 5.6, floors: 1, bay: 3, style: 'curtain', glass: '#4b626b', frame: steel, minEdge: 9 }); parapet(b, wing, dy, .8, '#d6d5ce');
  for (const [x, z] of [[-46, -30], [-38, -36], [-34, -22]]) box(b, x - .9, x + .9, z - .8, z + .8, dy, dy + 1.3, '#bfc1bd');
  // entrance between two petals, facing +z
  prism(b, [[-15.5, 13], [2.5, 13], [4, 21.5], [-18, 21.5]], 5.4, 6.1, '#f0f0ec', { bottom: true }); for (const x of [-15.4, 1.2]) tube(b, [[x, -4, 20.6], [x, 5.5, 20.6]], .2, steel, { sides: 8 });
  letters(b, '사계절전시온실', { x: -7, y: 6.15, z: 21.1, h: 1.2, hex: '#4d6a4a', depth: .18 }); doors(b, -6.6, 15.4, 5, 2.8);
  const bed = [[-20.6, 38.1], [-13, 33.9], [-10.6, 34], [-1.6, 41.6], [-3, 43]]; prism(b, bed, -5, .55, '#a9a69c', { roofHex: '#4f7440' }); prism(b, [[-20, 13], [6, 13], [10, 30], [-24, 30]], -5, .12, '#b8b4a8');
  const foot = [[-70.6, 14.2], [-64.4, 33.5], [-58.5, 49], [-46, 50.6], [-34, 47.5], [-22, 31], [-1, 31], [28, 45.4], [35, 47.8], [47.6, 44.6], [59.8, 27.4], [66.4, 7.7], [59.8, -8], [20, -17], [33, -41], [38.5, -52], [36, -61.4], [13.8, -71.2], [-4.5, -72.8], [-27, -66.6], [-30.4, -58.8], [-25, -40], [-36, -47], [-48.7, -54], [-66.4, -21.7], [-47, -8], [-68.6, 1.2]];
  await finishSite(b, { id: 'arboretum-sejong', lines: true, name: '국립세종수목원 사계절온실', en: 'Sejong National Arboretum Four Seasons Conservatory', gu, enGu, lat: 36.49754, lon: 127.287951, ry, town: false, maxTris: 18000,
    footprint: foot, coll: colls.concat([{ pts: ellipse(cx, cz, ring, ring, 14).flat().map(v => +v.toFixed(1)), h: dy }, { pts: wing.flat(), h: dy }]),
    notes: 'Position and the three petals from the mapped outline; their outline, the square roof grid, the round court with its open ring, the glazed strips beside it and the wing with a white roof were compared with satellite imagery. Documented: shaped like an iris with Mediterranean, tropical and special exhibition greenhouses, about 9,815 m2, up to 32 m high with a 32 m observation deck (https://www.telltrip.com/domestic-travel/national-sejong-arboretum-winter-greenhouse-garden/). Heights and slope of each roof, wall pattern, the court roof level, the entrance and its side, and all colours are estimates; the observation deck inside is not modelled. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// City hall: long floors stacked like roof tiles, each a little out of line with the next.
sites['civic-sejong-city-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 24, emissive: [.74, .64, .42], waterOpts: { rough: .14, metal: .35 } });
  const white = '#e4e3dd', under = '#b7b6af', glass = '#4a6573', grey = '#a9aca9';
  const out = [[-55.3, -22.8], [62.5, -22.4], [66.1, 5.5], [-21.7, 22.2], [-66.9, 6.1]], inn = [[-49.2, -17.6], [58, -16.4], [61.2, 2.6], [-21.2, 16], [-60.6, 2.4]];
  const fh = 4.5, y0 = .3, shift = [0, .5, 1.3, .3, 1.1, .2];
  prism(b, out, -6, y0, '#a5a39b');
  // six floors, each white band a little out of line with the next like layers of roof tiles
  shift.forEach((d, k) => { const y = y0 + k * fh, P = inset(out, -1.9 + d * .5);
    prism(b, P, y, y + fh, '#6c7f88', { top: false }); windowsAll(b, P, { y0: y, floors: 1, fh: fh - .6, bay: 2.9, style: 'curtain', glass, frame: '#c4c8c7', fin: .12, finDepth: .3, lit: k ? .32 : .6, minEdge: 2 });
    prism(b, inset(out, -.9 + d * .7), y + fh - 1.05, y + fh + .1, white, { bottom: true, top: k < 5, roofHex: '#c3c2ba' }); });
  // sloping white rim around a sunken roof garden
  const top = y0 + 6 * fh, rim = top + 3, gy = top + .2, I = inn;
  prism(b, out, top - .4, top + 1.3, white, { top: false });
  out.forEach((p, i) => { const q = out[(i + 1) % 5], u = I[i], v = I[(i + 1) % 5]; b.pushQuad(WALL, [u[0], rim, u[1]], [v[0], rim, v[1]], [q[0], top + 1.3, q[1]], [p[0], top + 1.3, p[1]], '#eceae4'); b.pushQuad(WALL, [u[0], gy, u[1]], [v[0], gy, v[1]], [v[0], rim, v[1]], [u[0], rim, u[1]], '#c9c8c1'); });
  flat(b, inset(I, .1), gy, '#9b978a');
  const block = (P, h, roofHex, edge = white) => { prism(b, P, gy, h, '#bfc0bb', { roofHex }); parapet(b, P, h, .45, edge, { t: .7 }); };
  const atrium = [[-13.9, -8.4], [24, -8.6], [24, 2.8], [-14.6, 9.7]]; block(atrium, top + 1.2, '#57b4b5', '#f0efea'); flat(b, inset(atrium, -.8), top + 1.35, '#4fb3b6', { bucket: GLASS });
  for (let i = 1; i < 16; i++) { const t = i / 16, x = lerp(-14, 24, t), z = lerp(9.7, 2.8, t) - .7; box(b, x - .07, x + .07, -7.8, z, top + 1.35, top + 1.5, '#d5e6e4'); } for (let i = 1; i < 6; i++) box(b, -13.4, 23.4, -8.5 + i * 2 - .06, -8.5 + i * 2 + .06, top + 1.35, top + 1.48, '#d5e6e4');
  block([[-28.9, -8.2], [-15.2, -8.6], [-15.2, 10.2], [-29.1, 6.8]], top + 1.9, grey); block([[26.8, -16], [41.5, -15.8], [38.8, -1], [41, 5], [27.3, 7.4]], top + 1.9, grey);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) box(b, 29 + k * 4.8, 32.6 + k * 4.8, -13.4 + i * 4.4, -11.2 + i * 4.4, top + 1.95, top + 2.5, '#66797f');
  // solar panels on frames
  const pv = (x0, x1, z0, z1) => { const n = round((x1 - x0) / 2.3), w = (x1 - x0) / n, y = top + .9; for (let i = 0; i < n; i++) b.pushQuad(GLASS, [x0 + i * w + .12, y, z1], [x0 + i * w + w - .12, y, z1], [x0 + i * w + w - .12, y + .9, z0], [x0 + i * w + .12, y + .9, z0], '#34444f'); b.pushQuad(WALL, [x1, gy, z0], [x0, gy, z0], [x0, y + .9, z0], [x1, y + .9, z0], '#6f7676'); };
  pv(-49, -26.5, -16.6, -13); pv(-49, -26.5, -12.6, -9.2); pv(-5, 24.5, -16.4, -13.4); pv(-5, 24.5, -13, -10); pv(-54, -34, -4.4, -.6); pv(-54, -34, 0, 3.6);
  prism(b, [[43.7, -15.6], [57, -15.4], [58, -8], [44, -4]], gy, gy + .5, '#66793f'); prism(b, [[44, -2.6], [58.4, -6.6], [59.6, 1.2], [44.4, 3.8]], gy, gy + .5, '#66793f'); box(b, 45, 50, -7.4, -4.4, gy, gy + 2.4, '#b7bab7');
  prism(b, [[-14, 11], [24, 4.4], [26, 6], [-20, 14.4]], gy, gy + .4, '#707f4c'); box(b, 14, 19, 4.8, 6.4, gy + .4, gy + .6, '#4f8a3f');
  // lower layer in front: two glazed floors under a wide white louvred roof
  const pod = [[-20.6, 21], [65.4, 4.8], [69.4, 18.8], [-18.4, 29]], pt = 9.3, pi = [[-19, 21], [64.6, 5], [67.6, 16.4], [-16.8, 26.2]];
  prism(b, pi, -6, pt - .8, '#6c7f88', { top: false }); for (const [p, q] of [[pi[2], pi[3]], [pi[1], pi[2]], [pi[3], pi[0]]]) windows(b, p, q, { y0: .4, floors: 2, fh: 4, bay: 2.6, style: 'curtain', glass: '#58747f', frame: '#dcdedc', finDepth: .35, lit: .55 });
  prism(b, pod, pt - 1, pt, white, { bottom: true }); for (let i = 1; i < 26; i++) { const t = i / 26, a = [lerp(pod[0][0], pod[1][0], t), lerp(pod[0][1], pod[1][1], t)], c = [lerp(pod[3][0], pod[2][0], t), lerp(pod[3][1], pod[2][1], t)]; b.pushQuad(WALL, [a[0], pt + .06, a[1] + 1.4], [c[0], pt + .06, c[1] - 1.2], [c[0] + .5, pt + .06, c[1] - 1.2], [a[0] + .5, pt + .06, a[1] + 1.4], '#c4c1b8'); }
  // entrance
  { const p = [-6, 24.95], q = [10, 23.1]; box(b, -7, 11, 22, 30.4, 4.3, 4.9, white, { bottom: true }); for (const x of [-6.2, 10.2]) box(b, x - .25, x + .25, 29.4, 29.9, -4, 4.3, under, { top: false }); box(b, -5, 9, 21, 27.2, .3, 4.3, '#718b96', { bucket: GLASS, top: false }); doors(b, 2, 27.25, 7, 3); box(b, -9, 13, 24, 31, -4, .3, '#b2afa5'); stairs(b, -9, 13, 31, 0, .3, '#bab6ac'); letters(b, '세종특별자치시청', { x: 2, y: 5, z: 30.1, h: 1.4, hex: '#36434b', depth: .2 }); }
  for (let i = 0; i < 4; i++) flagpole(b, 17 + i * 2.6, 30, 12, ['#f4f4f2', '#dfe8f4', '#f4f4f2', '#dcebdf'][i]);
  await finishSite(b, { id: 'civic-sejong-city-hall', name: '세종특별자치시청', en: 'Sejong City Hall', gu, enGu, lat: 36.480022, lon: 127.288894, ry: .4951,
    footprint: [[-56, -23.8], [63.4, -23.4], [67.2, 5], [70, 19.4], [27, 24.6], [27, 31.6], [-9.4, 31.6], [-19, 29.8], [-23, 22.8], [-68, 6.6]], coll: [{ pts: inset(out, -1).flat().map(v => +v.toFixed(1)), h: 28 }, { pts: pi.flat(), h: 9 }],
    notes: 'Outline, heading and position from the mapped building. The five sided plan, the white rim around the sunken roof garden, the glazed atrium roof, roof blocks, solar panels, planting and the lower layer in front were compared with satellite imagery. Documented: six floors above ground and one below, 32,870 m2, a design that stacks the form of traditional roof tiles, with solar power among its energy sources (https://www.ajunews.com/view/20150430150459375). Floor height, the level of the lower layer, how far each floor shifts, glazing, entrance, sign and colours are estimates. The council building beside it is not part of this model. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Arts centre: a sheet of ground cut loose, two opposite corners lifted, glass fronts under them.
sites['arts-sejong-center'] = async () => {
  const b = createHeritageBuilder({ seed: 25, emissive: [.82, .68, .44], waterOpts: { rough: .1, metal: .35 } });
  const conc = '#c9c5bb', dark = '#a5a39b', seam = '#aaa69c', C = [[-40.7, -38.8], [50, -38.3], [50.5, 49.6], [-46.4, 6]];
  // an irregular fan: the ground rises from the west plaza to a long high edge in the east
  const xz = (u, v) => [0, 1].map(i => lerp(lerp(C[0][i], C[1][i], u), lerp(C[3][i], C[2][i], u), v)), roof = (u, v) => .5 + (23.5 + 1.5 * v) * u ** 1.06 + 2.2 * v * (1 - u), T = 1.7;
  sheet(b, (u, v) => { const [x, z] = xz(u, v); return [x, roof(u, v), z]; }, 16, 10, u => [conc, '#c0bbb0', '#cdc9c0', '#c4c0b5'][round(u * 16) % 4], { thick: T, underHex: '#b6b0a3' });
  for (const u of [.1, .29, .47, .64, .82]) { const n = 8; for (let k = 0; k < n; k++) { const p = (t, v) => { const [x, z] = xz(t, v); return [x, roof(t, v) + .08, z]; }, v0 = lerp(.03, .97, k / n), v1 = lerp(.03, .97, (k + 1) / n); b.pushQuad(WALL, p(u - .002, v1), p(u + .002, v1), p(u + .002, v0), p(u - .002, v0), seam); } }
  { const e = [[.02, .97], [.02, .98]]; for (const v of [.035, .965]) for (let k = 0; k < 12; k++) { const p = (t, w) => { const [x, z] = xz(t, w); return [x, roof(t, w) + .08, z]; }, a = lerp(e[0][0], e[0][1], k / 12), c = lerp(e[0][0], e[0][1], (k + 1) / 12); b.pushQuad(WALL, p(a, v + .003), p(c, v + .003), p(c, v - .003), p(a, v - .003), seam); } }
  // walls under the slab: set back below the lifted east edge, flush where it is low
  const W = [[.06, .95], [.93, .95], [.93, .05], [.06, .05]].map(uv => ({ uv, p: xz(...uv) }));
  prism(b, W.map(r => r.p), -6, .15, dark);
  W.slice(0, 3).forEach((to, i) => {
    const from = W[(i + 1) % 4], f = wallFrame(from.p, to.p), at = u => [lerp(from.uv[0], to.uv[0], u / f.L), lerp(from.uv[1], to.uv[1], u / f.L)], topY = u => roof(...at(u)) - T + .3, n = 24;
    curvedWall(b, from.p, to.p, { top: topY, y0: .1, fh: 4.7, bay: i === 1 ? 2.2 : 3, fin: i === 1 ? .7 : .3, band: .35, glass: i === 1 ? '#5b7884' : '#506a76', frame: '#e0dfd9', lit: .55 });
    if (i === 0) for (let k = 0; k < n; k++) { const u0 = k * f.L / n, u1 = (k + 1) * f.L / n, w = (at(u0)[0] + at(u1)[0]) / 2, foot = w < .62 ? .1 : 9.6; if (topY(u0) < .3 || topY(u1) < .3) continue; if (w > .62 && w < .9 ? topY(u0) > foot + 1 : true) b.pushQuad(WALL, f.at(u1, foot, .5), f.at(u0, foot, .5), f.at(u0, topY(u0), .5), f.at(u1, topY(u1), .5), k % 2 ? conc : '#cfcdc5'); }
  });
  prism(b, [[-40.7, -38.6], [-39.6, -20], [-45, 8], [-49.7, 7], [-49.8, -8.7]], -6, .55, '#bdbbb3', { roofHex: conc }); // the west edge runs level into the plaza
  // stage house at the south-west, standing over the slab and past its edge, louvred roof
  const S = [[-13.2, -13.3], [8.4, -5.5], [-6.1, 34.4], [-24.9, 27]], hs = 30.5; prism(b, S, -6, hs, '#bfbab0', { roofHex: '#cfcabd' }); parapet(b, S, hs, .6, '#d5dad6', { t: .5 });
  // its upper third is wrapped in pale glass panels in five rows, the stone wall below stays plain
  { const Q = outward(S), g0 = 20.4, rows = 5, dy = (hs + .3 - g0) / rows; Q.forEach((p, i) => { const f = wallFrame(p, Q[(i + 1) % 4]), n = round(f.L / 2.4), w = f.L / n;
      for (let r = 0; r < rows; r++) { pane(b, f, 0, f.L, g0 + r * dy, g0 + r * dy + dy, .18, ['#c0cdc8', '#c9d4cf', '#bccac6'][r % 3], WALL); pane(b, f, 0, f.L, g0 + r * dy - .06, g0 + r * dy + .06, .24, '#8b9793', WALL); } for (let k = 1; k < n; k++) pane(b, f, k * w - .05, k * w + .05, g0, hs + .3, .23, '#96a29e', WALL); });
    // orange name panel and a strip of windows at the plaza side
    const f = wallFrame(S[0], S[3]), L = f.L, d = [(S[3][0] - S[0][0]) / L, (S[3][1] - S[0][1]) / L], F = (u, o) => [S[0][0] + d[0] * u - d[1] * o, S[0][1] + d[1] * u + d[0] * o], q = (u0, u1, y0, y1, o, hex, m = WALL) => { const [a, c] = [F(u0, o), F(u1, o)]; b.pushQuad(m, [a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], hex); };
    q(L * .71, L - .1, g0 + .1, hs + .2, .3, '#e07a3c'); q(L * .61, L - .4, g0 - 1.7, g0 - .15, .1, '#7f9ba3', LIT); { const [x, z] = F(L * .853, .3); letters(b, '세종예술의전당', { x, z, y: g0 + 1.3, h: 1.35, dir: d, hex: '#2f3563', depth: .1 }); } }
  {
    const s = (u, v) => [0, 1].map(i => lerp(lerp(S[0][i], S[1][i], u), lerp(S[3][i], S[2][i], u), v)); for (let k = 0; k < 7; k++) { const v0 = .1 + k * .127, v1 = v0 + .085, q = [s(.12, v0), s(.88, v0), s(.88, v1), s(.12, v1)]; prism(b, q, hs - .2, hs + .7, '#4d5254', { roofHex: '#6d7070' }); for (let i = 0; i < 6; i++) { const u = .14 + i * .124; prism(b, [s(u, v0), s(u + .06, v0), s(u + .06, v1), s(u, v1)], hs + .7, hs + .78, '#a5a69f'); } } }
  // small hall beside it
  const low = [[-25.3, -24], [-12.6, -22], [-19.4, 5], [-32.7, -1.8]]; prism(b, low, 0, 11.4, '#b5b0a5', { roofHex: conc });
  // its louvred front under a thin dark roof slab that reaches out over the slope
  prism(b, [[-29.5, -29.5], [-12.6, -22.6], [-18.6, 5], [-35.6, .4]], 11.4, 12.4, '#4a4d4f', { bottom: true, roofHex: conc });
  for (const [p, q] of [[low[0], low[3]], [low[1], low[0]]]) { const f = wallFrame(q, p).at(0, 0, 1)[0] < q[0] ? wallFrame(q, p) : wallFrame(p, q), n = round(f.L / 1.75), w = f.L / n; pane(b, f, .3, f.L - .3, 5.6, 11.2, .06, '#6a6d6c', WALL); for (let k = 0; k <= n; k++) rib(b, f, max(.3, k * w - .09), min(f.L - .3, k * w + .09), 5.6, 11.2, .06, .3, '#a3a49f', { under: false }); for (let y = 6.3; y < 11; y += .95) pane(b, f, .3, f.L - .3, y, y + .18, .16, '#8d8f8c', WALL); }
  // handrails on the walkable slope
  { const P = (u, v) => { const [x, z] = xz(u, v); return [x, roof(u, v), z]; }; for (const [a, c] of [[[.03, .1], [.62, .1]], [[.12, .1], [.12, .93]], [[.03, .8], [.2, .8]]]) { const K = 5, at = k => P(lerp(a[0], c[0], k / K), lerp(a[1], c[1], k / K)); tube(b, [at(0), at(K / 2), at(K)].map(([x, y, z]) => [x, y + 1.15, z]), .05, '#6f7476', { sides: 3 }); for (let k = 0; k <= K; k++) { const [x, y, z] = at(k); b.pushQuad(WALL, [x - .05, y, z - .05], [x + .05, y, z + .05], [x + .05, y + 1.15, z + .05], [x - .05, y + 1.15, z - .05], '#6f7476'); } } }
  // lower yard roof with louvres at the south-west corner
  const yard = [[-46.2, 6.6], [-49.6, 25], [-24, 26.5], [-22, 14]]; prism(b, yard, -6, 3, '#bdbbb3', { roofHex: '#d3cfc3' }); parapet(b, yard, 3, .5, conc); for (let i = 0; i < 12; i++) { const x = -48 + i * 2; box(b, x, x + 1.1, 21.4, 24.6, 3, 3.5, '#85888a'); }
  // forecourt in the east: canopies and entrance below the high edge
  const fx = xz(.93, .5)[0]; box(b, fx - 2, 63, -36, 41, -5, .15, '#c4c0b5');
  for (const z of [-37, -8]) { box(b, 51.5, 58.6, z - 4.4, z + 4.4, 4.1, 4.7, '#55626a', { bottom: true }); for (const w of [-4, 4]) box(b, 57.8, 58.2, z + w - .2, z + w + .2, -3, 4.1, dark, { top: false }); }
  { const f = wallFrame([fx + .9, -14], [fx + .9, -2]); for (let i = 0; i < 6; i++) pane(b, f, i * 2 + .1, i * 2 + 1.8, .15, 3, .06, '#7f97a0', LIT); box(b, fx - 1, fx + .9, -14.6, -1.4, .1, 4.3, '#718a95', { bucket: GLASS }); }
  letters(b, '세종예술의전당', { x: 58.65, y: 4.9, z: -8, h: 1.05, dir: [0, -1], hex: '#3b4146', depth: .2 });
  // drop-off entrance on the parking side, facing +z
  { const [ex, ez] = [30, 39.4]; box(b, ex - 8, ex + 8, ez - 4, ez + 2, .1, 4.4, '#718a95', { bucket: GLASS, top: false }); box(b, ex - 9.5, ex + 9.5, ez - 5, ez + 6, 4.4, 5, '#e6e4dd', { bottom: true }); doors(b, ex, ez + 2.05, 8, 2.9); for (const x of [-9, 9]) box(b, ex + x - .2, ex + x + .2, ez + 5.2, ez + 5.6, -4, 4.4, dark, { top: false });
    letters(b, '세종예술의전당', { x: ex, y: 5.2, z: ez + 5.7, h: 1.35, hex: '#3b4146', depth: .2 }); prism(b, [[ex - 14, ez - 8], [ex + 14, ez - 4], [ex + 14, ez + 7], [ex - 14, ez + 7]], -5, .15, '#b5b1a7'); }
  await finishSite(b, { id: 'arts-sejong-center', name: '세종예술의전당', en: 'Sejong Arts Center', gu, enGu, lat: 36.486579, lon: 127.267259, ry: .5018,
    footprint: [[-41.4, -39.8], [51, -42.4], [63, -42.4], [63, 41], [51.6, 50.8], [44.6, 47.4], [15.6, 47.4], [8, 35], [-6, 35.4], [-24, 28.4], [-50.4, 26.2], [-50.6, -9]], coll: [{ pts: [xz(.3, .06), xz(.92, .06), xz(.92, .94), xz(.3, .94)].flat().map(v => +v.toFixed(1)), h: 7 }, { pts: S.flat(), h: 30 }, { pts: yard.flat(), h: 3 }],
    notes: 'Position, heading and size from the mapped outline at its address (https://www.ktriptips.com/kor/culture/3028068, five floors above ground and one below). The irregular fan of the roof, the stage house with its louvres, the lower hall, joints, canopies and which edges are high were compared with satellite imagery. Documented: the architects describe a piece of the ground cut loose with its ends lifted, which opens the fronts to the city and to the park, in concrete (https://www.archdaily.com/976688/sejong-art-center-designcamp-moonpark-dmp). The plaza front was compared with a public photograph, which confirms the walkable stone slope with glass under its northern edge, the stage house with stone below and pale glass panels above, an orange name panel, and the louvred lower box under a thin dark roof slab. The artwork on the panel is left out. Heights, slab thickness, the parking side with its entrance and sign, the eastern front and exact colours are estimates. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Lake stage: a river pebble hollowed out over a stage, with curved rows for 672 people on its own island.
sites['lake-sejong-park'] = async () => {
  const b = createHeritageBuilder({ seed: 26, emissive: [.85, .74, .52], waterOpts: { rough: .22, metal: .45 } }), ry = 2.214, L = ([x, z]) => toLocal(x, z, ry);
  const deck = '#8f8a87', edge = '#c9c7c0', railC = '#7b8184', y = .9;
  // resample a polyline to n + 1 even steps, corners rounded
  const even = (P, n) => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return Array.from({ length: n + 1 }, (_, k) => { const s = S.at(-1) * k / n; let i = 1; while (i < P.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]), g = j => P[max(0, min(P.length - 1, j))], [a, c, d, e] = [g(i - 2), g(i - 1), g(i), g(i + 1)]; return [0, 1].map(m => .5 * (2 * c[m] + (d[m] - a[m]) * t + (2 * a[m] - 5 * c[m] + 4 * d[m] - e[m]) * t * t + (3 * c[m] - a[m] - 3 * d[m] + e[m]) * t ** 3)); }); };
  const off = (P, d) => P.map((p, i) => { const a = P[max(0, i - 1)], c = P[min(P.length - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]); return [p[0] - (c[1] - a[1]) / l * d, p[1] + (c[0] - a[0]) / l * d]; });
  const rail = P => { for (const h of [.6, 1.1]) tube(b, P.map(([x, z]) => [x, y + h, z]), h > 1 ? .06 : .035, railC, { sides: 3 }); for (let i = 0; i < P.length; i++) box(b, P[i][0] - .05, P[i][0] + .05, P[i][1] - .05, P[i][1] + .05, y, y + 1.1, railC); };
  const strip = (P, w) => { const A = off(P, w / 2), B = off(P, -w / 2); for (let i = 0; i + 1 < P.length; i++) prism(b, [A[i], A[i + 1], B[i + 1], B[i]], y - .8, y, edge, { bottom: true, roofHex: i % 2 ? deck : '#96918d' }); return [A, B]; };
  // curved footbridge across the lake, widened to a square in the middle
  const north = even([[-118.3, -86.4], [-90.7, -70.8], [-63, -55.3], [-38.8, -41.5], [-26.2, -31.5]], 16).map(L), south = even([[23.2, 27.2], [32, 51.8], [40.6, 76], [44.8, 101.9]], 11).map(L);
  for (const P of [north, south]) { for (const Q of strip(P, 6)) rail(Q); for (let i = 1; i < P.length - 1; i += 3) prism(b, ellipse(...P[i], .9, .9, 8), -7, y - .8, '#aaa8a1', { top: false }); }
  for (const [p, r] of [[L([-64.6, -58.6]), 5], [L([39.4, 60.6]), 5]]) prism(b, ellipse(...p, r, r, 16), y - .7, y - .01, edge, { bottom: true, roofHex: deck });
  const sq = [...even([[-24.2, -34.6], [-7.6, -21], [3.8, -12.1], [8.3, -5.1], [14, 5.1], [21.6, 19.1], [26.1, 26.1]], 16), ...even([[20.4, 28.6], [15.5, 25.7], [6.4, 23.5], [-10.8, 21.9], [-21, 17.2], [-26.7, 9.5], [-28.6, .6], [-26.9, -14], [-26.1, -27.4], [-28.6, -31.8]], 22)].map(L);
  prism(b, sq, -7, y, '#b3b1aa', { roofHex: deck }); rail(sq.slice(1, 16)); rail(sq.slice(19, 38));
  // the shell: a pebble of blue scales, low at the back, one long curved mouth towards the square
  const F = even([[-20.4, -14.2], [-14.4, -12.1], [-12.1, -6.4], [-6.4, 1.3], [1.3, 6.4], [6.4, 11.5], [7.6, 17.6]], 30).map(L), B = even([[-20.4, -14.2], [-24.8, -7.6], [-27, .6], [-25.4, 8.9], [-19.7, 16.3], [-12.7, 20.2], [-2.5, 21.4], [7.6, 17.6]], 30).map(L);
  const H = 11, shell = (u, v) => { const i = min(29, Math.floor(u * 30)), t = u * 30 - i, g = P => [0, 1].map(m => lerp(P[i][m], P[i + 1][m], t)), f = g(F), k = g(B), e = max(0, sin(PI * u)) ** .62; return [lerp(f[0], k[0], v), y + .1 + H * e * cos(v * PI / 2) ** .62 * (1 + .1 * sin(PI * v)), lerp(f[1], k[1], v)]; };
  const blue = ['#4d606c', '#586c78', '#435662', '#647985', '#50646f'];
  sheet(b, (u, v) => shell(1 - u, 1 - v), 30, 11, (u, v) => blue[(round(u * 30) * 7 + round(v * 11) * 3) % 5], { thick: .55, underHex: '#cdb58c' });
  for (let i = 0; i < 30; i++) for (let j = 1; j < 10; j++) { const u = (i + (j % 2) * .5) / 30, d = .5 / 30, e = .5 / 11, v = j / 11; if (u + d > .97 || u - d < .03) continue; const q = [shell(u - d, v), shell(u, v - e), shell(u + d, v), shell(u, v + e)].map(([a, h, c]) => [a, h + .16, c]); b.pushQuad(GLASS, ...q.reverse(), blue[(i * 3 + j * 2) % 5]); } // scales
  tube(b, Array.from({ length: 31 }, (_, i) => shell(i / 30, 0)), .32, '#dfe3e4', { sides: 6 });
  for (const v of [.2, .42, .64]) tube(b, Array.from({ length: 23 }, (_, i) => { const p = shell(.08 + .84 * i / 22, v); return [p[0], p[1] - .8, p[2]]; }), .1, '#ffe2ad', { sides: 4, bucket: LIT });
  // stage floor under the shell and loose rows of benches on the square
  const stage = [...F.slice(3, 28), ...B.slice(4, 27).reverse()]; prism(b, stage, y - .4, y + .9, '#6f6a64', { roofHex: '#a08057' });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const o = off(F, -4.6 - r * 1.9), a = o[8 + i * 2], c = o[9 + i * 2], dx = c[0] - a[0], dz = c[1] - a[1], l = hypot(dx, dz), n = [-dz / l * .25, dx / l * .25]; prism(b, [[a[0] + n[0], a[1] + n[1]], [c[0] + n[0], c[1] + n[1]], [c[0] - n[0], c[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], y, y + .45, '#a4835a'); }
  for (const p of [[-5, -20.6], [9.6, -4.4], [19.4, 13]].map(L)) { tube(b, [[p[0], y, p[1]], [p[0], y + 6, p[1]]], .09, '#5b6063', { sides: 6 }); box(b, p[0] - .35, p[0] + .35, p[1] - .35, p[1] + .35, y + 6, y + 6.25, '#fff0cf', { bucket: LIT, bottom: true }); }
  const nA = off(north, 4), nB = off(north, -4), sA = off(south, 4), sB = off(south, -4);
  await finishSite(b, { id: 'lake-sejong-park', lines: true, name: '세종호수공원 수상무대 광장', en: 'Sejong Lake Park Floating Stage Plaza', gu, enGu, lat: 36.49735, lon: 127.2725, ry, town: false,
    footprint: [...nA.filter((_, i) => i % 4 === 0), ...sq.slice(18, 39).reverse().filter((_, i) => i % 3 === 0), ...sA.filter((_, i) => i % 3 === 0 || i === 11), ...sB.filter((_, i) => i % 3 === 0 || i === 11).reverse(), ...sq.slice(0, 17).reverse().filter((_, i) => i % 3 === 0), ...nB.filter((_, i) => i % 4 === 0).reverse()],
    coll: [{ pts: stage.filter((_, i) => i % 4 === 0).flat().map(v => +v.toFixed(1)), h: 5 }],
    notes: 'Moved to the mapped outline of the stage island in the middle of the curved footbridge across the lake (it stood 170 m to the north in open water). The plan of the bridge, the square, the crescent shell and its blue scales was compared with satellite imagery. Documented: a stage island on the lake shaped after a pebble of the Geum river, with 672 seats (https://www.telltrip.com/domestic-travel/sejong-lake-park-spring-flower-trail/). No fixed seating is visible from above, so only a few benches are shown. Shell height, how the mouth opens, deck level, lining, railings, benches and exact colours are estimates. No imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Ieung Bridge: a ring of two decks on a white steel tube truss over the Geum river. Radius and centre fitted to the mapped path.
sites['sejong-ieung-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 27, emissive: [.75, .74, .7], waterOpts: { rough: .1, metal: .4 } });
  const R = 230, N = 96, up = 17, low = 10.8, white = '#dfe2e2', deck = '#a99c86', cyc = '#8d5f4f', edge = '#c9cdcd';
  const at = (i, r, y) => { const a = i / N * 2 * PI; return [r * cos(a), y, r * sin(a)]; };
  const band = (r0, r1, y0, y1, top, side) => { for (let i = 0; i < N; i++) {
    b.pushQuad(WALL, at(i, r0, y1), at(i + 1, r0, y1), at(i + 1, r1, y1), at(i, r1, y1), top); b.pushQuad(WALL, at(i, r1, y0), at(i + 1, r1, y0), at(i + 1, r0, y0), at(i, r0, y0), side);
    b.pushQuad(WALL, at(i + 1, r1, y0), at(i, r1, y0), at(i, r1, y1), at(i + 1, r1, y1), side); b.pushQuad(WALL, at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r0, y1), at(i, r0, y1), side); } };
  band(R - 6, R + 6, up - .7, up, deck, edge); band(R - 3.5, R + 3.5, low - .5, low, cyc, edge);
  for (let i = 0; i < N; i++) for (const [r0, r1, h] of [[R - 3.6 + 1.7 * sin(i * .8), R - .6 + 2.6 * sin(i * .55 + 1), i % 4 ? '#d9cbb0' : '#cfc0a4'], [R + 3.4, R + 5.4, '#77736d']]) b.pushQuad(WALL, at(i, r0, up + .02), at(i + 1, r0, up + .02), at(i + 1, r1, up + .02), at(i, r1, up + .02), h);
  // truss: bottom chords, one zigzag each side, cross beams
  for (const s of [-1, 1]) {
    tube(b, Array.from({ length: N + 1 }, (_, i) => at(i, R + s * 3.9, low - .5)), .46, white, { sides: 3 }); // the upper chord touches the deck: two sides and the underside
    for (let i = 0; i < N; i++) { const c = [[4.86, up - .7], [4.86, up - 1.2], [5.54, up - 1.2], [5.54, up - .7]].map(([r, y]) => k => at(k, R + s * r, y)); for (let k = 0; k < 3; k++) b.pushQuad(WALL, c[k](i), c[k + 1](i), c[k + 1](i + 1), c[k](i + 1), white); }
    for (let i = 0; i < N; i++) { tube(b, [at(i, R + s * 3.9, low - .5), at(i + .5, R + s * 5.2, up - .9)], .2, white, { sides: 3 }); tube(b, [at(i + .5, R + s * 5.2, up - .9), at(i + 1, R + s * 3.9, low - .5)], .2, white, { sides: 3 }); }
    for (const [r, y, st] of [[R + s * 5.8, up, 1]]) { for (const h of [1.25]) for (let i = 0; i < N; i++) for (const [e, g] of [[0, .05], [.05, 0]]) b.pushQuad(WALL, at(i, r - e, y + h - g), at(i + 1, r - e, y + h - g), at(i + 1, r + e, y + h + g), at(i, r + e, y + h + g), '#8a9092');
      for (let i = 0; i < N; i += st) { const [x, , z] = at(i, r, 0); b.pushQuad(WALL, [x - .06, y, z], [x + .06, y, z], [x + .06, y + 1.25, z], [x - .06, y + 1.25, z], '#8a9092'); } }
    for (let i = 0; i < N; i++) for (const [e, g] of [[-.1, .12], [-.5, -.12]].map(([y, d]) => [y, d])) { const T = k => at(k, R + s * (g > 0 ? 6 : 6.3), up + (g > 0 ? 0 : -.3)), B = k => at(k, R + s * (g > 0 ? 6.3 : 6), up + (g > 0 ? -.3 : -.6)); b.pushQuad(LIT, ...(s > 0 ? [B(i + 1), B(i), T(i), T(i + 1)] : [B(i), B(i + 1), T(i + 1), T(i)]), '#f3ead2'); }
  }
  // piers every 15 degrees: one concrete column with a head that widens to carry both edges of the truss
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, C = [R * cos(a), R * sin(a)], P = (r, t) => [C[0] + r * cos(a) - t * sin(a), C[1] + r * sin(a) + t * cos(a)], hex = '#c6c4bc';
    prism(b, ellipse(...C, 1.25, 1.25, 10), -9, low - 4, hex, { top: false }); prism(b, ellipse(...C, 2.6, 2.6, 10), -9, -.6, '#a3a29b');
    const E = [[-5.4, low - .95], [-5.4, low - 2], [-1.25, low - 4.6], [1.25, low - 4.6], [5.4, low - 2], [5.4, low - .95]], V = (k, t) => { const [x, z] = P(E[k][0], t); return [x, E[k][1], z]; };
    for (const t of [-1.1, 1.1]) for (const [k, m, n, o] of [[0, 1, 4, 5], [1, 2, 3, 4]]) { const q = [V(k, t), V(m, t), V(n, t), V(o, t)]; b.pushQuad(WALL, ...(t < 0 ? q.reverse() : q), hex); }
    for (let k = 0; k < 6; k++) { const m = (k + 1) % 6; b.pushQuad(WALL, V(m, 1.1), V(k, 1.1), V(k, -1.1), V(m, -1.1), hex); } }
  // planting beds winding along the inner side of the upper deck
  for (let i = 0; i < N; i++) { if (i % 12 > 7) continue; const w = k => R - 5.3 + .9 + .7 * sin(k * .8), y = up + .75; b.pushQuad(WALL, at(i, R - 5.4, y), at(i + 1, R - 5.4, y), at(i + 1, w(i + 1), y), at(i, w(i), y), ['#5d7541', '#6b8048', '#8f5a4a', '#58703e'][i % 4]); b.pushQuad(WALL, at(i, w(i), up), at(i, w(i), y), at(i + 1, w(i + 1), y), at(i + 1, w(i + 1), up), '#6f6a55'); }
  // approaches in the north-west and the south-east: two wide ramps with a terrace between them, all falling from the upper deck to the bank
  const N1 = [-.503, -.864], S1 = [.537, .843], way = (d, r, t) => [d[0] * r - d[1] * t, d[1] * r + d[0] * t];
  const ramp = (d, r0, r1, t0, t1, w0, w1, y0, y1, hex, n = 2) => { for (let i = 0; i < n; i++) {
    const c = k => { const e = k / n, r = lerp(r0, r1, e), t = lerp(t0, t1, e), w = lerp(w0, w1, e) / 2, y = lerp(y0, y1, e); return [t - w, t + w].map(q => { const [x, z] = way(d, r, q); return [x, y, z]; }); }, [A, B] = c(i), [D, C] = c(i + 1), u = v => [v[0], v[1] - 1.5, v[2]];
    b.pushQuad(WALL, A, B, C, D, hex); b.pushQuad(WALL, u(D), u(C), u(B), u(A), edge); b.pushQuad(WALL, u(B), u(C), C, B, edge); b.pushQuad(WALL, u(D), u(A), A, D, edge); }
    for (const s of [-1, 1]) { const P = k => { const [x, z] = way(d, lerp(r0, r1, k), lerp(t0, t1, k) + s * (lerp(w0, w1, k) / 2 - .15)); return [x, lerp(y0, y1, k) + 1.2, z]; }; tube(b, [P(0), P(1)], .06, '#4f4a44', { sides: 3 }); for (let i = 0; i <= 14; i++) { const [x, y, z] = P(i / 14); b.pushQuad(WALL, [x - .06, y - 1.2, z], [x + .06, y - 1.2, z], [x + .06, y, z], [x - .06, y, z], '#4f4a44'); } }
    for (const k of [.12, .36, .6]) { const [x, z] = way(d, lerp(r0, r1, k), lerp(t0, t1, k)); prism(b, ellipse(x, z, .9, .9, 8), -9, lerp(y0, y1, k) - 1.5, '#c0c0ba', { top: false }); } };
  const yN = 14.4, yS = 7.7, tarmac = '#6f6e6b', plank = '#d9cbb0';
  for (const s of [-1, 1]) { ramp(N1, R + 5.4, 341, s * 14, s * 11.6, 9.4, 7.4, up, yN, tarmac); ramp(S1, R + 5.4, 334, s * 14, s * 11.8, 9.4, 7.2, up, yS, tarmac); }
  ramp(S1, R + 5.4, 334, 0, 0, 18.4, 15.6, up, yS, plank); ramp(N1, R + 5.4, 276, 0, 0, 17, 5, up, lerp(up, yN, .38), plank); ramp(N1, 296, 341, 0, 0, 5, 7, lerp(up, yN, .57), yN, plank);
  for (const [r, t, w, l] of [[246, -5, 1.4, 5], [262, 5, 1.4, 7], [284, -5, 1.4, 6], [306, 0, 4.6, 8]]) { const h = lerp(up, yS, (r - R - 5.4) / (334 - R - 5.4)); prism(b, [[r - l, t - w], [r + l, t - w], [r + l, t + w], [r - l, t + w]].map(([q, e]) => way(S1, q, e)), h - 1.5, h + .75, '#8c8b85', { roofHex: '#6f8060' }); }
  // observation tower between the north-western ramps: ring shaped platforms around an open core
  const [tx, tz] = way(N1, 286, 0), Y = 44, ringDeck = (r0, r1, y0, y1, top) => { const n = 28, o = ellipse(tx, tz, r1, r1, n), i = ellipse(tx, tz, r0, r0, n); prism(b, o, y0, y1, white, { top: false }); flat(b, o, y1, top, { holes: [i] }); flat(b, o, y0, edge, { holes: [i], up: false }); i.forEach((p, k) => { const q = i[(k + 1) % n]; b.pushQuad(WALL, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], white); }); };
  ringDeck(4.4, 9.7, Y - 6.5, Y - 5.7, '#a87f64'); ringDeck(5.4, 8.4, up + 3.2, up + 3.8, '#a87f64');
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, c = (i + 2) / 8 * 2 * PI; tube(b, [[tx + 5 * cos(a), -9, tz + 5 * sin(a)], [tx + 8.6 * cos(c), Y - 6.4, tz + 8.6 * sin(c)]], .3, white, { sides: 5 }); }
  tube(b, Array.from({ length: 46 }, (_, i) => { const a = i / 45 * 5 * PI, h = i / 45; return [tx + 3.6 * cos(a), lerp(yN + 2, Y - 6.2, h), tz + 3.6 * sin(a)]; }), .5, white, { sides: 4 }); prism(b, ellipse(tx, tz, 1.3, 1.3, 12), -9, Y - 3, '#cfd3d3');
  for (const r of [9.5, 4.5]) { tube(b, Array.from({ length: 29 }, (_, i) => { const a = i / 28 * 2 * PI; return [tx + r * cos(a), Y - 4.5, tz + r * sin(a)]; }), .07, '#8a9092', { sides: 3 }); for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI; for (const [u, w] of [[.04, 0], [0, .04]]) b.pushQuad(WALL, [tx + r * cos(a) - u, Y - 5.7, tz + r * sin(a) - w], [tx + r * cos(a) + u, Y - 5.7, tz + r * sin(a) + w], [tx + r * cos(a) + u, Y - 4.5, tz + r * sin(a) + w], [tx + r * cos(a) - u, Y - 4.5, tz + r * sin(a) - w], '#8a9092'); } }
  tube(b, [[tx, Y - 3, tz], [tx, Y, tz]], .12, white, { sides: 6 });
  // the piers stand on the mapped path along the ring, so they do not stop a walker
  const M = 24, r1 = v => v.map(q => +q.toFixed(1)), aN = Math.atan2(...[...N1].reverse()) + 2 * PI, aS = Math.atan2(...[...S1].reverse()); // outline of the ring with its two approaches
  const outer = []; for (let i = 0; i <= M * 2; i++) { const a = i / M / 2 * 2 * PI * .998; for (const [A, d, e] of [[aS, S1, 336], [aN, N1, 343]]) if (a > A && a - 2 * PI / M / 2 <= A) outer.push(...[[R + 6, -20], [e, -17], [e, 17], [R + 6, 20]].map(([r, t]) => way(d, r, t))); if (abs(a - aS) > .1 && abs(a - aN) > .1) outer.push([(R + 8) * cos(a), (R + 8) * sin(a)]); }
  const inner = Array.from({ length: M + 1 }, (_, i) => { const a = i / M * 2 * PI * .998; return [(R - 8) * cos(a), (R - 8) * sin(a)]; });
  await finishSite(b, { id: 'sejong-ieung-bridge', name: '금강보행교 (이응다리)', en: 'Geumgang Pedestrian Bridge (Ieung Bridge)', gu, enGu, lat: 36.483588, lon: 127.28575, ry: 0, town: false, near: 2600, h: 44, clear: 0,
    footprint: [...outer, ...inner.reverse()].map(r1), coll: [{ pts: ellipse(tx, tz, 1.4, 1.4, 8).flat().map(v => +v.toFixed(1)), h: 28 }],
    notes: 'Radius from the documented length (1,446 m on the centre line, 230 m), centre, the two approaches with their paired ramps and the round observation tower between the north-western ones compared with satellite imagery. Documented: a ring bridge of 1,446 m over the Geum river, about 460 m across, walking on the upper deck and bicycles below, on a steel tube truss (https://www.asiae.co.kr/en/article/2021011210291282585, https://www.news-wa.com/article/travel/tour-korea/2026/11/28/20261128500011). The view from the tower was compared with a public photograph, which confirms single concrete columns with widened heads, planting beds along the inner side of the deck and white ramp girders with dark handrails. Deck heights and widths, truss panels, pier count and sizes, the slopes, form and height of the observation tower, the pattern of the paving and colours are estimates. No imagery or logos.' });
  farFrom('sejong-ieung-bridge', 560);
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
