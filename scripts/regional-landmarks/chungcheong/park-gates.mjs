// Two Chungbuk places that stood as shared stock models at estimated pins: the memorial hall of Goesan National Cemetery
// and the bicycle path certification booth at Tangeumdae, Chungju. Notes say what is documented and what is estimated.
// Run: node scripts/regional-landmarks/chungcheong/park-gates.mjs [id ...]
import { createHeritageBuilder, addBox, addMatbaeRoof } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, outward, inset, flat, prism, parapet, wallFrame, pane, rib, windows, tube, sheet, flagpole, letters, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { PI, sin, hypot, round, max } = Math;
const box = (b, x0, x1, y0, y1, z0, z1, hex, bucket = WALL) => addBox(b, x0, x1, y0, y1, z0, z1, hex, bucket);
// Points from p to q on a shallow arc that swells by s to the left of the chord, both ends included.
const arc = (p, q, s, n) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = hypot(dx, dz); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = 4 * t * (1 - t) * s; return [p[0] + dx * t - dz / l * k, p[1] + dz * t + dx / l * k]; }); };

// ---- Goesan National Cemetery: a fan shaped memorial hall with two wings and a curved annex round its forecourt ------
sites['memorial-goesan-hogukwon'] = async () => {
  const b = createHeritageBuilder({ seed: 159, emissive: [.95, .85, .66], waterOpts: { rough: .16, metal: .2 } });
  const stone = '#cbc6ba', stone2 = '#b3ada0', dark = '#4b5054', deck = '#c9bda6', grey = '#a3a5a2', cope = '#dad7cf', metal = '#6c7174', glass = '#46606b';
  // Walls of one block. Edges listed in `front` are glass between stone piers, `plain` edges have joints only.
  const block = (P, y, h, { floors, front = [], side = [], skirt = 7, fascia = 1.1, roof = deck, holes, mull = 1.9 }) => {
    const Q = outward(P); prism(b, Q, y - skirt, y + h, stone, { top: false });
    prism(b, inset(Q, .1), y - .6, y + .35, stone2, { top: false }); flat(b, inset(Q, .1), y + .35, stone2, { holes: [Q] });
    if (!holes) { flat(b, Q, y + h - .7, roof); parapet(b, Q, y + h - .72, .75, stone, { t: .4, copeHex: cope }); }
    Q.forEach((p, i) => {
      const q = Q[(i + 1) % Q.length], f = wallFrame(p, q), mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], on = L => L.some(([x, z]) => hypot(x - mid[0], z - mid[1]) < 1.2), fh = (h - fascia) / floors;
      if (on(front)) {
        pane(b, f, 0, f.L, y + h - fascia - .02, y + h - fascia + .06, .06, dark);
        windows(b, p, q, { y0: y + .35, floors, fh: (h - fascia - .35) / floors, bay: mull, style: 'curtain', margin: .45, glass, frame: metal, fin: .09, finDepth: .14, lit: .3 });
        rib(b, f, -.05, .5, y, y + h - fascia, 0, .55, stone); 
      } else {
        for (let k = 1; k * 2.4 < h - .5; k++) pane(b, f, 0, f.L, y + k * 2.4 - .03, y + k * 2.4 + .03, .03, stone2);
        if (on(side)) windows(b, p, q, { y0: y, floors, fh, bay: 4.2, gap: 2.4, margin: 1.6, sill: 1, head: .9, glass, frame: metal, lit: .25 });
      }
    });
    return Q;
  };
  const mids = A => A.slice(1).map((p, i) => [(p[0] + A[i][0]) / 2, (p[1] + A[i][1]) / 2]);
  const F = -4.6, F2 = F + 1.4; // floor of the hall, on the level of the forecourt. The hill rises behind it

  // the hall: arc to the north, narrowing to the south, a grey frame round a lower deck behind an arched edge
  const A = arc([26.9, 21.4], [-27.6, 18.9], -7.6, 12), M = [...A, [-17, -27.6], [16.9, -27.6]], H = 13;
  const hole = [...arc([15.6, .4], [-15.6, -.4], -4.2, 8), [-12.6, -26], [12.6, -26]];
  const QM = block(M, F, H, { floors: 2, front: mids(A), side: [mids([A[0], M.at(-1)])[0], mids([A.at(-1), M.at(-2)])[0]], fascia: 2.5, holes: true, mull: 2.4 });
  flat(b, QM, F + H - .3, grey, { holes: [hole] }); parapet(b, QM, F + H - .32, .5, stone, { t: .5, copeHex: cope });
  const lo = F + H - 3.2, back = outward(hole);
  back.forEach((p, i) => { const q = back[(i + 1) % back.length]; b.pushQuad(WALL, [p[0], lo, p[1]], [q[0], lo, q[1]], [q[0], F + H - .3, q[1]], [p[0], F + H - .3, p[1]], stone2); });
  flat(b, hole, lo, deck); box(b, -12.6, 12.6, lo, lo + .25, -26, -20.6, dark); // dark slot along the south edge
  const rim = arc([14.6, -1.4], [-14.6, -2.2], -4.2, 14); // row of white skylights along the arched edge
  rim.slice(1).forEach((q, i) => { const p = rim[i], u = [p[0] + (q[0] - p[0]) * .1, p[1] + (q[1] - p[1]) * .1], v = [p[0] + (q[0] - p[0]) * .9, p[1] + (q[1] - p[1]) * .9]; prism(b, [u, v, [v[0], v[1] - 1.5], [u[0], u[1] - 1.5]], lo, lo + .7, cope, { roofHex: '#eceeed' }); });
  for (const [x, z, w, h] of [[-7, -14, 3, 1.5], [5, -12, 2.2, 1.2], [8, -17, 3, 1.4]]) box(b, x - w / 2, x + w / 2, lo, lo + h, z - 1, z + 1, '#b9bbb8');
  // entrance: portal of dark stone in the middle facets, doors, canopy, name
  box(b, -5.2, 5.2, F + 4.5, F + 5, 25.2, 30.2, dark); for (const x of [-4.9, 4.9]) box(b, x - .3, x + .3, F - 2, F + 4.5, 29.2, 29.8, stone);
  for (const x of [-3.3, -1.1, 1.1, 3.3]) { box(b, x - 1, x + 1, F + .3, F + 3, 27.4, 27.72, '#2e383d', GLASS); box(b, x - .05, x + .05, F + .3, F + 3, 27.7, 27.78, metal); }
  box(b, -6, 6, F - 2.5, F + .15, 26, 29.8, stone2); box(b, -6.4, 6.4, F - 2.5, F, 26, 30.2, '#a39d91');
  letters(b, '국립괴산호국원', { y: F + H - 1.75, z: 27.95, h: 1.25, hex: '#3b3f42', depth: .12, track: .26 });

  // wings on both sides, lower, with arched fronts
  const W1 = arc([53.5, -1.9], [25.9, 12.7], -2.4, 6), P1 = [...W1, [22.7, -7], [45.5, -16.9]];
  const W2 = arc([-26.8, 11.6], [-50.9, .6], -.01, 5), P2 = [...W2, [-38.1, -22.3], [-21, -15.4]];
  block(P1, F, 7.8, { floors: 2, front: mids(W1), side: [mids([W1[0], P1.at(-1)])[0]] });
  block(P2, F2, 7.8, { floors: 2, side: [mids([P2[5], P2[6]])[0]], skirt: 9 });
  box(b, -47, -41.5, F2 + 7.1, F2 + 8.8, -4, 0, stone2); for (const [x, z] of [[31, -2], [38, -6], [-31, -3], [-36, -11]]) box(b, x - 1.2, x + 1.2, F + 7.1, (x < 0 ? F2 : F) + 8.2, z - .8, z + .8, '#b9bbb8');
  // the annex curves away along the east side of the forecourt in two blocks, a gap with two beams between them
  const G = -5.6, V1 = arc([-36.4, 35.2], [-27.2, 11.9], 1.6, 5).reverse(), R1 = [...V1, [-59.2, 35.5], [-57.8, 22.1], [-48.6, 4.9]];
  block(R1, G, 7.4, { floors: 2, front: mids(V1), side: [mids([[-59.2, 35.5], [-57.8, 22.1]])[0]] });
  const V2 = [[-37.1, 43.9], [-34.9, 57], [-29.4, 70.9]], R2 = [...V2, [-35.9, 76.7], [-45.4, 81], [-49.8, 76], [-57.8, 62.9], [-59.2, 44.7]], G2 = -8.8;
  block(R2, G2, 8, { floors: 2, front: mids(V2), side: [mids([[-57.8, 62.9], [-59.2, 44.7]])[0]], skirt: 6 });
  box(b, -52.5, -46, G2 + 7.2, G2 + 10, 66, 71, stone); box(b, -55.6, -50.4, G2 + 7.2, G2 + 9.6, 49, 54, stone);
  for (const x of [-40.5, -49.6]) box(b, x - .3, x + .3, -1.6, -1, 34.8, 45, '#eceae3');
  const e0 = b.buckets[WALL].pos.length; for (const x of [-26.5, -24.6, -22.7]) flagpole(b, x, 33.5, 11, x === -24.6 ? '#f4f4f2' : ''); const pos = b.buckets[WALL].pos; for (let i = e0 + 1; i < pos.length; i += 3) pos[i] -= 6;

  // the mapped road (drawn 21 m wide) brushes the front of the hall: collision stays clear of it
  const clearOf = ([x, z]) => { for (const [ax, az, nx, nz] of [[-2.5, 38.8, -.374, -.927], [30.2, 25.6, -.425, -.905]]) { const d = 11.2 - ((x - ax) * nx + (z - az) * nz); if (d > 0) { z += d * nz; x += d * nx; } } return [x, z]; };
  await finishSite(b, { id: 'memorial-goesan-hogukwon', name: '국립괴산호국원', en: 'Goesan National Cemetery', gu: '충북 괴산군', enGu: 'Goesan, Chungbuk',
    lat: 36.777174, lon: 127.77342, ry: PI, near: 1800,
    footprint: [[56, -2], [27, 16], [27.5, 22], [14, 28.5], [0, 30.6], [-14, 28], [-26, 23], [-33, 45], [-32, 59], [-27.5, 72], [-36, 79], [-46, 83.5], [-52, 77], [-61, 63], [-61.5, 34], [-59.5, 21], [-52.5, 1], [-39, -25], [-19, -19], [-17.5, -29.5], [17.5, -29.5], [22, -10], [46, -19.5]],
    coll: [{ pts: outward([...A.map(clearOf), [-17, -27.4], [16.7, -27.4]]), h: F + H }, { pts: outward([...W1.map(clearOf), [22.7, -7], [45.5, -16.8]]), h: F + 7.8 }, { pts: P2, h: F2 + 7.8 }, { pts: [[-27.4, 12.2], [-35, 24], [-36.6, 35], [-59, 35.3], [-57.6, 22.1], [-48.6, 5]], h: G + 7.4 }, { pts: R2, h: G2 + 8 }],
    notes: 'The cemetery at 159 Hoguk-ro, Mungwang-myeon, and its memorial hall Hyeonchunggwan with the civil affairs office, waiting room, ceremony hall and ritual rooms are documented, https://www.mpva.go.kr/gsnc/contents.do?key=1467 . The earlier pin stood 1.2 km away on a hillside. Position, heading and outline of the fan shaped hall, its two wings and the curved annex, the pale roof decks, the grey roof frame and the arched edge were compared with satellite imagery taken while the site was being finished, and with the mapped outline. Estimated: heights (about 13 m for the hall and 8 m for the others, read from shadows), storeys, all fronts, windows, wall stone, entrance, lettering, flagpoles and roof equipment, because no public photograph that may be used shows the building. The columbarium walls on the slopes to the south are not modelled.' });
};

