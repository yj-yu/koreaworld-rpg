// Daejeon old town and its landmarks: station towers, the 1932 provincial office, the bus terminal, the market arcade, the LED
// canopy, the bridge sculpture, the national cemetery gate and the zoo gate. Outlines and headings come from the mapped buildings
// and roads. What is documented and what is estimated is written in the notes of each place.
// Run: node scripts/regional-landmarks/chungcheong/daejeon-oldtown.mjs [id ...]
import { createHeritageBuilder, addPaljakRoof, addDancheongBand, addKoreanPine } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, inset, outward, prism, flat, parapet, pane, rib, wallFrame, windows, windowsAll, lathe, tube, sheet, stairs, flagpole, letters, farBox, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { sin, cos, PI, abs, min, max } = Math;
const mk = (seed, o = {}) => createHeritageBuilder({ seed, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 }, ...o });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .3, ...o });
const curtain = (b, P, y0, floors, fh, o = {}) => windowsAll(b, P, { y0, floors, fh, bay: 2.6, style: 'curtain', margin: .1, minEdge: 1.5, glass: '#4a7388', frame: '#c3cacd', lit: .25, ...o });

// Railway headquarters: two 28 storey towers of the same plan, a bowed glass face to the south with a white band on every floor, a
// flat roof with a large round helipad, and between them a low block with two white roof frames, a garden and a folded grey canopy.
sites['daejeon-korail-towers'] = async () => {
  const b = mk(21), white = '#d3d6d4', glass = '#3f535e', stone = '#b7b2a6', sand = '#b59c7c', metal = '#a8b1b4';
  const H = 138, FH = 121 / 28, Y0 = H - 121;
  // South tower in place, the north one is the same plan moved along the tracks.
  const plan = [[-23.7, 42], [-4.1, 42.6], [4, 44.7], [8.6, 48.2], [10.5, 60.4], [10.2, 75.2], [4, 76.9], [-2.6, 77.4], [-9.4, 76.6], [-16.4, 74.6], [-23, 71.3], [-25, 50.2]], shift = [[0, 0], [-15.7, -121.1]];
  for (const [dx, dz] of shift) {
    const P = outward(plan.map(([x, z]) => [x + dx, z + dz])), lx = x => x - dx, lz = z => z - dz;
    prism(b, P, -5, H, glass, { top: false });
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length], f = wallFrame(p, q), mx = lx((p[0] + q[0]) / 2), mz = lz((p[1] + q[1]) / 2), east = mx > 5 && mz < 76, south = mz > 72 && !east, n = max(1, Math.round(f.L / 5));
      if (east) {
        // Pale stone side with narrow ribbon windows and upright fins at its south edge.
        pane(b, f, 0, f.L, 0, H, .1, stone);
        for (let k = 0; k < 28; k++) pane(b, f, f.L * .12, f.L * .88, Y0 + k * FH + 1.1, Y0 + k * FH + 2.7, .16, k % 5 === 2 ? '#5b717c' : '#465862', b.rng() < .3 ? LIT : GLASS);
        for (const u of [.36, .64]) pane(b, f, f.L * u - .25, f.L * u + .25, Y0, H, .2, stone);
        return;
      }
      for (let k = 0; k < 28; k++) {
        const y = Y0 + k * FH;
        for (let j = 0; j < n; j++) pane(b, f, f.L * j / n + .05, f.L * (j + 1) / n - .05, y + .55, y + FH, .05, ['#3c505b', '#4d6673', '#5f7a87', '#44606e'][(k * 3 + j * 5 + i) % 4], b.rng() < .26 ? LIT : GLASS);
        if (south) rib(b, f, 0, f.L, y, y + .55, 0, .55, white, { ends: false }); else pane(b, f, 0, f.L, y, y + .55, .12, white);
      }
      if (!south) for (let j = 1; j < n; j++) pane(b, f, f.L * j / n - .12, f.L * j / n + .12, Y0, H, .16, white);
    });
    prism(b, inset(P, .25), H - .9, H, white, { bottom: true, roofHex: sand }); parapet(b, inset(P, .25), H, 1.5, white, { t: .5 });
    // Helipad: a wide ring on a drum, a dark gap and the pale landing deck.
    const cx = -9 + dx, cz = 60.4 + dz;
    lathe(b, cx, cz, [[9, H], [9, H + 3.2], [12.6, H + 4], [12.6, H + 4.7], [9.1, H + 4.7]], '#cfcabd', { sides: 32 }); lathe(b, cx, cz, [[9.1, H + 4.7], [9.1, H + 4.1], [7.5, H + 4.1]], '#5d6260', { sides: 32 }); lathe(b, cx, cz, [[7.5, H + 4.1], [7.5, H + 5], [0, H + 5.05]], '#d9dbd8', { sides: 32 });
    for (const x of [-1.7, 1.7]) box(b, cx + x - .25, cx + x + .25, H + 5.05, H + 5.1, cz - 2.6, cz + 2.6, '#f4f4f0'); box(b, cx - 1.7, cx + 1.7, H + 5.05, H + 5.1, cz - .25, cz + .25, '#f4f4f0');
    box(b, 3 + dx, 6 + dx, H, H + 3, 53 + dz, 70 + dz, '#c4bba8'); tube(b, [[-21 + dx, H, 45.5 + dz], [-21 + dx, 150, 45.5 + dz]], .16, '#c9ced0', { sides: 5 });
  }
  const glazed = (P, y0, floors, fh, o = {}) => curtain(b, P, y0, floors, fh, { bay: 3.4, glass: '#3e5a68', frame: metal, lit: .4, fin: .16, ...o });
  // Halls at the south foot and at the east foot of the north tower.
  const S = [[-23.4, 72], [-7.5, 77], [10, 76], [12, 86.2], [10, 89.5], [-19.5, 98], [-23.4, 95]], N = [[-5.2, -48], [-5.2, -78], [-11.1, -101.5], [-2.3, -105], [1.5, -89.3], [2.4, -66], [1.4, -48]];
  for (const P of [S, N]) { prism(b, P, -5, 16, stone, { roofHex: '#dfe1dd' }); glazed(P, 0, 3, 5); parapet(b, P, 16, .8, white); }
  const W = [[-31, 45], [-24, 45], [-24, 77], [-30.8, 76]]; prism(b, W, -5, 11, stone, { roofHex: sand }); glazed(W, 0, 2, 5); parapet(b, W, 11, .8, white);
  // Low middle block.
  const M = [[-42.2, -46], [-9, -46], [-4, -6], [-4, 42.2], [-31, 45], [-44, 12.5], [-43, 0]]; prism(b, M, -5, 11, stone, { roofHex: '#a78d70' }); glazed(M, 0, 2, 5); parapet(b, M, 11, .7, white);
  const T = [[-9.5, -44], [.9, -57], [9.6, -56.9], [14, -12.2], [6.8, -3.6], [-6, -10]]; prism(b, T, -5, 14, stone, { roofHex: '#b3916a' }); glazed(T, 0, 2, 6.4); parapet(b, T, 14, .6, sand);
  const G = [[-.4, -10.4], [7.2, -3.6], [-.9, 6.6], [-5, -4]]; prism(b, G, -5, 14.4, '#5d7780', { roofHex: '#8ea3a8' }); glazed(G, 0, 3, 4.7);
  prism(b, [[-18.7, -36], [-12, -36], [-8, -12.4], [-18.5, -11.4]], 11, 11.7, '#8d8a80', { roofHex: '#5d7440' });
  // White frames with sunk glass roofs.
  for (const [A, n] of [[[[-35.2, -44], [-37.1, -25], [-35.6, -6]], 5], [[[-9.7, -44], [-8.4, -23.5], [-4.5, -5.6]], 4]]) {
    const mid = t => { const [p, q, r] = A, k = (1 - t) * (1 - t), l = 2 * t * (1 - t), m = t * t, qx = 2 * q[0] - (p[0] + r[0]) / 2; return [k * p[0] + l * qx + m * r[0], p[1] + (r[1] - p[1]) * t]; }, w = n > 4 ? 11.8 : 7.6;
    const strip = (a, c, y0, y1, hex, bucket = WALL) => { for (let i = 0; i < 6; i++) { const p = mid(i / 6), q = mid((i + 1) / 6); prism(b, [[p[0] + a, p[1]], [p[0] + c, p[1]], [q[0] + c, q[1]], [q[0] + a, q[1]]], y0, y1, hex, { bucket }); } };
    strip(0, 2.7, 10, 15.6, '#e2e4e1'); strip(w - 2.7, w, 10, 15.6, '#e2e4e1'); strip(2.7, w - 2.7, 10, 13.4, '#5f7378', GLASS);
    for (let i = 0; i <= n; i++) { const t = min(.985, max(.015, i / n)), p = mid(t); box(b, p[0] + 2.6, p[0] + w - 2.6, 12, 15.6, p[1] - (i % n ? .35 : 1), p[1] + (i % n ? .35 : 1), '#e2e4e1'); }
  }
  // Folded grey canopy along the drive on the east side.
  const C = [[[3.5, -2.4], [.6, 7.9], 9.5], [[11.7, 8.7], [6, 13.8], 8.8], [[14, 17], [7.6, 17.5], 7.6], [[14.6, 38.3], [11.6, 38.8], 5.4], [[14.6, 46], [13, 46], 4.4]];
  for (let i = 0; i + 1 < C.length; i++) { const [p, q, y] = C[i], [r, s, v] = C[i + 1], up = [[p[0], y, p[1]], [q[0], y, q[1]], [s[0], v, s[1]], [r[0], v, r[1]]]; b.pushQuad(WALL, ...up, i % 2 ? '#a3b0b4' : '#b4c0c3'); b.pushQuad(WALL, ...up.map(([x, a, z]) => [x, a - .5, z]).reverse(), '#7f8b8f'); b.pushQuad(WALL, [p[0], y - .5, p[1]], [p[0], y, p[1]], [r[0], v, r[1]], [r[0], v - .5, r[1]], metal); b.pushQuad(WALL, [q[0], y, q[1]], [q[0], y - .5, q[1]], [s[0], v - .5, s[1]], [s[0], v, s[1]], metal); tube(b, [[r[0] - .4, -4, r[1]], [r[0] - .4, v - .4, r[1]]], .2, white, { sides: 6 }); }
  for (let i = 0; i < 3; i++) flagpole(b, -20 + i * 2.6, 103, 11, ['#f4f4f2', '#dfe8f4', '#e6efe4'][i]);
  await finishSite(b, { id: 'daejeon-korail-towers', name: '대전역 철도기관사옥', en: 'Daejeon Station Twin Towers (Korail HQ)', gu: '대전 동구', enGu: 'Dong-gu, Daejeon',
    lat: 36.331469, lon: 127.4363089, ry: PI / 8, h: 150, near: 2200, night: 1, clear: -40,
    farShapes: [farBox(-7, 60, 32, 32, -2, 146, '#7d929c', PI / 8), farBox(-23, -61.5, 32, 32, -2, 146, '#7d929c', PI / 8)],
    footprint: [[-42.6, -80], [-26, -80.5], [-11.4, -102], [-2, -105.4], [10, -57.4], [14.6, -12], [14.8, 46], [11, 60], [12.6, 86], [10, 90], [-19.8, 98.6], [-24, 95], [-31.6, 77], [-31.6, 45], [-44.8, 12.5], [-42.6, -46]],
    coll: [...shift.map(([x, z]) => ({ pts: plan.map(p => [p[0] + x, p[1] + z]), h: H })), ...[[S, 16], [N, 16], [W, 11], [M, 11], [T, 14]].map(([pts, h]) => ({ pts, h }))],
    notes: 'Railway institutions building, two towers of 28 storeys, 150 m high (https://wiki.onul.works/w/철도기관_공동사옥, whose page also gives other floor counts; 28 storeys above ground also in https://www.asiatoday.co.kr/kn/view.php?key=43599). Position and outline compared with satellite imagery: plan and place of both towers, the bowed south faces with a pale band on every floor, the pale east sides, the round helipads, the white roof frames, the roof garden, the halls at the feet and the folded canopy. The mapped outline of the north tower lies about 8 m further east than the picture shows. The faces to the tracks and to the north, storey heights, the roof at 138 m, window widths, the podium fronts, colours and night lighting are estimates. No logo. Outlines from OpenStreetMap contributors (ODbL).' });
};

