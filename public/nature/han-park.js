// Fittings of the eleven Hangang river parks in Seoul (Gangseo to Gwangnaru): lifebuoy stands and rescue boxes at the top of the bank, deep water
//   warnings, cycle path signs (cyclists and walkers apart, 안전속도 20), direction posts to the next parks, park pillars, timber loungers, swings
//   and low decks that look at the river, delivery zone boards (배달존, Yeouido, Banpo and Ttukseom only) and cycle racks.
// Spots: public/data/nature/han-park.json (scripts/nature/han-park.mjs), worked out from the waterline, paths, roads and buildings of the game
//   (OpenStreetMap, ODbL). They are estimates, not a survey. So are all sizes, colours and the kilometres on the direction posts
//   (straight line to the middle of the next park, times 1.1, to half a kilometre).
// Courts and fields (kinds 10 to 14): places, sizes and turns are the OpenStreetMap outlines of public/data/han-parks.json; what each one is, how many
//   courts lie on it, their colours, lamps and the ramps of the Ttukseom skate yard were read off a satellite picture. Heights of fences, nets, lamps
//   and ramps, the mesh, and the gates where no path leads in are estimates; line sizes follow the rules of each sport.
// Car parks (kind 15): outlines of the same map, bays beside the service ways of the game or in the direction a satellite picture shows. Tone of the
//   tarmac by eye, number of bays, line width (12 cm) and the wheel stops are estimates; a bay of 2.5 x 5 m is the common size in Korea (주차장법 시행규칙).
// Squares and rinks (kind 16): event square at Ttukseom, the square west of Banpo bridge, the roller rinks of Ichon and Gwangnaru. Shapes measured on a
//   satellite picture (half a metre a pixel), heights of the seat walls and the shade roofs are estimates.
// Baseball ground (kind 17, Gwangnaru): outline of the map, bare earth all over and a paler infield as Sentinel-2 pictures of 2026 show it. The home plate,
//   the net behind it and the mound are estimates; the bases are 27.43 m apart as the rules have it. The sand field at Jamsil was measured on the same pictures.
// Facts: the city asks cyclists in the Hangang parks to keep to 20 km/h (서울시, 2021-11-22, mediahub.seoul.go.kr/archives/2003277).
// Not drawn here: benches, pergolas, ramen kiosks, lamps and bins (drawn by the game), any brand or phone number except 119.
import { hash, tint, mix } from './kit.js';
export const id = 'han-park', R = 170, FINE = 50;
const { sin, cos, PI, max, min, floor, round, hypot, abs } = Math;
const ORANGE = [.83, .31, .12], WHITE = [.84, .84, .81], RED = [.68, .15, .13], YELLOW = [.86, .69, .16], BLUE = [.13, .29, .55], NAVY = [.13, .19, .29], INK = [.1, .1, .11];
const STEEL = [.55, .57, .57], ZINC = [.63, .65, .65], IRON = [.23, .24, .25], CONC = [.58, .57, .54], WOOD = [.52, .39, .27], DIRT = [.42, .36, .27], GREEN = [.16, .33, .27];
const KEYS = ['buoy', 'deep', 'cycle', 'post', 'pillar', 'lounger', 'swing', 'deck', 'delivery', 'rack', 'field', 'tennis', 'basket', 'turf', 'skate', 'lot', 'plaza', 'ball'], RAD = [.5, .4, .4, .5, .6, 1.5, 1.5, 2, 1.6, 1.7], CELL = 250;
const TW = [1, 0, 0, 0, 0, 1, 1, 1, 0, 1]; // seats and rescue gear may move a little further to find room

export async function load(env) {
  const D = await env.json('nature/han-park.json'), grid = new Map(), parks = D.parks;
  D.spots.forEach(([kind, p, x, z, yaw, seed, a, b], i) => {
    x /= 10; z /= 10; const k = floor(x / CELL) + ',' + floor(z / CELL);
    (grid.get(k) || grid.set(k, []).get(k)).push({ k: KEYS[kind] + i, x, z, r: 2, kind, p, yaw: yaw / 100, seed, a, b, parks });
  });
  D.courts.forEach(([kind, p, x, z, yaw, L, W, a, b, c, look], i) => {
    x /= 10; z /= 10; L /= 10; W /= 10; const k = floor(x / CELL) + ',' + floor(z / CELL);
    (grid.get(k) || grid.set(k, []).get(k)).push({ k: KEYS[kind] + 'C' + i, x, z, r: hypot(L, W) / 2, kind, p, yaw: yaw / 1000, L, W, a, b, c, look, yard: D.yard });
  });
  for (const [i, [p, tone, o, rows]] of (D.lots || []).entries()) { const P = []; for (let j = 0; j < o.length; j += 2) P.push([o[j], o[j + 1]]); put(grid, { k: 'lotC' + i, kind: 15, p, tone, P, rows, ...ball(P) }); }
  for (const [i, [p, x, z, r, ops]] of (D.plazas || []).entries()) {
    const rink = parks[p]?.[0] === '이촌' && hypot(x + 407, z - 5545.3) < 10;
    put(grid, { k: 'plazaC' + i, kind: 16, p, x: rink ? -407 : x, z: rink ? 5545.3 : z, r: rink ? 50 : r, ops, rink });
  }
  for (const [i, [p, X, Z, yaw, o]] of (D.balls || []).entries()) { const P = []; for (let j = 0; j < o.length; j += 2) P.push([o[j], o[j + 1]]); const x = X / 10, z = Z / 10; put(grid, { k: 'ballC' + i, kind: 17, p, x, z, yaw: yaw / 1000, P, L: 0, W: 0, look: 0, r: max(...P.map(q => hypot(q[0] - x, q[1] - z))) }); }
  return grid;
}
const put = (grid, s) => { const k = floor(s.x / CELL) + ',' + floor(s.z / CELL); (grid.get(k) || grid.set(k, []).get(k)).push(s); };
const ball = P => { const X = P.map(p => p[0]), Z = P.map(p => p[1]), x = (min(...X) + max(...X)) / 2, z = (min(...Z) + max(...Z)) / 2; return { x, z, r: max(...P.map(p => hypot(p[0] - x, p[1] - z))) }; };
export function sites(grid, x, z, r) {
  const out = []; for (let i = floor((x - r - 80) / CELL); i <= floor((x + r + 80) / CELL); i++) for (let j = floor((z - r - 80) / CELL); j <= floor((z + r + 80) / CELL); j++) for (const s of grid.get(i + ',' + j) || []) if (hypot(s.x - x, s.z - z) - s.r < r) out.push(s);
  return out;
}

// flat plate from an outline [[x, y], ...] counter clockwise seen from +z, front at z, t thick
const plate = (S, L, z, t, col, back = tint(ZINC, .8)) => { const n = L.length; for (let i = 0; i < n; i++) { const p = L[i], q = L[(i + 1) % n]; if (i && i < n - 1) { S.tri([...L[0], z], [...p, z], [...q, z], col); if (t) S.tri([...L[0], z - t], [...q, z - t], [...p, z - t], back); } if (t) S.quad([...p, z - t], [...q, z - t], [...q, z], [...p, z], back); } };
const rect = (x, y, w, h) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];
const disc = (x, y, r, n = 14) => Array.from({ length: n }, (_, i) => [x + r * cos(i / n * 2 * PI), y + r * sin(i / n * 2 * PI)]);
const stroke = (S, x0, y0, x1, y1, w, z, col) => { const l = hypot(x1 - x0, y1 - y0) || 1, u = -(y1 - y0) / l * w / 2, v = (x1 - x0) / l * w / 2; S.quad([x0 - u, y0 - v, z], [x1 - u, y1 - v, z], [x1 + u, y1 + v, z], [x0 + u, y0 + v, z], col); };
const hoop = (S, x, y, r, w, z, col, n = 12) => { const a = disc(x, y, r, n), b = disc(x, y, r - w, n); for (let i = 0; i < n; i++) { const j = (i + 1) % n; S.quad([...a[i], z], [...a[j], z], [...b[j], z], [...b[i], z], col); } };
// ring lying in the xy plane; col(i) colours its segments
const ring = (S, x, y, z, R0, r, n, m, col, arcs = m) => {
  const at = (i, j) => { const a = i / n * 2 * PI, b = j / m * 2 * PI, q = R0 + r * cos(b); return [[x + q * cos(a), y + q * sin(a), z + r * sin(b)], [cos(b) * cos(a), cos(b) * sin(a), sin(b)]]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < arcs; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; S.quad(...q.map(v => v[0]), col(i), q.map(v => v[1])); }
};
const cyclePic = (S, x, y, k, z, c) => { // side view of a bicycle, 1.7 k wide
  const L = (a, b, d, e, w = .09) => stroke(S, x + a * k, y + b * k, x + d * k, y + e * k, w * k, z, c);
  hoop(S, x - .5 * k, y + .34 * k, .34 * k, .08 * k, z, c, 10); hoop(S, x + .5 * k, y + .34 * k, .34 * k, .08 * k, z, c, 10);
  L(-.5, .34, -.2, .84); L(-.2, .84, .32, .84); L(.32, .84, -.02, .34); L(-.02, .34, -.24, .92); L(-.5, .34, 0, .34); L(.5, .34, .28, 1.02); L(.28, 1.02, .46, 1.02); L(-.4, .94, -.1, .94, .1);
};
const walkPic = (S, x, y, k, z, c) => { const L = (a, b, d, e, w) => stroke(S, x + a * k, y + b * k, x + d * k, y + e * k, w * k, z, c); plate(S, disc(x + .03 * k, y + 1.16 * k, .12 * k, 7), z, 0, c); L(0, .46, .02, 1, .24); L(0, .5, .22, 0, .11); L(-.02, .5, -.24, 0, .11); L(.04, .94, .27, .6, .08); L(0, .94, -.24, .62, .08); };

