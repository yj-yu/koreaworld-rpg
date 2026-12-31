// Banpo Hangang Park round the rainbow fountain: the floating stage of Yebitseom with its screen and the stone rows on the bank that look at it, the raised
//   round platform on the riverside square, the fourteen three-cornered timber decks under the trees, the entrance of Sebitseom, the yacht docks at its
//   west side, the three foot bridges and the flower beds of Seorae island, and the show board of the fountain.
// Places and outlines: OpenStreetMap (ODbL, read 2026-12): ways 305692221 (Yebitseom), 1354859718 (stands), 851471280 and 848771871 (its gangways),
//   1067146734 to 1067146747 (timber decks), 824132487 (docks), 320797964, 320797973 and 320797974 (Seorae bridges 1 to 3), 617417308 (island path).
// Facts: Yebitseom is an outdoor stage with a big screen, Seorae island was made in 1986, three bridges lead to it, rape in spring and buckwheat in autumn
//   (hangang.seoul.go.kr). The round platform with its dark kerb is on Commons pictures of the park. Show hours: ../../src/hanriver.js fountainOn.
// Dalbit Square: Seoul Hangang (hangang.seoul.go.kr/www/contents/663.do), KTO photos 2770154 and 3515062,
//   Esri World Imagery z19 447096/203132. Five white fabric shades. Positions, structure, seams and paving estimated by eye.
// ESTIMATES: every height, the size of the screen (15 x 8.4 m) and the picture on it, number of stone rows, colours, bridge width and railings, boats at the
//   docks, planters, the name wall, the board and its place.
import { hash, tint, mix } from './kit.js';
import { boat } from './marina-boats.js';
import { BRIDGES, WY, crossing } from './banpo-far.js';
export { BRIDGES, WY };
export const id = 'banpo', R = 210, FINE = 65;
const { sin, cos, PI, atan2, hypot, min, max, round, abs, floor } = Math;
export const DECK = WY + .85, DOCK = WY + .5;
const STONE = [.66, .64, .6], KERB = [.27, .28, .29], WOOD = [.52, .42, .32], PALE = [.74, .7, .62], ZINC = [.63, .65, .66], IRON = [.2, .21, .23], WHITE = [.86, .86, .84], FLOAT = [.24, .26, .28], PLANK = [.5, .47, .42], SHRUB = [.2, .3, .15], NAVY = [.1, .15, .27];

export const DISC = { x: 1655.13, z: 6075.72, r: 12.4, h: .3 };
export const STAGE = { x: 1458.4, z: 6189.1, yaw: .674, a: 16.95, b: 12.5 }; // half sides, +z looks at the stands
export const GANGS = [[1455.4, 6207.5, 1468.7, 6222.2], [1478, 6189.6, 1489.3, 6202.1]];
export const STANDS = { x: 1476, z: 6210, rows: [24, 28.5, 33, 37.5], from: 0, to: 98, h: .42 };
export const BOARD = { x: 1671.5, z: 6087.5, yaw: atan2(.62, .78) };
export const TRIS = [
  [1724, 6079.6, 1719.7, 6085.8, 1725.3, 6085.8], [1711, 6080, 1722.3, 6079.5, 1718.1, 6085.6], [1723.2, 6073.5, 1715, 6078.1, 1723.9, 6078], [1709.6, 6070.6, 1720.8, 6073, 1710.5, 6078.6], [1721.9, 6065.9, 1723.1, 6072.2, 1712.2, 6069.5], [1713.9, 6062.3, 1719.7, 6065, 1709.6, 6068.6], [1720.9, 6058.7, 1714.8, 6061.1, 1722, 6064.7],
  [1716.7, 6119.3, 1728.6, 6109.5, 1732.9, 6116.7], [1720, 6100.6, 1717, 6117.7, 1728.2, 6108.9], [1705.3, 6114.8, 1717.9, 6102.1, 1715.2, 6119.1], [1712.9, 6094.5, 1706.8, 6112.1, 1719.4, 6099.7], [1697, 6105.3, 1710.1, 6096.6, 1704.3, 6114.3], [1704.1, 6089.8, 1711.3, 6093.5, 1698.9, 6101.9], [1694.4, 6086.8, 1696.5, 6104.3, 1703.2, 6089.7],
];
// docks: spine and fingers [x0, z0, x1, z1, width]; boats: stern x, z, bow x, z, beam, kind. The free berth at the west end is the tour yacht's (../sights/banpo.js)
export const DOCKS = [[1455.6, 6079.6, 1421.2, 6071.9, 3.4], [1454.6, 6080.5, 1453.2, 6087.4, 2], [1444.4, 6078.7, 1442.8, 6086.4, 2], [1436, 6077, 1435.3, 6085.6, 1.9], [1429.8, 6075.6, 1428, 6083.8, 2.2], [1446.6, 6074, 1447.4, 6066.8, 2], [1436.6, 6072, 1436.6, 6064.4, 2.2], [1430, 6071, 1431, 6063.3, 2.4]];
const MOOR = [[1449, 6080.9, 1447.4, 6090.6, 3.3, 'm'], [1440.6, 6079, 1439, 6089.4, 3.4, 'm'], [1432.7, 6077.3, 1431.3, 6086.7, 3, 's'], [1441.8, 6071.6, 1442.8, 6061.2, 3.6, 'm'], [1451.4, 6073.7, 1452.6, 6065.6, 2.6, 'o']];
// Estimated broadleaf groups by the landings in photos 06O02704 and
// 06O02707. Position in metres and height, east to west like BRIDGES.
const SHADE = [
  [[1237, 6405, 8.2], [1226, 6413, 7.6], [1263, 6440, 9.5], [1279, 6428, 7.5], [1283, 6420, 8.6]],
  [[987, 6585, 8.3], [978, 6582, 7.1], [1006, 6630, 7.5], [1025, 6624, 8.3]],
  [[808, 6594, 7.5], [816, 6588, 8.5], [827, 6595, 9], [773, 6639, 8.3], [791, 6647, 9.2]]
];
const BEDS = [[1190, 6421, 24, 7, -.42], [1148, 6431, 22, 7, .75], [1089, 6470, 24, 8, .3], [1027, 6500, 20, 8, .75]]; // centre, length, width, yaw: beside the island path

