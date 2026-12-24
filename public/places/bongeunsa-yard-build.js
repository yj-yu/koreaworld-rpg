// Shapes of bongeunsa-yard: everything around the halls. One still mesh, one of paper, needles, water and small movable things.
import { shapes } from './shapes.js';
import { C, uv, rnd } from './bongeunsa-yard-art.js';
const { sin, cos, atan2, hypot, max, min, abs, PI, ceil, floor, round } = Math;
const GRANITE = '#a8a49a', LIGHT = '#bcb8ad', DARK = '#7f7b72', TIMBER = '#75543a', BROWN = '#54382a', TILE = '#4a4f52', IRON = '#3a3b3c', BRONZE = '#5b5a40', W = '#ffffff';
export const STATUE = { x: 6899, z: 5658, yaw: .873, top: 41.7 }, OLD = { x: 7000.3, z: 5618, yaw: .458, top: 41.45 }; // OSM node, facing 130 degrees; the court as published stands behind the main hall
export const PAGODA = { x: 7007.9, z: 5664.3 };

export function build(K, statueIsHome) {
  const { THREE } = K, S = shapes(THREE), P = shapes(THREE), M = new THREE.Matrix4(), low = K.low, r = rnd(5), solids = [], parts = [], coll = K.coll();
  const h = (x, z) => K.ground(x, z), wall = (x, z, rad) => coll?.hits?.({ x, z }, rad), road = (x, z) => coll?.kindAt?.(x, z, true) === 1;
  const frame = (x, z, yaw) => ({ x, z, yaw, at: (u, v) => [x + u * cos(yaw) + v * sin(yaw), z - u * sin(yaw) + v * cos(yaw)], of(X, Z) { const a = X - x, b = Z - z; return [a * cos(yaw) - b * sin(yaw), a * sin(yaw) + b * cos(yaw)]; } });
  const V3 = q => new THREE.Vector3(...q), up_ = new THREE.Vector3(0, 1, 0);
  /** round bar without its two end faces: they are inside something or too small to see. Half the triangles of shapes.js bar() */
  const rod = (T, a, b, rad, col, seg) => { const A = V3(a), d = V3(b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(rad, rad, l, seg, 1, true); T.geo(g, col, new THREE.Matrix4().compose(A.addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(up_, d.normalize()), new THREE.Vector3(1, 1, 1))); g.dispose(); return T; };
  for (const T of [S, P]) T.box = (x, y, z, w, H, d, col, yaw = 0) => { bx(T, x, y, z, w, H, d, null, col, yaw); return T; }; // no underside
  const capped = P.bar; for (const T of [S, P]) T.bar = (a, b, rad, col, seg = 5) => rod(T, a, b, rad, col, seg);
  /** box with a picture on every side, from its foot */
  const bx = (T, x, y, z, w, H, d, cell, col = W, yaw = 0, q) => { const g = new THREE.BoxGeometry(w, H, d); g.setIndex(Array.from(g.index.array).filter((_, i) => i < 18 || i > 23)); T.geo(g, col, M.makeRotationY(yaw).setPosition(x, y + H / 2, z), cell == null ? null : uv(cell, ...(q || []))); g.dispose(); };
  /** four corners, each side may be seen; the normal looks up unless down is set */
  const quad = (T, a, b, c, d, cell, col = W, q, down) => { const n = V3(b).sub(V3(a)).cross(V3(d).sub(V3(a))); const flip = (n.y < 0) !== !!down; const e = cell == null ? null : uv(cell, ...(q || [])); flip ? T.quad(d, c, b, a, col, e && [e[0], e[3], e[2], e[1]]) : T.quad(a, b, c, d, col, e); };
  const lathe = (T, x, y, z, prof, col, seg = 8, cell) => { for (let i = 0; i + 1 < prof.length; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; const g = new THREE.CylinderGeometry(r1, r0, max(.001, y1 - y0), seg, 1, i + 2 < prof.length); T.geo(g, col, M.makeTranslation(x, y + (y0 + y1) / 2, z), cell == null ? null : uv(cell)); g.dispose(); } };
  const block = (F, u0, u1, v0, v1, top, o = {}) => parts.push({ F, p: { low: o.low ?? -9, top, pts: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ...o } });
  const box = (x, z, w, d, yaw, top, lowY) => { const f = frame(x, z, yaw), q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(p => f.at(...p)), X = q.map(p => p[0]), Z = q.map(p => p[1]); solids.push({ pts: q.flat(), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top, ...(lowY != null ? { low: lowY } : {}) }); };

  // ---- ground that follows the slope
  const lift = .10, liftOf = c => c === C.slab ? lift + .03 : lift, SAND = [.90, .91, .92], KEEP = new Map(), hh = (x, z) => { const k = round(x * 4) + ',' + round(z * 4); let v = KEEP.get(k); if (v == null) KEEP.set(k, v = h(x, z)); return v; };
  function skin(F, u0, u1, v0, v1, step, cell, ok = null, col = W) { const nu = ceil((u1 - u0) / step), nv = ceil((v1 - v0) / step), a = (u1 - u0) / nu, b = (v1 - v0) / nv; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const m = F.at(u0 + (i + .5) * a, v0 + (j + .5) * b); if (ok && !ok(...m)) continue; const c = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([p, q]) => { const w = F.at(u0 + p * a, v0 + q * b); return [w[0], hh(...w) + liftOf(cell), w[1]]; }); quad(S, ...c, cell, col, (i + j) % 2 ? [1, 0, 0, 1] : null); } }
  /** strip along a line of points */
  function strip(pts, w, step, cell, col = W) { const L = along(pts, step); for (let i = 0; i + 1 < L.length; i++) for (const [a, b] of [[-1, 0], [0, 1]]) { const e = [L[i], L[i + 1]].map(p => [a, b].map(k => { const x = p.x + p.nx * k * w / 2, z = p.z + p.nz * k * w / 2; return [x, hh(x, z) + liftOf(cell), z]; })); quad(S, e[0][0], e[1][0], e[1][1], e[0][1], cell, col); } }
  function along(pts, step) { const L = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], l = hypot(c - a, d - b), n = max(1, round(l / step)); for (let k = i ? 1 : 0; k <= n; k++) L.push({ x: a + (c - a) * k / n, z: b + (d - b) * k / n, dx: (c - a) / l, dz: (d - b) / l, nx: -(d - b) / l, nz: (c - a) / l }); } return L; }

  // ---- a tiled hip-and-gable roof. eave, ridge: heights; hw, hd: half sizes of the eave
  function roof(F, hw, hd, eave, ridge, gx, o = {}) {
    const up = o.lift ?? .45, gz = hd * .46, mid = eave + (ridge - eave) * .48, N = o.n || 6, pt = (u, y, v) => { const p = F.at(u, v); return [p[0], y, p[1]]; }, L = s => up * abs(s) ** 3;
    for (const k of [1, -1]) {
      for (let i = 0; i < N; i++) { const s0 = -1 + 2 * i / N, s1 = -1 + 2 * (i + 1) / N;
        for (const [A, B, f] of [[hw, gx, (s, e, y, d) => pt(s * e, y, k * d)], [hd, gz, (s, e, y, d) => pt(k * d, y, s * e)]]) {
          const D = A === hw ? [hd, gz] : [hw, gx], lm = .5, y2 = eave + (mid - eave) * .38, e2 = A + (B - A) * lm, d2 = D[0] + (D[1] - D[0]) * lm;
          quad(S, f(s0, A, eave + L(s0), D[0]), f(s1, A, eave + L(s1), D[0]), f(s1, e2, y2 + L(s1) * .3, d2), f(s0, e2, y2 + L(s0) * .3, d2), C.tiles); quad(S, f(s0, e2, y2 + L(s0) * .3, d2), f(s1, e2, y2 + L(s1) * .3, d2), f(s1, B, mid, D[1]), f(s0, B, mid, D[1]), C.tiles);
          quad(S, f(s0, A, eave + L(s0) - .13, D[0]), f(s1, A, eave + L(s1) - .13, D[0]), f(s1, B * .9, eave + .12, D[1] * .9), f(s0, B * .9, eave + .12, D[1] * .9), C.wood, '#b5a48a', null, true);
          const a = f(s0, A, eave + L(s0) - .13, D[0]), b = f(s1, A, eave + L(s1) - .13, D[0]), c = f(s1, A, eave + L(s1), D[0]), d = f(s0, A, eave + L(s0), D[0]), out = (A === hw ? k : -k) > 0; out ? S.quad(a, b, c, d, '#2f3437') : S.quad(b, a, d, c, '#2f3437');
        } }
      for (let i = 0; i < 3; i++) { const u0 = -gx + 2 * gx * i / 3, u1 = u0 + 2 * gx / 3; quad(S, pt(u0, mid, k * gz), pt(u1, mid, k * gz), pt(u1, ridge, 0), pt(u0, ridge, 0), C.tiles); }
      const a = pt(k * (gx - .12), mid - .02, gz * .94), b = pt(k * (gx - .12), mid - .02, -gz * .94), t = pt(k * (gx - .12), ridge - .05, 0); const c = a.map((q, i) => (q + b[i]) / 2); k > 0 ? S.quad(t, a, c, b, '#7b6147') : S.quad(t, b, c, a, '#7b6147');
      for (const m of [1, -1]) { S.bar(pt(k * gx, mid + .04, m * gz), pt(k * (hw - .1), eave + up + .08, m * (hd - .1)), .1, TILE, 4); S.bar(pt(k * gx, ridge + .02, 0), pt(k * gx, mid + .04, m * gz), .09, TILE, 4); }
    }
    quad(S, pt(-gx, eave + .1, -gz), pt(gx, eave + .1, -gz), pt(gx, eave + .1, gz), pt(-gx, eave + .1, gz), C.wood, '#b5a48a', null, true);
    const e = pt(-gx - .15, ridge + .16, 0), m = pt(0, ridge + .06, 0), f = pt(gx + .15, ridge + .16, 0); S.bar(e, m, .15, TILE, 5).bar(m, f, .15, TILE, 5);
  }
  // ---- walls of field stones, with or without a cap of tiles
  function stoneWall(pts, H, cap, step = 2.6) { const L = along(pts, step); for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, l = hypot(b.x - a.x, b.z - a.z), yaw = atan2(-(b.z - a.z), b.x - a.x), y0 = min(h(a.x, a.z), h(b.x, b.z)), y1 = max(h(a.x, a.z), h(b.x, b.z)) + H; if (road(x, z)) continue;
    bx(S, x, y0 - .4, z, l + .02, y1 - y0 + .4, .46, C.rubble, W, yaw, [0, 0, 1, min(1, (y1 - y0 + .4) / 2)]); box(x, z, l, .46, yaw, y1 + (cap ? .3 : 0), y0 - 2);
    if (cap) { const F = frame(x, z, yaw), q = (u, y, v) => { const p = F.at(u, v); return [p[0], y, p[1]]; }; for (const k of [1, -1]) { quad(S, q(-l / 2, y1, k * .46), q(l / 2, y1, k * .46), q(l / 2, y1 + .3, 0), q(-l / 2, y1 + .3, 0), C.tiles); quad(S, q(-l / 2, y1, k * .46), q(l / 2, y1, k * .46), q(l / 2, y1, 0), q(-l / 2, y1, 0), null, '#33373a', null, true); } S.bar(q(-l / 2, y1 + .31, 0), q(l / 2, y1 + .31, 0), .075, TILE, 5); } } }
  // ---- steps that climb with the slope from a to b
  function flight(a, b, w, rise = .16) {
    const l = hypot(b[0] - a[0], b[1] - a[1]), yaw = atan2(b[0] - a[0], b[1] - a[1]), F = frame(a[0], a[1], yaw), pr = []; let top = -1e9;
    for (let v = 0; v < l; v += .3) { const g = max(...[-w / 2, 0, w / 2].map(u => h(...F.at(u, v + .3)))) + .03; top = max(top, g); pr.push(top); }
    let i = 0; const y0 = h(...F.at(0, -.2)); while (i < pr.length) { let y = max(pr[i], i ? 0 : y0 + .1), j = i; while (j < pr.length && pr[j] <= y + rise * .98) j++; const Y = pr[j - 1], v0 = i * .3, v1 = min(l, j * .3) + .06; bx(S, ...(p => [p[0], Y - .5, p[1]])(F.at(0, (v0 + v1) / 2)), w, .5, v1 - v0, C.plain, (i + j) % 3 ? GRANITE : LIGHT, yaw); block(F, -w / 2, w / 2, v0, v1, Y); i = j; }
    for (const k of [1, -1]) for (let v = 0; v < l - .1; v += l / 6) { const p = F.at(k * (w / 2 + .2), v), q = F.at(k * (w / 2 + .2), v + l / 6), t = V => pr[min(pr.length - 1, max(0, floor(V / .3)))]; S.bar([p[0], t(v) + .95, p[1]], [q[0], t(v + l / 6) + .95, q[1]], .035, '#8d8f8c', 5); S.box(p[0], t(v) - .3, p[1], .1, 1.27, .1, GRANITE, yaw); }
  }
  // ---- stone lantern, about 2.3 m
  function stoneLantern(x, z, s = 1) { const y = h(x, z) - .05; S.box(x, y - .3, z, .95 * s, .48, .95 * s, DARK); lathe(S, x, y + .18, z, [[.42 * s, 0], [.36 * s, .14 * s], [.16 * s, .26 * s], [.14 * s, 1.0 * s], [.34 * s, 1.18 * s], [.34 * s, 1.27 * s]], LIGHT, 6); for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; S.box(x + cos(a) * .24 * s, y + .18 + 1.27 * s, z + sin(a) * .24 * s, .1 * s, .36 * s, .1 * s, GRANITE, -a); } lathe(S, x, y + .18 + 1.6 * s, z, [[.36 * s, 0], [.54 * s, .05 * s], [.3 * s, .24 * s], [.09 * s, .36 * s], [.12 * s, .46 * s], [.01, .62 * s]], GRANITE, 6); bx(P, x, y + .18 + 1.28 * s, z, .3 * s, .33 * s, .3 * s, C.paper); box(x, z, .9 * s, .9 * s, 0, y + 2.4 * s, y - 1); }

  // ---- paper lanterns
  const lanternAt = (x, y, z, cell, tag = 1, s = 1, yaw = r() * 6) => { const e = uv(cell), n = 5, ring = [[.11, .19], [.2, .02], [.13, -.17]]; for (let k = 0; k < 2; k++) { const g = new THREE.CylinderGeometry(ring[k][0] * s, ring[k + 1][0] * s, (ring[k][1] - ring[k + 1][1]) * s, n, 1, true); P.geo(g, W, M.makeRotationY(yaw).setPosition(x, y + (ring[k][1] + ring[k + 1][1]) / 2 * s, z), [e[0], k ? e[1] : (e[1] + e[3]) / 2, e[2], k ? (e[1] + e[3]) / 2 : e[3]]); g.dispose(); } if (tag) P.face(x, y - .5 * s, z, .13 * s, .32 * s, yaw, uv(C.tag)); };
  const sag = (k, d) => 4 * d * (k * k - k);
  /** strings of lanterns between two crossbars. n strings, gap metres apart; pick(string, i): the cell */
  function strings(A, B, width, n, gap, up, pick, side = .25, line = null) {
    const l = hypot(B[0] - A[0], B[1] - A[1]), yaw = atan2(B[0] - A[0], B[1] - A[1]), F0 = frame(A[0], A[1], yaw), bend = v => { if (!line) return 0; let e = 1e9, c = 0; for (const p of line) { const q = F0.of(p.x, p.z), d = abs(q[1] - v); if (d < e) { e = d; c = q[0]; } } return c; }, F = { at: (u, v) => F0.at(u + bend(v), v) }, spans = max(1, round(l / (line ? 11 : 13))), pole = (u, v) => { const [x, z] = F.at(u, v), y = h(x, z); S.tube(x, y - .3, z, .055, .045, up(v) - y + .45, '#6d7168', 6); box(x, z, .2, .2, 0, y + 4, y - 1); };
    for (let k = 0; k <= spans; k++) { const v = l * k / spans; pole(-width / 2 - side, v); pole(width / 2 + side, v); S.bar((p => [p[0], up(v) + .02, p[1]])(F.at(-width / 2 - side, v)), (p => [p[0], up(v) + .02, p[1]])(F.at(width / 2 + side, v)), .03, '#6d7168', 5); }
    const y = v => { const s = v / l * spans, k = min(spans - 1, floor(s)); return up(k * l / spans) + (up((k + 1) * l / spans) - up(k * l / spans)) * (s - k) + sag(s - k, .28); };
    for (let i = 0; i < n; i++) { const u = -width / 2 + width * i / (n - 1), m = floor(l / gap); for (let k = 0; k < spans * 2; k++) { const v0 = l * k / spans / 2, v1 = l * (k + 1) / spans / 2, a = F.at(u, v0), b = F.at(u, v1); S.bar([a[0], y(v0), a[1]], [b[0], y(v1), b[1]], .008, '#3a3a36', 3); } for (let j = 0; j < m; j++) { const v = (j + .5) * l / m, p = F.at(u, v); lanternAt(p[0], y(v) - .27, p[1], pick(i, j), (i + j) % 3 === 0, 1.32); } }
  }

  // ---- pines with red trunks and flat clouds of needles
  const pines = [];
  function pine(x, z, H, seed) {
    const q = rnd(seed), y = h(x, z) - .2, a = q() * 6.3, lean = H * (.05 + q() * .1), mx = x + cos(a) * lean, mz = z + sin(a) * lean, tx = x + cos(a + 1) * lean * 1.4, tz = z + sin(a + 1) * lean * 1.4, R = .1 + H * .013; pines.push([x, z]);
    S.bar([x, y, z], [mx, y + H * .5, mz], R, '#5d4a3f', 5).bar([mx, y + H * .47, mz], [tx, y + H * .92, tz], R * .66, '#7d5644', 5);
    const n = H > 9.5 && !low ? 4 : 3; for (let i = 0; i < n; i++) { const k = i === n - 1 ? .93 : .60 + .30 * i / n, b = a + 2.4 * i, off = i === n - 1 ? 0 : H * (.09 + q() * .06), px = mx + (tx - mx) * (k - .5) * 2 + cos(b) * off, pz = mz + (tz - mz) * (k - .5) * 2 + sin(b) * off, w = H * (.135 + q() * .05), l = .75 + q() * .3, col = [.62 * l + .2, .66 * l + .2, .58 * l + .2];
      const g = new THREE.SphereGeometry(w, 5, 3); S.geo(g, col, new THREE.Matrix4().makeRotationY(b).scale(new THREE.Vector3(1.05, .58, .95)).setPosition(px, y + H * k, pz), uv(C.needle)); g.dispose(); if (off) S.bar([mx, y + H * (k - .08), mz], [px, y + H * k - .1, pz], R * .4, '#6b4c3e', 3);
      const c = new THREE.PlaneGeometry(w * 2.9, w * 2.8); for (const [rx, ry, dy] of [[-PI / 2 + .12, b, .1], [0, b + .7, .12]]) P.geo(c, col, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).scale(new THREE.Vector3(1, rx ? 1 : .62, 1)).setPosition(px, y + H * k + w * dy, pz), uv(C.pine)); c.dispose(); }
    box(x, z, R * 2.4, R * 2.4, 0, y + H * .6, y - 1);
  }
  const bush = (x, z, s) => { const g = new THREE.SphereGeometry(s, 6, 3); S.geo(g, [.62, .62, .5], new THREE.Matrix4().makeScale(1, .72, .9).setPosition(x, h(x, z) + s * .3, z), uv(C.needle)); g.dispose(); };
  const rock = (x, z, s, a = 0) => { const g = new THREE.SphereGeometry(s, 6, 3); S.geo(g, [.52, .51, .47], new THREE.Matrix4().makeRotationY(a).scale(new THREE.Vector3(1.25, .7, .85)).setPosition(x, h(x, z) + s * .15, z), uv(C.plain)); g.dispose(); };

  const Z = { spots: {} };
  // ==== 1. the way in: gate, sandy path under lanterns, stairs beside the lecture hall
  const WAY = [[7055.6, 5776], [7049, 5760], [7043.6, 5738], [7043.4, 5721.5]];
  strip([[7066.5, 5836], [7059.6, 5800]], 6, 3, C.slab); strip(WAY, 5.4, 2.6, C.sand, SAND);
  const EDGE = k => along(WAY, 2.6).slice(1, -1).map(p => [p.x + p.nx * k * 3.05, p.z + p.nz * k * 3.05]);
  for (const k of [1, -1]) stoneWall(EDGE(k).filter((_, i, l) => k > 0 || i < l.length - 1), .42, false, 2.8);
  strings([7053.8, 5770], [7043.6, 5727], 5.0, low ? 4 : 5, 1.32, v => 31.5 + v * .035, () => C.paper, .95, along(WAY, .5));
  flight([7043.6, 5721], [7050.4, 5691.5], 3.2);
  for (const [x, z] of [[7063.6, 5803], [7053.6, 5805.4], [7058.9, 5768], [7048.7, 5771]]) if (!wall(x, z, .5)) stoneLantern(x, z, 1.05);
  { const x = 7070.4, z = 5803.5, y = h(x, z); S.box(x, y - .3, z, 1.7, .62, 1.0, DARK, .24); bx(S, x, y + .32, z, 1.0, 2.9, .5, C.plain, GRANITE, .24); const f = .24, a = .5 * .5 + .012; S.face(x + sin(f) * a, y + .5, z + cos(f) * a, .86, 2.5, f, uv(C.name, .02, .02, .48, .98)); box(x, z, 1.7, 1, .24, y + 3.2, y - 1); }
  for (const w of [[[7067.6, 5786.5], [7088, 5782]], [[7044.6, 5789.5], [7036.5, 5791.5]]]) stoneWall(w, 1.75, true);
  // the pond under the pines
  { const x = 7061.5, z = 5748, y = h(x, z) + .12, g = new THREE.CircleGeometry(4.2, 18); P.geo(g, W, new THREE.Matrix4().makeRotationX(-PI / 2).scale(new THREE.Vector3(1, .74, 1)).setPosition(x, y, z), uv(C.water)); g.dispose(); for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI + r() * .2; rock(x + cos(a) * 4.4, z + sin(a) * 3.3, .66 + r() * .4, r() * 6); } box(x, z, 7.4, 5.4, 0, y + .8, y - 1); }

  // ==== 2. the yard of the main hall
  const Y = frame(7009, 5676.5, .458), free = (x, z) => !wall(x, z, .3) && hypot(x - PAGODA.x, z - PAGODA.z) > 3.4;
  skin(Y, -12, 12, -13, 10, 2, C.sand, free, SAND); skin(Y, -1.3, 1.3, -8, 11, 1.4, C.slab, free);
  { const f = frame(PAGODA.x, PAGODA.z, .458); for (let i = 0; i < 18; i++) { const q = [[3.3, i], [5.1, i], [5.1, i + 1], [3.3, i + 1]].map(([R, k]) => { const p = f.at(cos(k * PI / 9) * R, sin(k * PI / 9) * R); return [p[0], hh(...p) + lift + .05, p[1]]; }); if (!wall(q[1][0], q[1][2], .2)) quad(S, ...q, C.slab, '#e8e4da'); } }
  { const a = Y.at(0, -4.5), b = Y.at(0, 10.5); strings(a, b, 15, low ? 6 : 8, 1.4, v => 43.7 - v * .13, (i, j) => (i + j * 2) % 7 ? C.paper : C.pink); }
  strip([[7050.4, 5691], [7046, 5681.5], [7033, 5676.5], [7022, 5679]], 3, 2.6, C.sand, SAND);
  // wish lantern rack and written roof tiles
  { const [x, z] = Y.at(10.2, 0), F = frame(x, z, .458 - PI / 2), y = max(h(...F.at(-2, 0)), h(...F.at(2, 0))), p = (u, H, v) => { const q = F.at(u, v); return [q[0], y + H, q[1]]; };
    for (const u of [-2, 0, 2]) { S.bar(p(u, -.6, 0), p(u, 2.25, 0), .055, TIMBER, 6); } for (const H of [2.2, 1.35]) S.bar(p(-2.15, H, 0), p(2.15, H, 0), .04, TIMBER, 6);
    const e = F.at(0, 0); for (const k of [1, -1]) quad(S, p(-2.3, 2.3, k * .42), p(2.3, 2.3, k * .42), p(2.3, 2.55, 0), p(-2.3, 2.55, 0), C.tiles);
    const slots = []; for (let i = 0; i < 9; i++) for (const H of [2.2, 1.35]) { if (H < 2 && i > 3 && i < 6) continue; const q = p(-1.8 + i * .45, H - .27, .02); if (H > 2 && i === 4) { Z.slot = q; continue; } lanternAt(...q, (i * 3 + (H > 2 ? 0 : 1)) % 4 ? C.paper : C.pink, 1, .9); slots.push(q); }
    box(...e, 4.3, .3, F.yaw, y + 2.4, y - 1); Z.spots.wish = { x: F.at(.2, .85)[0], z: F.at(.2, .85)[1], y, yaw: F.yaw + PI, hang: Z.slot, F };
    for (let i = 0; i < 3; i++) { const [a, b] = F.at(3.1 + i * .62, .1), g = h(a, b); for (let k = 0; k < 5; k++) S.box(a, g + k * .07, b, .5, .055, .36, k % 2 ? '#565b5e' : '#4c5154', F.yaw + (k % 3 - 1) * .05); const f = F.yaw; S.quad(...[[-.26, 0], [.26, 0], [.26, .38], [-.26, .38]].map(([u, v]) => [a + u * cos(f), g + .36 + v, b - u * sin(f)]), W, uv(C.wish, i % 2 * .5, .25 * i, i % 2 * .5 + .5, .25 * i + .25)); } box(...F.at(3.7, .1), 1.9, .5, F.yaw, y + .75, y - 1); }

  // ==== 3. the spring
  { const x = 7055.6, z = 5684.5, yaw = -1.15, F = frame(x, z, yaw), y = max(...[[-1.3, -1.1], [1.3, -1.1], [1.3, 1.1], [-1.3, 1.1]].map(q => h(...F.at(...q)))) + .06, p = (u, H, v) => { const q = F.at(u, v); return [q[0], y + H, q[1]]; };
    bx(S, x, y - 1.3, z, 3.2, 1.3, 2.7, C.slab, W, yaw); block(F, -1.6, 1.6, -1.35, 1.35, y);
    for (const u of [-1.3, 1.3]) for (const v of [-1.05, 1.05]) { S.bar(p(u, .12, v), p(u, 2.35, v), .08, TIMBER, 7); lathe(S, ...p(u, 0, v), [[.17, 0], [.12, .14]], LIGHT, 6); }
    for (const v of [-1.05, 1.05]) S.bar(p(-1.5, 2.32, v), p(1.5, 2.32, v), .07, BROWN, 5); for (const u of [-1.3, 1.3]) S.bar(p(u, 2.32, -1.2), p(u, 2.32, 1.2), .07, BROWN, 5);
    roof(F, 2.15, 1.85, y + 2.42, y + 3.4, 1.1, { n: 4, lift: .22 });
    const c = p(0, 0, -.25); lathe(S, c[0], c[1], c[2], [[.44, 0], [.36, .12], [.4, .5], [.62, .62], [.64, .78]], LIGHT, 12); const w = new THREE.CircleGeometry(.54, 12); P.geo(w, '#5f7a7c', M.makeRotationX(-PI / 2).setPosition(c[0], c[1] + .795, c[2])); w.dispose();
    S.box(...p(0, 0, -.98), .46, 1.15, .32, DARK, yaw); S.bar(p(0, 1.02, -.85), p(0, .98, -.52), .035, '#8a7a4e', 6); P.bar(p(0, .97, -.53), p(0, .79, -.5), .012, '#cfdedf', 4);
    block(F, -.62, .62, -1.15, .32, y + .8, { low: y - 2 }); Z.spots.spring = { ...(q => ({ x: q[0], z: q[1] }))(F.at(.05, .78)), y, yaw: yaw + PI, bowl: p(.1, .84, -.1), F }; Z.ladleRest = [p(.33, .83, .0), yaw]; }

  // ==== 4. the bell pavilion
  { const x = 6966.5, z = 5722.5, yaw = .35, F = frame(x, z, yaw), y = max(...[[-3.6, -3], [3.6, -3], [3.6, 3], [-3.6, 3]].map(q => h(...F.at(...q)))) + .22, p = (u, H, v) => { const q = F.at(u, v); return [q[0], y + H, q[1]]; };
    for (const [d, w, f] of [[3.6, 8.4, 0], [3.6, 8.4, PI], [4.2, 7.2, PI / 2], [4.2, 7.2, -PI / 2]]) for (let i = 0; i < 3; i++) { const e = (i - 1) * w / 3, q = F.at(sin(f) * d + cos(f) * e, cos(f) * d - sin(f) * e); S.face(q[0], y - 2.6, q[1], w / 3, 2.46, yaw + f, uv(C.rubble)); } bx(S, x, y - .16, z, 8.7, .16, 7.5, C.slab, W, yaw); bx(S, x, y, z, 7.0, .1, 5.8, C.wood, W, yaw); const fl = y + .1; block(F, -4.35, 4.35, -3.75, 3.75, y); block(F, -3.5, 3.5, -2.9, 2.9, fl);
    for (const u of [-3, 0, 3]) for (const v of [-2.4, 2.4]) { if (!u && v > 0) continue; S.bar(p(u, .05, v), p(u, 3.35, v), .15, TIMBER, 8); lathe(S, ...p(u, 0, v), [[.27, 0], [.2, .2]], LIGHT, 8); box(...F.at(u, v), .34, .34, yaw, y + 3.3, y - 1); }
    for (const v of [-2.4, 2.4]) { S.bar(p(-3.4, 3.3, v), p(3.4, 3.3, v), .15, BROWN, 6); S.bar(p(-3.4, 3.62, v), p(3.4, 3.62, v), .1, TIMBER, 6); } for (const u of [-3, 0, 3]) S.bar(p(u, 3.42, -2.8), p(u, 3.42, 2.8), .15, BROWN, 6);
    for (const [a, b] of [[[-3.3, -2.7], [3.3, -2.7]], [[-3.3, -2.7], [-3.3, 2.7]], [[3.3, -2.7], [3.3, 2.7]], [[-3.3, 2.7], [-1.3, 2.7]], [[1.3, 2.7], [3.3, 2.7]]]) { S.bar(p(a[0], .95, a[1]), p(b[0], .95, b[1]), .045, TIMBER, 5); S.bar(p(a[0], .5, a[1]), p(b[0], .5, b[1]), .03, TIMBER, 4); const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); for (let i = 0; i <= n; i++) S.bar(p(a[0] + (b[0] - a[0]) * i / n, .1, a[1] + (b[1] - a[1]) * i / n), p(a[0] + (b[0] - a[0]) * i / n, .95, a[1] + (b[1] - a[1]) * i / n), .035, TIMBER, 4); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; block(F, min(a[0], b[0]) - .05, max(a[0], b[0]) + .05, min(a[1], b[1]) - .05, max(a[1], b[1]) + .05, fl + .95, { low: fl - .2, see: true, guard: .3 }); void m; }
    roof(F, 5.1, 4.4, y + 3.72, y + 6.5, 2.9, { lift: .55 }); S.face(...p(0, 2.62, 2.7), 1.3, .5, yaw, uv(C.name, .54, .0, .97, .30));
    const b = p(-1.2, .5, -.3); lathe(S, ...b, [[.9, 0], [.91, .1], [.86, .34], [.88, .4], [.86, .9], [.8, 1.4], [.68, 1.72], [.66, 1.8], [.4, 1.98], [.12, 2.04]], BRONZE, 12); S.bar([b[0], b[1] + 2, b[2]], [b[0], b[1] + 2.75, b[2]], .07, IRON, 6); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + yaw + PI / 4; S.ball(b[0] + cos(a) * .86, b[1] + .62, b[2] + sin(a) * .86, .13, '#6d6a48', 7, 1); } block(F, -2.1, -.3, -1.2, .6, fl + 2.5, { low: fl - .2 });
    { const c = p(2.1, 1.35, -.9), g = new THREE.CylinderGeometry(.78, .78, 1.1, 18, 1, true); S.geo(g, '#6a3a2a', new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(PI / 2, yaw, 0, 'YXZ')).setPosition(...c), uv(C.wood)); g.dispose(); for (const k of [1, -1]) { const d = new THREE.CircleGeometry(.78, 18); S.geo(d, W, M.makeRotationY(yaw + (k < 0 ? PI : 0)).setPosition(...p(2.1, 1.35, -.9 + k * .551)), uv(C.drum)); d.dispose(); } for (const k of [-.4, .4]) S.box(...p(2.1 + k, .1, -.9), .14, .62, .9, BROWN, yaw); block(F, 1.3, 2.9, -1.5, -.3, fl + 1.9, { low: fl - .2 }); }
    const st = F.at(0, 3.75), dn = h(...F.at(0, 6.4)), n = max(2, ceil((y - dn) / .17)); for (let i = 1; i < n; i++) { const Y1 = y - (y - dn) * i / n, v = 3.75 + (i - .5) * .3; bx(S, ...(q => [q[0], Y1 - 1.2, q[1]])(F.at(0, v)), 2.4, 1.2, .32, C.plain, i % 2 ? GRANITE : LIGHT, yaw); block(F, -1.2, 1.2, v - .16, v + .16, Y1); } void st;
    // the log hangs beside the bell and swings along the pavilion's length, away from the middle
    Z.log = { p, u: .42, H: 1.12, v: -.3, yaw, len: 1.5 }; for (const u of [.75, 1.5]) for (const k of [-.0]) S.box(...p(u, 3.2, -.3 + k), .08, .1, .3, IRON, yaw);
    const q = F.at(1.45, .42); Z.spots.bell = { x: q[0], z: q[1], y: fl, yaw: yaw - PI / 2, bell: b, F }; Z.bellRoof = [x, z]; }

  // ==== 5. the maru with the wind bell
  { const x = 6963.6, z = 5647.4, yaw = .42, F = frame(x, z, yaw), y = max(...[[-2, -1.7], [2, -1.7], [2, 1.7], [-2, 1.7]].map(q => h(...F.at(...q)))) + .06, p = (u, H, v) => { const q = F.at(u, v); return [q[0], y + H, q[1]]; };
    bx(S, x, y - .9, z, 5, .92, 4.3, C.slab, W, yaw); bx(S, x, y + .34, z, 3.9, .1, 3.3, C.wood, W, yaw); for (const v of [-1.62, 1.62]) S.box(...p(0, .28, v), 3.9, .16, .1, BROWN, yaw); for (const u of [-1.9, 1.9]) S.box(...p(u, .28, 0), .1, .16, 3.3, BROWN, yaw);
    block(F, -2.5, 2.5, -2.15, 2.15, y); block(F, -1.95, 1.95, -1.65, 1.65, y + .44);
    for (const u of [-1.8, 1.8]) for (const v of [-1.5, 1.5]) { S.bar(p(u, .02, v), p(u, 2.75, v), .1, TIMBER, 7); lathe(S, ...p(u, 0, v), [[.2, 0], [.14, .16]], LIGHT, 7); } for (const v of [-1.5, 1.5]) S.bar(p(-2.1, 2.72, v), p(2.1, 2.72, v), .1, BROWN, 5); for (const u of [-1.8, 1.8]) S.bar(p(u, 2.72, -1.8), p(u, 2.72, 1.8), .1, BROWN, 5);
    for (const [a, b] of [[[-1.85, -1.55], [1.85, -1.55]], [[-1.85, -1.55], [-1.85, 1.4]]]) { S.bar(p(a[0], .8, a[1]), p(b[0], .8, b[1]), .035, TIMBER, 4); for (let i = 1; i < 6; i++) S.bar(p(a[0] + (b[0] - a[0]) * i / 6, .42, a[1] + (b[1] - a[1]) * i / 6), p(a[0] + (b[0] - a[0]) * i / 6, .8, a[1] + (b[1] - a[1]) * i / 6), .025, TIMBER, 4); }
    roof(F, 3.1, 2.75, y + 2.82, y + 4.5, 1.6, { n: 5, lift: .35 }); Z.chime = { at: p(2.0, 2.72, 2.3), yaw }; S.bar(p(2.0, 2.95, 2.3), p(2.0, 2.7, 2.3), .008, IRON, 3);
    const s = F.at(.35, 1.42); Z.spots.maru = { x: s[0], z: s[1], y: y + .02, yaw, seat: .43, F, foot: F.at(.35, 1.78) }; }

  // ==== 6. the square of the Maitreya
  const B = frame(STATUE.x, STATUE.z, STATUE.yaw), RIM = [[6900.3, 5679], [6890.3, 5669.4], [6886.4, 5663.6], [6885.5, 5657], [6888.2, 5650.8], [6892.7, 5646.3], [6899, 5644.5], [6905.4, 5645.4], [6911.2, 5649.2], [6922.6, 5657.6]];
  { const L = along(RIM, 3.9); const inner = (x, z) => { const [u, v] = B.of(x, z); return hypot(x - 6900.5, z - 5659) < 14.6 && v < 12 && !(abs(u) < 7.9 && v > -4.9 && v < 11) || false; };
    skin(B, -15, 15, -15, 12, 2.5, C.slab, inner);
    for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, l = hypot(b.x - a.x, b.z - a.z), yaw = atan2(-(b.z - a.z), b.x - a.x), y = min(h(a.x, a.z), h(b.x, b.z)) - .3; let f = yaw; const F0 = frame(x, z, f); if (F0.of(6901, 5660)[1] < 0) f += PI; const F = frame(x, z, f), p = (u, H, v) => { const q = F.at(u, v); return [q[0], y + H, q[1]]; };
      bx(S, x, y, z, l + .1, 4.4, .5, C.plain, GRANITE, f); S.face(...p(0, .95, .262), l - .5, 3.05, f, uv(C.niche)); bx(S, ...p(0, .1, .3), l, .75, .3, C.plain, DARK, f); S.box(...p(-l / 2, 0, .1), .42, 4.4, .66, LIGHT, f); S.box(...p(0, 4.3, .1), l + .5, .26, .95, LIGHT, f); box(x, z, l + .3, .7, f, y + 4.5, y - 1); }
    if (statueIsHome) { // the terrace of the statue, its stairs, and the lower square before it
      const T = STATUE.top, lo = 40.05; block(B, -8, 8, -5, 11, T, { low: 30 }); for (let i = 1; i < 8; i++) block(B, -3.2, 3.2, 11 + (i - 1) * .33, 11.06 + i * .33, T - .21 * i);
      for (const [u, v, w, n, f] of [[0, 21, 24, 9, 0], [12, 16, 10, 4, PI / 2], [-12, 16, 10, 4, -PI / 2]]) for (let i = 0; i < n; i++) for (const k of [0, 1]) { const e = (i + .5) / n * w - w / 2, q = B.at(...(f ? [u, v + e] : [u + e, v])); S.face(q[0], lo - 2.2 * (k + 1), q[1], w / n, 2.2, B.yaw + f, uv(C.rubble)); } for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const q = [[0, 0], [0, 1], [1, 1], [1, 0]].map(([a, b]) => { const p = B.at(-12.1 + (i + a) * 3.025, 10.95 + (j + b) * 2.54); return [p[0], lo, p[1]]; }); quad(S, ...q, C.slab); } bx(S, ...(q => [q[0], lo - .19, q[1]])(B.at(0, 21.05)), 24.3, .185, .2, C.plain, LIGHT, B.yaw); block(B, -12, 12, 11, 21, lo, { low: 28 });
      for (const [a, b] of [[-12, -2.6], [2.6, 12]]) { const m = (a + b) / 2, w = b - a, q = B.at(m, 20.85); S.box(q[0], lo, q[1], w, .5, .3, GRANITE, B.yaw); S.box(q[0], lo + .5, q[1], w + .06, .12, .42, LIGHT, B.yaw); block(B, a, b, 20.7, 21, lo + .62, { low: 28, guard: .3, see: true }); } for (const u of [-11.85, 11.85]) { const q = B.at(u, 16); S.box(q[0], lo, q[1], .3, .62, 9.6, GRANITE, B.yaw); block(B, u - .15, u + .15, 11, 21, lo + .62, { low: 28, guard: .3, see: true }); }
      { let y = lo, v = 21; for (let i = 0; i < 30; i++) { const g = h(...B.at(0, v + .3)); if (y - .16 <= g + .02) break; y -= .16; bx(S, ...(q => [q[0], y - 1.5, q[1]])(B.at(0, v + .16)), 5.2, 1.5, .34, C.plain, i % 2 ? GRANITE : LIGHT, B.yaw); block(B, -2.6, 2.6, v, v + .33, y); v += .33; } Z.foot = B.at(0, v - .25); }
      const a = B.at(-7.5, 16), b = B.at(7.5, 16); strings(a, b, 7, low ? 3 : 4, 1.4, () => lo + 4.1, i => i % 2 ? C.pink : C.paper); for (const u of [-9.8, 9.8]) { const q = B.at(u, 13); void q; }
    } }
  { const c = statueIsHome ? STATUE : OLD, F = frame(c.x, c.z, c.yaw), q = F.at(0, 9.3); for (const u of [-1.7, 0, 1.7]) { const m = F.at(u, 9.1); S.box(m[0], c.top + .005, m[1], .66, .07, 1.0, u ? '#6b655a' : '#75705f', c.yaw); } Z.spots.bow = { x: q[0], z: q[1], y: c.top + .07, yaw: c.yaw + PI, F, c }; if (!statueIsHome) block(F, -8, 8, -5, 11, c.top, { low: 30 }), [1, 2, 3, 4, 5, 6, 7].forEach(i => block(F, -3.2, 3.2, 11 + (i - 1) * .33, 11.06 + i * .33, c.top - .21 * i)); }
  // the path between the square, Panjeon and the bell
  if (Z.foot) strip([Z.foot, [6927, 5690], [6940, 5706], [6953, 5718], [6963, 5733]], 3, 2.8, C.sand, SAND);

  // ==== 7. pines, shrubs, stones
  const near = (x, z) => [...along(WAY, 3), ...along([[7043.6, 5721], [7050.4, 5691.5], [7033, 5676.5]], 3), ...along([[6918, 5676], [6927, 5690], [6940, 5706], [6953, 5718], [6963, 5733]], 3)].some(p => hypot(p.x - x, p.z - z) < 4.6);
  const keep = [[7061.5, 5748, 6], [7055.6, 5684.5, 4], [6966.5, 5722.5, 7.5], [6963.6, 5647.4, 5], [PAGODA.x, PAGODA.z, 9], [6901, 5660, 15.5], [6912, 5669, 13]];
  const plant = (n, x0, x1, z0, z1, H0, H1, seed) => { const q = rnd(seed); for (let i = 0, k = 0; i < n * 14 && k < n; i++) { const x = x0 + q() * (x1 - x0), z = z0 + q() * (z1 - z0); if (wall(x, z, 2.4) || road(x, z) || near(x, z) || keep.some(c => hypot(c[0] - x, c[1] - z) < c[2]) || pines.some(p => hypot(p[0] - x, p[1] - z) < 3.6)) continue; pine(x, z, H0 + q() * (H1 - H0), seed * 100 + i); k++; } };
  const few = low ? .6 : 1; plant(5 * few | 0, 7056, 7074, 5738, 5772, 7, 10, 3); plant(5 * few | 0, 7024, 7042, 5730, 5772, 5.5, 9, 4); plant(3, 6982, 7050, 5600, 5616, 9, 12, 5); plant(1, 6950, 6985, 5598, 5622, 9, 12, 6);
  for (const t of [.04, .2, .35, .5, .65, .8, .95]) { const L = along(RIM, 1), p = L[floor(t * (L.length - 1))], s = hypot(p.x + p.nx - 6901, p.z + p.nz - 5660) > hypot(p.x - 6901, p.z - 5660) ? 1 : -1, d = 5 + t * 7 % 3, x = p.x + p.nx * s * d, z = p.z + p.nz * s * d; if (!wall(x, z, 1.5) && !road(x, z)) pine(x, z, 10 + t * 37 % 4, 900 + round(t * 100)); }
  plant(2, 6936, 6956, 5722, 5740, 6, 9, 8); plant(2, 6972, 6984, 5732, 5742, 5, 7, 9);
  for (const [x, z, s] of [[7050.6, 5745, .8], [7051.8, 5748.6, .6], [7039.2, 5744, .8], [7038.6, 5747, .6], [7053.6, 5758, .8], [7042.8, 5757, .7], [7047.2, 5728, .8], [7059.6, 5690.4, .7], [6974.3, 5727, .8], [6975, 5724.6, .6]]) if (!wall(x, z, .8)) bush(x, z, s);
  for (const [x, z, s] of [[7050.2, 5741.6, .7], [7038.8, 5740.6, .8], [7041.2, 5754, .6], [7054.6, 5762.4, .6]]) if (!wall(x, z, .8)) { rock(x, z, s, x); box(x, z, s * 2, s * 1.5, 0, h(x, z) + s, h(x, z) - 1); }

  // ---- small things that move: a range of the second mesh with its shape at rest around its own origin
  const movers = {}, mover = (name, f) => { const a = P.triangles * 3; void a; const g0 = P.geometry(), from = g0.attributes.position.count; g0.dispose(); f(); const g = P.geometry(), n = g.attributes.position.count - from; movers[name] = { from, n, rest: g.attributes.position.array.slice(from * 3, (from + n) * 3) }; g.dispose(); };
  P.at(null);
  mover('log', () => { capped([-.75, 0, 0], [.75, 0, 0], .105, '#8d6f4e', 9); for (const u of [-.42, .33]) P.bar([u, 0, 0], [u, 2.05, 0], .016, '#6a5f4c', 4); for (const u of [-.42, .33]) P.bar([u - .03, 0, 0], [u + .03, 0, 0], .118, IRON, 8); });
  mover('ladle', () => { lathe(P, 0, -.05, 0, [[.035, 0], [.062, .02], [.068, .07]], '#a98a52', 8); P.bar([0, .015, .05], [0, .05, .42], .011, '#a98a52', 5); });
  mover('lamp', () => { lanternAt(0, 0, 0, C.pink, 1, 1.05, 0); });
  mover('chime', () => { lathe(P, 0, -.13, 0, [[.075, 0], [.06, .07], [.03, .12]], '#6b6a4c', 8); P.bar([0, -.12, 0], [0, -.3, 0], .004, IRON, 3); P.quad([-.07, -.3, 0], [.07, -.3, 0], [.05, -.42, 0], [-.05, -.42, 0], '#7d7a55'); });
  return { S, P, Z, solids, parts, movers, pines, frame };
}
