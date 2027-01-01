// The marked courses of the national park mountains (Seoraksan: Ulsanbawi, Osaek, Cheonbuldong, Hangyeryeong; Hallasan: Seongpanak, Gwaneumsa,
//   Yeongsil, Eorimok; Jirisan: Jungsan-ri, Baengmudong, Nogodan; Deogyusan: Gucheondong; Sobaeksan: Cheondong, Eouigok, Huibang; Odaesan:
//   Sangwonsa; Taebaeksan: Yuilsa, Danggol; Wolchulsan: Cheonhwangsa): way posts with the distance left, summit marks, a board at each start. The mapped stairs of the courses stand as stairs with
//   rails in hill-walks.js; logs, stone steps and ropes of the plain path come from hill-trails.js as on every hill.
// Where: public/data/nature/mountain-courses.json (scripts/nature/mountain-courses.py; OpenStreetMap contributors through Overture Maps, ODbL).
// Facts: the line of each course, the places of the numbered posts and their numbers (설악 01-19), the names and heights of the summits, the
//   distances (measured along the mapped line, so some percent under the walked distance printed in the parks).
// ESTIMATES: posts without a number (one every 500 m where none is mapped), the look of posts, boards, summit stones and the lookout rail of
//   Ulsanbawi, which side of the path they stand on. The height on a post (해발) is the game's ground there, not a survey reading.
import { tint, hash } from './kit.js';
export const id = 'mountain-courses', R = 90, FINE = 16;
const { hypot, atan2, sin, cos, PI, round, max, min } = Math;
const BROWN = [.33, .245, .18], CREAM = [.93, .90, .80], STEEL = [.50, .52, .53], STONE = [.47, .455, .43], GREEN = [.16, .30, .22], YELLOW = [.90, .74, .12], RED = [.62, .10, .08], INK = [.10, .10, .10];
const km = d => `${(d / 10).toFixed(1)}km`;

let file = null; /** the course file, read once for this module and for the stairs of hill-walks.js */
export const courseFile = env => file ||= env.json('nature/mountain-courses.json');
export async function load(env) {
  const d = await courseFile(env), P = [];
  d.posts.forEach(([x, z, tag, boards], i) => P.push({ k: 'p' + i, t: 'p', x, z, r: 2, tag, boards }));
  d.summits.forEach(([x, z, name, h, kind, tx, tz], i) => P.push({ k: 's' + i, t: kind === 'deck' ? 'd' : 's', x, z, r: 170, name, h, tx: tx / 100, tz: tz / 100, seed: i }));
  d.heads.forEach(([x, z, tx, tz, list], i) => P.push({ k: 'h' + i, t: 'h', x, z, r: 30, tx: tx / 100, tz: tz / 100, rows: list.map(c => d.courses[c]) }));
  return { P };
}
export function sites(D, x, z, r) { return D.P.filter(s => Math.abs(s.x - x) < r + s.r && hypot(s.x - x, s.z - z) < r + s.r); }
export function* build(site, env, out) { yield* ({ p: post, s: stone, d: lookout, h: head })[site.t](site, env, out); }

// a clear spot beside the path: off every way, nothing standing there, not on a ledge
function spot(env, x, z, ux, uz, list, r = .2) {
  for (const d of list) { const a = x + ux * d, b = z + uz * d; if (env.cover(a, b) !== 3 && !env.road(a, b, r) && env.free(a, b, r) && Math.abs(env.H(a, b) - env.H(x, z)) < Math.abs(d) * 1.2 + .5) return [a, b]; }
  return null;
}
// pointed board along local +x, lettered on both faces
function arrow(o, out, x, y, z, f, hy, name, dist, col) {
  const h = .2, l = 1.02, Q = [[-.2, 0], [l - .16, 0], [l - .02, h / 2], [l - .16, h], [-.2, h]], za = .064, zb = .099, F = (q, k) => [q[0], hy + q[1], k];
  o.far.at(x, y, z, f); o.near.at(x, y, z, f);
  o.far.quad(F(Q[0], zb), F(Q[1], zb), F(Q[3], zb), F(Q[4], zb), col).tri(F(Q[1], zb), F(Q[2], zb), F(Q[3], zb), col).quad(F(Q[1], za), F(Q[0], za), F(Q[4], za), F(Q[3], za), col).tri(F(Q[2], za), F(Q[1], za), F(Q[3], za), col);
  Q.forEach((q, j) => { const r = Q[(j + 1) % 5]; o.far.quad(F(q, za), F(r, za), F(r, zb), F(q, zb), tint(col, j > 1 && j < 4 ? 1.25 : .75)); });
  for (const k of [.014, h - .02]) o.near.box((l - .36) / 2, hy + k, zb, l - .1, .006, .001, CREAM);
  const ax = cos(f), az = -sin(f), nx = sin(f), nz = cos(f), nw = min(.3, name.length * .039);
  const put = (t, u, side, hw, v, hh) => out.text(t, x + ax * u + nx * (side > 0 ? zb + .003 : za - .003), z + az * u + nz * (side > 0 ? zb + .003 : za - .003), nx * side, nz * side, hw, y + hy + v, hh, CREAM);
  for (const [side, u] of [[1, .36], [-1, .46]]) { put(name, u, side, nw, .092, .075); put(dist, u, side, .12, .03, .045); }
}

