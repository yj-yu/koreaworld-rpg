// More places of South Chungcheong: rest areas, a marine museum, a hospital, offices, a ferry terminal, a harbour, a beach plaza
// and two historic sites. Plans, roof forms, roof colours and headings were compared with satellite imagery; see each note.
// Run: node scripts/regional-landmarks/chungcheong/chungnam-more.mjs [id ...]
import { createHeritageBuilder, latLonToXZ, addKoreanPine, addZelkovaTree } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, outward, inset, flat, prism, parapet, wallFrame, pane, rib, windows, tube, sheet, lathe, letters, flagpole, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { min, max, abs, sin, cos, PI, round, sqrt, floor, hypot } = Math;
const builder = (seed, o = {}) => createHeritageBuilder({ seed, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 }, ...o });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .5, ...o });
// Ground heights at local points, relative to the anchor.
const ground = (lat, lon, ry, town) => pts => {
  const [X, Z] = latLonToXZ(lat, lon), H = groundAt([[0, 0], ...pts].map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; }), town);
  return H.slice(1).map(h => h - H[0]);
};
const row = (x0, x1, z, n = 8) => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, z]);
const front = (x0, x1, z) => wallFrame([x1, z], [x0, z]), back = (x0, x1, z) => wallFrame([x0, z], [x1, z]);
const right = (x, z0, z1) => wallFrame([x, z0], [x, z1]), left = (x, z0, z1) => wallFrame([x, z1], [x, z0]);
// Paving from a wall (y0 at z0) down or up to the ground at z1.
const apron = (b, at, x0, x1, z0, z1, y0, hex, n = 8) => {
  const g = at(row(x0, x1, z1, n));
  sheet(b, (u, v) => { const i = min(n - 1, floor(u * n)), t = u * n - i; return [x0 + (x1 - x0) * u, y0 + ((g[i] * (1 - t) + g[i + 1] * t) + .05 - y0) * v, z0 + (z1 - z0) * v]; }, n, 2, hex);
};
// Building part with a parapet round its roof. win: options for windows() by side, f front, b back, l left, r right.
const block = (b, x0, x1, z0, z1, y0, y1, wall, { roof = '#8d918f', par = .8, cope = wall, win = {}, all, t = .35 } = {}) => {
  const P = rect(x0, x1, z0, z1);
  prism(b, P, y0, y1, wall, { roofHex: roof, bottom: y0 > .5 });
  if (par) parapet(b, P, y1, par, wall, { copeHex: cope, t });
  const E = { f: [[x1, z1], [x0, z1]], b: [[x0, z0], [x1, z0]], r: [[x1, z0], [x1, z1]], l: [[x0, z1], [x0, z0]] };
  for (const k of 'fbrl') { const o = win[k] ?? all; if (o) windows(b, ...E[k], o); }
};
const unit = (b, x, z, y, w = 4, d = 2.6, h = 1.7) => { box(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, '#a3a8a8'); for (let k = 0; k < 4; k++) pane(b, front(x - w / 2, x + w / 2, z + d / 2), .25, w - .25, y + .3 + k * .32, y + .42 + k * .32, .03, '#5f6566'); };
// Flat canopy on posts.
const canopy = (b, x0, x1, z0, z1, y, hex, { t = .45, foot = 0, step = 6, roofHex = hex, posts = '#c9ccca', both = false } = {}) => {
  box(b, x0, x1, y - t, y, z0, z1, hex, { bottom: true, roofHex });
  const n = max(1, round((x1 - x0 - .8) / step)); for (let i = 0; i <= n; i++) for (const z of both ? [z0 + .4, z1 - .4] : [z1 - .4]) { const x = x0 + .4 + (x1 - x0 - .8) * i / n; box(b, x - .13, x + .13, foot - 5, y - t, z - .13, z + .13, posts); }
};
// Shop front of a rest area: glazed doors, a band of lit shop signs, counters outside.
const SIGN = ['#b5533f', '#d0a24a', '#4f7f6a', '#476f93', '#c77a3d', '#7a5c48', '#d9d2c0'];
const shops = (b, x0, x1, z, F, { bay = 4.4, door = 2.9, band = .8, stalls = true, frame = '#4c5154', seed = 0 } = {}) => {
  const f = front(x0, x1, z), n = max(1, round(f.L / bay)), w = f.L / n;
  for (let i = 0; i < n; i++) {
    const u = i * w, k = (i * 5 + seed) % 7;
    pane(b, f, u + .12, u + w - .12, F + .05, F + door, .06, k % 3 ? '#5d747b' : '#d9c79a', k % 3 ? GLASS : LIT);
    pane(b, f, u + .1, u + w - .1, F + door + .12, F + door + band, .12, SIGN[k], LIT); pane(b, f, u + w * .22, u + w * .78, F + door + .32, F + door + band - .2, .14, k === 6 ? '#5b5147' : '#ece6d6', LIT);
    for (const q of [0, w / 2]) rib(b, f, u + q - .05, u + q + .05, F, F + door + .1, 0, .16, frame, { under: false });
    if (stalls && i % 2 === seed % 2) { const c = x1 - u - w / 2; box(b, c - w * .36, c + w * .36, F - 1, F + 1.02, z + .5, z + 1.45, ['#c9bda6', '#9c5a45', '#5f7b6b'][i % 3]); pane(b, front(c - w * .36, c + w * .36, z + 1.45), .1, w * .72 - .1, F + .55, F + .98, .02, '#e3d6b4', LIT); }
  }
  rib(b, f, 0, f.L, F + door + band, F + door + band + .14, 0, .3, frame, { ends: false });
};
const table = (b, x, z, y, hex) => { tube(b, [[x, y, z], [x, y + 2.5, z]], .04, '#d8d8d2', { sides: 4 }); lathe(b, x, z, [[1.5, y + 2], [.02, y + 2.6]], hex, { sides: 8, smooth: false }); lathe(b, x, z, [[.02, y + 2.55], [1.46, y + 1.98]], hex, { sides: 8, smooth: false }); lathe(b, x, z, [[.6, y + .68], [.6, y + .74], [.02, y + .74]], '#8f6a48', { sides: 8 }); for (const s of [-1, 1]) box(b, x + s * 1.05 - .2, x + s * 1.05 + .2, y, y + .43, z - .5, z + .5, '#7d5b3e'); };
const trees = (b, at, T, scale = 1) => { const Y = at(T); T.forEach(([x, z], k) => (k % 3 === 1 ? addZelkovaTree : addKoreanPine)(b, { x, z, y: Y[k] - .1, scale: scale * (1 + k % 3 * .1), seed: k + 3, detail: 'low' })); };
// windows() on the edges of an outline that pass a test.
const windowsOn = (b, P, o, ok) => { const Q = outward(P); Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; if (hypot(q[0] - p[0], q[1] - p[1]) > 3.5 && ok(p, q)) windows(b, p, q, o); }); };
const place = (o) => ({ ...o, at: ground(o.lat, o.lon, o.ry, o.town ?? true) });
const SAT = 'Position, heading, outline, roof parts and roof colours compared with satellite imagery. ';

// ---- National Marine Biodiversity Institute: a white faceted ring lifted over glass, roof falling from an inner edge to a rounded rim.
sites['aqua-seocheon-mabik'] = async () => {
  const b = builder(101), S = place({ lat: 36.018175, lon: 126.669922, ry: 0 }), { at } = S;
  const white = '#dddcd5', pale = '#c9cac5', dark = '#39444a', glass = '#3f6f9e', deep = '#2f5a88', skin = '#b3b6b7', line = '#9da0a1', hole = '#24282b';
  // Rounded corners of the rim, clockwise seen from above: west point, north, north east prow, south, notch. K the wall line under the overhang, G the ground floor, J the light court.
  const C = [[-51.5, 24.5, 5], [1.5, -36.5, 4], [46.5, -40, 5], [12, 40.5, 6.5], [-6, 21.5, 3]], K = [[-44, 21, 4], [2.6, -31.5, 3], [41, -35.5, 4], [11, 35, 5], [-5, 18.6, 2.4]], G = [[-36, 18.5], [3, -28.5], [37, -31.5], [10.4, 30.5], [-3.6, 15.6]], J = [[-18, 12], [-1.5, -11.5], [16, -12.5], [7, 16.5], [-4, 13]], hi = [25, 26.5, 27.5, 24.5, 24.5];
  const n = 5, mix = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t), round5 = C => C.map(([x, z, r], i) => { const a = C[(i + n - 1) % n], c = C[(i + 1) % n], la = hypot(a[0] - x, a[1] - z), lc = hypot(c[0] - x, c[1] - z), p = [x + (a[0] - x) * r / la, z + (a[1] - z) * r / la], q = [x + (c[0] - x) * r / lc, z + (c[1] - z) * r / lc];
    return Array.from({ length: 6 }, (_, k) => { const t = k / 5, s = 1 - t; return [s * s * p[0] + 2 * s * t * x + t * t * q[0], s * s * p[1] + 2 * s * t * z + t * t * q[1]]; }); });
  const O = round5(C), Lw = round5(K);
  // Rim h and lower edge b of the metal skin along each side: high round the prow, a diagonal step down on the east side.
  const step = (t, P) => { let k = 0; while (k < P.length - 2 && P[k + 1][0] < t) k++; const [a, A] = P[k], [c, B] = P[k + 1]; return A + (B - A) * max(0, min(1, (t - a) / (c - a))); };
  const rim = [[[0, 20], [1, 23]], [[0, 23], [1, 25]], [[0, 25], [.55, 25], [1, 18.5]], [[0, 18.5], [1, 20]], [[0, 20], [1, 20]]], low = [[[0, 9.5], [1, 11]], [[0, 11], [.45, 11], [.6, 16], [1, 16]], [[0, 16], [.34, 16], [.44, 11.2], [1, 10.8]], [[0, 10.8], [1, 9.5]], [[0, 9.5], [1, 9.5]]];
  const R = []; for (let c = 0; c < n; c++) { const d = (c + 1) % n, h0 = rim[c][0][1], b0 = low[c][0][1]; O[c].forEach((o, k) => { if (k < 5) R.push({ o, l: Lw[c][k], j: J[c], hi: hi[c], h: h0, b: b0 }); }); const p = O[c][5], q = O[d][0], L = hypot(q[0] - p[0], q[1] - p[1]), T = [...new Set([0, ...Array.from({ length: max(1, round(L / 8)) }, (_, i, N = max(1, round(L / 8))) => i / N), ...low[c].map(v => v[0]).filter(t => t < 1)])].sort((a, c) => a - c); for (const t of T) R.push({ o: mix(p, q, t), l: mix(Lw[c][5], Lw[d][0], t), j: mix(J[c], J[d], t), hi: hi[c] + (hi[d] - hi[c]) * t, h: step(t, rim[c]), b: step(t, low[c]), side: c, t }); }
  const V = ([x, z], y) => [x, y, z], W0 = 4.3, W1 = 6.5;
  R.forEach((p, i) => { const q = R[(i + 1) % R.length], mp = mix(p.l, p.o, .82), mq = mix(q.l, q.o, .82), ep = mix(p.l, p.o, .62), eq = mix(q.l, q.o, .62), L = hypot(p.o[0] - q.o[0], p.o[1] - q.o[1]);
    b.pushQuad(WALL, V(p.o, p.h), V(p.j, p.hi), V(q.j, q.hi), V(q.o, q.h), white); // roof
    b.pushQuad(WALL, V(mq, q.b), V(mp, p.b), V(p.o, p.h), V(q.o, q.h), skin); // metal skin
    b.pushQuad(WALL, V(mq, q.b), V(q.l, q.b), V(p.l, p.b), V(mp, p.b), '#6f7274'); // soffit
    b.pushQuad(GLASS, V(q.l, W1), V(p.l, W1), V(p.l, p.b), V(q.l, q.b), i % 3 ? glass : deep);
    b.pushQuad(WALL, V(eq, W0), V(ep, W0), V(ep, W1), V(eq, W1), white); b.pushQuad(WALL, V(ep, W1), V(p.l, W1), V(q.l, W1), V(eq, W1), pale);
    // joints of the metal panels, mullions of the glass
    const at2 = (t, k, d) => { const lo = mix(mp, mq, t), up = mix(p.o, q.o, t), y0 = p.b + (q.b - p.b) * t, y1 = p.h + (q.h - p.h) * t, nx = (q.o[1] - p.o[1]) / L, nz = -(q.o[0] - p.o[0]) / L; return [lo[0] + (up[0] - lo[0]) * k + nx * d, y0 + (y1 - y0) * k, lo[1] + (up[1] - lo[1]) * k + nz * d]; }, quad = (t0, t1, k0, k1, hex, d) => b.pushQuad(WALL, at2(t1, k0, d), at2(t0, k0, d), at2(t0, k1, d), at2(t1, k1, d), hex);
    for (const k of [.33, .66]) quad(0, 1, k - .0025, k + .0025, line, .03); if (L > 3) for (let u = 0; u < .95; u += 4 / L) quad(u, min(1, u + .06 / L), 0, 1, line, .03);
    if (L > 3) { const f = wallFrame(p.l, q.l), m = round(f.L / 2.6); for (let k = 0; k < m; k++) { const t = k / m, y = p.b + (q.b - p.b) * t; pane(b, f, t * f.L, t * f.L + .09, W1, y, .05, '#9fb4c6'); } }
    // round windows in drifting clusters
    if (p.side != null || i % 6 < 5) { const east = p.side === 2, prow = p.side == null && p.h === 25 && p.b === 16, H0 = (p.h - p.b + q.h - q.b) / 2, rows = floor((H0 - 1.6) / 1.35); if (!(east || prow || p.side === 1 || p.side === 0 && i % 2)) return;
      for (let u = .7; u < L - .3; u += 1.45) for (let r = 0; r < rows; r++) { const T = east ? p.t * 88 + u : i * 3 + u, D = sin(T * .21 + r * .55) + .7 * sin(T * .083 - r * .3 + 1); if (!prow && (D < (east ? .53 : 1.2) || b.rng() < .1)) continue; if (prow && b.rng() < .35) continue; const rad = prow ? .34 : .2 + .2 * b.rng() + (D > 1.35 ? .1 : 0), c = at2(u / L, (1 + r * 1.35) / H0, .05), e = at2(min(1, u / L + .01), (1 + r * 1.35) / H0, .05), g = hypot(e[0] - c[0], e[2] - c[2]) || 1, dx = (e[0] - c[0]) / g, dz = (e[2] - c[2]) / g, P = a => [c[0] - dx * rad * cos(a), c[1] + rad * sin(a), c[2] - dz * rad * cos(a)], Q = [0, 1, 2, 3, 4, 5].map(k => P(k * PI / 3)); b.pushQuad(GLASS, Q[0], Q[1], Q[2], Q[3], hole); b.pushQuad(GLASS, Q[0], Q[3], Q[4], Q[5], hole); } }
  });
  flat(b, R.map(r => mix(r.l, r.o, .62)), W0, '#b5b4ad', { up: false });
  // Light court: a glass roof with white trusses.
  prism(b, J, 21.5, 24.3, glass, { bucket: GLASS }); { const Q = outward(J); Q.forEach((p, i) => { const q = Q[(i + 1) % 5], f = wallFrame(q, p); void f; b.pushQuad(WALL, V(p, 24.3), V(q, 24.3), V(q, hi[J.indexOf(q)]), V(p, hi[J.indexOf(p)]), '#a5abad'); }); for (let i = 1; i < 6; i++) { const t = i / 6; tube(b, [[J[0][0] + (J[1][0] - J[0][0]) * t, 24.4, J[0][1] + (J[1][1] - J[0][1]) * t], [J[4][0] + (J[3][0] - J[4][0]) * t + 4 * t, 24.4, J[4][1] + (J[3][1] - J[4][1]) * t - 14 * t]], .12, '#cfd4d5', { sides: 3 }); } }
  // Ground floor under the white terrace band: blue glass, on the east side a white wall with the visitors' entrance towards the south.
  { const Q = outward(G); prism(b, Q, -4, W0, glass, { bucket: GLASS, top: false }); Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length], f = wallFrame(p, q); if (f.L < 3) return; pane(b, f, 0, f.L, -4, .35, .05, '#8b8a84'); for (let u = 0; u < f.L; u += 3.4) pane(b, f, u, u + .1, .3, W0, .06, '#9fb4c6'); if (p[0] === 37) { pane(b, f, f.L * .52, f.L, .2, W0, .1, white); pane(b, f, f.L * .6, f.L * .6 + 6, .2, 3.6, .14, '#2b3a48', GLASS); pane(b, f, f.L * .6 + 1.6, f.L * .6 + 4.4, .2, 2.9, .17, '#d8caa0', LIT); } else for (let u = 5; u < f.L - 4; u += 17) pane(b, f, u, u + 2.4, .4, 3.6, .07, '#d8caa0', LIT); }); }
  { const a = R.find(r => r.side === 2 && r.t === 0), c = R.find(r => r.side === 3 && r.t === 0) || R[0], S0 = O[3][0], p = mix(a.l, a.o, .62), q = mix(Lw[3][0], S0, .62), L = hypot(q[0] - p[0], q[1] - p[1]), d = [(p[0] - q[0]) / L, (p[1] - q[1]) / L], m = mix(p, q, .66); void c; letters(b, '씨큐리움', { x: m[0] - d[1] * .05, y: W0 + .35, z: m[1] + d[0] * .05, h: 1.6, hex: '#34424e', depth: .03, weight: .14, dir: d }); }
  // Entrance in the notch: dark curved steps of canopy under the white facet.
  for (let k = 0; k < 4; k++) { const P = ellipse(-6 - k * 1.5, 32 - k * .3, 11.5 - k * 2.1, 5.2 - k * 1.0, 14).map(([x, z]) => { const dx = x + 6 + k * 1.5, dz = z - 32 + k * .3; return [-6 - k * 1.5 + dx * .72 - dz * .69, 32 - k * .3 + dx * .69 + dz * .72]; }); prism(b, P, 4.2 + k * .75, 4.75 + k * .75, k % 2 ? '#5d6568' : dark, { bottom: true, roofHex: '#4a5256' }); }
  for (const [x, z] of [[-13.5, 27.5], [-8.5, 35], [-2.5, 40]]) lathe(b, x, z, [[.4, -4], [.4, 4.3]], '#d5d5cf', { sides: 10 });
  letters(b, '국립해양생물자원관', { x: -26, y: 4.75, z: 22.6, h: 1.25, hex: '#4f6d80', depth: .03, dir: [.998, -.06] });
  await finishSite(b, { ...S, id: 'aqua-seocheon-mabik', name: '서천 국립해양생물자원관', en: 'National Marine Biodiversity Institute of Korea', gu: '충남 서천군', enGu: 'Seocheon, Chungnam',
    footprint: [[-53, 27], [-53, 21], [0, -38], [46, -42], [50, -36], [15, 42], [3, 43], [-14, 34], [-20, 27]], coll: [{ pts: [[-44, 21], [2, -30], [40, -34], [11, 34], [-3, 17]], h: 21 }],
    notes: SAT + 'The exhibition building (Seaqurium) of the institute. Moved about 950 m to the mapped outline of 4,498 m2 on the campus, because the old point stood in open land. The roof of white folded planes round a dark light court, the rounded rim, the pointed west end and the notch on the plaza side follow the imagery; its foot follows the mapped outline, the roof in the picture lies about 16 m further east because the picture was taken at a slant. Front compared with a public photograph (https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=354bd8fe-84c0-4834-8168-d0fd9e77d649), which shows the long east side and the prow: silver metal panels with drifting clusters of round windows, a lower edge that steps up in a diagonal towards the prow, blue glass set back under it, a white terrace band and a white entrance wall; a second one shows the glass roof with steel trusses inside. The other sides repeat this. Heights (rim 18 to 25 m), the exact place of each round window, the canopy on the plaza side and the lettering are estimates. The office wing and the smaller buildings beside it stay as mapped buildings.' });
};