// Former South Chungcheong provincial office, 1932: a long flat front in brown scratch tile, a heavy porch, a U plan, third floor of 1960.
sites['daejeon-old-chungnam-office'] = async () => {
  const b = mk(22), tile = '#927a5b', tileD = '#746046', stone = '#aaa495', trim = '#b89d74', glass = '#3a4a50', frame = '#e4e0d4';
  const P = [[-46.4, 19.1], [-48, -39], [-36.2, -39.3], [-35, -17.5], [-27.5, -17.2], [-28.2, -10.8], [-35, -10.2], [-34, 5.5], [-11.7, 5.5], [-9.4, 0], [11.9, 0], [11.9, 6.6], [33.3, 6.6], [35.4, -13.2], [27.6, -12.6], [26.1, -42.4], [45.2, -42.6], [46.4, 19.1]], blue = '#a9c3cd';
  const F = 4.15, B = .9, T = B + 3 * F;
  prism(b, inset(P, .15), -5, B, stone);
  prism(b, P, B, B + 2 * F, tile, { top: false });
  prism(b, P, B + 2 * F, T, tile, { roofHex: '#8fa9b4' });
  // Pale blue metal roof laid over the old flat roof, a step higher over the centre and over the north wing.
  prism(b, inset(P, .45), T, T + .55, blue, { bottom: true }); box(b, -11.8, 11.8, T, 15.7, 6.2, 20.2, tile, { bottom: false }); box(b, -12.9, 12.9, 15.7, 16.2, 5.4, 21.9, '#c3ccd0', { roofHex: '#b4cad3' }); box(b, -10.5, 9.6, T, T + 1.1, .4, 5.6, '#9db9c5', { bottom: false }); prism(b, [[26.6, -41.9], [44.8, -42.1], [45.4, -13.5], [28, -13]], T, T + 1.3, '#b2cbd4');
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (14 + i * 3.6); if (abs(x) < 33) box(b, x - .05, x + .05, T + .55, T + .63, 7.4, 18.4, '#93afbb', { bottom: false }); }
  // Low annex in the yard and the way to the north wing.
  { const A = [[-7.8, -.3], [-9.6, 5.4], [-27.4, 5.4], [-27.4, -2.6]]; prism(b, A, -5, 5.2, '#c9c5b8', { roofHex: '#dcdcd4' }); parapet(b, A, 5.2, .4, '#c9c5b8'); windows(b, [-27.4, -2.6], [-7.8, -.3], { y0: 1, floors: 1, fh: 3.8, bay: 2.6, sill: .9, head: .8, gap: 1.1, glass, frame, lit: .3 }); }
  const Q = outward(P), front = Q.findIndex((p, i) => abs(p[1] - 19.1) < .1 && abs(Q[(i + 1) % Q.length][1] - 19.1) < .1);
  // Plain sides and wings: tall separate windows.
  Q.forEach((p, i) => { if (i === front) return; windows(b, p, Q[(i + 1) % Q.length], { y0: B, floors: 3, fh: F, bay: 3.1, sill: .95, head: .75, gap: 1.5, glass, frame, sillHex: trim, lit: .2 }); });
  const at = (x0, x1, z = 19.1) => wallFrame([x1, z], [x0, z]);
  // One sash window: a grey frame, a cross bar low down and one post.
  const sash = (x, w, y0, y1, z, lit = .25, bar = .4) => {
    const f = at(x - w / 2, x + w / 2, z), m = y0 + (y1 - y0) * bar;
    pane(b, f, 0, w, y0, y1, .03, '#8d9190'); pane(b, f, .08, w - .08, y0 + .08, y1 - .08, .05, b.rng() < .5 ? glass : '#4b6570', b.rng() < lit ? LIT : GLASS);
    pane(b, f, w / 2 - .04, w / 2 + .04, y0, y1, .08, '#8d9190'); pane(b, f, 0, w, m - .04, m + .04, .08, '#8d9190');
  };
  // The low top floor: broad windows side by side between brick piers.
  const band = (x0, x1, n, y0, y1, z) => { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const c = x0 + (i + .5) * w; sash(c, w - .42, y0, y1, z, .3, .68); } for (let i = 0; i <= n; i++) rib(b, at(x0 + i * w - .19, x0 + i * w + .19, z), 0, .38, y0 - .05, y1 + .1, 0, .2, tile, { under: false }); };
  // Corbelled brick course with small teeth.
  const teeth = (x0, x1, y, z) => { const f = at(x0, x1, z), n = Math.round((x1 - x0) / .62); rib(b, f, 0, x1 - x0, y, y + .16, 0, .2, trim); for (let i = 0; i < n; i++) pane(b, f, (i + .28) * (x1 - x0) / n, (i + .72) * (x1 - x0) / n, y - .26, y - .04, .04, tileD); };
  // Window of the main floors with its sill, and the patterned blocks under the upper one.
  const pair = (x, w, z, y0, y1, u0, u1) => {
    sash(x, w, y0, y1, z); sash(x, w, u0, u1, z); for (const y of [y0, u0]) rib(b, at(x - w / 2 - .12, x + w / 2 + .12, z), 0, w + .24, y - .16, y, 0, .16, trim);
    const f = at(x - w / 2 - .1, x + w / 2 + .1, z), k = (w + .2) / 4; rib(b, f, 0, w + .2, u0 - .92, u0 - .2, 0, .07, trim); for (let m = 0; m < 4; m++) pane(b, f, m * k + .06, m * k + k - .06, u0 - .82, u0 - .3, .1, tileD);
  };
  for (const s of [-1, 1]) {
    // Seven wide bays each side of the centre, a brick course, and the band of ten windows above it.
    for (let i = 0; i < 7; i++) pair(s * (14 + i * 4.2), 1.55, 19.1, 1.7, 4.2, 5.75, 8.4);
    const [x0, x1] = s < 0 ? [-41.4, -11.8] : [11.8, 41.4]; teeth(x0, x1, 10.5, 19.1); band(x0 + .1, x1 - .1, 10, 10.85, 12.7, 19.1);
    for (const x of [18.2, 30.8]) tube(b, [[s * x, .5, 19.24], [s * x, 12.9, 19.24]], .07, '#b08a52', { sides: 5 });
    // Stair bays at the ends of the front step forward.
    const e0 = s < 0 ? -46.4 : 41.4, e1 = e0 + 5;
    box(b, e0, e1, B, T + 1.7, 18.9, 19.9, tile, { bottom: true }); box(b, e0 - .1, e1 + .1, -5, B, 18.9, 20.05, stone); teeth(e0, e1, T + .9, 19.9);
    for (const d of [-1.15, 0, 1.15]) { sash((e0 + e1) / 2 + d, .8, B + 1.2, B + F - .5, 19.9); sash((e0 + e1) / 2 + d, .8, B + F + .9, T - .9, 19.9, .8); }
    rib(b, at(e0, e1, 19.9), .7, 4.3, B + F + .55, B + F + .8, 0, .8, trim);
  }
  // Pale roof edge along the front and round the wings.
  Q.forEach((p, i) => { const f = wallFrame(p, Q[(i + 1) % Q.length]); rib(b, f, 0, f.L, T - .25, T + .05, 0, .45, '#c3ccd0', { ends: false }); if (i !== front) rib(b, f, 0, f.L, 10.5, 10.68, 0, .14, trim, { ends: false }); });
  // Centre block: a little forward, plain brick, one tall window at each side, three over the porch, and a set back band of seven under a wide flat roof.
  box(b, -11.8, 11.8, B, 13.4, 18.9, 20.7, tile); box(b, -11.9, 11.9, -5, B, 18.9, 20.85, stone); teeth(-11.8, 11.8, 13.25, 20.7); { const f = at(-11.8, 11.8, 20.7); pane(b, f, 0, 23.6, 12.5, 12.62, .03, tileD); }
  for (const s of [-1, 1]) { pair(s * 8.9, 1.75, 20.7, 1.7, 4.7, 5.85, 9.35); tube(b, [[s * 11, 15.6, 20.35], [s * 11, 13.9, 20.5], [s * 9.9, 13.2, 21], [s * 7.1, 12.3, 20.95], [s * 7.1, 1, 20.95]], .08, '#b08a52', { sides: 5 }); }
  for (const x of [-2.4, 0, 2.4]) sash(x, 1.75, 6.9, 10.2, 20.7, .5);
  band(-11.5, 11.5, 7, 13.5, 15.45, 20.2);
  // Carriage porch: two heavy corner piers, a deep brick head and two clipped shrubs on its roof.
  for (const s of [-1, 1]) { box(b, s * 4.6 - .9, s * 4.6 + .9, -5, .95, 26.7, 28.5, stone); box(b, s * 4.6 - .8, s * 4.6 + .8, .95, 4.7, 26.8, 28.4, tile, { bottom: false }); box(b, s * 4.6 - .8, s * 4.6 + .8, -5, 4.7, 20.8, 22, tile); }
  box(b, -5.4, 5.4, 4.7, 6.3, 20.7, 28.4, tile); box(b, -5.6, 5.6, 6.3, 6.6, 20.7, 28.6, '#b9ab90'); teeth(-5.4, 5.4, 6.05, 28.4); { const f = at(-3.8, 3.8, 28.4); rib(b, f, 0, 7.6, 4.7, 4.95, 0, .12, trim); }
  for (const s of [-1, 1]) lathe(b, s * 3.5, 26.6, [[.25, 6.6], [.3, 7], [1.5, 7.2], [2, 7.8], [1.85, 8.6], [1.1, 9.3], [.05, 9.6]], ['#5a4630', '#3f6135', '#4a7040', '#557c48', '#5a824c', '#5f8850'], { sides: 9 });
  pane(b, wallFrame([-1.2, 24], [1.2, 24]), 0, 2.4, 4.55, 4.62, 0, '#ffe9bd', LIT);
  box(b, -5.6, 5.6, -4, .35, 20.8, 28.9, '#bab5a8'); stairs(b, -3.7, 3.7, 22.2, .35, B, stone, { n: 4, tread: .32 });
  box(b, -3.8, 3.8, .3, B, 20.8, 22.2, stone);
  { const d = at(-3.6, 3.6, 20.72); pane(b, d, 0, 7.2, B, 4.5, .04, '#54412d'); pane(b, d, .3, 6.9, 3.5, 4.3, .07, '#d8c48f', LIT); for (const u of [.3, 2.55, 4.8]) { pane(b, d, u, u + 2.1, B + .1, 3.3, .07, u === 2.55 ? '#2b2520' : '#42525a', u === 2.55 ? WALL : GLASS); pane(b, d, u + 1.02, u + 1.08, B + .1, 3.3, .1, '#6a5238'); } }
  // Low sign wall beside the porch, planting along the foot of the wings, open paved court in front.
  box(b, 6.6, 13.4, -4, .75, 24.6, 25.1, '#a7a294'); letters(b, '대전근현대사전시관', { x: 10, y: .8, z: 25, h: .62, hex: '#ece9df', depth: .1 });
  for (const s of [-1, 1]) {
    const L = rect(min(s * 13, s * 40), max(s * 13, s * 40), 20.4, 23.6); prism(b, L, -4, .3, '#8d8a80', { roofHex: '#5f7442' });
    for (const [x, z, k] of s > 0 ? [[17, 22, .8], [21, 22.2, .7], [35, 22, .9]] : [[15.5, 22, .8], [20, 22.4, .7], [29, 22, 1], [32, 22, 1.1], [36, 22, .9]]) lathe(b, s * x, z, [[.8 * k, .25], [1.25 * k, .9], [1.1 * k, 1.6], [.05, 2.1 * k]], '#527a41', { sides: 7 });
    for (const [x, h, w] of s > 0 ? [[25.4, 5.2, 1.7], [28.4, 7.6, 2.3]] : [[25, 4.6, 1.5]]) { tube(b, [[s * x, .2, 22.2], [s * x, 1.6, 22.2]], .16, '#5a4630', { sides: 5 }); lathe(b, s * x, 22.2, [[.3, 1.2], [w, 1.7], [w * .86, h * .5], [w * .5, h * .8], [.04, h]], ['#456b39', '#4d7540', '#557e46', '#5b854b'], { sides: 8 }); }
  }
  await finishSite(b, { id: 'daejeon-old-chungnam-office', name: '대전 근현대사전시관 구 충남도청', en: 'Daejeon Modern History Exhibition Hall (Former Chungnam Provincial Office)', gu: '대전 중구', enGu: 'Jung-gu, Daejeon',
    lat: 36.326781, lon: 127.420794, ry: 1.9933, near: 1600, clear: -14,
    footprint: [[-47.6, 20], [-47.6, -39.4], [-34.8, -39.4], [-34.8, -17.8], [-27, -17.8], [-13, -12], [13, -12], [26.8, -12], [25.6, -43], [46.2, -42.6], [47, 20], [10, 21], [8, 29], [-8, 29], [-10, 21]],
    coll: [[-46.4, 46.4, 6, 19.9, 13.4], [-47.6, -35, -38.9, 6, 13.4], [27.6, 45.6, -42.4, -13, 13.4], [34.5, 46, -13, 6, 13.4], [-10, 11.9, 0, 6, 13.4], [-27.4, -9.6, -2, 5.4, 5.2], [-11.8, 11.8, 19.9, 20.8, 13.4], ...[-4.6, 4.6].map(x => [x - .8, x + .8, 26.8, 28.4, 6.5])],
    notes: 'U plan and heading from the mapped outline. Position and outline compared with satellite imagery: the width of the north wing, the yard sides, the stepped centre, the low annex in the yard and the pale blue metal roof. Built in 1932, two storeys at first, third floor added in 1960, flat roof, long horizontal front, patterned blocks under the sills of the first floor windows, raised entrance and stair bays, three tall windows on the stairs (https://www.jjan.kr/article/20240219580248). Now the Daejeon modern history exhibition hall. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=8e82a75c-af44-4a76-ae47-71f1e61d1311): they confirm tan brick on all floors, widely spaced sash windows on the two lower floors, the low top floor as one band of broad windows between brick piers, the higher centre with seven such windows under a wide flat roof, the porch on two heavy piers with clipped shrubs on its roof, the low sign wall and the drain pipes. Storey heights and window sizes were judged from the known width. The stair bays at the ends, the wings, the yard side, exact colours and the planting are estimates. Banners in the photographs are left out. Outlines from OpenStreetMap contributors (ODbL).' });
};

