// Leisure places in Chungnam and Chungbuk, set on the real site found in satellite imagery and compared with photographs.
// Run: node scripts/regional-landmarks/chungcheong/leisure-places.mjs [id ...]
import { createHeritageBuilder, latLonToXZ, addKoreanPine, addZelkovaTree } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, flat, prism, pane, rib, wallFrame, tube, lathe, letters, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { min, max, sin, cos, PI, hypot, round } = Math;
const builder = seed => createHeritageBuilder({ seed, emissive: [.8, .68, .45], waterOpts: { rough: .16, metal: .35 } });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .3, ...o });
// Ground at local points, relative to the anchor, as the game shows it.
const ground = (lat, lon, ry, pts, town) => {
  const [X, Z] = latLonToXZ(lat, lon), H = groundAt([[0, 0], ...pts].map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; }), town);
  return H.slice(1).map(h => h - H[0]);
};
// A quad facing the side of n.
const facing = (b, bucket, q, n, hex) => {
  const [a, c, d] = q, u = c.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]);
  const k = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2];
  b.pushQuad(bucket, ...(k < 0 ? [...q].reverse() : q), hex);
};
// Paving that follows the ground: cells of an outline grid, hex(i, j) gives the colour, null leaves the cell out.
function paving(b, xs, zs, y, hex) {
  const n = xs.length;
  for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < n; i++) {
    const c = hex(i, j); if (!c) continue;
    const at = (a, d) => [xs[a], y[d * n + a], zs[d]];
    facing(b, WALL, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], [0, 1, 0], c);
  }
}