const mid = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / P.length * 2, z / P.length * 2]; };
export async function load() {
  const L = [{ k: 'stage', kind: 'stage', x: STAGE.x, z: STAGE.z, r: 24 }, { k: 'disc', kind: 'disc', x: DISC.x, z: DISC.z, r: 21 }, { k: 'stands', kind: 'stands', x: 1498, z: 6229, r: 26 }, { k: 'gate', kind: 'gate', x: 1555, z: 6167, r: 24 }, { k: 'docks', kind: 'docks', x: 1438, z: 6076, r: 22 }];
  for (const [i, T] of [TRIS.slice(0, 7), TRIS.slice(7)].entries()) { const [x, z] = mid(T.flat()); L.push({ k: 'decks' + i, kind: 'decks', x, z, r: 20, T }); }
  BRIDGES.forEach((b, i) => L.push({ k: 'bridge' + (i + 1), kind: 'bridge', x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, r: 22, b, shade: SHADE[i] }));
  BEDS.forEach((b, i) => L.push({ k: 'bed' + i, kind: 'bed', x: b[0], z: b[1], r: 13, b }));
  L.push({ k: 'pair', kind: 'canopy', x: 1657, z: 6114, r: 6, count: 2, yaw: .28 },
    { k: 'trio', kind: 'canopy', x: 1680.8, z: 6091.6, r: 9, count: 3, yaw: 1.255 });
  return L;
}
export function sites(L, x, z, r) {
  const near = [];
  for (const s of L) {
    const d = hypot(s.x - x, s.z - z) - s.r;
    if (d >= r) continue;
    near.push(s);
    if (s.kind === 'bridge' && d < FINE + 40) {
      const m = month();
      near.push({ ...s, k: 'trim-' + s.k, kind: 'trim', parent: s.k, version: m >= 5 && m <= 9 });
    }
  }
  return near;
}
/** what grows in the beds of Seorae island by month: rape (April to June), buckwheat (September, October), else sown green or straw */
export const bloom = m => (m === 4 ? { h: .42, col: [.55, .6, .15] } : m === 5 || m === 6 ? { h: .75, col: [.9, .78, .1] } : m === 7 || m === 8 ? { h: .3, col: [.3, .42, .17] } : m === 9 || m === 10 ? { h: .5, col: [.87, .85, .78] } : { h: .13, col: [.5, .42, .27] });
const month = () => new Date(Date.now() + 324e5).getUTCMonth() + 1;

// solid outline of any shape for the walker, top: height it ends at
const block = (out, P, top) => { if (!out.coll) return; const X = P.map(p => p[0]), Z = P.map(p => p[1]); out.coll.push({ pts: new Float32Array(P.flat()), x0: min(...X), z0: min(...Z), x1: max(...X), z1: max(...Z), top }); };
const railing = (F, N, a, b, h, n, col = ZINC) => { // a, b: [x, y, z] at the foot
  F.bar([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], .035, .035, 4, col); for (const y of [.35, .65]) N.bar([a[0], a[1] + h * y, a[2]], [b[0], b[1] + h * y, b[2]], .014, .014, 3, col);
  for (let i = 0; i <= n; i++) { const t = i / n, p = a.map((v, k) => v + (b[k] - v) * t); N.bar(p, [p[0], p[1] + h, p[2]], .028, .028, 4, col); }
};
// Gangways at Yebitseom and the marina.
function* span(out, x0, z0, y0, x1, z1, y1, w, up, tone) {
  const L = hypot(x1 - x0, z1 - z0), yaw = atan2(-(z1 - z0), x1 - x0), n = up ? 6 : 2, F = out.far.at(x0, 0, z0, yaw), N = out.near.at(x0, 0, z0, yaw), P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [t * L, y0 + (y1 - y0) * t + up * 4 * t * (1 - t)]; }), h = w / 2;
  for (let i = 0; i < n; i++) {
    const [a, p] = P[i], [b, q] = P[i + 1], c = tint(tone, i % 2 ? 1 : .96); F.quad([a, p, h], [b, q, h], [b, q, -h], [a, p, -h], c);
    for (const e of [1, -1]) { const A = [a, p - .38, e * h], B = [b, q - .38, e * h], C = [b, q, e * h], D = [a, p, e * h]; e > 0 ? F.quad(A, B, C, D, tint(ZINC, .8)) : F.quad(B, A, D, C, tint(ZINC, .8)); railing(F, N, [a, p, e * (h - .08)], [b, q, e * (h - .08)], 1.1, max(2, round((b - a) / 1.6))); }
    F.quad([a, p - .38, -h], [b, q - .38, -h], [b, q - .38, h], [a, p - .38, h], tint(ZINC, .55)); yield;
  }
  out.path(x0, z0, 0, yaw, P, h - .05, 1.05);
}