// ---- courts and fields, in world metres: flat colour laid on the triangles of the ground (cells of 10 m, one diagonal each)
const SAND = [.71, .62, .48], CLAY = [.69, .52, .36], LINE = [.86, .86, .82], MESH = [.13, .2, .17], GRID = 10;
const LOOKS = [[[.16, .43, .29], [.2, .35, .62]], [[.36, .45, .22], [.2, .31, .6]], [[.5, .6, .44], [.44, .55, .4]], [[.36, .36, .36], [.36, .36, .36]], [[.15, .43, .3], [.13, .39, .27]]]; // court, border
const up = (S, P, col) => { const [a, b] = P, d = P[2], back = (b[2] - a[2]) * (d[0] - a[0]) < (b[0] - a[0]) * (d[2] - a[2]); for (let i = 1; i + 1 < P.length; i++) back ? S.tri(a, P[i + 1], P[i], col) : S.tri(a, P[i], P[i + 1], col); };
const cut = (P, a, b, d) => { const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + b * p[1] - d, v = a * q[0] + b * q[1] - d; if (u >= 0) o.push(p); if (u * v < 0) { const t = u / (u - v); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
function* lay(S, H, P, off, tone) { // P: convex outline [[x, z], ...], tone: a colour or (cell x, cell z) => colour
  const xs = P.map(p => p[0]), zs = P.map(p => p[1]), g = GRID;
  for (let i = floor(min(...xs) / g); i * g < max(...xs); i++) for (let j = floor(min(...zs) / g); j * g < max(...zs); j++) {
    const x = i * g, z = j * g, col = typeof tone === 'function' ? tone(i, j) : tone, Q = [[1, 0, x], [-1, 0, -x - g], [0, 1, z], [0, -1, -z - g]].reduce((q, c) => q.length > 2 ? cut(q, ...c) : q, P); if (Q.length < 3) continue;
    const e = .01, a = H(x + e, z + e) + H(x + g - e, z + g - e), b = H(x + g - e, z + e) + H(x + e, z + g - e), m = 2 * H(x + g / 2, z + g / 2), T = q => q.length > 2 && up(S, q.map(([u, v]) => [u, H(u, v) + off, v]), col);
    if (abs(a - b) < .012) T(Q); else { const [u, v, d] = abs(m - a) < abs(m - b) ? [1, -1, x - z] : [1, 1, x + z + g]; T(cut(Q, u, v, d)); T(cut(Q, -u, -v, -d)); } yield;
  }
}
const mark = (H, S, a, b, w, off, col, n = 0) => { // broken where the ground bends
  const A = H(...a), B = H(...b), M = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = hypot(b[0] - a[0], b[1] - a[1]); if (l > 1.2 && n < 5 && (l > 14 || abs(H(...M) - (A + B) / 2) > .012)) { mark(H, S, a, M, w, off, col, n + 1); mark(H, S, M, b, w, off, col, n + 1); return; }
  const u = -(b[1] - a[1]) / l * w / 2, v = (b[0] - a[0]) / l * w / 2; up(S, [[a[0] - u, A + off, a[1] - v], [b[0] - u, B + off, b[1] - v], [b[0] + u, B + off, b[1] + v], [a[0] + u, A + off, a[1] + v]], col);
};

const TAR = [[.27, .275, .285], [.42, .415, .395], [.36, .4, .37]], FLOOR = [[.72, .7, .65], [.5, .485, .445], [.37, .37, .345], [.68, .61, .5], [.5, .27, .21], [.17, .25, .46], [.7, .77, .78], [.66, .37, .24], [.24, .47, .41], [.6, .595, .565]];
function* lot(s, env, out) { // tarmac, white bays, wheel stops
  const F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0), H = env.H, T = TAR[s.tone], W = tint(LINE, .94); let c = 0;
  yield* lay(F, H, s.P, .05, (i, j) => tint(T, .98 + .04 * hash(i, j, 7)));
  for (const [x, z, a, n] of s.rows) {
    const tx = sin(a / 1000), tz = cos(a / 1000), p = (t, d) => [x + tx * t - tz * d, z + tz * t + tx * d]; // t along the row, d into the bay
    for (let i = 0; i <= n; i++) { mark(H, F, p(i * 2.5, 0), p(i * 2.5, 5), .12, .064, W, 4); if (++c % 6 === 0) yield; }
    mark(H, F, p(0, 5), p(n * 2.5, 5), .12, .064, W, 2);
    for (let i = 0; i < n; i++) { const [u, v] = p(i * 2.5 + 1.25, 4.35), y = H(u, v) + .04; if (hash(round(u), round(v)) < .93) { const C = tint(CONC, 1 + .25 * hash(round(u), round(v), 1)), q = (w, h, d) => { const [e, f] = p(i * 2.5 + 1.25 + w, 4.35 + d); return [e, y + h, f]; }; for (const k of [1, -1]) N.quad(q(-.85 * k, 0, -.09 * k), q(.85 * k, 0, -.09 * k), q(.85 * k, .14, 0), q(-.85 * k, .14, 0), tint(C, k > 0 ? .92 : 1)); } if (++c % 6 === 0) yield; }
  }
}
// Banpo, Dalbit Square. KTO 2770154, 3515062 and the Seoul Hangang park guide (663).
// The front and back seat lines are the existing aerial fit. Soften the bends and taper to
// the open sides, stopping before the path east of the round platform. The risers are
// compressed to meet the much flatter terrain of the game. The shoulder slopes to the grass.
function* dalbit(F, N, H, out, rows) {
  const [front, , , back] = rows.map(o => o[4]), last = (front.length - 2) * 3;
  const point = (P, j) => {
    if (!j) j = .6; // keep the Sebitseom pennant outside the steps
    const i = floor(j / 3), t = j / 3 - i, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)];
    return b.map((u, k) => u + (c[k] - u) * t * t * (3 - 2 * t) +
      .5 * t * (1 - t) * ((c[k] - a[k]) * (1 - t) - t * (d[k] - u)));
  };
  const section = j => {
    const [x, z] = point(front, j), [p, q] = point(back, j), end = min(j, last - j);
    const w = min(1, .67 + (last - j) * .066) * 1.32, u = w * (p - x), v = w * (q - z);
    const base = H(x, z), rise = min(1, .1 + end * .18) * .106;
    const at = (f, h) => [x + f * u, h, z + f * v];
    const edge = f => at(f, H(x + f * u, z + f * v) + .079);
    const step = (i, f = 0) => at((i + f) * .1, base + .083 + rise * (i + 1));
    return { step, edge };
  };
  // Paved approach at the two groups of white awnings. Stop short of the riverside footway.
  const apron = [[1631.7, 6117.8], [1637.4, 6120.5], [1645, 6117.9], [1653.5, 6116.7],
    [1663, 6117.6], [1678.1, 6101.9], [1683.65, 6089.4], [1684.65, 6081.6]];
  let A = section(0);
  for (let j = 0; j < last; j++) {
    const B = section(j + 1), a = A.step(0), b = B.step(0), X = b[0] - a[0], Z = b[2] - a[2], d = hypot(X, Z);
    // Share one frame across the seven treads and their sloping back.
    // The curved shoulder can cross the front at an angle. Align the
    // frame so the shoulder and treads agree on the sideways grade.
    const l = A.step(6, 1), r = B.step(6, 1), u = A.edge(1), v = B.edge(1);
    const side = (p, q) => ((q[0] - p[0]) * X + (q[2] - p[2]) * Z) / d;
    const back = (p, q) => ((q[2] - p[2]) * X - (q[0] - p[0]) * Z) / d;
    const grade = (u[1] + v[1] - l[1] - r[1]) / (back(l, u) + back(r, v));
    const delta = (v[1] - u[1]) / side(u, v) - (b[1] - a[1]) / d;
    const skew = back(l, r) / side(l, r) + back(u, v) / side(u, v);
    const turn = max(-.15, min(.15, (skew - (abs(grade) > .01 ? delta / grade : 0)) / 2));
    const len = d * hypot(1, turn), Xs = (X - Z * turn) / len, Zs = (Z + X * turn) / len, parts = [];
    const roll = (p, q) => (q[1] - p[1]) / ((q[0] - p[0]) * Xs + (q[2] - p[2]) * Zs);
    const tilt = (roll(a, b) + roll(l, r)) / 2;
    const panel = (p, q, r, t, col) => {
      F.quad(p, t, r, q, col);
      // Two frames round a shared edge differently. A sub-micron
      // overlap keeps both plates from rejecting a foot on the seam.
      const pts = [p, q, r, t].map(([x, , z], i, corners) => {
        const opposite = corners[(i + 2) % 4];
        const dx = x - a[0] + (x - opposite[0]) * 1e-8, dz = z - a[2] + (z - opposite[2]) * 1e-8;
        return [dx * Xs + dz * Zs, dz * Xs - dx * Zs];
      });
      const y = (v, w, i) => (v[1] + w[1] - tilt * (pts[i][0] + pts[i + 1][0])) / 2;
      // Use the entire span, since clamping at the midpoints can
      // create a flat shelf at either corner of the sloping shoulder.
      const left = min(pts[0][1], pts[1][1]), right = max(pts[2][1], pts[3][1]);
      const start = (pts[0][1] + pts[1][1]) / 2, end = (pts[2][1] + pts[3][1]) / 2;
      const lo = y(p, q, 0), hi = y(r, t, 2), k = (hi - lo) / (end - start);
      const y0 = lo + k * (left - start), y1 = hi + k * (right - end);
      parts.push({ pts, top: max(y0, y1), low: min(y0, y1) - .45, rise: [left, y0, right, y1] });
    };
    let p = A.edge(0), q = B.edge(0);
    F.quad(A.edge(-.29), A.edge(-.058), B.edge(-.058), B.edge(-.29), tint(CONC, .97 + .09 * hash(j, 4)));
    F.quad(A.edge(-.058), p, q, B.edge(-.058), FLOOR[0]);
    for (let i = 0; i < 7; i++) {
      const u = A.step(i), v = B.step(i), stone = tint(CONC, .99 + .16 * hash(j, i));
      F.quad(p, u, v, q, tint(FLOOR[2], .78 + .12 * hash(i, j)));
      p = A.step(i, 1); q = B.step(i, 1);
      panel(u, v, q, p, stone);
      const lip = (S, f) => { const t = S.step(i, f); t[1] += .006; return t; };
      N.quad(lip(A, 0), lip(A, .22), lip(B, .22), lip(B, 0), tint(FLOOR[0], .96 + .1 * hash(i, j)));
    }
    panel(p, q, v, u, FLOOR[0]);
    if (!j || j === last - 1) {
      const S = !j ? A : B;
      for (let i = 0; i <= 7; i++) {
        const v = i < 7 ? S.step(i) : S.step(6, 1), w = i < 7 ? S.step(i, 1) : S.edge(1);
        const bottom = p => [p[0], H(p[0], p[2]) - .04, p[2]];
        const sides = [v, w, bottom(w), bottom(v)];
        F.quad(...(!j ? sides.reverse() : sides), FLOOR[2]);
      }
    }
    const k = j - last + apron.length - 1;
    if (k >= 0) {
      const at = S => { const [x, , z] = S.edge(.96); return [x, z]; };
      yield* lay(F, H, [at(A), at(B), apron[k + 1], apron[k]], .059, (r, t) => tint(FLOOR[1], 1.1 + .09 * hash(r, t)));
      mark(H, N, apron[k], apron[k + 1], .34, .076, FLOOR[0]);
      mark(H, N, at(A), apron[k], .12, .075, FLOOR[0]);
    }
    out.ways?.push([parts, a[0], 0, a[2], -Zs, Xs, 0, tilt]);
    A = B; yield;
  }
}