// Bus terminal complex: a wide west hall under a field of solar panels, with a round fronted event hall in the north and a leaning glass
// front in the south, and a long east hall with parking on the roof and a white spiral ramp, joined by a covered bridge over the lane.
sites['terminal-daejeon'] = async () => {
  const b = mk(23), wall = '#d3d3cd', shade = '#9ea4a6', glass = '#436776', dark = '#2f3f48', white = '#e6e7e2', deck = '#b3a68f';
  const M = [[-116.2, -26], [-115.7, 106.8], [-90.5, 106.7], [-84.6, 98], [-85.4, 88.6], [-20, 87.6], [-11.4, 78], [-11.4, -26.9], [-22.3, -26.3], [-69.3, -26.4]];
  const N = [[-69.3, -26.4], [-69.6, -44], [-66, -49.4], [-58, -52.4], [-46, -53], [-34, -52], [-27, -47.6], [-23.4, -41], [-22.3, -26.3]];
  const E = [[20.6, 25], [56.5, 25.4], [57.2, -78.9], [58.8, -97.2], [21.8, -97.6]], EW = [[56.5, 25.5], [91.8, 25.8], [92, 9.4], [56.5, 8.6]], G = [[-26, 84], [-12, 84], [-11.6, 111], [-25.4, 111]];
  const hW = 24, hE = 21, hG = 20;
  prism(b, M, -9, hW, wall, { roofHex: '#a9a596' }); parapet(b, M, hW, 1.1, white);
  prism(b, E, -8, hE, wall, { roofHex: deck }); parapet(b, E, hE, 1.2, white, { t: .5 });
  prism(b, EW, -8, 17.5, wall, { roofHex: '#c2bbaa' }); parapet(b, EW, 17.5, 1, white);
  prism(b, G, -9, hG, dark, { roofHex: '#2c3a42' }); curtain(b, G, -2, 5, 4.4, { bay: 3.4, glass: '#2f4b5a', frame: '#5f7078', lit: .45 });
  const edges = (P, f) => { const Q = outward(P); Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; f(p, q, wallFrame(p, q)); }); };
  const bays = (f, u0, u1, y, h, n) => { const w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const u = u0 + i * w; pane(b, f, u + .5, u + w - .5, y, y + h, .05, '#2b3236'); pane(b, f, u + .9, u + w - .9, y + h - .75, y + h - .5, .09, '#ffeec6', LIT); rib(b, f, u - .4, u + .4, y - 3, y + h + .3, 0, .7, shade); } rib(b, f, u0 - 1, u1 + 1, y + h + .3, y + h + 1.1, 0, 3.4, '#dfe2e1'); };
  edges(M, (p, q, f) => {
    const L = f.L, z = (p[1] + q[1]) / 2, x = (p[0] + q[0]) / 2; if (x > -80 && z > 80) return;
    if (z > 90) { windows(b, p, q, { y0: -1.5, floors: 4, fh: 5.8, bay: 2.8, style: 'curtain', glass, frame: white, margin: .3, lit: .5, fin: .18, finDepth: .4 }); return; }
    if (L > 90) {
      if (x < -100) bays(f, 6, L - 30, -2, 4.6, 14); else windows(b, p, q, { y0: 0, floors: 1, fh: 5, bay: 5.6, style: 'ribbon', sill: .4, head: .9, glass: dark, frame: shade, margin: 4, lit: .7 });
      windows(b, p, q, { y0: 6.6, floors: 3, fh: 5.4, bay: 6, style: 'ribbon', sill: 1.7, head: 1.6, glass, frame: shade, margin: 5, lit: .35 });
    } else if (L > 8 && x < -70) windows(b, p, q, { y0: 6.6, floors: 3, fh: 5.4, bay: 5, style: 'ribbon', sill: 1.7, head: 1.6, glass, frame: shade, margin: 1.5, lit: .3 });
    for (let u = 12; u < L - 4; u += 12) pane(b, f, u - .05, u + .05, 6, hW, .03, shade);
  });
  edges(E, (p, q, f) => {
    const L = f.L, z = (p[1] + q[1]) / 2; if (z < -90) return;
    if (z > 20) { rib(b, f, 0, L, 14.5, hE + .4, 0, 2.6, white); windows(b, p, q, { y0: -1, floors: 3, fh: 5, bay: 2.8, style: 'curtain', glass, frame: white, margin: .3, lit: .5, finDepth: .4 }); return; }
    if (p[0] > 50) bays(f, 4, L - 36, 2, 4.4, 11); else windows(b, p, q, { y0: 1, floors: 1, fh: 4.8, bay: 5.6, style: 'ribbon', sill: .4, head: .9, glass: dark, frame: shade, margin: 4, lit: .7 });
    windows(b, p, q, { y0: 7, floors: 3, fh: 4.5, bay: 5.5, style: 'ribbon', sill: 1.4, head: 1.2, glass, frame: shade, margin: 1.5, lit: .3 });
  });
  edges(EW, (p, q) => { if (p[0] + q[0] < 114) return; windows(b, p, q, { y0: .6, floors: 4, fh: 4.1, bay: 3.2, style: 'ribbon', sill: 1, head: .7, glass, frame: white, margin: 1, lit: .4 }); });
  // Solar field on the west roof: dark rows with light gaps, cut out around the stair heads.
  const y = hW + 1;
  const field = [[[-114.5, -20.5], [-81, -20.5], [-81, 65], [-114.5, 65]], [[-80, -12], [-21, -12], [-21, 59], [-34, 59], [-34, 63], [-80, 63]]];
  for (const P of field) { prism(b, P, hW, y, '#59636a', { roofHex: '#22303e' }); const xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = min(...xs), x1 = max(...xs), z0 = min(...zs), z1 = max(...zs); for (let z = z0 + 3.4; z < z1 - 1; z += 3.4) flat(b, rect(x0 + .3, (z > 58 && x1 > -30 ? -34 : x1) - .3, z, z + .35), y + .04, '#6f7d88'); for (let x = x0 + 8; x < x1 - 2; x += 8) flat(b, rect(x, x + .5, z0 + .3, (x > -34 ? 59 : z1) - .3), y + .06, '#6f7d88'); }
  box(b, -80.6, -73.5, hW, hW + 3.6, -20, -13, '#dcd8ca'); box(b, -87, -80, hW, hW + 3.4, 65.5, 72, '#dcd8ca');
  for (const [x0, x1, z0, z1] of [[-114, -87.5, 72, 86], [-114, -90, 90, 104.5], [-78, -23, 71, 85]]) { flat(b, rect(x0, x1, z0, z1), hW + .12, '#b39b72'); for (let x = x0 + 5; x < x1; x += 5) flat(b, rect(x, x + .25, z0, z1), hW + .16, '#8e7a58'); }
  for (const [x0, x1, z0, z1] of [[-32, -20, 61, 69], [-18, -13.5, 62, 74]]) box(b, x0, x1, hW, hW + 2.6, z0, z1, '#a7abaa');
  // Event hall in the north: a white rounded frame, open beams over a sunk floor.
  prism(b, N, -9, 17, wall, { roofHex: '#8f8c82' }); parapet(b, N, 17, 9, white, { t: 1.6 }); edges(N, (p, q, f) => { if (min(p[1], q[1]) > -27) return; windows(b, p, q, { y0: 0, floors: 4, fh: 4.4, bay: 3.2, style: 'curtain', glass, frame: white, margin: .2, minEdge: 2, lit: .5 }); });
  for (const x of [-60, -50.5, -41, -32]) box(b, x - .5, x + .5, 24.4, 25.6, -26.5 - (x === -60 ? 23 : x === -32 ? 23 : 25.4), -26.4, white); for (const z of [-33, -39.5, -46]) box(b, -68, -24.6, 24.6, 25.4, z - .4, z + .4, white);
  // Leaning glass front over the south square, with a ledge below it.
  { const A = [-84.8, -26], nx = 18, rows = [[24.6, 88.7], [22.4, 90.6], [18, 92.4], [12.5, 94.4], [7, 96.2], [4.6, 97]], at = (i, k) => [A[0] + (A[1] - A[0]) * i / nx, ...rows[k]], Q = (B, i, k, hex) => b.pushQuad(B, at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k), hex);
    for (let i = 0; i < nx; i++) for (let k = 0; k < 5; k++) Q(k === 0 || k === 4 ? WALL : b.rng() < .4 ? LIT : GLASS, i, k, k === 0 ? white : k === 4 ? '#bfc6c6' : (i + k) % 3 ? glass : '#365766');
    for (let i = 0; i <= nx; i++) tube(b, [at(i, 1), at(i, 2), at(i, 3), at(i, 4)].map(([x, h, z]) => [x, h, z + .1]), .12, white, { sides: 4 });
    for (const x of A) { const s = x < -50 ? -1 : 1, F = [[x, -8, 88], ...[...rows].reverse().map(([h, z]) => [x, h, z])]; for (let i = 1; i + 1 < F.length; i++) b.pushTri(WALL, ...(s < 0 ? [F[0], F[i], F[i + 1]] : [F[0], F[i + 1], F[i]]), wall); b.pushTri(WALL, ...(s < 0 ? [F[0], F[6], [x, 24, 88]] : [F[0], [x, 24, 88], F[6]]), wall); }
    box(b, A[0], A[1], -9, 4.6, 88, 94, dark); windows(b, [A[1], 94], [A[0], 94], { y0: -1.5, floors: 1, fh: 5.6, bay: 3.2, style: 'curtain', glass: '#3a5866', frame: white, margin: .3, lit: .8 });
    box(b, -78, -30, 4, 4.7, 93.8, 102.5, white); for (let x = -76; x <= -32; x += 8.8) tube(b, [[x, -7, 101.6], [x, 4, 101.6]], .28, '#d6d9da', { sides: 8 }); }
  letters(b, '대전복합터미널', { x: -56, y: hW + 1.1, z: 88.4, h: 3.4, hex: '#f1f1ea', bucket: LIT, depth: .4 }); letters(b, '대전복합터미널', { x: 39, y: 16.4, z: 28, h: 2.6, hex: '#54636a', bucket: LIT, depth: .2 });
  // Parking deck: lines and generic cars.
  for (const x of [23.5, 33, 45, 54.5]) for (let z = -84; z < 20; z += 5.2) flat(b, rect(x - 2.3, x + 2.3, z, z + .16), hE + .05, '#e6e3d8');
  for (let i = 0; i < 32; i++) { const x = [23.5, 33, 45, 54.5][i % 4], z = -81.4 + 2.6 * Math.floor(b.rng() * 38), k = ['#e4e6e6', '#30363b', '#8f979b', '#f0f0ec', '#4a5963'][i % 5]; if (abs(z - 8) < 60 || i % 2) { box(b, x - 2.1, x + 2.1, hE + .25, hE + .95, z - .85, z + .85, k); box(b, x - 1.1, x + 1.2, hE + .95, hE + 1.5, z - .75, z + .75, '#2d3a42'); } }
  box(b, 47, 54, hE, hE + 3.6, 0, 9, '#5277a0'); for (const [x0, x1, z0, z1] of [[60, 74, 11, 22], [77, 88, 11, 21]]) { box(b, x0, x1, 17.5, 19.6, z0, z1, '#a7abaa'); for (let z = z0 + 1.5; z < z1 - 1; z += 2.6) box(b, x0 + 1, x1 - 1, 19.6, 20.3, z, z + 1.5, shade); }
  // Spiral ramp at the north end.
  { const c = [50, -108.4], R = 15.4, r = 8.4, P = k => ellipse(...c, k, k * .97, 30), O = P(R), I = P(r); prism(b, O, -8, hE + 3, white, { top: false }); prism(b, I, 6, 6.4, '#6f6c62', { top: true });
    const o = outward(O), n = outward(I); for (let i = 0; i < 30; i++) { const j = (i + 1) % 30; b.pushQuad(WALL, [o[i][0], hE + 3, o[i][1]], [n[i][0], hE + 3, n[i][1]], [n[j][0], hE + 3, n[j][1]], [o[j][0], hE + 3, o[j][1]], '#f0f0ec'); b.pushQuad(WALL, [n[i][0], 6, n[i][1]], [n[j][0], 6, n[j][1]], [n[j][0], hE + 3, n[j][1]], [n[i][0], hE + 3, n[i][1]], '#cfcdc2'); }
    for (const h of [4.5, 9, 13.5, 18]) edges(O, (p, q, f) => pane(b, f, 0, f.L, h, h + 1.5, .05, '#59625f')); prism(b, [[27, -97], [27, -106], [36, -112], [42, -97]], -8, hE + 1.5, white); }
  // The covered bridge over the lane.
  box(b, -12, 21, 9, 9.8, -6.2, 2.4, white); box(b, -12, 21, 14.4, 15.4, -6.2, 2.4, white); box(b, -12, 21, 9.8, 14.4, -5.8, 2, dark, { top: false, bottom: false }); for (const [p, q] of [[[-12, -5.8], [21, -5.8]], [[21, 2], [-12, 2]]]) windows(b, p, q, { y0: 9.8, floors: 1, fh: 4.6, bay: 2.3, style: 'curtain', glass: '#5c8292', frame: white, margin: .1, lit: .8 });
  for (const x of [-9, 17]) box(b, x - .6, x + .6, -8, 9, -3, -1, shade);
  await finishSite(b, { id: 'terminal-daejeon', name: '대전 복합터미널', en: 'Daejeon Complex Bus Terminal', gu: '대전 동구', enGu: 'Dong-gu, Daejeon',
    lat: 36.3509, lon: 127.4372, ry: .4076, near: 1800, clear: -60,
    footprint: [[-117, -28], [-117, 108], [-88, 108], [-79, 103], [-26, 103], [-26, 112], [-10.8, 112], [-10.8, 3], [19, 3], [19, 28.6], [58, 28.8], [93, 26.8], [93, 8], [58, 7.6], [58.4, -78], [60, -97], [66, -106], [65.6, -113], [60, -121], [50, -124.2], [40, -121], [33, -113], [26, -107], [21.2, -98.8], [19.5, -6.8], [-10.8, -6.8], [-10.8, -27.4], [-21.8, -27], [-22.6, -42], [-27, -49], [-46, -54], [-59, -53.4], [-67, -50], [-70.4, -44], [-70, -28]],
    coll: [[-116, -84.8, -26, 106.5, hW], [-84.8, -20, -26, 94, hW], [-20, -11.4, -26, 80, hW], [-69, -23, -46, -26, 26], [-58, -34, -53, -46, 26], [-26, -12, 84, 111, hG], [20.8, 57, -97.4, 25, hE], [57, 92, 9, 25.6, 17.5], { pts: ellipse(50, -108.4, 15.4, 15, 12), h: hE + 3 }, [-9.6, -8.4, -3, -1, 9], [16.4, 17.6, -3, -1, 9]],
    notes: 'Two terminal buildings on their mapped outlines, west and east of a lane, completed in December 2011 (headline of https://m.go.seoul.co.kr/news/2011/12/17/20111217011001, article text not read). Page titles of a building register mirror name a west and an east building (https://safehomes.kr/risk-map/대전광역시/동구/용전동/기타/building/대전복합터미널(서관)/10711100197654). Position and outline compared with satellite imagery: the solar field and terraces of the west roof, the rounded north hall with open beams, the leaning south front, the dark glass block at the corner, the parking deck, the white spiral ramp, the low east wing and the bridge. Heights, storeys, facades, bay doors, window rhythm, lettering and the cars are estimates. No operator or shop logos. Outlines from OpenStreetMap contributors (ODbL).' });
};