function* stage(s, env, out) {
  const F = out.far.at(s.x, 0, s.z, STAGE.yaw), N = out.near.at(s.x, 0, s.z, STAGE.yaw), { a, b } = STAGE;
  F.box(0, WY - .5, 0, a * 2, DECK - WY + .38, b * 2, FLOAT); F.box(0, DECK - .12, 0, a * 2 + .3, .12, b * 2 + .3, tint(WOOD, .9)); // pontoon and timber floor
  for (let i = -8; i <= 8; i++) N.box(i * 2, DECK, 0, .035, .006, b * 2, tint(WOOD, .6)); // joints of the floor
  F.box(0, DECK, -3.6, 21, .5, 13, KERB, { top: [.33, .3, .28] }); N.box(0, DECK, 3.2, 21, .25, .6, tint(KERB, 1.2)); yield; // stage and its step
  // screen: 15 x 8.4 m in a dark frame on legs, a full moon over the bridge on it
  const z = -9.2, y0 = DECK + 1.7, W = 15, H = 8.4; F.box(0, DECK + .5, z - .55, W + .9, H + 1.9, .9, IRON);
  for (const e of [1, -1]) { F.box(e * (W / 2 + 1.5), DECK + .5, z + .2, 1.1, 5.6, 1, IRON, { taper: .96 }); for (let i = 0; i < 6; i++) N.box(e * (W / 2 + 1.5), DECK + 1 + i * .82, z + .74, .95, .68, .05, tint(IRON, .6)); } // towers with the loudspeakers
  F.mark(0, .34); const nx = 10, ny = 6, col = (i, j) => { const v = j / (ny - 1), k = .9 + .2 * hash(i, j, 3); return tint(v < .3 ? mix([.05, .1, .2], [.1, .2, .34], hash(i, 7)) : mix([.36, .22, .4], [.06, .1, .3], (v - .3) / .7), k); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = -W / 2 + i * W / nx, y = y0 + j * H / ny - .5; F.quad([x, y, z], [x + W / nx, y, z], [x + W / nx, y + H / ny, z], [x, y + H / ny, z], col(i, j)); } yield;
  F.mark(0, .8); const M = Array.from({ length: 16 }, (_, i) => [3.4 + 1.35 * cos(i / 8 * PI), y0 + 5.3 + 1.35 * sin(i / 8 * PI), z + .03]); for (let i = 1; i < 15; i++) F.tri(M[0], M[i], M[i + 1], [.95, .9, .72]);
  for (let i = 0; i < 12; i++) { const x = -W / 2 + .4 + i * 1.2, c = [[.85, .2, .25], [.9, .55, .15], [.85, .8, .2], [.25, .7, .35], [.2, .5, .85], [.5, .3, .8]][i % 6]; F.quad([x, y0 + 1.85, z + .03], [x + 1.15, y0 + 1.85, z + .03], [x + 1.15, y0 + 2.02, z + .03], [x, y0 + 2.02, z + .03], c); F.quad([x + .1, y0 + .6, z + .03], [x + 1.05, y0 + .35, z + .03], [x + 1.15, y0 + 1.8, z + .03], [x, y0 + 1.8, z + .03], tint(c, .4)); } F.mark(); yield;
  // railing round the pontoon, open at the gangways
  const loc = (x, z) => { const X = x - s.x, Z = z - s.z, c = cos(STAGE.yaw), q = sin(STAGE.yaw); return [X * c - Z * q, X * q + Z * c]; }, wld = (u, v) => { const c = cos(STAGE.yaw), q = sin(STAGE.yaw); return [s.x + u * c + v * q, s.z - u * q + v * c]; };
  const u = GANGS.map(g => loc(g[0], g[1])[0]).sort((p, q) => p - q), cuts = [-a, u[0] - 1.9, u[0] + 1.9, u[1] - 1.9, u[1] + 1.9, a], runs = [[-a, -b, a, -b], [-a, -b, -a, b], [a, -b, a, b]]; for (let i = 0; i < 6; i += 2) if (cuts[i + 1] - cuts[i] > .4) runs.push([max(-a, cuts[i]), b, min(a, cuts[i + 1]), b]);
  for (const [p, q, r, t] of runs) { const l = hypot(r - p, t - q), dx = (t - q) / l * .06, dz = (r - p) / l * .06; F.at(s.x, 0, s.z, STAGE.yaw); N.at(s.x, 0, s.z, STAGE.yaw); railing(F, N, [p, DECK, q], [r, DECK, t], 1.1, max(1, round(l / 2.4))); block(out, [wld(p + dx, q - dz), wld(r + dx, t - dz), wld(r - dx, t + dz), wld(p - dx, q + dz)], DECK + 1.1); yield; }
  const [fx, fz] = wld(-a, 0); out.path(fx, fz, DECK, STAGE.yaw, [[0, 0], [a * 2, 0]], b); const [gx, gz] = wld(-10.5, -3.6); out.path(gx, gz, DECK, STAGE.yaw, [[0, .5], [21, .5]], 6.5); const [hx, hz] = wld(-10.5, 3.2); out.path(hx, hz, DECK, STAGE.yaw, [[0, .25], [21, .25]], .3);
  block(out, [wld(-W / 2 - 2.1, z - 1.1), wld(W / 2 + 2.1, z - 1.1), wld(W / 2 + 2.1, z + .75), wld(-W / 2 - 2.1, z + .75)], DECK + 6);
  for (const [x0, z0, x1, z1] of GANGS) { const L = hypot(x1 - x0, z1 - z0), e = .4 / L; yield* span(out, x0 - (x1 - x0) * e, z0 - (z1 - z0) * e, DECK + .02, x1, z1, max(env.H(x1, z1) + .04, WY + .3), 3.2, 0, WOOD); }
  F.at(s.x, 0, s.z, STAGE.yaw); for (const [p, q] of [[-a - .6, -8], [a + .6, -8], [-a - .6, 8], [a + .6, 8]]) F.bar([p, WY - 1.5, q], [p, DECK + 2.1, q], .3, .3, 8, tint(IRON, 1.5), 1); // mooring piles
}

function* stands(s, env, out) {
  const { x, z, rows, from, to, h } = STANDS, F = out.far.at(0, 0, 0), H = env.H; let c = 0;
  for (const r of rows) for (let k = 0; k < 3; k++) for (let j = 0, n = r > 30 ? 5 : 4; j < n; j++) { // three blocks a row, steps between them
    const w = (to - from) / 3, A = f => (from + k * w + 2.4 + (w - 4.8) * f) * PI / 180, p = (q, f) => [x + q * cos(A(f)), z + q * sin(A(f))], P = [p(r, j / n), p(r, (j + 1) / n), p(r + .55, (j + 1) / n), p(r + .55, j / n)], m = p(r + .27, (j + .5) / n);
    if (!P.every(q => env.free(q[0], q[1], .25)) || !env.free(m[0], m[1], .6)) continue; const y = H(...m), t = y + h, col = tint(STONE, .95 + .09 * hash(k * 9 + j, r));
    F.slab(P, y - .25, t, tint(col, .82), { top: col }); block(out, P, t); if (++c % 5 === 0) yield;
  }
}

