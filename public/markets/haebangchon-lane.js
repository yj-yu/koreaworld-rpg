// The solid part of the lane of Sinheung Market in one mesh: paving, the gate through the house on Sinheung-ro, shop fronts on the walls that the city left blank, awnings, ducts,
//   bulbs on wires, boards, tables and plants. Pictures: textures/haebangchon_lane.webp, made in Blender by scripts/textures/bake-haebangchon-lane.py. Where things stand: haebangchon-plan.js.
import { shapes } from '../places/shapes.js';
import { uvOf } from '../places/haebangchon-art.js';
import { CELL, CW, CH } from './haebangchon-cells.js';
import { buildFrame, tubeOf } from './haebangchon-cloud.js';
import { SIGNS } from './haebangchon-signs.js';
import { outside } from './haebangchon-outside.js';
import { boards } from './haebangchon-boards.js';
import { fronts, reach, TABLES, PASSAGE, STAIR, BENCH } from './haebangchon-plan.js';
const { sin, cos, abs, min, max, hypot, ceil, atan2, PI } = Math, uv = uvOf(CW, CH);

const EMBLEM = { w: 0, h: 1, d: 0, t: [['1953', 'medium', 0, .5, .13, '#efeadc', { deep: .002 }], ['HAEBANGCHON', 'gothic', 0, .3, .085, '#efeadc', { deep: .002 }]], arcs: [[0, .02, 1.12, .92, .014, '#efeadc'], [0, .02, 1.0, .8, .008, '#efeadc']] };