// Yeongdong Wine Tunnel: the bottle-shaped steel gate, the curved ticket hall and the long barrel-plank wall. Front looks east-north-east to the road.
sites['rural-yeongdong-wine'] = async () => {
  const b = builder(81), lat = 36.161858, lon = 127.7852, ry = 2.12;
  const maroon = '#5a2622', brown = '#4b342c', plank = '#c9a084', gold = '#c8963f', steel = '#8fb0c9', dark = '#33302e', red = '#b3262b';
  // Bottle: outline of the steel frame, half width at height y.
  const half = y => (y < 8.6 ? 2.15 : y > 12 ? .86 : .86 + 1.29 * cos((y - 8.6) / 3.4 * PI / 2) ** .8), top = 16;
  const ys = [4, 6.5, 8.6, 9.3, 10, 10.6, 11.2, 11.6, 11.9, 12.2, 14, top];
  for (const z of [-.45, .45]) for (const s of [-1, 1]) tube(b, ys.map(y => [s * half(y), y, z]), .17, steel, { sides: 6 });
  for (const s of [-1, 1]) for (let i = 0; i + 1 < ys.length; i++) facing(b, WALL, [[s * half(ys[i]), ys[i], -.45], [s * half(ys[i]), ys[i], .45], [s * half(ys[i + 1]), ys[i + 1], .45], [s * half(ys[i + 1]), ys[i + 1], -.45]], [s, .2, 0], '#7d9fba');
  box(b, -.98, .98, top - .1, top + .25, -.6, .6, steel);
  tube(b, [[.55, top, 0], [.55, top + 2.1, 0]], .035, '#9aa3a8', { sides: 4 });
  for (const x of [-1.7, -1.28, -.86, -.43, 0, .43, .86, 1.28, 1.7]) {
    let y1 = top; for (let y = 8; y < top; y += .1) if (half(y) < Math.abs(x) + .1) { y1 = y; break; }
    tube(b, [[x, 4.4, 0], [x, y1, 0]], .075, '#c3ccd2', { sides: 5 });
  }
  for (const [c, y, h] of [['영', 12.05, .62], ['와', 10.75, 1], ['인', 9.62, 1], ['터', 8.5, 1], ['널', 7.38, 1]]) letters(b, c, { x: c === '영' ? -.36 : 0, y, z: .5, h, hex: red, bucket: LIT, depth: .16, weight: .15 });
  letters(b, '동', { x: .36, y: 12.05, z: .5, h: .62, hex: red, bucket: LIT, depth: .16, weight: .15 });
  // Sign board with a round corner, on the portal.
  box(b, -2.2, 2.2, 4.2, 6.5, -.2, .7, maroon);
  { const n = 14, P = Array.from({ length: n }, (_, i) => [1.3 + .62 * cos(2 * PI * i / n), 6.75 + .62 * sin(2 * PI * i / n)]);
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; b.pushTri(WALL, [1.3, 6.75, .7], [p[0], p[1], .7], [q[0], q[1], .7], maroon); b.pushTri(WALL, [1.3, 6.75, .1], [q[0], q[1], .1], [p[0], p[1], .1], maroon); facing(b, WALL, [[...p, .1], [...q, .1], [...q, .7], [...p, .7]], [p[0] - 1.3, p[1] - 6.75, 0], maroon); } }
  letters(b, 'YEONG DONG', { x: .5, y: 5.75, z: .72, h: .38, hex: '#e9dcc4', bucket: LIT, depth: .05 });
  letters(b, 'WINE TUNNEL', { x: 0, y: 4.85, z: .72, h: .46, hex: '#e9dcc4', bucket: LIT, depth: .06 });
  box(b, -2.2, 2.2, 3.85, 4.2, -.2, .75, gold);
  // Portal in dark stone with glass doors, barrels at both sides. The tunnel mound rises behind.
  box(b, -2.5, 2.5, -7, 4, -7, -.6, '#4a4744'); box(b, -2.5, -1.35, -7, 3.9, -.6, .3, dark); box(b, 1.35, 2.5, -7, 3.9, -.6, .3, dark); box(b, -1.35, 1.35, 2.75, 3.9, -.6, .3, dark);
  const door = wallFrame([1.35, -.55], [-1.35, -.55]); pane(b, door, 0, 2.7, .05, 2.75, 0, '#6e7c80', LIT);
  for (const u of [.02, .68, 1.32, 1.96, 2.6]) rib(b, door, u, u + .07, .05, 2.75, 0, .08, '#b9bfc2', { under: false });
  letters(b, '입구', { x: 0, y: 3.05, z: .32, h: .42, hex: '#e8e4da', bucket: LIT, depth: .05 });
  const barrel = (x, y, z, r = .36, h = .95) => { lathe(b, x, z, [[r * .8, y - 1.4], [r * .8, y], [r, y + h * .3], [r, y + h * .7], [r * .8, y + h], [.01, y + h]], (k, i) => (k === 2 ? '#8d5f38' : i % 2 ? '#7c5130' : '#6d4629'), { sides: 12 }); for (const t of [.22, .74]) lathe(b, x, z, [[r * .99, y + h * t], [r * 1.03, y + h * (t + .07)]], '#3d3a38', { sides: 12 }); };
  barrel(-1.85, 0, .85); barrel(1.85, 0, .85); barrel(-2.55, -.1, 1.15);
  // Ticket hall: three bulging bays under a tall maroon fascia edged in gold, white roof. Outline from satellite imagery.
  const bays = [[-2.9, -10.6, 1.3], [-10.6, -18, 1.7], [-18, -26.4, 2]], front = [];
  for (const [a, c, k] of bays) for (let i = 0; i < 9; i++) { const t = i / 9; front.push([a + (c - a) * t, -1.9 + k * sin(PI * t) - (a < -17 ? 1.8 * t : 0)]); }
  front.push([-26.4, -3.7]);
  const P = [...front, [-28.4, -7], [-28, -11.4], [-14, -11.6], [-2.9, -9.6]];
  const F0 = -.9;   // floor of the hall, below the tunnel floor
  prism(b, P, -8, 5.9, '#7b5a49', { roofHex: '#e6e6e2' });
  const nF = front.length;
  for (let i = 0; i + 1 < nF; i++) {
    const f = wallFrame(front[i], front[i + 1]), bay = Math.floor(i / 9), g = (i % 9), L = f.L;
    // wallFrame faces out for edges in outline order; the front runs from right to left, so out is +z.
    rib(b, f, 0, L, 3.9, 6.3, 0, .5, maroon, { ends: false }); rib(b, f, 0, L, 3.45, 3.9, 0, .58, gold, { ends: false }); rib(b, f, 0, L, 6.3, 6.62, 0, .6, bay === 2 ? '#7c3a30' : gold, { ends: false });
    if (bay === 2) for (let k = 0; k < 3; k++) rib(b, f, L * (k + .2) / 3, L * (k + .62) / 3, -2.6, 3.45, .1, .42, '#b59a73', { under: false });
    if (bay === 2) pane(b, f, 0, L, -2.4, 3.45, .04, '#2e2927');
    else if (g >= 2 && g <= 6) { pane(b, f, 0, L, F0 + 1.1, F0 + 2.9, .06, bay ? '#8fa6b2' : '#d9e2e4', LIT); rib(b, f, 0, L, F0 + .95, F0 + 1.1, 0, .3, gold, { ends: false }); rib(b, f, 0, L, F0 + 2.9, F0 + 3.15, 0, .16, gold, { ends: false }); rib(b, f, 0, .07, F0 + 1.1, F0 + 2.9, .05, .12, '#efe9dc', { under: false }); }
    else pane(b, f, 0, L, -2.6, 3.45, .04, dark);
  }
  // Letters follow the curved fascia one by one.
  const along = (text, a, c, k, y, h, hex, drop = 0) => [...text].forEach((ch, i) => { const n = text.length, t = .5 + (i - (n - 1) / 2) * h * 1.25 / (c - a) , x = a + (c - a) * t, z = -1.9 + k * sin(PI * t) - drop * (1 - t), s = -k * PI * cos(PI * t) / (c - a) * -1, q = hypot(1, s);
    letters(b, ch, { x: x - s / q * .55, y, z: z + .62, h, hex, bucket: LIT, dir: [1 / q, s / q], depth: .1, weight: .13 }); });
  along('영동와인터널', -26.4, -18, 2, 4.6, .85, '#f0ece2', 1.8);
  along('매표소', -10.6, -2.9, 1.3, 2.55, .42, '#f0ece2');
  // Right: the long wall of barrel planks with ivy below, running forward to the road side, flat walk on top.
  const A = [2.5, .3], B = [25.6, 20], w = wallFrame(B, A), W = w.L, dirX = (A[0] - B[0]) / W, dirZ = (A[1] - B[1]) / W, back = 5;
  const off = p => [p[0] - dirZ * back, p[1] + dirX * back];
  const Q = [A, B, off(B), off(A)], y1 = 6.4;
  prism(b, Q, -9, y1, '#8a7566', { roofHex: '#b9b2a6' });
  const gw = u => { const [x, , z] = w.at(u, 0, .6); return ground(lat, lon, ry, [[x, z]], true)[0]; };
  const N = 26, GH = Array.from({ length: N + 1 }, (_, i) => gw(W * i / N));
  for (let i = 0; i < N; i++) {
    const u0 = W * i / N, u1 = W * (i + 1) / N, near = u1 > W - 7.5;
    if (near) for (let k = 0; k < 8; k++) pane(b, w, u0, u1, y1 - (k + 1) * 1.15, y1 - k * 1.15, .1, k % 2 ? plank : brown);
    else {
      for (let k = 0; k < 2; k++) pane(b, w, u0 + (u1 - u0) * k / 2 + .02, u0 + (u1 - u0) * (k + 1) / 2 - .02, 3.4, 5.6, .1, (i + k) % 3 ? plank : '#bd9276');
      // Ivy: small leaning leaves in several greens.
      const g0 = min(GH[i], GH[i + 1]) - .4, rows = 9;
      for (let r = 0; r < rows; r++) for (let k = 0; k < 2; k++) { const v0 = g0 + (2.8 - g0) * r / rows, v1 = g0 + (2.8 - g0) * (r + 1.15) / rows, a = u0 + (u1 - u0) * k / 2, c = u0 + (u1 - u0) * (k + 1) / 2, d = .1 + b.rng() * .1, e = .16 + b.rng() * .16; b.pushQuad(WALL, w.at(c, v0, e), w.at(a, v0, d), w.at(a, v1, d + .05), w.at(c, v1, e - .06), ['#4f7a34', '#5f8c3d', '#436b2e', '#6f9a48'][Math.floor(b.rng() * 4)]); }
    }
  }
  const e = W - 7.5; rib(b, w, 0, e, 5.6, 6.4, 0, .32, brown); rib(b, w, 0, e, 2.75, 3.4, 0, .32, brown); rib(b, w, e, W, 6.2, 6.6, 0, .3, brown);
  for (let u = .8; u < e; u += 2.1) for (const y of [6, 3.08]) { const p = w.at(u, y, .32), q = w.at(u, y, .5); tube(b, [p, q], .13, '#2a2322', { sides: 6 }); }
  rib(b, w, e - .7, e + .7, -5, 5, 0, .55, dark); rib(b, w, e - .16, e + .16, -.5, 4.2, .55, .7, '#a87443');
  // Barrel shaped boards on the ivy.
  for (const [i, u] of [4.2, 8.6, 13].entries()) { const y0 = max(gw(u) + .9, -4), H = 1.9, half2 = t => .85 + .22 * sin(PI * t); for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, a = half2(t0), c = half2(t1); for (const [s, d, hex] of [[1, .42, k === 0 || k === 5 || k === 2 ? '#8a5a2c' : gold], [.72, .46, k && k < 5 ? ['#d8d2c2', '#5a3a63', '#dfe3df'][i] : null]]) if (hex) b.pushQuad(WALL, w.at(u + a * s, y0 + H * t0, d), w.at(u - a * s, y0 + H * t0, d), w.at(u - c * s, y0 + H * t1, d), w.at(u + c * s, y0 + H * t1, d), hex); } rib(b, w, u - .7, u + .7, y0 + .3, y0 + H - .3, .05, .4, brown); }
  // Forecourt: grey slabs with the red walk to the door, following the ground down to the road.
  const xs = [-27, -23, -19, -15, -11, -7, -4.4, -1.7, 1.7, 4.4, 8, 12, 16, 20, 24], zs = [-1.6, 1, 3, 6, 9, 12, 15, 18];
  const wallZ = x => A[1] + (x - A[0]) * (B[1] - A[1]) / (B[0] - A[0]);
  const yy = ground(lat, lon, ry, zs.flatMap(z => xs.map(x => [x, z])), true).map((h, i) => (Math.floor(i / xs.length) < 2 && xs[i % xs.length] > -5 ? max(0.02, h + .1) : h + .14));
  paving(b, xs, zs, yy, (i, j) => { const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2; if (x > 2.5 && z < wallZ(x) - 1.5) return null; return i === 7 ? (j % 2 ? '#a5564a' : '#9c4f45') : (i + j) % 2 ? '#a9aaa8' : '#b4b5b2'; });
  { const n = xs.length, j = zs.length - 1; for (let i = 0; i + 1 < n; i++) facing(b, WALL, [[xs[i], yy[j * n + i], zs[j]], [xs[i + 1], yy[j * n + i + 1], zs[j]], [xs[i + 1], yy[j * n + i + 1] - 1.5, zs[j]], [xs[i], yy[j * n + i] - 1.5, zs[j]]], [0, 0, 1], '#8f908d'); }
  for (const [x, z, s] of [[-6, -14.5, 1.1], [-15, -15.5, 1.2], [5, -9, 1], [-23, -14.8, 1]]) addKoreanPine(b, { x, z, y: ground(lat, lon, ry, [[x, z]], true)[0] - .2, scale: s, seed: round(x * 7 + 99), detail: 'low' });
  await finishSite(b, { id: 'rural-yeongdong-wine', name: '영동 와인터널 광장', en: 'Yeongdong Wine Tunnel', gu: '충북 영동군', enGu: 'Yeongdong, Chungbuk', lat, lon, ry, maxTris: 9000, lines: true,
    footprint: [[-29.5, -17], [7, -17], [29.5, 15.5], [26, 20.5], [-28, 18.8]],
    coll: [[-2.5, -1.35, -7, .4, 6.5], [1.35, 2.5, -7, .4, 6.5], [-1.35, 1.35, -7, -.6, 4], { pts: P.filter((_, i) => i % 3 === 0 || i >= nF - 1), h: 6.6 }, { pts: Q, h: 6.6 }],
    notes: 'Moved about 1.9 km to the real site at Yeongdong Healing-ro 30 (coordinates listed at https://xn--ok0b236bp0a.com/place/26816). Position, heading and outline of the white-roofed ticket hall with its scalloped front and of the plank wall compared with satellite imagery. Front compared with a public photograph at https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=b04448f8-1f5e-4869-8187-9fb5687f1685: steel bottle with red letters over the door, maroon sign board, curved maroon and gold fascia with ticket windows, slatted left bay, wall of barrel planks over ivy with barrel boards, red walk. Estimates: all heights (bottle 16 m scaled from the door), depth of the portal, number of planks and boards, rear walls, trees and forecourt edges. The 420 m tunnel behind the door is not modelled.' });
};