// ---- Manghyang rest area (towards Busan): an oval white dome in a curved hall between two straight wings.
sites['rest-manghyang'] = async () => {
  const b = builder(102), S = place({ lat: 36.855394, lon: 127.18077, ry: 1.1343 }), { at } = S, F = max(...at(row(-62, 62, 24))) + .15, D = F - 9;
  const wall = '#c9c6bb', grey = '#8a9494', cream = '#ddd0a0', green = '#3f8a66', glass = '#5b727a', frame = '#d5d5cd', white = '#dfdfda';
  const W = { style: 'ribbon', y0: F, floors: 1, fh: 4.6, bay: 2.8, sill: 1.4, glass, frame };
  block(b, -34, 47, -23, -13, D, F + 6.2, wall, { roof: grey, all: { ...W, floors: 1, fh: 5.6 } });
  block(b, -62, -21, 0, 21, D, F + 6, wall, { roof: grey, all: W }); block(b, 40, 62, 7, 21, D, F + 6, wall, { roof: grey, all: W });
  // Curved hall behind the dome.
  const arc = Array.from({ length: 15 }, (_, i) => { const t = i / 14 * PI / 2; return [12 + 30 * sin(t), 8 - 21 * cos(t)]; }), P = [[-24, 21], [-24, 1], [-15, 0], [-20, -9], [-14, -12.8], ...arc, [40.5, 21]];
  prism(b, P, D, F + 7.2, wall, { roofHex: '#879090' }); parapet(b, P, F + 7.2, .7, '#c3c1b7');
  for (let i = 3; i < 14; i++) { const f = wallFrame(arc[i], arc[i + 1]); pane(b, f, .1, f.L - .1, F + .6, F + 5.4, .06, glass, i % 3 ? GLASS : LIT); const [p, q] = [arc[i], arc[i + 1]]; b.pushQuad(WALL, [p[0] * 1.0 + .9, F + 7.95, p[1] - .9], [q[0] + .9, F + 7.95, q[1] - .9], [q[0] - 1, F + 8, q[1] + .8], [p[0] - 1, F + 8, p[1] + .8].map(v => v), green); b.pushQuad(WALL, [p[0] - 1, F + 8, p[1] + .8], [q[0] - 1, F + 8, q[1] + .8], [q[0] + .9, F + 7.95, q[1] - .9], [p[0] + .9, F + 7.95, p[1] - .9], green); }
  // White oval dome on its ring.
  const cx = -3, cz = 10.5; lathe(b, cx, cz, [[1.16, F + 7], [1.16, F + 9], [1.02, F + 9], [1.02, F + 8.6]], '#cfcdc4', { sides: 40, sx: 21.5, sz: 10.6, smooth: false });
  lathe(b, cx, cz, [[1.0, F + 8.6], [.97, F + 10.2], [.88, F + 11.9], [.72, F + 13.3], [.5, F + 14.3], [.26, F + 14.85], [.01, F + 15]], white, { sides: 40, sx: 21.2, sz: 10.4 });
  for (const s of [-.62, -.3, 0, .3]) tube(b, Array.from({ length: 13 }, (_, i) => { const a = -PI / 2 + i / 12 * PI, k = sqrt(1 - s * s); const r = hypot(s, sin(a) * k), y = 6.4 * sqrt(max(0, 1 - r * r)); return [cx + s * 21.3, F + 8.65 + y, cz + sin(a) * k * 10.5]; }), .09, '#c3c5c2', { sides: 4 });
  tube(b, Array.from({ length: 13 }, (_, i) => { const a = -PI / 2 + i / 12 * PI, s = .63, k = sqrt(1 - s * s), r = hypot(s, sin(a) * k); return [cx + s * 21.3, F + 8.75 + 6.4 * sqrt(max(0, 1 - r * r)), cz + sin(a) * k * 10.5]; }), .3, '#8d9292', { sides: 5 });
  // Front: shops, glass hall under the dome, cream canopy, green awning.
  shops(b, -62, -23, 21, F); shops(b, 9, 62, 21, F, { seed: 2 });
  { const f = front(-22, 8, 21.05); pane(b, f, 0, f.L, F, F + 6.9, .1, glass, GLASS); for (let u = 0; u <= f.L; u += 2.5) rib(b, f, max(0, u - .07), u + .07, F, F + 7, .1, .4, frame, { under: false }); for (const y of [3, 5]) rib(b, f, 0, f.L, F + y, F + y + .12, .1, .3, frame, { ends: false }); pane(b, f, 9, 21, F + .1, F + 2.9, .16, '#dfcf9f', LIT); }
  canopy(b, -66, -14.5, 21.2, 25.8, F + 4.9, cream, { foot: F, t: .7 }); canopy(b, 8, 64, 21.2, 25.8, F + 4.9, cream, { foot: F, t: .7 });
  sheet(b, (u, v) => [-14.5 + 22.5 * u, F + 6.7 - 1.7 * v, 21.2 + 7.6 * v], 9, 1, '#5e6f74', { bucket: GLASS, thick: .08, underHex: '#71858b' }); for (let i = 0; i <= 9; i++) tube(b, [[-14.5 + 2.5 * i, F + 6.8, 21.2], [-14.5 + 2.5 * i, F + 5.1, 28.8]], .1, frame, { sides: 4 }); for (const x of [-14.3, -7, .5, 7.8]) box(b, x - .13, x + .13, F - 5, F + 5, 28.4, 28.7, frame);
  sheet(b, (u, v) => [-30 + 82 * u, F + 4.1 - .7 * v, 29 + 4.2 * v], 41, 1, (u) => green, { thick: .06, underHex: '#74a78d' }); for (let i = 0; i <= 20; i++) { const x = -29.8 + i * 4.08; tube(b, [[x, F - 5, 32.6], [x, F + 3.45, 32.6]], .07, '#d5d8d4', { sides: 4 }); tube(b, [[x, F + 4.16, 29], [x, F + 3.46, 33.2]], .06, '#d9e2db', { sides: 3 }); }
  // Square gate frame with an open centre.
  { const y = F + 5.6, q = [[-51, -31, 26, 28], [-51, -31, 32, 34.4], [-51, -47.4, 28, 32], [-35, -31, 28, 32]]; for (const [x0, x1, z0, z1] of q) box(b, x0, x1, y - 1.1, y, z0, z1, '#ddd3b2', { bottom: true }); for (const x of [-50.4, -31.6]) for (const z of [26.6, 33.8]) box(b, x - .4, x + .4, F - 5, y - 1.1, z - .4, z + .4, '#d3c9a8'); letters(b, '망향휴게소', { x: -41, y, z: 33.9, h: 1.9, bucket: LIT, hex: '#a4483a', depth: .25 }); box(b, -47, -35, F - .4, F + .5, 28.6, 31.4, '#6f8a52'); }
  box(b, 10, 18, F + 6, F + 8.6, 22, 27.6, '#5c6b70', { bucket: GLASS, bottom: true }); // stair tower glass
  unit(b, 13, -20.5, F + 6.2, 12, 4, 1.8); for (const [x, z] of [[-45, 6], [-33, 13], [30, 0], [-6, -18], [50, 14]]) unit(b, x, z, F + (x === 30 ? 7.2 : 6)); box(b, -45, -40, F + 6, F + 9, 6, 14, '#b9bcb8');
  apron(b, at, -66, 64, 21, 36, F, '#a7a296', 10); for (const x of [-10, -3, 4]) table(b, x, 31 + 3.4, F - .1, '#c9574a');
  await finishSite(b, { ...S, id: 'rest-manghyang', name: '망향휴게소', en: 'Manghyang Rest Area', gu: '충남 천안시', enGu: 'Cheonan, Chungnam', footprint: [[-67, -2], [-36, -2], [-36, -25], [49, -25], [49, -4], [65, 5], [65, 36], [-67, 36]],
    coll: [[-62, -24, 0, 21, F + 6.5], [-34, 47, -23, -13, F + 6.8], [-24, 40, -12, 21, F + 7.8], [40, 62, 7, 21, F + 6.5]],
    notes: SAT + 'Busan-bound rest area. Moved about 110 m from the slip road onto the two mapped buildings (2,284 and 900 m2). The white oval dome on a ring, the curved hall with a green rim, both straight wings, the rear range, the cream front canopy, the green awning and the square entrance frame follow the imagery. A central covered hall with toilets grouped in the middle is documented for the competition scheme (https://koreascience.kr/article/JAKO200574553483291.pdf). All heights, wall materials, windows, shop fronts and the lettering are estimates. No brands or logos.' });
};

// ---- Cheonan Samgeori rest area (towards Seoul): long red roofs in two steps, an oval roof light.
sites['rest-cheonan-samgeori'] = async () => {
  const b = builder(103), S = place({ lat: 36.787508, lon: 127.173701, ry: -1.1532 }), { at } = S, F = max(...at(row(-86, 34, 14))) + .15, D = F - 9;
  const red = '#94503f', deep = '#71392f', wall = '#cdc5b4', white = '#dcdbd3', blue = '#3b63a4', green = '#3f8a68', glass = '#5a7078';
  const W = { style: 'ribbon', y0: F, floors: 2, fh: 4, bay: 2.8, sill: 1.2, glass, frame: white };
  // Main hall, its roof tilted a little to the front, with a white edge.
  prism(b, rect(-36, 34.5, -8.5, 6), D, F + 8.6, wall, { top: false });
  sheet(b, (u, v) => [-36.6 + 71.8 * u, F + 9.6 - 1 * v, -9 + 15.6 * v], 24, 1, red, { thick: .5, underHex: white }); for (let i = 0; i <= 24; i++) { const x = -36.4 + i * 2.97; tube(b, [[x, F + 9.65, -8.9], [x, F + 8.66, 6.5]], .07, '#a5604f', { sides: 3 }); }
  windows(b, [34.5, -8.5], [34.5, 6], W); windows(b, [-36, 6], [-36, -8.5], { ...W, y0: F + 4, floors: 1 }); windows(b, [-36, -8.5], [34.5, -8.5], { ...W, y0: F + 3.6, floors: 1 });
  { const f = front(-36, 34.5, 6); pane(b, f, 0, f.L, F + 5.7, F + 7.9, .06, glass, GLASS); for (let u = 0; u < f.L; u += 2.35) { rib(b, f, u, u + .12, F + 5.6, F + 8, 0, .2, white, { under: false }); if (b.rng() < .4) pane(b, f, u + .14, u + 2.33, F + 5.7, F + 7.9, .08, '#d8c89c', LIT); } }
  // Lower front range under one long dark red roof with a pale fascia.
  prism(b, rect(-87, 20, 5.9, 10), D, F + 4.6, wall, { top: false }); shops(b, -86.5, -38, 10, F, { seed: 1 }); shops(b, -36, 19.5, 10, F, { seed: 3 });
  sheet(b, (u, v) => [-88 + 108 * u, F + 5.7 - .8 * v, 5.9 + 6.8 * v], 36, 1, deep, { thick: .3, underHex: '#cfc8b8' }); box(b, -88, 20.2, F + 4.35, F + 5, 12.5, 12.9, white, { bottom: true }); for (let i = 0; i <= 18; i++) { const x = -87.4 + i * 5.95; box(b, x - .14, x + .14, F - 5, F + 4.5, 12.1, 12.4, '#b8b4a8'); }
  for (let i = 0; i <= 36; i++) { const x = -87.8 + i * 2.99; tube(b, [[x, F + 5.74, 6], [x, F + 4.95, 12.6]], .05, '#7f463b', { sides: 3 }); }
  // South end: a pale terrace block with the entrance sign.
  block(b, 20, 34.5, 6, 13, D, F + 5, '#c8bfab', { roof: '#aaa08d', par: .9 }); shops(b, 20.5, 34, 13, F, { stalls: false, seed: 4 });
  box(b, -21, 1, F + 5, F + 7.4, 11.4, 11.9, white, { bottom: true }); letters(b, '천안삼거리휴게소', { x: -10, y: F + 5.4, z: 11.9, h: 1.55, bucket: LIT, hex: '#3f5a86', depth: .2 });
  // Oval roof light on a white ring, and the tilted box light.
  lathe(b, 19.5, 1.9, [[1, F + 8.4], [1, F + 10.6], [.8, F + 10.6], [.78, F + 10]], white, { sides: 28, sx: 6.2, sz: 4.2, smooth: false }); lathe(b, 19.5, 1.9, [[.8, F + 10], [.55, F + 10.7], [.01, F + 11]], '#547078', { sides: 28, sx: 6.2, sz: 4.2, bucket: GLASS });
  { const P = [[-34, -4], [-24.5, -6], [-22, -.5], [-31.5, 2.2]]; prism(b, P, F + 8.4, F + 10.4, '#5c6462', { roofHex: '#4f6167' }); }
  // North wing: white frame round a green glass roof.
  block(b, -87, -56, -11, 5.9, D, F + 6.4, white, { roof: green, par: 1.2, t: 1.8, win: { l: W, b: { ...W, floors: 1 } } }); for (let i = 0; i < 12; i++) box(b, -84.4 + i * 2.2, -83.2 + i * 2.2, F + 6.4, F + 6.9, -8.6, 3.4, '#4f9a78');
  prism(b, rect(-56, -36, 0, 6), D, F + 5, wall, { roofHex: deep });
  // Sheds behind: grey, blue and the solar rack.
  sheet(b, (u, v) => [-52 + 14 * u, F + 5.4 - .6 * v, -20 + 18.4 * v], 7, 1, '#b3b5ae', { thick: .3 }); prism(b, rect(-51.6, -38.4, -19.7, -1.9), D, F + 4.7, '#b9b6aa', { top: false });
  for (const [x0, x1, z0, z1, h, c] of [[-86, -61, -21, -11.2, 3.8, blue], [-37, -25, -21, -9, 4, blue], [-25, 27, -20.4, -16.2, 3.2, blue]]) { prism(b, rect(x0 + .4, x1 - .4, z0 + .3, z1), D, F + h - .4, '#aeb0aa', { top: false }); sheet(b, (u, v) => [x0 + (x1 - x0) * u, F + h - .5 + .7 * v, z0 + (z1 - z0) * v], round((x1 - x0) / 2), 1, c, { thick: .2 }); }
  block(b, -25, -13.5, -16, -8.6, D, F + 6.2, white, { roof: green, t: 1 }); block(b, -12, -2.5, -16, -8.6, D, F + 6.6, '#d6c6b4', { roof: green, t: 1 }); block(b, 22.5, 34.5, -13.5, -8.6, D, F + 6, white, { roof: '#9aa09c' });
  for (let i = 0; i < 9; i++) { const x = .2 + i * 2.35; b.pushQuad(GLASS, [x, F + 5.5, -7.6], [x + 2.1, F + 5.5, -7.6], [x + 2.1, F + 6.6, -16.2], [x, F + 6.6, -16.2], '#3f4f63'); b.pushQuad(WALL, [x, F + 6.55, -16.2], [x + 2.1, F + 6.55, -16.2], [x + 2.1, F + 5.45, -7.6], [x, F + 5.45, -7.6], '#a9adae'); if (i % 2 === 0) for (const z of [-15.8, -9]) tube(b, [[x + 1, F - 6, z], [x + 1, F + 5.8, z]], .1, '#a9adae', { sides: 4 }); }
  apron(b, at, -88, 35, 10, 20, F, '#a7a296', 12); for (const x of [-46, -25, 7, 27]) table(b, x, 15.5, F - .05, ['#c9574a', '#d9cdb2'][abs(x) % 2]);
  await finishSite(b, { ...S, id: 'rest-cheonan-samgeori', name: '천안삼거리휴게소', en: 'Cheonan Samgeori Rest Area', gu: '충남 천안시', enGu: 'Cheonan, Chungnam', footprint: [[-88.6, -21.6], [28, -21], [35.4, -14], [35.4, 19], [-88.6, 19]],
    coll: [[-36, 34.5, -8.5, 10, F + 9.2], [20, 34.5, 10, 13, F + 5.9], [-87, -36, 0, 10, F + 5.4], [-87, -56, -11, 5.9, F + 7.6], [-51.6, -38.4, -19.7, -1.9, F + 5], [-25, -2.5, -16, -8.6, F + 7]],
    notes: SAT + 'Seoul-bound rest area on the Gyeongbu Expressway, on the mapped buildings (1,911, 348 and 254 m2). The red main roof with an oval roof light, the long darker red front roof with its pale edge, the white framed north wing with green glazing, the blue and grey sheds and the solar rack follow the imagery. Heights, walls, windows, shop fronts, the sign and its place are estimates. No brands or logos.' });
};