function* disc(s, env, out) {
  const F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0), { H } = env, { x, z, r, h } = DISC, n = 40;
  const p = (q, i, v) => [x + q * cos(-i / n * 2 * PI), v, z + q * sin(-i / n * 2 * PI)];
  // A low platform. Sampling only the high side left the opposite edge up to .59 m above the path,
  // beyond the walker's .5 m step. Keep a level top with its dark lip exposed all around.
  const rim = Array.from({ length: n }, (_, i) => { const [a, , b] = p(r + .15, i); return H(a, b); });
  const y = min(max(...rim) + h, min(...rim) + .45);
  for (let i = 0; i < n; i++) {
    const joint = tint(KERB, .94 + .16 * hash(i, 8)), stone = tint(KERB, 1.42 + .15 * hash(i, 9));
    F.quad(p(r + .23, i, rim[i] - .1), p(r + .23, i + 1, rim[(i + 1) % n] - .1), p(r + .12, i + 1, y - .045), p(r + .12, i, y - .045), joint);
    F.quad(p(r + .12, i, y - .045), p(r + .12, i + 1, y - .045), p(r + .07, i + 1, y), p(r + .07, i, y), tint(stone, 1.28));
    F.quad(p(r + .07, i, y), p(r + .07, i + 1, y), p(r - 1, i + 1, y), p(r - 1, i, y), stone);
    if (i && i < n - 1) F.tri(p(r - 1, 0, y), p(r - 1, i, y), p(r - 1, i + 1, y), PALE);
    N.quad(p(r + .07, i, y + .004), p(r + .07, i + .022, y + .004), p(r - 1, i + .022, y + .004), p(r - 1, i, y + .004), KERB);
    if (i % 5 === 4) yield;
  }
  // Ten inscribed strips cover a regular 20-gon. The seat positions stay inside the apothem.
  const l = (r + .07) * cos(PI / 20) - .03, w = (r + .07) * sin(PI / 20);
  for (let k = 0; k < 10; k++) {
    const a = (k + .5) * PI / 10;
    out.path(x - l * cos(a), z + l * sin(a), y, a, [[0, 0], [2 * l, 0]], w);
  }
  for (let axis = 0; axis < 2; axis++) {
    N.at(x, y + .006 + axis * .001, z, .73 + axis * PI / 2);
    for (let i = -17; i <= 17; i++) {
      const u = i * .65, d = Math.sqrt((r - 1.06) ** 2 - u * u);
      N.quad([u - .009, 0, -d], [u - .009, 0, d], [u + .009, 0, d], [u + .009, 0, -d], tint(PALE, axis ? .82 : .73));
    }
    yield;
  }
  // the board of the fountain shows, lit at night
  const b = BOARD, g = H(b.x, b.z); F.at(b.x, g, b.z, b.yaw);
  // Close the 5 mm gaps. The posts form the sides of the board.
  for (const e of [1, -1]) {
    F.box(e * .945, -.1, 0, .09, 2.55, .1, IRON);
    const x = .9 * e, z = .05 * e;
    F.quad([-x, .75, z], [x, .75, z], [x, 2.4, z], [-x, 2.4, z], NAVY);
  }
  F.quad([-.9, .75, -.05], [.9, .75, -.05], [.9, .75, .05], [-.9, .75, .05], NAVY);
  F.quad([-.9, 2.4, .05], [.9, 2.4, .05], [.9, 2.4, -.05], [-.9, 2.4, -.05], NAVY);
  F.mark(0, .3); for (const [i, c] of [[.85, .2, .22], [.9, .52, .13], [.88, .8, .2], [.22, .65, .32], [.2, .45, .85], [.5, .28, .78]].entries()) F.quad([-.9 + i * .3, 2.3, .056], [-.6 + i * .3, 2.3, .056], [-.6 + i * .3, 2.38, .056], [-.9 + i * .3, 2.38, .056], c); F.mark(0, .22); F.quad([-.84, .82, .056], [.84, .82, .056], [.84, 1.84, .056], [-.84, 1.84, .056], [.8, .83, .85]); F.mark();
  const nx = sin(b.yaw), nz = cos(b.yaw), T = (t, y0, hh, hw, col) => { for (const [e, c] of [[1, col]]) out.text(t, b.x + nx * .064 * e, b.z + nz * .064 * e, nx * e, nz * e, hw, g + y0, hh, c); };
  T('달빛무지개분수', 1.93, .24, .8, [.95, .95, .92]); T('3월 15일부터 10월 31일까지', 1.6, .15, .78, NAVY); T('12:00  19:30  20:00', 1.36, .16, .7, [.12, .12, .14]); T('20:30  21:00', 1.13, .16, .5, [.12, .12, .14]); T('6월부터 9월 21:30', .9, .14, .6, [.45, .12, .12]);
  block(out, [[-1, -.08], [1, -.08], [1, .08], [-1, .08]].map(([u, v]) => [b.x + u * cos(b.yaw) + v * sin(b.yaw), b.z - u * sin(b.yaw) + v * cos(b.yaw)]), g + 2.4);
}

// The twin and triple fabric shades above Dalbit Square. The two feet are at the low end of each
// leaf. The high point faces the open square. Kept clear of the path behind the last pair of posts.
function* canopy(s, env, out) {
  const { x, z, yaw, count } = s, c = cos(yaw), d = sin(yaw), { H, low } = env;
  const rib = [.71, .73, .72], cloth = [.94, .93, .88], m = low ? 4 : 6;
  // Longitudinal section: setback, half span, eave level, rise of the transverse arch (all estimates).
  const profile = [[1.65, .16, 2.875, 0], [1.41, 1.2, 2.8, .22], [.52, 1.85, 2.76, .48],
    [-.58, 1.94, 2.88, .54], [-1.57, 1.65, 3.17, .43], [-2.36, 1.1, 3.55, .2], [-2.76, .11, 3.72, 0]];
  const edge = (i, j) => {
    const [v, w, h, arch] = profile[i], f = 2 * j / m - 1;
    return [f * w, h + arch * (1 - f * f), v];
  };
  // Compensate for the change in mean projected width of each tube.
  const post = low ? 1.06 : 1, brace = low ? 1.13 : 1.04, sides = low ? 3 : 4;
  // Sharing a ring at each bend closes the notches between the edge tubes.
  const rim = (i, j) => {
    const p = edge(i, j), a = edge(max(0, i - 1), j), b = edge(min(profile.length - 1, i + 1), j);
    const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], d = hypot(X, Z), l = hypot(d, Y);
    const u = [-Z / d, 0, X / d], v = [X * Y / (d * l), -d / l, Z * Y / (d * l)];
    const n = [u, v, u.map(t => -t), v.map(t => -t)];
    return n.map(q => [p.map((t, k) => t + .044 * q[k]), q]);
  };
  const trims = [0, m].map(j => profile.map((_, i) => rim(i, j)));
  const under = tint(cloth, .91), stripes = [tint(cloth, .985), cloth];
  for (let k = 0; k < count; k++) {
    const t = (k - (count - 1) / 2) * 5.8, a = x + c * t, b = z - d * t, g = H(a, b);
    const F = out.far.at(a, g, b, yaw), N = out.near.at(a, g, b, yaw);
    for (const j of [0, m]) {
      const tip = edge(2, j), [u, , v] = tip, px = a + c * u + d * v, pz = b - d * u + c * v;
      const h = H(px, pz) - g, base = [u, h, v], knee = [u, 2.13, v];
      F.bar([u, h - .12, v], tip, .077 * post, .063 * post, low ? 4 : 6, WHITE);
      F.bar(knee, edge(3, j), .055 * brace, .042 * brace, sides, WHITE);
      F.bar(knee, edge(1, j), .052 * brace, .04 * brace, sides, WHITE);
      out.solid(px, pz, .106, g + tip[1]);
      N.bar(base, [u, h + .14, v], .135, .13, 8, ZINC, 1);
      N.bar([u, 2.05, v], [u, 2.19, v], .092, .092, 6, rib, 1);
      yield;
    }
    for (let i = 0; i + 1 < profile.length; i++) {
      if (i === 0 || i === profile.length - 2) {
        // The narrow hems (22 and 32 cm) meet the full arch in a fan.
        // Keep both faces because the same fabric is seen from the path and the bridge.
        const tip = i === 0 ? i : i + 1, arch = i === 0 ? i + 1 : i;
        const a = edge(tip, 0), b = edge(tip, m);
        const fan = (p, q, r, j) => {
          if (i) [q, r] = [r, q];
          F.tri(p, q, r, stripes[j % 2]); F.tri(p, r, q, under);
        };
        fan(a, b, edge(arch, m / 2), 0);
        for (let j = 0; j < m; j++) fan(j < m / 2 ? a : b, edge(arch, j + 1), edge(arch, j), j);
      } else for (let j = 0; j < m; j++) {
        const p = edge(i, j), q = edge(i, j + 1), r = edge(i + 1, j + 1), t = edge(i + 1, j);
        F.quad(p, q, r, t, stripes[j % 2]); F.quad(p, t, r, q, under);
      }
      for (const rail of trims) for (let j = 0; j < 4; j++) {
        const l = (j + 1) % 4, a = rail[i], b = rail[i + 1];
        const q = [a[j], a[l], b[l], b[j]];
        N.quad(...q.map(t => t[0]), rib, q.map(t => t[1]));
      }
      if (!low) N.bar(edge(i, m / 2), edge(i + 1, m / 2), .032, .032, 3, rib);
      yield;
    }
    if (!low) for (const i of [2, 4]) {
      for (let j = 0; j < m; j++) N.bar(edge(i, j), edge(i, j + 1), .033, .033, 3, rib);
      yield;
    }
  }
}