export function buildLane(K, material, H) {
  const T = K.THREE, S = shapes(T), g = (x, z) => K.ground(x, z), solids = [], lights = [], F = fronts(), M4 = new T.Matrix4();
  // parts without a picture take their colour from the white cell
  { const geo = S.geo, plain = uv(CELL.white); S.geo = (G, col, m, cell) => { if (!G.attributes.uv) G.setAttribute('uv', new T.BufferAttribute(new Float32Array(G.attributes.position.count * 2).fill(.5), 2)); return geo(G, col, m, cell || plain); }; }
  const box = (x, z, w, d, top, low) => solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top, ...(low != null && { low }) });
  const face = (x, y, z, w, h, yaw, c, col) => S.face(x, y, z, w, h, yaw, uv(CELL[c]), col);
  /** a piece of the picture of a material at its true size: w x h metres from the point (a, b) of the cell, both 0 to 1 of what is left over */
  const cut = (c, w, h, a = 0, b = 0) => { const [x, y, W, Q, mw, mh] = CELL[c], pw = min(W, w / mw * W), ph = min(Q, h / mh * Q); return uv([x + (W - pw) * a, y + (Q - ph) * b, pw, ph]); };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  /** box covered with a material, from its foot. Only what can be seen: no back, no underside unless asked for */
  const block = (x, y, z, w, h, d, c, yaw = 0, col = '#fff', o = {}) => {
    const tx = cos(yaw), tz = -sin(yaw), nx = sin(yaw), nz = cos(yaw), at = (a, b, e) => [x + tx * a + nx * e, y + b, z + tz * a + nz * e], X = w / 2, D = d / 2, r = rnd(), q = rnd();
    const put = (p, u, v, cell) => { const n = cell ? 1 : max(1, ceil(u / CELL[c][4] - .02)), m = cell ? 1 : max(1, ceil(v / CELL[c][5] - .02)), mix = (i, j) => [0, 1, 2].map(k => p[0][k] + (p[1][k] - p[0][k]) * i + (p[3][k] - p[0][k]) * j); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) S.quad(mix(i / n, j / m), mix((i + 1) / n, j / m), mix((i + 1) / n, (j + 1) / m), mix(i / n, (j + 1) / m), col, cell || cut(c, u / n, v / m, r, q)); };
    put([at(-X, 0, D), at(X, 0, D), at(X, h, D), at(-X, h, D)], w, h, o.front && uv(CELL[o.front]));
    put([at(X, 0, D), at(X, 0, -D), at(X, h, -D), at(X, h, D)], d, h); put([at(-X, 0, -D), at(-X, 0, D), at(-X, h, D), at(-X, h, -D)], d, h);
    if (!o.open) put([at(-X, h, D), at(X, h, D), at(X, h, -D), at(-X, h, -D)], w, d);
    if (o.under) put([at(-X, 0, -D), at(X, 0, -D), at(X, 0, D), at(-X, 0, D)], w, d); if (o.back) put([at(X, 0, -D), at(-X, 0, -D), at(-X, h, -D), at(X, h, -D)], w, h, o.back !== true && uv(CELL[o.back]));
  };
  /** pipe with the picture of folded silver duct running along it */
  const pipe = (pts, r, n = 8, c = 'duct', col = '#fff') => {
    const P = []; for (let i = 0; i + 1 < pts.length; i++) { const L = hypot(...pts[i].map((v, k) => pts[i + 1][k] - v)), m = c === 'white' ? 1 : max(1, Math.round(L / CELL[c][5])); for (let k = 0; k < m; k++) P.push([...pts[i].map((v, j) => v + (pts[i + 1][j] - v) * k / m), L / m]); } P.push([...pts.at(-1), 0]);
    const a = new T.Vector3(), b = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), V = [], N = [], U = [], I = [];
    const ring = P.map((p, i) => { a.set(...P[max(0, i - 1)]); b.set(...P[min(P.length - 1, i + 1)]).sub(a).normalize(); u.set(abs(b.y) > .9 ? 1 : 0, abs(b.y) > .9 ? 0 : 1, 0).cross(b).normalize(); v.crossVectors(b, u); return Array.from({ length: n + 1 }, (_, k) => { const s = cos(k / n * 2 * PI), t = sin(k / n * 2 * PI), q = [u.x * s + v.x * t, u.y * s + v.y * t, u.z * s + v.z * t]; return [q, [p[0] + q[0] * r, p[1] + q[1] * r, p[2] + q[2] * r]]; }); });
    for (let i = 0; i + 1 < P.length; i++) { const o = V.length / 3; for (const [j, t] of [[i, 0], [i + 1, 1]]) for (let k = 0; k <= n; k++) { N.push(...ring[j][k][0]); V.push(...ring[j][k][1]); U.push(k / n, t); } for (let k = 0; k < n; k++) I.push(o + k, o + k + 1, o + n + 1 + k, o + n + 1 + k, o + k + 1, o + n + 2 + k); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(V, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); S.geo(G, col, null, uv(CELL[c])); G.dispose();
  };
  const bulb = (x, y, z, r = .045) => { const G = new T.SphereGeometry(r, 6, 4); S.geo(G, '#fff', M4.makeScale(1, 1.25, 1).setPosition(x, y, z), uv(CELL.warm)); G.dispose(); S.tube(x, y + r * .95, z, .017, .02, .055, '#1f1e1c', 5); };
  const disc = (x, y, z, r, c, col = '#fff', n = 16) => { const G = new T.CircleGeometry(r, n); G.rotateX(-PI / 2); S.geo(G, col, M4.makeTranslation(x, y, z), cut(c, r * 2, r * 2, rnd(), rnd())); G.dispose(); };
  const wire = (a, b, sag, r = .009, n = 5) => tubeOf(T, S, Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }), r, '#24221f', 3);

  const put = boards(T, S, block, uv);

  // ---- granite slabs, laid on the ground of the city
  const [PX, PY, PW] = CELL.pave, slab = (i, k) => uv([PX + (i & 1) * PW / 2, PY + (k & 1) * PW / 2, PW / 2, PW / 2]);
  const flag = (a, b, d, e, i, k) => { const p = [a, b, d, e].map(([x, z]) => [x, g(x, z) + .035, z]), up = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) < 0; S.quad(...(up ? p : [p[1], p[0], p[3], p[2]]), '#fff', slab(i, k)); };
  const rows = ceil(H.L / 1.2), edge = Array.from({ length: rows + 1 }, (_, i) => { const s = i * H.L / rows, [x, z, ux, uz] = H.R.at(s), [a, b] = reach(s, H.L); return t => { const o = -a + (a + b) * t; return [x + uz * o, z - ux * o]; }; });
  for (let i = 0; i < rows; i++) { const [a, b] = reach((i + .5) * H.L / rows, H.L), n = ceil((a + b) / 1.2); for (let k = 0; k < n; k++) flag(edge[i](k / n), edge[i](k / n + 1 / n), edge[i + 1](k / n + 1 / n), edge[i + 1](k / n), i, k); }
  const strip = (A, B, D, E, n, m) => { const at = (u, v) => [0, 1].map(k => (A[k] * (1 - v) + B[k] * v) * (1 - u) + (E[k] * (1 - v) + D[k] * v) * u); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) flag(at(i / n, k / m), at(i / n, (k + 1) / m), at((i + 1) / n, (k + 1) / m), at((i + 1) / n, k / m), i, k); };
  const [ax, az, bx, bz, cx, cz, dx, dz] = PASSAGE; strip([ax, az], [bx, bz], [cx, cz], [dx, dz], 7, 4); strip([dx, dz], [cx, cz], [619.6, 2345.6], [622.4, 2342.9], 3, 3);
  strip([STAIR[0], STAIR[1] - .8], [STAIR[0], STAIR[1] + .8], [632.6, 2347.6], [631.9, 2345.4], 8, 2);
  for (const s of [.09, .41, .73]) { const [x, z] = H.R.at(H.L * s), y = g(x, z); S.tube(x, y + .036, z, .33, .33, .006, '#5c5a55', 18); S.tube(x, y + .042, z, .27, .27, .003, '#6f6c66', 18); } // manhole lids

  // ---- the gate: the house goes on over the way in
  const gy = max(g(ax, az), g(bx, bz)), under = max(gy, g(cx, cz), g(dx, dz)) + 2.75, roof = K.coll().roofAt(620, 2334, 1e5), top = Number.isFinite(roof) ? roof : under + 7.4;
  const wall = (x0, z0, x1, z1, plain) => { // seen with (x0, z0) on the left
    const w = hypot(x1 - x0, z1 - z0), yaw = atan2(-(z1 - z0), x1 - x0), floors = max(1, Math.round((top - under) / 2.75)), h = (top - under) / floors;
    for (let k = 0; k < floors; k++) if (k || !plain) face((x0 + x1) / 2, under + k * h, (z0 + z1) / 2, w, h, yaw, 'up'); else { face((x0 + x1) / 2, under, (z0 + z1) / 2, w, 1.72, yaw, 'plaster', '#cdc3ae'); face((x0 + x1) / 2, under + 1.72, (z0 + z1) / 2, w, h - 1.72, yaw, 'brick'); } // bare stained plaster over the board on Sinheung-ro
    return yaw;
  };
  const west = wall(ax, az, bx, bz, 1), east = wall(cx, cz, dx, dz);
  S.quad([ax, under, az], [bx, under, bz], [cx, under, cz], [dx, under, dz], '#e8e2d6', uv(CELL.plaster)).quad([bx, top, bz], [ax, top, az], [dx, top, dz], [cx, top, cz], '#a5a29a', uv(CELL.plaster));
  solids.push({ pts: [...PASSAGE], x0: bx, x1: dx, z0: az, z1: cz, low: under, top, walkableRoof: true });
  { const mx = (ax + bx) / 2, mz = (az + bz) / 2, nx = sin(west), nz = cos(west), tx = cos(west), tz = -sin(west);
    { const q = d => [mx + nx * d, mz + nz * d]; put(SIGNS.gate, q(.02)[0], under - .16, q(.02)[1], west); lights.push([mx + nx * .4, mz + nz * .4, under, nx, nz, 1.3]);
      for (const s of [-1.15, 0, 1.15]) { const p = d => [mx + tx * s + nx * d, mz + tz * s + nz * d], a = p(.1), b = p(.5); S.bar([a[0], under + .56, a[1]], [b[0], under + .74, b[1]], .013, '#26282a', 5); block(b[0], under + .72, b[1], .3, .05, .16, 'tin', west, '#2b2d2f', { under: 1 }); }
      put(EMBLEM, q(.012)[0], under + .56, q(.012)[1], west); // the round mark painted on the stained wall, half hidden by the board
      const X = mx + tx * 2.02 + nx * .62, Z = mz + tz * 2.02 + nz * .62; put(SIGNS.arch, X, under + .72, Z, west + PI / 2, 1); S.bar([X - nx * .6, under + 1.1, Z - nz * .6], [X - nx * .4, under + 1.1, Z - nz * .4], .03, '#8d9092', 6); }
    const ex = (cx + dx) / 2, ez = (cz + dz) / 2, ox = sin(east), oz = cos(east); block(ex + ox * .08, under - .1, ez + oz * .08, 3.9, .3, .16, 'plaster', east, '#cfcabf', { under: 1 });
    for (let i = 0; i < 8; i++) { const t = (i + .5) / 8; for (const k of [.18, .82]) { const x = (ax + (dx - ax) * t) * (1 - k) + (bx + (cx - bx) * t) * k, z = (az + (dz - az) * t) * (1 - k) + (bz + (cz - bz) * t) * k; bulb(x, under - .1, z, .05); } }
    for (const t of [.25, .75]) lights.push([ax + (dx - ax) * t + 1, az + (dz - az) * t + 1.8, under - .3, 0, 0, 1]);
    for (const k of [.3, .7]) { const x = dx + (cx - dx) * k - .9, z = dz + (cz - dz) * k - .3, y = g(x, z); S.tube(x, y, z, .06, .06, .8, '#a8281f', 10); S.tube(x, y + .62, z, .062, .062, .09, '#ece6d8', 10); box(x, z, .14, .14, y + .8); }
    { const x = (ax * .62 + bx * .38) - .3, z = (az * .62 + bz * .38) + .1, y = g(x, z); S.tube(x, y, z, .1, .1, .82, '#b9bcbc', 14).tube(x, y + .62, z, .102, .102, .05, '#e07a2a', 14).tube(x, y + .74, z, .102, .102, .05, '#e6c22e', 14).tube(x, y + .82, z, .1, .07, .03, '#a5a8a8', 14); box(x, z, .22, .22, y + .85); } // the steel post in the middle of the way in
    for (const [k, h, w, q, c] of [[.12, 0, .5, .34, '#d6a878'], [.17, .34, .42, .26, '#c4956a'], [.24, 0, .4, .3, '#c99c70']]) { const x = bx + (cx - bx) * k + .28, z = bz + (cz - bz) * k - .32; block(x, g(x, z) + h, z, w, q, .36, 'plaster', k * 9, c, { under: 1 }); } // folded boxes put out at the wall
    for (const [t, c] of [[.3, 'festa'], [.42, 'menu'], [.62, 'festa']]) face(bx + (cx - bx) * t + .06, g(bx, bz) + 1.2, bz + (cz - bz) * t - .1, CELL[c][4] * 1.1, CELL[c][5] * 1.1, atan2(.305, -.952), c); }
  // the way up from Sowol-ro 20-gil: a board on a bracket and a sheet roof
  { const [x0, z0, x1, z1] = STAIR, y = max(g(x0, z0), g(x1, z1)) + 2.7; for (let i = 0; i < 9; i++) { const x = x1 + .6 + (x0 - x1 - 1.2) * i / 8; S.box(x, y + (i % 2) * .025, (z0 + z1) / 2, .58, .03, 1.7, i % 2 ? '#a9aeb0' : '#959b9e'); } S.bar([x0 + .1, y + 1.12, z0 + .95], [x0 + .1, y + 1.12, z0 - .5], .025, '#3a3d3f', 5); put(SIGNS.steps, x0 + .1, y + .02, z0 + .2, PI / 2, 1); lights.push([x0 + .4, z0 + .2, y, 1, 0, .8]); }

  // ---- fronts
  /** folding awning: cloth over two arms, with a hanging edge. col: a cloth of the sheet */
  const awn = (at, w, c, y, col = '#fff') => {
    const n = max(1, Math.round(w / 1.6)), v = (a, d, h) => { const p = at(a, d); return [p[0], h, p[1]]; }, W = w - .2, dark = '#77716a';
    for (let i = 0; i < n; i++) { const a = -W / 2 + W * i / n, b = a + W / n, q = cut(c, 1.6, .8, 0, 0), e = cut(c, 1.6, .16, 0, 1); S.quad(v(a, 1.2, y - .4), v(b, 1.2, y - .4), v(b, .22, y), v(a, .22, y), col, q).quad(v(b, 1.2, y - .42), v(a, 1.2, y - .42), v(a, .22, y - .02), v(b, .22, y - .02), dark, q).quad(v(a, 1.205, y - .57), v(b, 1.205, y - .57), v(b, 1.2, y - .4), v(a, 1.2, y - .4), col === '#fff' ? '#e4e0d8' : col, e).quad(v(b, 1.19, y - .57), v(a, 1.19, y - .57), v(a, 1.19, y - .4), v(b, 1.19, y - .4), dark, e); }
    S.bar(v(-W / 2, 1.18, y - .41), v(W / 2, 1.18, y - .41), .02, '#d8d6cf', 6).bar(v(-W / 2, .2, y + .02), v(W / 2, .2, y + .02), .035, '#c9c6bd', 6);
    for (const s of [-.38, .38]) S.bar(v(W * s, .2, y - .06), v(W * s * .72, .72, y - .28), .016, '#d8d6cf', 5).bar(v(W * s * .72, .72, y - .28), v(W * s, 1.17, y - .43), .016, '#d8d6cf', 5);
  };
  const POT = ['#8a5238', '#4b4f4c', '#b3a790', '#6f7d78'];
  const plant = (x, z, k, c = 'bush') => { const y = g(x, z), P = CELL[c], w = P[4] * k * (c === 'palm' ? 1.7 : 1.15), h = P[5] * k * (c === 'palm' ? 1.15 : 1.15), col = POT[(x * 7 + z * 3 & 7) % 4]; S.tube(x, y, z, .13 * k, .19 * k, .32 * k, col, 12).tube(x, y + .3 * k, z, .205 * k, .205 * k, .045 * k, col, 12); disc(x, y + .33 * k, z, .18 * k, 'wood', '#4a3a2c', 10); for (let i = 0; i < 3; i++) { const a = i * 1.05 + x; face(x, y + .3 * k, z, w, h, a, c); face(x, y + .3 * k, z, w, h, a + PI, c); } box(x, z, .28 * k, .28 * k, y + .6); };
  const hanging = (x, y, z, yaw) => { S.tube(x, y - .1, z, .08, .12, .14, '#8a5a3e', 9); for (const a of [0, 1.57]) { face(x, y - .62, z, .62, .64, yaw + a, 'vine'); face(x, y - .62, z, .62, .64, yaw + a + PI, 'vine'); } };
  /** wooden folding chair or painted steel chair, its back at the far side of yaw */
  const chair = (x, z, yaw, kind) => {
    const y = g(x, z), t = [cos(yaw), -sin(yaw)], o = [sin(yaw), cos(yaw)], at = (a, h, d) => [x + t[0] * a + o[0] * d, y + h, z + t[1] * a + o[1] * d];
    if (kind === 0) { const w = '#b07a48'; for (const s of [-.2, .2]) S.bar(at(s, 0, .2), at(s, .82, -.24), .014, w, 4).bar(at(s * .86, 0, -.2), at(s * .86, .45, .18), .014, w, 4); for (let i = 0; i < 4; i++) { const p = at(0, .435, -.13 + i * .095); block(p[0], p[1], p[2], .39, .02, .08, 'wood', yaw, '#e8b888', { under: 1 }); } for (const h of [.62, .75]) { const p = at(0, h, -.135 - (h - .45) * .26); block(p[0], p[1], p[2], .4, .075, .016, 'wood', yaw, '#e8b888', { back: true }); } }
    else { const c = ['#47634d', '#b5452c', '#2c3032'][kind - 1]; for (const s of [-.19, .19]) S.bar(at(s, 0, .19), at(s * .9, .45, .16), .012, c, 4).bar(at(s * 1.05, 0, -.21), at(s * .95, .45, -.17), .012, c, 4).bar(at(s * .95, .45, -.17), at(s * .9, .84, -.23), .012, c, 4); for (let i = 0; i < 5; i++) { const p = at(0, .442, -.15 + i * .078); S.box(p[0], p[1], p[2], .4, .014, .062, c, yaw); } for (const h of [.58, .68, .78]) { const p = at(0, h, -.19 - (h - .45) * .1); S.box(p[0], p[1], p[2], .37, .055, .012, c, yaw); } }
  };
  const stool = (x, z, h = .45, col = '#8a5f3c') => { const y = g(x, z); disc(x, y + h, z, .165, 'wood', '#e0ae7c', 12); S.tube(x, y + h - .035, z, .16, .165, .034, col, 12); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + x; S.bar([x + cos(a) * .17, y, z + sin(a) * .17], [x + cos(a) * .11, y + h - .03, z + sin(a) * .11], .011, '#2b2a28', 4); } };
  const crates = (x, z, n, yaw) => { const y = g(x, z); for (let i = 0; i < n; i++) block(x, y + i * .33, z, .44, .32, .34, 'crate', yaw + (i % 2 ? .05 : -.03), i % 3 === 2 ? '#7fa9e8' : '#fff', { front: 'crate', back: 'crate', open: i < n - 1 }); box(x, z, .42, .42, y + n * .33); };
  const PIC = { knit: 'shop' }, WALL = ['brick', 'plaster', 'brick', 'plaster', 'slat'];
  for (const f of F) {
    const { x, z, w, yaw, nx, nz, kind, board, i } = f, tx = cos(yaw), tz = -sin(yaw), at = (a, d) => [x + tx * a + nx * d, z + tz * a + nz * d], ends = [at(-w / 2, .3), at(w / 2, .3)].map(p => g(...p)), y = max(g(x + nx * .3, z + nz * .3), (ends[0] + ends[1]) / 2) + .05, low = min(...ends) - .15, d = .17, o = w - .24, B = SIGNS[board] || {}, skin = B.skin || WALL[i % 5], tone = B.tone || (B.skin ? '#fff' : ['#fff', '#fff', '#e9ddd2', '#d3dbd6', '#fff'][i % 5]);
    { const [a, b] = at(0, d / 2 + .02); block(a, low, b, w - .04, y - low, d + .04, 'plaster', yaw, '#b8b2a8'); } // a sill evens out the slope
    // the picture keeps its proportions: what a wide front has left over is wall, with what hangs on walls here
    const P = min(o, 3.75), rest = o - P, side = i % 2 ? 1 : -1, mid = -side * rest / 2, name = B.front || PIC[kind] || kind, [fx, fz] = at(mid, d); face(fx, y, fz, P, 2.45, yaw, name, B.tint);
    if (rest > .06) { const [a, b] = at(side * (o - rest) / 2, d / 2 + .03); block(a, y, b, rest, 2.45, d + .06, skin, yaw, tone); }
    for (const s of [-1, 1]) { const [a, b] = at(s * (w / 2 - .07), .12); block(a, y, b, .14, 2.45, .24, skin, yaw, tone); }
    if (rest > .5) { const [a, b] = at(side * (o - rest) / 2, d + .068); face(a, y + 1.25, b, min(rest - .1, .44), .6, yaw, i % 3 ? 'festa' : 'menu'); }
    if (kind !== 'shut') lights.push([...at(0, .5), y, nx, nz, 1.25]);
    if (kind !== 'shut') { const c = at(mid + P * .33, .3); block(c[0], y - .07, c[1], min(P * .3, 1.1), .07, .26, 'plaster', yaw, '#cfc9bd'); } // door step
    if (name === 'wine' || name === 'hof' || name === 'grill') { const [a, b] = at(mid - P * (name === 'hof' ? .22 : .15), d + .13), s = name === 'hof' ? .9 : name === 'wine' ? .94 : .76; block(a, y + s - .045, b, P * (name === 'hof' ? .47 : .64), .05, .26, 'wood', yaw, '#d8a878', { under: 1 }); } // the plank under the window
    // over the shop: the board in its box, a ledge with a cable tray, wires, lamps on arms
    const [hx, hz] = at(0, .13); block(hx, y + 2.45, hz, w - .02, .62, .26, skin === 'slat' ? 'plaster' : skin, yaw, tone, { under: 1 });
    if (B.t) { const u = min(B.u || 0, w / 2 - B.w / 2 - .06), v = 2.76 - B.h / 2, k = min(1, (w - .06) / B.w), b = k < 1 ? { ...B, w: B.w * k, t: B.t.map(q => Object.assign([...q], { 2: q[2] * k })) } : B, p = at(u, .26); put(b, p[0], y + v, p[1], yaw); // the board, then what hangs beside it
      for (const q of B.more || []) { const p = at(q.u, q.y < 2.45 ? d + .03 : .262); put(q, p[0], y + q.y, p[1], yaw); }
      for (const q of B.arms || []) { const p = at(max(-w / 2 + .2, min(w / 2 - .2, q.u)), .34 + q.w / 2); put(q, p[0] - tx * 0, y + q.y, p[1], yaw + PI / 2, 1); for (const e of [.12, .88]) { const r = at(max(-w / 2 + .2, min(w / 2 - .2, q.u)), .24); S.bar([r[0], y + q.y + q.h * e, r[1]], [p[0] - nx * q.w / 2, y + q.y + q.h * e, p[1] - nz * q.w / 2], .014, '#4a4c4d', 5); } }
      if (B.lamps) for (const s of [-1, 0, 1]) { const p = at(s * B.w * .34, .3), q = at(s * B.w * .34, .74); S.bar([p[0], y + 3.13, p[1]], [q[0], y + 3.2, q[1]], .011, '#2a2826', 4); const G = new T.CylinderGeometry(.03, .075, .1, 8, 1, true); S.geo(G, '#2a2826', M4.makeTranslation(q[0], y + 3.15, q[1])); G.dispose(); bulb(q[0], y + 3.1, q[1], .036); } }
    { const [a, b] = at(0, .26); block(a, y + 3.07, b, w + .02, .13, .52, 'plaster', yaw, '#cbc4b6', { under: 1 }); const [q, r] = at(0, .4); S.box(q, y + 3.26, r, w, .012, .16, '#dfddd4', yaw); for (const e of [.32, .48]) { const c = at(0, e); S.box(c[0], y + 3.265, c[1], w, .06, .008, '#dfddd4', yaw); } for (const e of [.36, .4, .44]) { const p = at(-w / 2, e), t = at(w / 2, e); wire([p[0], y + 3.3 + (e - .36), p[1]], [t[0], y + 3.29, t[1]], .012, .012, 3); } }
    { const p = at(-w / 2, .3), t = at(w / 2, .3); wire([p[0], y + 3.02, p[1]], [t[0], y + 3.02, t[1]], .06 + i % 3 * .03); wire([p[0], y + 3.03, p[1]], [t[0], y + 2.98, t[1]], .1); }
    const cloth = { '#d7c7a0': 'cream', '#a8281f': 'red', '#2f6a49': 'green', stripe: 'stripe' }[f.awning]; if (cloth) awn(at, w, cloth, y + 2.42);
    if (kind === 'grill' || i % 7 === 3) { const [a, b] = at(w * .4, .24), [c, e] = at(w * .4, .62); pipe([[c, y + 3.45, e], [a, y + 3.72, b], [a, y + 7.6, b]], .125, 10); const [q, r] = at(w * .4 - .34, .22); pipe([[q, y + 3.35, r], [q, y + 7.4, r]], .085, 8); for (const h of [4.6, 6.4]) { const [m, n] = at(w * .4 - .15, .14); S.box(m, y + h, n, .75, .035, .1, '#8d9395', yaw); } }
    if (i % 5 === 1 || i % 5 === 4) { const [a, b] = at(-w * .22, .34); block(a, y + 3.5, b, .82, .595, .3, 'tin', yaw, '#e8e6de', { front: 'ac', under: 1 }); for (const s of [-.3, .3]) { const p = at(-w * .22 + s, .05), q = at(-w * .22 + s, .5); S.bar([p[0], y + 3.48, p[1]], [q[0], y + 3.48, q[1]], .014, '#7b7f80', 4); } const p = at(-w * .22 + .38, .22); pipe([[p[0], y + 3.6, p[1]], [p[0] - tx * -.12, y + 3.4, p[1] - tz * -.12], [p[0] + tx * .12, y + 2.5, p[1] + tz * .12]], .022, 5, 'white', '#e4e0d4'); }
    if (i % 4 === 2) for (const k of [0, 1, 2]) { const [a, b] = at(w / 2 - .32 - k * .26, .31); block(a, y + 3.34, b, .22, .3, .13, 'tin', yaw, '#dedcd2', { front: 'meter', under: 1 }); }
    if (i % 4 === 0) { const [a, b] = at(-w / 2 + .1, .3); block(a, y + 1.3, b, .2, .29, .12, 'tin', yaw, '#cfcec6', { front: 'box', under: 1 }); pipe([[a, y + 1.58, b], [a, y + 3.05, b]], .016, 5, 'white', '#4a4a48'); }
    { const [a, b] = at(w / 2 - .02, .3); pipe([[a, y - .1, b], [a, y + 3.05, b]], .042, 7, 'white', ['#d9d4c6', '#8c8b86', '#c9b98e'][i % 3]); } // rain pipe
    if (name === 'neigh') { const [a, b] = at(-w / 2 + .42, .62); plant(a, b, 1.25, 'palm'); const [q, r] = at(-.15, .42); block(q, g(q, r) + .02, r, 1.5, .02, .6, 'wood', yaw, '#c98a52'); }
    if (kind === 'toast' || kind === 'wine' || kind === 'shop') { const [a, b] = at(w / 2 - .3, .55); plant(a, b, .85 + i % 3 * .16, i % 2 ? 'palm' : 'bush'); const [q, r] = at(w / 2 - .72, .5); if (w > 3.4) plant(q, r, .55, 'bush'); }
    if (!cloth && (kind === 'toast' || kind === 'shop')) { const [a, b] = at(-w / 2 + .38, .62); hanging(a, y + 2.32, b, yaw); }
    if (B.stand || (kind === 'noodle' || kind === 'toast' || kind === 'grill') && name !== 'neigh' && (i < 24 || i % 3 === 0)) { const [a, b] = at(-w / 2 + .42, .66), q = g(a, b); for (const s of [1, -1]) { const m = M4.makeRotationY(yaw).multiply(new T.Matrix4().makeRotationX(-.13 * s)).setPosition(a + nx * .07 * s, q + .42, b + nz * .07 * s), G = new T.PlaneGeometry(.52, .8); if (s < 0) G.rotateY(PI); S.geo(G, '#fff', m, uv(CELL[B.stand || (kind === 'grill' ? 'menu' : 'chalk')])); G.dispose(); } box(a, b, .4, .28, q + .86); }
    if (name === 'grill' || name === 'hof') for (const k of [-.3, -.02]) { const [a, b] = at(w * k - .1, .68); stool(a, b, .62); }
    if (kind === 'shut' && w > 2.8 || name === 'hof') { const [a, b] = at(w / 2 - .42, .5); crates(a, b, name === 'hof' ? 3 : 2, yaw); }
    if (i % 3 === 0) { const [a, b] = at(-w / 2 + .07, .275); face(a, y + .02, b, .2, .38, yaw, 'fire'); }
  }

  outside({ S, g, put, block, face, box, pipe, bulb, lights, cloth: (W, a, w, c, y, col) => awn((u, d) => W.at(a + u, d), w, c, y, col) });

  // ---- tables: [x, z, yaw, seats]
  TABLES.forEach(([x, z, yaw, n], i) => {
    const y = g(x, z), r = n > 2 ? .56 : .34, h = .72, col = ['#fff', '#6fa79a', '#6f95c8'][i % 3]; disc(x, y + h, z, r, i % 3 ? 'tin' : 'wood', col, 20); S.tube(x, y + h - .03, z, r - .012, r, .03, ['#7e5a3a', '#3f6d68', '#345c90'][i % 3], 20).tube(x, y + .03, z, .028, .028, h - .06, '#2b2a28', 8); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + yaw + .78; S.bar([x, y + .06, z], [x + sin(a) * r * .72, y + .015, z + cos(a) * r * .72], .017, '#2b2a28', 5); } box(x, z, r * 1.5, r * 1.5, y + h);
    for (let k = 0; k < n; k++) { const a = yaw + (n > 2 ? (k >> 1) * PI + (k % 2 ? .42 : -.42) : k * PI), q = n > 2 ? .92 : .72; chair(x + sin(a) * q, z + cos(a) * q, a + PI, i % 4 === 3 ? 0 : [0, 1, 2, 3][(i * 2 + (n > 2 ? 0 : k)) % 4]); const u = x + sin(a) * r * .55, v = z + cos(a) * r * .55; S.tube(u, y + h, v, .034, .04, .12, '#d99a34', 9).tube(u, y + h + .12, v, .042, .038, .028, '#f7f1e2', 9).tube(u + cos(a) * .15, y + h, v - sin(a) * .15, .05, .068, .012, '#ece7db', 10); }
    S.tube(x, y + h, z, .1, .145, .018, '#ece7db', 14).ball(x + .03, y + h + .03, z, .06, '#b0713a', 7, .55).ball(x - .05, y + h + .03, z + .02, .05, '#c98a4a', 7, .5).ball(x, y + h + .03, z - .06, .04, '#6d8a45', 6, .6); if (i % 2 === 0) { S.tube(x + .02, y + h, z - .24, .028, .028, .11, '#2f2c29', 7).tube(x + .02, y + h + .17, z - .24, .06, .03, .05, '#c9a24a', 9); bulb(x + .02, y + h + .14, z - .24, .03); }
  });
  { const [x, z, yaw] = BENCH, y = g(x, z), t = [cos(yaw), -sin(yaw)], o = [sin(yaw), cos(yaw)]; for (const d of [-.14, 0, .14]) block(x + o[0] * d, y + .385, z + o[1] * d, 1.5, .04, .125, 'wood', yaw, '#e0ae7c', { under: 1 }); for (const s of [-.6, .6]) { S.box(x + t[0] * s, y, z + t[1] * s, .05, .385, .05, '#2f3032', yaw); for (const d of [-.16, .16]) S.bar([x + t[0] * s + o[0] * d * 1.1, y, z + t[1] * s + o[1] * d * 1.1], [x + t[0] * s + o[0] * d * .7, y + .385, z + t[1] * s + o[1] * d * .7], .017, '#2f3032', 5); } }

  // ---- wires with bulbs from wall to wall, and the neon board of the market over the lane
  const across = (s, o) => { const [x, z, ux, uz] = H.R.at(s), r = reach(s, H.L), k = o < 0 ? -r[0] + .1 : min(r[1], 3) - .1; return [x + uz * k, g(x, z) + 4.3 + (s * 1.7 % 1) * .7, z - ux * k]; };
  const n = 26; for (let i = 0; i < n; i++) { const a = across(i * H.L / n, i % 2 ? 1 : -1), b = across((i + 1) * H.L / n, i % 2 ? -1 : 1), m = 6, line = [a]; for (let k = 1; k <= m; k++) { const t = k / m, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.5 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; line.push(q); if (k < m) bulb(q[0], q[1] - .1, q[2], .042); } tubeOf(T, S, line, .008, '#24221e', 3); if (i % 2 === 0) lights.push([(a[0] + b[0]) / 2, (a[2] + b[2]) / 2, g(a[0], a[2]) + 3.6, 0, 0, .9]); }
  for (const s of [H.L * .2, H.L * .83]) { const [x, z, ux, uz] = H.R.at(s), yaw = atan2(ux, uz), y = g(x, z) + 3.1, a = across(s, -1), b = across(s, 1); S.bar([a[0], y + 1.12, a[2]], [b[0], y + 1.12, b[2]], .03, '#3b3e40', 6); put(SIGNS.crest, x, y, z, yaw, 1); for (const e of [-.6, .6]) S.bar([x + cos(yaw) * e, y + .8, z - sin(yaw) * e], [x + cos(yaw) * e, y + 1.12, z - sin(yaw) * e], .014, '#3b3e40', 5); }

  for (const [x, y, z] of buildFrame(T, S, H, g)) box(x, z, .42, .42, y + 3);
  const mesh = S.mesh(material, 'market-haebangchon-lane'); mesh.castShadow = false; pack(T, mesh.geometry);
  // rows of the street light map (app-ext/street-glow.js): x, z, y, name, trade, facing x, facing z, lit, strength
  return { mesh, solids, fronts: F, glow: lights.map(([x, z, y, nx, nz, k]) => [x, z, y, '', 0, nx || .7, nz || .7, 1, k * .55]), triangles: S.triangles };
}
/** Normals in bytes, colours and picture places in shorts: 26 bytes a corner in place of 44. Dark linear colours need more than eight bits */
function pack(T, G) {
  const n = G.attributes.normal.array, N = new Int8Array(n.length / 3 * 4), short = (a, k) => new T.BufferAttribute(Uint16Array.from(a, v => Math.round(min(1, max(0, v)) * 65535)), k, true);
  for (let i = 0, k = 0; i < n.length; i += 3, k += 4) for (let j = 0; j < 3; j++) N[k + j] = Math.round(n[i + j] * 127);
  G.setAttribute('normal', new T.BufferAttribute(N, 4, true)); G.setAttribute('uv', short(G.attributes.uv.array, 2)); G.setAttribute('color', short(G.attributes.color.array, 3));
}
