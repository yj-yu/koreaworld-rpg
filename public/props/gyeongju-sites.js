// Gyeongju's old city up close: the tile-capped wall round Daereungwon, the bare tree between two mounds that visitors queue to be photographed with,
// the rail and gravel ring round Cheomseongdae, and the pond of Wolji with stone banks, two islands, two of its three pavilions and the warm lamps
// that made its night view famous (the third, Imhaejeon, is the landmark gyeongju-donggung-wolji). Outlines are mapped (gyeongju-sites-data.js,
// OpenStreetMap ODbL). Heights of wall and bank, stone sizes, pavilion details, the tree and lamp brightness are estimated by eye.
// Each site is one merged mesh with one shared material: one draw where it is seen, nothing built further than BUILD m away. heritage-sites.js loads
// this module when the player comes near. Attribute kd picks the surface: 0 plain, 1 cut stone, 2 roof tile, 3 turf, 4 stones in clay. uv is in stones,
// tiles or metres. nl is how much lamp light reaches the surface after dark.
import { lawnDry } from '../props-ext/plaza-season.js';
import { WALL, FENCE, POND, PAVILIONS } from './gyeongju-sites-data.js';
export const NEAR = 1500, BUILD = 620, DROP = 800, WATER = 55.45, WALL_H = 1.75, BANK = 3.3;
const { hypot, min, max, abs, round, floor, sin, cos, PI, sign } = Math;
const C = { stone: [.21, .185, .15], cut: [.27, .245, .205], clay: [.25, .185, .12], tile: [.05, .056, .066], turf: [.125, .19, .05], red: [.25, .045, .03], green: [.04, .115, .08], ochre: [.46, .3, .1], soffit: [.12, .1, .07], gravel: [.31, .26, .19], wood: [.16, .095, .055], bark: [.17, .145, .125], white: [.42, .4, .35], rope: [.3, .25, .17] };
const hash = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };

/** Collects triangles that face the way their normal points */
export function builder() {
  const pos = [], nor = [], col = [], kd = [], nl = [], uv = [];
  const tri = (P, N, c, k, l, U) => {
    const [a, b, d] = P, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = hypot(nx, ny, nz); if (L < 1e-7) return;
    const f = nx * N[0] + ny * N[1] + nz * N[2] < 0; if (f) L && (nx = -nx, ny = -ny, nz = -nz);
    for (const i of f ? [0, 2, 1] : [0, 1, 2]) { pos.push(...P[i]); nor.push(nx / L, ny / L, nz / L); col.push(...c); kd.push(k); nl.push(Array.isArray(l) ? l[i] : l); uv.push(...U[i]); }
  };
  const quad = (a, b, c, d, N, colr, k = 0, l = 0, U = [[0, 0], [1, 0], [1, 1], [0, 1]]) => { const l4 = Array.isArray(l) ? l : [l, l, l, l]; tri([a, b, c], N, colr, k, [l4[0], l4[1], l4[2]], [U[0], U[1], U[2]]); tri([a, c, d], N, colr, k, [l4[0], l4[2], l4[3]], [U[0], U[2], U[3]]); };
  // Box turned by yaw about its middle, foot at y
  const box = (x, y, z, w, h, d, yaw, c, l = 0, k = 0, bottom = false) => {
    const cs = cos(yaw), sn = sin(yaw), p = (u, v, t) => [x + u * cs + t * sn, y + v, z - u * sn + t * cs], n = (u, v, t) => [u * cs + t * sn, v, -u * sn + t * cs], W = w / 2, D = d / 2;
    for (const s of [-1, 1]) { quad(p(s * W, 0, -D), p(s * W, 0, D), p(s * W, h, D), p(s * W, h, -D), n(s, 0, 0), c, k, l, k === 1 ? [[0, 0], [round(d) || 1, 0], [round(d) || 1, round(h * 2) || 1], [0, round(h * 2) || 1]] : undefined); quad(p(-W, 0, s * D), p(W, 0, s * D), p(W, h, s * D), p(-W, h, s * D), n(0, 0, s), c, k, l, k === 1 ? [[0, 0], [round(w) || 1, 0], [round(w) || 1, round(h * 2) || 1], [0, round(h * 2) || 1]] : undefined); }
    quad(p(-W, h, -D), p(W, h, -D), p(W, h, D), p(-W, h, D), [0, 1, 0], c, 0, l * .5); if (bottom) quad(p(-W, 0, -D), p(W, 0, -D), p(W, 0, D), p(-W, 0, D), [0, -1, 0], c, 0, l);
  };
  // Tapering stem between two points
  const stem = (a, b, r0, r1, c, n = 6, l = 0) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = hypot(...d) || 1, w = d.map(v => v / L), t = abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    let u = [w[1] * t[2] - w[2] * t[1], w[2] * t[0] - w[0] * t[2], w[0] * t[1] - w[1] * t[0]]; const q = hypot(...u); u = u.map(v => v / q); const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    for (let i = 0; i < n; i++) { const A = i / n * 2 * PI, B = (i + 1) / n * 2 * PI, D = A => u.map((x, k) => x * cos(A) + v[k] * sin(A)), p = D(A), s = D(B), m = D((A + B) / 2), at = (o, e, r) => o.map((x, k) => x + e[k] * r); quad(at(a, p, r0), at(a, s, r0), at(b, s, r1), at(b, p, r1), m, c, 0, l); }
  };
  return { quad, box, stem, tri, get count() { return pos.length / 3; }, arrays: () => ({ position: [pos, 3], normal: [nor, 3], color: [col, 3], uv: [uv, 2], kd: [kd, 1], nl: [nl, 1] }) };
}
const tint = (c, k) => c.map(v => v * k);
/** Points of a flat [x, z, ...] ring with the unit direction that leaves the ring (counter clockwise in x, z) */
export function rim(R, off = 1) {
  const n = R.length / 2, P = Array.from({ length: n }, (_, i) => [R[i * 2], R[i * 2 + 1]]);
  return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], e = hypot(p[0] - a[0], p[1] - a[1]) || 1, f = hypot(b[0] - p[0], b[1] - p[1]) || 1, x = (p[1] - a[1]) / e + (b[1] - p[1]) / f, z = -(p[0] - a[0]) / e - (b[0] - p[0]) / f, l = hypot(x, z) || 1; return { x: p[0], z: p[1], nx: x / l * off, nz: z / l * off }; });
}
function resample(R, step) { const n = R.length / 2, o = []; for (let i = 0; i < n; i++) { const x = R[i * 2], z = R[i * 2 + 1], X = R[(i + 1) % n * 2], Z = R[(i + 1) % n * 2 + 1], k = max(1, round(hypot(X - x, Z - z) / step)); for (let j = 0; j < k; j++) o.push(x + (X - x) * j / k, z + (Z - z) * j / k); } return o; }