function* decks(s, env, out) { // low timber platforms: a plinth set back, planks across, lit from below at night
  const F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0);
  for (const T of s.T) {
    const P = [[T[0], T[1]], [T[2], T[3]], [T[4], T[5]]], [x, z] = mid(T); if (!env.free(x, z, 1)) continue; const q = f => P.map(p => [x + (p[0] - x) * f, z + (p[1] - z) * f]), g = max(...P.map(p => env.H(...p)), env.H(x, z)), y = g + .42, col = tint(WOOD, .92 + .16 * hash(round(x), round(z)));
    F.mark(0, .12); F.slab(q(.9), min(...P.map(p => env.H(...p))) - .1, y - .1, [.5, .42, .3]); F.mark(); F.slab(P, y - .1, y, tint(col, .72), { top: col });
    const l = [0, 1, 2].map(i => hypot(P[(i + 1) % 3][0] - P[i][0], P[(i + 1) % 3][1] - P[i][1])), i = l.indexOf(max(...l)), A = P[i], B = P[(i + 1) % 3], C = P[(i + 2) % 3], n = min(22, floor(abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) / l[i] / .3)); // plank joints along the longest side
    for (let k = 1; k < n; k++) { const f = k / n, m = (p, r) => [p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f], a = m(A, C), b = m(B, C), d = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[1] - a[1]) / d * .014, v = -(b[0] - a[0]) / d * .014, Q = [[a[0] + u, y + .006, a[1] + v], [b[0] + u, y + .006, b[1] + v], [b[0] - u, y + .006, b[1] - v], [a[0] - u, y + .006, a[1] - v]], up = (Q[1][0] - Q[0][0]) * (Q[2][2] - Q[0][2]) - (Q[1][2] - Q[0][2]) * (Q[2][0] - Q[0][0]) < 0; up ? N.quad(...Q, tint(col, .5)) : N.quad(Q[3], Q[2], Q[1], Q[0], tint(col, .5)); }
    block(out, P, y); yield;
  }
}

