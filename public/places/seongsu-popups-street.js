// Yeonmujang-gil in relief on the buildings that stand there: brick skin with steel windows, saw-tooth and pitched roofs, two wrapped
// pop-up fronts, a mural, and what stands in front of them. One solid mesh and one that glows after dusk (signs, windows, bulbs).
import { shapes, underside } from './shapes.js';
import { rng } from './seongsu-popups-art.js';
const { sin, cos, atan2, hypot, min, max, abs, PI, floor, ceil, sign, pow } = Math;
const BR = '#ffffff', STEEL = '#2b2d2e', RUST = '#6b4a38', CONC = '#c9c6bf', SOIL = '#3a2f27';

// Wall ends as the walker sees them, left to right, and a point inside for the height of the roof (building outlines of the game's map)
export const WALLS = {
  scent: { a: [6916.2, 2696.8], b: [6938.8, 2705.2], in: [6931, 2690] }, scentSide: { a: [6920.2, 2684.6], b: [6916.2, 2696.8], in: [6931, 2690] },
  cafe: { a: [6939.7, 2705.6], b: [6957.3, 2711.4], in: [6955, 2695] }, cafeCut: { a: [6957.3, 2711.4], b: [6959.4, 2710], in: [6955, 2695] }, cafeSide: { a: [6959.4, 2710], b: [6963.5, 2697.4], in: [6955, 2695] },
  stores: { a: [6947.1, 2720.6], b: [6913.3, 2707.8], in: [6930, 2720] },
  rice: { a: [7015.7, 2715.2], b: [7027.6, 2719.8], in: [7022.4, 2715.6] },
  yard: { a: [6990.5, 2717.1], b: [7005.5, 2722.3], in: [7003, 2710] }, mural: { a: [7005.5, 2722.3], b: [7009.4, 2711.5], in: [7003, 2710] },
  corner: { a: [6895, 2701.1], b: [6879.3, 2695.6], in: [6886, 2701] },
};
export function frame(w) { const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = hypot(dx, dz), ux = dx / L, uz = dz / L; return { L, ux, uz, nx: -uz, nz: ux, yaw: atan2(-uz, ux), x: w.a[0], z: w.a[1], at: (u, d = 0) => [w.a[0] + ux * u - uz * d, w.a[1] + uz * u + ux * d] }; }