// way post: square timber, a board for each way, the park's position plate (number, height, 119) where the post is a mapped one
function* post(site, env, out) {
  const [b0] = site.boards, ux = -b0[3] / 100, uz = b0[2] / 100, at = spot(env, site.x, site.z, ux, uz, [2, -2, 2.6, -2.6, 3.3, -3.3]); if (!at) return; yield;
  const [x, z] = at, y = env.H(x, z), w = tint(BROWN, 1.05), yaw = atan2(b0[2], b0[3]) + PI / 2, o = out;
  o.far.at(x, y, z, yaw).box(0, -.3, 0, .125, 2.62, .125, w).box(0, 2.32, 0, .15, .07, .15, tint(w, .8), { taper: .35, bottom: true });
  o.near.at(x, y, z, yaw).box(0, -.35, 0, .3, .37, .27, [.52, .51, .49], { taper: .8 });
  site.boards.slice(0, 4).forEach(([name, d, dx, dz], i) => arrow(o, out, x, y, z, atan2(dx, dz) - PI / 2, 1.94 - i * .27, name, km(d), tint(BROWN, .92 + .12 * i)));
  yield;
  if (site.tag) { // plate facing the path
    const f = atan2(site.x - x, site.z - z), nx = sin(f), nz = cos(f), X = x + nx * .075, Z = z + nz * .075, n = site.boards.length, top = 1.94 - n * .27 - .04;
    o.far.at(x, y, z, f).box(0, top - .42, .066, .34, .42, .01, YELLOW, { bottom: true }).box(0, top - .09, .0685, .34, .09, .01, GREEN, { bottom: true });
    out.text('국립공원', X, Z, nx, nz, .1, y + top - .075, .055, [.96, .96, .94]); out.text(site.tag, X, Z, nx, nz, .14, y + top - .2, .075, INK);
    out.text(`해발 ${round(y)}m`, X, Z, nx, nz, .12, y + top - .3, .055, INK); out.text('119 신고', X, Z, nx, nz, .085, y + top - .39, .045, RED);
  }
  out.solid(x, z, .09, y + 2.3);
  out.marker = { x, y, z, course: site };
}

// summit stone: rough granite with the name cut into the face that looks down the path, on a low heap of rock
function* stone(site, env, out) {
  const { tx, tz } = site, at = spot(env, site.x + tx * 2.5, site.z + tz * 2.5, -tz, tx, [0, 1.5, -1.5, 3, -3], .5) || [site.x + tx * 2.5, site.z + tz * 2.5], [x, z] = at, y = env.H(x, z);
  const f = atan2(-tx, -tz), nx = sin(f), nz = cos(f), col = tint(STONE, .96 + .1 * hash(site.seed, 1, 71)), o = out.far.at(x, y, z, f); yield;
  for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI + hash(site.seed, i, 72), r = .75 + .5 * hash(site.seed, i, 73); o.rock(cos(a) * r, -.05, sin(a) * r * .8, .34 + .2 * hash(site.seed, i, 74), .24, .3, tint(col, .82 + .2 * hash(site.seed, i, 75)), { seed: site.seed * 9 + i, sunk: .35 }); }
  yield;
  // the stone itself: a slab whose top is knocked off askew
  const W = .62, D = .21, Hh = 1.62, L = [[-W, 0, D], [W, 0, D], [W * .9, Hh * .93, D * .8], [.1, Hh, D * .75], [-W * .82, Hh * .88, D * .8]], B = L.map(([a, b]) => [a * .96, b, -D]);
  const P3 = p => [p[0], p[1] + .1, p[2]], Fp = L.map(P3), Bp = B.map(P3);
  for (let i = 1; i < 4; i++) { o.tri(Fp[0], Fp[i], Fp[i + 1], col); o.tri(Bp[0], Bp[i + 1], Bp[i], tint(col, .85)); }
  for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; if (i) o.quad(Fp[i], Bp[i], Bp[j], Fp[j], tint(col, i === 2 || i === 3 ? 1.08 : .8)); }
  o.box(0, -.3, 0, 1.5, .42, .7, tint(col, .88), { taper: .92 });
  const X = x + nx * (D + .004), Z = z + nz * (D + .004), red = site.name === '대청봉';
  out.text(site.name, X, Z, nx, nz, min(.5, site.name.length * .15), y + .95, .27, red ? RED : INK);
  out.text(`${site.h.toLocaleString('en')}m`, X, Z, nx, nz, .2, y + .66, .13, red ? RED : INK);
  if (site.name === '백록담') { // the timber post of the east rim beside it
    const px = x - nz * 1.9, pz = z + nx * 1.9, py = env.H(px, pz); out.far.at(px, py, pz, f).box(0, -.2, 0, .2, 2.4, .2, BROWN);
    out.text('한라산', px + nx * .104, pz + nz * .104, nx, nz, .085, py + 1.9, .075, CREAM); out.text('동능정상', px + nx * .104, pz + nz * .104, nx, nz, .095, py + 1.76, .06, CREAM); out.solid(px, pz, .15, py + 2.2);
  }
  out.solid(x, z, .55, y + 1.7);
  out.marker = { stone: site.name, elevation: site.h, x, y, z };
}