function* gate(s, env, out) { // way onto Sebitseom: planters and lights in pairs, banners, and the name on a low wall
  const F = out.far, N = out.near, H = env.H, way = [[1550.5, 6151], [1557.6, 6164.3], [1552.5, 6177.6], [1557, 6189]], put = (S, x, z, yaw = 0) => S.at(x, H(x, z), z, yaw), free = (x, z, r) => hypot(x - 1560.9, z - 6174.4) > 6 + r && env.free(x, z, r); let c = 0; // the picnic shop stands there (../sights/picnic.js)
  for (let i = 0; i < 3; i++) for (const f of [.3, .8]) for (const e of [1, -1]) {
    const [a, b] = [way[i], way[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), yaw = atan2(b[0] - a[0], b[1] - a[1]), x = a[0] + (b[0] - a[0]) * f + (b[1] - a[1]) / l * e * 4.1, z = a[1] + (b[1] - a[1]) * f - (b[0] - a[0]) / l * e * 4.1; if (!free(x, z, .9)) continue;
    if (f < .5) {
      // Keep all the pots, lights and banners as one silhouette across
      // the square. Only the individual bushes need the close mesh.
      put(F, x, z, yaw).box(0, -.1, 0, 1.1, .72, 2.3, tint([.4, .25, .17], .95), { top: tint(SHRUB, .61) });
      put(N, x, z, yaw);
      for (const v of [-.66, .05, .74]) N.rock(.03 * v, .55, v, .5, .42, .44, tint(SHRUB, .74),
        { seed: ++c, rough: .22, sunk: .25, sides: 7, rows: 3, smooth: true, top: tint(SHRUB, .95) });
      block(out, [[-.55, -1.15], [.55, -1.15], [.55, 1.15], [-.55, 1.15]].map(([u, v]) =>
        [x + u * cos(yaw) + v * sin(yaw), z - u * sin(yaw) + v * cos(yaw)]), H(x, z) + .9);
    } else {
      put(F, x, z).box(0, -.1, 0, .2, .85, .2, IRON);
      F.mark(0, .9).box(0, .75, 0, .21, .12, .21, [1, .88, .66], { top: IRON });
      F.mark();
      put(N, x, z).box(0, .87, 0, .24, .04, .24, IRON);
      out.solid(x, z, .12, H(x, z) + .9);
    }
    yield;
  }
  for (const [i, [x, z]] of [[1541, 6156], [1566, 6157], [1567.5, 6172], [1541.5, 6172]].entries()) { if (!free(x, z, .4)) continue; put(F, x, z, .35).bar([0, -.1, 0], [0, 6.2, 0], .07, .045, 5, ZINC, 1); const k = [[.13, .3, .55], [.2, .5, .5], [.45, .25, .5], [.6, .3, .2]][i]; for (const e of [1, -1]) { const q = [[.12, 2.6, .012 * e], [1.02, 2.6, .012 * e], [1.02, 5.7, .012 * e], [.12, 5.7, .012 * e]]; e > 0 ? F.quad(...q, k) : F.quad(q[1], q[0], q[3], q[2], k); const m = [[.12, 3.1, .02 * e], [1.02, 3.6, .02 * e], [1.02, 4.1, .02 * e], [.12, 3.6, .02 * e]]; e > 0 ? N.quad(...m, tint(WHITE, .95)) : N.quad(m[1], m[0], m[3], m[2], tint(WHITE, .95)); } N.bar([0, 5.7, 0], [1.05, 5.7, 0], .02, .02, 4, ZINC); N.bar([0, 2.6, 0], [1.05, 2.6, 0], .02, .02, 4, ZINC); out.solid(x, z, .1, H(x, z) + 6); yield; }
  const spot = [[1544, 6165, .3], [1567, 6180, .1], [1541, 6181, .5], [1573, 6168, .1], [1563.5, 6151, .1]].find(([a, b, y]) => [-2, 0, 2].every(u => free(a + u * cos(y), b - u * sin(y), .8))); if (spot) { const [x, z, yaw] = spot; const g = H(x, z); put(F, x, z, yaw).box(0, -.2, 0, 4.6, 1.5, .4, [.7, .72, .73]); F.box(0, -.2, .3, 5, .35, 1.1, KERB); F.mark(0, .5).box(0, 1.3, 0, 4.62, .05, .42, [.55, .85, .85]); F.mark(); const nx = sin(yaw), nz = cos(yaw); out.text('세빛섬', x + nx * .212, z + nz * .212, nx, nz, 1.5, g + .42, .72, [.1, .28, .33]); block(out, [[-2.3, -.2], [2.3, -.2], [2.3, .2], [-2.3, .2]].map(([u, v]) => [x + u * cos(yaw) + v * sin(yaw), z - u * sin(yaw) + v * cos(yaw)]), g + 1.3); }
}

function* docks(s, env, out) {
  const F = out.far, N = out.near;
  for (const [i, [x0, z0, x1, z1, w]] of DOCKS.entries()) {
    const L = hypot(x1 - x0, z1 - z0), yaw = atan2(-(z1 - z0), x1 - x0); F.at(x0, 0, z0, yaw); N.at(x0, 0, z0, yaw); F.box(L / 2, WY - .3, 0, L, .62, w * .9, FLOAT); F.box(L / 2, DOCK - .18, 0, L, .18, w, PLANK); out.path(x0, z0, DOCK, yaw, [[0, 0], [L, 0]], w / 2);
    if (i) { F.bar([L + .2, WY - 1.5, 0], [L + .2, DOCK + 1.7, 0], .16, .16, 6, IRON, 1); N.box(L - .4, DOCK, w / 2 - .2, .2, .85, .2, WHITE); N.mark(0, .8).box(L - .4, DOCK + .85, w / 2 - .2, .22, .1, .22, [1, .9, .7]); N.mark(); } yield;
  }
  yield* span(out, 1456.6, 6079.85, 5.51, 1446.8, 6077.7, DOCK + .02, 2, 0, WOOD); // gangway from the pontoon of Gavit (5.5 m, src/landmarks/sebit-site.js) down to the docks, so that nobody is stuck there
  for (const [i, [sx, sz, bx, bz, B, kind]] of MOOR.entries()) { const L = hypot(bx - sx, bz - sz), yaw = atan2(-(bz - sz), bx - sx); F.at(sx, WY, sz, yaw); N.at(sx, WY, sz, yaw); boat(F, N, L, B, kind, q => hash(round(bx * 3), round(bz * 3), q + i)); for (let q = B / 2; q < L; q += B * .8) { const t = min(q, L - B * .3) / L; out.solid(sx + (bx - sx) * t, sz + (bz - sz) * t, B * .36, WY + 2.2); } yield; }
}

// Ground photos 06O02714Da30000 and 06O02718Da80000 and aerial photo
// 06O02704Da22000, Seoul Institute, June 2020. The bridge alignment
// is from OSM. Sizes, colours, arch, blossom months and fittings estimated.
// The bridge by the western tip has straight white rails, planters
// on timber brackets and a gate folded to one side. Photo in May 2025,
// Jeon Gap-nam, OhmyNews, A0003127127. See docs/places/seorae.md.
function westEntry(span, env, out, F) {
  const { x, z, yaw, L, P } = span;
  // Station increases toward the park. Negative w is on the right
  // for a visitor walking from the park toward the island.
  const u = L + .54, w = -2.64, nx = cos(yaw), nz = -sin(yaw);
  const px = x + nx * u - nz * w, pz = z + nz * u + nx * w;
  const level = env.H(px, pz);
  if (level <= WY || abs(level - P[6][1]) > .65) return;
  const h = level + 1.96, v = u + .066;
  const ink = [.075, .08, .09], red = [.69, .07, .06];
  F.bar([u, level - .08, w], [u, h, w], .041, .041, 6, METAL);
  F.box(u + .05, h - .59, w, .045, .19, .69, WHITE);
  out.text('차량진입금지', px + nx * .08, pz + nz * .08, nx, nz, .302, h - .55, .112, ink);
  out.solid(px, pz, .08, h + .34);
  F.bar([v - .02, h, w], [v, h, w], .34, .34, 16, red, 2);
  // White face, car and diagonal stripe, all in the park mesh.
  const at = (a, b, offset) => [v + offset, h + b, w - a];
  for (let j = 0; j < 16; j++) {
    const rim = i => at(.258 * cos(i * PI / 8), .258 * sin(i * PI / 8), .007);
    F.tri(at(0, 0, .007), rim(j), rim(j + 1), WHITE);
  }
  const band = (b, a, y, r, c, d) => F.quad(at(-a, b, d), at(a, b, d), at(r, y, d), at(-r, y, d), c);
  band(-.067, .17, .02, .165, ink, .014);
  band(.02, .15, .1, .108, ink, .014);
  band(.029, .125, .08, .09, WHITE, .018);
  for (const i of [-.126, .126]) {
    F.quad(at(i - .025, -.103, .014), at(i + .025, -.103, .014), at(i + .025, -.067, .014), at(i - .025, -.067, .014), ink);
  }
  F.quad(at(.174, -.217, .023), at(.217, -.174, .023), at(-.174, .217, .023), at(-.217, .174, .023), red);
}

function openGate(N, span, env) {
  const { x, z, yaw, L, P } = span, a = cos(yaw), b = sin(yaw);
  // The two leaves stand outside the clear width. Each curved top
  // joins the pair of uprights in its own plane.
  for (const e of [-1, 1]) {
    const n = e < 0 ? 6 : 1, h = P[6][1];
    for (let j = 0; j < n; j++) {
      const u = L + .12 + j * .075;
      const foot = w => min(h, env.H(x + a * u + b * w, z - b * u + a * w)) - .05;
      const v = e * 2.04, w = e * 2.44;
      const arch = [[u, foot(v), v], [u, h + .86, v], [u, h + .98, v + .1 * e],
        [u, h + .98, w - .1 * e], [u, h + .86, w], [u, foot(w), w]];
      for (let k = 1; k < arch.length; k++) N.bar(arch[k - 1], arch[k], .023, .023, 3, ZINC);
    }
    if (n > 1) for (const y of [.19, .52, .84]) N.bar([L, h + y, e * 2.04], [L + .495, h + y, e * 2.04], .018, .018, 3, METAL);
  }
}

const BEAM = [.46, .31, .24], METAL = [.42, .40, .36];
function* bridge(s, env, out) {
  const span = crossing(s, env);
  if (!span) return;
  const { x, z, yaw, P, L, foot } = span, F = out.far.at(x, 0, z, yaw);
  const west = s.b[4] === BRIDGES[2][4];
  const board = west ? [.48, .32, .28] : WOOD;
  for (let i = 1; i < P.length; i++) {
    const [a, p] = P[i - 1], [b, q] = P[i];
    // All the planks, beam and handrails use the slope of the walking surface.
    const n = round((b - a) / .72);
    for (let j = 0; j < n; j++) {
      const edge = (k, w) => [a + k / n * (b - a), p + k / n * (q - p), w];
      F.quad(edge(j, 2), edge(j + 1, 2), edge(j + 1, -2), edge(j, -2), tint(board, .88 + .12 * hash(i, j)));
    }
    for (const e of [-1, 1]) {
      const face = (y, h, col) => {
        const A = [a, p + y, e * 2], B = [b, q + y, e * 2];
        const C = [b, q + y + h, e * 2], D = [a, p + y + h, e * 2];
        if (e > 0) F.quad(A, B, C, D, col);
        else F.quad(B, A, D, C, col);
      };
      face(-.38, .09, ZINC);
      face(-.29, .29, BEAM);
      const w = e * 1.92;
      F.bar([a, p + 1.05, w], [b, q + 1.05, w], .037, .037, 4, west ? WHITE : METAL);
      for (let j = 0; j < 3; j++) {
        const u = a + (b - a) * j / 3, y = p + (q - p) * j / 3;
        F.bar([u, y, w], [u, y + 1.05, w], .037, .03, 4, IRON);
      }
    }
    F.quad([a, p - .38, -2], [b, q - .38, -2], [b, q - .38, 2], [a, p - .38, 2], KERB);
    yield;
  }
  // Two broad concrete piers. Place the heads at profile vertices,
  // with a darker band at the water line.
  for (const i of [2, 4]) {
    const [u, h] = P[i], y = h - .38;
    F.bar([u, foot, 0], [u, y - .24, 0], .72, .69, 10, tint(STONE, .89));
    F.bar([u, foot, 0], [u, min(WY + .14, y - .25), 0], .76, .75, 10, KERB, 1);
    F.box(u, y - .29, 0, 1.5, .37, 3.72, STONE, { bottom: true });
  }
  for (const [i, sign] of [[0, 1], [6, -1]]) {
    const [u, h] = P[i];
    for (const e of [-1, 1]) {
      const w = e * 2.12, d = u + sign * .09;
      F.box(d, h - .34, w, .18, 1.47, .28, METAL, { top: ZINC });
      const px = x + cos(yaw) * d + sin(yaw) * w, pz = z - sin(yaw) * d + cos(yaw) * w;
      out.solid(px, pz, .114, h + 1.13);
      if (e !== sign) continue;
      F.box(d, h + .58, w + e * .11, .22, .28, .52, KERB, { bottom: true });
      const nx = -sign * cos(yaw), nz = sign * sin(yaw);
      out.text(s.b[4], px + nx * .118 + sin(yaw) * e * .11, pz + nz * .118 + cos(yaw) * e * .11,
        nx, nz, .24, h + .654, .132, WHITE);
    }
    if (i) for (const e of [-1, 1]) F.bar([L, h, e * 1.92], [L, h + 1.05, e * 1.92], .037, .03, 4, IRON);
  }
  if (west) westEntry(span, env, out, F);
  out.path(x, z, 0, yaw, P, 1.95, 1.05);
  // Use the city tree pools. They change with the season and the park
  // releases the handles with the bridge, independently of the rail trim.
  for (const [a, b, height] of s.shade) {
    const y = env.H(a, b);
    if (y > WY + .8 && env.free(a, b, 1.6)) {
      out.crown('zelk', a, y, b, height, .95, hash(a, b) * PI * 2, 0, b > s.z ? -.07 : .07);
    }
  }
}

const FLOWERS = [[.6, .42, .76], [.93, .58, .68], [.95, .93, .9], [.85, .3, .5]];
function baskets(N, a, p, b, q, e, i, west) {
  // The opaque trough holds the flowers when the leaf shader thins their
  // outline along the sightline. Follow the deck and clear both end posts.
  const start = a + (i === 1 ? .26 : 0), end = b - (i === 6 ? .26 : 0);
  const at = x => p + (x - a) * (q - p) / (b - a);
  const trough = x => {
    const y = at(x) + (west ? .98 : .82), z = west ? 1.92 : 2, h = west ? .12 : .24;
    return [[x, y, e * (z + .1)], [x, y + h, e * (z + .14)],
      [x, y + h, e * (z - .14)], [x, y, e * (z - .1)]];
  };
  const band = (A, B, k, l, colour) => {
    if (e > 0) N.quad(A[k], B[k], B[l], A[l], colour);
    else N.quad(B[k], A[k], A[l], B[l], colour);
  };
  const dark = [.17, .23, .15], A = trough(start + (i === 1 ? .03 : 0)), B = trough(end - (i === 6 ? .03 : 0));
  for (let k = 0; k < 4; k++) band(A, B, k, (k + 1) % 4, k === 1 ? SHRUB : dark);
  const face = (points, sign) => e === sign ? points : points.slice().reverse();
  if (i === 1) N.quad(...face(A, 1), dark);
  if (i === 6) N.quad(...face(B, -1), dark);

  // Three clumps per section. Each has a pair of short faces across
  // the rail, visible from either approach without a different shader.
  const row = j => {
    const x = start + (end - start) * j / 6, y = at(x);
    const h = .075 * hash(6 * i + j, e) + (j % 2 ? .095 : -.012);
    const r = .05 * hash(6 * i + j, e, 7) + (j % 2 ? .06 : -.03);
    if (west) return [[x, y + 1.04, e * 2.1], [x, y + 1.11 + h, e * (2.09 + r)],
      [x, y + 1.15 + h, e * 1.92], [x, y + 1.1 + h, e * (1.75 - r)], [x, y + 1.04, e * 1.74]];
    return [[x, y + .81 - h, e * (2.22 + r)], [x, y + 1.09 + h, e * (2.19 + r)],
      [x, y + 1.16 + h, e * 2.01], [x, y + 1.063 + h, e * (1.8 - r)], [x, y + .84 - h, e * (1.79 - r)]];
  };
  let prev = row(0);
  for (let j = 1; j <= 6; j++) {
    const next = row(j), key = hash(j, i, e);
    const colour = FLOWERS[key < .42 ? 3 : key < .66 ? 2 : key < .94 ? 1 : 0];
    N.skin('leaf', { at: [(a + b) / 2, (p + q) / 2 + 1, e * 2], colour, radius: .04, open: 3 });
    const leaves = mix(SHRUB, colour, .11 + .16 * hash(j, i, 9));
    for (let k = 0; k < 4; k++) band(prev, next, k, k + 1, leaves);
    const top = j % 2 ? next : prev, dir = j % 2 ? 1 : -1;
    const x = top[2][0] - dir * .15, y = at(x) + (west ? 1.07 : 1.01);
    const root = k => [x, y, top[2][2] * .25 + top[k][2] * .75];
    N.quad(...face([root(3), root(1), top[1], top[3]], dir), leaves);
    if (i === 1 && j === 1 || i === 6 && j === 6) {
      const rim = i === 1 ? face(prev, 1) : face(next, -1);
      for (let k = 1; k < 4; k++) N.tri(rim[0], rim[k], rim[k + 1], leaves);
    }
    prev = next;
  }
  N.skin();
}

// Season changes replace only this near mesh. The support, walkway,
// rail collisions and name stay registered until the player leaves.
function* trim(s, env, out) {
  const span = crossing(s, env);
  if (!span) return;
  const { x, z, yaw, P } = span, N = out.near.at(x, 0, z, yaw);
  out.requires = id + ':' + s.parent;
  const west = s.b[4] === BRIDGES[2][4];
  if (west) openGate(N, span, env);
  for (let i = 1; i < P.length; i++) {
    const [a, p] = P[i - 1], [b, q] = P[i];
    for (const e of [-1, 1]) {
      const w = e * 1.92;
      const rail = west ? WHITE : ZINC;
      for (const h of [.26, .51, .75]) N.bar([a, p + h, w], [b, q + h, w], .019, .019, 3, rail);
      if (west) {
        // Only the ends have the folding bars. The planter rail is straight.
        N.bar([a, p + .92, w], [b, q + .92, w], .095, .095, 4, BEAM);
      } else {
        const middle = [(a + b) / 2, (p + q) / 2 + .94, w];
        N.bar([a, p + 1.05, w], middle, .022, .022, 4, ZINC);
        N.bar(middle, [b, q + 1.05, w], .022, .022, 4, ZINC);
      }
      if (s.version) {
        if (west) {
          // A white rim sits just below each flower bed.
          for (const rim of [-.17, .17]) {
            const z = w + rim;
            N.bar([a, p + 1.02, z], [b, q + 1.02, z], .049, .049, 4, WHITE);
          }
        }
        baskets(N, a, p, b, q, e, i, west);
      }
    }
    yield;
  }
}

function* bed(s, env, out) { // flower bed with a rope on short posts
  const [x, z, L, W, yaw] = s.b, F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0), { h, col } = bloom(month()), c = cos(yaw), q = sin(yaw), p = (u, v) => [x + u * c + v * q, z - u * q + v * c], nx = round(L / 2), nz = round(W / 2); let n = 0;
  const ok = (u, v) => { const [a, b] = p(u, v); return env.free(a, b, 1); }, soil = [.33, .27, .19];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const u = -L / 2 + (i + .5) * L / nx, v = -W / 2 + (j + .5) * W / nz; if (!ok(u, v)) continue; const e = 1, C = [[u - e, v + e], [u + e, v + e], [u + e, v - e], [u - e, v - e]].map(k => { const w = p(...k); return [w[0], env.H(...w) + .035, w[1]]; }); F.mark(1).quad(...C, tint(h < .2 ? mix(soil, col, .35) : mix(soil, SHRUB, .5), .94 + .12 * hash(i, j))).mark();
    for (let k = 0; k < 6; k++) { const [a, b] = p(u + (hash(i, j, k) - .5) * 2, v + (hash(i, j, k + 9) - .5) * 2), y = env.H(a, b), S = k % 2 ? F : N, t = h * (.75 + .5 * hash(i, k, j)); if (h > .2) { S.blade(a, y, b, t, .5, hash(k, i, j) * 6.3, .1, mix(SHRUB, col, .3)); S.blade(a, y + t * .55, b, t * .6, .55, hash(k, j, i) * 6.3, .05, col); } else S.blade(a, y, b, t, .16, hash(k, i, j) * 6.3, .06, tint(col, .85 + .3 * hash(i, j, k + 3))); } if (++n % 8 === 0) yield;
  }
}

const RUN = { stage, stands, disc, canopy, decks, gate, docks, bridge, trim, bed };
export function* build(s, env, out) { yield* RUN[s.kind](s, env, out); }