/** Tile-capped wall of stones set in clay; it steps with the ground */
export function buildWall(H, data = WALL) {
  const b = builder(), solids = [], [ox, oz] = data.o, T = .27, E = .5;
  for (const R of data.runs) for (let i = 0, s = 0; i + 3 < R.length; i += 2) {
    const x0 = R[i], z0 = R[i + 1], x1 = R[i + 2], z1 = R[i + 3], L = hypot(x1 - x0, z1 - z0); if (L < .4) continue;
    const ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux, h0 = H(ox + x0, oz + z0), h1 = H(ox + x1, oz + z1), top = WALL_H, p = (t, y, d) => [x0 + ux * L * t + nx * d, (t ? h1 : h0) + y, z0 + uz * L * t + nz * d];
    for (const q of [-1, 1]) {
      b.quad(p(0, -.6, q * T), p(1, -.6, q * T), p(1, top, q * T), p(0, top, q * T), [nx * q, 0, nz * q], C.clay, 4, [.5, .5, .12, .12], [[s, -.6], [s + L, -.6], [s + L, top], [s, top]]);
      b.quad(p(0, top - .02, q * E), p(1, top - .02, q * E), p(1, top + .42, 0), p(0, top + .42, 0), [nx * q, 1.2, nz * q], C.tile, 2, .05, [[s / .28, 0], [(s + L) / .28, 0], [(s + L) / .28, .7], [s / .28, .7]]);
      b.quad(p(0, top - .02, q * E), p(1, top - .02, q * E), p(1, top - .02, q * T), p(0, top - .02, q * T), [0, -1, 0], C.soffit, 0, .3);
    }
    for (const q of [-1, 1]) b.quad(p(0, top + .36, q * .11), p(1, top + .36, q * .11), p(1, top + .56, q * .07), p(0, top + .56, q * .07), [nx * q, .1, nz * q], tint(C.tile, 1.5)); b.quad(p(0, top + .56, -.07), p(1, top + .56, -.07), p(1, top + .56, .07), p(0, top + .56, .07), [0, 1, 0], tint(C.tile, 1.6));
    for (const [t, e] of [[0, i === 0], [1, i + 5 >= R.length]]) if (e) { const N = [ux * (t ? 1 : -1), 0, uz * (t ? 1 : -1)]; b.quad(p(t, -.6, -T), p(t, -.6, T), p(t, top, T), p(t, top, -T), N, C.clay, 4, .3, [[0, -.6], [.54, -.6], [.54, top], [0, top]]); b.quad(p(t, top - .02, -E), p(t, top - .02, E), p(t, top + .5, .07), p(t, top + .5, -.07), N, C.white); }
    const w = T + .06, q = [[0, -w], [1, -w], [1, w], [0, w]].map(([t, d]) => p(t, 0, d)); solids.push(solid(q.flatMap(v => [v[0] + ox, v[2] + oz]), max(h0, h1) + top + .4)); s += L;
  }
  return { b, solids };
}
function solid(L, top) { const xs = L.filter((_, i) => !(i & 1)), zs = L.filter((_, i) => i & 1); return { pts: new Float32Array(L), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top, walkableRoof: true }; }

