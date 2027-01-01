// Tools for a yard with old tiled halls, shared by bongeunsa-yard and hyochang-park: frames, bars, boxes with pictures, ground that follows the slope,
//   hip-and-gable roofs, stone walls with a cap of tiles, stairs that climb with the slope.
//   S, P: two shapes() of places/shapes.js; C, uv: cells of the picture sheet (plain, slab, rubble, tiles, wood) and their corners; h(x, z): the ground;
//   road(x, z): no wall here; solids and parts: filled with what one bumps into and what one stands on.
const { sin, cos, atan2, hypot, max, min, abs, PI, ceil, floor, round } = Math;
const GRANITE = '#a8a49a', LIGHT = '#bcb8ad', TILE = '#4a4f52', W = '#ffffff';
export function tools(THREE, { S, P, C, uv, h, road, solids, parts }) {
  const M = new THREE.Matrix4();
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
          quad(S, f(s0, A, eave + L(s0) - .13, D[0]), f(s1, A, eave + L(s1) - .13, D[0]), f(s1, B * .9, eave + .12, D[1] * .9), f(s0, B * .9, eave + .12, D[1] * .9), C.wood, o.under || '#b5a48a', null, true);
          const a = f(s0, A, eave + L(s0) - .13, D[0]), b = f(s1, A, eave + L(s1) - .13, D[0]), c = f(s1, A, eave + L(s1), D[0]), d = f(s0, A, eave + L(s0), D[0]), out = (A === hw ? k : -k) > 0; out ? S.quad(a, b, c, d, o.edge || '#2f3437') : S.quad(b, a, d, c, o.edge || '#2f3437');
        } }
      for (let i = 0; i < 3; i++) { const u0 = -gx + 2 * gx * i / 3, u1 = u0 + 2 * gx / 3; quad(S, pt(u0, mid, k * gz), pt(u1, mid, k * gz), pt(u1, ridge, 0), pt(u0, ridge, 0), C.tiles); }
      const a = pt(k * (gx - .12), mid - .02, gz * .94), b = pt(k * (gx - .12), mid - .02, -gz * .94), t = pt(k * (gx - .12), ridge - .05, 0); const c = a.map((q, i) => (q + b[i]) / 2); k > 0 ? S.quad(t, a, c, b, o.gable || '#7b6147') : S.quad(t, b, c, a, o.gable || '#7b6147');
      for (const m of [1, -1]) { S.bar(pt(k * gx, mid + .04, m * gz), pt(k * (hw - .1), eave + up + .08, m * (hd - .1)), .1, TILE, 4); S.bar(pt(k * gx, ridge + .02, 0), pt(k * gx, mid + .04, m * gz), .09, TILE, 4); }
    }
    quad(S, pt(-gx, eave + .1, -gz), pt(gx, eave + .1, -gz), pt(gx, eave + .1, gz), pt(-gx, eave + .1, gz), C.wood, o.under || '#b5a48a', null, true);
    const e = pt(-gx - .15, ridge + .16, 0), m = pt(0, ridge + .06, 0), f = pt(gx + .15, ridge + .16, 0); S.bar(e, m, .15, TILE, 5).bar(m, f, .15, TILE, 5);
  }
  // ---- walls of field stones, with or without a cap of tiles
  function stoneWall(pts, H, cap, step = 2.6) { const L = along(pts, step); for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, l = hypot(b.x - a.x, b.z - a.z), yaw = atan2(-(b.z - a.z), b.x - a.x), y0 = min(h(a.x, a.z), h(b.x, b.z)), y1 = max(h(a.x, a.z), h(b.x, b.z)) + H; if (road(x, z)) continue;
    bx(S, x, y0 - .4, z, l + .02, y1 - y0 + .4, .46, C.rubble, W, yaw, [0, 0, 1, min(1, (y1 - y0 + .4) / 2)]); box(x, z, l, .46, yaw, y1 + (cap ? .3 : 0), y0 - 2);
    if (cap) { const F = frame(x, z, yaw), q = (u, y, v) => { const p = F.at(u, v); return [p[0], y, p[1]]; }; for (const k of [1, -1]) { quad(S, q(-l / 2, y1, k * .46), q(l / 2, y1, k * .46), q(l / 2, y1 + .3, 0), q(-l / 2, y1 + .3, 0), C.tiles); quad(S, q(-l / 2, y1, k * .46), q(l / 2, y1, k * .46), q(l / 2, y1, 0), q(-l / 2, y1, 0), null, '#33373a', null, true); } S.bar(q(-l / 2, y1 + .31, 0), q(l / 2, y1 + .31, 0), .075, TILE, 5); } } }
  // ---- steps that climb with the slope from a to b
  function flight(a, b, w, rise = .16, rails = true) {
    const l = hypot(b[0] - a[0], b[1] - a[1]), yaw = atan2(b[0] - a[0], b[1] - a[1]), F = frame(a[0], a[1], yaw), pr = []; let top = -1e9;
    for (let v = 0; v < l; v += .3) { const g = max(...[-w / 2, 0, w / 2].map(u => h(...F.at(u, v + .3)))) + .03; top = max(top, g); pr.push(top); }
    let i = 0; const y0 = h(...F.at(0, -.2)); while (i < pr.length) { let y = max(pr[i], i ? 0 : y0 + .1), j = i; while (j < pr.length && pr[j] <= y + rise * .98) j++; const Y = pr[j - 1], v0 = i * .3, v1 = min(l, j * .3) + .06; bx(S, ...(p => [p[0], Y - .5, p[1]])(F.at(0, (v0 + v1) / 2)), w, .5, v1 - v0, C.plain, (i + j) % 3 ? GRANITE : LIGHT, yaw); block(F, -w / 2, w / 2, v0, v1, Y); i = j; }
    if (rails) for (const k of [1, -1]) for (let v = 0; v < l - .1; v += l / 6) { const p = F.at(k * (w / 2 + .2), v), q = F.at(k * (w / 2 + .2), v + l / 6), t = V => pr[min(pr.length - 1, max(0, floor(V / .3)))]; S.bar([p[0], t(v) + .95, p[1]], [q[0], t(v + l / 6) + .95, q[1]], .035, '#8d8f8c', 5); S.box(p[0], t(v) - .3, p[1], .1, 1.27, .1, GRANITE, yaw); }
  }
  return { frame, V3, rod, capped, bx, quad, lathe, block, box, lift, SAND, hh, skin, strip, along, roof, stoneWall, flight };
}