// Market arcade: metal barrel vaults over two crossings of the market lanes, with an eight sided lantern roof on each crossing.
sites['daejeon-jungang-market'] = async () => {
  const b = mk(24), steel = '#6f7a7a', sign = '#8d3a2e', R0 = 3, ry = .4205, coll = [];
  // Local z runs along the main lane (to the south-east), x along the cross lanes (to the north-east).
  const N = [-26.8, 26.8], arc = (r, u) => { const a = PI * (1 - u); return [r * cos(a), 5.7 + r * .78 * sin(a)]; };
  // A run of vault from p to q along x or z.
  const run = (ax, c, a, d, r, open) => {
    const G = (u, t, k = 0) => { const [o, y] = arc(r + k, u); return ax === 'z' ? [c - o, y, t] : [t, y, c + o]; }, n = max(1, Math.round((d - a) / 5.6)), step = (d - a) / n;
    for (let i = 0; i < n; i++) {
      const t0 = a + i * step, t1 = t0 + step, seg = 8;
      for (let k = 0; k < seg; k++) { const u = k / seg, w = (k + 1) / seg, q = [G(u, t0), G(w, t0), G(w, t1), G(u, t1)], hex = k === 3 || k === 4 ? '#b9b8ae' : k === 2 || k === 5 ? '#99988f' : '#7c7d78'; b.pushQuad(WALL, ...q, hex); if (k % 2) { const g = u - 1 / seg, v = [G(g, t0, -.12), G(w, t0, -.12), G(w, t1, -.12), G(g, t1, -.12)].reverse(); b.pushQuad(WALL, ...v, '#c9d2cf'); } }
      const t = (t0 + t1) / 2; box(b, ...(ax === 'z' ? [c - .15, c + .15] : [t - 1, t + 1]), 6.7, 6.82, ...(ax === 'z' ? [t - 1, t + 1] : [c - .15, c + .15]), '#fff3d4', { bucket: LIT });
      // Blank shop boards under the eaves.
      for (const s of [-1, 1]) { const o = c + s * (r - .1), hex = ['#7d4a3c', '#44606d', '#5c6b48', '#7a6a42', '#8a8478'][(i * 2 + (s > 0 ? 1 : 0)) % 5]; box(b, ...(ax === 'z' ? [o - .07, o + .07] : [t0 + .4, t1 - .4]), 3.4, 4.5, ...(ax === 'z' ? [t0 + .4, t1 - .4] : [o - .07, o + .07]), hex); }
    }
    for (let i = 0; i <= n; i++) {
      const t = a + i * step; tube(b, Array.from({ length: 5 }, (_, k) => G(k / 4, t, -.16)), .08, steel, { sides: 4 }); const [p, q] = [G(0, t), G(1, t)]; tube(b, [p, q], .05, steel, { sides: 4 });
      for (const [x, , z] of [p, q]) { box(b, x - .13, x + .13, -4, 5.7, z - .13, z + .13, steel, { top: false }); coll.push([x - .15, x + .15, z - .15, z + .15, 5.7]); }
    }
    for (const u of [0, 1]) tube(b, [G(u, a), G(u, d)], .14, '#8c8e88', { sides: 5 });
    if (open) { const t = open > 0 ? d : a; for (let k = 0; k < 8; k++) { const p = G(k / 8, t), q = G((k + 1) / 8, t), l = v => [v[0], 5.7, v[2]], Q = [l(p), l(q), q, p]; b.pushQuad(WALL, ...Q, '#a9aaa2'); b.pushQuad(WALL, ...Q.reverse().map(v => (ax === 'z' ? [v[0], v[1], v[2] - .1 * open] : [v[0] - .1 * open, v[1], v[2]])), '#a9aaa2'); } }
  };
  run('z', 0, N[0] + 6, N[1] - 6, 3.4); run('z', 0, N[1] + 6, N[1] + 34, 3.4, 1); run('z', 0, N[0] - 17, N[0] - 6, 3.4, -1);
  run('x', N[0], 6, 61, R0, 1); run('x', N[0], -26, -6, R0, -1); run('x', N[1] + 1.2, 6, 27, 2.7, 1); run('x', N[1] + 1.2, -28, -6, 2.7, -1);
  // Lantern roofs: eight faces rising to a point, on a low drum with glazing.
  for (const z of N) {
    const ring = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = PI / 8 + i * PI / 4; return [r * cos(a), y, z + r * sin(a)]; }), P = ring(7.3, 6.7), T = ring(6.9, 8.3), top = [0, 11.6, z];
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; b.pushQuad(GLASS, P[j], P[i], T[i], T[j], '#8fa6a8'); { const p = ring(7.15, 6.7), t = ring(6.75, 8.3); b.pushQuad(WALL, p[i], p[j], t[j], t[i], '#c9d2cf'); } const E = ring(7.7, 8.2); b.pushTri(WALL, E[j], E[i], top, i % 2 ? '#b5ad9b' : '#a59d8c'); const F = ring(7.6, 8); b.pushTri(WALL, F[i], F[j], [0, 11.3, z], '#d5d8d2'); tube(b, [E[i], top], .1, '#8b8578', { sides: 4 }); tube(b, [P[i], P[j]], .16, steel, { sides: 5 }); const [x, , w] = ring(7, 0)[i]; box(b, x - .17, x + .17, -4, 6.7, w - .17, w + .17, steel, { top: false }); coll.push([x - .2, x + .2, w - .2, w + .2, 6.7]); }
  }
  // Entrance on Daejeon-ro: a sign board across the lane.
  { const x = 61.4, z = N[0]; box(b, x - .25, x + .25, 5.6, 8.1, z - 4.2, z + 4.2, sign); box(b, x - .35, x + .35, 8.1, 8.4, z - 4.4, z + 4.4, '#d9d3c2'); for (const s of [-1, 1]) { box(b, x - .3, x + .3, -4, 5.6, z + s * 3.9 - .3, z + s * 3.9 + .3, '#8b8c88'); coll.push([x - .3, x + .3, z + s * 3.9 - .3, z + s * 3.9 + .3, 5.6]); } letters(b, '중앙시장', { x: x + .26, y: 6.1, z, h: 1.4, dir: [0, -1], hex: '#fff3d2', bucket: LIT, depth: .1 }); }
  await finishSite(b, { id: 'daejeon-jungang-market', name: '대전 중앙시장', en: 'Daejeon Jungang Market', gu: '대전 동구', enGu: 'Dong-gu, Daejeon',
    lat: 36.3293315, lon: 127.432749, ry, near: 1100, clear: -40,
    footprint: [[-3.4, 60], [-3.4, 34], [-6, 31], [-28, 30.7], [-28, 25.3], [-6, 23], [-3.4, 20], [-3.4, -20], [-6, -23], [-26, -24], [-26, -29.6], [-6, -31], [-3.4, -34], [-3.4, -43], [3.4, -43], [3.4, -34], [6, -31], [62, -29.8], [62, -23.8], [6, -23], [3.4, -20], [3.4, 20], [6, 23], [27, 25.3], [27, 30.7], [6, 31], [3.4, 34], [3.4, 60]], coll,
    notes: 'Central market of Daejeon, covered shopping lanes between the stream and Daejeon-ro. Lanes and heading from the map. Position and outline compared with satellite imagery: barrel vaults over the main lane and the cross lanes, an eight sided roof on each of two crossings, the open end on Daejeon-ro. The covered lanes go on beyond this part and are not built. Heights, frames, glazing, the entrance board and its lettering and the blank shop boards are estimates. Outlines from OpenStreetMap contributors (ODbL).' });
};