// ---- Daecheon rest area (towards Seoul): a white and green hall between plain towers, louvred strip and grey canopy in front.
sites['rest-daecheon'] = async () => {
  const b = builder(104), S = place({ lat: 36.3744, lon: 126.55825, ry: -1.4075 }), { at } = S, F = max(...at(row(-44, 40, 20))) + .15, D = F - 9;
  const wall = '#cfcabd', white = '#dedcd5', green = '#5f957c', grey = '#74807f', brown = '#8a8570', glass = '#5b727a';
  const W = { style: 'ribbon', y0: F, floors: 2, fh: 3.9, bay: 2.6, sill: 1.2, glass, frame: white };
  // Hall: a ridge parallel to the front, white behind, green to the front.
  prism(b, rect(-32, 11, -15, 6), D, F + 6.6, wall, { top: false });
  sheet(b, (u, v) => [-32 + 43 * u, F + 7.6 + 1.5 * v, -15.4 + 11.8 * v], 14, 1, white, { thick: .3 }); sheet(b, (u, v) => [-32 + 43 * u, F + 9.1 - 2.2 * v, -3.6 + 10 * v], 14, 1, green, { thick: .3 }); for (const x of [-18, -9, 0]) box(b, x - .3, x + .3, F + 7.4, F + 9.5, -11.5, -3.6, '#c3c2ba');
  for (const x of [-32, 11]) { const s = x > 0 ? 1 : -1, a = [[x, F + 6.6, -15], [x, F + 6.6, 6], [x, F + 7, 6], [x, F + 9.1, -3.6], [x, F + 7.6, -15]]; for (let k = 1; k < 4; k++) b.pushTri(WALL, a[0], ...(s > 0 ? [a[k + 1], a[k]] : [a[k], a[k + 1]]), wall); }
  { const f = front(-32, 11, 6); pane(b, f, 0, f.L, F + 4.9, F + 6.5, .05, glass, GLASS); }
  windows(b, [-32, -15], [11, -15], { ...W, floors: 1 });
  // Towers left and in the middle, white block, rear units, brown roofed block.
  block(b, -42, -31.8, -17, 4.5, D, F + 10.2, white, { roof: brown, par: 1.1, all: { ...W, floors: 2 } }); block(b, -47.5, -37, -9, -4.4, D, F + 11.6, '#d3ccbe', { roof: '#a99e8a', par: .5 }); block(b, -50.5, -42, -17.5, -9.5, D, F + 4.4, '#b9bcb8', { roof: '#33507c', par: .3 });
  block(b, 10.5, 19.5, -11, 5.6, D, F + 10.6, white, { roof: brown, par: 1.3, all: { ...W, floors: 2 } }); block(b, 12.5, 19, -17.5, -11, D, F + 6, wall, { roof: '#a7aaa4' });
  block(b, 19.5, 35.5, -17, 5.8, D, F + 8.4, wall, { roof: white, par: .9, cope: '#cbc7ba', all: W }); lathe(b, 24.5, -4.5, [[1.3, F + 8.4], [1.3, F + 8.8], [.02, F + 9]], '#c9c8c0', { sides: 14 });
  block(b, 35.5, 52.8, -16, -.4, D, F + 5.4, wall, { roof: '#a9a697', par: .7, all: { ...W, floors: 1 } }); for (let i = 0; i < 4; i++) box(b, 40.5, 48.5, F + 5.4, F + 7, -14.6 + i * 3.6, -13 + i * 3.6, white); box(b, 36, 38, F + 5.4, F + 6.8, -14.6, -12.6, white); box(b, 38, 40, F + 5.4, F + 6.6, -6.4, -4.4, white);
  block(b, 40.4, 55.5, .8, 11, D, F + 5.8, '#b5b0a3', { roof: '#8d6f5d', par: .9, cope: '#8d9591', all: { ...W, floors: 1 } }); prism(b, rect(35.5, 40.4, .8, 11), D, F + 4, wall, { roofHex: '#7a8a80' });
  // Front: louvred roof strip, grey canopy, shops.
  shops(b, -43, 12, 10.4, F, { seed: 2 }); prism(b, rect(-43.5, 13, 5.9, 10.3), D, F + 4.4, wall, { roofHex: '#b7ab98' }); for (let i = 0; i < 19; i++) { const x = -42.6 + i * 2.95; b.pushQuad(WALL, [x, F + 4.5, 12], [x + 1.9, F + 5.4, 12], [x + 1.9, F + 5.4, 6.6], [x, F + 4.5, 6.6], '#cdbfa9'); b.pushQuad(WALL, [x, F + 4.5, 6.6], [x + 1.9, F + 5.4, 6.6], [x + 1.9, F + 5.4, 12], [x, F + 4.5, 12], '#bcae99'); box(b, x + 1.9, x + 2.1, F + 4.4, F + 5.4, 6.6, 12, '#7f8784'); }
  canopy(b, -35, 7.5, 11.8, 18.4, F + 4.4, grey, { foot: F, roofHex: '#84908f' }); canopy(b, -42.8, -35, 11.8, 17.8, F + 4, '#5a6a68', { foot: F }); 
  canopy(b, 13, 35, 6, 21, F + 6.6, grey, { foot: F, t: .6, roofHex: '#7e8988', step: 7 }); for (const x of [19.4, 23.4, 30]) box(b, x - .12, x + .12, F + 6.6, F + 6.8, 6, 21, '#98a2a0'); shops(b, 13.5, 35, 6.1, F, { seed: 5, door: 3.4 });
  box(b, 14.5, 33.5, F + 6.6, F + 9.2, 19.9, 20.5, white); letters(b, '대천휴게소', { x: 24, y: F + 7, z: 20.5, h: 1.8, bucket: LIT, hex: '#2f6a86', depth: .22 });
  for (const [x, z, y] of [[-37, 0, 10.2], [15, -5, 10.6], [30, 1, 8.4]]) unit(b, x, z, F + y, 3.4, 2.4);
  apron(b, at, -50, 56, 10.3, 27, F, '#a7a296', 10); for (const x of [42, 47, 52]) table(b, x, 15, F, '#d9cdb2');
  trees(b, at, [[-54, -8], [60, 4], [58, -9]]);
  await finishSite(b, { ...S, id: 'rest-daecheon', name: '대천휴게소', en: 'Daecheon Rest Area', gu: '충남 보령시', enGu: 'Boryeong, Chungnam', footprint: [[-52, -19], [54, -18.5], [57.5, 0], [57.5, 13], [36, 22.5], [-44, 22.5], [-52, 10]],
    coll: [[-42, 19.5, -15, 10.3, F + 9], [-50.5, -42, -17.5, -9.5, F + 4.7], [19.5, 35.5, -17, 5.8, F + 9.3], [35.5, 52.8, -16, -.4, F + 6], [40.4, 55.5, .8, 11, F + 6.7]],
    notes: SAT + 'Seoul-bound rest area on the Seohaean Expressway. Moved about 3.4 km south: the old point stood among greenhouses, the pair of service areas lies on both sides of the road at 36.374 N, where the map has a building of 1,951 m2. The white and green main roof, the two towers with parapets, the white block, the louvred strip, grey canopies and rear units follow the imagery. Which direction is meant by the place is not known; the larger, eastern one was chosen. Heights, walls, windows, shop fronts and the sign are estimates. No brands or logos.' });
};

// ---- Seosan rest area (towards Mokpo): long flat roofs with a sawtooth of glass and a round lantern over a blue square hall.
sites['rest-seosan'] = async () => {
  const b = builder(105), S = place({ lat: 36.742715, lon: 126.564968, ry: 1.3627 }), { at } = S, F = max(...at(row(-28, 50, 10))) + .15, D = F - 9;
  const wall = '#c9c2b2', edge = '#dedbd0', roof = '#7f7d6e', blue = '#7f9fc0', glass = '#58707a', drum = '#d9d9d2';
  const W = { style: 'ribbon', y0: F, floors: 2, fh: 3.9, bay: 2.8, sill: 1.1, glass, frame: edge };
  block(b, 13.5, 47.5, -.2, 6.5, D, F + 8.2, wall, { roof, cope: edge, win: { f: { ...W, y0: F + 3.9, floors: 1 }, r: W } }); block(b, 18, 47.5, -13.2, -5, D, F + 9.2, wall, { roof, cope: edge, all: W }); block(b, 9, 18, -10.5, -4.8, D, F + 9.8, wall, { roof, cope: edge, par: 1, all: W });
  block(b, -10, 13.5, -.2, 6, D, F + 6.6, wall, { roof: '#8d8b7a', cope: edge }); block(b, -19.4, 9, -12, -4.4, D, F + 6.4, wall, { roof: '#6f6d5c', cope: edge, win: { b: { ...W, floors: 1 }, l: { ...W, floors: 1 } } }); block(b, 10.5, 14, -20, -10.5, D, F + 6, wall, { roof: '#b3aea0', par: .5 });
  // Glazed sawtooth strip between the two ranges.
  for (let i = 0; i < 18; i++) { const x = -8 + i * 3.08, y = F + (x < 13 ? 6.8 : 8.6), pink = x < 10; b.pushQuad(pink ? WALL : GLASS, [x, y, -.2], [x + 2.6, y + 1.1, -.2], [x + 2.6, y + 1.1, -4.8], [x, y, -4.8], pink ? '#c7a99b' : '#8c9386'); box(b, x + 2.6, x + 2.95, y - .6, y + 1.2, -4.8, -.2, edge); b.pushTri(WALL, [x, y, -.2], [x + 2.6, y, -.2], [x + 2.6, y + 1.1, -.2], edge); b.pushTri(WALL, [x + 2.6, y + 1.1, -4.8], [x + 2.6, y, -4.8], [x, y, -4.8], edge); }
  prism(b, rect(-8, 47.5, -4.9, -.1), D, F + 6.7, wall); prism(b, rect(10, 47.4, -4.9, -.1), F + 6.6, F + 8.55, wall);
  // Blue hall with the lantern.
  block(b, -29, -15, 0, 17, D, F + 6.8, '#cfd0ca', { roof: blue, par: .5, cope: '#a8bccf' }); block(b, -27.5, -19.4, -12, 0, D, F + 5, '#cfd0ca', { roof: blue, par: .4, all: { ...W, floors: 1 } }); prism(b, rect(-15, -10, 0, 6), D, F + 6, wall);
  lathe(b, -21, 6, [[4.7, F + 6.6], [4.7, F + 10.6], [6.1, F + 11], [6.1, F + 11.7], [4.3, F + 11.7], [4.2, F + 11.2]], (k, i) => (k === 0 ? (i % 2 ? '#54717b' : '#5f7d86') : drum), { sides: 32, smooth: false, bucket: k => (k === 0 ? GLASS : WALL) }); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; tube(b, [[-21 + 4.75 * cos(a), F + 6.8, 6 + 4.75 * sin(a)], [-21 + 4.75 * cos(a), F + 10.7, 6 + 4.75 * sin(a)]], .1, drum, { sides: 4 }); }
  lathe(b, -21, 6, [[4.25, F + 11.2], [3, F + 12.1], [.02, F + 12.6]], '#7fa3b0', { sides: 24, bucket: GLASS });
  { const f = front(-29, -15, 17); pane(b, f, .8, f.L - .8, F + .1, F + 5.4, .08, glass, GLASS); for (let i = 0; i <= 6; i++) rib(b, f, .8 + i * 2.05, .95 + i * 2.05, F, F + 5.5, 0, .3, edge, { under: false }); pane(b, f, 4.9, 9, F + .1, F + 2.8, .12, '#dccb9b', LIT); rib(b, f, 0, f.L, F + 5.4, F + 5.8, 0, .4, edge); const g = right(-15, 7, 17); pane(b, g, 1, g.L - 1, F + .3, F + 5, .06, glass, GLASS); const h = left(-29, 0, 17); pane(b, h, 1.5, h.L - 1.5, F + .3, F + 5, .06, glass, GLASS); }
  letters(b, '서산휴게소', { x: -21.8, y: F + 7.3, z: 16.6, h: 1.7, bucket: LIT, hex: '#39618a', depth: .22 });
  // Front: arcade slab, shops, and two pavilions over the tables.
  shops(b, -9.5, 47, 6.55, F, { seed: 1 }); canopy(b, -10, 50, 6.6, 9.8, F + 4.6, '#cfc9ba', { foot: F });
  canopy(b, 33, 49, 15.4, 25, F + 4.2, '#2f8459', { foot: F, both: true }); canopy(b, -8, 9, 15.6, 25, F + 4.2, '#5f7565', { foot: F, both: true });
  for (const x of [35.5, 40.5, 46]) box(b, x - 1.2, x + 1.2, F - 1, F + .75, 18.5, 21, '#8b6a4b'); for (const x of [-5, 1, 6]) box(b, x - 1.2, x + 1.2, F - 1, F + .75, 18.5, 21, '#8b6a4b');
  for (const [x, z] of [[14.5, 14], [21, 19], [27, 14.5]]) table(b, x, z, F - .1, ['#c9574a', '#d9cdb2', '#4d7a68'][x % 3 | 0]);
  // Toilets to the north with open green roof gardens and the covered way across.
  { const T = F - .2; for (const [x0, x1, z0, z1] of [[64, 89, -10, 2.4], [64, 89, 9.6, 20]]) { block(b, x0, x1, z0, z1, D, T + 4.6, wall, { roof: '#55756a', par: 1, cope: edge, all: { ...W, y0: T, floors: 1, fh: 4.4, sill: 2.2 } }); for (let i = 1; i < 4; i++) box(b, x0 + i * 6.2 - .25, x0 + i * 6.2 + .25, T + 4.6, T + 5.5, z0 + .4, z1 - .4, edge); box(b, x0 + .4, x1 - .4, T + 4.6, T + 5.5, (z0 + z1) / 2 - .25, (z0 + z1) / 2 + .25, edge); }
    prism(b, rect(66, 87, 2.4, 9.6), D, T + 4, '#b9b3a4', { roofHex: '#9d9a8c' }); canopy(b, 50, 64, -2, 26, T + 4.4, '#6b7d7c', { foot: T, both: true }); letters(b, '화장실', { x: 76, y: T + 4.7, z: 20.1, h: .8, bucket: LIT, hex: '#5f7f98', depth: .12 }); }
  unit(b, 30, 3, F + 8.2, 4, 2.4); unit(b, 38, -9, F + 9.2, 4, 3); unit(b, -5, -8, F + 6.4, 3.4, 2.4);
  apron(b, at, -29, 50, 6, 27, F, '#a7a090', 10); trees(b, at, [[-36, 14], [-40, 2], [-34, -16]]);
  await finishSite(b, { ...S, id: 'rest-seosan', name: '서산휴게소', en: 'Seosan Rest Area', gu: '충남 서산시', enGu: 'Seosan, Chungnam', footprint: [[-30.5, -14], [8, -21], [50, -15], [90.5, -12], [90.5, 21.5], [50, 27], [-9, 27], [-30.5, 20]],
    coll: [[-29, -15, 0, 17, F + 7.3], [-27.5, 47.5, -13, 6.5, F + 8], [64, 89, -10, 20, F + 5.4]],
    notes: SAT + 'Rest area on the west side of the Seohaean Expressway (traffic towards Mokpo), on the mapped buildings of 1,482 and 656 m2. Moved about 2.1 km west to it, the old point had no service area. The round lantern over the blue square hall, the long flat ranges with a ribbed strip between them, the green canopies and the toilet building with framed green roofs follow the imagery. Heights, walls, windows, shop fronts and lettering are estimates. No brands or logos.' });
};

// ---- Jukam rest area (towards Seoul): a white vault in the middle of a long white front.
sites['rest-jukam'] = async () => {
  const b = builder(106), S = place({ lat: 36.4968, lon: 127.43095, ry: -1.4804 }), { at } = S, F = max(...at(row(-62, 44, 23))) + .15, D = F - 9;
  const wall = '#cbc8bd', white = '#dedcd6', green = '#3d6f57', glass = '#5a717a', edge = '#d3d0c4';
  const W = { style: 'ribbon', y0: F, floors: 2, fh: 3.8, bay: 2.8, sill: 1.1, glass, frame: white };
  block(b, -64.5, -28.5, -1, 16, D, F + 8, wall, { roof: '#cfccc2', cope: edge, win: { l: W, b: W } }); box(b, -63.6, -43.4, F + 8, F + 8.3, -.4, 16, '#4b6b5b');
  for (let i = 0; i < 6; i++) { const x = -62.8 + i * 3.2; b.pushQuad(GLASS, [x, F + 9, 14.5], [x + 2.7, F + 9.7, 14.5], [x + 2.7, F + 9.7, .4], [x, F + 9, .4], '#34424c'); b.pushQuad(WALL, [x, F + 8.95, .4], [x + 2.7, F + 9.65, .4], [x + 2.7, F + 9.65, 14.5], [x, F + 8.95, 14.5], '#9aa09f'); for (const z of [2, 13]) tube(b, [[x + 1.3, F + 8, z], [x + 1.3, F + 9.3, z]], .07, '#a9adae', { sides: 4 }); }
  block(b, -28.5, -15.6, -1, 18, D, F + 9.4, white, { roof: '#d6d4cb', cope: edge, win: { l: { ...W, y0: F + 5.6, floors: 1, fh: 3.4, sill: .6 } } });
  // The vault springs high on the left and sweeps down to the right.
  const vy = u => F + 12.6 - 5.2 * u * u + 1.1 * sin(u * PI), v0 = -15.8, v1 = 4.4;
  sheet(b, (u, v) => [v0 + (v1 - v0) * u, vy(u), -1.6 + 23.4 * v], 18, 1, '#e0dfda', { thick: .5, underHex: '#c9c8c0' }); for (const z of [3, 7.7, 12.4, 17]) tube(b, Array.from({ length: 13 }, (_, i) => [v0 + (v1 - v0) * i / 12, vy(i / 12) + .03, z]), .06, '#c4c5c0', { sides: 3 });
  for (const [z, s] of [[-1, -1], [18, 1]]) for (let i = 0; i < 14; i++) { const a = i / 14, c = (i + 1) / 14, x = v0 + .3 + (v1 - v0 - .6) * a, X = v0 + .3 + (v1 - v0 - .6) * c, f = s > 0 ? front(x, X, z) : back(x, X, z), ya = vy(a) - .45, yc = vy(c) - .45, p = s > 0 ? [[X, D, z], [x, D, z], [x, ya, z], [X, yc, z]] : [[x, D, z], [X, D, z], [X, yc, z], [x, ya, z]]; b.pushQuad(WALL, ...(s > 0 ? [p[1], p[0], p[3], p[2]] : [p[1], p[0], p[3], p[2]]), wall); pane(b, f, .08, f.L - .08, F + (s > 0 ? 4.4 : 1.2), min(ya, yc) - .5, .08, glass, b.rng() < .45 ? LIT : GLASS); }
  for (const [x, u] of [[v0 + .3, 0], [v1 - .3, 1]]) { const f = u ? right(x, -1, 18) : left(x, -1, 18); pane(b, f, 0, f.L, D, vy(u) - .4, 0, wall); }
  box(b, -15.8, 4.4, F + 4.8, F + 5.9, 18, 21.7, white, { bottom: true });
  // Right hall with a green roof inside a broad parapet.
  block(b, 6, 43.5, 7.6, 22, D, F + 7.4, white, { roof: green, par: 1, t: 1.6, win: { r: W, b: { ...W, y0: F + 3.8, floors: 1 } } }); { const f = front(6, 43.5, 22); pane(b, f, .6, f.L - .6, F + 4.6, F + 6.8, .06, glass, GLASS); for (let u = .6; u < f.L; u += 2.27) rib(b, f, u, u + .12, F + 4.5, F + 6.9, 0, .2, edge, { under: false }); } prism(b, rect(4, 6.2, 6, 20), D, F + 5, wall);
  // Rear ranges.
  block(b, -38, -17, -13, -1, D, F + 6.4, wall, { roof: '#cbcac2', all: { ...W, floors: 1 } }); block(b, -17, 5, -12, -1, D, F + 6, wall, { roof: green, cope: edge, all: { ...W, floors: 1 } }); block(b, 13, 21.4, -8, 5, D, F + 5.6, white, { roof: '#d9d8d0', par: .4 }); prism(b, rect(6, 13, -6, 7.6), D, F + 4, wall, { roofHex: '#54806a' }); prism(b, rect(21.4, 44, -7, 7.6), D, F + 3.6, wall, { roofHex: '#b7ae9e' }); sheet(b, (u, v) => [25.5 + 19 * u, F + 4.4 + .8 * v, 2 + 5.4 * v], 8, 1, '#34549a', { thick: .2 });
  block(b, 45.4, 52.4, 1, 15, D, F + 4.6, wall, { roof: white, par: .4 }); canopy(b, 45, 52.4, 21.6, 25, F + 4, white, { foot: F }); prism(b, rect(43.5, 52.4, 15, 19), D, F + 4, wall, { roofHex: '#6f8a80' });
  // Front: one white strip of canopy over the shops.
  shops(b, -64, -16, 16.2, F, { seed: 1 }); prism(b, rect(-28.5, -15.6, 15.9, 16.15), D, F + 4.2, wall); shops(b, -15.4, 4, 18, F, { seed: 4 }); shops(b, 6.4, 43, 22, F, { seed: 6 });
  canopy(b, -65, -15.8, 16, 20.6, F + 4.8, white, { foot: F }); canopy(b, 4.4, 44, 22, 24.4, F + 4.5, white, { foot: F });
  letters(b, '죽암휴게소', { x: -5.6, y: F + 5.9, z: 21.3, h: 1.9, bucket: LIT, hex: '#a5493a', depth: .22 });
  unit(b, -22, 13.5, F + 9.4, 4, 2.4); unit(b, -41, 10, F + 8, 3, 2.4); unit(b, 36, 14, F + 7.4, 4, 2.6);
  apron(b, at, -65, 52, 15, 28, F, '#a7a296', 12); trees(b, at, [[57, 2], [60, 10], [30, -14]]);
  await finishSite(b, { ...S, id: 'rest-jukam', name: '죽암휴게소', en: 'Jukam Rest Area', gu: '충북 청주시', enGu: 'Cheongju, Chungbuk', footprint: [[-66.5, -2], [-39, -14], [6, -14], [45, -9], [54, 0], [54, 26], [-66.5, 26]],
    coll: [[-64.5, -15.6, -1, 16, F + 8.8], [-15.6, 4.2, -1, 18, F + 8.5], [6, 43.5, 7.6, 22, F + 8.3], [-38, 5, -13, -1, F + 6.8], [6, 44, -7, 7.6, F + 4.6], [45.4, 52.4, 1, 15, F + 5]],
    notes: SAT + 'Seoul-bound rest area on the Gyeongbu Expressway in Jukam-ri. Moved about 5.5 km north: the old point stood among houses in Daejeon, the service area lies at 36.497 N on the east side of the road, where the map has a building of 3,254 m2. The district text now says Cheongju. The white vault that sweeps down to one side, the long white front canopy, the dark solar rack on the north hall and the green roof in a broad white parapet follow the imagery. Heights, walls, windows, shop fronts and lettering are estimates. No brands or logos.' });
};