// ---- Tangeumdae: the red certification booth of the bicycle paths beside a small paved rest place ---------------------
sites['bike-chungju-tangeumdae'] = async () => {
  const b = createHeritageBuilder({ seed: 903, waterOpts: { rough: .1, metal: .15 } });
  const red = '#b3202a', red2 = '#8d1820', blue = '#2f7fb4', steel = '#a9adae', wood = '#6d4a38', white = '#eceeec';
  const G = (x, z) => .16 - .29 * z - .05 * x, Y = G(0, .4) + .08; // the paving follows the slope of the game terrain, the booth stands level
  // paving of small slabs on a retaining base
  const P = outward([[7, 3], [3.4, 3.6], [-9, 1.6], [-9, -4.6], [6.6, -5.4]]);
  prism(b, P, -4.5, G, '#b0a698', { top: false });
  flat(b, P, 0, '#b08d72'); { const p = b.buckets[WALL].pos; for (let i = p.length - (P.length - 2) * 9; i < p.length; i += 3) p[i + 1] = G(p[i], p[i + 2]); }
  const inP = (x, z) => P.every(([ax, az], i) => { const [bx, bz] = P[(i + 1) % P.length]; return (x - ax) * (bz - az) - (z - az) * (bx - ax) < -.15 * hypot(bx - ax, bz - az); });
  for (let i = -9; i < 8; i++) for (let j = -6; j < 4; j++) { const q = [[i + .03, j + .97], [i + .97, j + .97], [i + .97, j + .03], [i + .03, j + .03]]; if (q.every(p => inP(...p))) b.pushQuad(WALL, ...q.map(([x, z]) => [x, G(x, z) + .015, z]), ['#c9a486', '#c39b7c', '#cfae92', '#bb9374'][Math.floor(b.rng() * 4)]); }

  // the booth: red steel frame on a plinth, three panes high on every side, blue header with the name, stamp desk inside
  const s = .55, y0 = Y + .12, h = 2.15, cz = .4; box(b, -s - .06, s + .06, Y - 1, y0, cz - s - .06, cz + s + .06, '#8f9190');
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(b, x * s - .05, x * s + .05, y0, y0 + h, cz + z * s - .05, cz + z * s + .05, red);
  const f4 = [[[-s, cz + s], [s, cz + s]], [[s, cz + s], [s, cz - s]], [[s, cz - s], [-s, cz - s]], [[-s, cz - s], [-s, cz + s]]];
  f4.forEach(([p, q], k) => {
    const dx = (q[0] - p[0]) / (2 * s), dz = (q[1] - p[1]) / (2 * s), n = [-dz, dx], bar = (u0, u1, a, c, d, hex, bk = WALL, t = .03) => { // both faces
      const at = (u, y, e) => [p[0] + dx * u + n[0] * e, y, p[1] + dz * u + n[1] * e];
      b.pushQuad(bk, at(u0, a, d), at(u1, a, d), at(u1, c, d), at(u0, c, d), hex); b.pushQuad(bk, at(u1, a, d - t), at(u0, a, d - t), at(u0, c, d - t), at(u1, c, d - t), hex);
      b.pushQuad(bk, at(u0, c, d), at(u1, c, d), at(u1, c, d - t), at(u0, c, d - t), hex); };
    const L = 2 * s; bar(0, L, y0, y0 + .16, .03, red); bar(0, L, y0 + h - .1, y0 + h, .03, red);
    for (const t of [.72, 1.42]) bar(0, L, y0 + t - .035, y0 + t + .035, .035, red);
    for (const u of [.09, L - .09]) bar(u - .035, u + .035, y0, y0 + h, .03, red2); if (k === 0) bar(L - .2, L - .16, y0 + .95, y0 + 1.25, .1, steel);
    if (k !== 0) for (const [a, c] of [[.2, .66], [.78, 1.36], [1.48, 2.02]]) bar(.15, L - .15, y0 + a, y0 + c, .006, k === 2 ? '#aebfc3' : '#9fb9c0', GLASS, .012);
  });
  box(b, -s + .06, s - .06, y0 + .8, y0 + .86, cz - s + .06, cz - .05, '#c8ccca'); box(b, -.14, .14, y0 + .86, y0 + .98, cz - .42, cz - .2, '#33383a'); box(b, .22, .36, y0 + .86, y0 + .94, cz - .4, cz - .26, blue);
  box(b, -.34, .34, y0 + 1.15, y0 + 1.75, cz - s + .06, cz - s + .09, '#f2f1ea'); box(b, -.28, .28, y0 + 1.42, y0 + 1.7, cz - s + .09, cz - s + .1, '#8db6a0');
  const top = y0 + h; box(b, -s - .1, s + .1, top, top + .36, cz - s - .1, cz + s + .1, blue); box(b, -s - .14, s + .14, top + .36, top + .42, cz - s - .14, cz + s + .14, red); box(b, -s, s, top + .42, top + .5, cz - s, cz + s, red2);
  letters(b, '탄금대', { y: top + .2, z: cz + s + .1, h: .12, hex: '#f3d64e', depth: .012 }); letters(b, '인증센터', { y: top + .05, z: cz + s + .1, h: .12, hex: '#ffffff', depth: .012 });
  letters(b, '인증센터', { x: s + .1, y: top + .1, z: cz, h: .15, hex: '#ffffff', depth: .012, dir: [0, -1] });

  // white arched shelter roof beside the red path, seen from above in the satellite picture
  const x0 = 2.3, x1 = 6.3, z0 = -4.7, z1 = 1.4, E = z => G(4.3, -1.6) + 2.5 - .14 * (z + 1.6), arch = (u, v) => { const z = z0 + (z1 - z0) * v; return [x0 + (x1 - x0) * u, E(z) + .75 * sin(PI * u), z]; }; // the roof tilts half as much as the ground
  sheet(b, (u, v) => arch(u, v), 12, 6, white, { thick: .06, underHex: '#cfd3d2' });
  for (const z of [z0 + .3, (z0 + z1) / 2, z1 - .3]) { tube(b, Array.from({ length: 9 }, (_, i) => { const p = arch(i / 8, (z - z0) / (z1 - z0)); return [p[0], p[1] - .1, z]; }), .05, steel, { sides: 6 }); for (const x of [x0 + .05, x1 - .05]) { tube(b, [[x, G(x, z) - .3, z], [x, E(z), z]], .06, steel, { sides: 8 }); box(b, x - .13, x + .13, G(x, z) - .1, G(x, z) + .07, z - .13, z + .13, '#7d8182'); } }
  for (const x of [x0 + .05, x1 - .05]) tube(b, [[x, E(z0) - .06, z0 + .1], [x, E(z1) - .02, z1 - .1]], .045, steel, { sides: 6 });
  const bench = (x, z, l) => { const Y = G(x, z) + .1; for (let i = 0; i < 4; i++) box(b, x - l / 2, x + l / 2, Y + .42, Y + .47, z - .2 + i * .11, z - .11 + i * .11, wood); for (const e of [-1, 1]) { const X = x + e * (l / 2 - .25); box(b, X - .03, X + .03, Y + .36, Y + .42, z - .2, z + .22, steel); for (const u of [-.17, .19]) box(b, X - .025, X + .025, Y - .4, Y + .36, z + u - .025, z + u + .025, steel); } };
  bench(4.3, -3.4, 2.6); bench(4.3, -1, 2.6);
  // bicycle stand: a row of steel hoops between two rails, and a map board
  for (let i = 0; i < 7; i++) { const x = -6.6 + i * .42; tube(b, Array.from({ length: 9 }, (_, k) => { const a = k / 8 * PI; const z = -.6 - .42 * Math.cos(a); return [x, G(x, z) + .06 + .62 * sin(a), z]; }), .025, steel, { sides: 6 }); }
  for (const z of [-1.02, -.18]) tube(b, [[-6.8, G(-6.8, z) + .08, z], [-3.9, G(-3.9, z) + .08, z]], .035, steel, { sides: 6 });
  const M = G(-6.1, -3.8) + .1; for (const x of [-7.2, -5]) box(b, x - .06, x + .06, M - .5, M + 2.1, -3.86, -3.74, '#3b3f41'); box(b, -7.14, -5.06, M + .75, M + 2, -3.84, -3.76, '#3b3f41');
  box(b, -7.02, -5.18, M + .84, M + 1.92, -3.76, -3.74, '#dfe8e4'); tube(b, [[-6.9, M + 1.0, -3.72], [-6.4, M + 1.35, -3.72], [-6, M + 1.25, -3.72], [-5.6, M + 1.6, -3.72], [-5.3, M + 1.7, -3.72]], .025, blue, { sides: 4 });
  // low timber rail along the front, open before the booth
  const rail = (p, q) => { const L = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(L / 1.6)), at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); box(b, x - .06, x + .06, G(x, z) - .3, G(x, z) + 1.1, z - .06, z + .06, wood); } for (const h2 of [.4, .72, 1.02]) tube(b, [p, q].map(([x, z]) => [x, G(x, z) + h2, z]), .045, wood, { sides: 4 }); };
  rail([-8.8, 1.4], [-1.7, 2.6]); rail([1.7, 3.1], [3.4, 3.4]);
  await finishSite(b, { id: 'bike-chungju-tangeumdae', name: '충주 탄금대 자전거길 인증센터', en: 'Chungju Tangeumdae Bike Certification Center', gu: '충북 충주시', enGu: 'Chungju, Chungbuk',
    lat: 36.989312, lon: 127.903374, ry: 2.456, town: false, clear: 1, footprint: outward([[7.2, 3.2], [3.4, 3.8], [-9.2, 1.8], [-9.2, -4.8], [6.8, -5.6]]),
    coll: [[-.62, .62, -.2, 1, Y + 2.7], [-7.1, -5.1, -3.86, -3.74, G(-6.1, -3.8) + 2.1], [-6.8, -3.9, -1, -.2, G(-5, -.6) + .7], { pts: [[-8.8, 1.32], [-1.7, 2.52], [-1.7, 2.62], [-8.8, 1.42]], h: G(-5, 2) + 1.1 }, [3, 5.6, -3.6, -3.2, G(4.3, -3.4) + .55], [3, 5.6, -1.2, -.8, G(4.3, -1) + .55]],
    notes: 'The unmanned certification centre stands beside the foot path of Tangeumdae Park near 36.98932, 127.90348, https://www.komoot.com/highlight/1059674 . The earlier pin stood 1.4 km away. The booth follows the common type of the national bicycle paths (red steel frame, glass in three heights, blue header) as in the public photograph of the Damyang Dam centre, https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=c7b204ab-63f3-40e8-90f4-f64b47a7312e . Position, heading and outline of the paved corner between the red and the blue path and of the white shape beside it were compared with satellite imagery. Estimated: that the white shape is an arched shelter roof, the exact spot of the booth on the paving, its size (about 1.1 x 1.1 x 2.7 m), benches, bicycle stand, map board and rail. The paving follows the slope of the elevation data here, the real one is probably flatter. No photograph of this booth was found.' });
};