// Skyroad: a 214 m LED ceiling, 13.3 m wide, high over the shopping street, on pairs of thick round raking columns. Each end has a bowed
// white drum with a screen of its own, the north end the cloud shaped name plate. The metal roof opens into bare trusses at the crossing.
sites['daejeon-skyroad'] = async () => {
  const b = mk(25, { emissive: [.2, .3, .72] }), white = '#d3d2cc', grey = '#8f999f', warm = '#c6c3ba';
  const W = 6.65, z0 = -141.5, z1 = 71, g0 = -60, g1 = -31, under = 17.6;
  // The street bends a little at the crossing.
  const xc = z => (z > -45 ? .3 - .5 * (z + 45) / 115 : .3 + 2.1 * (z + 45) / 97);
  const yAt = d => under + 1.5 * (1 - (d / W) ** 2), D = i => -W + .35 + (2 * W - .7) * i / 8;
  // The roof: a raised middle vault between two lower sides.
  const RX = [-6.65, -4.4, -4.15, -2.1, 0, 2.1, 4.15, 4.4, 6.65], RY = [1, 1.7, 3.1, 3.75, 4, 3.75, 3.1, 1.7, 1], roof = d => { let i = 0; while (i < 7 && d > RX[i + 1]) i++; return under + RY[i] + (RY[i + 1] - RY[i]) * (d - RX[i]) / (RX[i + 1] - RX[i]); };
  const hue = (i, z) => { const t = .5 + .5 * sin(z * .055 + i * .5), u = .5 + .5 * sin(z * .021 - i * .8 + 2); const c = (a, d) => Math.round(a + d).toString(16).padStart(2, '0'); return '#' + c(48 + 62 * u, 0) + c(74 + 58 * t, 0) + c(124 + 48 * t, 0); };
  for (const [a0, a1] of [[z0, g0], [g1, z1]]) {
    // Screen in quiet blues by day, and the brushed metal roof over it.
    const nz = Math.round((a1 - a0) / 3.1), dz = (a1 - a0) / nz, P = (i, z) => [xc(z) + D(i), yAt(D(i)), z], R = (i, z) => [xc(z) + RX[i], under + RY[i], z];
    for (let k = 0; k < nz; k++) for (let i = 0; i < 8; i++) { const a = a0 + k * dz, c = a + dz; b.pushQuad(LIT, P(i, a), P(i + 1, a), P(i + 1, c), P(i, c), hue(i, a)); }
    const nr = Math.round((a1 - a0) / 9), dr = (a1 - a0) / nr;
    for (let k = 0; k < nr; k++) { const a = a0 + k * dr, c = a + dr; for (let i = 0; i < 8; i++) b.pushQuad(WALL, R(i, c), R(i + 1, c), R(i + 1, a), R(i, a), i === 3 || i === 4 ? '#c9c7bf' : i === 2 || i === 5 ? '#b0aca3' : k % 2 ? '#98938a' : '#9d988f'); }
    // Side edges, a metre deep.
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const a = a0 + (a1 - a0) * k / 4, c = a0 + (a1 - a0) * (k + 1) / 4, e = s * W; prism(b, [[xc(a) + e - .3, a], [xc(a) + e + .1, a], [xc(c) + e + .1, c], [xc(c) + e - .3, c]], under - .15, under + 1, white, { bottom: true }); }
    for (const [z, s] of [[a0, -1], [a1, 1]]) for (let i = 0; i < 8; i++) { const x = [RX[i], RX[i + 1]], q = [...x.map(d => [xc(z) + d, d === 6.65 || d === -6.65 ? under - .1 : yAt(d), z]), ...x.reverse().map(d => [xc(z) + d, roof(d), z])]; b.pushQuad(WALL, ...(s > 0 ? q : q.reverse()), white); }
  }
  // Cross screens that hang under the ceiling: a dark board with a bright picture on both faces.
  for (const z of [42, 14, -12, -84, -112]) { const x = xc(z), f = [wallFrame([x + 5.6, z - .25], [x - 5.6, z - .25]), wallFrame([x - 5.6, z + .25], [x + 5.6, z + .25])];
    box(b, x - 5.6, x + 5.6, under - 1.5, under + 1.1, z - .25, z + .25, '#2c3034', { bottom: true }); for (const s of [-1, 1]) for (const [u0, u1, y0, y1, d, hex] of [[2.2, 9, under - 1.35, under + .75, .03, '#5fa9c4'], [2.45, 8.75, under - 1.12, under + .52, .05, '#cfdde2']]) { const g = wallFrame([x - s * 5.6, z + s * .25], [x + s * 5.6, z + s * .25]), h = wallFrame([x + s * 5.6, z + s * .25], [x - s * 5.6, z + s * .25]); pane(b, h.at(1, 0, 1)[2] * s > z * s ? h : g, u0, u1, y0, y1, d, hex, LIT); } }
  // Ends: a bowed drum over the middle vault, panel joints, a curved screen, and the slanting edges of the lower sides.
  for (const s of [-1, 1]) {
    const z = s > 0 ? z1 : z0, x = xc(z), n = 8, y0 = under + 1.35, y1 = under + 6.1, bow = u => z + s * (.35 + 1.5 * (1 - u * u)), at = (i, y, o = 0) => { const u = -1 + 2 * i / n; return [x + 4.2 * u, y, bow(u) + s * o]; };
    const Q = (B, q, hex) => b.pushQuad(B, ...(s > 0 ? q : q.reverse()), hex);
    for (let i = 0; i < n; i++) {
      Q(WALL, [at(i, y0), at(i + 1, y0), at(i + 1, y1), at(i, y1)], i % 2 ? '#d6d4cd' : '#cfcdc6'); Q(WALL, [at(i, y1 - .22, .03), at(i + 1, y1 - .22, .03), at(i + 1, y1 - .14, .03), at(i, y1 - .14, .03)], '#9c9a93');
      if (i > 0 && i < n - 1) for (const [a, c, o, hex, B] of [[y0 + 1.55, y1 - .45, .05, '#e4e2dc', WALL]]) Q(B, [at(i, a, o), at(i + 1, a, o), at(i + 1, c, o), at(i, c, o)], hex);
      if (i > 1 && i < n - 2 || i === 1 || i === n - 2) Q(LIT, [at(i + (i === 1 ? .15 : 0), y0 + 1.7, .08), at(i + 1 - (i === n - 2 ? .15 : 0), y0 + 1.7, .08), at(i + 1 - (i === n - 2 ? .15 : 0), y1 - .6, .08), at(i + (i === 1 ? .15 : 0), y1 - .6, .08)], ['#38727f', '#3d7c8a', '#417f92', '#3c7689'][i % 4]);
    }
    const O = [...Array.from({ length: n + 1 }, (_, i) => { const p = at(i, 0); return [p[0], p[2]]; }), [x + 4.2, z - s * 3.4], [x - 4.2, z - s * 3.4]]; flat(b, O, y1, '#bdbab1'); flat(b, O, y0, '#c4c2bb', { up: false });
    for (const [c, e] of [[at(n, 0), 1], [at(0, 0), -1]]) { const q = [[c[0], y0, c[2]], [c[0], y0, z - s * 3.4], [c[0], y1, z - s * 3.4], [c[0], y1, c[2]]]; b.pushQuad(WALL, ...(e * s > 0 ? q : q.reverse()), '#c9c7c0'); }
    { const q = [[x - 4.2, y0, z - s * 3.4], [x + 4.2, y0, z - s * 3.4], [x + 4.2, y1, z - s * 3.4], [x - 4.2, y1, z - s * 3.4]]; Q(WALL, q.reverse(), '#c4c2bb'); }
    for (const e of [-1, 1]) { const A = [x + e * 4.2, under + .75, under + 1.95], C = [x + e * 6.75, under - .25, under + .95], za = z + s * .5, zc = z + s * .1, q = [[A[0], A[1], za], [C[0], C[1], zc], [C[0], C[2], zc], [A[0], A[2], za]], m = [[A[0], A[1], z - s * .4], [C[0], C[1], z - s * .4], [C[0], C[1], zc], [A[0], A[1], za]], t = [[A[0], A[2], za], [C[0], C[2], zc], [C[0], C[2], z - s * .4], [A[0], A[2], z - s * .4]];
      for (const [k, hex] of [[q, '#dad8d1'], [m, '#b9b7b0'], [t, '#cfcdc6']]) b.pushQuad(WALL, ...(e * s > 0 ? k : k.reverse()), hex); }
    box(b, x - 4.2, x + 4.2, under + .75, under + 1.4, min(z - s * .4, z + s * .55), max(z - s * .4, z + s * .55), '#c4c2bb', { bottom: true });
  }
  // Cloud shaped name plate in front of the north end.
  { const x = xc(z1), y = under - 1.75, z = z1 + 1.1, C = [[-4.9, .7], [-4.4, .3], [-2, .12], [2, .1], [5, .25], [5.3, .45], [3.9, .75], [3.7, 1.35], [3, 1.75], [2, 1.75], [1.5, 2.15], [.6, 2.1], [-.2, 2.55], [-1.6, 2.6], [-2.5, 2.05], [-3.4, 2.1], [-4, 1.55], [-4.8, 1.3]];
    const face = (k, d, hex) => { for (let i = 0; i < C.length; i++) { const p = C[i], q = C[(i + 1) % C.length], g = ([a, c]) => [x + a * k, y + 1.2 + (c - 1.2) * (k < 1 ? .86 : 1), d]; b.pushTri(WALL, [x, y + 1.2, d], g(p), g(q), hex); if (k === 1) { b.pushTri(WALL, [x, y + 1.2, z - .3], [...g(q).slice(0, 2), z - .3], [...g(p).slice(0, 2), z - .3], '#8f999f'); b.pushQuad(WALL, [...g(p).slice(0, 2), z - .3], [...g(q).slice(0, 2), z - .3], g(q), g(p), '#3f7f9c'); } } };
    face(1, z, '#4b93b3'); face(.955, z + .03, '#d9d8d2'); letters(b, '대전', { x: x - 2.95, y: y + .95, z: z + .03, h: .95, hex: '#d99a34', bucket: LIT, depth: .1 }); letters(b, '스카이로드', { x: x + .75, y: y + .98, z: z + .03, h: .74, hex: '#27466b', depth: .1 }); letters(b, 'DAEJEON SKY ROAD', { x: x + .6, y: y + .45, z: z + .03, h: .3, hex: '#3d3b36', depth: .04 }); }
  // Bare trusses over the crossing: chords, arches and diagonals.
  const n = 5, zs = Array.from({ length: n + 1 }, (_, i) => g0 + (g1 - g0) * i / n), X = (d, z) => xc(z) + d;
  for (const d of [-W, W]) for (const y of [under, under + 1]) tube(b, [[X(d, g0), y, g0], [X(d, g1), y, g1]], .17, white, { sides: 6 });
  for (const d of [-4.15, 0, 4.15]) tube(b, [[X(d, g0), roof(d), g0], [X(d, g1), roof(d), g1]], .16, white, { sides: 6 });
  zs.forEach((z, k) => {
    tube(b, [-W, -4.15, -2.1, 0, 2.1, 4.15, W].map(d => [X(d, z), roof(d), z]), .16, white, { sides: 5 }); tube(b, [[X(-W, z), under, z], [X(W, z), under, z]], .13, white, { sides: 5 });
    if (k < n) { const c = zs[k + 1], s = k % 2 ? 1 : -1; tube(b, [[X(-W * s, z), under + .5, z], [X(W * s, c), under + .5, c]], .13, white, { sides: 5 }); for (const d of [-1, 1]) { tube(b, [[X(d * W, z), under + 1, z], [X(d * 4.15, c), roof(4.15), c]], .11, white, { sides: 5 }); tube(b, [[X(d * 4.15 * s, z), roof(4.15), z], [X(0, c), roof(0), c]], .11, white, { sides: 5 }); } }
  });
  // Columns in raking pairs: feet apart along the street, heads together under the ceiling.
  const coll = [];
  for (const [za, zb, ta, tb] of [[68, 54, 67.2, 64.6], [31, 16, 25.2, 21.8], [5, -11, -1.3, -4.7], [-22.5, -43.6, -27.5, -30.8], [-57, -71, -62.3, -65.7], [-85.5, -101, -91.5, -95], [-138.5, -124.5, -137.7, -135]]) for (const s of [-1, 1]) for (const [z, t] of [[za, ta], [zb, tb]]) {
    const x = s > 0 ? 5.95 : -6.95, w = xc(t) + s * 5.9, k = 2.2 / (under + .7); tube(b, [[x + (w - x) * k * .5, 1.1, z + (t - z) * k * .5], [x + (w - x) * k, 2.2, z + (t - z) * k], [w, under + .7, t]], .45, white, { sides: 10 });
    box(b, x - .5, x + .5, -4, 1.45, z - .5, z + .5, grey, { roofHex: '#a9b0b3' }); box(b, x - .54, x + .54, 1.05, 1.15, z - .54, z + .54, warm); coll.push([x - .3, x + .3, z - .3, z + .3, 11.5]);
  }
  await finishSite(b, { id: 'daejeon-skyroad', lines: true, name: '대전 으능정이 스카이로드', en: 'Daejeon Skyroad (Eunhaeng-dong LED Arcade)', gu: '대전 중구', enGu: 'Jung-gu, Daejeon',
    lat: 36.328407, lon: 127.428216, ry: 3.5716, near: 1100, night: .9, clear: -118,
    footprint: rect(-6.4, 4.6, -134, 71), coll,
    notes: 'LED screen 214 m long and 13.3 m wide over the Eunhaeng-dong shopping street, built May 2012 to August 2013 (https://www.daejeon.go.kr/drh/DrhContentsHtmlView.do?menuSeq=5825). The street line and the free width between the mapped shops come from the map. Position and outline compared with satellite imagery: both ends, the slight bend, the raised middle of the metal roof and the open truss part of about 29 m over the crossing. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=c07d3d7d-dbf4-4b7a-986e-e21c081af06a): they confirm the bowed drum with its own screen over the end, the cloud shaped name plate, the lower slanting sides, the arched ceiling, screens hung across it and thick round columns raking along the street. In the photographs the columns stand further into the street; they are kept at its edge here so that the game road stays free. Which end carries the name plate was read from the round paving in front of it. The drum at the south end, heights read from the known width, the number and places of the columns and cross screens, the letter forms and the colours on the screens are estimates. The street below stays open, only the columns collide. Streets and outlines from OpenStreetMap contributors (ODbL).' });
};