// ---- Dankook University Hospital: comb of ward wings with green roofs behind a square entrance block and a stepped front.
sites['hospital-dankook-cheonan'] = async () => {
  const b = builder(107), S = place({ lat: 36.841832, lon: 127.172551, ry: 2.31 }), { at } = S, g = at([...row(-45, 60, 38), ...row(-48, 54, -46)]), F = max(...at(row(-10, 28, 36))) + .15, D = min(...g) - 3;
  const wall = '#cfc8b8', wall2 = '#beb5a3', green = '#6fae90', brick = '#93584a', glass = '#566b75', white = '#dedbd1';
  const fh = 3.7, H = F + 7 * fh + .8, W = { style: 'ribbon', y0: F + .6, floors: 7, fh, bay: 3.2, sill: 1.05, head: .75, glass, frame: white, lit: .45 };
  const M = [[-48.5, 0], [-48.5, -33], [-37, -33], [-37, -43], [-18, -43], [-18, -18.5], [-13, -18.5], [-13, -55], [12.5, -55], [12.5, -20], [29, -20], [29, -45.5], [54, -45.5], [54, -3], [47, -3], [47, 0]];
  prism(b, M, D, H, wall, { roofHex: green }); parapet(b, M, H, .9, wall, { copeHex: white, t: .4 }); windowsOn(b, M, W, (p, q) => !(p[1] === 0 && q[1] === 0));
  windows(b, [47, 0], [-48.5, 0], { ...W, y0: F + 19.1, floors: 2 });
  // End walls of the wings carry a pale vertical bay.
  for (const [x0, x1, z] of [[-31, -24, -43], [-4, 3.5, -55], [38, 45, -45.5]]) { const f = back(x0, x1, z); rib(b, f, 0, f.L, D, H + .9, 0, .9, white); for (let k = 0; k < 7; k++) pane(b, f, 1, f.L - 1, F + 1.6 + k * fh, F + 3.6 + k * fh, .95, glass, k % 2 ? GLASS : LIT); }
  // Rear bay and link roof between the wings.
  block(b, -45.5, -37, -46.5, -33, D, H - 3.4, wall2, { roof: '#a7b0a3' }); block(b, 15, 29, -28, -20, D, F + 11.5, wall, { roof: '#4c8565', all: { ...W, floors: 3 } });
  // Plant rooms with brick coloured roofs.
  for (const [x0, x1, z0, z1, h, c] of [[-38, -26, -21, -2, 5, brick], [-7.5, 5, -35.5, -3, 5.6, '#8fbf9f'], [35, 53, -30.5, -7, 4.6, brick]]) block(b, x0, x1, z0, z1, H, H + h, wall2, { roof: c, par: .6, cope: white, all: { style: 'punched', y0: H + 1, floors: 1, fh: 3.4, bay: 4.2, gap: 1.6, sill: .9, glass, frame: white, lit: .1 } });
  tube(b, [[-1, H + 5.6, -10], [-1, H + 13, -10]], .16, '#b9bcba', { sides: 5 }); lathe(b, -1, -10, [[1.7, H + 6], [2, H + 7], [.05, H + 6.4]], '#b9bcba', { sides: 12 }); unit(b, -30, -35, H, 5, 3); unit(b, 40, -39, H, 5, 3); unit(b, 6, -47, H, 4, 3);
  // Stepped front to the left, four floors.
  const T = [[-45, 0], [-45, 38], [-38, 38], [-38, 31], [-32, 31], [-32, 25], [-26, 25], [-26, 19], [-20, 19], [-20, 12], [-14, 12], [-14, 0]], HT = F + 15.4, w4 = { ...W, floors: 4, bay: 2.9 };
  prism(b, T, D, HT, wall, { roofHex: green }); parapet(b, T, HT, .9, wall, { copeHex: white }); windowsOn(b, T, w4, (p, q) => !(p[1] === 0 && q[1] === 0)); block(b, -28, -20, 2, 8.5, HT, HT + 3.6, wall2, { roof: brick, par: .5 });
  // Square entrance block, two tall glazed floors under a deep top, dark gravel roof.
  const P = [[-8, 0], [-8, 26.5], [2, 35], [28, 35], [28, 0]], HP = F + 18.4; prism(b, P, D, HP, wall, { roofHex: '#5c5147' }); parapet(b, P, HP, 1, wall, { copeHex: white, t: .5 }); flat(b, [[-7.4, 6], [-4.4, 6], [-4.4, 24], [-7.4, 24]], HP + .05, '#7a6350');
  windowsOn(b, P, { ...W, y0: F + 8.2, floors: 2, fh: 4.4, bay: 3, sill: .9 }, (p, q) => !(p[1] === 0 && q[1] === 0));
  for (const f of [front(2, 28, 35), wallFrame([2, 35], [-8, 26.5]), left(-8, 0, 26.5)]) { pane(b, f, .5, f.L - .5, F + .1, F + 7.2, .08, glass, GLASS); for (let u = .5; u < f.L; u += 2.55) rib(b, f, u, u + .16, F, F + 7.4, 0, .3, white, { under: false }); rib(b, f, 0, f.L, F + 7.3, F + 8, 0, .5, white, { ends: false }); pane(b, f, .5, f.L - .5, F + 3.7, F + 4, .14, white); }
  { const f = front(2, 28, 35); pane(b, f, 8, 18, F + .1, F + 3.4, .16, '#dccb9b', LIT); letters(b, '단국대학교병원', { x: 15, y: HP - 2.1, z: 35.1, h: 2.1, bucket: LIT, hex: '#2f5a93', depth: .3 }); }
  // Glazed drop-off canopy on the slant of the turning circle.
  { const C = [[3, 35.2], [27.5, 35.2], [27.5, 46.5], [14.5, 46.5]]; prism(b, C, F + 5, F + 5.5, '#aeb5b6', { bottom: true, roofHex: '#8f999b' }); for (const [x, z] of [[6.4, 38], [10.2, 41.8], [14.8, 45.8], [21, 45.8], [26.9, 45.8]]) lathe(b, x, z, [[.32, D], [.32, F + 5]], white, { sides: 8 }); for (let i = 0; i < 7; i++) box(b, 9 + i * 2.7, 9.2 + i * 2.7, F + 5.5, F + 5.7, 37, 46, '#c7cbca'); }
  // Right wing, three floors, a slot court, plant yard and the narrow tail along the road.
  const R = [[31, 5], [31, 50], [60, 50], [60, 25.5], [43, 25.5], [43, 21], [60, 21], [60, 5]], HR = F + 12; prism(b, R, D, HR, wall, { roofHex: green }); parapet(b, R, HR, .9, wall, { copeHex: white }); windowsOn(b, R, { ...W, floors: 3 }, (p, q) => hypot(p[0] - q[0], p[1] - q[1]) > 8);
  prism(b, rect(28, 47, 0, 5), D, HR, wall, { roofHex: green }); block(b, 34.5, 52, 33, 50, HR, HR + 5, wall2, { roof: '#b29c83', par: .7, cope: white, all: { ...W, y0: HR + .3, floors: 1, fh: 4.4 } }); box(b, 33.5, 50, HR, HR + 2, 6.5, 9.6, '#bba892');
  block(b, 24, 31.5, 46.6, 65, D, F + 8.4, wall, { roof: green, all: { ...W, floors: 2 } }); block(b, 31.5, 60.5, 50, 64, D, F + 8, wall, { roof: '#a9b7ab', win: { f: { ...W, floors: 2 }, r: { ...W, floors: 2 } } }); for (const x of [45.5, 51.5]) { box(b, x - 2.6, x + 2.6, F + 8, F + 11.4, 53, 59, '#c9c9c0'); lathe(b, x, 56, [[1.9, F + 11.4], [1.9, F + 12], [1.5, F + 12], [1.45, F + 11.6]], '#8d9393', { sides: 14 }); } box(b, 55.5, 58.8, F + 8, F + 11, 52, 62.5, white);
  apron(b, at, -8, 28, 35, 49, F, '#a29d92', 6);
  await finishSite(b, { ...S, id: 'hospital-dankook-cheonan', name: '단국대학교병원', en: 'Dankook University Hospital', gu: '충남 천안시', enGu: 'Cheonan, Chungnam', footprint: [[-49.5, 2], [-49.5, -34], [-46.5, -47.5], [-14, -56.5], [14, -56.5], [55.5, -47], [55.5, 4], [62, 4], [62, 66], [23, 66], [14, 48], [-9, 33], [-36, 40], [-46, 39.5]],
    coll: [{ pts: M, h: H }, { pts: T, h: HT }, { pts: P, h: HP }, { pts: R, h: HR }, [24, 60.5, 50, 64, F + 8.4]],
    notes: SAT + 'The older main building on its mapped outline of 7,375 m2. The three ward wings with light courts, green roofs, brick coloured plant roofs, the square front block with a dark roof, the stepped front on the left and the long wing on the right follow the imagery. The number of floors (seven in the wings) is estimated from shadows, facades, windows, the canopy and the lettering are estimates. The footbridge and the other buildings of the campus are left out or stay as mapped buildings. No logo.' });
};

// ---- Taean county hall: a long office block under a wide flat eave, a square council building beside it.
sites['county-taean-hall'] = async () => {
  const b = builder(108), S = place({ lat: 36.7456, lon: 126.2981, ry: .981 }), { at } = S, F = max(...at(row(-36, 60, 6))) + .3, D = min(...at([...row(-36, 60, -30), ...row(-36, 60, 14)])) - 3;
  const stone = '#c6c0b3', white = '#dcdad2', dark = '#4d4843', glass = '#4f6671', frame = '#b9bcba', H = F + 20;
  const big = (x0, x1, z0, z1, h, over, floors, fh) => {
    prism(b, rect(x0, x1, z0, z1), D, h, stone, { top: false });
    for (const [p, q] of [[[x1, z1], [x0, z1]], [[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x0, z1], [x0, z0]]]) {
      windows(b, p, q, { style: 'curtain', y0: F + .5, floors, fh, bay: 1.6, margin: 2.4, glass, frame, fin: .14, finDepth: .22, lit: .35 });
      const f = wallFrame(p, q), n = round((f.L - 4.8) / 6.4); for (let i = 0; i <= n; i++) { const u = 2.4 + (f.L - 4.8) * i / n; rib(b, f, u - .45, u + .45, D, h, 0, .6, stone, { under: false }); }
    }
    const o = rect(x0 - over, x1 + over, z0 - over, z1 + over); prism(b, o, h, h + 1.1, over > 2.5 ? '#8d8a82' : white, { bottom: true, roofHex: dark }); parapet(b, rect(x0 + .4, x1 - .4, z0 + .4, z1 - .4), h + 1.1, .55, white, { t: .4 });
  };
  big(-36.6, 18, -30, 1, H, 3.3, 5, 3.8); big(29.3, 59.8, -17.2, 12.8, F + 15.4, 2.4, 3, 4.7);
  parapet(b, rect(27.2, 61.9, -19.3, 14.9), F + 16.5, .8, white, { t: 1.5 });
  // Columns carry the wide front eave.
  for (let i = 0; i <= 8; i++) { const x = -38.6 + i * 7.32; if (abs(x + 12) < 6) continue; box(b, x - .4, x + .4, D, H, 3, 3.8, stone); }
  // Roof plant between glass screens.
  { const y = H + 1.1; block(b, -26, 12, -19.5, -8, y, y + 3.6, '#c5cac8', { roof: '#b4b6b0', par: .6, cope: white }); block(b, -14, -1, -17.5, -9.5, y + 3.6, y + 6, white, { roof: '#aaa083', par: .5 }); box(b, -26.6, -19, y, y + 3, -20.4, -7.2, '#83aaa8', { bucket: GLASS }); for (const x of [3, 8]) unit(b, x, -14, y + 3.6, 4, 3); tube(b, [[10.5, y + 3.6, -18], [10.5, y + 13, -18]], .14, '#c9ccca', { sides: 5 }); }
  // Link to the council building, porch with a green roof, entrance.
  block(b, 18, 29.3, -12.5, -7, F + 4.2, F + 8.6, white, { roof: '#c4c5be', par: .5, win: { f: { style: 'curtain', y0: F + 4.4, floors: 1, fh: 4, bay: 1.8, margin: .3, glass, frame } } }); for (const x of [21.5, 26]) box(b, x - .4, x + .4, D, F + 4.2, -10.2, -9.4, stone);
  block(b, -18.5, -5.6, 1, 18, F + 5, F + 6.2, white, { roof: '#4f8f68', par: .5 }); for (const x of [-17.6, -6.5]) for (const z of [6, 11.5, 17]) lathe(b, x, z, [[.42, D], [.42, F + 5]], stone, { sides: 10 });
  { const f = front(-18, -6, 1.02); pane(b, f, .5, f.L - .5, F + .1, F + 4.6, .45, '#d9c99c', LIT); for (let i = 0; i <= 5; i++) rib(b, f, .5 + i * 2.15, .65 + i * 2.15, F, F + 4.7, .4, .7, frame, { under: false }); }
  box(b, -19, -5, D, F, 1, 18.5, '#a9a498'); letters(b, '태안군청', { x: -12, y: F + 6.8, z: 18, h: 1.9, bucket: LIT, hex: '#3b5f7d', depth: .25 }); box(b, -17, -7, F + 6.2, F + 6.8, 17.6, 18, white);
  { const f = front(29.3, 59.8, 12.8); pane(b, f, 11, 19.5, F + .1, F + 4, .7, '#d9c99c', LIT); rib(b, f, 9, 21.5, F + 4.1, F + 4.8, 0, 3.4, white); letters(b, '태안군의회', { x: 44.5, y: F + 5, z: 16, h: 1.2, bucket: LIT, hex: '#4d5a60', depth: .2 }); }
  sheet(b, (u, v) => [-19 + 13.4 * u, F + (at([[-12, 26]])[0] + .05 - F) * v, 18.5 + 7.5 * v], 4, 2, '#a39d92'); for (const x of [3, 5.4, 7.8]) { const y = at([[x, 9]])[0]; tube(b, [[x, y - 1, 9], [x, y + 9, 9]], .07, '#d7d9da', { sides: 5 }); b.pushQuad(WALL, [x + .06, y + 7.4, 9], [x + 2.1, y + 7.3, 9], [x + 2.1, y + 8.7, 9], [x + .06, y + 8.8, 9], ['#e4e3de', '#4f7fae', '#8fb27a'][round((x - 3) / 2.4)]); }
  await finishSite(b, { ...S, id: 'county-taean-hall', name: '태안군청', en: 'Taean County Hall', gu: '충남 태안군', enGu: 'Taean, Chungnam', footprint: [[-41, -34], [22, -34], [29, -20.5], [63, -20.5], [63, 17], [28, 17], [-4, 26.5], [-21, 26.5], [-41, 5]],
    coll: [[-36.6, 18, -30, 1, H + 1.1], [29.3, 59.8, -17.2, 12.8, F + 16.5]],
    notes: SAT + 'On the two mapped buildings (1,689 and 915 m2). The two dark flat roofs with projecting eaves and pale rims, the roof plant in the middle of the long block, the link and the green porch roof follow the imagery; the roofs in the picture lie about 8 m east of the mapped feet because tall buildings lean there. Five and three floors, heights, the glass and stone facades, columns, entrances, flags and lettering are estimates. No county emblem.' });
};