// Taean Farm Kamille herb garden: the round garden cut like a cake, four orange-roofed guest houses on the hill and the ivy gate by the road.
sites['rural-taean-herb'] = async () => {
  const b = builder(82), lat = 36.686684, lon = 126.2826, ry = 0, town = false;
  const g = (x, z) => ground(lat, lon, ry, [[x, z]], town)[0];
  // Frame at (cx, cz) turned by a: p(u, v) with v to its front.
  const frame = (cx, cz, a) => (u, v) => [cx + u * cos(a) + v * sin(a), cz - u * sin(a) + v * cos(a)];
  const slab = (T, u0, u1, y0, y1, v0, v1, hex, o = {}) => prism(b, [T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)], y0, y1, hex, { bottom: true, ...o });
  const P3 = (T, u, y, v) => { const [x, z] = T(u, v); return [x, y, z]; };
  const coll = [], cream = '#e6dcc6', tile = ['#d9683a', '#c95a30'];
  // Guest houses: two storeys, gable roof in orange tile with rows of tiles, terrace over the porch.
  const house = (cx, cz, w, d, a, wall) => {
    const T = frame(cx, cz, a), y = g(cx, cz) + .25, H = 5.4, R = 2.3, hw = w / 2, hd = d / 2, n = [sin(a), cos(a)], m = [cos(a), -sin(a)];
    const Q = [T(-hw, -hd), T(hw, -hd), T(hw, hd), T(-hw, hd)];
    prism(b, Q, y - 3, y + H, wall, { top: false }); prism(b, [T(-hw - .08, -hd - .08), T(hw + .08, -hd - .08), T(hw + .08, hd + .08), T(-hw - .08, hd + .08)], y - 3, y + .5, '#a48f78');
    for (const s of [-1, 1]) {
      facing(b, WALL, [P3(T, -hw, y + H, s * hd), P3(T, hw, y + H, s * hd), P3(T, 0, y + H + R, s * hd), P3(T, 0, y + H + R, s * hd)].slice(0, 3).concat([P3(T, -hw, y + H, s * hd)]), [n[0] * s, 0, n[1] * s], wall);
      const eu = s * (hw + .55), ey = y + H - .55 * R / hw, N = 9;
      for (let i = 0; i < N; i++) { const v0 = -hd - .5 + (d + 1) * i / N, v1 = -hd - .5 + (d + 1) * (i + 1) / N;
        facing(b, WALL, [P3(T, eu, ey, v0), P3(T, eu, ey, v1), P3(T, 0, y + H + R + .12, v1), P3(T, 0, y + H + R + .12, v0)], [m[0] * s, 1, m[1] * s], tile[i % 2]);
        if (i % 3 === 0) tube(b, [P3(T, eu, ey + .04, v0), P3(T, 0, y + H + R + .16, v0)], .07, '#b9502b', { sides: 4 }); }
      facing(b, WALL, [P3(T, eu, ey - .15, -hd - .5), P3(T, eu, ey - .15, hd + .5), P3(T, 0, y + H + R - .05, hd + .5), P3(T, 0, y + H + R - .05, -hd - .5)], [-m[0] * s, -1, -m[1] * s], '#cbbfa6');
      facing(b, WALL, [P3(T, eu, ey - .15, -hd - .5), P3(T, eu, ey - .15, hd + .5), P3(T, eu, ey + .02, hd + .5), P3(T, eu, ey + .02, -hd - .5)], [m[0] * s, 0, m[1] * s], '#efe6d2');
    }
    tube(b, [P3(T, 0, y + H + R + .14, -hd - .5), P3(T, 0, y + H + R + .14, hd + .5)], .16, '#b9502b', { sides: 6 });
    for (const [p, q, L] of [[Q[2], Q[3], w], [Q[0], Q[1], w], [Q[1], Q[2], d], [Q[3], Q[0], d]]) { let f = wallFrame(p, q); const o = f.at(L / 2, 0, 1); if (hypot(o[0] - cx, o[2] - cz) < hypot((p[0] + q[0]) / 2 - cx, (p[1] + q[1]) / 2 - cz)) f = wallFrame(q, p);
      for (const v of [0, 1]) for (const u of [.27, .73]) { const c = L * u, yy = y + 1.1 + v * 2.6; rib(b, f, c - .62, c + .62, yy - .1, yy + 1.4, 0, .07, '#f3efe4'); pane(b, f, c - .5, c + .5, yy, yy + 1.3, .09, '#6d8792', LIT); rib(b, f, c - .7, c + .7, yy - .22, yy - .1, 0, .16, '#8a6a4a'); } }
    slab(T, -1.7, 1.7, y + 2.7, y + 2.9, hd, hd + 1.5, '#8a6a4a'); for (const u of [-1.6, 1.6]) { const [x, z] = T(u, hd + 1.4); tube(b, [[x, y - 1.5, z], [x, y + 3.8, z]], .08, '#efe9da', { sides: 5 }); } slab(T, -1.65, 1.65, y + 3.7, y + 3.8, hd + 1.36, hd + 1.46, '#efe9da');
    slab(T, -.5, .5, y + .05, y + 2.2, hd, hd + .1, '#5f7a52');
    coll.push({ pts: Q, h: y + H + R });
  };
  house(-25, -41.4, 7.6, 8.6, -.75, cream); house(-23.4, -28.3, 8.2, 10, .42, '#eadfcd'); house(8.4, -27, 7.4, 8.6, -.42, cream); house(18.6, -18, 8.8, 9.4, .22, '#e8d9c2');
  // Hall with a dark barrel roof and a round white end, and the green-skinned tunnel greenhouse beside it.
  const barrel = (cx, cz, L, W, a, rise, wallH, roof, end) => {
    const T = frame(cx, cz, a), y = g(cx, cz) + .1, hw = W / 2, hl = L / 2, S = 8, B = 7;
    prism(b, [T(-hl, -hw), T(hl, -hw), T(hl, hw), T(-hl, hw)], y - 3, y + wallH, '#b9ae9a', { top: false });
    const at = (u, k) => { const t = PI * k / S; return P3(T, u, y + wallH + rise * sin(t), -hw * cos(t)); };
    for (let i = 0; i < B; i++) for (let k = 0; k < S; k++) { const c = at(0, k + .5), o = P3(T, 0, y + wallH, 0); facing(b, WALL, [at(-hl + L * i / B, k), at(-hl + L * (i + 1) / B, k), at(-hl + L * (i + 1) / B, k + 1), at(-hl + L * i / B, k + 1)], c.map((v, j) => v - o[j]), roof[(i + (k > 3)) % 2]); }
    for (let i = 0; i <= B; i++) tube(b, Array.from({ length: S + 1 }, (_, k) => { const p = at(-hl + L * i / B, k); return [p[0], p[1] + .05, p[2]]; }), .07, end, { sides: 4 });
    for (const s of [-1, 1]) { for (let k = 0; k < S; k++) facing(b, WALL, [P3(T, s * hl, y + wallH, 0), at(s * hl, k), at(s * hl, k + 1), P3(T, s * hl, y + wallH, 0)].slice(0, 3).concat([P3(T, s * hl, y + wallH, 0)]), [s * cos(a), 0, -s * sin(a)], end); slab(T, s * hl - .05, s * hl + .05, y, y + 2.1, -.9, .9, '#5c5a52'); }
    coll.push({ pts: [T(-hl, -hw), T(hl, -hw), T(hl, hw), T(-hl, hw)], h: y + wallH + rise * .8 });
  };
  barrel(3.6, -.6, 13.6, 8, -.38, 2.2, 2.4, ['#5d5557', '#544d50'], '#d8d3c6'); barrel(-14.4, -16, 15, 8.6, .78, 2.6, 1, ['#4f8a5a', '#5b9765'], '#cfd8cc');
  // Cake garden: twelve slices of herbs between low hedges inside a paved ring.
  const O = [.3, 28.3], six = [[-18.4, 31], [-7, 16.9], [8.5, 16], [16.6, 21], [10.3, 35.1], [-6.1, 38.7]], rim = six.flatMap((p, i) => { const q = six[(i + 1) % 6], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], k = 1.06; return [p, [O[0] + (m[0] - O[0]) * k, O[1] + (m[1] - O[1]) * k]]; });
  const rd = (p, k) => [O[0] + (p[0] - O[0]) * k, O[1] + (p[1] - O[1]) * k], V = (p, h) => [p[0], g(...p) + h, p[1]];
  const herbs = [['#8b74b4', '#7a64a6'], ['#7fa35a', '#6d934b'], ['#e8e6da', '#d9dcc2'], ['#94b06a', '#7f9f57'], ['#d9b54a', '#c7a43f'], ['#a987b8', '#8f6fa6']];
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % 12], [h0, h1] = herbs[i % 6];
    for (const [k0, k1, hex, h] of [[.16, .55, '#8f7355', .1], [.55, .97, '#8a6e50', .1], [1.02, 1.14, i % 2 ? '#c08a63' : '#b67f59', .12]]) facing(b, WALL, [V(rd(p, k0), h), V(rd(q, k0), h), V(rd(q, k1), h), V(rd(p, k1), h)], [0, 1, 0], hex);
    // Rows of herb clumps.
    for (let r = 0; r < 6; r++) { const k = .26 + r * .13, n = 1 + (r >> 1); for (let j = 0; j < n; j++) { const t = (j + .5) / n, a = rd(p, k), c = rd(q, k), x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t, y = g(x, z), s = .5 + b.rng() * .28; lathe(b, x, z, [[s, y], [s * .3, y + s * 1.05]], (r + j) % 2 ? h0 : h1, { sides: 5 }); } }
    const f = wallFrame(rd(p, .16), rd(p, .98)); for (let k = 0; k < 3; k++) { const u0 = f.L * k / 3, u1 = f.L * (k + 1) / 3, a = f.at(u0, 0), c = f.at(u1, 0), y = min(g(a[0], a[2]), g(c[0], c[2])); rib(b, f, u0, u1, y - .3, y + .72, -.24, .24, k % 2 ? '#4c7a3a' : '#457135', { ends: false }); rib(b, f, u0, u1, y - .3, y + .72, .23, -.24, '#457135', { ends: false }); }
  });
  { const y = g(...O); lathe(b, O[0], O[1], [[2.1, y - 1], [2.1, y + .45], [1.7, y + .5], [.5, y + .5], [.32, y + 1.4], [.9, y + 1.75], [.01, y + 1.8]], ['#b9ad98', '#c9beab', '#7f9fa6', '#c9beab', '#c9beab', '#8fb0b5'], { sides: 14 }); }
  // Garden path from the houses down to the gate, in earth tone.
  const way = [[-15.2, -34.9], [-2.5, -18.5], [13, -12.2], [21.2, 2.4], [32, 14.4], [43.2, 23.6]];
  for (let i = 0; i + 1 < way.length; i++) for (let k = 0; k < 4; k++) { const L = (t, s) => { const p = way[i], q = way[i + 1], d = hypot(q[0] - p[0], q[1] - p[1]), x = p[0] + (q[0] - p[0]) * t - (q[1] - p[1]) / d * s, z = p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) / d * s; return [x, g(x, z) + .1, z]; }; facing(b, WALL, [L(k / 4, -1.2), L((k + 1) / 4, -1.2), L((k + 1) / 4, 1.2), L(k / 4, 1.2)], [0, 1, 0], (i + k) % 2 ? '#b99a74' : '#b0906b'); }
  // Ivy gate with its name above, rough stone ticket booth under a blue awning, map board and green timber fence.
  { const a = .73, T = frame(43, 23.4, a), y = g(43, 23.4) + .1, ivy = ['#3f6a2d', '#4c7a35', '#5a8a3f', '#36602a'];
    const hedge = (u0, u1, y0, y1) => { slab(T, u0, u1, y0, y1, -.6, .5, '#3c632b'); const f = wallFrame(T(u1, .5), T(u0, .5)), L = u1 - u0, n = max(1, round(L / .72)), r = max(1, round((y1 - max(y0, y)) / .72)), yb = max(y0, y - .3);
      for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const c = L * (i + .5) / n, v = yb + (y1 - yb) * (j + .5) / r, d = .08 + b.rng() * .22; b.pushTri(WALL, f.at(c + .4, v - .34, .02), f.at(c - .4, v - .3, .02), f.at(c, v + .1, d), ivy[Math.floor(b.rng() * 4)]); b.pushTri(WALL, f.at(c + .4, v - .34, .02), f.at(c, v + .1, d), f.at(c + .34, v + .4, .02), ivy[Math.floor(b.rng() * 4)]); b.pushTri(WALL, f.at(c - .4, v - .3, .02), f.at(c - .3, v + .4, .02), f.at(c, v + .1, d), ivy[Math.floor(b.rng() * 4)]); } };
    hedge(-8.5, -1.2, y - 3, y + 3.1); hedge(1.2, 8.5, y - 3, y + 3.1); hedge(-2.2, 2.2, y + 2.6, y + 4); hedge(.2, 1.9, y + 4, y + 5.1);
    const name = (t, u0, step) => [...t].forEach((c, i) => { const [x, z] = T(u0 + i * step, .45); letters(b, c, { x, y: y + 3.25 + (i % 2) * .12, z, h: 1.05, hex: '#f1f4ee', dir: [cos(a), -sin(a)], depth: .1, weight: .3 }); const [x1, z1] = T(u0 + i * step, .57); letters(b, c, { x: x1, y: y + 3.25 + (i % 2) * .12, z: z1, h: 1.05, hex: '#1f8f62', dir: [cos(a), -sin(a)], depth: .08, weight: .17 }); });
    name('팜카밀레', -7.7, 1.5); name('허브정원', 3.3, 1.5);
    slab(T, 1.2, 1.75, y - 1, y + 2.4, .5, 1, '#b89a80'); slab(T, 1.12, 1.18, y, y + 2.3, -.5, .7, '#e4e8ea');
    // Booth: tapering boulder walls.
    const c0 = T(5.2, 2), yb = g(...c0); lathe(b, c0[0], c0[1], [[2.35, yb - 2], [2.25, yb + .9], [2.05, yb + 2.1], [1.2, yb + 3], [.01, yb + 3.2]], (k, i) => ['#a79f92', '#938b7f', '#b7aea0', '#857d72'][(i * 3 + k * 5 + (i >> 1)) % 4], { sides: 16, smooth: false });
    slab(T, 3.2, 4.9, yb + 1.05, yb + 2.2, 3.3, 4, '#5d4a3c', { bottom: true }); { const f = wallFrame(T(4.8, 4.02), T(3.3, 4.02)); pane(b, f, 0, 1.5, yb + 1.15, yb + 2.1, 0, '#e8d9b0', LIT); } slab(T, 3, 5.1, yb + .95, yb + 1.05, 3.2, 4.4, '#c9b79c');
    for (let i = 0; i < 5; i++) { const t0 = i / 5, t1 = (i + 1) / 5, q = t => [2 + 2.7 * t, yb + 3.15 - .75 * t * t], [v0, h0] = q(t0), [v1, h1] = q(t1); for (const s of [1, -1]) facing(b, WALL, [P3(T, 2.4, h0 - (s < 0) * .04, v0), P3(T, 5.6, h0 - (s < 0) * .04, v0), P3(T, 5.6, h1 - (s < 0) * .04, v1), P3(T, 2.4, h1 - (s < 0) * .04, v1)], [0, s, 0], '#4d7fa3'); }
    for (const u of [2.4, 5.6]) tube(b, [P3(T, u, yb + 2.4, 4.7), P3(T, u, yb - .5, 4.7)], .05, '#d5d9da', { sides: 5 });
    { const [x, z] = T(-3.6, 2), h = g(x, z); for (const u of [-4.9, -2.3]) tube(b, [P3(T, u, h - 1, 2), P3(T, u, h + 2.9, 2)], .05, '#8d9599', { sides: 5 }); slab(T, -5, -2.2, h + 1, h + 2.9, 1.95, 2.05, '#e9ece8'); slab(T, -4.7, -3.2, h + 1.2, h + 2.5, 2.05, 2.08, '#6da05a'); slab(T, -3, -2.4, h + 1.2, h + 2.5, 2.05, 2.08, '#b8d4dc'); }
    for (let i = 0; i < 4; i++) { const u = -7.6 + i * 1.7, [x, z] = T(u, 3.2), h = g(x, z); slab(T, u - .07, u + .07, h - .8, h + .95, 3.1, 3.25, '#4f9a78'); if (i < 3) for (const v of [.45, .85]) slab(T, u, u + 1.7, h + v, h + v + .12, 3.13, 3.2, '#5aa884'); }
    for (let i = 0; i < 6; i++) { const L = (u, v) => { const [x, z] = T(u, v); return [x, g(x, z) + .13, z]; }; facing(b, WALL, [L(-2, .4 + i * .65), L(2, .4 + i * .65), L(2, 1.05 + i * .65), L(-2, 1.05 + i * .65)], [0, 1, 0], i % 2 ? '#c9b79a' : '#b9694a'); }
    for (const [u0, u1] of [[-8.5, -1.2], [1.2, 8.5]]) coll.push({ pts: [T(u0, -.6), T(u1, -.6), T(u1, .5), T(u0, .5)], h: y + 3 });
    { const [x, z] = T(5.2, 2); coll.push([x - 1.5, x + 1.5, z - 1.5, z + 1.5, yb + 3]); } }
  // Trees between the parts.
  for (const [x, z, s] of [[-31, -18, 1.1], [-34, -33, 1.2], [-14, -46, 1], [-22, 6, 1.1]]) addZelkovaTree(b, { x, z, y: g(x, z) - .2, scale: s * .6, seed: round(x * 9 + z + 200), detail: 'low' });
  for (const [x, z] of [[-9, 11.5], [-13.4, 14], [14, 11], [19, 14.4], [26, 20], [-2, -34], [12, -36], [27, -8]]) { const y = g(x, z), h = 3.6 + b.rng() * 1.8; lathe(b, x, z, [[.5, y - .3], [.85, y + .8], [.7, y + h * .6], [.01, y + h]], ['#3c5f38', '#456b3f', '#4e7646'], { sides: 7 }); }
  await finishSite(b, { id: 'rural-taean-herb', clear: 0, name: '태안 허브농원', en: 'Taean Herb Farm (Farm Kamille)', gu: '충남 태안군', enGu: 'Taean, Chungnam', lat, lon, ry, coll, town, maxTris: 9000,
    footprint: [[-32, -46], [-20, -49], [14, -36], [30, -20], [32, 10], [49, 16], [50, 26], [40, 31], [14, 38], [-6, 43], [-24, 33], [-28, 8], [-37, -20]],
    notes: 'Moved about 3 km to the real garden south of the pond at Uun-gil in Nam-myeon (address listed at https://www.ktriptips.com/kor/tourspot/630806; the exact plot was found in satellite imagery). Position, size and heading of the four orange-roofed houses, the dark-roofed hall, the green tunnel, the garden cut like a cake and the main path compared with satellite imagery. Cake garden and guest houses with second floor terraces are described at https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=c92a9dc1-2c91-4cbe-83bf-4652aa710927 and rem_detail.do?cotid=b7c8f6d0-e93f-49c5-be5a-24968768fa01. Gate (ivy hedge, green name letters, stone booth, blue awning, map board, green fence) compared with the public photograph at https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=aacc3e72-a74e-4f21-8b26-9e036b097ae9. Estimates: the spot of the gate at the road end of the path, all heights, fronts, wall colours and windows of the houses, hall and tunnel, kinds and colours of herbs, the basin, trees. The lookout tower on the Wind Hill is left out because no photograph of it was found.' });
};