// ops: ['P', colour, level, outline] | ['R', colour, level, x, z, r0, r1, from, to (degrees, clockwise from east), parts] | ['L', colour, level, width, points] | ['O', the same, closed]
//   | ['W', colour, height, width, points] seat wall with gaps to walk through | ['T', x, z] shade roof on four posts
function* plaza(s, env, out) {
  const F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0), H = env.H, Y = l => .05 + .013 * l, tone = c => (i, j) => tint(FLOOR[c], .985 + .03 * hash(i, j, c));
  const rows = s.ops.filter(o => o[0] === 'W');
  const moon = rows.length === 4 && s.ops.some(o => o[0] === 'R' && hypot(o[3] - 1655.13, o[4] - 6075.72) < .5);
  if (moon) yield* dalbit(F, N, H, out, rows);
  for (const o of s.ops) {
    const [t, c, l] = o;
    if (moon && (t === 'W' || t === 'R' || t === 'P' && l)) continue; // the round platform is built by banpo.js
    if (t === 'P') yield* lay(F, H, o[3], Y(l), moon ? (i, j) => tint(FLOOR[9], .97 + .054 * hash(i, j)) : tone(c));
    else if (t === 'R') { const [, , , x, z, r0, r1, a0, a1, n] = o, q = (r, i) => { const a = (a0 + (a1 - a0) * i / n) * PI / 180; return [x + r * cos(a), z + r * sin(a)]; }; for (let i = 0; i < n; i++) yield* lay(F, H, r0 ? [q(r0, i), q(r0, i + 1), q(r1, i + 1), q(r1, i)] : [[x, z], q(r1, i), q(r1, i + 1)], Y(l), FLOOR[c]); }
    else if (t === 'L' || t === 'O') { const L = t === 'O' ? [...o[4], o[4][0]] : o[4]; for (let i = 0; i + 1 < L.length; i++) mark(H, F, L[i], L[i + 1], o[3], Y(l), FLOOR[c], 1); yield; }
    else if (t === 'W') { const L = o[4]; for (let i = 0; i + 1 < L.length; i++) {
      const [a, b] = [L[i], L[i + 1]], d = hypot(b[0] - a[0], b[1] - a[1]), e = i % 2 ? 0 : 1.3, n = max(1, round((d - e) / 4.5)), g = v => { const u = (e + (d - e) * v / n) / d; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }; // a gap at every second joint
      for (let j = 0; j < n; j++) { const p = g(j), q = g(j + 1); if ([.1, .5, .9].some(f => env.road(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, .7))) continue; const u = -(b[1] - a[1]) / d * o[3] / 2, v = (b[0] - a[0]) / d * o[3] / 2, P = [[p, 1], [q, 1], [q, -1], [p, -1]].map(([k, w]) => [k[0] + u * w, H(...k), k[1] + v * w]), at = (k, h) => [P[k][0], P[k][1] + h, P[k][2]], C = FLOOR[c];
        for (const k of [0, 1, 2, 3]) { const m = (k + 1) % 4; F.quad(at(k, -.1), at(m, -.1), at(m, l), at(k, l), tint(C, .8)); } F.quad(at(0, l), at(1, l), at(2, l), at(3, l), C);
        out.coll?.push({ pts: new Float32Array(P.flatMap(k => [k[0], k[2]])), x0: min(...P.map(k => k[0])), z0: min(...P.map(k => k[2])), x1: max(...P.map(k => k[0])), z1: max(...P.map(k => k[2])), top: P[0][1] + l }); yield; }
    } } else if (t === 'T') { const [, x, z] = o, y = H(x, z); if (!env.free(x, z, 2.2)) continue; const k = 1.9, a = 2.35, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (const [i, [u, v]] of C.entries()) { const [m, n] = C[(i + 1) % 4], g = H(x + u * k, z + v * k); F.bar([x + u * k, g - .1, z + v * k], [x + u * k, y + 2.5, z + v * k], .05, .05, 5, tint(ZINC, 1.1)); const p = [x + u * a, y + 2.45, z + v * a], q = [x + m * a, y + 2.45, z + n * a], e = [x, y + 3.7, z]; F.tri(p, e, q, tint(WHITE, i % 2 ? 1.08 : 1)).tri(p, q, e, tint(WHITE, .7)); N.bar(p, q, .03, .03, 4, ZINC); out.solid(x + u * k, z + v * k, .1, y + 2.5); } yield; }
  }
}
function* court(s, env, out) {
  const F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0), H = env.H, { L, W, kind } = s, c = cos(s.yaw), q = sin(s.yaw), h = i => hash(round(s.x), round(s.z), i);
  const m = (t, u) => [s.x + q * t + c * u, s.z + c * t - q * u], P = (t, u, y = 0) => { const [x, z] = m(t, u); return [x, H(x, z) + y, z]; }; // t along the long side, u across
  const rect4 = (t0, t1, u0, u1) => [m(t0, u0), m(t1, u0), m(t1, u1), m(t0, u1)];
  const line = (...a) => mark(H, ...a);
  const post = (S, t, u, y, r, col, n = 5) => { const a = P(t, u, -.1); S.bar(a, [a[0], a[1] + y + .1, a[2]], r, r * .85, n, col); };
  // see through mesh: posts, rails and a few wires, cloth: height of a wind screen. Open where a path or anything else is in the way, and at one more place
  function* fence(a, b, ht, cloth, gate, tone = MESH) {
    const A = m(...a), B = m(...b), l = hypot(B[0] - A[0], B[1] - A[1]), n = max(2, round(l / 4.5)), at = i => [A[0] + (B[0] - A[0]) * i / n, A[1] + (B[1] - A[1]) * i / n], shut = [];
    for (let i = 0; i < n; i++) { const p = at(i + .5); shut.push(i !== gate && !env.road(p[0], p[1], 1.6) && !env.road(...at(i + .1), .5) && !env.road(...at(i + .9), .5) && env.cover(...p) !== 3); yield; }
    const strip = (S, p, r, y0, y1, col) => { const g = H(...p), k = H(...r), Q = [[p[0], g + y0, p[1]], [r[0], k + y0, r[1]], [r[0], k + y1, r[1]], [p[0], g + y1, p[1]]]; S.quad(...Q, col); S.quad(Q[3], Q[2], Q[1], Q[0], col); };
    for (let i = 0; i <= n; i++) if (shut[i] || shut[i - 1]) { const p = at(i), y = H(...p); F.bar([p[0], y - .1, p[1]], [p[0], y + ht, p[1]], .035, .035, 4, tone); }
    for (let i = 0; i < n; i++) {
      if (!shut[i]) continue; let j = i; while (j + 1 < n && shut[j + 1] && j - i < 2) j++; const p = at(i), r = at(j + 1); // runs of up to three bays
      for (const y of [ht - .03, ht / 2]) strip(F, p, r, y - .025, y + .025, tone); for (let y = .25; y < ht - .2; y += .42) if (y > cloth && abs(y - ht / 2) > .1) strip(N, p, r, y - .007, y + .007, tone);
      if (cloth) strip(F, p, r, .08, cloth, (s.look & 15) === 5 ? [.2, .38, .55] : [.13, .33, .24]);
      const u = (r[1] - p[1]) / hypot(r[0] - p[0], r[1] - p[1]) * .05, v = -(r[0] - p[0]) / hypot(r[0] - p[0], r[1] - p[1]) * .05, X = [p[0] - u, p[0] + u, r[0] + u, r[0] - u], Z = [p[1] - v, p[1] + v, r[1] + v, r[1] - v];
      out.coll?.push({ pts: new Float32Array(X.flatMap((x, k) => [x, Z[k]])), x0: min(...X), z0: min(...Z), x1: max(...X), z1: max(...Z), top: min(H(...p), H(...r)) + ht }); i = j; yield;
    }
  }
  const lamp = (t, u, ht) => { const a = P(t, u), Y = a[1] + ht; F.bar([a[0], a[1] - .1, a[2]], [a[0], Y, a[2]], .09, .055, 6, ZINC); F.box(a[0], Y - .1, a[2], 1.7, .07, .07, ZINC, { yaw: s.yaw, bottom: true }); for (const k of [-.7, 0, .7]) { const [x, z] = [a[0] + c * k, a[2] - q * k]; F.box(x, Y - .08, z, .4, .34, .3, IRON, { yaw: s.yaw, bottom: true }); } out.solid(a[0], a[2], .15, Y); };
  const goal = (t, u, w, ht, dir, r, S = F) => { // mouth at t, looks along dir
    const a = P(t, u - w / 2), b = P(t, u + w / 2), A = P(t - dir * ht * .55, u - w / 2, .03), B = P(t - dir * ht * .55, u + w / 2, .03), y = max(a[1], b[1]) + ht, T = [a[0], y, a[2]], V = [b[0], y, b[2]];
    S.bar(a, T, r, r, 5, WHITE).bar(b, V, r, r, 5, WHITE).bar(T, V, r, r, 5, WHITE, 2).bar(T, A, r * .5, r * .5, 4, WHITE).bar(V, B, r * .5, r * .5, 4, WHITE).bar(A, B, r * .5, r * .5, 4, WHITE);
    for (let i = 1; i < 9; i++) { const f = i / 9, g = (p, v) => p.map((x, k) => x + (v[k] - x) * f); N.bar(g(T, V), g(A, B), .012, .012, 3, tint(WHITE, .85)); if (i < 7) N.bar(T.map((x, k) => x + (A[k] - x) * i / 7), V.map((x, k) => x + (B[k] - x) * i / 7), .012, .012, 3, tint(WHITE, .85)); }
    for (const p of [a, b]) out.solid(p[0], p[2], .12, y);
  };
  const O = .05, OL = .075; // metres above the ground
  if (kind === 10) { // sand field: a: goals, b: tall ball net at the ends (1 both, 2 the far one), c: caged for baseball practice
    yield* lay(F, H, rect4(-L / 2, L / 2, -W / 2, W / 2), O, SAND);
    for (const k of [-1, 1]) if (s.a) { // worn hollow in front of the goal
      const t = k * (L / 2 - 4); yield* lay(F, H, Array.from({ length: 9 }, (_, i) => m(t - k * 2.6 + (3.4 + .8 * h(i)) * cos(i / 9 * 2 * PI), (4.6 + h(i + 9)) * sin(i / 9 * 2 * PI))), O + .02, tint(SAND, .9)); goal(t, 0, 7.32, 2.44, -k, .06); yield;
    }
    if (s.b) for (const k of s.b === 1 ? [-1, 1] : [1]) yield* fence([k * L / 2, -W / 2], [k * L / 2, W / 2], 6, 0, -1, tint(ZINC, .75));
    if (s.c) { const a = L / 2, b = W / 2; yield* fence([-a, -b], [a, -b], 7, 0, 2); yield* fence([a, -b], [a, b], 7, 0, -1); yield* fence([a, b], [-a, b], 7, 0, 2); yield* fence([-a, b], [-a, -b], 7, 0, -1); for (const [t, u] of [[a - 9, b - 9]]) { yield* lay(F, H, Array.from({ length: 10 }, (_, i) => m(t + 4 * cos(i / 5 * PI), u + 4 * sin(i / 5 * PI))), O + .02, tint(CLAY, .92)); up(N, [[t - .22, u - .22], [t + .22, u - .22], [t + .22, u + .22], [t - .22, u + .22]].map(v => P(...v, OL + .02)), WHITE); } }
  } else if (kind === 11) { // clay tennis courts side by side: a: how many, b: decimetres from one to the next, c: lamps on the middle line, look: sides with a wind screen in bits 4 to 7, 5 below: blue
    yield* lay(F, H, rect4(-L / 2, L / 2, -W / 2, W / 2), O, tint(CLAY, .93)); const e = s.b / 10;
    for (let i = 0; i < s.a; i++) {
      const t = (i - (s.a - 1) / 2) * e, D = 11.885, w = .07, l = (t0, u0, t1, u1, k = w) => line(N, m(t + t0, u0), m(t + t1, u1), k, OL, LINE); 
      for (const k of [-1, 1]) { for (const x of [5.485, 4.115]) l(k * x, -D, k * x, D); l(-5.485, k * D, 5.485, k * D, .1); l(-4.115, k * 6.4, 4.115, k * 6.4); yield; if (D + 3 < W / 2 + 2) yield* lay(F, H, rect4(t - 4.9, t + 4.9, k * 5 - (k < 0 ? 6.5 : 4), k * 5 + (k < 0 ? 4 : 6.5)), O + .012, tint(mix(CLAY, SAND, .55), 1 + .06 * h(i * 2 + k))); } l(0, -6.4, 0, 6.4);
      const y = .95, a = P(t - 6.4, 0), b = P(t + 6.4, 0), g = (f, v) => a.map((x, k) => x + (b[k] - x) * f + (k === 1 ? v : 0)), two = (f0, f1, y0, y1, col, S) => { const Q = [g(f0, y0), g(f1, y0), g(f1, y1), g(f0, y1)]; S.quad(...Q, col).quad(Q[3], Q[2], Q[1], Q[0], col); };
      for (const p of [a, b]) { F.bar([p[0], p[1] - .05, p[2]], [p[0], p[1] + 1.07, p[2]], .045, .045, 5, IRON, 1); out.solid(p[0], p[2], .12, p[1] + 1.05); } two(0, 1, y - .03, y + .03, WHITE, F); two(0, 1, .03, .05, INK, N); for (let j = 1; j < 7; j++) two(0, 1, .05 + j * .125, .056 + j * .125, INK, N); for (let j = 0; j <= 32; j++) two(j / 32, j / 32 + .0008, .05, y, INK, N);
      for (let j = 0; j < 8; j++) { const f = p => p / 8 * .86 + .07, p = g(f(j), 0), r = g(f(j + .9), 0); out.solid((p[0] + r[0]) / 2, (p[2] + r[2]) / 2, .3, p[1] + .9); } yield;
    }
    for (let i = 0; i < s.c; i++) lamp((i - (s.c - 1) / 2) * e * (s.a > 5 ? 3 : 2), i % 2 ? 1.3 : -1.3, 9.5);
    const a = L / 2, b = W / 2, Q = [[-a, -b], [a, -b], [a, b], [-a, b]]; for (let i = 0; i < 4; i++) yield* fence(Q[i], Q[(i + 1) % 4], 3.6, s.look >> 4 & 1 << i ? 1.9 : 0, i % 2 ? -1 : 1);
  } else if (kind === 12) { // hard courts for basketball: a along, b across the slab, c: 1 the courts run along it, 0 across it
    const [on, off] = LOOKS[s.look], A = L / s.a, B = W / s.b, l0 = s.c ? A : B, w0 = s.c ? B : A, k = min(1, (l0 - 1.6) / 28, (w0 - 1.2) / 15); yield* lay(F, H, rect4(-L / 2, L / 2, -W / 2, W / 2), O, off);
    for (let i = 0; i < s.a; i++) for (let j = 0; j < s.b; j++) {
      const t0 = (i - (s.a - 1) / 2) * A, u0 = (j - (s.b - 1) / 2) * B, M = (x, y) => s.c ? m(t0 + x * k, u0 + y * k) : m(t0 + y * k, u0 + x * k), l = (x0, y0, x1, y1) => line(N, M(x0, y0), M(x1, y1), .08, OL + .012, LINE), arc = (x, y, r, a0, a1, n) => { for (let v = 0; v < n; v++) { const f = w => a0 + (a1 - a0) * w / n; l(x + r * cos(f(v)), y + r * sin(f(v)), x + r * cos(f(v + 1)), y + r * sin(f(v + 1))); } };
      yield* lay(F, H, [M(-14.4, -7.9), M(14.4, -7.9), M(14.4, 7.9), M(-14.4, 7.9)], O + .015, on); l(0, -7.5, 0, 7.5); arc(0, 0, 1.8, 0, 2 * PI, 14);
      for (const d of [-1, 1]) {
        l(-14, d * 7.5, 14, d * 7.5); l(d * 14, -7.5, d * 14, 7.5); yield; yield* lay(F, H, [M(d * 14, -2.45), M(d * 8.2, -2.45), M(d * 8.2, 2.45), M(d * 14, 2.45)], O + .025, tint(on, .82)); for (const e of [-1, 1]) l(d * 14, e * 2.45, d * 8.2, e * 2.45); l(d * 8.2, -2.45, d * 8.2, 2.45); arc(d * 8.2, 0, 1.8, d > 0 ? PI / 2 : -PI / 2, d > 0 ? PI * 1.5 : PI / 2, 7);
        for (const e of [-1, 1]) l(d * 14, e * 6.6, d * 11, e * 6.6); const z = Math.asin(6.6 / 6.75); arc(d * 12.43, 0, 6.75, d > 0 ? PI - z : z, d > 0 ? PI + z : -z, 14); yield;
        const V = (x, y, v) => { const [X, Z] = M(x, y); return [X, H(...M(d * 14.6, 0)) + v, Z]; }, p = V(d * 14.9, 0, 0); // stand, arm, board, ring
        F.bar(V(d * 14.9, 0, -.1), V(d * 14.8, 0, 2.75), .08, .07, 7, tint(off, .8)).bar(V(d * 14.8, 0, 2.7), V(d * 13, 0, 3.25), .05, .045, 5, tint(off, .8)).bar(V(d * 14.82, 0, 2), V(d * 13.2, 0, 3.15), .03, .03, 4, tint(off, .8)); out.solid(p[0], p[2], .2, p[1] + 2.8);
        const Q = [V(d * 12.8, -.9 / k, 2.9), V(d * 12.8, .9 / k, 2.9), V(d * 12.8, .9 / k, 3.95), V(d * 12.8, -.9 / k, 3.95)], R = [Q[3], Q[2], Q[1], Q[0]]; F.quad(...Q, WHITE).quad(...R, WHITE); const q4 = [V(d * 12.76, -.3 / k, 3.05), V(d * 12.76, .3 / k, 3.05), V(d * 12.76, .3 / k, 3.5), V(d * 12.76, -.3 / k, 3.5)]; N.quad(...q4, tint(ORANGE, .9)).quad(q4[3], q4[2], q4[1], q4[0], tint(ORANGE, .9));
        for (let v = 0; v < 10; v++) { const f = w => V(d * 12.4 + .24 / k * cos(w / 5 * PI), .24 / k * sin(w / 5 * PI), 3.05), g = w => V(d * 12.4 + .14 / k * cos(w / 5 * PI), .14 / k * sin(w / 5 * PI), 2.62); N.bar(f(v), f(v + 1), .012, .012, 4, ORANGE).bar(f(v), g(v + 1), .006, .006, 3, WHITE).bar(f(v), g(v - 1), .006, .006, 3, WHITE); } yield;
      }
    }
  } else if (kind === 13) { // small pitches of artificial turf in cages: a x b of them. look 2: the pale old one at Gwangnaru
    const T = s.look === 2 ? [.47, .58, .4] : [.2, .43, .16], A = L / s.a, B = W / s.b, a = L / 2, b = W / 2; yield* lay(F, H, rect4(-a, a, -b, b), O, T);
    for (let i = 0; i < s.a; i++) for (let j = 0; j < s.b; j++) {
      const t = (i - (s.a - 1) / 2) * A, u = (j - (s.b - 1) / 2) * B, x = A / 2 - .9, y = B / 2 - .9, l = (p, r, v, w) => line(N, m(t + p, u + r), m(t + v, u + w), .08, OL, LINE), n = 12, R = min(3, y * .35);
      const lng = x >= y; for (const k of [-1, 1]) { l(-x, k * y, x, k * y); l(k * x, -y, k * x, y); if (lng) { l(k * x, -y * .5, k * (x - 4), -y * .5); l(k * x, y * .5, k * (x - 4), y * .5); l(k * (x - 4), -y * .5, k * (x - 4), y * .5); goal(t + k * x, u, 3, 2, -k, .045); } yield; } l(0, -y, 0, y);
      for (let v = 0; v < n; v++) l(R * cos(v / n * 2 * PI), R * sin(v / n * 2 * PI), R * cos((v + 1) / n * 2 * PI), R * sin((v + 1) / n * 2 * PI)); yield;
    }
    const Q = [[-a, -b], [a, -b], [a, b], [-a, b]]; for (let i = 0; i < 4; i++) yield* fence(Q[i], Q[(i + 1) % 4], 4, 0, i % 2 ? -1 : 1);
    if (s.a > 1) yield* fence([0, -b], [0, b], 2.2, 0, 2); if (s.b > 1) yield* fence([-a, 0], [a, 0], 2.2, 0, 2);
  } else if (kind === 17) { // baseball ground, t from the home plate to the middle of the outfield
    const EARTH = tint(mix(CLAY, SAND, .35), .84), PALE = tint(SAND, 1.06), D = 27.43, k = D * Math.SQRT1_2, base = (t, u, w) => up(N, [[t - w, u], [t, u - w], [t + w, u], [t, u + w]].map(([a, b]) => P(a, b, OL + .02)), WHITE);
    yield* lay(F, H, s.P, O, (i, j) => tint(EARTH, .992 + .016 * hash(i, j, 17)));
    yield* lay(F, H, Array.from({ length: 18 }, (_, i) => m(k * 1.02 + 16.5 * cos(i / 9 * PI), 16.5 * sin(i / 9 * PI))), O + .012, PALE); yield* lay(F, H, Array.from({ length: 10 }, (_, i) => m(3.2 * cos(i / 5 * PI), 3.2 * sin(i / 5 * PI))), O + .014, PALE);
    yield* lay(N, H, Array.from({ length: 12 }, (_, i) => m(18 + 2.7 * cos(i / 6 * PI), 2.7 * sin(i / 6 * PI))), O + .024, tint(CLAY, .95));
    const end = (a, b) => { let best = 200; const [x, z] = m(0, 0), [X, Z] = m(a, b), dx = X - x, dz = Z - z; for (let i = 0; i < s.P.length; i++) { const p = s.P[i], q = s.P[(i + 1) % s.P.length], ex = q[0] - p[0], ez = q[1] - p[1], d = dx * ez - dz * ex; if (abs(d) < 1e-9) continue; const t = ((p[0] - x) * ez - (p[1] - z) * ex) / d, v = ((p[0] - x) * dz - (p[1] - z) * dx) / d; if (t > 0 && v >= 0 && v <= 1) best = min(best, t); } return best - .5; }; // metres to the edge
    for (const e of [-1, 1]) { const l = end(Math.SQRT1_2, e * Math.SQRT1_2) * Math.SQRT1_2; line(N, m(.4, e * .4), m(l, e * l), .08, OL, LINE); base(k, e * k, .27); for (const u of [.75, 1.95]) line(N, m(-.9, e * u), m(.9, e * u), .06, OL, LINE); yield; }
    base(k * 2, 0, .27); base(0, 0, .3); up(N, [[17.96, -.3], [18.1, -.3], [18.1, .3], [17.96, .3]].map(([a, b]) => P(a, b, OL + .03)), WHITE);
    const net = tint(ZINC, .75); yield* fence([-5, -5], [-5, 5], 6, 0, -1, net); yield* fence([-5, 5], [1, 10], 6, 0, -1, net); yield* fence([1, -10], [-5, -5], 6, 0, -1, net);
  } else { // the skate and inline yard at Ttukseom: outline from the map, ramps where the satellite picture shows them
    const TEAL = [.2, .5, .52], RIM = [.58, .27, .22], Y = s.yard, mid = Y.o.reduce((a, p) => [a[0] + p[0] / Y.o.length, a[1] + p[1] / Y.o.length], [0, 0]), G = [.66, .65, .61]; yield* lay(F, H, Y.o, O, RIM);
    yield* lay(F, H, Y.o.map(([x, z]) => { const l = hypot(x - mid[0], z - mid[1]); return [x + (mid[0] - x) / l * min(5, l * .08), z + (mid[1] - z) * .17]; }), O + .02, TEAL);
    for (const [x, z, w, d, ht, sort] of Y.r) { // w across, d along the ramp axis
      const cy = cos(s.yaw), sy = sin(s.yaw), g = H(x, z), p = (u, y, v) => [x + cy * u + sy * v, g + y, z - sy * u + cy * v], a = w / 2, b = d / 2, col = tint(G, .92 + .14 * hash(round(x), round(z)));
      // sort 0: banks both ways with a flat top, 1: curved ramp up to a platform with a rail, 2: low box
      const K = sort === 1 ? [[-a, .05], [-a * .45, ht * .12], [-a * .05, ht * .38], [a * .2, ht], [a, ht], [a, -.05]] : sort === 2 ? [[-a, -.05], [-a, ht], [a, ht], [a, -.05]] : [[-a, .05], [-a * .25, ht], [a * .25, ht], [a, .05]];
      for (let i = 0; i + 1 < K.length; i++) F.quad(p(K[i][0], K[i][1], b), p(K[i + 1][0], K[i + 1][1], b), p(K[i + 1][0], K[i + 1][1], -b), p(K[i][0], K[i][1], -b), tint(col, i % 2 ? 1.06 : .9));
      for (let i = 1; i + 1 < K.length; i++) { F.tri(p(...K[0], b), p(...K[i + 1], b), p(...K[i], b), tint(col, .62)); F.tri(p(...K[0], -b), p(...K[i], -b), p(...K[i + 1], -b), tint(col, .62)); }
      if (sort === 1) for (let v = -b; v <= b + .01; v += d / 5) { N.bar(p(a - .05, ht, v), p(a - .05, ht + 1, v), .025, .025, 4, ZINC); } if (sort === 1) F.bar(p(a - .05, ht + 1, -b), p(a - .05, ht + 1, b), .025, .025, 4, ZINC); else for (const k of [-1, 1]) N.bar(p(k * a * (sort ? 1 : .25), ht, -b), p(k * a * (sort ? 1 : .25), ht, b), .03, .03, 4, tint(ZINC, 1.1));
      for (let v = -b + 1; v < b; v += 1.8) for (let u = sort === 2 ? -a + .8 : sort ? a * .1 : -a * .45; u <= a * (sort ? 1 : .45); u += 1.6) { const e = p(u, 0, v); out.solid(e[0], e[2], .8, g + ht); } yield;
    }
  }
}