// ---- Cheongyang police station: a green roofed office block on a cut slope, with a barrel roofed hall.
sites['cheongyang-police-station'] = async () => {
  const b = builder(109), S = place({ lat: 36.463986, lon: 126.79461, ry: .711, town: false }), { at } = S, F = max(...at(row(-24, 22, 13))) + .2, D = min(...at([...row(-46, 24, 24), ...row(-46, 24, 8)])) - 3;
  const wall = '#cfccc3', stone = '#a59d90', blue = '#3c587c', green = '#3a9560', white = '#dedcd5', glass = '#526873', H = F + 15.2;
  const W = { style: 'ribbon', y0: F, floors: 4, fh: 3.7, bay: 2.7, sill: 1.05, head: .6, glass, frame: white, lit: .5 };
  block(b, -24.5, 22, -10.5, 4.3, D, H, wall, { roof: green, par: 1, cope: white, win: { l: { ...W, margin: 4 }, r: { ...W, margin: 4 }, b: { ...W, style: 'punched', bay: 3.4, gap: 1.4 } } });
  // Front: a projecting frame round the upper floors, stone at the foot.
  { const f = front(-24.5, 22, 4.3); pane(b, f, 0, f.L, D, F + 3.5, .06, stone); windows(b, [22, 4.3], [-24.5, 4.3], { ...W, y0: F + .1, floors: 1, margin: 3 }); windows(b, [22, 4.3], [-24.5, 4.3], { ...W, y0: F + 3.7, floors: 3, margin: 7.2, bay: 2.4 });
    const a = 6.2, c = f.L - 9; rib(b, f, a, c, H - .2, H + 1, 0, 1.3, white); rib(b, f, a, c, F + 3.5, F + 4.1, 0, 1.3, white); for (const u of [a, c - .7]) rib(b, f, u, u + .7, F + 4.1, H - .2, 0, 1.3, white, { under: false }); for (let i = 1; i < 6; i++) { const u = a + (c - a) * i / 6; rib(b, f, u - .18, u + .18, F + 4.1, H - .2, 0, .7, white, { under: false }); }
    rib(b, f, 0, f.L, F + 3.4, F + 3.6, 0, .25, white); letters(b, '청양경찰서', { x: -1, y: H + 1.1, z: 5.2, h: 1.7, bucket: LIT, hex: blue, depth: .3 }); }
  block(b, -3, 4.5, -17.5, -3, D, H + 4.4, wall, { roof: '#5b8f73', par: .7, cope: white, win: { b: { ...W, floors: 5, bay: 2 }, l: { ...W, y0: H, floors: 1, fh: 4 } } }); box(b, 4.5, 21, F + 3.4, F + 3.8, -13.4, -10.5, white, { bottom: true });
  for (const [x, z] of [[-15, -5], [13, -6]]) unit(b, x, z, H, 4, 2.6); tube(b, [[7, H, -7], [7, H + 9, -7]], .12, '#c9ccca', { sides: 5 }); for (const y of [4, 6, 8]) tube(b, [[6, H + y, -7], [8, H + y, -7]], .05, '#c9ccca', { sides: 4 });
  // Porch, steps and the red paved terrace.
  block(b, -5.4, 7, 5.4, 12.4, F + 3.6, F + 4.6, white, { roof: '#2f7a5c', par: .4 }); for (const x of [-4.6, 6.2]) box(b, x - .4, x + .4, D, F + 3.6, 11.2, 12, stone); box(b, -5.4, 7, F + 3.65, F + 4.5, 12.4, 12.55, blue); { const f = front(-4, 5.6, 4.4); pane(b, f, 0, f.L, F + .1, F + 3.1, .1, '#d9cda6', LIT); for (let i = 0; i <= 4; i++) rib(b, f, i * 2.35, i * 2.35 + .14, F, F + 3.2, .05, .3, '#7b8284', { under: false }); }
  box(b, -18, 15, D, F, 4.3, 14, '#a9a397'); for (const [x0, x1, z0, z1] of [[-17, -6, 11.6, 13.8], [7.5, 14, 11.6, 13.8], [-17, 14, 14, 16.8]]) sheet(b, (u, v) => [x0 + (x1 - x0) * u, F + .03 - (z0 >= 14 ? .55 * v : 0), z0 + (z1 - z0) * v], 6, 1, '#a0604f');
  for (const x of [-21.5, 16.5]) canopy(b, x, x + 4, 9, 15, F + 2.7, '#7f97b8', { foot: F, t: .15, step: 4, both: true });
  // Hall with a barrel roof.
  { const x0 = -45, x1 = -26.5, z0 = -2, z1 = 21.6, y = F + 6.6; prism(b, rect(x0, x1, z0, z1), D, y, wall, { top: false }); const v = t => [x0 - .5 + (x1 - x0 + 1) * t, y - .3 + 4.4 * sin(PI * t) ** .8]; const st = 14;
    sheet(b, (u, w) => [v(u)[0], v(u)[1], z0 - .6 + (z1 - z0 + 1.2) * w], st, 1, '#7d9aae', { thick: .25, underHex: '#b9bdba' }); for (let k = 0; k <= 9; k++) tube(b, Array.from({ length: st + 1 }, (_, i) => [...v(i / st), z0 - .4 + (z1 - z0 + .8) * k / 9]).map(p => [p[0], p[1] + .03, p[2]]), .06, '#a9bdca', { sides: 3 });
    for (let i = 0; i < st; i++) { const p = v(i / st), q = v((i + 1) / st); b.pushQuad(WALL, [p[0], y - .4, z1], [q[0], y - .4, z1], [q[0], q[1] - .1, z1], [p[0], p[1] - .1, z1], white); b.pushQuad(WALL, [q[0], y - .4, z0], [p[0], y - .4, z0], [p[0], p[1] - .1, z0], [q[0], q[1] - .1, z0], white); }
    windows(b, [x1, z1], [x0, z1], { ...W, floors: 1, fh: 6, sill: 3.2, bay: 3 }); windows(b, [x1, z0], [x1, z1], { ...W, floors: 1, fh: 6, sill: 3.6, bay: 3 }); windows(b, [x0, z1], [x0, z0], { ...W, floors: 1, fh: 6, sill: 3.6, bay: 3 }); pane(b, front(-38.5, -33, z1), 0, 5.5, F, F + 2.8, .1, '#7d8586'); }
  prism(b, rect(-26.5, -24.5, -4, 4), D, F + 4, wall, { roofHex: '#8f9592' }); trees(b, at, [[-30, -8], [26, -9], [27, 3]], .9);
  await finishSite(b, { ...S, id: 'cheongyang-police-station', name: '청양경찰서', en: 'Cheongyang Police Station', gu: '충남 청양군', enGu: 'Cheongyang, Chungnam', footprint: [[-46.5, -4], [-25.5, -11.5], [-4, -18.5], [6, -18.5], [23.5, -11.5], [23.5, 17], [-24, 17.5], [-26, 23], [-46.5, 23]],
    coll: [[-24.5, 22, -10.5, 4.3, H + 1], [-3, 4.5, -17.5, -10.5, H + 5], [-45, -26.5, -2, 21.6, F + 10]],
    notes: SAT + 'On the mapped outlines (835 and 322 m2). The green roof with a pale parapet, the stair tower at the back, the projecting front edge, the green porch roof, the red paved terrace and the blue grey barrel roof of the hall beside it follow the imagery. Four floors, heights, wall materials, windows, the porch and the lettering are estimates. No emblem.' });
};