/** A cushion: seams at the rim, wrinkles beside them. Used outside for the big one and inside for all the others */
export function cushion(THREE, w, h, d, n = 14, wrinkle = 1) {
  const p = [], t = [], ix = [], m = n + 1;
  for (const s of [1, -1]) { const o = p.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const u = i / n * 2 - 1, v = j / n * 2 - 1, e = pow(max(0, (1 - pow(abs(u), 3.2)) * (1 - pow(abs(v), 3.2))), .42), k = 1 - .07 * (1 - v * v) * pow(abs(u), 6), l = 1 - .07 * (1 - u * u) * pow(abs(v), 6);
    const r = wrinkle * .035 * d * (sin(u * 21 + v * 2) * pow(abs(v), 3) + sin(v * 19 + u * 3) * pow(abs(u), 3)) * (e > .02 ? 1 : 0); p.push(u * w / 2 * k, v * h / 2 * l, s * (d / 2 * e + r)); t.push(s > 0 ? i / n : 1 - i / n, j / n);
  } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = o + j * m + i, b = a + 1, c = a + m, e = c + 1; s > 0 ? ix.push(a, b, e, a, e, c) : ix.push(a, e, b, a, c, e); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/** Drawing tools in the frame of a wall: u to the right, y up from `y0`, d out of the wall */
export function tools(THREE, S, G, uv, R = rng(7)) {
  const cell = n => uv[n], part = (n, a, b, c, d) => { const q = uv[n]; return [q[0] + (q[2] - q[0]) * a, q[1] + (q[3] - q[1]) * b, q[0] + (q[2] - q[0]) * c, q[1] + (q[3] - q[1]) * d]; };
  const plane = (B, u, y, d, w, h, tint, c) => B.quad([u, y, d], [u + w, y, d], [u + w, y + h, d], [u, y + h, d], tint, c);
  const T = {
    R, plane, part,
    /** Skin of 3 m tiles with holes: [u0, y0, u1, y1]. lo: a function giving the foot at u */
    skin(tex, L, H, d, holes = [], { tint = [1, 1, 1], lo = 0, tile = 3, u0 = 0, dirt = .32 } = {}) {
      const us = new Set([u0, u0 + L]), ys = new Set([lo, H]); for (let u = ceil((u0 + .01) / tile) * tile; u < u0 + L - .01; u += tile) us.add(u); for (let y = 0; y < H - .01; y += tile) if (y > lo) ys.add(y); ys.add(min(H, .7)); if (lo < 0) ys.add(0);
      for (const q of holes) { us.add(q[0]); us.add(q[2]); ys.add(max(lo, q[1])); ys.add(min(H, q[3])); } const U = [...us].filter(u => u >= u0 && u <= u0 + L).sort((a, b) => a - b), Y = [...ys].sort((a, b) => a - b);
      for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < Y.length; j++) {
        const a = U[i], b = U[i + 1], y = Y[j], z = Y[j + 1], mu = (a + b) / 2, my = (y + z) / 2; if (b - a < .005 || z - y < .005 || holes.some(q => mu > q[0] && mu < q[2] && my > q[1] && my < q[3])) continue;
        const fu = floor(mu / tile) * tile, fy = floor(my / tile) * tile, k = (1 - dirt * (my < .7 ? 1 : 0) - .10 * (z > H - .8 ? 1 : 0)) * (.95 + R() * .08);
        { const o = z <= 0 ? tile * .5 : 0; plane(S, a, y, d, b - a, z - y, tint.map(v => min(1, v * k)), part(tex, (a - fu) / tile, (y - fy - o) / tile, (b - fu) / tile, (z - fy - o) / tile)); }
      }
    },
    /** Steel factory window in a hole of the skin: reveal, sill, frame, bars, and the room behind it on the glowing mesh */
    window(u, y, w, h, d, tex = 'roomA', { nx = 4, ny = 4, sill = true, frame: fc = STEEL, back = .03 } = {}) {
      const r = '#8a6a58'; S.quad([u, y, d], [u, y + h, d], [u, y + h, back], [u, y, back], r); S.quad([u + w, y, back], [u + w, y + h, back], [u + w, y + h, d], [u + w, y, d], r); S.quad([u, y + h, back], [u, y + h, d], [u + w, y + h, d], [u + w, y + h, back], '#5e463a');
      plane(G, u, y, back, w, h, '#b9b4aa', cell(tex)); const f = .045, z = back + .09, v = (x, b, c) => { const l = x - b / 2, o = x + b / 2; S.quad([l, y, c], [o, y, c], [o, y + h, c], [l, y + h, c], fc); S.quad([l, y, back], [l, y, c], [l, y + h, c], [l, y + h, back], fc); S.quad([o, y, c], [o, y, back], [o, y + h, back], [o, y + h, c], fc); }, t = (q, b, c) => { S.quad([u, q, c], [u + w, q, c], [u + w, q + b, c], [u, q + b, c], fc); S.quad([u, q + b, c], [u + w, q + b, c], [u + w, q + b, back], [u, q + b, back], fc); }; for (const x of [u + f / 2, u + w - f / 2]) v(x, f, z); for (const q of [y, y + h - f]) t(q, f, z);
      for (let i = 1; i < nx; i++) v(u + w * i / nx, .026, z - .012); for (let j = 1; j < ny; j++) t(y + h * j / ny - .013, .026, z - .012);
      if (sill) S.box(u + w / 2, y - .09, d + .03 - .1, w + .24, .09, .26, '#b8aea0');
    },
    lintel(u, y, w, d) { S.box(u + w / 2, y, d - .02, w + .4, .22, .09, '#a08a7c'); },
    /** Swan-neck lamp above a sign */
    lamp(u, y, d, c = STEEL) { S.bar([u, y, d], [u, y + .28, d + .18], .014, c, 5); S.bar([u, y + .28, d + .18], [u, y + .24, d + .5], .014, c, 5); S.tube(u, y + .08, d + .52, .16, .05, .15, c, 9); G.ball(u, y + .10, d + .52, .05, '#fff', 6); },
    pot(x, y, z, r, h, kind = 0) { // a tub with an evergreen: blades of two sides each
      const c = ['#8f5a41', '#6f706b', '#4d4a45'][kind % 3]; S.tube(x, y, z, r * .78, r, r * 1.5, c, 10); S.tube(x, y + r * 1.5 - .03, z, r * .92, r * .92, .01, SOIL, 10); const y0 = y + r * 1.4; for (let i = 0; i < 3; i++) { const a = R() * 7; S.bar([x, y0, z], [x + cos(a) * r * .5, y0 + h * .7, z + sin(a) * r * .5], .012, '#4a3b2c', 4); }
      for (let i = 0, n = kind === 1 ? 26 : 34; i < n; i++) { const a = R() * 2 * PI, q = R(), rr = r * (.25 + 1.15 * sin(PI * min(1, .25 + q * .7))), cy = y0 + h * (.18 + .82 * q), l = .16 + R() * .16, up = .3 + R() * .6, X = x + cos(a) * rr * .6, Z = z + sin(a) * rr * .6, w = kind === 1 ? .025 : .055, g = [.20 + R() * .12, .28 + R() * .12, .16 + R() * .06];
        const p = [[X - sin(a) * w, cy, Z + cos(a) * w], [X + sin(a) * w, cy, Z - cos(a) * w], [X + cos(a) * l + sin(a) * w * .4, cy + l * up, Z + sin(a) * l - cos(a) * w * .4], [X + cos(a) * l - sin(a) * w * .4, cy + l * up, Z + sin(a) * l + cos(a) * w * .4]]; S.quad(p[0], p[1], p[2], p[3], g); }
    },
    stand(x, y, z, yaw, tex) { S.move(x, y, z, yaw); G.move(x, y, z, yaw); G.face(0, .12, .012, .6, 1.3 * .9, 0, cell(tex)); S.box(0, .10, 0, .64, 1.22, .02, '#d8d4cb'); for (const s of [-1, 1]) { S.bar([s * .2, .1, 0], [s * .26, 0, .2], .012, STEEL, 4); S.bar([s * .2, .1, 0], [s * .26, 0, -.24], .012, STEEL, 4); } },
    post(x, y, z) { S.tube(x, y, z, .16, .15, .025, '#3a3b3c', 12); S.tube(x, y, z, .024, .024, .93, '#b0a893', 7); S.tube(x, y + .9, z, .035, .035, .06, '#3a3b3c', 7); },
    belt(a, b, c) { for (let i = 0; i < 4; i++) { const p = i / 4, q = (i + 1) / 4, s = t => -.18 * t * (1 - t), A = [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p + .88 + s(p), a[2] + (b[2] - a[2]) * p], B = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + .88 + s(q), a[2] + (b[2] - a[2]) * q], lo = v => [v[0], v[1] - .05, v[2]]; S.quad(lo(A), lo(B), B, A, c); S.quad(A, B, lo(B), lo(A), c); } },
    /** Sign-in desk with a tablet, the staff member stands behind it (at -z) */
    kiosk(x, y, z, yaw, c) { S.move(x, y, z, yaw); G.move(x, y, z, yaw); S.box(0, 0, 0, .46, .02, .36, STEEL); S.box(0, .02, 0, .09, 1.0, .06, c); const t = new THREE.Matrix4().makeRotationX(-.9).setPosition(0, 1.06, .02), g = new THREE.BoxGeometry(.21, .29, .012); S.geo(g, '#1c1d1f', t); g.dispose(); const f = new THREE.PlaneGeometry(.185, .26); G.geo(f, '#ffffff', new THREE.Matrix4().makeRotationX(-.9).setPosition(0, 1.066, .029), cell('screen')); f.dispose(); },
    stool(x, y, z, c) { S.tube(x, y + .42, z, .17, .17, .035, c, 10); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1; S.bar([x + cos(a) * .11, y + .42, z + sin(a) * .11], [x + cos(a) * .19, y, z + sin(a) * .19], .012, STEEL, 4); } },
  };
  return T;
}
// Roof lights to the north: brick teeth in the plane of the wall, tin slope and glass behind them
function teeth(T, S, G, u0, L, n, y, h, d, depth, uv, W = 'roomB') {
  const w = L / n, tint = [.95, .93, .9]; for (let i = 0; i < n; i++) {
    const a = u0 + i * w, b = a + w; // slices, so that bricks keep their size
    const m = ceil(w / 3); for (let j = 0; j < m; j++) { const p0 = j / m, p1 = (j + 1) / m, x0 = a + w * p0, x1 = a + w * p1, c = T.part('brick', 0, 0, w / m / 3, 1), y0 = y + .12 + h * p0, y1 = y + .12 + h * p1; const v = z => c[1] + (c[3] - c[1]) * min(1, z / 3);
      tri(S, [x0, y, d], [x1, y, d], [x1, y1, d], [x0, y0, d], [[c[0], v(0)], [c[2], v(0)], [c[2], v(y1 - y)], [c[0], v(y0 - y)]], tint); }
    S.quad([a, y + .12, d], [b, y + .12 + h, d], [b, y + .12 + h, -depth], [a, y + .12, -depth], '#d6d3cc', T.part('tin', 0, 0, 1, 1)); // slope
    S.bar([a, y + .15, d + .02], [b, y + .15 + h, d + .02], .06, RUST, 5); S.box(b - .03, y, d - .05, .10, h + .18, .14, '#8c6a58');
    S.quad([b, y, d], [b, y, -depth], [b, y + .12 + h, -depth], [b, y + .12 + h, d], '#6d726f'); G.quad([b + .02, y + .35, d - .4], [b + .02, y + .35, -depth + .2], [b + .02, y + h - .05, -depth + .2], [b + .02, y + h - .05, d - .4], '#8f9a98', T.part(W, 0, .5, 1, 1));
    for (let j = 1; j < 5; j++) S.box(b + .03, y + .35, d - .4 - (depth + d - .6) * j / 5, .03, h - .4, .03, STEEL);
  }
}
let tmp = null; // a quad with its own corners in the picture
function tri(S, a, b, c, e, t, color) { const T = tmp, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...e], 3)); g.setAttribute('uv', new T.Float32BufferAttribute(t.flat(), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); S.geo(g, color, null, [0, 0, 1, 1]); g.dispose(); }
// Gable in the plane of the wall with a round vent, and the tin roof behind it
function gable(T, S, u0, L, y, h, d, depth, tex = 'brick', tint = [.95, .92, .88], coping = RUST) {
  const m = ceil(L / 3), f = u => h * (1 - abs(u - L / 2) / (L / 2)), us = [...new Set([...Array(m + 1).keys()].map(i => i * L / m).concat(L / 2))].sort((a, b) => a - b);
  for (let i = 0; i + 1 < us.length; i++) { const a = us[i], b = us[i + 1], fa = floor(a / 3 + 1e-6) * 3, c = T.part(tex, (a - fa) / 3, 0, min(1, (b - fa) / 3), 1), v = z => c[1] + (c[3] - c[1]) * min(1, z / 3); tri(S, [u0 + a, y, d], [u0 + b, y, d], [u0 + b, y + f(b) + .1, d], [u0 + a, y + f(a) + .1, d], [[c[0], v(0)], [c[2], v(0)], [c[2], v(f(b) + .1)], [c[0], v(f(a) + .1)]], tint); }
  const M = u0 + L / 2, tin = T.part('tin', 0, 0, 1, 1); S.quad([u0 - .1, y + .05, d], [M, y + h + .1, d], [M, y + h + .1, -depth], [u0 - .1, y + .05, -depth], '#c3bfb7', tin); S.quad([M, y + h + .1, d], [u0 + L + .1, y + .05, d], [u0 + L + .1, y + .05, -depth], [M, y + h + .1, -depth], '#b5b1a9', tin);
  S.bar([u0 - .1, y + .08, d + .03], [M, y + h + .16, d + .03], .06, coping, 5); S.bar([M, y + h + .16, d + .03], [u0 + L + .1, y + .08, d + .03], .06, coping, 5);
  S.quad([u0 + L, y, -depth], [u0, y, -depth], [M, y + h, -depth], [M, y + h, -depth], '#8a7468');
}