// lookout on bare rock: steel posts with two rails round the end of the stairs, open towards them, and the summit board
function* lookout(site, env, out) {
  const { tx, tz, x, z } = site, f = atan2(tx, tz), c = cos(f), s = sin(f), W = ([u, v]) => [x + c * u + s * v, z - s * u + c * v], col = tint(STEEL, 1.05);
  const ring = [[-2.6, .4], [-2.6, 2.6], [-2.6, 4.8], [-1.3, 5.6], [0, 5.6], [1.3, 5.6], [2.6, 4.8], [2.6, 2.6], [2.6, .4]].map(W).map(([a, b]) => [a, env.H(a, b), b]);
  const o = out.far.at(0, 0, 0);
  for (let i = 0; i < ring.length; i++) {
    yield; const p = ring[i], q = ring[i + 1]; o.bar([p[0], p[1] - .2, p[2]], [p[0], p[1] + 1.15, p[2]], .03, .03, 6, col, 1);
    if (q && Math.abs(q[1] - p[1]) < 2) { for (const h of [1.12, .62]) o.bar([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .022, .022, 5, col); for (let k = 0; k < 3; k++) { const t = (k + .5) / 3, a = p[0] + (q[0] - p[0]) * t, b = p[2] + (q[2] - p[2]) * t; out.solid(a, b, .45, max(p[1], q[1]) + 1.15); } }
  }
  const [bx, bz] = W([0, 5.1]), by = env.H(bx, bz), nx = -tx, nz = -tz, g = atan2(nx, nz), b = out.far.at(bx, by, bz, g);
  for (const e of [-.62, .62]) b.box(e, -.2, 0, .07, 1.9, .07, col);
  b.box(0, 1.02, .04, 1.4, .62, .03, GREEN, { bottom: true });
  out.text(site.name, bx + nx * .06, bz + nz * .06, nx, nz, .46, by + 1.3, .2, CREAM); out.text(`해발 ${site.h}m`, bx + nx * .06, bz + nz * .06, nx, nz, .3, by + 1.1, .1, CREAM);
}

// board at the start: the park, each course from here with its length, under a small roof
function* head(site, env, out) {
  // The mapped start can be on a pavement with no room for a physical
  // sign. Keep its route and footing independent of the roadside board.
  const start = env.cover(site.x, site.z) === 3 ? null :
    { x: site.x, z: site.z, y: env.H(site.x, site.z), course: site, trailMap: true };
  const { tx, tz } = site, at = spot(env, site.x, site.z, -tz, tx, [3.2, -3.2, 4.2, -4.2, 5.5, -5.5], .9);
  if (!at) { if (start) out.marker = start; return; }
  yield;
  // turned half towards whoever sets out
  const [x, z] = at, y = max(env.H(x - tx, z - tz), env.H(x + tx, z + tz)), l = hypot(site.x - x, site.z - z), f = atan2((site.x - x) / l - tx, (site.z - z) / l - tz), nx = sin(f), nz = cos(f), o = out.far.at(x, y, z, f), w = tint(BROWN, 1.1);
  for (const e of [-1.05, 1.05]) { o.box(e, -.6, 0, .14, 3.1, .14, w); out.solid(x + cos(f) * e, z - sin(f) * e, .12, y + 2.5); }
  o.box(0, .75, .02, 1.96, 1.3, .05, GREEN, { bottom: true });
  for (const [k, t] of [[1, tint(w, .8)], [-1, tint(w, .68)]]) o.quad([-1.3, 2.42, k * .5], [1.3, 2.42, k * .5], [1.3, 2.68, 0], [-1.3, 2.68, 0], t).quad([1.3, 2.42, k * .5], [-1.3, 2.42, k * .5], [-1.3, 2.68, 0], [1.3, 2.68, 0], tint(t, .7));
  const X = x + nx * .05, Z = z + nz * .05, ax = cos(f), az = -sin(f);
  out.text(site.rows[0].park, X, Z, nx, nz, .8, y + 1.76, .18, CREAM);
  site.rows.slice(0, 3).forEach((c, i) => { const v = y + 1.46 - i * .22; out.text(`${c.start} - ${c.end}`, X - ax * .28, Z - az * .28, nx, nz, .58, v, .135, CREAM); out.text(`${(c.len / 1000).toFixed(1)}km`, X + ax * .62, Z + az * .62, nx, nz, .26, v, .135, [.95, .82, .3]); });
  out.marker = { x, y, z, course: site, start };
  out.text('정해진 탐방로를 이용합시다', X, Z, nx, nz, .8, y + .84, .09, CREAM);
}