// ---- Daecheon port coastal ferry terminal: two pale halls either side of a glass gap, round glass drum, steel tubes to the pier.
sites['ferry-boryeong-daecheon'] = async () => {
  const b = builder(110), S = place({ lat: 36.32722, lon: 126.511658, ry: -.0349 }), { at } = S, F = max(...at([...row(-36, 30, 12), ...row(-36, 30, -9)])) + .5, D = min(...at([...row(-46, 45, -32), ...row(-46, 45, 24)])) - 3;
  const wall = '#bdb7ab', joint = '#98938a', roof = '#c3b388', white = '#dddbd3', glass = '#3f8b82', pale = '#55a598', dim = '#2c5b5b', steel = '#a2acb0', green = '#7fa593', frame = '#a9bdb8';
  const W = { style: 'curtain', y0: F + .2, floors: 3, fh: 3.8, bay: 2, margin: 1, glass, frame, lit: .4 }, H = F + 11.8;
  // Joints of the square stone panels on a wall frame.
  const joints = (f, u0, u1, y0, y1, d = .015, su = 1.6, sy = 1.2) => { for (let u = u0 + su; u < u1 - .3; u += su) pane(b, f, u - .03, u + .03, y0, y1, d, joint); for (let y = y0 + sy; y < y1 - .3; y += sy) pane(b, f, u0, u1, y - .03, y + .03, d, joint); };
  // Two halls and the gap between them behind one long front of green glass under a band of stone panels.
  for (const [x0, x1] of [[-35.5, -18], [-7, 6]]) { block(b, x0, x1, -9.5, 11, D, H, wall, { roof, par: 1, cope: white, win: { r: x1 > 0 ? W : null, l: x0 < -30 ? W : null } });
    const f = front(x0, x1, 11), n = round(f.L / 1.9), w = f.L / n; pane(b, f, 0, f.L, F, H - 1.1, .06, dim, GLASS); pane(b, f, 0, f.L, F + 4.2, H - 1.1, .08, glass, GLASS); for (let k = 0; k < 14; k++) { const u = floor(b.rng() * n) * w, y = F + 4.2 + floor(b.rng() * 5) * 1.3; pane(b, f, u, u + w, y, y + 1.3, .1, k % 4 ? pale : '#3a7c78', k % 5 ? GLASS : LIT); }
    for (let i = 0; i <= n; i++) pane(b, f, max(0, i * w - .05), i * w + .05, F, H - 1.1, .16, frame); for (let y = F + 4.2; y < H - 1.2; y += 1.3) pane(b, f, 0, f.L, y - .045, y + .045, .2, frame);
    joints(f, 0, f.L, H - 1.1, H + 1, .02, 1.9, 1.05); }
  prism(b, rect(-18, -7, -9.5, 8), D, F + 9.4, glass, { bucket: GLASS, roofHex: '#4f6066' }); for (let x = -18; x <= -7; x += 1.57) rib(b, front(x - .08, x + .08, 8), 0, .16, F, F + 9.6, 0, .3, frame, { under: false }); sheet(b, (u, v) => [-18 + 11 * u, F + 9.6 + 1.9 * (1 - v), -1 + 9.4 * v], 8, 4, '#506e79', { bucket: GLASS, thick: .1 });
  box(b, -18.8, -6.2, F + 9.4, F + 10.4, 7.8, 10.6, wall);
  // Green glazed clerestory and, behind it, the tall curved wall of dark glass.
  sheet(b, (u, v) => [-26.5 + 27.5 * u, H + .8 + 3.2 * (1 - v), -7 + 5 * v], 18, 1, green, { bucket: GLASS, thick: .1 }); for (let i = 0; i <= 18; i++) { const x = -26.5 + i * 27.5 / 18; tube(b, [[x, H + 4.05, -7], [x, H + .85, -2]], .07, '#c4d3ca', { sides: 3 }); }
  { const A = Array.from({ length: 17 }, (_, i) => { const t = -1 + i / 8; return [-12.5 + 18.5 * t, -9.5 - 6.2 * sqrt(max(0, 1 - t * t * .92))]; }), top = F + 16, P = [...A, [6, -7], [-31, -7]]; prism(b, P, D, top, '#4c5f69', { roofHex: '#5f6b70' });
    for (let i = 0; i < 16; i++) { const f = wallFrame(A[i], A[i + 1]); for (let k = 0; k < 4; k++) pane(b, f, .1, f.L - .1, F + 1 + k * 3.7, F + 4.4 + k * 3.7, .06, glass, b.rng() < .3 ? LIT : GLASS); rib(b, f, -.08, .08, F, top, 0, .2, frame, { under: false }); }
    const f = front(-31, 6, -7); pane(b, f, .4, f.L - .4, H + 1, top - .4, .05, glass, GLASS); }
  // Entrance porch: a stone clad canopy with a flat top and a round belly, thin at both sides, on round columns; the name on its front.
  { const x0 = -23, x1 = -1, z0 = 9.5, z1 = 21, T = F + 7.4, n = 16, X = i => x0 + (x1 - x0) * i / n, lo = i => T - .35 - 3 * (1 - (2 * i / n - 1) ** 2), f = front(x0, x1, z1);
    for (let i = 0; i < n; i++) { const a = X(i), c = X(i + 1), p = lo(i), q = lo(i + 1);
      b.pushQuad(WALL, [a, p, z1], [c, q, z1], [c, T, z1], [a, T, z1], wall); b.pushQuad(WALL, [c, q, z0], [a, p, z0], [a, T, z0], [c, T, z0], wall); b.pushQuad(WALL, [a, p, z0], [c, q, z0], [c, q, z1], [a, p, z1], '#a39d92'); b.pushQuad(WALL, [a, T, z1], [c, T, z1], [c, T, z0], [a, T, z0], roof);
      if (i) b.pushQuad(WALL, [a - .03, p, z1 + .015], [a + .03, p, z1 + .015], [a + .03, T, z1 + .015], [a - .03, T, z1 + .015], joint); }
    for (const y of [.85, 1.7, 2.5]) { const h = 11 * sqrt(1 - y / 3.35); pane(b, f, 11 - h, 11 + h, T - y - .03, T - y + .03, .015, joint); }
    for (const x of [x0, x1]) box(b, x - .08, x + .08, T - .35, T, z0, z1, wall, { bottom: true });
    for (const z of [12.5, 19]) for (const x of [-19.5, -15, -9, -4.5]) lathe(b, x, z, [[.62, D], [.62, lo((x - x0) / (x1 - x0) * n) + .1]], '#b3ada2', { sides: 8 });
    letters(b, '대천연안여객선터미널', { x: -12, y: T - 1.75, z: z1 + .06, h: 1.15, bucket: LIT, hex: '#eff0ec', depth: .03, weight: .13 });
    { const g = front(-17.8, -7.2, 8.05); pane(b, g, .3, g.L - .3, F + .1, F + 3.2, .35, '#dccb9b', LIT); } box(b, -15.5, -8.5, F + 3.5, F + 4.1, 19.4, 19.55, '#c79a3e', { bottom: true }); }
  { const y = at([[-12, 38]])[0] + .06, G = [-32, 6.5, 11, 38.5]; sheet(b, (u, v) => [G[0] + (G[1] - G[0]) * u, F + (y - F) * min(1, v * 2.4), G[2] + (G[3] - G[2]) * v], 8, 5, '#80605a'); for (const x of [-32, 6.5]) box(b, x - .25, x + .25, y - 2, y + .35, 21, 38.5, '#c8b9a3');
    // two rings of seats and ground lines on the forecourt
    for (const cx of [-22, -.5]) for (const [r, a0, a1] of [[5.6, -.5, .6], [5.6, 2.6, 3.7], [3.6, -.7, .8], [3.6, 2.4, 3.9]]) { const n = 6; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, c = a0 + (a1 - a0) * (i + 1) / n, p = r => t => [cx + r * cos(t), 29.5 + r * sin(t) * 1.05]; prism(b, [p(r)(a), p(r)(c), p(r - .9)(c), p(r - .9)(a)], y - .6, y + .5, '#c9c4b8', { roofHex: '#8b6b52' }); } } }
  // West side box, blue glass.
  block(b, -48, -35.5, 1, 11, D, F + 4.6, wall, { roof, par: .4 }); box(b, -45.4, -36.2, F + 4.6, F + 7.4, 3, 8.6, '#6f9db0', { bucket: GLASS }); 
  // East wing: round drum of glass between curved walls, blue box, pale tail to the street, white cube.
  { const cx = 23, cz = 6, sides = 26; lathe(b, cx, cz, [[12.6, D], [12.6, F + 10.5]], (k, i) => (i % 2 ? '#3c5561' : '#46626e'), { sides, bucket: GLASS, smooth: false, a0: -PI, a1: PI }); lathe(b, cx, cz, [[13, F + 10.2], [13, F + 11], [9, F + 12.4], [.02, F + 13]], '#56666c', { sides }); for (const y of [3.6, 7.2]) lathe(b, cx, cz, [[12.6, F + y], [12.85, F + y], [12.85, F + y + .4], [12.6, F + y + .4]], frame, { sides, smooth: false });
    for (const [r, a0, a1, y] of [[13.6, -1.9, -.5, 14.2], [9.5, -1.3, .1, 15.4], [6, .3, 1.6, 14.4]]) { const n = 9; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, c = a0 + (a1 - a0) * (i + 1) / n; prism(b, [[cx - 3 + r * cos(a), cz + r * sin(a)], [cx - 3 + r * cos(c), cz + r * sin(c)], [cx - 3 + (r - .5) * cos(c), cz + (r - .5) * sin(c)], [cx - 3 + (r - .5) * cos(a), cz + (r - .5) * sin(a)]], F + 9.5, F + y, white); } } }
  block(b, 6, 16.5, -8, 1, D, F + 9.4, '#5c7079', { roof: '#65747a', par: .4, win: { b: W } }); { const q = [[8, .5], [15.5, .5], [15.5, 9.5], [8, 9.5]], y = (x, z) => F + 14.6 + (9.5 - z) * .2; prism(b, q, D, F + 12.6, wall, { top: false }); prism(b, q, F + 12.6, y, pale, { bucket: GLASS }); b.pushQuad(GLASS, [8, y(8, 9.5), 9.5], [15.5, y(0, 9.5), 9.5], [15.5, y(0, .5), .5], [8, y(0, .5), .5], '#5e8ea6'); for (const f of [front(8, 15.5, 9.5), left(8, .5, 9.5)]) { joints(f, 0, f.L, F, F + 12.6, .02, 1.6, 1.4); for (let u = 0; u <= f.L; u += f.L / 5) pane(b, f, max(0, u - .05), u + .05, F + 12.6, F + 14.6, .05, frame); } }
  { const P = [[10, 8.5], [18, 8.5], [18, 16], [25, 16.5], [30, 21], [30, 39.5], [17, 39.5], [17, 19], [10, 15]], T = F + 11.4; prism(b, P, D, T, wall, { roofHex: roof }); parapet(b, P, T, .9, wall, { copeHex: white }); windowsOn(b, P, { ...W, floors: 2, fh: 3.7, style: 'ribbon', bay: 2.6, sill: 1.2 }, (p, q) => hypot(p[0] - q[0], p[1] - q[1]) > 6.5 && !(p[0] === 17 && q[0] === 17)); box(b, 24.5, 32, D, F + 13.4, 15.5, 22.4, white, { roofHex: '#d6d5cd' });
    // West wall to the forecourt: stone panels, a quarter round field of green glass rising to the drum.
    const f = left(17, 19, 39.5), n = 12, U = 15.5, top = u => F + .5 + 9.4 * sqrt(max(0, 1 - (u / U) ** 2)); joints(f, 0, f.L, F, T + .9);
    for (let i = 0; i < n; i++) { const a = U * i / n, c = U * (i + 1) / n, V = (u, y, d = .06) => f.at(u + 1, y, d); b.pushQuad(GLASS, V(c, F + .5), V(a, F + .5), V(a, top(a)), V(c, top(c)), i % 3 ? glass : dim); if (i) rib(b, f, a + .96, a + 1.04, F + .5, top(a), .06, .18, frame, { under: false }); b.pushQuad(WALL, V(c, top(c) - .02, .2), V(a, top(a) - .02, .2), V(a, top(a) + .16, .2), V(c, top(c) + .16, .2), white); }
    for (let y = 1.4; y < 9; y += 1.4) { const u = U * sqrt(max(0, 1 - ((y) / 9.4) ** 2)); pane(b, f, 1, 1 + u, F + .5 + y - .045, F + .5 + y + .045, .19, frame); }
    for (let i = 0; i < 5; i++) for (const y of [4.9, 1.6]) { const u = 2 + i * 2.1; if (F + y + 2 < top(u + 1)) pane(b, f, u + 1, u + 2.4, F + y, F + y + 1.1, .13, dim, i % 2 ? GLASS : LIT); }
    pane(b, f, 17.6, 20, F + 6.4, F + 8.2, .06, glass, GLASS); }
  // Round corner drum over the second entrance: bands of stone and green glass, the name on a steel frame, a slanted lantern of glass.
  { const cx = 14.2, cz = 14.6, r = 5.6, S = 20, ring = (y0, y1, R, hex, k = WALL) => lathe(b, cx, cz, [[R, y0], [R, y1]], hex, { sides: S, bucket: k, smooth: false }), g = (c, d) => (k, i) => (i % 5 === 2 ? d : c);
    ring(D, F + 3.4, 4.4, g(dim, '#d8c795'), (k, i) => (i % 5 === 2 ? LIT : GLASS)); lathe(b, cx, cz, [[4.3, F + 3.4], [r, F + 3.4]].reverse(), '#918c83', { sides: S, smooth: false });
    ring(F + 3.4, F + 5, r, wall); ring(F + 5, F + 7.2, r - .15, g(dim, '#35686a'), GLASS); ring(F + 7.2, F + 8.7, r, wall); ring(F + 8.7, F + 11, r - .15, g(pale, glass), GLASS); ring(F + 11, F + 13, r, wall); ring(F + 13, F + 13.12, r + .1, white);
    for (const y of [7.2, 11]) lathe(b, cx, cz, [[r, F + y], [r - .16, F + y]], joint, { sides: S, smooth: false }); lathe(b, cx, cz, [[r, F + 13], [.02, F + 13]], roof, { sides: S, smooth: false });
    for (let i = 0; i < S; i += 1) { const a = 2 * PI * i / S; for (const [y0, y1, R, c, w] of [[3.4, 5, r + .012, joint, .03], [5, 7.2, r - .1, frame, .05], [7.2, 8.7, r + .012, joint, .03], [8.7, 11, r - .1, frame, .05], [11, 13, r + .012, joint, .03]]) { if (c === joint && i % 2) continue; const q = [-1, 1].map(s => [cx + R * cos(a) - s * w * sin(a), cz + R * sin(a) + s * w * cos(a)]); b.pushQuad(WALL, [q[1][0], F + y0, q[1][1]], [q[0][0], F + y0, q[0][1]], [q[0][0], F + y1, q[0][1]], [q[1][0], F + y1, q[1][1]], c); } }
    // sign frame
    const d = [.69, .724], N = [-.724, .69], q = (u, y) => [cx + N[0] * 4.6 + d[0] * u, F + y, cz + N[1] * 4.6 + d[1] * u]; for (const u of [-6.2, -3.7, -1.2, 1.2, 3.7, 6.2]) tube(b, [q(u, 12.9), q(u, 16.6)], .06, '#6c7275', { sides: 3 }); for (const y of [13.6, 14.95]) tube(b, [q(-6.3, y), q(6.3, y)], .05, '#6c7275', { sides: 3 });
    letters(b, '대천연안여객선터미널', { x: cx + N[0] * 4.7, y: F + 15, z: cz + N[1] * 4.7, h: 1.35, dir: d, bucket: LIT, hex: '#5a4f8a', depth: .16 });
    // lantern behind the sign
    const lx = cx + 1.6, lz = cz - 2.2; lathe(b, lx, lz, [[1.75, F + 12.9], [1.75, F + 16.4]], wall, { sides: 16, smooth: false }); const ly = i => F + 18.7 - .5 * cos(2 * PI * i / 16 - PI * .75) , lp = i => [lx + 1.7 * cos(2 * PI * i / 16), lz + 1.7 * sin(2 * PI * i / 16)]; for (let i = 0; i < 16; i++) { const a = lp(i), c = lp(i + 1); b.pushQuad(GLASS, [c[0], F + 16.4, c[1]], [a[0], F + 16.4, a[1]], [a[0], ly(i), a[1]], [c[0], ly(i + 1), c[1]], i % 2 ? pale : glass); b.pushTri(GLASS, [lx, F + 18.7, lz], [c[0], ly(i + 1), c[1]], [a[0], ly(i), a[1]], dim); if (i % 2) tube(b, [[a[0], F + 16.4, a[1]], [a[0], ly(i), a[1]]], .05, frame, { sides: 3 }); } }
  // Open steel stair tower, turned.
  { const c = cos(.62), s = sin(.62), T = (u, v) => [33.5 + u * c + v * s, -4.5 - u * s + v * c], y1 = F + 15; for (const [u, v] of [[-3.4, -3], [3.4, -3], [3.4, 3], [-3.4, 3]]) { const p = T(u, v); tube(b, [[p[0], D, p[1]], [p[0], y1, p[1]]], .2, white, { sides: 5 }); } for (let y = F + 3; y <= y1 + .1; y += 3) { const q = [T(-3.4, -3), T(3.4, -3), T(3.4, 3), T(-3.4, 3)]; for (let i = 0; i < 4; i++) tube(b, [[q[i][0], y, q[i][1]], [q[(i + 1) % 4][0], y, q[(i + 1) % 4][1]]], .13, white, { sides: 4 }); } for (let i = 0; i < 6; i++) { const p = T(-3.4, -2.6 + i), q = T(3.4, -2.6 + i); tube(b, [[p[0], y1, p[1]], [q[0], y1, q[1]]], .1, white, { sides: 4 }); } const q = [T(-2.7, -2.4), T(2.7, -2.4), T(2.7, 2.4), T(-2.7, 2.4)]; prism(b, q, D, F + 14, '#4a626e', { bucket: GLASS, roofHex: '#7b8588' }); }
  // Half round steel corridors on posts, one of them out over the quay.
  const tubeway = (p, q, w, y) => { const L = hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L, n = round(L / 2.6), at3 = (u, a) => [p[0] + dx * u - dz * w / 2 * cos(a), y + 1.6 + w * .42 * sin(a), p[1] + dz * u + dx * w / 2 * cos(a)];
    for (let i = 0; i < n; i++) for (let k = 0; k < 7; k++) { const u = L * i / n, U = L * (i + 1) / n, a = PI * k / 7, c = PI * (k + 1) / 7; b.pushQuad(WALL, at3(u, a), at3(U, a), at3(U, c), at3(u, c), i % 2 ? steel : '#b1babc'); }
    for (const s of [0, PI]) { const g = u => at3(u, s), a = g(0), c = g(L), f = s ? wallFrame([a[0], a[2]], [c[0], c[2]]) : wallFrame([c[0], c[2]], [a[0], a[2]]); pane(b, f, 0, L, y - .5, y + .2, 0, steel); pane(b, f, 0, L, y + .2, y + 1.6, 0, '#5d7884', GLASS); for (let u = 0; u <= L; u += 5.2) pane(b, f, u, u + .14, y - .4, y + 1.6, .06, white); }
    const e = [at3(0, 0), at3(L, 0), at3(L, PI), at3(0, PI)].map(v => [v[0], v[2]]); flat(b, e, y - .5, '#8f9698', { up: false }); for (const u of [0, L]) { const o = u ? 1 : -1; for (let k = 0; k < 7; k++) { const A = at3(u, PI * k / 7), B = at3(u, PI * (k + 1) / 7), M0 = [p[0] + dx * u, y - .5, p[1] + dz * u]; b.pushTri(WALL, ...(o > 0 ? [M0, B, A] : [M0, A, B]), '#8fa0a6'); } const A = at3(u, 0), B = at3(u, PI), a = [A[0], y - .5, A[2]], c = [B[0], y - .5, B[2]]; b.pushTri(WALL, ...(o > 0 ? [a, c, A] : [a, A, c]), '#8fa0a6'); b.pushTri(WALL, ...(o > 0 ? [c, B, A] : [c, A, B]), '#8fa0a6'); }
    for (let u = 2.5; u < L; u += 8) for (const s of [-1, 1]) { const x = p[0] + dx * u - dz * s * (w / 2 - .6), z = p[1] + dz * u + dx * s * (w / 2 - .6); tube(b, [[x, D, z], [x, y - .4, z]], .26, '#c3c6c2', { sides: 6 }); } };
  tubeway([-35, -24], [46, -24], 5.8, F + 5.2); tubeway([17.2, -27], [17.2, -50], 5.6, F + 5.2); tubeway([38, -21.2], [38, -7.5], 6.2, F + 4.8);
  await finishSite(b, { ...S, id: 'ferry-boryeong-daecheon', name: '보령 대천항 연안여객선터미널', en: 'Daecheon Port Coastal Ferry Terminal', gu: '충남 보령시', enGu: 'Boryeong, Chungnam', lines: true, footprint: [[-49, 0], [-36.5, -20], [-36.5, -28], [12, -28], [13, -51], [21.5, -51], [22, -28], [47.5, -28], [47.5, -7], [37.5, 2], [33.5, 39], [16, 40.5], [-33, 39], [-33, 12.5], [-49, 12.5]],
    coll: [[-35.5, 6, -15, 8, F + 12.8], [-48, -35.5, 1, 11, F + 5], [6, 35.5, -8, 18, F + 11], [17, 32, 18, 39.5, F + 8.9]],
    notes: SAT + 'On the mapped outline of 1,870 m2. Two sand coloured roofs either side of a glazed gap, the curved dark glass wall behind a green clerestory, the round glass wing with curved walls, the turned stair tower, the pale tail to the street, the porch place on a brick forecourt with two rings, and the half round steel corridors that lead over the quay follow the imagery. All heights (up to about 17 m), facades, windows, posts and the lettering are estimates. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=0ee80fb2-fb95-49e3-8fea-357a7b06fe5a): pale square stone panels with green glass, the canopy with a round belly and the name on it, the corner drum with two bands of windows under a roof sign and a glass lantern, and the quarter round glass field of the wing beside it are confirmed; their sizes and the exact place of the drum are estimates. The end of the pier corridor beyond the quay edge is left out. No logos.' });
};

// ---- Ocheon port: the row of three low fish market buildings on the quay, the yellow floating stage and moored boats.
sites['fport-boryeong-ocheon'] = async () => {
  const b = builder(111), S = place({ lat: 36.43936, lon: 126.5207, ry: .367 }), { at } = S, F = max(...at(row(-42, 34, 6))) + .15, D = F - 6, sea = -.1 - groundAt([latLonToXZ(S.lat, S.lon)], true)[0];
  const wall = '#cfcabd', white = '#dcdad2', green = '#4f9465', blue = '#4d7aa6', glass = '#5d727a';
  const boat = (x, z, L, w, hull, dir = 1, cab = '#d8d9d5') => { const P = [[-w / 2, -L * .5], [w / 2, -L * .5], [w / 2, L * .18], [w * .3, L * .4], [0, L * .54], [-w * .3, L * .4], [-w / 2, L * .18]], T = (k, dy = 0) => P.map(([a, c]) => [x + a * k, z + c * k * dir]); prism(b, T(.86), sea - 1.6, sea + .35, '#8c4a40'); prism(b, T(1), sea + .3, sea + 1.25, hull, { bottom: true, roofHex: '#8fa39b' }); parapet(b, T(1), sea + 1.25, .35, white, { t: .15 });
    const c = z - dir * L * .16; box(b, x - w * .32, x + w * .32, sea + 1.25, sea + 3.2, c - L * .12, c + L * .12, cab); box(b, x - w * .37, x + w * .37, sea + 3.2, sea + 3.35, c - L * .15, c + L * .15, white); for (const f of [front(x - w * .3, x + w * .3, c + L * .12), back(x - w * .3, x + w * .3, c - L * .12), left(x - w * .32, c - L * .1, c + L * .1), right(x + w * .32, c - L * .1, c + L * .1)]) pane(b, f, .1, f.L - .1, sea + 2.2, sea + 2.95, .03, '#3d5058', GLASS);
    tube(b, [[x, sea + 3.3, c], [x, sea + 6, c]], .05, '#d8d9d6', { sides: 4 }); tube(b, [[x - w * .3, sea + 5, c], [x + w * .3, sea + 5, c]], .03, '#d8d9d6', { sides: 3 }); tube(b, [[x, sea + 1.3, z + dir * L * .42], [x, sea + 2.3, z + dir * L * .47]], .06, '#c9a34d', { sides: 4 }); };
  // Three market buildings with green roofs, blue joints between them.
  const N = [[-30.2, -12.6], [-8.2, 9.8], [13.4, 32.8]];
  N.forEach(([x0, x1], i) => { block(b, x0, x1, -6.2, 5, D, F + 7.4, wall, { roof: green, par: .7, cope: '#8fae93', win: { b: { style: 'ribbon', y0: F + 3.8, floors: 1, fh: 3.4, bay: 2.5, sill: .9, glass, frame: white }, l: i ? null : { style: 'ribbon', y0: F + 3.8, floors: 1, fh: 3.4, bay: 2.5, sill: .9, glass, frame: white } } });
    shops(b, x0 + .3, x1 - .3, 5, F, { bay: 3.6, door: 2.7, seed: i * 2 }); windows(b, [x1, 5], [x0, 5], { style: 'ribbon', y0: F + 4, floors: 1, fh: 3.2, bay: 2.5, sill: .9, glass, frame: white }); { const f = back(x0, x1, -6.2); for (let k = 0; k < 4; k++) { const u = 1.2 + k * (f.L - 5.4) / 3; pane(b, f, u, u + 3, F, F + 3, .06, '#8f9a9c'); for (let y = .5; y < 3; y += .5) pane(b, f, u, u + 3, F + y, F + y + .05, .08, '#75807f'); } }
    for (const [x, z] of [[x0 + 4, -2], [x1 - 5, 1]]) { lathe(b, x, z, [[.9, F + 7.4], [.9, F + 9.2], [.02, F + 9.5]], i === 1 ? '#c9a94f' : '#4e7fae', { sides: 10 }); unit(b, x + 3, z - 1.5, F + 7.4, 1.6, 1, 1.1); } });
  for (const [x0, x1] of [[-12.6, -8.2], [9.8, 13.4]]) { prism(b, rect(x0, x1, -5.4, 4.4), D, F + 6.4, '#b8b4a8', { roofHex: blue }); pane(b, front(x0, x1, 4.45), .4, x1 - x0 - .4, F, F + 2.7, 0, '#d9c99c', LIT); }
  for (const [x0, x1, c] of [[-29, -18.6, '#c9a8a4'], [-18.4, -2, '#dcd8c6'], [-1.8, 13, '#b9bcc0'], [13.6, 33, '#a9b3bb']]) { sheet(b, (u, v) => [x0 + (x1 - x0) * u, F + 3.75 - .45 * v, 5.1 + 3.1 * v], 6, 1, c, { thick: .07, underHex: '#c9c8c0' }); for (let i = 0; i <= 3; i++) { const x = x0 + .3 + (x1 - x0 - .6) * i / 3; tube(b, [[x, D, 7.9], [x, F + 3.3, 7.9]], .06, '#c3c6c2', { sides: 4 }); } }
  box(b, 33.4, 35, D, F + 8.4, -7.8, 7, '#d9d3bb'); letters(b, '오천항', { x: 35, y: F + 5.2, z: -.4, h: 1.9, hex: '#33628a', dir: [0, -1], depth: .2 }); letters(b, '오천항', { x: .8, y: F + 8.2, z: 4.8, h: 1.9, bucket: LIT, hex: '#33628a', depth: .25 });
  // West house with a two coloured roof and the small sheds.
  prism(b, rect(-42.5, -31.4, -3.4, 8.4), D, F + 4.2, wall, { top: false }); for (const [xa, xb, ya, yb, c] of [[-43, -37, 4.2, 6, '#58a072'], [-37, -31, 6, 4.2, '#5e6a62']]) sheet(b, (u, v) => [xa + (xb - xa) * u, F + ya + (yb - ya) * u, -3.8 + 12.6 * v], 4, 1, c, { thick: .15 }); for (const [z, s] of [[8.4, 1], [-3.4, -1]]) { const t = [[-42.5, F + 4.2, z], [-31.4, F + 4.2, z], [-37, F + 5.9, z]]; b.pushTri(WALL, ...(s > 0 ? t : [t[1], t[0], t[2]]), wall); } pane(b, front(-41, -33, 8.4), 0, 8, F, F + 2.9, .05, '#d9c99c', LIT);
  block(b, -39.5, -32.2, -8, -4, D, F + 3, white, { roof: '#cfcec6', par: .3 }); block(b, -54.5, -45, -9, -5.4, D, F + 3.2, wall, { roof: blue, par: .2 }); prism(b, rect(-54, -44.5, -5.4, -1.4), D, F + 2.8, wall, { roofHex: '#a9a6a0' });
  // Quay edge with bollards and tyres.
  const q = Array.from({ length: 13 }, (_, i) => -56 + i * 9), Yq = at(q.map(x => [x, -17])); box(b, -56, 52, min(sea - 3, D), F - .25, -19.4, -18.2, '#aaa598'); q.forEach((x, i) => { if (x > 51) return; lathe(b, x + 1, -18.8, [[.24, F - .3], [.2, F + .25], [.34, F + .32], [.02, F + .45]], '#c9a43c', { sides: 7 }); lathe(b, x + 4, -19.6, [[.5, F - 1.5], [.5, F - .8], [.02, F - .7]], '#33363a', { sides: 6 }); });
  // Yellow floating stage and its gangway.
  box(b, -20, -8.8, sea - .8, sea + .7, -60, -28, '#8f8a78'); for (let i = 0; i <= 8; i++) box(b, -20 + i * 1.32, -19.6 + i * 1.32, sea + .7, sea + .82, -60, -28, i % 2 ? '#c9a53f' : '#d3b65a'); for (const z of [-28.2, -44, -59.8]) box(b, -20, -8.8, sea + .82, sea + .95, z - .2, z + .2, '#c9a53f'); for (const x of [-19.6, -9.2]) for (const z of [-30, -58]) tube(b, [[x, sea - 4, z], [x, sea + 4.4, z]], .22, '#9aa0a0', { sides: 6 });
  for (const s of [-.9, .9]) { tube(b, [[-17 + s, sea + .95, -28.4], [-18 + s, F, -19]], .09, white, { sides: 4 }); tube(b, [[-17 + s, sea + 2, -28.4], [-18 + s, F + 1.05, -19]], .06, white, { sides: 4 }); } b.pushQuad(WALL, [-18, sea + .9, -28.4], [-16, sea + .9, -28.4], [-17, F, -19], [-19, F, -19].map(v => v), '#a8a9a2'); b.pushQuad(WALL, [-19, F - .02, -19], [-17, F - .02, -19], [-16, sea + .88, -28.4], [-18, sea + .88, -28.4], '#a8a9a2');
  const hulls = ['#d5d8d6', '#4a78a3', '#c9d0d0', '#5f9b98', '#d8d4c6', '#a5493f']; for (let i = 0; i < 9; i++) boat(-5.6 + i * 4.3 + (i > 3 ? 1 : 0), -36.5 - (i % 3) * .5, 14 + i % 3, 3.5, hulls[i % 6], 1); for (let i = 0; i < 4; i++) boat(-22.7 - i * 4.1, -35.5, 13.5, 3.4, hulls[(i * 2 + 1) % 6], 1); for (let i = 0; i < 4; i++) boat(-22.8 - i * 4.1, -51, 14, 3.4, hulls[(i * 5) % 6], 1);
  // Welcome gate over the way in, south of the quay: blue printed boards on two stone discs, the name of the port on the beam.
  { const gx = 59, gz = 20.2, Y = at([[gx - 5.8, gz], [gx + 5.8, gz]]), y = max(...Y), slab = '#8b867b', ring = '#a09a8e', line = '#6e6a61', deep = '#24508c', mid = '#3f82b8', lite = '#a9cfe3', navy = '#1c2f6e';
    for (const s of [-1, 1]) { const cx = gx + s * 5.8, P = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * PI, r = 1.35 + (s * cos(a) > .3 && sin(a) < -.2 ? .75 * (s * cos(a) - .3) : 0); return [cx + r * cos(a), y + 1.4 + r * sin(a)]; });
      for (const [z, o] of [[gz + .28, 1], [gz - .28, -1]]) { const c = [cx, y + 1.4, z]; P.forEach((p, i) => { const q = P[(i + 1) % 16], a = [p[0], p[1], z], e = [q[0], q[1], z]; b.pushTri(WALL, ...(o > 0 ? [c, a, e] : [c, e, a]), i % 2 ? slab : '#938e83');
        // eccentric inner ring
        const k = (r, t) => [cx - s * .3 + r * cos(t), y + 1.5 + r * sin(t), z + o * .02], u = i / 16 * 2 * PI, v = (i + 1) / 16 * 2 * PI, w = [k(.95, u), k(.95, v), k(.8, v), k(.8, u)]; if (o > 0) b.pushQuad(WALL, ...w, ring); }); }
      P.forEach((p, i) => { const q = P[(i + 1) % 16]; b.pushQuad(WALL, [p[0], p[1], gz + .28], [p[0], p[1], gz - .28], [q[0], q[1], gz - .28], [q[0], q[1], gz + .28], line); });
      box(b, cx - 1.5, cx + 1.5, y - 3, y + .22, gz - .5, gz + .5, '#a7a298'); box(b, cx - .42, cx + .42, y + 2.3, y + 6.9, gz - .16, gz + .16, deep); for (const f of [front(cx - .42, cx + .42, gz + .16), back(cx - .42, cx + .42, gz - .16)]) { pane(b, f, .06, .78, y + 2.9, y + 5.6, .015, mid); pane(b, f, .06, .78, y + 5.6, y + 6.8, .015, s < 0 ? lite : mid); }
      const T = s < 0 ? '오천항수산물센터' : '어서오십시오', h = s < 0 ? .42 : .5; [...T].forEach((c, k) => letters(b, c, { x: cx, y: y + 6.75 - (k + 1) * (h + .07), z: gz + .18, h, hex: s < 0 && k > 2 ? '#d8453b' : s < 0 ? navy : '#eef2f4', bucket: LIT, depth: .02, weight: .15 })); }
    box(b, gx - 5.4, gx + 5.4, y + 5.2, y + 6.15, gz - .14, gz + .14, mid, { bottom: true }); for (const f of [front(gx - 5.4, gx + 5.4, gz + .14), back(gx - 5.4, gx + 5.4, gz - .14)]) { pane(b, f, .05, 10.75, y + 5.24, y + 5.5, .012, deep); pane(b, f, 2.9, 7.9, y + 5.26, y + 6.1, .02, lite); }
    letters(b, '오 천 항', { x: gx, y: y + 5.32, z: gz + .165, h: .72, hex: navy, bucket: LIT, depth: .02, weight: .16 }); }
  await finishSite(b, { ...S, id: 'fport-boryeong-ocheon', name: '보령 오천항', en: 'Ocheon Port', gu: '충남 보령시', enGu: 'Boryeong, Chungnam', footprint: [[-55.5, -10], [-55, -19.6], [52, -19.6], [36, -8.5], [36, 9], [52, 17.6], [67.4, 17.6], [67.4, 23], [51, 23], [33, 9.4], [-43.5, 9.5], [-55.5, 0]],
    coll: [[51.8, 54.6, 19.7, 20.7, 6], [63.4, 66.2, 19.7, 20.7, 6], [-42.5, 35, -6.2, 5, F + 7.8], [-54.5, -45, -9, -1.4, F + 3.2]],
    notes: SAT + 'The row of three quay buildings with green roofs and blue joints on the mapped outlines (three times 234 m2), the house to the west, the yellow floating stage with its gangway and the boats moored in rows follow the imagery. Moved about 160 m from a point in the water to the quay. What the buildings house is assumed to be the fish market and shops. Heights, facades, awnings, tanks, lettering, number and form of the boats and the height of the water are estimates. Boats carry no names. The welcome gate over the way in is compared with a public photograph (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=1eb95fc8-26b1-40d7-81af-7cd1daa30855), which confirms two grey stone discs, tall blue boards and the beam with the port name; its place is read from its shadow in the imagery and its sizes are estimates. The photograph does not show the market fronts.' });
};