/** The photo spot of Daereungwon: one slim tree in the gap between two mounds. Bare in winter, white in early spring, green in summer */
export function buildTree(H, o = WALL.o, at = [-37, -74], bare = 1, bloom = 0) {
  const b = builder(), y = H(o[0] + at[0], o[1] + at[1]); let k = 5; const r = () => hash(k++, 3);
  const grow = (p, d, L, w, n) => {
    const q = [p[0] + d[0] * L, p[1] + d[1] * L, p[2] + d[2] * L]; b.stem(p, q, w, w * .68, C.bark, n > 3 ? 6 : n > 1 ? 4 : 3);
    if (n <= 1 && bare < .5) { const s = bloom > .5 ? .16 : .3, c = bloom > .5 ? [.8, .74, .7] : [.06, .13, .035]; for (let i = 0; i < 2; i++) { const t = [q[0] + (r() - .5) * .7, q[1] + (r() - .5) * .6, q[2] + (r() - .5) * .7], a = r() * 6.3; b.quad([t[0] - cos(a) * s, t[1] - s, t[2] - sin(a) * s], [t[0] + cos(a) * s, t[1] - s * .6, t[2] + sin(a) * s], [t[0] + cos(a) * s, t[1] + s, t[2] + sin(a) * s], [t[0] - cos(a) * s, t[1] + s * .7, t[2] - sin(a) * s], [0, 1, .3], c); } }
    if (!n) return; const m = n > 3 ? 4 : n > 1 ? 3 : 2, a0 = r() * 6.3;
    for (let i = 0; i < m; i++) { const a = a0 + i / m * 2 * PI + r() * .7, s = .42 + r() * .35, e = [d[0] * .75 + cos(a) * s, d[1] * .8 + .24 + r() * .15, d[2] * .75 + sin(a) * s], l = hypot(...e); grow(i === 0 ? q : [p[0] + (q[0] - p[0]) * (.62 + r() * .38), p[1] + (q[1] - p[1]) * (.62 + r() * .38), p[2] + (q[2] - p[2]) * (.62 + r() * .38)], e.map(v => v / l), L * (.62 + r() * .2), w * .58, n - 1); }
  };
  grow([at[0], y - .2, at[1]], [.04, 1, .02], 1.7, .13, 4); return b;
}

/** Low rail of round posts and two bars, and the gravel ring visitors walk outside it */
export function buildFence(H, data = FENCE) {
  const b = builder(), solids = [], [ox, oz] = data.o, R = resample(data.ring, 2.1), a = data.ring, A = a.reduce((s, _, i) => i & 1 ? s : s + a[i] * a[(i + 3) % a.length] - a[(i + 2) % a.length] * a[i + 1], 0), V = rim(R, A > 0 ? 1 : -1), n = V.length, y = (p, d) => H(ox + p.x + p.nx * d, oz + p.z + p.nz * d);
  for (let i = 0; i < n; i++) {
    const p = V[i], q = V[(i + 1) % n], yp = y(p, 0), yq = y(q, 0); b.stem([p.x, yp - .2, p.z], [p.x, yp + .72, p.z], .06, .055, C.wood, 6, .25);
    for (const h of [.34, .62]) b.stem([p.x, yp + h, p.z], [q.x, yq + h, q.z], .035, .035, C.wood, 4, .25);
    for (const [d0, d1] of [[.7, 1.9], [1.9, 3.1]]) b.quad([p.x + p.nx * d0, y(p, d0) + .05, p.z + p.nz * d0], [q.x + q.nx * d0, y(q, d0) + .05, q.z + q.nz * d0], [q.x + q.nx * d1, y(q, d1) + .05, q.z + q.nz * d1], [p.x + p.nx * d1, y(p, d1) + .05, p.z + p.nz * d1], [0, 1, 0], C.gravel, 5, .12, [[p.x + p.nx * d0, p.z + p.nz * d0], [q.x + q.nx * d0, q.z + q.nz * d0], [q.x + q.nx * d1, q.z + q.nz * d1], [p.x + p.nx * d1, p.z + p.nz * d1]]);
    solids.push(solid([[p, .1], [q, .1], [q, -.1], [p, -.1]].flatMap(([v, d]) => [ox + v.x + v.nx * d, oz + v.z + v.nz * d]), max(yp, yq) + .7));
  }
  return { b, solids };
}