// Mokcheok bridge: one white steel shell over the whole roadway. It stands on the four corners, meets in the middle high above the
// lanes, and is pierced all over with rounded holes. Seen from above it is a butterfly.
sites['daejeon-mokcheok-bridge'] = async () => {
  const b = mk(26, { matteOpts: { rough: .5, metal: .08 }, emissive: [.5, .62, .85] }), white = '#e9ecec', shade = '#c3cacc', deck = '#a9a79f';
  const L = 36.5, ZE = 17.4, H = 12.6, coll = [], NC = 5.2;
  // Edge of the two big openings over the lanes: quarter ovals from the waist (s = 0) to a corner (s = 1).
  const T0 = Math.asin(NC / 17), oval = s => { const t = T0 + (PI / 2 - T0) * s, c = max(0, cos(t)); return [2.9 + (L - 2.9) * (1 - c), .5 + (H - .5) * c ** .85, 17 * sin(t)]; };
  const spline = (K, u) => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], c = K[i + 1], t = (u - a[0]) / (c[0] - a[0]), e = t * t * (3 - 2 * t); return [a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * e, a[3] + (c[3] - a[3]) * e]; };
  // Outer edge: low at the corners, down to a foot in the stream, up again over the belvedere in the middle.
  const half = [[0, -L, .5, ZE], [.13, -27.5, 1.9, 18.2], [.24, -20.4, 1, 19.6], [.3, -16.6, -5, 21.6], [.36, -12.4, 2.6, 19.4], [.5, 0, 7.6, 15.6]];
  const E = u => (u <= .5 ? spline(half, u) : (([x, y, z]) => [-x, y, z])(spline(half, 1 - u)));
  const B = u => [-L + 2 * L * u, .5 + 7.1 * sin(PI * u) ** 1.2, ZE - 1.8 * sin(PI * u)];
  const W0 = oval(0);
  const S = (u, v, d = 0) => {
    const l = oval(v), r = [-l[0], l[1], l[2]], w = [-W0[0] + 2 * W0[0] * u, W0[1] + .35 * sin(PI * u), W0[2]], o = B(u), e = E(u), k = v ** 5, q = [0, 1, 2].map(i => {
      const a = i ? l[i] : -l[0], c = i ? r[i] : l[0], w0 = i ? W0[i] : -W0[0], w1 = W0[i], o0 = B(0)[i], o1 = B(1)[i];
      return (1 - u) * a + u * c + (1 - v) * w[i] + v * o[i] - ((1 - u) * (1 - v) * w0 + u * (1 - v) * w1 + (1 - u) * v * o0 + u * v * o1) + k * (e[i] - o[i]);
    });
    return [q[0], q[1] - d, q[2]];
  };
  // One pierced panel: a quad of the surface with a rounded hole, both faces and the inner rim.
  const plate = (f, u0, u1, v0, v1, k, turn) => {
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, ring = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
    const at = ([a, c], m, d) => f(uc + a * m * (u1 - u0) / 2, vc + c * m * (v1 - v0) / 2, d), hole = i => { const [a, c] = ring[i], n = Math.hypot(a, c); return [a / n, c / n]; };
    const Q = (...p) => b.pushQuad(WALL, ...(turn ? p.reverse() : p), white), D = (...p) => b.pushQuad(WALL, ...(turn ? p.reverse() : p), shade);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, a = at(ring[i], 1, 0), c = at(ring[j], 1, 0), p = at(hole(i), k, 0), q = at(hole(j), k, 0), A = at(ring[i], 1, .45), C = at(ring[j], 1, .45), P = at(hole(i), k, .45), R = at(hole(j), k, .45);
      Q(p, q, c, a); D(A, C, R, P); D(P, R, q, p);
    }
  };
  for (const s of [-1, 1]) {
    const f = (u, v, d) => { const [x, y, z] = S(u, v, d); return [x, y, s * z]; };
    const rows = [[0, .13, 3], [.13, .27, 4], [.27, .42, 6], [.42, .58, 8], [.58, .75, 10], [.75, .91, 12]];
    for (const [v0, v1, n] of rows) for (let i = 0; i < n; i++) plate(f, i / n, (i + 1) / n, v0, v1, .56, s < 0);
    // Closed band along the outer edge, running down into the four feet.
    for (let i = 0; i < 40; i++) { const u = i / 40, w = (i + 1) / 40, q = d => [f(u, .91, d), f(u, 1, d), f(w, 1, d), f(w, .91, d)], t = q(0), o = q(.45); b.pushQuad(WALL, ...(s < 0 ? t.reverse() : t), white); b.pushQuad(WALL, ...(s < 0 ? o : o.reverse()), shade); }
    tube(b, Array.from({ length: 41 }, (_, i) => f(i / 40, 1, .22)), .3, white, { sides: 6 });
    for (const e of [0, 1]) { const P = Array.from({ length: 19 }, (_, i) => f(e, i / 18, .22)); tube(b, P, .42, white, { sides: 7 }); tube(b, P.map(([x, y, z]) => [x + (e ? -.3 : .3), y - .45, z]), .08, '#d8ecff', { sides: 4, bucket: LIT }); }
    // Sidewalk beside the lanes, the belvedere bulging over the water, railing and edge beam.
    const zi = s > 0 ? 13.4 : 9.3, zo = 16.6, q = (a, c) => (s > 0 ? [a, c] : [-c, -a]), bay = x => zo + (abs(x) < 12 ? 4.4 * Math.sqrt(1 - (x / 12) ** 2) : 0);
    box(b, -L, L, -1.4, .16, ...q(zi, zo), deck, { roofHex: '#b4aea2' }); box(b, -L, L, -2.4, .1, ...q(zo - .3, zo + .1), '#c2c4c0');
    const rim = Array.from({ length: 13 }, (_, i) => { const x = 12 * cos(PI * i / 12); return [x, s * bay(x * .9999)]; }); prism(b, [...rim, [-12, s * (zo - .2)], [12, s * (zo - .2)]], -1.6, .17, '#c2c4c0', { bottom: true, roofHex: '#a59d92' });
    const line = [[L, s * (zo - .1)], ...rim, [-L, s * (zo - .1)]]; for (const y of [.7, 1.2]) tube(b, line.map(([x, z]) => [x, y, z]), .05, '#cfd4d5', { sides: 4 });
    for (const [x, z] of [...rim, ...[15, 19, 23, 27, 31, 35].flatMap(x => [[x, s * (zo - .1)], [-x, s * (zo - .1)]])]) tube(b, [[x, .1, z], [x, 1.2, z]], .045, '#cfd4d5', { sides: 4 });
    for (let x = -L; x < L; x += 2.8) box(b, x, x + 1.4, .165, .175, ...q(zi + .9, zi + 1.3), '#a7763f', { bottom: false });
    coll.push([-L, -12, ...q(zo - .3, zo), 1.3], [12, L, ...q(zo - .3, zo), 1.3]);
    for (const e of [-1, 1]) { const x = e * (L + .4); box(b, x - .5, x + .5, -4, .9, ...q(zo + .1, zo + 1.5), '#d5d8d7'); coll.push([x - .5, x + .5, ...q(zo + .1, zo + 1.5), 1.5]); }
  }
  // The waist: a frame with three large windows across the axis of the road.
  const top = z => H - .15 * (z / NC) ** 2, wx = z => 2.9 + .4 * (z / NC) ** 2;
  const slabs = [[-NC, -4.55], [-2, -1.25], [1.25, 2], [4.55, NC]]; for (const [a, c] of slabs) box(b, -wx(a) + .1, wx(a) - .1, H - .75, H + .05, a, c, white);
  for (const x of [-1, 1]) tube(b, Array.from({ length: 7 }, (_, i) => { const z = -NC + 2 * NC * i / 6; return [x * (W0[0] - .35 * (1 - (z / NC) ** 2)), top(z) - .3 + .15, z]; }), .62, white, { sides: 8 });
  for (const [x, dir, z] of [[L + .92, [0, -1], -17.4], [-L - .92, [0, 1], 17.4]]) letters(b, '목척교', { x, y: .4, z, h: .3, hex: '#3d3b36', dir, depth: .02 });
  for (const x of [-17, 0, 17]) for (const s of [-1, 1]) box(b, x - .8, x + .8, -8, -1.4, s * 13 - 1.6, s * 13 + 1.6, '#a3a199');
  await finishSite(b, { id: 'daejeon-mokcheok-bridge', lines: true, name: '대전 목척교', en: 'Mokcheokgyo Bridge, Daejeon', gu: '대전 동구', enGu: 'Dong-gu, Daejeon',
    lat: 36.329932, lon: 127.429204, ry: .443, near: 1500, night: 1.3, clear: -26,
    footprint: rect(-37, 37, -21, 21), coll,
    notes: 'Bridge of 73 m over Daejeoncheon, rebuilt with a sculpture in the 2010 stream restoration (https://www.daejeon.go.kr/drh/DrhContentsHtmlView.do?menuSeq=2236). Six lanes, form taken from the cells of a tree trunk (https://www.seoul.co.kr/news/2010/05/03/20100503026003). Position and outline compared with satellite imagery: one white pierced shell from the four corners over all lanes, two oval openings along the road, three large openings at the waist, a belvedere on the south side. Side view compared with one public night photograph (https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=d4c76f18-707f-4846-95bc-f24c09fc3235): it confirms the broad low shell, the flat top, the arch opening over the stream and the rows of holes. That the north half mirrors the south half, the height of 12.6 m, the curve, the number of holes, railings, piers and night lighting are estimates. The game road runs under the shell and is not changed. Streets from OpenStreetMap contributors (ODbL).' });
};