// ---- Plaza at Daecheon beach: a curved roof on columns round an open air stage, paved round to the street.
sites['beach-boryeong-daecheon'] = async () => {
  const b = builder(112), S = place({ lat: 36.30515, lon: 126.51645, ry: 1.91 }), { at } = S, F = max(...at([[0, 5], [-14, 6], [14, 6], [0, -3]])) + .12, D = min(...at([...row(-34, 34, -18), ...row(-34, 34, 18)])) - 2;
  const pave = '#b99a7c', grey = '#8d9088', white = '#dad9d2', sand = '#c9b48f';
  // Paving: a warm field that ends in the street kerb and the promenade.
  const E = [[-27, 2], [-20, -6], [-11, -12.5], [0, -14.5], [12, -12.5], [22, -5], [32, 0], [33, 12], [20, 15.5], [2, 19.5], [-20, 17.5], [-26, 14]]; const up = (x, z) => max(F, .5 + .065 * (z - 6) + max(0, x) * .016);
  prism(b, E.filter(p => p[1] < 13).concat([[32.6, 6], [-26.6, 6]]).filter(p => p[1] <= 6), D, F - .02, '#a39b8e', { roofHex: pave });
  { const ex = z => (z < 14 ? [-26.6 + (z - 6) * .08, 32.6 - (z - 6) * .5] : [-26 + (z - 14) * 1.5, 28.6 - (z - 14) * 4]); sheet(b, (u, v) => { const z = 6 + 13 * v, [p, q] = ex(z), x = p + (q - p) * u; return [x, up(x, z) - .02, z]; }, 12, 7, pave, { thick: 1.2, underHex: '#a39b8e' }); }
  for (let r = 1; r < 5; r++) { const n = 22; for (let i = 0; i < n; i++) { const a = .1 + (PI - .2) * i / n, c = .1 + (PI - .2) * (i + 1) / n, R = 5.2 + r * 2.6, p = (R, t) => [-.6 + R * 1.25 * cos(t), 4.5 + R * .72 * sin(t)]; const q = [p(R, a), p(R - .35, a), p(R - .35, c), p(R, c)].map(([x, z]) => [x, up(x, z) + .015, z]); b.pushQuad(WALL, ...q, '#d1bfa4'); } }
  // Round fountain plate.
  lathe(b, -.6, 6.8, [[2.7, F - .3], [2.7, F + .12], [2.3, F + .12], [2.3, F + .05], [.02, F + .05]], ['#c4c0b5', '#c4c0b5', '#8d928f', '#6f7a7c'], { sides: 26, smooth: false }); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; lathe(b, -.6 + 1.6 * cos(a), 6.8 + 1.6 * sin(a), [[.09, F], [.06, F + .22], [.01, F + .24]], '#c9ccca', { sides: 5 }); }
  // Steps of the audience, bowed towards the plaza, down to the stage.
  const bow = (k, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = -1 + 2 * i / n; return [(10.6 - k * 1.5) * t, -6.8 + (9.4 - k * 1.75) * sqrt(max(0, 1 - t * t))]; });
  for (let k = 0; k < 4; k++) { const P = [...bow(k), [-(10.6 - k * 1.5), -7.2], [10.6 - k * 1.5, -7.2]]; prism(b, bow(k).concat([[-(10.6 - k * 1.5), -7.2]].map(p => p)), F - .3, F + .95 - k * .3, k % 2 ? '#aaa697' : '#bbb6a6', { roofHex: k === 3 ? sand : k % 2 ? '#a5a08f' : '#c2bcaa' }); void P; }
  // Curved roof: a ring segment on two rows of columns, highest over the stage.
  const C = [1.5, 13.4], R1 = 26.6, R0 = 21.2, A0 = -PI + .38, A1 = -.42, n = 40, pt = (r, t) => [C[0] + r * cos(t), C[1] + r * sin(t)], top = u => F + 4.4 + 1.5 * sin(PI * u);
  sheet(b, (u, v) => { const [x, z] = pt(R1 + (R0 - R1) * v, A0 + (A1 - A0) * u); return [x, top(u) + .5 * sin(PI * v), z]; }, n, 4, (u, v) => (abs(v - .5) < .1 ? '#7d827b' : grey), { thick: .42, underHex: white });
  for (let i = 0; i <= 13; i++) { const u = .02 + i / 13 * .96, t = A0 + (A1 - A0) * u; for (const r of [R1 - .7, R0 + .7]) { const [x, z] = pt(r, t); lathe(b, x, z, [[.27, D], [.27, F], [.22, top(u) - .1]], white, { sides: 8 }); } const p = pt(R1 - .2, t), q = pt(R0 + .2, t); tube(b, [[p[0], top(u) - .32, p[1]], [q[0], top(u) - .32, q[1]]], .16, white, { sides: 5 }); tube(b, [[p[0], top(u) + .06, p[1]], [pt((R0 + R1) / 2, t)[0], top(u) + .56, pt((R0 + R1) / 2, t)[1]], [q[0], top(u) + .06, q[1]]], .05, '#a6aaa3', { sides: 3 }); }
  // Railing along the sea side of the stage, floor under the roof, name on the inner edge.
  for (let i = 0; i < 22; i++) { const a = A0 + (A1 - A0) * i / 22, c = A0 + (A1 - A0) * (i + 1) / 22; prism(b, [pt(R1, a), pt(R1, c), pt(R0, c), pt(R0, a)], D, F + .1, '#a9a497', { roofHex: '#b0ab9d' }); const p = pt(R1 - .5, a), q = pt(R1 - .5, c); if (i % 8 !== 3) { for (const y of [.55, 1.1]) tube(b, [[p[0], F + y, p[1]], [q[0], F + y, q[1]]], .04, white, { sides: 4 }); tube(b, [[p[0], F, p[1]], [p[0], F + 1.1, p[1]]], .05, white, { sides: 4 }); } }
  letters(b, '대천해수욕장', { x: 1.5, y: top(.5) + .35, z: -7.3, h: 1.7, bucket: LIT, hex: '#3b7ba0', depth: .3 }); box(b, -6, 9, top(.5) + .1, top(.5) + .4, -7.8, -7.3, white);
  // Benches, lamps, planting at the south end and the low store.
  for (const x of [-20, -14, 14, 20, 26]) { const y = up(x, 11.3); box(b, x - 1.1, x + 1.1, y - .2, y + .45, 11, 11.6, '#8b6a4b'); } for (const x of [-24, -10, 10, 24]) { tube(b, [[x, F - 1, 14.5], [x, F + 6, 14.5], [x, F + 6.4, 14]], .08, '#d3d5d1', { sides: 5 }); lathe(b, x, 14, [[.28, F + 6.2], [.3, F + 6.35], [.02, F + 6.5]], '#e4d9b4', { sides: 8, bucket: LIT }); }
  { const y = at([[38, 6]])[0]; block(b, 34.5, 42, 0, 6, D, y + 3.6, '#b9a89a', { roof: '#a7695c', par: .3 }); block(b, 34.8, 41.8, 6, 12, D, y + 3.4, '#cdbf9f', { roof: '#c9a566', par: .3 }); pane(b, left(34.5, .6, 5.4), 0, 4.8, y + .3, y + 2.8, .05, '#d9c99c', LIT); pane(b, front(35.4, 41.2, 12), 0, 5.8, y + .5, y + 2.7, .05, '#5d727a', GLASS); }
  trees(b, at, [[-33, 4], [-31, 12], [-37, 8], [-36, -1]], 1.1);
  await finishSite(b, { ...S, id: 'beach-boryeong-daecheon', name: '보령 대천 해수욕장 광장', en: 'Daecheon Beach Plaza', gu: '충남 보령시', enGu: 'Boryeong, Chungnam', lines: true, footprint: [[-39, -3], [-22, -4], [-11, -14.2], [1, -15.2], [14, -14.2], [27, -3], [43, -1], [43, 13], [20, 16.5], [2, 20.2], [-39, 17]], coll: [[34.5, 42, 0, 12, 3.6 + at([[38, 6]])[0]]],
    notes: SAT + 'The paved plaza between the beach and the street about 150 m south of the point used before, the nearest one in the imagery: a grey ring segment that throws a shadow, round an open air stage with bowed steps, and a round plate in the paving. The beach has several plazas; that the place means this one is an assumption. The ring is modelled as a roof on columns about 5 m high, which is read from its shadow only. Columns, railing, lettering, fountain jets, lamps, benches and the shop are estimates.' });
};