/** One open pavilion: stone base, red posts, coloured beams and brackets, a hipped and gabled tile roof with lifted corners */
export function pavilion(b, x, z, w, d, y) {
  const lx = w >= d, L = max(w, d) / 2, W = min(w, d) / 2, P = (u, h, v) => lx ? [x + u, y + h, z + v] : [x + v, y + h, z - u], N = (u, h, v) => lx ? [u, h, v] : [v, h, -u], bx = (u, h, v, a, e, c, col, l = 0, k = 0, bt) => { const p = P(u, h, v); b.box(p[0], p[1], p[2], a, e, c, lx ? 0 : PI / 2, col, l, k, bt); };
  const base = .75, H0 = base + 3.5, IN = 1.15, nu = max(3, round((2 * L - 2 * IN) / 3.2)), nv = max(2, round((2 * W - 2 * IN) / 3.2)), cu = i => -L + IN + (2 * L - 2 * IN) * i / nu, cv = j => -W + IN + (2 * W - 2 * IN) * j / nv;
  bx(0, -2.6, 0, 2 * L, 2.6 + base - .16, 2 * W, C.cut, .8, 1); bx(0, base - .16, 0, 2 * L + .16, .16, 2 * W + .16, tint(C.cut, 1.12), .8);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { if (i % nu && j % nv && nv > 2 && (i + j) % 2) continue; const p = P(cu(i), base, cv(j)); b.stem(p, [p[0], y + H0, p[2]], .2, .18, C.red, 8, 1.1); bx(cu(i), base, cv(j), .6, .12, .6, tint(C.cut, .9), .8); }
  for (const s of [-1, 1]) {
    bx(0, H0 - .42, s * (W - IN), 2 * (L - IN), .42, .2, C.green, 1.2, 0, true); bx(s * (L - IN), H0 - .42, 0, .2, .42, 2 * (W - IN), C.green, 1.2, 0, true);
    bx(0, H0, s * (W - IN), 2 * (L - IN) + .3, .1, .3, C.ochre, 1.2); bx(s * (L - IN), H0, 0, .3, .1, 2 * (W - IN) + .3, C.ochre, 1.2);
    bx(0, H0 + .1, s * (W - IN), 2 * (L - IN), .62, .1, C.white, 1); bx(s * (L - IN), H0 + .1, 0, .1, .62, 2 * (W - IN), C.white, 1);
    const mu = round((2 * L - 2 * IN) / 1.6), mv = round((2 * W - 2 * IN) / 1.6);
    for (let i = 0; i <= mu; i++) { const u = -L + IN + (2 * L - 2 * IN) * i / mu; bx(u, H0 + .1, s * (W - IN + .16), .16, .28, .62, C.green, 1.3, 0, true); bx(u, H0 + .38, s * (W - IN + .3), .5, .26, .9, i % 2 ? C.red : tint(C.green, 1.3), 1.3, 0, true); }
    for (let i = 1; i < mv; i++) { const v = -W + IN + (2 * W - 2 * IN) * i / mv; bx(s * (L - IN + .16), H0 + .1, v, .62, .28, .16, C.green, 1.3, 0, true); bx(s * (L - IN + .3), H0 + .38, v, .9, .26, .5, i % 2 ? C.red : tint(C.green, 1.3), 1.3, 0, true); }
    // Rail between the posts of the outer row, open in the middle of the land side
    for (const h of [.28, .55]) { bx(0, base + h, s * (W - IN), 2 * (L - IN), .07, .07, C.red, 1); bx(s * (L - IN), base + h, 0, .07, .07, 2 * (W - IN), C.red, 1); }
  }
  bx(0, base, 0, 2 * (L - IN), .1, 2 * (W - IN), C.wood, 1);
  // Roof: rise by distance from the eave, hollow slope, corners lifted; past the gable line the ends are hipped
  const OV = .95, A = L + OV, B = W + OV, y0 = H0 + .62, RISE = B * .62, G = A - B * .62, prof = t => t * (.62 + .38 * t), lift = (u, v) => .62 * (abs(u) / A) ** 6 * (abs(v) / B) ** 4 + .14 * max((abs(u) / A) ** 8, (abs(v) / B) ** 6);
  const top = (u, v, hip) => y0 + RISE * prof(max(0, hip ? min(B - abs(v), (A - abs(u))) / B : (B - abs(v)) / B)) + lift(u, v);
  const SV = [-1, -.86, -.66, -.42, -.18, 0, .18, .42, .66, .86, 1].map(v => v * B), sec = (us, hip) => { for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < SV.length; j++) {
    const u0 = us[i], u1 = us[i + 1], v0 = SV[j], v1 = SV[j + 1], um = abs(u0 + u1) / 2, vm = abs(v0 + v1) / 2, end = hip && A - um < B - vm, q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], uvq = q.map(([u, v]) => end ? [v / .3, A - abs(u)] : [u / .3, B - abs(v)]), p = q.map(([u, v]) => P(u, top(u, v, hip), v)), e = q.map(([u, v]) => P(u, top(u, v, hip) - .2 - .16 * min(1, min(B - abs(v), A - abs(u))), v));
    b.quad(...p, [0, 1, 0], C.tile, 2, .06, uvq); if (min(A - um, B - vm) < 2.6) b.quad(...e, [0, -1, 0], C.soffit, 6, 1.15, uvq);
  } };
  const su = [-A, -A + .7, -A + 1.6, -G]; sec(su, true); sec([-G, -G * .5, 0, G * .5, G], false); sec(su.map(v => -v).reverse(), true);
  // eave edge, gables, ridges
  const edge = (a, c) => { const n = 10; for (let i = 0; i < n; i++) { const f = t => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], p = f(i / n), q = f((i + 1) / n), tp = top(...p, true), tq = top(...q, true); b.quad(P(p[0], tp - .2, p[1]), P(q[0], tq - .2, q[1]), P(q[0], tq + .02, q[1]), P(p[0], tp + .02, p[1]), N(a[0] === c[0] ? sign(a[0]) : 0, 0, a[1] === c[1] ? sign(a[1]) : 0), tint(C.tile, 1.9), 0, .8); } };
  for (const s of [-1, 1]) {
    edge([-A, s * B], [A, s * B]); edge([s * A, -B], [s * A, B]);
    for (let j = 0; j + 1 < SV.length; j++) { const v0 = SV[j], v1 = SV[j + 1], l0 = top(s * G, v0, true), l1 = top(s * G, v1, true), h0 = top(s * G, v0, false), h1 = top(s * G, v1, false); if (h0 - l0 + h1 - l1 > .05) b.quad(P(s * G, l0, v0), P(s * G, l1, v1), P(s * G, h1, v1), P(s * G, h0, v0), N(s, 0, 0), C.red, 0, .5); }
    const rib = (a, c, hip, r) => { const n = 6; for (let i = 0; i < n; i++) { const f = t => { const u = a[0] + (c[0] - a[0]) * t, v = a[1] + (c[1] - a[1]) * t; return P(u, top(u, v, hip) + r * .7, v); }; b.stem(f(i / n), f((i + 1) / n), r, r, tint(C.tile, 2.2), 5, .1); } };
    for (const q of [-1, 1]) { rib([s * G, 0], [s * G, q * B * .62], false, .17); rib([s * (A - B * .62), q * B * .38], [s * A, q * B], true, .16); }
  }
  const r = P(0, y0 + RISE + lift(0, 0), 0); b.box(r[0], r[1] - .12, r[2], 2 * G + .5, .52, .34, lx ? 0 : PI / 2, C.white, .1); b.box(r[0], r[1] + .4, r[2], 2 * G + .6, .1, .42, lx ? 0 : PI / 2, C.tile);
  for (const s of [-1, 1]) bx(s * (G + .1), y0 + RISE - .1, 0, .42, 1, .5, tint(C.tile, 1.6), .1);
  return y0 + RISE;
}