// Ichon. Seoul (news.seoul.go.kr/env/archives/504273) gives a 200 m × 7 m parabolic speed track and an infield.
// Fit to aerial imagery; the bank, joins, guard rails and gate widths are estimates. Leave the 400 m road course to the road mesh.
function* ichon(s, { H, low }, out) {
  const F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0), yaw = .37, c = cos(yaw), q = sin(yaw);
  const xy = (u, v) => [s.x + c * u - q * v, s.z + q * u + c * v], R = 13, L = (200 - 2 * PI * R) / 4, n = 20;
  const arc = (k, i) => d => xy(k * (L + (R + d) * sin(i * PI / n)), -k * (R + d) * cos(i * PI / n));
  const ice = [.79, .87, .86], blue = [.22, .34, .59], edge = [.16, .26, .46], paint = [.95, .96, .93], rim = [.75, .77, .76];
  const level = .068, lift = (x, z) => {
    const a = x - s.x, b = z - s.z, u = max(0, abs(c * a + q * b) - L), t = min(1, u / 12);
    return .62 * t * t * (3 - 2 * t) * (max(0, hypot(u, c * b - q * a) - R - 1) / 6) ** 2;
  };
  // Clip on the same 10 m DEM grid and diagonal as the other courts before banking only the bends.
  const bank = ([x, y, z]) => [x, y + lift(x, z), z], skin = { tri(a, b, d, col) { F.tri(bank(a), bank(b), bank(d), col); } };
  const h = ([x, z]) => H(x, z) + level + lift(x, z);
  function fence(a, b, start = false, end = false) {
    const P = [a(7), a(7.19), b(7.19), b(7)], A = h(P[0]), B = h(P[3]), X = P.map(p => p[0]), Z = P.map(p => p[1]);
    const p = (i, v) => [X[i], (i < 2 ? A : B) + v, Z[i]], bottom = i => [X[i], H(X[i], Z[i]) - .12, Z[i]];
    F.quad(bottom(0), bottom(3), p(3, .22), p(0, .22), rim);
    F.quad(bottom(2), bottom(1), p(1, .22), p(2, .22), CONC);
    F.quad(p(0, .22), p(3, .22), p(2, .22), p(1, .22), paint);
    const foot = i => F.bar(p(i, .21), p(i, 1.05), .049, .041, 4, STEEL);
    if (start) foot(0);
    foot(3);
    if (start) F.quad(bottom(1), bottom(0), p(0, .22), p(1, .22), CONC);
    if (end) F.quad(bottom(3), bottom(2), p(2, .22), p(3, .22), CONC);
    F.bar(p(0, 1.05), p(3, 1.05), .055, .055, 4, rim, start ? 2 : +end);
    if (!low) N.bar(p(0, .59), p(3, .59), .029, .029, 4, ZINC, start ? 2 : +end);
    out.coll?.push({ x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), pts: new Float32Array(P.flat()), top: max(A, B) + 1.1 });
  }
  const ends = k => Array.from({ length: n + 1 }, (_, i) => arc(k, i)(0));
  yield* lay(F, H, [...ends(1), ...ends(-1)], level, ice);
  for (const k of [1, -1]) {
    const side = u => d => xy(k * u, k * (R + d)), a = side(-L), b = side(L);
    yield* lay(F, H, [a(0), a(7), b(7), b(0)], level, blue);
    yield* lay(F, H, [a(7), a(8.15), b(8.15), b(7)], .055, FLOOR[0]);
    for (const [d, w, col] of [[0, .1, edge], [.83, .085, paint], [6.81, .08, paint]]) {
      yield* lay(F, H, [a(d), a(d + w), b(d + w), b(d)], level + .014, col);
    }
    for (const u of [-.55, 20.5]) mark(H, F, side(u)(.87), side(u)(6.85), .105, level + .029, paint);
    for (let i = 0; i < 14; i++) if (i !== 6 && i !== 7) {
      fence(side(L * (7 - i) / 7), side(L * (6 - i) / 7), i === 8, i === 5);
      yield;
    }
    for (let i = 0; i < n; i++) {
      const a = arc(k, i), b = arc(k, i + 1), m = arc(k, i + .5);
      yield* lay(F, H, [a(0), a(1), b(1), b(0)], level, blue);
      yield* lay(F, H, [a(7), a(8.15), b(8.15), b(7)], .055, FLOOR[0]);
      mark(H, F, a(.05), b(.05), .1, level + .022, edge);
      mark(H, F, a(.87), b(.87), .085, level + .022, paint);
      for (let j = 0; j < 5; j++) {
        const d = arc(k, i + (j + .5) / 5);
        mark(H, N, d(.17), d(.85), .045, level + .023, paint);
      }
      // Use one local radial frame per segment; its cross slope follows the terrain along the lane.
      const [x, z] = m(4), fx = k * sin((i + .5) * PI / n + yaw), fz = -k * cos((i + .5) * PI / n + yaw);
      const local = ([u, v]) => [(u - x) * fz - (v - z) * fx, (u - x) * fx + (v - z) * fz], parts = [];
      const slope = (h(a(4)) - h(b(4))) / (local(a(4))[0] - local(b(4))[0]);
      for (const d of [1, 3, 5]) {
        const Q = [a(d), a(d + 2), b(d + 2), b(d)], pts = Q.map(local);
        yield* lay(skin, H, Q, level, blue);
        const y0 = (h(Q[0]) + h(Q[3])) / 2, y1 = (h(Q[1]) + h(Q[2])) / 2;
        parts.push({ pts, low: min(y0, y1) - 1.5, top: max(y0, y1), rise: [pts[0][1], y0, pts[1][1], y1] });
      }
      out.ways?.push([parts, x, 0, z, fx, fz, 0, slope]);
      fence(a, b);
      yield;
    }
  }
  // Retain the site's name on the river-side rail by the opening towards the signed cycle path.
  const [x, z] = xy(-6.25, R + 7.12), y = H(x, z) + .46;
  F.box(x, y, z, 3.66, .52, .09, NAVY, { yaw: -yaw, bottom: true });
  out.text('이촌 인라인롤러스케이트장', x - q * .06, z + c * .06, -q, c, 1.67, y + .115, .29, paint);
}