// ---- Wangheungsa temple site: bases of the wooden pagoda and the golden hall laid out on a bare terrace, approach path.
sites['ruin-buyeo-wangheungsaji'] = async () => {
  const b = builder(113), S = place({ lat: 36.296533, lon: 126.906662, ry: .2, town: false }), { at } = S;
  const stone = '#a49c8c', stone2 = '#8f8778', sand = '#bfa77e', gravel = '#a8a394';
  // A base: stone edge of separate blocks, rammed sandy top, sunk or raised foundation stones, a stair in the middle of the south side.
  const base = (x0, x1, z0, z1, h, nx, nz, o = {}) => {
    const g = at([[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, z1]]), y = max(...g) + h, d = min(...g) - 1.6, t = .55, Y = (x, z) => { const u = (x - x0) / (x1 - x0), v = (z - z0) / (z1 - z0); return (g[0] * (1 - u) + g[1] * u) * (1 - v) + (g[2] * (1 - u) + g[3] * u) * v + h; };
    prism(b, rect(x0 + .1, x1 - .1, z0 + .1, z1 - .1), d, (x, z) => Y(x, z) - .16, stone2); sheet(b, (u, v) => { const x = x0 + t + (x1 - x0 - 2 * t) * u, z = z0 + t + (z1 - z0 - 2 * t) * v; return [x, Y(x, z) - .06, z]; }, 6, 6, (u, v) => ((u * 6 + v * 6) % 2 < 1 ? sand : '#b8a077'));
    const run = (p, q) => { const f = wallFrame(p, q), n = round(f.L / 1.5); for (let i = 0; i < n; i++) { const j = (b.rng() - .5) * .05, u = f.L * i / n, c = f.L * (i + 1) / n, m = f.at((u + c) / 2, 0), y = Y(m[0], m[2]); rib(b, f, u + .02, c - .02, y - .3, y + j, -t, .1 + j, i % 3 ? stone : '#b1a999'); rib(b, f, u + .02 + (i % 2) * .3, c - .02, y - .75, y - .32, -.3, .02 + j, i % 2 ? stone2 : stone); } };
    run([x1, z1], [x0, z1]); run([x0, z0], [x1, z0]); run([x1, z0], [x1, z1]); run([x0, z1], [x0, z0]);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { if (o.skip?.(i, k)) continue; const x = x0 + 2 + (x1 - x0 - 4) * i / (nx - 1), z = z0 + 2 + (z1 - z0 - 4) * k / (nz - 1), r = .5 + b.rng() * .12, y = Y(x, z); lathe(b, x, z, [[r, y - .2], [r * .97, y + .1], [r * .6, y + .16], [.02, y + .16]], i + k & 1 ? '#aaa294' : '#9b9384', { sides: 8, sx: 1.1, smooth: false }); }
    const c = (x0 + x1) / 2, w = o.stair ?? 1.6, ys = y; void ys; { const y = Y(c, z1); const e = at([[c, z1 + 1.2]])[0]; for (let i = 0; i < 4; i++) { const Y = y - .02 - (y - e) * (i + 1) / 5; box(b, c - w, c + w, d, Y, z1 + .1 + i * .34, z1 + .1 + (i + 1) * .34, i % 2 ? stone : '#aca494', { bottom: false }); } for (const s of [-1, 1]) prism(b, rect(c + s * (w + .2) - .2, c + s * (w + .2) + .2, z1 + .1, z1 + 1.5), d, (x, z) => (z > z1 + 1 ? e + .12 : y), stone2, { top: false }), b.pushQuad(WALL, [c + s * (w + .2) - .2, e + .12, z1 + 1.5], [c + s * (w + .2) + .2, e + .12, z1 + 1.5], [c + s * (w + .2) + .2, y, z1 + .1], [c + s * (w + .2) - .2, y, z1 + .1], stone); }
    return Y((x0 + x1) / 2, (z0 + z1) / 2);
  };
  const yp = base(-7, 7, -7, 7, .55, 4, 4, { skip: (i, k) => (i === 1 || i === 2) && (k === 1 || k === 2) });
  prism(b, rect(-2.2, 2.2, -2.2, 2.2), yp - .5, yp + .02, stone2, { roofHex: '#a8946f' });
  // Centre stone of the pagoda with the slot for the reliquary.
  box(b, -.7, .7, yp - .3, yp + .06, -.75, .75, '#b3ab9c'); box(b, -.16, .16, yp + .06, yp + .1, -.45, -.2, '#4c463d');
  base(-11, 11.3, -31, -14.4, .6, 6, 5, { stair: 2.2, skip: (i, k) => i > 1 && i < 4 && k === 2 }); base(-76, -52, -47, -27, .45, 7, 5, { stair: 2 });
  // Terrace wall across the site, open where the path passes.
  const wallRun = (x0, x1, z) => { const n = round((x1 - x0) / 4), g = at(row(x0, x1, z + .6, n)), G = at(row(x0, x1, z - .8, n)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, f = front(a, c, z), y = max(G[i], G[i + 1]) + .25, d = min(g[i], g[i + 1]) - 2.4; box(b, a, c, d, y, z - .7, z, stone2); for (let r = 0; r < 3; r++) for (let u = r % 2 * .45, k = 0; u < f.L - .2; u += .9 + (k++ % 3) * .2) pane(b, f, u + .03, min(f.L, u + .9), y - .42 * (r + 1), y - .42 * r - .04, .05 + b.rng() * .05, ['#a39b8b', '#938b7b', '#b0a898'][(k + r) % 3]); } };
  wallRun(-70, -4, 22.5); wallRun(4, 36, 22.5);
  // Gravel approach with a stone border.
  { const L = [11, 44], g = at(Array.from({ length: 12 }, (_, i) => [0, L[0] + 3 * i])); sheet(b, (u, v) => { const i = min(10, floor(v * 11)), t = v * 11 - i; return [-2.6 + 5.2 * u, g[i] * (1 - t) + g[i + 1] * t + .07, L[0] + 33 * v]; }, 1, 11, gravel, { thick: .5 }); for (const x of [-2.8, 2.8]) for (let i = 0; i < 11; i++) tube(b, [[x, g[i] + .05, L[0] + 3 * i], [x, g[i + 1] + .05, L[0] + 3 * i + 3]], .13, stone, { sides: 4 }); }
  // Board and low markers of the galleries either side.
  { const y = at([[7, 14]])[0]; for (const x of [5.9, 8.1]) box(b, x - .07, x + .07, y - .8, y + 1.5, 13.9, 14.1, '#5b4c3f'); box(b, 5.7, 8.3, y + .75, y + 1.9, 13.86, 14.14, '#6d5a49', { bottom: true }); pane(b, front(5.85, 8.15, 14.15), 0, 2.3, y + .87, y + 1.78, .01, '#cfc7b4'); letters(b, '왕흥사지', { x: 7, y: y + 1.35, z: 14.17, h: .28, hex: '#4a4037', depth: .02 }); }
  for (const s of [-1, 1]) { const Z = Array.from({ length: 11 }, (_, i) => -34 + i * 4.6), g = at(Z.flatMap(z => [[s * 19, z], [s * 23, z]])); Z.forEach((z, i) => { for (const [k, x] of [[0, s * 19], [1, s * 23]]) { const y = g[i * 2 + k]; lathe(b, x, z, [[.42, y - .6], [.4, y + .1], [.02, y + .15]], i % 2 ? stone : '#9b9384', { sides: 7, smooth: false }); } }); }
  await finishSite(b, { ...S, id: 'ruin-buyeo-wangheungsaji', name: '부여 왕흥사지 유적', en: 'Wangheungsa Temple Site, Buyeo', gu: '충남 부여군', enGu: 'Buyeo, Chungnam', town: false, footprint: [[-77.5, -48.5], [-50.5, -48.5], [-12.5, -36], [27, -36], [37, 23.5], [3.5, 45], [-3.5, 45], [-71, 23.5], [-77.5, -25]], coll: [[5.7, 8.3, 13.86, 14.14, 1.6]],
    notes: SAT + 'Baekje royal temple of 577 known from excavation. Documented: pagoda and main hall on one north to south line, pagoda base 14 x 14 m, main hall base 22.7 x 16.6 m, stone embankment in front (https://encykorea.aks.ac.kr/Article/E0039190), galleries 19 m from the pagoda, steps 2 m wide, a central foundation stone with a reliquary slot (https://koreascience.kr/article/JAKO201020733088277.pdf). The imagery shows three sandy rectangles on a bare terrace: a square one of about 14 m, taken for the pagoda, one of about 22 x 17 m behind it, taken for the main hall, and one further west of about 24 x 20 m whose use is not known. The gravel approach, the line of the terrace wall and the bare ground follow the imagery. Moved about 65 m onto the pagoda base. On site the central stone lies buried. The edging stones, the height of the bases, which follow the slope of the ground data, foundation stones, stairs, gallery stones, wall courses and the board are estimates, not a survey of the excavation.' });
};

// ---- Ugeumchi battle site: the memorial tower of the Donghak army on its stone terrace, a clay dome, a cairn and a low earth wall.
sites['ancient-gongju-ugeumchi'] = async () => {
  const b = builder(118), S = place({ lat: 36.432724, lon: 127.111899, ry: 2.43, town: false }), { at } = S;
  const g1 = '#a9a49a', g2 = '#9b968c', g3 = '#b5b0a6', joint = '#837e75', cap = '#b9b4aa', moss = '#56663c', clay = '#b4683c', crack = '#d2ab84';
  // Terrace of cut stone in three courses, its corners cut, with a lighter coping.
  const cut = (x, z, c) => [[-x + c, -z], [x - c, -z], [x, -z + c], [x, z - c], [x - c, z], [-x + c, z], [-x, z - c], [-x, -z + c]], T = 1.05, A = cut(3.7, 3, 1), O = outward(A);
  prism(b, A, -6, T, g1, { top: false }); prism(b, cut(3.85, 3.15, 1.05), T, T + .16, cap, { bottom: true });
  O.forEach((p, i) => { const f = wallFrame(p, O[(i + 1) % 8]), n = max(1, round(f.L / .95)), w = f.L / n; for (let k = 0; k < 4; k++) { for (let c = 0; c < n; c++) pane(b, f, c * w + .02, (c + 1) * w - .02, k * .35 - .33, k * .35 - .02, .02, [g1, g2, g3, '#a09a8e'][(c * 3 + k * 5 + i) % 4]); } });
  // Steps down to the falling lawn with sloping stone cheeks in front.
  for (let k = 0; k < 13; k++) box(b, -1.05, 1.05, -5, T + .16 - (k + 1) * .19, 3 + k * .32, 3 + (k + 1) * .32 + .02, k % 2 ? g3 : cap);
  for (const s of [-1, 1]) { const x0 = s * 1.2 - .15, x1 = s * 1.2 + .15, z0 = 3.1, z1 = 7.3, y0 = T + .3, y1 = -1.15, q = (x, y, z) => [x, y, z]; b.pushQuad(WALL, q(x0, y1, z1), q(x1, y1, z1), q(x1, y0, z0), q(x0, y0, z0), cap); b.pushQuad(WALL, q(x1, -5, z1), q(x1, -5, z0), q(x1, y0, z0), q(x1, y1, z1), g1); b.pushQuad(WALL, q(x0, -5, z0), q(x0, -5, z1), q(x0, y1, z1), q(x0, y0, z0), g1); pane(b, front(x0, x1, z1), 0, x1 - x0, -5, y1, 0, g2); }
  // Second low step and the block that carries the tower.
  const B = T + .16; box(b, -2.1, 2.1, B, B + .22, -1.75, 1.75, cap); const C = B + .22;
  box(b, -.8, .8, C, C + 1.75, -1.15, 1.15, g1); box(b, -1.25, 1.25, C, C + 1.55, -.72, .72, g3); for (const y of [.55, 1.1]) for (const f of [front(-.8, .8, 1.15), back(-.8, .8, -1.15), right(.8, -1.15, 1.15), left(-.8, -1.15, 1.15), front(-1.25, 1.25, .72), back(-1.25, 1.25, -.72), right(1.25, -.72, .72), left(-1.25, -.72, .72)]) pane(b, f, 0, f.L, C + y - .015, C + y + .015, .008, joint);
  box(b, -.95, .95, C + .75, C + 1.72, 1.15, 1.33, '#4b4e50', { bottom: true }); for (let k = 0; k < 6; k++) pane(b, front(-.95, .95, 1.33), .2, 1.7 - (k % 3) * .15, C + .87 + k * .13, C + .92 + k * .13, .01, '#8b8d8b'); box(b, -.95, .95, C, C + .75, 1.15, 1.25, g3);
  // Tower: a cross shaped shaft of stone blocks with broken corners, a little narrower at the top.
  const top = C + 7.4, shaft = (P, y0, y1, h) => { const Q = outward(P); for (let y = y0, k = 0; y < y1 - .01; k++) { const e = min(y1, y + h); prism(b, Q, y, e, [g1, g3, g2, g3, g1][k % 5], { top: e >= y1 - .01, roofHex: cap }); Q.forEach((p, i) => { const f = wallFrame(p, Q[(i + 1) % Q.length]); if (f.L > .2) pane(b, f, 0, f.L, e - .025, e, .008, joint); }); y = e; } };
  shaft([[-.5, -.62], [.5, -.62], [.62, -.5], [.62, .42], [.5, .55], [-.5, .55], [-.62, .42], [-.62, -.5]], C + 1.75, top - .28, .98);
  shaft([[-.36, .55], [.36, .55], [.36, .82], [-.36, .82]], C + 1.75, top - .5, .98); shaft([[-.8, -.3], [.8, -.3], [.8, .22], [-.8, .22]], C + 1.55, top - .75, .98);
  prism(b, [[-.36, -.5], [.36, -.5], [.48, -.38], [.48, .3], [.36, .42], [-.36, .42], [-.48, .3], [-.48, -.38]], top - .28, top, g3, { roofHex: cap });
  // Tall green plate with the name of the tower, read downwards.
  box(b, -.3, .3, C + 3.55, top - 1.05, .82, .9, moss, { bottom: true }); [...'동학혁명군위령탑'].forEach((c, k) => letters(b, c, { x: 0, y: top - 1.45 - k * .355, z: .9, h: .29, hex: '#c9cbb0', depth: .025, weight: .13 }));
  // Information plate on the terrace edge and one at the lawn.
  for (const [x, z] of [[-3.1, 3.9], [4.4, -2.2]]) { const y = at([[x, z]])[0]; b.pushQuad(WALL, [x - .35, y + 1, z + .22], [x + .35, y + 1, z + .22], [x + .35, y + 1.22, z - .2], [x - .35, y + 1.22, z - .2], '#2f3336'); b.pushQuad(WALL, [x + .35, y + .97, z + .22], [x - .35, y + .97, z + .22], [x - .35, y + 1.19, z - .2], [x + .35, y + 1.19, z - .2], '#45494c'); box(b, x - .2, x + .2, y - 2, y + 1.02, z - .05, z + .05, '#3a3e41'); }
  // Clay dome like an upturned jar: open at the top, small dark openings at its foot, pale cracks.
  { const cx = 1.2, cz = -7.6, y = min(...at([[cx - 2.4, cz], [cx + 2.4, cz], [cx, cz - 2.4], [cx, cz + 2.4], [cx, cz]])) + .25, prof = [[2.55, 0], [2.5, .45], [2.36, .95], [2.14, 1.5], [1.82, 2.1], [1.42, 2.65], [1.05, 3.05], [.88, 3.25], [.9, 3.62]], R = h => { let k = 0; while (k < prof.length - 2 && prof[k + 1][1] < h) k++; const [r0, h0] = prof[k], [r1, h1] = prof[k + 1]; return r0 + (r1 - r0) * (h - h0) / (h1 - h0); }, pt = (a, h, d = .02) => { const r = R(h) + d; return [cx + r * cos(a), y + h, cz + r * sin(a)]; };
    lathe(b, cx, cz, [[2.6, y - 4], [2.6, y - .02], ...prof.map(([r, h]) => [r, y + h]), [.74, y + 3.62], [.7, y + 2.9]], (k, i) => [clay, '#ba6d40', '#ad6239', '#b76a3d'][(k * 2 + i * 3) % 4], { sides: 28 }); lathe(b, cx, cz, [[.72, y + 3], [.02, y + 3]], '#2a211c', { sides: 12 });
    for (let k = 0; k < 6; k++) { const a = .35 + k * PI / 3, w = .13; for (const [h0, h1, d, c] of [[0, .62, .03, '#8a4a2a'], [0, .56, .05, '#1f1a17']]) { const e = c === '#1f1a17' ? w : w + .025; b.pushQuad(WALL, pt(a + e, h0, d), pt(a - e, h0, d), pt(a - e, h1, d), pt(a + e, h1, d), c); } }
    const rnd = b.rng; for (let k = 0; k < 9; k++) { let a = k * .72 + rnd() * .3, h = .9 + rnd() * 1.6; for (let m = 0; m < 5; m++) { const c = a + (rnd() - .4) * .34, q = max(.75, min(3, h + (rnd() - .5) * .75)), t = .018, dh = q - h, da = (c - a) * 2, l = hypot(dh, da) || 1, na = t * dh / l / 2, nh = -t * da / l; const Q = [pt(a - na, h - nh, .025), pt(a + na, h + nh, .025), pt(c + na, q + nh, .025), pt(c - na, q - nh, .025)], ux = Q[1].map((v, i) => v - Q[0][i]), uy = Q[2].map((v, i) => v - Q[0][i]), nx = ux[1] * uy[2] - ux[2] * uy[1], nz = ux[0] * uy[1] - ux[1] * uy[0]; b.pushQuad(WALL, ...(nx * cos(a) + nz * sin(a) > 0 ? Q : [...Q].reverse()), crack); a = c; h = q; } } }
  // Cairn of field stones.
  { const cx = 5.9, cz = 1, y = at([[cx, cz]])[0]; lathe(b, cx, cz, [[.72, y - 1.5], [.7, y + .1], [.02, y + 1.3]], '#6f675b', { sides: 10 }); for (let k = 0; k < 9; k++) { const h = k * .145, r = .74 * (1 - h / 1.42), n = max(4, round(r * 17)); for (let i = 0; i < n; i++) { const a = (i + (k % 2) / 2) / n * 2 * PI, s = .105 + b.rng() * .045, X = cx + r * cos(a), Z = cz + r * sin(a), Y = y + h + .07, V = [[X + s * cos(a), Y, Z + s * sin(a)], [X - s * sin(a), Y - .02, Z + s * cos(a)], [X + s * sin(a), Y + .01, Z - s * cos(a)], [X, Y + s * .8, Z], [X, Y - s * .8, Z]], c = ['#8a8172', '#776e61', '#9a9080', '#6b6358'][(i * 3 + k) % 4]; b.pushTri(WALL, V[1], V[3], V[0], c); b.pushTri(WALL, V[3], V[2], V[0], c); b.pushTri(WALL, V[2], V[4], V[0], c); b.pushTri(WALL, V[4], V[1], V[0], c); } } }
  // Low wall of rammed earth.
  { const p = [7, -2.4], q = [9.6, 4], f = wallFrame(q, p), nrm = (u, d) => { const v = f.at(u, 0, d); return [v[0], v[2]]; }, n = 10; for (let i = 0; i < n; i++) { const a = f.L * i / n, c = f.L * (i + 1) / n, P = [nrm(a, .2), nrm(c, .2), nrm(c, -.2), nrm(a, -.2)], y = at([nrm((a + c) / 2, 0)])[0]; prism(b, P, y - 2, y + .74, ['#a8794f', '#b0835a', '#a07148'][i % 3], { roofHex: '#b98d63' }); } }
  // Path to the steps.
  { const G = at(Array.from({ length: 10 }, (_, i) => [[-1.1, 7.1 + i * 1.4], [1.1, 7.1 + i * 1.4]]).flat()); for (let i = 0; i < 9; i++) { const z0 = 7.1 + i * 1.4, z1 = z0 + 1.4, [a, c, d, e] = [G[i * 2], G[i * 2 + 1], G[i * 2 + 2], G[i * 2 + 3]].map(v => v + .06); b.pushQuad(WALL, [-1.1, d, z1], [1.1, e, z1], [1.1, c, z0], [-1.1, a, z0], i % 2 ? '#9d978b' : '#a59f93'); } }
  trees(b, at, [[-8, -7.5], [-3.6, -10.5], [6.5, -9.5], [11.5, -5]], 1.15);
  await finishSite(b, { ...S, id: 'ancient-gongju-ugeumchi', name: '공주 우금치 전적지', en: 'Ugeumchi Battle Site and Donghak Memorial Tower', gu: '충남 공주시', enGu: 'Gongju, Chungnam', footprint: [[-9.5, -9], [-4, -12], [8, -11], [13, -6], [11, 5], [2, 20], [-2, 20], [-6, 5]],
    coll: [[-3.85, 3.85, -3.15, 3.1, 1.2], [-1.25, 1.25, -1.15, 1.15, 8.8], { pts: ellipse(1.2, -7.6, 2.6, 2.6, 10), h: 4 }, { pts: ellipse(5.9, 1, .7, .7, 6), h: 1 }],
    notes: 'Memorial tower of the Donghak army at the Ugeumchi battle site (battle of 1894, tower of 1973, https://www.gongju.go.kr/prog/tursmCn/tour/sub02_03/view.do?cntno=39). Position compared with satellite imagery: moved about 65 m onto the pale terrace at the end of the path in the clearing; the steps are taken to face that path. Front compared with a public photograph (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=ba5b96cb-a06a-42ff-a000-4c038c37e091), which shows the cross shaped granite shaft with a tall green name plate, its block with a dark tablet, the stone terrace with cut corners and cheeked steps, the cracked clay coloured dome behind it on the left, the cairn and the low earth wall on the right. No size is published: all sizes (tower about 8.8 m above the lawn) are estimated from the steps in the photograph, and the places of dome, cairn and wall are estimates from its perspective. The name plate is set in Korean letters. The lines on the tablet are not text.' });
};

for (const [id, make] of Object.entries(sites)) if (!only.length || only.includes(id)) await make();