/** Wolji: courses of cut stone down into the water, coping, a turf bank with a rope, and stones set along the islands */
export function buildPond(H, data = POND) {
  const b = builder(), solids = [], [ox, oz] = data.o, yB = WATER - .75;
  data.rings.forEach((ring, ri) => {
    const R = resample(ring, ri ? 2 : 3.2), V = rim(R, ri ? -1 : 1), n = V.length, wide = ri ? 2.4 : BANK, h = (p, d) => H(ox + p.x + p.nx * d, oz + p.z + p.nz * d);
    let Y = V.map(p => min(ri ? 56.35 : 57.05, max(56.05, h(p, wide + (ri ? 0 : 1.5)) + .1))); for (let k = 0; k < 6; k++) Y = Y.map((v, i) => (Y[(i + n - 1) % n] + 2 * v + Y[(i + 1) % n]) / 4);
    for (let i = 0; i < n; i++) {
      const p = V[i], q = V[(i + 1) % n], yp = Y[i], yq = Y[(i + 1) % n], L = hypot(q.x - p.x, q.z - p.z), N = [-(p.nx + q.nx), .15, -(p.nz + q.nz)], at = (t, d, y) => [p.x + (q.x - p.x) * t + (p.nx + (q.nx - p.nx) * t) * d, y, p.z + (q.z - p.z) * t + (p.nz + (q.nz - p.nz) * t) * d], rows = 3;
      for (let r = 0; r < rows; r++) {
        const m = max(1, round(L / 1.15)), sh = r % 2 ? .5 : 0;
        for (let j = 0; j < m; j++) { const t0 = max(0, (j - (j ? sh * .5 : 0)) / m), t1 = j === m - 1 ? 1 : (j + 1 - sh * .5) / m, a = r / rows, c = (r + 1) / rows, y = (t, f) => yB + (yp + (yq - yp) * t - .16 - yB) * f, e = -.05 * hash(i * 7 + j, r), k = .72 + .5 * hash(i * 13 + j, r + ri * 5), lo = a * .12, hi = c * .12; b.quad(at(t0, e + lo, y(t0, a)), at(t1, e + lo, y(t1, a)), at(t1, e + hi, y(t1, c)), at(t0, e + hi, y(t0, c)), N, tint(C.stone, k), 1, [1.5 - a * .8, 1.5 - a * .8, 1.5 - c * .8, 1.5 - c * .8]); }
      }
      b.quad(at(0, .02, yp - .16), at(1, .02, yq - .16), at(1, .02, yq), at(0, .02, yp), N, tint(C.cut, .95), 1, .8, [[0, 0], [round(L) || 1, 0], [round(L) || 1, 1], [0, 1]]); b.quad(at(0, .02, yp), at(1, .02, yq), at(1, .62, yq), at(0, .62, yp), [0, 1, 0], tint(C.cut, .95 + .12 * hash(i, 9)), 1, .5, [[0, 0], [round(L) || 1, 0], [round(L) || 1, 1], [0, 1]]);
      const mid = wide * .5, small = ri > 1, ye = small ? [yp + .1, yq + .1] : [h(p, wide) + .05, h(q, wide) + .05], m0 = max((yp + ye[0]) / 2, h(p, mid) + .05), m1 = max((yq + ye[1]) / 2, h(q, mid) + .05), uv = (t, d) => { const v = at(t, d, 0); return [v[0], v[2]]; };
      b.quad(at(0, .62, yp - .03), at(1, .62, yq - .03), at(1, mid, m1), at(0, mid, m0), [0, 1, 0], C.turf, 3, [.2, .2, .07, .07], [uv(0, .62), uv(1, .62), uv(1, mid), uv(0, mid)]); b.quad(at(0, mid, m0), at(1, mid, m1), at(1, wide, ye[1]), at(0, wide, ye[0]), [0, 1, 0], C.turf, 3, [.07, .07, .02, .02], [uv(0, mid), uv(1, mid), uv(1, wide), uv(0, wide)]);
      if (small) { const c = [V.reduce((s, v) => s + v.x, 0) / n, 56.7, V.reduce((s, v) => s + v.z, 0) / n], a = at(0, wide, ye[0]), e = at(1, wide, ye[1]); b.tri([a, e, c], [0, 1, 0], C.turf, 3, .02, [[a[0], a[2]], [e[0], e[2]], [c[0], c[2]]]); } // too small for the 10 m ground
      if (ri) { for (let k = 0; k < 2; k++) if (hash(i, k + 20) > .55) { const t = hash(i, k + 30), s = .25 + .45 * hash(i, k + 40), c = at(t, .4 + hash(i, k + 50), yp); rock(b, c[0], yp - .15, c[2], s, i * 3 + k); } continue; }
      if (hash(i, 77) > .8) { const s = .25 + .4 * hash(i, 78), c = at(hash(i, 79), 1.1, yp); rock(b, c[0], yp - .2, c[2], s, i + 500); }
      const f = wide - .15;
      solids.push(solid([at(0, 0, 0), at(1, 0, 0), at(1, f, 0), at(0, f, 0)].flatMap(v => [v[0] + ox, v[2] + oz]), max(yp, yq, ...ye) + .7));
    }
    if (ri) return;
    // the rope along the bank: posts where the offset line keeps its distance from the water, so it neither crosses itself nor ends in the air at a sharp corner
    const f = wide - .15, far = p => V.every((a, k) => { const c = V[(k + 1) % n], dx = c.x - a.x, dz = c.z - a.z, t = min(1, max(0, ((p[0] - a.x) * dx + (p[2] - a.z) * dz) / (dx * dx + dz * dz || 1))); return hypot(p[0] - a.x - dx * t, p[2] - a.z - dz * t) > f * .8; });
    const F = []; for (const p of V) { const q = [p.x + p.nx * f, h(p, wide) + .05, p.z + p.nz * f], l = F.at(-1); if (far(q) && !(l && hypot(q[0] - l[0], q[2] - l[2]) < 1.4)) F.push(q); }
    F.forEach((p, k) => { const q = F[(k + 1) % F.length]; b.stem([p[0], p[1] - .3, p[2]], [p[0], p[1] + .75, p[2]], .05, .045, C.wood, 5, .3); if (hypot(q[0] - p[0], q[2] - p[2]) < 9) b.stem([p[0], p[1] + .68, p[2]], [q[0], q[1] + .68, q[2]], .02, .02, C.rope, 3, .3); });
  });
  for (const [x, z, w, d] of PAVILIONS) { const y = max(56.6, H(ox + x, oz + z) + .02); pavilion(b, x, z, w, d, y); solids.push(solid([[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([a, c]) => [ox + x + a / 2, oz + z + c / 2]), y + .75)); }
  return { b, solids };
}
function rock(b, x, y, z, s, k) {
  const r = i => .8 + .4 * hash(k, i), n = 6, ring = (f, h, o) => Array.from({ length: n }, (_, i) => { const a = (i + (o ? .5 : 0)) / n * 2 * PI + k; return [x + cos(a) * s * f * r(i + o), y + s * h * r(i + o + 9), z + sin(a) * s * f * r(i + o + 3)]; }), A = ring(1, .1, 0), B = ring(.72, .68, 20), t = [x, y + s * .86, z], c = tint(C.stone, .7 + .4 * hash(k, 8));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, N = [cos((i + .5) / n * 2 * PI + k), .3, sin((i + .5) / n * 2 * PI + k)]; b.tri([A[i], A[j], B[i]], N, tint(c, .8), 0, .7, [[0, 0], [1, 0], [0, 1]]); b.tri([A[j], B[j], B[i]], N, tint(c, .9), 0, .7, [[1, 0], [1, 1], [0, 1]]); b.tri([B[i], B[j], t], [N[0], 2, N[2]], tint(c, 1.05), 0, .3, [[0, 0], [1, 0], [0, 1]]); }
}