// ---- Visitor centre of Gyeryongsan National Park at Donghaksa: two gabled wings at right angles, a deck and steps in front ------
sites['npark-gyeryongsan-donghaksa'] = async () => {
  const b = createHeritageBuilder({ seed: 5541, emissive: [.9, .74, .45], waterOpts: { rough: .16, metal: .2 } });
  const stone = '#9d9484', wood = '#8a6748', pale = '#d6cdba', tile = '#4a4640', glass = '#46585c', E = 5.6;
  const A = rect(-5.7, 6.4, -8.8, 8.8), B = rect(-20, 4, -27, -13.6);
  const up = 2.2; // the rear wing stands a step higher, on the slope
  for (const [Q, d] of [[A, 0], [B, up]]) {
    prism(b, inset(Q, .06), -6, 1.3 + d, stone, { top: false }); prism(b, Q, 1.3 + d, E + .25 + d, pale);
    outward(Q).forEach((p, i, O) => {
      const q = O[(i + 1) % 4], f = wallFrame(p, q);
      if (d || i !== 2) windows(b, p, q, { y0: 1 + d, floors: 1, fh: 4.4, bay: 2.6, style: 'punched', gap: 1, sill: .6, head: 1.1, glass, frame: wood, lit: .45 });
      for (const [u, v] of [[0, .22], [f.L - .22, f.L]]) rib(b, f, u, v, 1.3 + d, E + .2 + d, 0, .16, wood);
      rib(b, f, 0, f.L, E - .1 + d, E + .2 + d, 0, .18, wood);
    });
  }
  prism(b, rect(-4.4, 3.4, -13.7, -8.7), -6, 5.2, stone, { roofHex: '#5c5850' });
  const roof = { eaveH: E, eaveLift: .05, ridgeLift: .02, addGlow: false, addJapsang: false, gableHex: wood, tileHexA: tile, tileHexB: '#524e47' };
  addMatbaeRoof(b, { ...roof, cx: .35, cz: 0, axis: 'z', ridgeHalf: 9.9, slopeHalf: 7.4, ridgeH: E + 3.7, topH: E + 4.05 });
  addMatbaeRoof(b, { ...roof, cx: -8, cz: -20.3, axis: 'x', ridgeHalf: 13.2, slopeHalf: 8, eaveH: E + up, ridgeH: E + up + 3.9, topH: E + up + 4.25 });
  // glazed gable to the yard with the doors, a porch on timber posts, the deck with its rail
  box(b, -2.6, 3.4, 1.35, 4.6, 8.7, 8.95, glass, LIT); for (const x of [-2.6, -1.1, .4, 1.9, 3.4]) box(b, x - .07, x + .07, 1.3, 4.7, 8.9, 9.05, wood);
  box(b, -4, 4.8, 4.75, 5, 8.6, 12.2, wood); for (const x of [-3.7, 4.5]) box(b, x - .16, x + .16, 1.3, 4.75, 11.7, 12, wood);
  for (const [x0, x1, z0, z1] of [[-5.7, 6.4, 8.8, 13], [6.4, 11.4, -8.8, 13]]) { box(b, x0, x1, -4, 1.3, z0, z1, stone); box(b, x0, x1, 1.3, 1.38, z0, z1, '#a5815d'); }
  for (let k = 0; k < 8; k++) box(b, -1.6, 2.4, -3, 1.3 - k * .162, 13 + k * .32, 13.32 + k * .32, '#b1aa9c');
  const rail = pts => pts.slice(1).forEach((q, i) => {
    const p = pts[i], n = max(1, round(hypot(q[0] - p[0], q[1] - p[1]) / 1.6)); tube(b, [[p[0], 2.4, p[1]], [q[0], 2.4, q[1]]], .05, wood, { sides: 5 });
    for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; box(b, x - .05, x + .05, 1.3, 2.4, z - .05, z + .05, wood); }
  });
  rail([[-5.6, 12.9], [-1.7, 12.9]]); rail([[2.5, 12.9], [11.3, 12.9], [11.3, -8.7]]);
  letters(b, '계룡산국립공원', { x: .4, y: 5.02, z: 12.05, h: .62, hex: '#efe6d2', depth: .1 });
  await finishSite(b, { id: 'npark-gyeryongsan-donghaksa', name: '계룡산 국립공원 동학사 탐방안내소', en: 'Gyeryongsan National Park Donghaksa Entrance', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat: 36.356803, lon: 127.232486, ry: PI - .07, town: false, near: 1400,
    footprint: [[-21.4, -28.4], [5.4, -28.4], [5.4, -13], [11.6, -9], [11.6, 13.2], [3, 15.8], [-2, 15.8], [-7.2, 13.2], [-7.2, -12.6], [-21.4, -12.6]], coll: [[-5.7, 6.4, -8.8, 8.8, 9], [-20, 4, -27, -13.6, 11], [-4.4, 3.4, -13.7, -8.7, 5]],
    notes: 'Moved about 600 m up the valley from a car park, where a stock temple gate stood, to the building named Gyeryongsan visitor centre in OpenStreetMap (ODbL). The two wings follow the mapped outlines; the roofs, the timber deck and the yard to the north were compared with satellite imagery, which is partly hidden by trees. Estimated: heights, gable roofs, walls, windows, porch and sign, no photo was found.' });
};

for (const [id, make] of Object.entries(sites)) if (!only.length || only.includes(id)) await make();