export function* build(s, env, out) {
  if (s.kind === 17) return yield* court(s, env, out);
  if (s.rink) return yield* ichon(s, env, out);
  if (s.kind > 14) return yield* (s.kind === 15 ? lot : plaza)(s, env, out);
  if (s.kind > 9) return yield* court(s, env, out);
  const F = out.far, N = out.near, { kind, seed } = s, h = i => hash(seed, i, s.p), rad = RAD[kind], c = cos(s.yaw), q = sin(s.yaw);
  // the spot, or the nearest place along the bank or path with room on fairly level ground
  let X = 0, Z = 0, ok = false; const lim = kind === 7 ? .24 : kind > 4 ? .42 : .5;
  for (const [u, v] of [[0, 0], [2.5, 0], [-2.5, 0], [0, -1.5], [5, 0], [-5, 0], [7.5, -1], [-7.5, -1]].slice(0, TW[kind] ? 8 : 4)) {
    const along = kind > 1 && kind < 5 ? [v, u] : [u, v]; X = s.x + c * along[0] + q * along[1]; Z = s.z - q * along[0] + c * along[1];
    let lo = 1e9, hi = -1e9; for (let i = 0; i < 5; i++) { const y = env.H(X + (i % 4 ? 0 : i ? -rad : rad), Z + (i === 1 ? rad : i === 3 ? -rad : 0)); lo = min(lo, y); hi = max(hi, y); }
    // A metre-wide bank can cut through dry cover on the coarser grid.
    // Check all five footings against the actual Han water level.
    if (lo > 3.55 && hi - lo < lim * max(1, rad) && env.free(X, Z, kind > 4 ? rad : .35)) { ok = true; break; } yield;
  }
  if (!ok) return;
  yield;
  const Y = env.H(X, Z), W = (px, pz) => [X + c * px + q * pz, Z - q * px + c * pz], g = (px, pz) => env.H(...W(px, pz)) - Y;
  let turn = 0; const face = a => { turn = a; F.at(X, Y, Z, s.yaw + a); N.at(X, Y, Z, s.yaw + a); }; face(0);
  // letters on a face: px, pz in the frame of the piece, dir 1 looks along +z, -1 along -z, 2 along +x, -2 along -x
  const text = (t, px, pz, hw, y, ht, col = INK, dir = 1) => { const [x, z] = W(px, pz), a = abs(dir) > 1, k = dir > 0 ? 1 : -1; out.text(t, x, z, (a ? c : q) * k, (a ? -q : c) * k, hw, Y + y, ht, col); face(turn); };
  const leg = (S, x, z, x1, y1, z1, r, col, n = 6) => S.bar([x, g(x, z) - .06, z], [x1, y1, z1], r, r, n, col);
  const solid = (px, pz, r, top) => out.solid(...W(px, pz), r, Y + top);
  const fade = .86 + .2 * h(1);

  if (kind === 0) {
    const O = mix(tint(ORANGE, fade), WHITE, .08 * h(2)), buoy = (S, y, z, tilt) => ring(S, 0, y, z, .285, .062, 16, 5, i => ((i + tilt) % 4 ? O : tint(WHITE, .96)));
    if (seed % 5 < 3) { // open stand: two posts, a sheet, the ring on a hook, a rope coil
      const P = tint(ZINC, .9), y0 = .74;
      for (const k of [-1, 1]) F.box(k * .37, g(k * .37, 0) - .06, 0, .055, 2.1 - g(k * .37, 0) + .06, .055, P);
      F.box(0, y0, .04, .8, 1.02, .022, tint(NAVY, 1.25), { bottom: true }); F.box(0, 1.78, .035, .86, .2, .03, O, { bottom: true });
      F.quad([-.47, 2.07, .22], [.47, 2.07, .22], [.47, 2.15, -.1], [-.47, 2.15, -.1], tint(ZINC, .95)); F.quad([-.47, 2.14, -.1], [.47, 2.14, -.1], [.47, 2.06, .22], [-.47, 2.06, .22], tint(ZINC, .55));
      F.box(0, 2.04, .21, .94, .035, .02, tint(ZINC, .8), { bottom: true });
      buoy(F, 1.36, .125, seed % 4);
      N.bar([0, 1.66, .04], [0, 1.67, .19], .012, .012, 5, IRON, 1).bar([0, 1.67, .19], [0, 1.71, .19], .012, .012, 5, IRON, 1);
      // grab line round the ring, held at the white bands
      for (let i = 0; i < 16; i++) { const f = j => { const a = (j - seed % 4 + .5) / 16 * 2 * PI, r = .352 + .035 * sin((j % 4) / 4 * PI); return [r * cos(a), 1.36 + r * sin(a), .14 - .01 * (j % 4 ? 1 : 0)]; }; N.bar(f(i), f(i + 1), .007, .007, 4, YELLOW); }
      for (let i = 0; i < 3; i++) ring(N, .2 + .012 * (h(i + 5) - .5), .84 + .015 * i, .075 + .02 * i, .1 + .008 * h(i + 9), .012, 10, 4, () => tint(YELLOW, .8 + .12 * h(i + 12)));
      N.bar([.2, .95, .1], [.24, 1.09, .16], .009, .009, 4, tint(YELLOW, .85));
      plate(N, rect(-.2, .78, .32, .19), .058, 0, WHITE); text('구명환', 0, .057, .34, 1.81, .12, WHITE); text('위급할 때 사용', -.2, .066, .145, .89, .05); text('신고 119', -.2, .066, .14, .8, .07, RED);
      N.quad([-.36, .76, .056], [-.1, .75, .056], [-.16, .757, .056], [-.36, .84, .056], tint(DIRT, .8)); // splashed dirt
    } else { // rescue box on two legs with a window
      const y0 = .62, L = tint(O, .8);
      for (const k of [-1, 1]) { F.box(k * .3, g(k * .3, 0) - .06, -.02, .06, y0 + .08 - g(k * .3, 0), .06, tint(ZINC, .85)); N.box(k * .3, g(k * .3, 0), -.02, .16, .03, .16, tint(ZINC, .7)); }
      F.box(0, y0, 0, .86, 1.16, .3, O, { bottom: true }); F.slab([[-.47, -.2], [.47, -.2], [.47, .23], [-.47, .23]], y0 + 1.16, y0 + 1.2, L);
      plate(F, rect(0, y0 + .2, .7, .7), .153, 0, [.17, .2, .21]); // window, the ring behind it
      // The rear half of this ring lies entirely inside the solid rescue box.
      ring(F, 0, y0 + .55, .15, .23, .05, 14, 4, i => (i % 4 ? tint(O, .8) : tint(WHITE, .82)), 2);
      for (const [x, w, y, t] of [[0, .76, .17, .035], [0, .76, .885, .035]]) N.box(x, y0 + y, .16, w, t, .025, ZINC, { bottom: true });
      for (const k of [-1, 1]) N.box(k * .365, y0 + .17, .16, .03, .75, .025, ZINC);
      N.box(.31, y0 + .5, .185, .03, .13, .03, IRON, { bottom: true }); for (const y of [.25, .75]) N.box(-.415, y0 + y, .16, .03, .09, .035, tint(ZINC, .7), { bottom: true });
      for (let i = 0; i < 3; i++) N.quad([-.33 + .2 * i, y0 + .22, .154], [-.27 + .2 * i, y0 + .22, .154], [-.1 + .2 * i, y0 + .88, .154], [-.16 + .2 * i, y0 + .88, .154], [.25, .29, .3]); // sky in the pane
      text('인명구조함', 0, .162, .36, y0 + .985, .13, WHITE); text('신고 119', 0, .162, .3, y0 + .05, .09, WHITE); text('인명구조함', 0, -.162, .36, y0 + .8, .13, WHITE, -1);
    }
    solid(0, 0, .3, 1.9);
  } else if (kind === 1) { // deep water: a post the wind and the ice have pushed over a little
    const lean = (h(1) - .5) * .16, bx = y => lean * (y / 2) ** 1.6, PH = 1.98, cx = bx(1.5);
    // A lower bend keeps the original lean within 5 mm along the post.
    let p = [0, g(0, 0) - .08, 0]; for (const y of [PH * .4, PH]) { const v = [bx(y), y, 0]; F.bar(p, v, .0304, .0304, 6, tint(ZINC, .92), y === PH ? 1 : 0); p = v; }
    const y0 = 1.12, w = .62, t = .8, b = .1 + .12 * h(2), kc = h(3) < .5 ? -1 : 1, front = tint(WHITE, .95);
    // panel with one lower corner bent back
    const C = kc < 0 ? [[cx - w / 2 + .17, y0], [cx + w / 2, y0], [cx + w / 2, y0 + t], [cx - w / 2, y0 + t], [cx - w / 2, y0 + .15]] : [[cx - w / 2, y0], [cx + w / 2 - .17, y0], [cx + w / 2, y0 + .15], [cx + w / 2, y0 + t], [cx - w / 2, y0 + t]];
    plate(F, C, .05, .012, front); const e0 = [cx + kc * w / 2, y0 + .15, .05], e1 = [cx + kc * (w / 2 - .17), y0, .05], e2 = [cx + kc * (w / 2 - .02), y0 + .02, .05 - b]; if (kc > 0) F.tri(e1, e2, e0, front).tri(e1, e0, e2, ZINC); else F.tri(e0, e2, e1, front).tri(e0, e1, e2, ZINC);
    plate(F, rect(cx, y0 + t - .2, w - .03, .185), .053, 0, tint(RED, fade));
    const T = [[cx - .17, y0 + .27], [cx + .17, y0 + .27], [cx, y0 + .57]]; plate(F, T, .053, 0, INK); plate(F, [[cx - .135, y0 + .29], [cx + .135, y0 + .29], [cx, y0 + .53]], .056, 0, tint(YELLOW, fade));
    // a person in the water up to the chest
    plate(N, disc(cx + .005, y0 + .425, .025, 7), .059, 0, INK); stroke(N, cx, y0 + .33, cx + .002, y0 + .395, .05, .059, INK); stroke(N, cx - .01, y0 + .375, cx - .055, y0 + .41, .018, .059, INK); stroke(N, cx + .01, y0 + .375, cx + .05, y0 + .415, .018, .059, INK);
    for (let i = 0; i < 6; i++) stroke(N, cx - .11 + .036 * i, y0 + .32 + (i & 1) * .015, cx - .074 + .036 * i, y0 + .335 - (i & 1) * .015, .015, .062, INK);
    for (const y of [y0 + .1, y0 + .68]) N.box(bx(y), y, .005, .09, .035, .085, tint(ZINC, .75), { bottom: true });
    text('위 험', cx, .062, .26, y0 + t - .185, .145, WHITE); text('수심이 깊습니다', cx, .062, .25, y0 + .175, .075); text('들어가지 마세요', cx, .062, .2, y0 + .06, .068, RED);
    for (let i = 0; i < 2; i++) stroke(N, cx - .2 + .33 * i + .05 * h(i), y0 + .62, cx - .2 + .33 * i + .05 * h(i), y0 + .45 - .1 * h(i + 7), .012, .0545, [.6, .45, .33]); // rust runs
    solid(0, 0, .12, 1.9);
  } else if (kind === 2) { // cycle path sign, looks along the path
    const P = tint(ZINC, .88), top = 2.62, B = mix(tint(BLUE, fade), WHITE, .06);
    F.bar([0, g(0, 0) - .06, 0], [0, top, 0], .038, .038, 8, P, 1); N.bar([0, g(0, 0) - .03, 0], [0, .05, 0], .12, .1, 9, CONC, 1);
    if (seed % 2) { // the lanes apart: cycles left, walkers right
      plate(F, rect(0, 1.86, .98, .62), .062, .02, WHITE); plate(F, rect(-.236, 1.89, .45, .56), .065, 0, B); plate(F, rect(.236, 1.89, .45, .56), .065, 0, mix(tint(GREEN, 1.25), WHITE, .05));
      cyclePic(N, -.236, 2.13, .22, .069, WHITE); walkPic(N, .236, 2.1, .23, .069, WHITE); text('자전거', -.236, .072, .19, 1.94, .11, WHITE); text('보행자', .236, .072, .19, 1.94, .11, WHITE);
      for (const y of [1.95, 2.35]) N.box(0, y, .01, .11, .04, .09, tint(ZINC, .7), { bottom: true });
    } else {
      plate(F, disc(0, 2.28, .31, 18), .062, .015, WHITE); plate(F, disc(0, 2.28, .29, 18), .065, 0, B); cyclePic(N, 0, 2.13, .25, .069, WHITE);
      plate(F, rect(0, 1.5, .52, .4), .062, .015, WHITE); hoop(N, 0, 2.28, .31, .02, .07, tint(WHITE, .9), 18); plate(N, rect(0, 1.74, .48, .14), .065, 0, tint(GREEN, 1.15));
      text('안전속도', 0, .072, .2, 1.76, .1, WHITE); text('20 km/h', 0, .072, .22, 1.54, .15);
      for (const y of [1.6, 2.2]) N.box(0, y, .01, .11, .04, .09, tint(ZINC, .7), { bottom: true });
    }
    if (h(5) < .5) N.box(0, .95 + .3 * h(6), .036, .06, .08, .006, tint(WHITE, .8)); // remains of a sticker
    solid(0, 0, .1, 2.6);
  } else if (kind === 3) { // direction post: +z runs along the path to the park down the river
    const D = tint(IRON, 1.15), km = i => { const p = s.parks[i]; return max(.5, round(hypot(p[1] - s.x, p[2] - s.z) * 1.1 / 500) / 2); }, col = mix(tint(GREEN, fade), WHITE, .04);
    F.bar([0, g(0, 0) - .06, 0], [0, 2.74, 0], .045, .045, 9, D, 1); N.bar([0, 2.74, 0], [0, 2.79, 0], .055, .02, 9, D, 1).bar([0, g(0, 0) - .04, 0], [0, .06, 0], .13, .11, 9, CONC, 1);
    let y = 2.38; const L = 1.08;
    for (const [i, k] of [[s.a, 1], [s.b, -1]]) {
      if (i < 0) continue; const cz = k * (.06 + L / 2), H0 = .24, sk = 0;
      face(PI / 2); // local x is now minus the way down the river, plate looks along +x of the piece
      const e = -k, o = [[e * .07, y], [e * (.07 + L), y], [e * (.07 + L + .15), y + H0 / 2], [e * (.07 + L), y + H0], [e * .07, y + H0]]; if (e < 0) o.reverse();
      plate(F, o, .015, .03, col, col); const v = [[e * .1, y + .02], [e * (.07 + L), y + .02], [e * (.07 + L), y + .032], [e * .1, y + .032]]; if (e < 0) v.reverse(); plate(N, v, .018, 0, WHITE);
      for (const z of [-1, 1]) N.box(e * .03, y + .06, z * .02, .1, .12, .05, tint(D, .9), { bottom: true });
      face(0);
      const n = s.parks[i][0] + '한강공원', dk = km(i) + ' km';
      for (const d of [2, -2]) { const f = d > 0 ? .024 : -.024; text(n, f, k * (.07 + L * .37), L * .33, y + .06, .13, WHITE, d); text(dk, f, k * (.07 + L * .85), L * .13, y + .065, .1, WHITE, d); }
      y -= .31;
    }
    face(PI / 2); // cycle route plate below, both ways
    plate(F, rect(0, 1.42, .3, .3), .06, .015, BLUE); plate(N, rect(0, 1.44, .27, .26), .063, 0, tint(BLUE, 1.08)); cyclePic(N, 0, 1.51, .14, .066, WHITE);
    face(0);
    solid(0, 0, .12, 2.7);
  } else if (kind === 4) { // park pillar at an entrance, both faces alike
    const D = [.27, .28, .28], w = .78, H0 = 2.75, lo = min(g(-.4, 0), g(.4, 0)), name = s.parks[s.p][0];
    F.box(0, lo - .1, 0, 1.02, .22 - lo, .52, tint(CONC, .95)).box(0, .12, 0, w, H0 - .12, .2, D); F.box(-w / 2 - .045, .12, 0, .085, H0 - .12, .23, tint(WOOD, fade)); F.box(.02, H0, 0, w + .12, .03, .26, tint(D, .75), { bottom: true });
    for (const k of [1, -1]) {
      face(k < 0 ? PI : 0); const z = .103;
      plate(F, rect(0, 1.93, w - .06, .68), z, 0, mix(tint(BLUE, .85), GREEN, .25)); plate(F, rect(0, 1.02, w - .1, .8), z, 0, tint(WHITE, .93));
      // the map: river, park, paths, "here"
      const a = -.31, b = .31, zz = z + .003, m = s.parks[s.p][3];
      plate(N, rect(0, 1.18, .62, .6), zz, 0, [.8, .8, .74]); N.quad([a, 1.5, zz + .002], [b, 1.42, zz + .002], [b, 1.66, zz + .002], [a, 1.74, zz + .002], [.47, .62, .72]); N.quad([a, 1.36, zz + .002], [b, 1.29, zz + .002], [b, 1.42, zz + .002], [a, 1.5, zz + .002], [.56, .67, .43]);
      stroke(N, a, 1.43, b, 1.35, .014, zz + .004, [.62, .3, .24]); stroke(N, a, 1.33, b, 1.26, .022, zz + .004, WHITE); for (const x of [-.18, .06, .24]) stroke(N, x, 1.19, x + .02, 1.39, .012, zz + .004, WHITE);
      plate(N, disc(-.02 + .2 * (h(4) - .5), 1.37, .018, 8), zz + .006, 0, RED);
      for (let i = 0; i < 4; i++) { N.quad([-.3, 1.055 + i * .027, zz], [-.27, 1.055 + i * .027, zz], [-.27, 1.073 + i * .027, zz], [-.3, 1.073 + i * .027, zz], [[.47, .62, .72], [.56, .67, .43], RED, [.62, .3, .24]][i]); stroke(N, -.25, 1.064 + i * .027, -.08 - .06 * h(i), 1.064 + i * .027, .008, zz, [.45, .45, .44]); }
      cyclePic(N, -.2, .62, .13, z + .002, WHITE); walkPic(N, .06, .6, .14, z + .002, WHITE); stroke(N, .2, .69, .33, .69, .02, z + .002, WHITE); stroke(N, .33, .69, .28, .74, .02, z + .002, WHITE); stroke(N, .28, .64, .33, .69, .02, z + .002, WHITE);
      const f = k * (z + .008); text(name, 0, f, .33, 2.26, .22, WHITE, k); text('한강공원', 0, f, .32, 2.02, .16, WHITE, k); text('안내도', 0, f, .2, 1.725, .06, INK, k); text(name + '한강공원', 0, f, .3, .42, .07, WHITE, k);
    }
    face(0); for (const x of [-.3, 0, .3]) solid(x, 0, .22, 2.7); 
  } else if (kind === 5) { // two timber loungers looking at the water
    const wood = tint(mix(WOOD, [.5, .48, .44], .35 + .4 * h(1)), fade), K = [[-.92, .86], [-.7, .68], [-.42, .44], [-.12, .345], [.14, .37], [.4, .49], [.62, .44], [1, .28]], cum = [0]; for (let i = 1; i < K.length; i++) cum.push(cum[i - 1] + hypot(K[i][0] - K[i - 1][0], K[i][1] - K[i - 1][1]));
    const at = t => { const f = t * cum[K.length - 1]; let i = 0; while (i < K.length - 2 && cum[i + 1] < f) i++; const u = (f - cum[i]) / (cum[i + 1] - cum[i]); return [K[i][0] + (K[i + 1][0] - K[i][0]) * u, K[i][1] + (K[i + 1][1] - K[i][1]) * u]; };
    for (const k of [-1, 1]) {
      const x = k * .56, dz = .12 * (h(k + 5) - .5), y0 = max(g(x, -.5), g(x, .7), 0), n = 15, th = .026;
      for (let i = 0; i < n; i++) {
        const a = at((i + .08) / n), b = at((i + .84) / n), l = hypot(b[0] - a[0], b[1] - a[1]), ny = (b[0] - a[0]) / l * th, nz = -(b[1] - a[1]) / l * th, w0 = .34 + .004 * h(i + 20), col = tint(wood, .9 + .18 * h(i * 2 + 30 + k));
        const p = [[-w0, a], [w0, a], [w0, b], [-w0, b]].map(([u, v]) => [x + u, y0 + v[1], dz + v[0]]), t = p.map(v => [v[0], v[1] + ny, v[2] + nz]);
        // The dark undersides of the shallow seat slats come in with the rims.
        // Keep both faces of the inclined back and footrest even in the distance.
        F.quad(t[3], t[2], t[1], t[0], col);
        (abs(b[1] - a[1]) <= .034 ? N : F).quad(p[0], p[1], p[2], p[3], tint(col, .6));
        N.quad(p[3], p[2], t[2], t[3], tint(col, .85)).quad(p[1], p[0], t[0], t[1], tint(col, .85)).quad(p[2], p[1], t[1], t[2], tint(col, 1.1)).quad(p[0], p[3], t[3], t[0], tint(col, 1.1));
      }
      yield;
      // Widen the three-sided legs to keep a similar projected width from all sides.
      for (const u of [-.27, .27]) { for (let i = 0; i + 1 < K.length; i++) N.bar([x + u, y0 + K[i][1] - .025, dz + K[i][0]], [x + u, y0 + K[i + 1][1] - .025, dz + K[i + 1][0]], .02, .02, 4, IRON); for (const [z, y] of [[-.55, .53], [.42, .46]]) leg(F, x + u, dz + z, x + u, y0 + y, dz + z, .0235, IRON, 3); N.bar([x + u, y0 + .05, dz - .55], [x + u, y0 + .05, dz + .42], .015, .015, 4, IRON); }
      N.box(x, y0 + .74, dz - .77, .42, .09, .05, tint([.3, .33, .36], .9), { bottom: true }); // head rest
      solid(x, -.4, .34, y0 + .6); solid(x, .35, .34, y0 + .48);
    }

  } else if (kind === 6) { // swing seat in a steel frame
    const P = [[.27, .22, .18], [.2, .25, .23], [.3, .31, .31]][seed % 3], roof = seed % 7 < 4, hy = 2.16, wood = tint(WOOD, fade), sw = (h(2) - .5) * .16, zs = y => sw * (hy - y) / 1.7;
    for (const k of [-1, 1]) { const x = k * 1.12; leg(F, x, .72, x, hy, .05, .034, P, 7); leg(F, x, -.72, x, hy, -.05, .034, P, 7); F.bar([x, .62, -.5], [x, .62, .5], .024, .024, 6, P); for (const z of [-.72, .72]) N.box(x, g(x, z) - .05, z, .2, .08, .2, CONC); solid(x, .45, .16, 2); solid(x, -.45, .16, 2); }
    F.bar([-1.2, hy, 0], [1.2, hy, 0], .042, .042, 8, P, 2);
    if (roof) { for (const k of [-1, 1]) { const e = k * .78, y1 = hy + .06, a = [-1.36, y1 + .24, 0], b = [1.36, y1 + .24, 0], d = [1.36, y1, e], f = [-1.36, y1, e], col = tint(wood, k > 0 ? .8 : .72); if (k > 0) F.quad(a, f, d, b, col).quad(a, b, d, f, tint(col, .55)); else F.quad(a, b, d, f, col).quad(a, f, d, b, tint(col, .55)); for (let i = 1; i < 6; i++) { const u = i / 6, q0 = y1 + .24 - .24 * u + .008, zz = e * u; N.box(0, q0 - .01, zz, 2.72, .014, .02, tint(col, .62)); } F.box(0, y1 - .05, e, 2.74, .07, .03, tint(wood, .65), { bottom: true }); for (const x of [-1.12, 1.12]) N.bar([x, hy, 0], [x, y1, e], .02, .02, 5, P); } }
    const sy = .47, sz = zs(sy);
    for (let i = 0; i < 5; i++) F.box(0, sy + (i === 4 ? .012 : 0), sz - .2 + i * .105, 1.5, .028, .09, tint(wood, .85 + .25 * h(i + 10)), { bottom: true });
    for (let i = 0; i < 4; i++) { const y = sy + .14 + i * .115, z = sz - .27 - i * .035; F.box(0, y, z, 1.5, .09, .026, tint(wood, .85 + .25 * h(i + 20)), { bottom: true }); }
    for (const x of [-.66, 0, .66]) { N.bar([x, sy - .02, sz + .24], [x, sy - .02, sz - .26], .017, .017, 5, P).bar([x, sy - .02, sz - .26], [x, sy + .58, sz - .41], .017, .017, 5, P, 1); }
    for (const k of [-1, 1]) { const x = k * .74, z0 = sz - .2; N.box(x, sy + .24, sz - .06, .05, .03, .42, tint(wood, .9), { bottom: true }).bar([x, sy, sz + .12], [x, sy + .24, sz + .12], .013, .013, 5, P); F.bar([x, sy + .02, sz + .2], [k * .8, hy, .02], .009, .009, 4, tint(ZINC, .75)); F.bar([x, sy + .52, sz - .36], [k * .8, hy, -.02], .009, .009, 4, tint(ZINC, .75)); N.bar([k * .8, hy - .06, 0], [k * .8, hy + .02, 0], .05, .05, 6, IRON); }
    solid(0, sz - .1, .4, .55); 
  } else if (kind === 7) { // low timber deck
    const wood = tint(mix(WOOD, [.49, .47, .43], .3 + .4 * h(1)), fade), w = 3.4, d = 2.2, hi = max(0, g(-w / 2, -d / 2), g(w / 2, -d / 2), g(w / 2, d / 2), g(-w / 2, d / 2)), y = hi + .4, n = 15, b = d / n;
    for (let i = 0; i < n; i++) { const split = (h(i + 70) - .5) * 1.6, z = -d / 2 + b * (i + .5); for (const [x0, x1, j] of [[-w / 2, split - .003, 0], [split + .003, w / 2, 1]]) N.box((x0 + x1) / 2, y - .03, z, x1 - x0 + (h(i) - .5) * .008, .03, b - .012, tint(wood, .84 + .3 * h(i * 2 + j + 80))); }
    yield;
    for (const k of [-1, 1]) { F.box(0, y - .2, k * (d / 2 - .03), w - .05, .165, .04, tint(wood, .7), { bottom: true }).box(k * (w / 2 - .03), y - .2, 0, .04, .165, d - .1, tint(wood, .66), { bottom: true }); for (const x of [-1.45, 0, 1.45]) { const z = k * .92, f = g(x, z); F.box(x, f - .06, z, .09, y - .19 - f + .06, .09, tint(IRON, 1.1)); N.box(x, f - .04, z, .24, .07, .24, CONC); } }
    F.box(0, y - .035, 0, w - .02, .022, d - .02, tint(wood, .75)); // seen between the boards, and alone from afar
    F.quad([-w / 2, y - .19, -d / 2], [w / 2, y - .19, -d / 2], [w / 2, y - .19, d / 2], [-w / 2, y - .19, d / 2], tint(wood, .25)); // dark underside
    const sz = d / 2 + .2, sf = g(.7, sz); F.box(.7, sf + .13, sz, 1.1, .04, .3, tint(wood, .95), { bottom: true }); for (const x of [.25, 1.15]) N.box(x, sf - .04, sz, .06, .17, .24, IRON); // step
    for (let i = 0; i < n; i++) for (const x of [-1.45, 1.45]) { const z = -d / 2 + b * (i + .5); N.quad([x - .012, y + .002, z + .01], [x + .012, y + .002, z + .01], [x + .012, y + .002, z - .012], [x - .012, y + .002, z - .012], tint(IRON, .9)); } // screws
    if (env.bare || env.winter) for (let i = 0; i < 16; i++) { const e = i % 3 === 0, x = (h(i + 100) - .5) * w * .94, z = e ? -d / 2 - .1 - .3 * h(i + 120) : (h(i + 120) - .5) * d * .94, yy = (e ? g(x, z) : y) + .008, a = h(i + 140) * 6.3, l = .04 + .035 * h(i + 160), u = [cos(a) * l, -sin(a) * l], v = [sin(a) * l * .55, cos(a) * l * .55]; N.quad([x - u[0], yy, z - u[1]], [x + v[0], yy + .012, z + v[1]], [x + u[0], yy + .004, z + u[1]], [x - v[0], yy + .015, z - v[1]], tint([.36, .27, .17], .75 + .45 * h(i + 180))); }
    for (const x of [-1.1, 0, 1.1]) for (const z of [-.55, .55]) solid(x, z, .55, y);
  } else if (kind === 8) { // where food deliveries are handed over
    const B = tint([.12, .33, .5], fade), y0 = .55, H0 = 1.75, no = String(s.a || 1);
    for (const k of [-1, 1]) { F.box(k * .52, g(k * .52, 0) - .06, 0, .07, y0 + H0 + .08 - g(k * .52, 0), .07, tint(IRON, 1.2)); N.box(k * .52, g(k * .52, 0) - .02, 0, .2, .04, .2, CONC); }
    F.box(0, y0, 0, .98, H0, .06, B, { bottom: true });
    for (const k of [1, -1]) {
      face(k < 0 ? PI : 0); plate(F, rect(0, y0 + .06, .88, .42), .033, 0, WHITE); plate(F, disc(0, y0 + .84, .27, 18), .033, 0, YELLOW);
      // a scooter with a box
      const L = (a, b, d, e, w) => stroke(N, -.25 + a, y0 + .33 + b, -.25 + d, y0 + .33 + e, w, .037, INK); hoop(N, -.35, y0 + .345, .045, .018, .037, INK, 10); hoop(N, -.13, y0 + .345, .045, .018, .037, INK, 10); L(-.12, .05, .04, .03, .035); L(.03, .03, .08, .13, .02); L(.08, .13, .12, .02, .018); L(.05, .135, .11, .135, .014); plate(N, rect(-.355, y0 + .4, .11, .09), .037, 0, RED);
      const f = k * .045; text('배달존', 0, f, .42, y0 + 1.33, .28, WHITE, k); text(no, 0, f, .2, y0 + .66, .36, INK, k); text('받는 곳', k * .16, f, .22, y0 + .33, .1, INK, k); text('음식은 여기서 받아 주세요', 0, f, .41, y0 + .2, .06, INK, k); text('쓰레기는 되가져가기', 0, f, .38, y0 + .1, .05, [.3, .3, .3], k);
    }
    face(0); solid(-.35, 0, .2, 2.2); solid(.35, 0, .2, 2.2); 
  } else { // cycle rack: steel hoops in a concrete strip
    const lo = min(g(-1.6, 0), g(1.6, 0), g(0, -.45), g(0, .45)), hi = max(0, g(-1.7, -.4), g(1.7, -.4), g(1.7, .4), g(-1.7, .4)), y = hi + .035, n = 5;
    F.box(0, lo - .1, 0, 3.5, y - lo + .1, .85, tint(CONC, .92), { top: CONC });
    for (let i = 0; i < n; i++) { // hoops across the strip, one bumped out of line
      const x = -1.36 + i * .68, l = i === seed % 7 ? .07 : (h(i + 3) - .5) * .015, a = .26, t = .78, k = tint(ZINC, .92 + .14 * h(i)), p = [[-a, 0], [-a, t - .12], [-a + .035, t - .035], [-a + .12, t], [a - .12, t], [a - .035, t - .035], [a, t - .12], [a, 0]].map(([z, v]) => [x + l * v, y + v, z]);
      for (let j = 0; j + 1 < p.length; j++) N.bar(p[j], p[j + 1], .024, .024, 6, k); F.bar(p[0], [x + l * (t - .05), y + t - .05, -a], .017, .017, 4, k).bar([x + l * t, y + t, -a + .05], [x + l * t, y + t, a - .05], .017, .017, 4, k).bar([x + l * (t - .05), y + t - .05, a], p[7], .017, .017, 4, k); for (const z of [-a, a]) N.bar([x, y, z], [x, y + .012, z], .06, .06, 8, tint(ZINC, .75), 1); solid(x, 0, .12, y + .75);
    }
    F.box(1.66, y, -.3, .05, 1.5, .05, tint(ZINC, .8)); plate(F, rect(1.66, y + 1.12, .4, .4), -.27, .012, tint(BLUE, fade)); cyclePic(N, 1.66, y + 1.27, .19, -.266, WHITE); text('자전거 보관대', 1.66, -.262, .18, y + 1.16, .065, WHITE);
  }
}