export function material(THREE) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }), U = m.userData.U = { uGl: { value: 0 }, uDry: { value: lawnDry() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kd;attribute float nl;varying vec4 vGs;varying float vGd;').replace('#include <project_vertex>', '#include <project_vertex>\nvGs=vec4(uv,kd,nl);vGd=-mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vGs;varying float vGd;uniform float uGl,uDry;
float gsH(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
float gsN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gsH(i),gsH(i+vec2(1,0)),f.x),mix(gsH(i+vec2(0,1)),gsH(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{int k=int(vGs.z+.5);vec2 u=vGs.xy;float nr=1.-smoothstep(18.,70.,vGd),md=1.-smoothstep(60.,240.,vGd);
if(k==1){vec2 e=abs(fract(u)-.5);float j=max(smoothstep(.4,.5,e.x),smoothstep(.36,.5,e.y));diffuseColor.rgb*=mix(1.,.45,j*md)*(1.+(gsN(u*7.)-.5)*.5*nr);}
else if(k==2){float r=abs(fract(u.x)-.5)*2.;diffuseColor.rgb*=mix(1.15,mix(.55,1.75,smoothstep(.25,.75,r)),md)*(1.+(fract(u.y/.24)-.5)*.35*nr);}
else if(k==3||k==5){float big=gsN(u*.3)*.6+gsN(u*1.1)*.4,f=gsN(u*17.)*.6+gsN(u*41.)*.4;if(k==3)diffuseColor.rgb*=mix(vec3(.86,.9,.9),vec3(1.75,.95,1.75),uDry);diffuseColor.rgb*=1.+(big-.5)*.34+(f-.5)*.7*nr;}
else if(k==4){float row=floor(u.y/.34);vec2 q=vec2(u.x/.6+gsH(vec2(row,3.))*7.,u.y/.34),c=floor(q);vec2 f=fract(q)-.5+vec2(gsH(c)-.5,gsH(c+9.)-.5)*.16;float d=length(f*vec2(1.05,1.15));float st=1.-smoothstep(.43,.54,d+(gsH(c+4.)-.5)*.1);
vec3 sc=vec3(.33,.31,.28)*(.65+.7*gsH(c+2.));diffuseColor.rgb=mix(diffuseColor.rgb*(1.+(gsN(u*9.)-.5)*.3),sc,mix(.6,st,md));}
else if(k==6){diffuseColor.rgb*=mix(.8,.45+1.1*step(.5,fract(u.x)),md);}}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.6,.26)*(vGs.w*uGl);');
    if (!/#define USE_UV/.test(s.vertexShader)) s.vertexShader = '#define USE_UV\n' + s.vertexShader;
  };
  m.customProgramCacheKey = () => 'gyeongju-sites1';
  return m;
}
export function geometry(THREE, list) {
  const g = new THREE.BufferGeometry(), A = list.map(b => b.arrays());
  for (const k of Object.keys(A[0])) { const n = A.reduce((s, a) => s + a[k][0].length, 0), f = new Float32Array(n); let o = 0; for (const a of A) { f.set(a[k][0], o); o += a[k][0].length; } g.setAttribute(k, new THREE.BufferAttribute(k === 'color' || k === 'position' || k === 'uv' ? f : k === 'normal' ? Int8Array.from(f, v => round(v * 127)) : k === 'kd' ? Uint8Array.from(f) : f, A[0][k][1], k === 'normal')); }
  g.computeBoundingSphere(); return g;
}
export const SITES = [
  { id: 'daereungwon', o: WALL.o, r: 330, shadow: false, build(H, date) { const w = buildWall(H), m = date.getUTCMonth(), d = date.getUTCDate(), dry = lawnDry(+date), bloom = m === 2 && d > 22 || m === 3 && d < 8; return { list: [w.b, buildTree(H, undefined, undefined, dry > .5 && !bloom || bloom ? (bloom ? 0 : 1) : 0, bloom ? 1 : 0)], solids: w.solids }; } },
  { id: 'cheomseongdae', o: FENCE.o, r: 24, shadow: false, build(H) { const w = buildFence(H); return { list: [w.b], solids: w.solids }; } },
  { id: 'wolji', o: POND.o, r: 110, shadow: true, build(H) { const w = buildPond(H); return { list: [w.b], solids: w.solids }; } },
];
export function create(o, THREE) {
  const { scene, streamer } = o, H = (x, z) => o.heightAt(x, z), live = new Map(); let mat = null, src = null, n = 0;
  const probes = s => [[0, 0], [s.r, 0], [-s.r, 0], [0, s.r], [0, -s.r], [s.r * .6, s.r * .6], [-s.r * .6, -s.r * .6]].map(([x, z]) => [s.o[0] + x, s.o[1] + z]);
  const drop = s => { const v = live.get(s.id); if (!v) return; live.delete(s.id); scene.remove(v.mesh); v.mesh.geometry.dispose(); guard(v, null); };
  const guard = (v, p) => { const ex = o.coll?.extra; if (!ex) return; for (const b of v.solids) { const near = p && p.x > b.x0 - 70 && p.x < b.x1 + 70 && p.z > b.z0 - 70 && p.z < b.z1 + 70, has = v.on.has(b); if (near && !has) { v.on.add(b); ex.push(b); } else if (!near && has && !(p && p.x > b.x0 - 100 && p.x < b.x1 + 100 && p.z > b.z0 - 100 && p.z < b.z1 + 100)) { v.on.delete(b); const i = ex.indexOf(b); if (i >= 0) ex.splice(i, 1); } } };
  return {
    live,
    update(t, p) {
      if (!p) return;
      if (n++ % 30 === 0) for (const s of SITES) {
        const d = hypot(p.x - s.o[0], p.z - s.o[1]) - s.r, v = live.get(s.id);
        if (d > DROP) { drop(s); continue; }
        if (v) { guard(v, p); const k = probes(s).reduce((a, q) => a + H(...q), 0); if (abs(k - v.key) > .3) drop(s); else { v.mesh.visible = d < BUILD + 60; continue; } }
        if (d > BUILD || !probes(s).every(q => streamer.hasTerrainAt(...q))) continue;
        mat ||= material(THREE); const w = s.build(H, new Date()), g = geometry(THREE, w.list), mesh = new THREE.InstancedMesh(g, mat, 1); mesh.setMatrixAt(0, new THREE.Matrix4()); // the bundle hands over no plain Mesh
       
        mesh.name = 'gyeongju-' + s.id; mesh.position.set(s.o[0], 0, s.o[1]); mesh.receiveShadow = true; mesh.castShadow = s.shadow; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); scene.add(mesh);
        live.set(s.id, { mesh, solids: w.solids, on: new Set(), key: probes(s).reduce((a, q) => a + H(...q), 0) }); break;
      }
      if (!mat) return; src ||= scene.getObjectByName?.('streetlight-pools') || null; const u = mat.userData.U; u.uGl.value = 2.6 * (src?.material?.uniforms?.uGlow?.value || 0); if (n % 600 === 1) u.uDry.value = lawnDry();
    },
    dispose() { for (const s of SITES) drop(s); mat?.dispose(); mat = null; },
  };
}