// National cemetery: the tiled gate hall with its side gates, the path up the axis and the memorial tower with its two long walls.
sites['memorial-daejeon-national-cemetery'] = async () => {
  const b = mk(27), stone = '#b9b4a8', pale = '#d3cfc4', red = '#8a3b2e', dark = '#33383e', bronze = '#5d5a44';
  // Terrace and gate hall, five bays, the three middle ones open.
  box(b, -18.5, 18.5, -6, .5, -12.5, 12.5, stone); box(b, -15, 15, .4, 1.2, -9, 9, pale);
  for (const s of [-1, 1]) for (const [z, a, c] of [[9, .5, 1.2], [12.5, -1.6, .5]]) {
    if (s > 0) stairs(b, -8, 8, z, a, c, '#c6c1b5', { tread: .36 });
    else { const n = Math.round((c - a) / .16); for (let i = 0; i < n; i++) box(b, -8, 8, -4, c - (c - a) * (i + 1) / n, -z - .36 * (i + 1), -z - .36 * i, '#c6c1b5', { bottom: false }); }
  }
  const cx = [-12.5, -7.9, -2.7, 2.7, 7.9, 12.5], cz = [-6.6, 0, 6.6];
  for (const x of cx) for (const z of cz) { if (z === 0 && abs(x) < 7) continue; lathe(b, x, z, [[.72, 1.2], [.66, 1.5], [.43, 1.55], [.45, 3.5], [.37, 6.6]], [pale, pale, red, red], { sides: 12 }); }
  for (const s of [-1, 1]) {
    // End bays closed with plaster walls and lattice windows.
    const x0 = s < 0 ? -12.5 : 7.9, x1 = x0 + 4.6; box(b, x0 + .1, x1 - .1, 1.2, 6.6, -6.3, 6.3, '#d9d3c3');
    for (const [p, q] of [[[x1 - .1, 6.3], [x0 + .1, 6.3]], [[x0 + .1, -6.3], [x1 - .1, -6.3]]]) { const f = wallFrame(p, q); pane(b, f, .5, 3.9, 1.2, 2.6, .05, '#a98f73'); pane(b, f, .8, 3.6, 3, 5.7, .05, '#c9b98f', LIT); for (let i = 0; i <= 6; i++) pane(b, f, .8 + i * .467 - .03, .8 + i * .467 + .03, 3, 5.7, .09, '#4f6a55'); for (const y of [3, 3.9, 4.8, 5.7]) pane(b, f, .8, 3.6, y - .04, y + .04, .1, '#4f6a55'); }
  }
  // Open leaves of the great doors.
  for (const x of [-7.6, -2.9, 2.9, 7.6]) { box(b, x - .08, x + .08, 1.25, 5.9, -2.6, -.2, red); for (const y of [2, 3.4, 4.8]) box(b, x - .12, x + .12, y, y + .14, -2.5, -.3, '#b08a43'); }
  flat(b, rect(-13, 13, -7, 7), 6.55, '#4d6b58', { up: false });
  addDancheongBand(b, { halfX: 12.9, halfZ: 7, y0: 6.5, height: 1.5, dapoCountX: 21, dapoCountZ: 11 });
  flat(b, rect(-15.9, 15.9, -9.9, 9.9), 8.1, '#6d5a43', { up: false });
  for (const s of [-1, 1]) for (let i = 0; i <= 52; i++) { const x = -15.6 + i * .6; box(b, x - .09, x + .09, 8.05, 8.28, s > 0 ? 7 : -9.95, s > 0 ? 9.95 : -7, '#7f4a33', { top: false }); }
  addPaljakRoof(b, { eaveX: 16.3, eaveZ: 10.3, ridgeX: 11.4, eaveH: 8.45, ridgeH: 14.6, topH: 15.7, eaveLift: .9, ridgeLift: .3, xSegs: 12, zSegs: 6, addGlow: false, tileHexA: '#46545f', tileHexB: '#4e5d68' });
  // Tile rolls.
  for (let i = 0; i <= 44; i++) for (const s of [-1, 1]) { const x = -15.8 + i * 31.6 / 44, k = min(1, abs(x) / 16.3), t0 = abs(x) < 11.4 ? 0 : .44 + .56 * (abs(x) - 11.4) / 4.9, y = t => { const eh = 8.45 + .9 * k * k, rh = 14.6 + .3 * min(1, abs(x) / 11.4) ** 2; return eh + (rh - eh) * (1 - t) ** 1.44 + .05; }; tube(b, [0, .33, .66, 1].map(q => { const t = t0 + (1 - t0) * q; return [x, y(t), s * 10.3 * t]; }), .1, '#3c4852', { sides: 4 }); }
  box(b, -2.1, 2.1, 6.35, 7.9, 7.45, 7.6, '#26241f'); letters(b, '현충문', { y: 6.7, z: 7.6, h: .95, hex: '#e8d9a6', depth: .06 });
  // Side gates under small tiled roofs of their own, joined to the hall.
  for (const s of [-1, 1]) {
    const x = s * 21.4; box(b, x - 3.6, x + 3.6, -6, .5, -4.6, 4.6, stone); for (const c of [-2.4, 2.4]) for (const z of [-2.6, 2.6]) lathe(b, x + c, z, [[.45, .5], [.32, .75], [.3, 4]], [pale, red], { sides: 8 });
    box(b, x - 2.4, x + 2.4, .5, 1, -.2, .2, pale); for (const d of [-1.15, 1.15]) { box(b, x + d - 1.1, x + d + 1.1, .7, 3.7, -.12, .12, red); for (const y of [1.5, 2.9]) box(b, x + d - 1, x + d + 1, y, y + .12, -.17, .17, '#b08a43'); }
    addDancheongBand(b, { cx: x, halfX: 2.8, halfZ: 3, y0: 3.8, height: .8, dapoCountX: 5, dapoCountZ: 5 }); flat(b, rect(x - 4.2, x + 4.2, -4.6, 4.6), 4.6, '#6d5a43', { up: false });
    addPaljakRoof(b, { cx: x, eaveX: 4.4, eaveZ: 4.8, ridgeX: 2.4, eaveH: 4.75, ridgeH: 7.6, topH: 8.2, eaveLift: .5, ridgeLift: .15, xSegs: 6, zSegs: 4, addGlow: false, tileHexA: '#46545f', tileHexB: '#4e5d68' });
  }
  // White path up the axis, laid on the ground.
  { const G = [[-13, -.6], [-20, -1.5], [-30, -2.1], [-40, -1.5], [-50, -.6], [-58, .1], [-63, .7]]; for (let i = 0; i + 1 < G.length; i++) { const [z, y] = G[i], [w, v] = G[i + 1]; b.pushQuad(WALL, [-3, y, z], [7, y, z], [7, v, w], [-3, v, w], i % 2 ? '#d6d2c6' : '#cfcabd'); for (const x of [-3, 7]) { const q = [[x, y - 2, z], [x, y - 2, w], [x, v, w], [x, y, z]]; b.pushQuad(WALL, ...(x > 0 ? q : q.reverse()), stone); } } }
  // Memorial court in two levels, then the tower: three walls that start low, sweep up along a curve and meet in one tall shaft.
  const X = 2, Z = -104.5, Y = 4.3;
  box(b, X - 18, X + 18, -7, 2.9, -74, -65.5, stone, { roofHex: '#d8d4c8' }); { const n = 15; for (let i = 0; i < n; i++) box(b, X - 14, X + 14, -5, 2.9 - .15 * (i + 1), -65.5 + .33 * i, -65.5 + .33 * (i + 1), '#c6c1b5', { bottom: false }); }
  prism(b, [[X - 13, -72], [X + 13, -72], [X + 13, -92], [X + 9, -101], [X - 9, -101], [X - 13, -92]], -7, Y, stone, { roofHex: '#d8d4c8' }); { const n = 8; for (let i = 0; i < n; i++) box(b, X - 10, X + 10, 2, Y - .16 * (i + 1), -72 + .33 * i, -72 + .33 * (i + 1), '#c6c1b5', { bottom: false }); }
  for (const s of [-1, 1]) { box(b, X + s * 13 - .5, X + s * 13 + .5, -5, Y + 1, -93, -73, '#a9a599'); for (const [x, z, h] of [[s * 15.6, -70, 2.9]]) { box(b, X + x - 1.5, X + x + 1.5, h, h + 1.5, z - 2, z + 2, '#a5a196'); tube(b, [[X + x, h + 2, z - 1.4], [X + x, h + 2.5, z], [X + x, h + 2.9, z + 1]], .6, bronze, { sides: 7 }); lathe(b, X + x, z + 1.2, [[.05, h + 2.8], [.62, h + 3.2], [.6, h + 3.8], [.05, h + 4.2]], bronze, { sides: 8 }); } }
  { const arms = [[38, 20.5], [0, -22], [-41, 20.5]].map(([x, z]) => { const l = Math.hypot(x, z); return [x / l, z / l, l]; }), ln = Math.log;
    const ring = h => {
      const f = max(0, min(1, (h - 3.2) / 34.8)), out = []; arms.forEach(([dx, dz, L], i) => {
        const l = f <= 0 ? L : min(L, 1.9 + (i === 1 ? 2.6 : 0) * (1 - f) + 6 * -ln(f)), m = min(l * .55, 9), w = 1.05, w2 = 1.05 + 1.1 * (1 - f) * min(1, l / 12), at = (d, o) => [X + dx * d - dz * o, h + Y, Z + dz * d + dx * o];
        const [ex, ez] = arms[(i + 1) % 3], bx = dx + ex, bz = dz + ez, bl = Math.hypot(bx, bz), rb = 1.15 + 3.9 * (1 - f) ** 3;
        out.push(at(m, w2), at(l, w), at(l, -w), at(m, -w2), [X + bx / bl * rb, h + Y, Z + bz / bl * rb]);
      }); return out; };
    const H = [-12, 3.2, 3.35, 3.6, 4.1, 5, 6.5, 9, 12.5, 17, 22, 27.5, 33, 38], R = H.map(ring), n = 15;
    for (let k = 0; k + 1 < H.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.pushQuad(WALL, R[k][i], R[k][j], R[k + 1][j], R[k + 1][i], i % 5 === 1 ? '#e6e3da' : k % 2 ? '#cfcbc0' : '#d4d0c5'); }
    const T = R[H.length - 1].map(([x, , z]) => [x, z]); flat(b, T, Y + 38, '#dcd9d0'); }
  // Wreath and name on the front, the bronze group on its curved base and the altar.
  { const n = 20, r = 1.35, y = Y + 17.5, z = Z + 2.6; tube(b, Array.from({ length: n + 1 }, (_, i) => [X + r * cos(i / n * 2 * PI), y + r * sin(i / n * 2 * PI), z]), .22, '#8c7a44', { sides: 5 }); }
  '현충탑'.split('').forEach((c, i) => letters(b, c, { x: X, y: Y + 13.4 - i * 1.75, z: Z + 2.55 + .3 * i, h: 1.35, hex: '#4b4638', depth: .5 }));
  const man = (x, y, z, h, lean, arm) => { lathe(b, x, z, [[.42 * h, y], [.3 * h, y + .8 * h], [.36 * h, y + 1.35 * h], [.12 * h, y + 1.55 * h]], bronze, { sides: 8 }); lathe(b, x + lean, z, [[.02, y + 1.5 * h], [.17 * h, y + 1.65 * h], [.17 * h, y + 1.8 * h], [.02, y + 1.95 * h]], bronze, { sides: 8 }); if (arm) tube(b, [[x + .25 * h * arm, y + 1.4 * h, z], [x + .5 * h * arm, y + 1.8 * h, z + .15], [x + .45 * h * arm, y + 2.4 * h, z + .2]], .09 * h, bronze, { sides: 5 }); else tube(b, [[x - .32 * h, y + 1.35 * h, z], [x - .4 * h, y + .9 * h, z + .25], [x, y + .95 * h, z + .4], [x + .4 * h, y + .9 * h, z + .25], [x + .32 * h, y + 1.35 * h, z]], .08 * h, bronze, { sides: 5 }); };
  prism(b, ellipse(X, -98, 7.6, 2.4, 24), Y - 1, Y + 1.9, '#a5a196');
  man(X, Y + 1.9, -97.8, 1.7, 0, 1); for (const [x, h, a] of [[-1.7, 1.45, 0], [1.7, 1.45, 0], [-3.4, 1.35, -1], [3.4, 1.35, 0], [-5.2, 1.2, 0], [5.2, 1.2, 1]]) man(X + x, Y + 1.9, -97.9, h, 0, a);
  box(b, X - 3.4, X + 3.4, Y - .5, Y + .35, -91, -86.4, '#b9b5aa'); box(b, X - 2.2, X + 2.2, Y, Y + 1.4, -90.6, -89.4, '#8e8b82'); lathe(b, X, -87.7, [[.4, Y], [.4, Y + .8], [.8, Y + 1.1], [.8, Y + 1.5]], '#6d6a5c', { sides: 12 });
  // The two flat roofed halls behind the walls and the pale slabs that join them to the shaft.
  for (const s of [-1, 1]) {
    const c = [X + s * 17.6, -117], a = [cos(1.057) * s, sin(1.057)], o = [-a[1], a[0]], P = [[-9.2, -6], [9.2, -6], [9.2, 6], [-9.2, 6]].map(([u, v]) => [c[0] + a[0] * u + o[0] * v, c[1] + a[1] * u + o[1] * v]);
    prism(b, P, -5, 10, '#c4beb0', { roofHex: '#4f8577' }); parapet(b, P, 10, .7, '#d9d6c6', { t: .5 }); windowsAll(b, P, { y0: 6, floors: 1, fh: 3.6, bay: 3, sill: .9, head: .7, gap: 1.6, glass: '#3f525a', frame: '#cfd0c8', sillHex: pale, lit: .2 });
    prism(b, [[X + s * 8.4, -114], [X + s * 14.7, -104.6], [X + s * 9.4, -102.1], [X + s * 6.4, -106]], -4, 7.4, '#c9c5ba', { roofHex: '#d5d1c5' });
  }
  for (const s of [-1, 1]) for (const z of [18, 27]) { const x = s * 11; box(b, x - .55, x + .55, -5, .4, z - .55, z + .55, stone); lathe(b, x, z, [[.3, .4], [.22, 1.7], [.5, 1.9], [.5, 2]], pale, { sides: 6, smooth: false }); lathe(b, x, z, [[.34, 2], [.34, 2.6]], '#ffe4ad', { sides: 6, bucket: LIT, smooth: false }); lathe(b, x, z, [[.75, 2.6], [.2, 3], [.02, 3.3]], stone, { sides: 6, smooth: false }); }
  await finishSite(b, { id: 'memorial-daejeon-national-cemetery', name: '국립대전현충원', en: 'Daejeon National Cemetery', gu: '대전 유성구', enGu: 'Yuseong-gu, Daejeon',
    lat: 36.369072, lon: 127.295695, ry: 1.058, near: 1800, clear: -45, town: false,
    footprint: [[-26, 14], [-26, -7], [-9, -14], [-4, -20], [-4, -58], [-17, -62], [-17, -72], [-40, -82], [-40, -87], [-27, -106], [-26, -126], [-8, -128], [8, -128], [28, -126], [30, -106], [42, -87], [42, -82], [21, -72], [21, -62], [8, -58], [8, -20], [9, -14], [26, -7], [26, 14], [8.4, 17.6], [-8.4, 17.6]],
    coll: [[-12.9, -7.9, -6.6, 6.6, 8], [7.9, 12.9, -6.6, 6.6, 8], ...[-2.7, 2.7].flatMap(x => [-6.6, 6.6].map(z => [x - .45, x + .45, z - .45, z + .45, 6.5])), [-24, -19, -.3, .3, 4], [19, 24, -.3, .3, 4], { pts: [[X - 41, -85.2], [X - 40, -82.9], [X - 4, -100], [X + 4, -100], [X + 37.4, -82.9], [X + 38.4, -85.2], [X + 4, -106], [X + 1.1, -126.5], [X - 1.1, -126.5], [X - 4, -106]], h: Y + 6 }, [X - 5, X + 5, -102, -95.8, Y + 1.9], [X - 2.2, X + 2.2, -90.6, -89.4, Y + 1.4], ...[-1, 1].flatMap(s => [[X + s * 17.6 - 6, X + s * 17.6 + 6, -124, -110, 10], [X + s * 13 - .5, X + s * 13 + .5, -93, -74, Y + 1]])],
    notes: 'Daejeon National Cemetery. No written source with sizes could be read. The gate stands on the mapped outline of 32.5 by 20.5 m, taken to be Hyeonchungmun from its size, its symmetry and its axis up the hill; the map does not name it. Position and outline compared with satellite imagery: the gate roof with its two small side roofs, the white path, the court about 100 m up the axis, the memorial tower whose plan is a star of three low walls, the bronze group and altar in front of it and the two halls with green roofs behind. The height of 38 m is estimated from the length of the shadow. The curve of the shaft, figures, lettering, wall heights and the bays, brackets and colours of the gate are estimates. Outlines from OpenStreetMap contributors (ODbL).' });
};