// Suanbo foot bath path: the open foot bath hall on the stream bank, a long basin under a slatted roof and the stepped stone bank.
// Local x runs along the path (north), +z looks west to the stream.
sites['spa-chungju-suanbo'] = async () => {
  const b = builder(83), lat = 36.845341, lon = 127.989033, ry = -PI / 2 - .2, town = false;
  const g = (x, z) => ground(lat, lon, ry, [[x, z]], town)[0];
  const steel = '#8fa5a3', wood = '#9c5f34', wood2 = '#8a512c', deck = '#7d4a3a', y = max(...[[-6, 2.6], [6, 2.6], [-6, -2.6], [6, -2.6]].map(p => g(...p))) + .15;
  // Stone floor and the basin: pale curb, brown timber seats, green-black slate floor under clear water, five boulders.
  box(b, -7.6, 7.6, y - 4, y, -3.05, 3.3, '#b3aca0'); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) box(b, -7.5 + i * 1.25, -6.33 + i * 1.25, y, y + .03, s > 0 ? 2.35 : -3.02, s > 0 ? 3.25 : -2.35, ['#c4bdaf', '#b7afa1', '#cbc4b7'][(i * 2 + s + 1) % 3]);
  for (const [x0, x1, z0, z1] of [[-5.6, 5.6, 1.35, 2.1], [-5.6, 5.6, -2.1, -1.35], [-5.6, -4.9, -1.35, 1.35], [4.9, 5.6, -1.35, 1.35]]) { box(b, x0, x1, y, y + .4, z0, z1, '#8f8474'); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) box(b, -5.65, 5.65, y + .4, y + .47, s * 1.72 + (k - 2) * .2 + .01, s * 1.72 + (k - 1) * .2 - .01, k % 2 ? deck : '#8a5545', { bottom: false });
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) box(b, s * 5.25 - .38, s * 5.25 + .38, y + .4, y + .46, -1.33 + k * .3, -1.06 + k * .3, k % 2 ? deck : '#8a5545', { bottom: false });
  for (let i = 0; i < 10; i++) for (let k = 0; k < 3; k++) flat(b, rect(-4.9 + i * .98, -3.92 + i * .98, -1.35 + k * .9, -.45 + k * .9), y + .1, ['#3f4a45', '#4c564f', '#39433f', '#565d53'][(i * 3 + k * 5) % 4]);
  // Thin glints of water between the slabs rather than a sheet, so that the floor stays visible.
  for (let i = 0; i < 5; i++) flat(b, rect(-4.6 + i * 1.95, -3.1 + i * 1.95, -1.2 + (i % 3) * .7, -.6 + (i % 3) * .7), y + .27, '#6f8482', { bucket: GLASS });
  for (const [x, z, r, h, c] of [[-3.6, -.5, .62, .75, '#b58a62'], [-2.7, .55, .7, .6, '#a67c58'], [1.2, .1, .55, .42, '#4a4b48'], [2.4, -.35, .7, .45, '#55554f'], [3.3, .5, .42, .36, '#4a4b48']]) lathe(b, x, z, [[r * .9, y + .1], [r, y + .1 + h * .4], [r * .72, y + .1 + h * .85], [.01, y + .1 + h]], c, { sides: 9, sx: 1.25, sz: .85 });
  // Frame: pale green-grey steel posts, beams and purlins, timber slats between the purlins, clear panels on top.
  const X = [-6.4, -2.15, 2.15, 6.4], top = y + 3.05;
  for (const x of X) { for (const z of [-2.5, 2.5]) box(b, x - .08, x + .08, y - .5, top, z - .08, z + .08, steel); box(b, x - .07, x + .07, top - .1, top + .16, -2.9, 2.9, steel); }
  for (const z of [-2.5, 0, 2.5]) box(b, -6.9, 6.9, top + .16, top + .32, z - .06, z + .06, steel);
  for (let i = 0; i < 29; i++) { const x = -6.8 + i * .486; box(b, x - .09, x + .09, top + .32, top + .4, -2.95, 2.95, i % 3 ? wood : wood2); }
  for (let i = 0; i < 6; i++) { flat(b, rect(-6.95 + i * 2.32, -4.7 + i * 2.32, -3, 3), top + .5, i % 2 ? '#6b4b3d' : '#73513f'); }
  prism(b, rect(-6.98, 6.98, -3.02, 3.02), top + .34, top + .52, steel, { top: false });
  // Timber walls: solid boards at the ends, louvre screens on the path side.
  const boards = (x0, x1, z, n) => { for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n; box(b, a + .008, c - .008, y + .06, top - .1, z - .05, z + .05, i % 3 ? wood : wood2); } };
  boards(-6.3, -4.6, 2.5, 8); boards(4.6, 6.3, 2.5, 8); boards(-6.3, -4.9, -2.5, 7);
  for (const [x0, x1] of [[-4.5, -2.25], [2.25, 4.5]]) { for (const x of [x0, x1]) box(b, x - .05, x + .05, y, top - .1, -2.55, -2.45, steel); for (let i = 0; i < 15; i++) box(b, x0, x1, y + .75 + i * .145, y + .82 + i * .145, -2.56, -2.46, '#cfd6d3'); }
  { for (let i = 0; i < 9; i++) { const z = -1.05 + i * .24; box(b, 6.36, 6.44, y + .06, top - .1, z - .11, z + .11, i % 3 ? wood : wood2); } }
  // Water drop board and the name.
  { const f = wallFrame([-4.7, 2.56], [-6.2, 2.56]); const c = .75, yy = y + 1.75, r = .36, n = 12; for (let i = 0; i < n; i++) { const p = 2 * PI * i / n, q = 2 * PI * (i + 1) / n; b.pushTri(WALL, f.at(c, yy, .03), f.at(c + r * cos(q), yy + r * sin(q), .03), f.at(c + r * cos(p), yy + r * sin(p), .03), '#3f9ccb'); b.pushTri(WALL, f.at(c, yy, .03), f.at(c + r * cos(p), yy + r * sin(p), .03), f.at(c + r * cos(q), yy + r * sin(q), .03), '#3f9ccb'); } for (const o of [1, -1]) { const A = [f.at(c - .31, yy + .18, .03), f.at(c + .31, yy + .18, .03), f.at(c, yy + .85, .03)]; b.pushTri(WALL, ...(o > 0 ? A : A.reverse()), '#3f9ccb'); } }
  // The roof in satellite imagery is about 9.5 m long: draw the hall in that length.
  const SX = .7; for (const k of b.buckets) for (let i = 0; i < k.pos.length; i += 3) k.pos[i] *= SX;
  letters(b, '족욕체험장', { x: 0, y: top - .52, z: 2.62, h: .4, hex: '#f1ece0', depth: .05, weight: .14 }); box(b, -1.7, 1.7, top - .6, top - .02, 2.5, 2.6, '#5b3a28');
  // The round timber tub hut a few steps north on the path.
  { const x = 10.4, z = 1.7, h = g(x, z) + .1; lathe(b, x, z, [[1.75, h - 2], [1.75, h + .12], [1.6, h + .14], [1.6, h + 2.2], [1.95, h + 2.25], [1.95, h + 2.42], [.01, h + 2.75]], (k, i) => (k < 2 ? '#aaa395' : k === 2 ? (i % 2 ? '#7b4330' : '#8a4e38') : k < 5 ? '#4a3a34' : '#5b4840'), { sides: 20 }); for (const t of [.6, 1.8]) lathe(b, x, z, [[1.63, h + t], [1.63, h + t + .08]], '#3f3b39', { sides: 20 }); box(b, 7.1, 8, h - 1.5, h + .55, .8, 2.6, '#8c8b84'); box(b, 7.22, 7.88, h + .55, h + .58, .92, 2.48, '#4f625f'); }
  // Path of flat stones on both sides, following the ground.
  { const xs = Array.from({ length: 22 }, (_, i) => -20 + i * 1.95), zs = [-4.7, -3.9, -3.1], yy = ground(lat, lon, ry, zs.flatMap(z => xs.map(x => [x, z])), town).map((h, i) => (Math.abs(xs[i % 22]) < 6 ? max(h + .1, y - .12) : h + .1)); paving(b, xs, zs, yy, (i, j) => ['#bdb6a9', '#a9a296', '#c9c2b5', '#b3ab9d'][(i * 3 + j * 2 + (i >> 1)) % 4]); }
  // Stepped boulder bank toward the stream: three uneven rows of pale stones, set into the slope.
  for (let r = 0; r < 3; r++) for (let i = 0; i < 26; i++) {
    const x = -19.4 + i * 1.5 + (r % 2) * .7, z = 6.4 + r * 1.15, h = g(x, z), w = .66 + b.rng() * .12, t = .5 + b.rng() * .22, c = ['#c2b9a6', '#aea595', '#d0c7b5', '#b59f86', '#9c958a'][Math.floor(b.rng() * 5)], d = .5 + b.rng() * .1;
    prism(b, [[x - w, z - d * .8], [x - w * .6, z - d], [x + w * .8, z - d * .9], [x + w, z + d * .5], [x + w * .5, z + d], [x - w * .8, z + d * .8]], h - 1.3, h + t, c);
  }
  // The cherry trees along the bank are left to the season: a model cannot shed its blossom.
  await finishSite(b, { id: 'spa-chungju-suanbo', clear: 0, name: '충주 수안보온천 족욕공원', en: 'Suanbo Hot Spring Foot Bath Path, Chungju', gu: '충북 충주시', enGu: 'Chungju, Chungbuk', lat, lon, ry, town, maxTris: 9000,
    footprint: [[-21, -10], [8, -10], [21, -3], [21, 9.6], [-21, 9.6]],
    coll: [...[[-6.45, -4.6, 2.4, 2.6], [4.6, 6.45, 2.4, 2.6], [-6.45, -4.9, -2.6, -2.4], [-4.5, -2.2, -2.6, -2.4], [2.2, 4.5, -2.6, -2.4], [6.3, 6.5, -1.2, 1.1]].map(([a, c, d, e]) => [a * SX, c * SX, d, e, y + 3]), [9.1, 11.7, .4, 3, g(10.4, 1.7) + 2.8]],
    notes: 'Moved about 160 m to the foot bath path on the east bank of the Seokmun stream, Jujeongsan-ro 35 (coordinates of the path as listed at https://www.ktriptips.com/kor/tourspot/3343355). The hall stands on the brown roof seen among the trees in satellite imagery; that this roof is the photographed hall is an inference. The hall is set about 2 m toward the stream so that it does not stand on the mapped footpath. Hall compared with a public photograph at https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=0c72f93a-1774-4c81-929b-a11bd03f3589: long basin with slate floor and boulders, brown timber seats, pale green steel frame, slatted timber roof and walls, louvre screens, round timber hut and stone paving behind. Cherry trees and stepped stone bank compared with https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=dcb65382-b4e2-448e-bb76-e43fdc57a32a. The real path is about 360 m long, only 40 m of it is modelled. Estimates: all dimensions, roof covering, number of posts and boards, the name board and its wording, place of the round hut, trees and stones.' });
};

for (const id of only.length ? only : Object.keys(sites)) await sites[id]();