/** Builds all. tops: height of each roof. ground(x, z). Returns meshes, colliders and the spots of the two queues */
export function street(THREE, K, sheet, tops) {
  tmp = THREE; const S = Object.assign(shapes(THREE), { unseen: underside }), G = shapes(THREE), T = tools(THREE, S, G, sheet.uv), uv = sheet.uv, solids = [], seats = [], gr = (x, z) => K.ground(x, z), out = {};
  const block = (x, z, w, d, yaw, y, h) => { const c = cos(yaw), s = sin(yaw), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2 * c + b * d / 2 * s, z - a * w / 2 * s + b * d / 2 * c]), xs = P.map(p => p[0]), zs = P.map(p => p[1]); solids.push({ pts: new Float32Array(P.flat()), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: y + h }); };
  const on = (name, fn) => { // work in the frame of a wall
    const w = WALLS[name], top = tops[name]; if (!(top > 0)) return; const F = frame(w); let y = 1e9; for (let i = 0; i <= 4; i++) { const p = F.at(F.L * i / 4, .4); y = min(y, gr(...p)); } F.y = y; F.H = top - y; const set = () => { S.move(F.x, y, F.z, F.yaw); G.move(F.x, y, F.z, F.yaw); }; F.set = set; F.g = (u, d) => gr(...F.at(u, d)) - y; F.hard = (u, d, w2, d2, h) => { const p = F.at(u, d); block(p[0], p[1], w2, d2, F.yaw, gr(...p), h); }; set(); fn(F); };
  const put = (F, u, d, fn) => { const [x, z] = F.at(u, d), y = gr(x, z); S.move(x, y, z, F.yaw); G.move(x, y, z, F.yaw); fn(x, y, z); F.set(); };

  // ---- 1 the scent pop-up in a former shoe factory: three saw teeth, the middle bay wrapped in persimmon
  on('scent', F => {
    const { L, H } = F, d = .26, b = L / 3, holes = [[1.0, .95, 3.6, 3.65], [4.3, .95, 6.9, 3.65], [2 * b + 1.0, .95, 2 * b + 3.6, 3.65], [2 * b + 4.3, .95, 2 * b + 6.9, 3.65], [1.6, 4.35, 6.4, 5.35], [2 * b + 1.6, 4.35, 2 * b + 6.4, 5.35]].filter(q => q[3] < H - .25);
    T.skin('brick', b, H, d, holes, { lo: -.4 }); T.skin('brick', b, H, d, holes, { lo: -.4, u0: 2 * b }); holes.forEach((q, i) => { T.window(q[0], q[1], q[2] - q[0], q[3] - q[1], d, i & 1 ? 'roomB' : 'roomA', q[1] > 4 ? { nx: 8, ny: 2 } : { nx: 4, ny: 5 }); T.lintel(q[0], q[3], q[2] - q[0], d); });
    teeth(T, S, G, 0, L, 3, H, 2.1, d, 7, uv); for (const u of [0, b, 2 * b, L]) { S.box(u, -.4, d - .08, .5, H + .4, .34, '#a08472'); }
    // wrap with the way in
    const du = b + b * .60, dw = 1.9, dh = 2.75, D = .46; T.plane(G, b + .25, 0, D, du - b - .25, dh, '#d8d2c8', T.part('wrapA', 0, 0, (du - b - .25) / (b - .5), dh / H)); T.plane(G, du + dw, 0, D, 2 * b - .25 - du - dw, dh, '#d8d2c8', T.part('wrapA', (du + dw - b - .25) / (b - .5), 0, 1, dh / H)); T.plane(G, b + .25, dh, D, b - .5, H - dh, '#d8d2c8', T.part('wrapA', 0, dh / H, 1, 1));
    S.quad([b + .25, -.3, 0], [b + .25, -.3, D], [b + .25, H, D], [b + .25, H, 0], '#8f4225'); S.quad([2 * b - .25, -.3, D], [2 * b - .25, -.3, 0], [2 * b - .25, H, 0], [2 * b - .25, H, D], '#8f4225'); S.quad([b + .25, H, D], [2 * b - .25, H, D], [2 * b - .25, H, 0], [b + .25, H, 0], '#8f4225');
    door(F, du, dw, dh, D, 'roomB', 'in', '#7d3a20'); for (const u of [b + 1.3, b + 3.4]) T.lamp(u, H - .7, D);
    bottle(F, b + .6, 1.55); F.hard(b + .6, 1.55, 1.7, 1.5, 3.4);
    G.face(4.0, 3.72, d + .012, 2.3, .47, 0, uv.old); for (const [u, k] of [[1.1, 1], [7.4, 2], [2 * b + 7.4, 0]]) { put(F, u, .85, () => T.pot(0, 0, 0, .32, 1.0, k)); F.hard(u, .85, .6, .6, .9); }
    wires(F, L, H, d); queueSpots(F, du + dw / 2, D, 'scent', 1);
  });
  on('scentSide', F => { const { L, H } = F, holes = [1, 4.6, 8.2].filter(u => u + 2.6 < L).map(u => [u, .95, u + 2.6, 3.65]); T.skin('brick', L, H, .22, holes, { lo: -.5 }); holes.forEach((q, i) => { T.window(q[0], q[1], 2.6, 2.7, .22, i & 1 ? 'roomA' : 'roomB', { ny: 5 }); T.lintel(q[0], q[3], 2.6, .22); }); S.box(L, -.5, .1, .5, H + .5, .34, '#a08472'); S.box(L / 2, H - .02, .1, L, .14, .36, '#8c6a58'); G.face(L / 2, H - 1.55, .235, 5.6, 1.14, 0, uv.old2); });
  // ---- 2 the warehouse cafe: raw concrete below, brick gable above, one very large window and a wooden door
  on('cafe', F => {
    const { L, H } = F, d = .24, holes = [[1.0, .55, 6.6, 3.7], [10.6, .55, 16.2, 3.7], [7.75, -.4, 9.65, 2.75], [2.2, 4.6, 5.4, 5.9], [11.8, 4.6, 15.0, 5.9]].filter(q => q[2] < L - .3 && q[3] < H - .2);
    T.skin('concrete', L, min(H, 4.2), d, holes, { lo: -.4, tint: [.86, .85, .83] }); if (H > 4.3) { T.skin('brick', L, H, d, [...holes, [-1, -1, L + 1, 4.2]], { lo: 3, tint: [.86, .80, .76] }); S.box(L / 2, 4.12, d, L, .16, .10, '#8d8a83'); }
    holes.forEach((q, i) => q[1] > -.1 && T.window(q[0], q[1], q[2] - q[0], q[3] - q[1], d, i & 1 ? 'roomB' : 'roomA', q[1] > 4 ? { nx: 5, ny: 2 } : { nx: 6, ny: 4 })); gable(T, S, 0, L, H, 2.7, d, 7, 'brick', [.86, .80, .76]);
    const q = new THREE.CylinderGeometry(.55, .55, .06, 18); q.rotateX(PI / 2); S.geo(q, STEEL, new THREE.Matrix4().makeTranslation(L / 2, H + 1.0, d + .02)); q.dispose(); const r = new THREE.CircleGeometry(.47, 18); G.geo(r, '#9a958a', new THREE.Matrix4().makeTranslation(L / 2, H + 1.0, d + .055), T.part('roomA', .2, .3, .8, .9)); r.dispose();
    T.plane(S, 7.75, 0, .10, 1.9, 2.75, '#c9b9a5', uv.wood); for (const u of [7.75, 8.70, 9.65]) S.box(u, 0, .12, .05, 2.75, .06, STEEL); for (const u of [8.55, 8.85]) S.bar([u, .95, .2], [u, 1.45, .2], .016, '#b0a893', 6);
    G.face(8.7, 2.95, d + .05, 3.0, .75, 0, uv.cafe); S.box(8.7, 2.92, d + .01, 3.08, .81, .06, STEEL); for (const u of [7.6, 9.8]) T.lamp(u, 3.75, d);
    for (const u of [2.0, 5.2, 11.8, 15]) { put(F, u, 1.0, () => { S.box(0, .40, 0, 1.5, .05, .36, '#8b6a49'); for (const s of [-.6, .6]) S.box(s, 0, 0, .05, .4, .32, STEEL); }); F.hard(u, 1.0, 1.5, .36, .45); const [x, z] = F.at(u, 1.02); seats.push({ x, z, y: gr(x, z), yaw: F.yaw, h: .45 }); } { const [x, z] = F.at(8.7, 1.1); out.cafe = { x, z, y: gr(x, z), yaw: F.yaw }; }
    for (const [u, k, h] of [[.5, 0, 1.3], [7.15, 1, .9], [10.2, 1, .9], [16.8, 2, 1.4]]) { put(F, u, .75, () => T.pot(0, 0, 0, .3, h, k)); F.hard(u, .75, .55, .55, .9); }
    { const [x, z] = F.at(10.9, 1.75); T.stand(x, gr(x, z), z, F.yaw + .25, 'standC'); F.set(); }
    bulbs(F, [.4, 3.95, .5], [L - .4, 3.95, .5], 15, .35);
  });
  on('cafeCut', F => { T.skin('concrete', F.L, min(F.H, 4.2), .22, [], { lo: -.5, tint: [.85, .84, .82] }); if (F.H > 4.3) T.skin('brick', F.L, F.H, .22, [[-1, -1, 99, 4.2]], { lo: 3, tint: [.84, .78, .74] }); });
  on('cafeSide', F => { T.skin('concrete', F.L, min(F.H, 4.2), .2, [], { lo: -.5, tint: [.84, .83, .81] }); if (F.H > 4.3) T.skin('brick', F.L, F.H, .2, [[-1, -1, 99, 4.2]], { lo: 3, tint: [.84, .78, .74] }); for (let i = 0; i < 4; i++) T.plane(S, 1.2 + i * 1.02, 1.05, .22, 1, 1.4, '#e8e2d8', T.part('posters', i % 3 / 3, i & 1 ? .5 : 0, (i % 3 + 1) / 3, i & 1 ? 1 : .5)); G.face(8.6, F.H - 1.9, .22, 5.2, 1.06, 0, uv.old2); });
  // ---- 3 the low stores across the street keep their shops and get back their gables
  on('stores', F => { const n = 4, w = F.L / n; for (let i = 0; i < n; i++) { gable(T, S, i * w + .15, w - .3, F.H, 2.0, .12, 6, 'brick', i & 1 ? [.80, .74, .70] : [.95, .92, .88]); const u = i * w + w / 2; T.window(u - 1.1, F.H + .25, 2.2, .75, .16, 'roomA', { nx: 5, ny: 2, back: .125, sill: false }); } });
  // ---- 4 the rice pop-up in the low store at the back of the yard
  on('rice', F => {
    const { L, H } = F, D = .34, du = L * .73 - 1.1, dw = 2.2, dh = 2.55, h = max(H, 4) + .1, P = (a, b, c, e) => T.part('wrapB', a, b, c, e); T.plane(G, -.2, -.2, D, du + .2, dh + .2, '#d9d5cc', P(0, 0, du / L, dh / h)); T.plane(G, du + dw, -.2, D, L + .2 - du - dw, dh + .2, '#d9d5cc', P((du + dw) / L, 0, 1, dh / h)); T.plane(G, -.2, dh, D, L + .4, h - dh, '#d9d5cc', P(0, dh / h, 1, 1));
    S.quad([-.2, -.3, 0], [-.2, -.3, D], [-.2, h, D], [-.2, h, 0], '#a99f88'); S.quad([L + .2, -.3, D], [L + .2, -.3, 0], [L + .2, h, 0], [L + .2, h, D], '#a99f88'); door(F, du, dw, dh, D, 'roomA', 'in2', '#5b6852'); gable(T, S, -.2, L + .4, h, 1.9, D, 4.2, 'tin', [.93, .91, .86], '#5b6852');
    // the sack that sleeps in the yard, on pallets
    const pu = -2.2, pd = 7.6; put(F, pu, pd, () => { for (let i = 0; i < 9; i++) S.box(-2.8 + i * .7, .12, 0, .5, .03, 2.8, '#9b7c57'); for (const z of [-1.2, 0, 1.2]) S.box(0, 0, z, 6.1, .12, .1, '#7f6446'); const g = cushion(THREE, 6.2, 4.5, 2.6, 15); g.rotateX(-.34); G.geo(g, '#d6d1c6', new THREE.Matrix4().makeRotationZ(.05).setPosition(0, 2.28, -.2), uv.sack); g.dispose(); for (const [x, z, s] of [[-3.1, 1.5, .6], [3.4, 1.5, .65], [4.0, .5, .5]]) { const c = cushion(THREE, 1.5 * s * 1.6, 1.05 * s * 1.6, .55 * s * 1.6, 8); c.rotateX(-1.3); S.geo(c, '#e9e1cf', new THREE.Matrix4().makeRotationY(x).setPosition(x, .24 * s * 1.8, z), T.part('sack', .02, .02, .08, .08)); c.dispose(); } }); F.hard(pu, pd, 6.2, 2.7, 4.2);
    // bulbs from the wall over the yard to three poles
    const poles = [[-3.6, 14.2], [L / 2 + 1.0, 16.4], [L + 4.0, 13.0]]; for (const [u, z] of poles) { put(F, u, z, () => { S.tube(0, 0, 0, .3, .28, .3, '#6f706b', 10); S.tube(0, .3, 0, .035, .03, 3.9, STEEL, 7); }); F.hard(u, z, .55, .55, 2.5); } const base = poles.map(([u, z]) => [u, F.g(u, z) + 4.1, z]); bulbs(F, [.3, h - .15, D + .1], base[0], 13, .8); bulbs(F, [L * .5, h + 1.2, D + .1], base[1], 15, .9); bulbs(F, [L - .3, h - .15, D + .1], base[2], 13, .8); bulbs(F, base[0], base[1], 9, .6); bulbs(F, base[1], base[2], 9, .5);
    for (const [u, z, k, s] of [[-.3, 1.0, 0, 1.2], [du - .7, .95, 1, .8], [du + dw + .6, .95, 1, .8], [L + .1, 1.0, 2, 1.3]]) { put(F, u, z, () => T.pot(0, 0, 0, .3, s, k)); F.hard(u, z, .55, .55, .9); }
    for (const [u, z] of [[L + 1.2, 6.4], [L + .2, 12.0], [2.4, 12.6]]) { { const [x, w2] = F.at(u - .75, z + .1); seats.push({ x, z: w2, y: gr(x, w2), yaw: F.yaw + PI / 2, h: .455 }); } put(F, u, z, () => { S.tube(0, .70, 0, .42, .42, .035, '#8b6a49', 14); S.tube(0, 0, 0, .04, .04, .7, STEEL, 7); S.tube(0, 0, 0, .24, .22, .025, STEEL, 12); T.stool(-.75, 0, .1, SAG); T.stool(.7, 0, -.25, SAG); T.stool(.1, 0, .78, SAG); }); F.hard(u, z, .8, .8, .75); }
    for (const [u, z] of [[-2.2, 14.6], [L * .5 + 3.4, 15.6]]) { put(F, u, z, () => { S.box(0, 0, 0, 2.2, .5, .75, '#8b6a49'); for (let i = 0; i < 5; i++) S.box(0, .05 + i * .095, .385, 2.24, .07, .02, '#9b7c57'); for (const x of [-.7, 0, .7]) T.pot(x, .12, 0, .28, .8, x ? 0 : 1); }); F.hard(u, z, 2.2, .8, .9); }
    truck(F, L + 5.2, 4.2); queueSpots(F, du + dw / 2, D, 'rice', 2);
  });
  // ---- 5 the mural on the brick end wall that looks onto the yard, bricks on the corner across the crossing
  on('mural', F => { const h = min(F.H - 2.2, 8.4), w = min(F.L - 1, 9.6); T.plane(S, .5, 1.4, .03, w, h, '#ded9cf', uv.mural); });
  on('corner', F => { const { L, H } = F; if (H < 5) return; T.skin('brick', L, H, .10, [[-1, -9, 99, 3.55], [1.5, 4.0, 6.1, 5.3], [L - 6.1, 4.0, L - 1.5, 5.3]], { lo: 3, tint: [.9, .85, .82] }); for (const u of [1.5, L - 6.1]) T.window(u, 4.0, 4.6, 1.3, .14, 'roomA', { nx: 8, ny: 3 }); teeth(T, S, G, 0, L, 2, H, 1.7, .1, 5, uv); });

  function door(F, u, w, h, D, tex, sign, c) { T.plane(G, u, -.05, .05, w, h + .05, '#9c968b', uv[tex]); S.quad([u, -.05, D], [u, h, D], [u, h, 0], [u, -.05, 0], c); S.quad([u + w, -.05, 0], [u + w, h, 0], [u + w, h, D], [u + w, -.05, D], c); S.quad([u, h, 0], [u, h, D], [u + w, h, D], [u + w, h, 0], c); for (const x of [u + .02, u + w / 2, u + w - .02]) S.box(x, 0, .09, .05, h, .05, STEEL); G.face(u + w / 2, h + .10, D + .03, 1.0, .375, 0, uv[sign]); S.box(u + w / 2, h + .08, D, 1.04, .415, .05, c); }
  function wires(F, L, H, d) { S.bar([.2, H - .35, d + .04], [L / 3 - .3, H - .35, d + .04], .018, '#4b4d4c', 5); S.bar([L - .45, 0, d + .05], [L - .45, H, d + .05], .05, '#6d6f6c', 7); for (const u of [L * .97]) S.box(u - 1.2, 1.3, d + .1, .5, .75, .2, '#8f918d'); }
  function bulbs(F, a, b, n, sag) { let q = a; const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; for (let i = 1; i <= 6; i++) { const p = at(i / 6); S.bar(q, p, .008, '#1c1c1d', 3); q = p; } for (let i = 0; i < n; i++) { const p = at((i + .5) / n); S.bar([p[0], p[1] - .07, p[2]], p, .018, '#1c1c1d', 3); const g = new THREE.SphereGeometry(.075, 5, 4); G.geo(g, '#fff4dc', new THREE.Matrix4().makeTranslation(p[0], p[1] - .115, p[2]), T.part('warm', .3, .3, .7, .7)); g.dispose(); } }
  function bottle(F, u, d) { put(F, u, d, () => { // an atomiser three metres tall
    const c = '#a94e2b', ring = [[0, .62], [.10, .74], [.9, .80], [1.55, .76], [1.95, .52], [2.15, .24], [2.35, .22]]; S.box(0, 0, 0, 1.6, .16, 1.4, '#c9c6bf'); for (let i = 0; i + 1 < ring.length; i++) S.tube(0, .16 + ring[i][0], 0, ring[i][1], ring[i + 1][1], ring[i + 1][0] - ring[i][0], i === 2 || i === 1 ? c : '#b9623d', 22); S.tube(0, 2.5, 0, .27, .27, .16, '#b59a62', 18); S.tube(0, 2.66, 0, .13, .13, .24, '#b59a62', 14); S.ball(0, 2.98, 0, .15, '#b59a62', 14);
    const h = []; for (let i = 0; i <= 8; i++) { const t = i / 8; h.push([-.12 - t * .95, 2.78 + sin(t * PI) * .22 - t * t * .9, .1 + t * .25]); } for (let i = 0; i < 8; i++) S.bar(h[i], h[i + 1], .035, '#3a2a22', 7); S.ball(-1.12, 1.70, .36, .27, '#8f3f22', 14, 1.15); for (let i = 0; i < 7; i++) { const a = i * .9; S.bar([-1.12 + cos(a) * .05, 1.42, .36 + sin(a) * .05], [-1.12 + cos(a) * .09, 1.05, .36 + sin(a) * .09], .012, '#b59a62', 3); }
    G.face(0, .75, .80, .85, .85 * .645, 0, T.part('wrapA', .04, .30, .62, 1)); }); }
  function truck(F, u, d) { put(F, u, d, () => { // a one-ton lorry with its tail to the yard, no maker's marks
    const y = .62, C = '#33507a', M = '#4a4d4f'; S.box(0, .42, -.2, 1.0, .16, 4.7, '#2a2b2c'); S.box(0, y + .14, .75, 1.72, .07, 2.95, '#5f6163'); for (const x of [-.86, .86]) S.box(x, y + .2, .75, .05, .38, 2.95, C); S.box(0, y + .2, -.72, 1.72, 1.0, .05, M); S.box(0, y - .12, 2.24, 1.72, .32, .05, C);
    S.box(0, .5, -1.62, 1.70, .92, 1.5, C); const f = [[-.85, 1.42, -2.37], [.85, 1.42, -2.37], [.76, 2.02, -2.0], [-.76, 2.02, -2.0], [-.85, 1.42, -.9], [.85, 1.42, -.9], [.76, 2.02, -.95], [-.76, 2.02, -.95]], q = (a, b, c, e, k) => S.quad(f[a], f[b], f[c], f[e], k), W = '#20262b'; q(1, 0, 3, 2, W); q(4, 5, 6, 7, W); q(0, 4, 7, 3, W); q(5, 1, 2, 6, W); q(3, 7, 6, 2, C); for (const x of [-.84, .84]) for (const z of [-2.36, -1.55, -.92]) S.bar([x, 1.4, z], [x * .905, 2.02, z === -2.36 ? -2.0 : z], .03, C, 4); S.box(0, .42, -2.40, 1.72, .22, .1, '#2e3032'); for (const x of [-.62, .62]) { S.box(x, .82, -2.385, .3, .18, .04, '#dcd9d0'); S.box(x * 1.2, .55, 2.27, .2, .1, .03, '#8a2d22'); S.bar([x * 1.4, 1.35, -2.1], [x * 1.75, 1.5, -2.2], .012, STEEL, 4); S.box(x * 1.75, 1.32, -2.2, .16, .28, .05, '#222425'); }
    for (const x of [-.72, .72]) for (const z of [-1.62, 1.35]) { const g = new THREE.CylinderGeometry(.33, .33, .2, 14); g.rotateZ(PI / 2); S.geo(g, '#1d1d1e', new THREE.Matrix4().makeTranslation(x, .33, z)); g.dispose(); const r = new THREE.CylinderGeometry(.18, .18, .215, 10); r.rotateZ(PI / 2); S.geo(r, '#a7a9a8', new THREE.Matrix4().makeTranslation(x, .33, z)); r.dispose(); }
    for (const [x, h, z, w, a] of [[-.45, 0, .1, .7, .05], [.36, 0, 0, .62, -.06], [-.4, 0, 1.0, .6, .1], [-.42, .5, .3, .55, -.1], [.38, .47, .2, .5, .2], [.4, 0, 1.3, .55, 0]]) carton(x, y + .21 + h, z, w, a); });
    put(F, u - 1.9, d + 2.2, () => { carton(0, .16, 0, .6, .2); carton(.03, .64, 0, .5, -.1); S.box(0, .10, 0, .72, .05, .9, '#3d5f86'); for (const x of [-.28, .28]) for (const z of [-.36, .36]) S.tube(x, .02, z, .05, .05, .07, '#222', 7); S.bar([-.3, .12, -.45], [-.3, .95, -.55], .016, '#9a9c9b', 5); S.bar([.3, .12, -.45], [.3, .95, -.55], .016, '#9a9c9b', 5); S.bar([-.3, .95, -.55], [.3, .95, -.55], .016, '#9a9c9b', 5); }); F.hard(u, d, 1.8, 4.9, 2.0); F.hard(u - 1.9, d + 2.2, .75, 1.0, 1.0); }
  function carton(x, y, z, w, a) { const h = w * .78, c = cos(a), s = sin(a); S.box(x, y, z, w - .004, h, w - .004, '#a9865f', a); const f = new THREE.PlaneGeometry(w, h); for (let i = 0; i < 4; i++) { const b = a + i * PI / 2; S.geo(f, '#f2ece2', new THREE.Matrix4().makeRotationY(b).setPosition(x + sin(b) * w / 2, y + h / 2, z + cos(b) * w / 2), uv.carton); } f.dispose(); }
  /** People wait along the wall. dir: the side of the door they stand on, line: distance from the wall */
  function queueSpots(F, u, D, name, k) {
    const slots = [], line = k === 1 ? D + 1.35 : D + 1.9, step = .95, n = 7; if (k === 1) for (let i = 0; i < n; i++) slots.push(F.at(u + 1.9 + i * step, line)); else for (let i = 0; i < n; i++) slots.push(F.at(u + .55, line + 1.0 + i * step));
    const desk = k === 1 ? F.at(u + 1.0, line - .35) : F.at(u - .15, line - .1), face = k === 1 ? F.yaw + PI / 2 : F.yaw, staff = k === 1 ? F.at(u + .4, line - .35) : F.at(u - .15, line - .7);
    T.kiosk(desk[0], gr(...desk), desk[1], face, k === 1 ? '#b9562f' : '#6f7d63'); F.set(); block(desk[0], desk[1], .4, .4, face, gr(...desk), 1.1);
    const rail = k === 1 ? [[1.55, .62], [4.4, .62], [7.4, .62]] : [[1.15, 1.0], [1.15, 3.8], [1.15, 6.6]], c = k === 1 ? '#8f4225' : '#5b6852', pts = rail.map(([a, b]) => { const p = F.at(u + (k === 1 ? a + .2 : a), line + b); return [p[0], gr(...p), p[1]]; }); S.move(0, 0, 0); G.move(0, 0, 0); pts.forEach(p => { T.post(...p); block(p[0], p[2], .2, .2, 0, p[1], .95); }); for (let i = 0; i + 1 < pts.length; i++) T.belt(pts[i], pts[i + 1], c);
    const s = k === 1 ? F.at(u + 9.0, line - .2) : F.at(u + 1.9, line + 6.9); T.stand(s[0], gr(...s), s[1], F.yaw - .15, k === 1 ? 'standA' : 'standB'); F.set();
    const v = p => ({ x: p[0], z: p[1], y: gr(...p) }); out[name] = { slots: slots.map(v), desk: { ...v(desk), top: gr(...desk) + 1.08 }, staff: { ...v(staff), yaw: face }, door: v(F.at(u, D + .55)), inn: v(F.at(u, .1)), yaw: F.yaw, line: k === 1 ? F.yaw - PI / 2 : F.yaw + PI };
  }
  S.at(null); G.at(null); const cafe = out.cafe; delete out.cafe; return { S, G, solids, spots: out, seats, cafe };
}
const SAG = '#7d8a70';