// O-World: the long entrance canopy across the forecourt with gate lanes, the ticket pavilion and the two domed and eight sided halls behind.
sites['zoo-daejeon-bomunsan'] = async () => {
  const b = mk(28), white = '#dcdcd4', teal = '#4f8683', wood = '#9a7450', green = '#6f8a52', orange = '#c07a3e', stone = '#a8a298', dark = '#34454b';
  // Wave canopy on tree like masts, 40.5 m long as mapped.
  const y = x => 6.4 + .9 * sin((x + 20.3) / 40.6 * 3 * PI) + (abs(x) < 7 ? 1.7 * cos(x / 7 * PI / 2) : 0);
  for (const a of [-20.3, 6.9]) sheet(b, (u, v) => { const x = a + 13.4 * u; return [x, y(x) + .5 * (v - .5) ** 2 * 4, -2.6 + 5.2 * v]; }, 16, 4, u => (Math.floor(u * 8) % 2 ? '#eceeea' : '#dde2de'), { thick: .22, underHex: '#b98f63' });
  const masts = [-19, -13.4, -7.4, 7.4, 13.4, 19];
  for (const x of masts) { tube(b, [[x, -5, 0], [x, 3.6, 0]], .24, '#8a6c4f', { sides: 8 }); for (const [dx, dz] of [[-1.7, -1.5], [1.7, -1.5], [-1.7, 1.5], [1.7, 1.5]]) tube(b, [[x, 3.4, 0], [x + dx * .5, 4.7, dz * .4], [max(-20, min(20, x + dx)), y(max(-20, min(20, x + dx))) - .1, dz]], .11, '#8a6c4f', { sides: 5 }); }
  // Centre: two tall rock and timber piers with the sign ring.
  for (const s of [-1, 1]) {
    const P = [[s * 4.6, -1.7], [s * 7, -1.7], [s * 7, 1.7], [s * 4.6, 1.7]]; prism(b, P, -5, 9.6, wood); prism(b, inset(P, .25), -5, 2.4, stone); prism(b, inset(P, .2), 9.6, 10, dark);
    for (let k = 0; k < 6; k++) prism(b, inset(P, .07), 3.1 + k * 1.05, 3.25 + k * 1.05, '#7f5d3d', { bottom: true });
  }
  const ring = r => Array.from({ length: 33 }, (_, i) => [r * cos(i / 32 * 2 * PI), 11.6 + r * sin(i / 32 * 2 * PI), 0]);
  tube(b, ring(3.1), .42, teal, { sides: 8 }); tube(b, ring(2.55).map(([x, q]) => [x, q, .25]), .1, '#ffe3a3', { sides: 5, bucket: LIT });
  lathe(b, 0, 0, [[.05, 9.9], [1.1, 10.5], [1.65, 11.5], [1.2, 12.6], [.05, 13.3]], (k, i) => ((i * 5 + k * 3) % 7 < 3 ? green : '#55808f'), { sides: 14 });
  box(b, -7.6, 7.6, 6.1, 8.5, 1.8, 2.3, teal); box(b, -7.8, 7.8, 8.5, 8.75, 1.65, 2.45, white); box(b, -7.8, 7.8, 5.9, 6.1, 1.65, 2.45, white);
  letters(b, '대전오월드', { y: 6.45, z: 2.3, h: 1.7, hex: '#fff3d2', bucket: LIT, depth: .25 });
  // Gate lanes: posts, rails and turnstile arms, wide way in the middle.
  const coll = [[-7, -4.6, -1.7, 1.7, 9.6], [4.6, 7, -1.7, 1.7, 9.6]];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = s * (8.9 + i * 1.95); box(b, x - .2, x + .2, -4, 1.05, -1, 1, '#8d9698'); box(b, x - .23, x + .23, 1.05, 1.12, -1.03, 1.03, '#c9cecd'); pane(b, wallFrame([x + .12, 1], [x - .12, 1]), 0, .24, .75, .95, .02, '#9fe0b0', LIT); if (i < 5) for (const a of [0, 2.1, 4.2]) tube(b, [[x + s * .2, .85, 0], [x + s * .75, .85 + .28 * sin(a), .28 * cos(a)]], .03, '#d4d8d9', { sides: 4 }); coll.push([x - .22, x + .22, -1, 1, 1.12]); }
  // Low planted wall with a round kiosk on one side of the forecourt, the white ticket pavilion on the other.
  const A = [[-34, 24.2], [-34.1, 3.7], [-29, 3.7], [-28.4, 24.1]], C = [[29.8, 9.2], [33.1, 10.3], [35.6, 13.2], [36.8, 16.2], [36.2, 19.6], [35.4, 20.6], [33.3, 21.2], [33.7, 25.2], [30.2, 25.4]];
  prism(b, A, -5, 2.4, '#cfcabd', { roofHex: '#5f7a42' }); parapet(b, A, 2.4, .35, '#dedacd', { t: .4 });
  lathe(b, -28.2, 12.3, [[3, -5], [3, 1.4], [2.7, 1.4], [2.7, 4]], ['#cfcabd', '#cfcabd', '#8fa3a6'], { sides: 16 }); lathe(b, -28.2, 12.3, [[3.4, 4], [3.4, 4.35], [1.6, 5.3], [.05, 5.7]], ['#dedacd', '#7d8b8c', '#5f6c6e'], { sides: 16 });
  prism(b, C, -5, 3.9, '#d0c9b8'); windowsAll(b, C, { y0: .7, floors: 1, fh: 3.2, bay: 1.7, style: 'ribbon', sill: .5, head: .7, margin: .3, minEdge: 1.6, glass: '#466a72', frame: white, lit: .8 }); prism(b, inset(C, 1), 3.9, 4.4, '#ebebe5', { bottom: true });
  letters(b, '매표소', { x: 30.6, y: 4.42, z: 18, h: .9, hex: '#b5493c', bucket: LIT, dir: [0, 1], depth: .12 });
  // Two pavilions behind the gate: an eight sided hall with a long wing under solar panels, and a round one with a yellow dome.
  const roof = '#4f7a80', wallHex = '#d9cfb6', hall = (P, y0, h, hex) => { prism(b, P, -5, y0 + h, wallHex, { roofHex: hex }); prism(b, inset(P, .08), -5, y0 + .7, stone); windowsAll(b, P, { y0: y0 + .7, floors: 1, fh: h - .9, bay: 2.4, style: 'ribbon', sill: .3, head: 1.1, margin: .5, minEdge: 2.4, glass: '#3f6670', frame: white, lit: .5 }); prism(b, inset(P, .5), y0 + h, y0 + h + .35, '#e3ddca', { bottom: true, roofHex: hex }); };
  const oct = [[-9.5, -18.7], [-9.5, -10.5], [-15.4, -4.9], [-23.9, -4.9], [-29.6, -10.4], [-32.6, -13], [-32.6, -29.4], [-16.2, -24.3]], wing = [[-15.7, -47.7], [-15.3, -35.8], [-13.4, -35.7], [-13.3, -28.8], [-16, -26], [-32.6, -28], [-31.1, -47.2]];
  hall(wing, 2.6, 5, roof); hall(oct, 2.6, 6.2, roof); parapet(b, [[-9.5, -18.7], [-9.5, -10.5], [-15.4, -4.9], [-23.9, -4.9], [-29.6, -10.4], [-29.6, -19.6], [-23.9, -24.4], [-15.2, -24.2]], 9.1, 1, '#efece0', { t: .7 });
  lathe(b, -19.6, -14.4, [[8.6, 9.15], [5.4, 10.4], [.05, 11.2]], ['#547f85', '#4a7379'], { sides: 8, smooth: false }); for (let i = 0; i < 6; i++) { box(b, -30.4, -20.4, 7.95, 8.5, -45.8 + i * 2.9, -43.3 + i * 2.9, '#2f3142'); }
  box(b, -31.6, -28.2, 7.8, 10, -26.6, -21, '#e3ddca'); box(b, -19.4, -16.6, 7.8, 9.6, -40.5, -36, '#e2cf8a');
  const round = ellipse(23.2, -14.8, 9.9, 9.4, 12, PI / 12, PI / 12 + 2 * PI), dome = (x, z, y, r, hex) => { lathe(b, x, z, [[r + .5, y], [r + .5, y + .5], [r, y + .5], ...[.93, .75, .48, .2].map((k, i) => [r * k, y + .5 + r * [.3, .56, .78, .9][i]]), [.04, y + .5 + r * .94]], ['#e8dfc4', '#e8dfc4', hex, hex, hex, hex, hex], { sides: 20 }); lathe(b, x, z, [[.18, y + .4 + r * .94], [.12, y + 1.8 + r * .94], [.02, y + 2 + r * .94]], '#d8a23a', { sides: 6 }); };
  const long = [[19.3, -23], [23.1, -48.5], [36.2, -48.9], [36.4, -9.4], [30, -9.4]]; hall(long, 1.8, 4.8, '#4a7a7d'); prism(b, round, -5, 8.2, wallHex, { roofHex: roof }); windowsAll(b, round, { y0: 2.4, floors: 1, fh: 4.2, bay: 2.4, style: 'ribbon', sill: .2, head: .5, margin: .5, minEdge: 2, glass: '#3f6670', frame: white, lit: .5 }); lathe(b, 23.2, -14.8, [[10.5, 8], [10.5, 8.5], [6.2, 10.6]], ['#efece0', roof], { sides: 24 }); dome(23.2, -14.8, 10.4, 5.6, '#e0a233');
  for (const [x, z] of [[27, -33], [31.5, -29], [28, -40]]) lathe(b, x, z, [[1.1, 6.9], [1.1, 7.8], [.6, 8.2], [.02, 8.3]], '#dfe2df', { sides: 10 });
  lathe(b, -20.3, -53.4, [[3.9, -4], [3.9, 6]], wallHex, { sides: 14 }); lathe(b, -20.3, -53.4, [[3.94, 3.4], [3.94, 5.2]], '#3f6670', { sides: 14, bucket: LIT }); lathe(b, -20.3, -53.4, [[4.7, 5.9], [4.7, 6.3], [2.8, 7.2]], ['#efece0', '#8fa06a'], { sides: 14 }); dome(-20.3, -53.4, 7, 2.8, '#e0a233');
  // Forecourt: animal silhouettes on plinths, planters, flags.
  for (const s of [-1, 1]) {
    const x = s * 14, z = 9, q = s < 0 ? .6 : 0; prism(b, ellipse(x, z, 2.7, 1.7, 18), -4, .9 + q, stone, { roofHex: '#61783f' });
    if (s < 0) { // giraffe
      const g = '#b98e52', Y = .9 + q; for (const [a, c] of [[-.7, -.3], [-.7, .3], [.6, -.3], [.6, .3]]) tube(b, [[x + a, Y, z + c], [x + a * .95, Y + 1.8, z + c * .8]], .1, g, { sides: 5 }); tube(b, [[x - .95, Y + 1.95, z], [x, Y + 2.1, z], [x + .8, Y + 2.35, z]], .42, g, { sides: 8 }); tube(b, [[x + .6, Y + 2.3, z], [x + 1.15, Y + 3.7, z], [x + 1.35, Y + 4.7, z]], .19, g, { sides: 6 }); tube(b, [[x + 1.25, Y + 4.75, z], [x + 1.95, Y + 4.55, z]], .17, g, { sides: 6 }); for (const c of [-.09, .09]) tube(b, [[x + 1.3, Y + 4.8, z + c], [x + 1.27, Y + 5.1, z + c]], .03, '#5c4326', { sides: 4 });
    } else { // elephant
      const g = '#80827f', Y = .9; for (const [a, c] of [[-.8, -.45], [-.8, .45], [.7, -.45], [.7, .45]]) lathe(b, x + a, z + c, [[.26, Y], [.24, Y + 1.2]], g, { sides: 7 }); tube(b, [[x - 1.35, Y + 1.45, z], [x - 1, Y + 1.7, z], [x, Y + 1.8, z], [x + .8, Y + 1.7, z]], .8, g, { sides: 10 }); tube(b, [[x - 1.2, Y + 2.2, z], [x - 1.9, Y + 2.1, z]], .52, g, { sides: 8 }); tube(b, [[x - 1.9, Y + 2, z], [x - 2.35, Y + 1.4, z], [x - 2.3, Y + .5, z], [x - 2.55, Y + .3, z]], .16, g, { sides: 6 }); for (const c of [-1, 1]) b.pushQuad(WALL, ...(q => (c > 0 ? q : q.reverse()))([[x - 1.6, Y + 1.5, z + c * .55], [x - .75, Y + 1.4, z + c * .95], [x - .7, Y + 2.5, z + c * .95], [x - 1.5, Y + 2.6, z + c * .5]]), '#747673'); prism(b, ellipse(x + .8, z, .5, .5, 8), Y + 1.4, Y + 1.9, g);
    }
    coll.push([x - 2.5, x + 2.5, z - 1.6, z + 1.6, 3]);
  }
  for (let i = 0; i < 4; i++) flagpole(b, 21 + i * 2, 8 + i * .9, 8, [orange, teal, green, '#d9c06a'][i]);
  coll.push([-34, -29, 4, 24, 2.7], [-31, -25.4, 9.5, 15, 5.5], [30, 36, 10.5, 21, 5], [30, 33.5, 21, 25.3, 5], { pts: oct, h: 9 }, { pts: wing, h: 7.8 }, { pts: round, h: 9 }, { pts: long, h: 6.8 }, [-24, -16.6, -57, -49.8, 7]);
  await finishSite(b, { id: 'zoo-daejeon-bomunsan', name: '대전 보문산 동물원 광장', en: 'Daejeon Bomunsan Zoo Plaza', gu: '대전 중구', enGu: 'Jung-gu, Daejeon',
    lat: 36.288654, lon: 127.39697, ry: -2.244, near: 1300, town: false, clear: -22,
    footprint: [[-34.8, 24.8], [-35, -5], [-33.2, -5], [-33.2, -58.5], [-14.6, -58.5], [-14.6, -36], [-8.8, -28], [-8.8, -3], [12.6, -3], [12.6, -20], [22.4, -26], [22.4, -49.6], [37, -49.6], [37.2, 16.2], [36, 21], [34, 25.8], [29.8, 25.8], [20.8, 3], [-20.8, 3], [-24.8, 14], [-27.6, 24.6]], coll,
    notes: 'Main entrance of Daejeon O-World, the zoo and theme park on Bomunsan. No source on the look of the gate was found. The 40.5 m long and 3 m wide entrance canopy, the ticket pavilion and the two halls behind stand on their mapped outlines. Position and outline compared with satellite imagery: the white canopy, the planted wall with a round kiosk, the eight sided hall with a wing under solar panels, the round pavilion with a yellow dome and blue green roofs, and the small domed pavilion. What each part is was inferred from its layout. The wave of the canopy, masts, centre piers, ring and globe, sign text, animal figures, facades and heights are estimates and not the park logo. Outlines from OpenStreetMap contributors (ODbL).' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
