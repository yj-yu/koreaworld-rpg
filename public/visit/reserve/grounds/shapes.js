// Shapes of the reserve forces training site as plain arrays: runs in node too. One list of triangles for everything, so one draw call.
//   build(plan, { ground, tops }) -> { p, n, c, t, triangles, shade }   shade: triangles at the end that only the shadow map draws, plain boxes
//     ground(x, z): height, tops: { hall id: height of its roof on the map }
//   t (uv): 0 to 1 a cell of the picture (art.js), x = -1 plain colour, x = -2 siding whose joints follow y
import { FLOOR, FENCE_H, edge, parts, walls } from './plan.js';
import { CELL, PAGE } from './cells.js';
import { WRECK } from './wreck.js';

const lin = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const PLAIN = null, SIDING = 'siding', STEP = .2; // m between two joints of the siding
const { cos, sin, PI, min, max, abs, hypot } = Math;

function maker() {
  const p = [], n = [], c = [], t = [], tint = new Map(); let f = null; // f: frame [x, y, z, cos, sin]
  const col = h => tint.get(h) || tint.set(h, lin(h)).get(h);
  /** a point of the standing frame, with its normal and linear colour */
  const put = (q, N, k, u = -1, v = 0) => {
    if (f) { const [x, y, z] = q; q = [f[0] + x * f[3] + z * f[4], f[1] + y, f[2] - x * f[4] + z * f[3]]; N = [N[0] * f[3] + N[2] * f[4], N[1], -N[0] * f[4] + N[2] * f[3]]; }
    p.push(...q); n.push(...N); c.push(...k); t.push(u, v);
  };
  const M = {
    p, n, c, t, put,
    /** everything after this stands at x, y, z, turned by yaw. No arguments: world metres */
    at(x, y, z, yaw = 0) { f = x === undefined ? null : [x, y, z, cos(yaw), sin(yaw)]; return M; },
    /** a, b, c, d anticlockwise seen from outside, a and b at the bottom */
    quad(a, b, e, d, hex, skin = PLAIN) {
      const u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = hypot(...N) || 1, k = col(hex), Q = [a, b, e, d];
      N.forEach((v, i) => { N[i] = v / L; });
      let T;
      if (skin === SIDING) T = Q.map(q => [-2, q[1] / STEP]);
      else if (skin) { const [x, y, W, H] = CELL[skin], i = .6; const u0 = (x + i) / PAGE[0], u1 = (x + W - i) / PAGE[0], v0 = 1 - (y + H - i) / PAGE[1], v1 = 1 - (y + i) / PAGE[1]; T = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; } else T = Q.map(() => [-1, 0]);
      for (const i of [0, 1, 2, 0, 2, 3]) put(Q[i], N, k, ...T[i]);
      return M;
    },
    /** level rectangle seen from above (or below) */
    flat: (x0, z0, x1, z1, y, hex, down = false) => down ? M.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], hex) : M.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex),
    /** box by its corners. skin: the four sides, skip: letters of faces left out (n s w e t b) */
    box(x0, y0, z0, x1, y1, z1, hex, skin = PLAIN, skip = 'b') {
      const no = s => skip.includes(s);
      no('s') || M.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex, skin); no('n') || M.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex, skin);
      no('e') || M.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex, skin); no('w') || M.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex, skin);
      no('t') || M.flat(x0, z0, x1, z1, y1, hex); no('b') || M.flat(x0, z0, x1, z1, y0, hex, true); return M;
    },
    /** upright round thing: rings [[radius, y], ...] from the bottom, closed on top unless open */
    turn(x, z, rings, hex, sides = 10, open = false) {
      const k = col(hex), P = (r, y, i) => [x + r * cos(i / sides * 2 * PI), y, z - r * sin(i / sides * 2 * PI)];
      for (let j = 1; j < rings.length; j++) { const [r0, y0] = rings[j - 1], [r1, y1] = rings[j], L = hypot(y1 - y0, r0 - r1) || 1, a = (y1 - y0) / L, b = (r0 - r1) / L;
        for (let i = 0; i < sides; i++) { const N = q => [cos(q / sides * 2 * PI) * a, b, -sin(q / sides * 2 * PI) * a], A = [P(r0, y0, i), N(i)], B = [P(r0, y0, i + 1), N(i + 1)], C = [P(r1, y1, i + 1), N(i + 1)], D = [P(r1, y1, i), N(i)]; for (const [q, m] of r1 < 1e-3 ? [A, B, C] : r0 < 1e-3 ? [A, C, D] : [A, B, C, A, C, D]) put(q, m, k); } }
      const [r, y] = rings.at(-1); if (!open && r > 1e-3) for (let i = 1; i < sides - 1; i++) for (const q of [0, i, i + 1]) put(P(r, y, q), [0, 1, 0], k);
      return M;
    },
  };
  return M;
}

const GREY = 0x6f7478, TRIM = 0xb9bdc0, WHITE = 0xe9ebea, INNER = 0xc9cbc8, ASPHALT = 0x3b3d3f, PAVE = 0x8f908c, OLIVE = 0x4c5340, SAND = 0x8b7f63, CONCRETE = 0x9b9b96;
const noise = i => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

function town(M, plan) {
  const { town: T, houses, fence, cover } = plan, F = FLOOR, X = T.x1 - T.x, Z = T.z1 - T.z;
  M.at(T.x, T.level, T.z);
  // lanes and pavements
  M.flat(-X, -T.lane, X, T.lane, .03, ASPHALT); for (const s of [-1, 1]) {
    const [north, south] = T.ends || [-18.9, Z - .2], a = s < 0 ? north : T.lane, b = s < 0 ? -T.lane : south; M.flat(-T.side, a, T.side, b, .03, ASPHALT);
    for (const e of [-1, 1]) { const u0 = e < 0 ? -X : T.side, u1 = e < 0 ? -T.side : X, v0 = s < 0 ? -T.lane - T.walk : T.lane, v1 = v0 + T.walk, k = s < 0 ? v1 : v0; M.flat(u0, v0, u1, v1, .05, PAVE); M.flat(u0, k - .09, u1, k + .09, .065, 0xb4b4af); }
    for (const e of [-1, 1]) M.flat(e < 0 ? -X : T.side, s * (T.lane - .42) - .06, e < 0 ? -T.side : X, s * (T.lane - .42) + .06, .04, 0xd8d8d2);
  }
  for (let u = -X + 2; u < X - 2; u += 6) if (abs(u + 1.4) > T.side + 1.2) M.flat(u, -.07, u + 2.8, .07, .04, 0xc79a2b);
  for (const q of houses) {
    const w = F.wall, { u0, u1, v0, v1 } = q, top = q.floors * F.h, roof = top + .3;
    M.flat(u0, v0, u1, v1, .06, 0x77756e);
    for (const side of 'nswe') {
      for (const [a, b, lo, hi] of parts(q, side)) {
        const [x0, z0, x1, z1, out, inn] = side === 'n' ? [u0 + a, v0, u0 + b, v0 + w, 'n', 's'] : side === 's' ? [u0 + a, v1 - w, u0 + b, v1, 's', 'n'] : side === 'w' ? [u0, v0 + a, u0 + w, v0 + b, 'w', 'e'] : [u1 - w, v0 + a, u1, v0 + b, 'e', 'w'];
        const rest = [...'nswe'].filter(s => s !== out && s !== inn).join('');
        M.box(x0, lo, z0, x1, hi, z1, q.tone, SIDING, rest + inn + 'tb');
        M.box(x0, lo, z0, x1, hi, z1, INNER, PLAIN, out + (lo ? '' : 'b') + (hi < F.h ? '' : 't'));
      }
      // white frames round the openings
      for (const [kind, mid, wide] of q.open[side] || []) {
        const lo = kind === 'door' ? 0 : F.sill, a = mid - wide / 2, b = mid + wide / 2, d = .05, g = .06, along = side === 'n' || side === 's';
        const bar = (s0, y0, s1, y1) => along ? M.box(u0 + s0, y0, side === 'n' ? v0 - d : v1 - .02, u0 + s1, y1, side === 'n' ? v0 + .02 : v1 + d, WHITE, PLAIN, side === 'n' ? 'sb' : 'nb') : M.box(side === 'w' ? u0 - d : u1 - .02, y0, v0 + s0, side === 'w' ? u0 + .02 : u1 + d, y1, v0 + s1, WHITE, PLAIN, side === 'w' ? 'eb' : 'wb');
        bar(a - g, lo, a, F.head + g); bar(b, lo, b + g, F.head + g); bar(a, F.head, b, F.head + g); if (kind === 'window') bar(a - g, lo - g, b + g, lo);
      }
      // closed windows upstairs
      if (q.floors > 1) { const along = side === 'n' || side === 's', L = along ? u1 - u0 : v1 - v0; for (const s of [.27, .73]) { const a = L * s - .75, b = a + 1.5, y0 = F.h + .85, y1 = F.h + 2.05, d = .03; if (side === 's') M.quad([u0 + a, y0, v1 + d], [u0 + b, y0, v1 + d], [u0 + b, y1, v1 + d], [u0 + a, y1, v1 + d], 0xffffff, 'slider'); else if (side === 'n') M.quad([u0 + b, y0, v0 - d], [u0 + a, y0, v0 - d], [u0 + a, y1, v0 - d], [u0 + b, y1, v0 - d], 0xffffff, 'slider'); else if (side === 'e') M.quad([u1 + d, y0, v0 + b], [u1 + d, y0, v0 + a], [u1 + d, y1, v0 + a], [u1 + d, y1, v0 + b], 0xffffff, 'slider'); else M.quad([u0 - d, y0, v0 + a], [u0 - d, y0, v0 + b], [u0 - d, y1, v0 + b], [u0 - d, y1, v0 + a], 0xffffff, 'slider'); } }
    }
    M.flat(u0 + w, v0 + w, u1 - w, v1 - w, F.h - .02, 0xf6f6f2, true);
    M.box(u0, F.h, v0, u1, roof, v1, q.tone, SIDING); M.box(u0 - .06, roof - .14, v0 - .06, u1 + .06, roof + .03, v1 + .06, TRIM);
    for (const x of [u0, u1]) for (const z of [v0, v1]) M.box(x - .06, 0, z - .06, x + .06, roof, z + .06, TRIM, PLAIN, 'tb');
    // the sign over the front
    const m = (u0 + u1) / 2, s = q.front === 's', z = s ? v1 : v0, d = s ? .14 : -.14, h = min(1.9, (u1 - u0) / 2 - .5), y0 = 2.28, y1 = y0 + h / 2;
    M.box(m - h, y0, min(z, z + d), m + h, y1, max(z, z + d), 0x3a3d40, PLAIN, s ? 's' : 'n');
    s ? M.quad([m - h, y0, z + d], [m + h, y0, z + d], [m + h, y1, z + d], [m - h, y1, z + d], 0xffffff, 'sign' + q.ink) : M.quad([m + h, y0, z + d], [m - h, y0, z + d], [m - h, y1, z + d], [m + h, y1, z + d], 0xffffff, 'sign' + q.ink);
  }
  for (const [a, b, c, d] of fence) {
    const L = hypot(c - a, d - b), n = Math.round(L / 4), e = a === c; M.box(min(a, c) - .03, .08, min(b, d) - .03, max(a, c) + .03, FENCE_H, max(b, d) + .03, GREY, SIDING);
    for (let i = 0; i <= n; i++) { const x = a + (c - a) * i / n, z = b + (d - b) * i / n; M.box(x - (e ? .06 : .04), 0, z - (e ? .04 : .06), x + (e ? .06 : .04), FENCE_H + .06, z + (e ? .04 : .06), TRIM); }
  }
  let seed = 1; const wreck = readWreck();
  for (const q of cover) {
    M.at(q.x, T.level, q.z, q.r); const { w, d, h } = q; seed += 7;
    if (q.k === 'bags') for (let j = 0; j < 5; j++) { const half = j % 2, n = half ? 3 : 4, L = w / 4, y = j * h / 5; for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5 + half / 2) * L, k = noise(seed + j * 9 + i), a = L * .5, b = d / 2 - j * .025 + (k - .5) * .05, g = [0x857a5e, 0x8f8468, 0x7b7258][k * 3 | 0]; pillow(M, x, y, a, b, h / 5 + .015, g, j > 3); } }
    else if (q.k === 'block') { const s = [[-d / 2, 0], [-d / 2, .16], [-.13, .42], [-.09, h], [.09, h], [.13, .42], [d / 2, .16], [d / 2, 0]]; for (let i = 1; i < s.length; i++) M.quad([-w / 2, s[i - 1][1], s[i - 1][0]], [-w / 2, s[i][1], s[i][0]], [w / 2, s[i][1], s[i][0]], [w / 2, s[i - 1][1], s[i - 1][0]], i % 2 ? CONCRETE : 0xa3a39e); for (const e of [-1, 1]) for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) { const A = s[a], B = s[b], x = e * w / 2; e > 0 ? M.quad([x, A[1], -A[0]], [x, A[1], A[0]], [x, B[1], B[0]], [x, B[1], -B[0]], CONCRETE) : M.quad([x, A[1], A[0]], [x, A[1], -A[0]], [x, B[1], -B[0]], [x, B[1], B[0]], CONCRETE); } }
    else if (q.k === 'drum') M.turn(0, 0, [[.29, 0], [.29, h * .32], [.31, h * .35], [.29, h * .38], [.29, h]], 0x5f3b2c);
    else if (q.k === 'tyres') for (let i = 0; i < 5; i++) { const y = i * h / 5, g = h / 5, x = (noise(seed + i) - .5) * .06; M.turn(x, 0, [[.3, y], [.43, y + g * .2], [.43, y + g * .8], [.3, y + g * .98]], [0x232425, 0x2c2d2d][i % 2], 10, i < 4); }
    else if (q.k === 'crate') { M.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, 0x8a6c45); for (const s of [-1, 1]) for (const y of [.02, h - .14]) { M.box(-w / 2 - .02, y, s * d / 2 - .02, w / 2 + .02, y + .12, s * d / 2 + .02, 0x6f5535); M.box(s * w / 2 - .02, y, -d / 2 - .02, s * w / 2 + .02, y + .12, d / 2 + .02, 0x6f5535); } }
    else if (q.k === 'desk') { M.box(-w / 2, h - .05, -d / 2, w / 2, h, d / 2, 0x9c8560, PLAIN, ''); M.box(-w / 2 + .05, 0, -d / 2 + .05, w / 2 - .05, h - .05, d / 2 - .05, 0x84705a, PLAIN, 'tb'); }
    else if (q.k === 'car') for (const i of wreck.idx) { const P = wreck.pos, N = wreck.nor, C = wreck.col; M.put([P[i * 3] / 1000, P[i * 3 + 1] / 1000, P[i * 3 + 2] / 1000], [N[i * 3] / 127, N[i * 3 + 1] / 127, N[i * 3 + 2] / 127], [(C[i * 3] / 255) ** 2, (C[i * 3 + 1] / 255) ** 2, (C[i * 3 + 2] / 255) ** 2]); }
  }
  // awning where the laser gear is handed out
  const D = T.desk; M.at(D.x, T.level, D.z, D.yaw);
  for (const x of [-2.9, 2.9]) for (const z of [-3.4, .5]) M.box(x - .04, 0, z - .04, x + .04, 2.45, z + .04, 0x8d9194);
  { const e = [[-3.1, .7], [3.1, .7], [3.1, -3.6], [-3.1, -3.6]], a = [-1.6, 3.35, -1.45], b = [1.6, 3.35, -1.45], y = 2.45, P = e.map(([x, z]) => [x, y, z]); M.quad(P[0], P[1], b, a, OLIVE); M.quad(P[2], P[3], a, b, OLIVE); M.quad(P[1], P[2], b, b, OLIVE); M.quad(P[3], P[0], a, a, OLIVE); M.flat(-3.1, -3.6, 3.1, .7, 2.44, 0x3f4536, true); for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; M.quad([p[0], y - .28, p[2]], [q[0], y - .28, q[2]], q, p, OLIVE); } }
  M.box(-2.1, .74, -.95, 2.1, .8, -.15, 0x9a9d9b, PLAIN, ''); for (const x of [-1.95, 1.95]) M.box(x - .03, 0, -.85, x + .03, .74, -.25, 0x6c7072);
  for (let i = 0; i < 6; i++) M.box(-1.85 + i * .64, .8, -.72, -1.45 + i * .64, 1, -.36, [0x4b5140, 0x3d4337][i % 2]);
  for (let i = 0; i < 4; i++) M.box(-2.4 + i * 1.25, 0, -3.1, -1.4 + i * 1.25, .7, -2.4, 0x515845);
  // name board at the way in
  const W = T.board || { x: T.x0 - .02, z: T.z - 7.2, yaw: -PI / 2 }; M.at(W.x, T.level, W.z, W.yaw); for (const x of [-1.5, 1.5]) M.box(x - .05, 0, -.05, x + .05, 2.9, .05, TRIM);
  M.box(-1.7, 1.95, -.05, 1.7, 2.8, .05, 0x3a3d40, PLAIN, 's'); M.quad([-1.7, 1.95, .055], [1.7, 1.95, .055], [1.7, 2.8, .055], [-1.7, 2.8, .055], 0xffffff, 'town');
  // two concrete poles with a wire bracket
  for (const [x, z] of plan.poles?.at || []) { M.at(T.x + x, T.level, T.z + z); M.turn(0, 0, [[plan.poles.r, 0], [.1, plan.poles.h]], 0xa09f99, 8); M.box(-.9, 7.7, -.05, .9, 7.82, .05, 0x7c8083, PLAIN, ''); }
}
/** a filled sack: two bands of faces with rounded shading */
function pillow(M, x, y, a, b, h, hex, top) {
  const ring = (k, Y) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => { const N = [i * .55, (Y - .45) * 1.5, j * .8], L = hypot(...N); return [[x + i * a * k, y + h * Y, j * b * k], N.map(v => v / L)]; });
  const lo = ring(.84, 0), md = ring(1, .45), hi = ring(.84, 1), k = lin(hex), face = q => { for (const i of [0, 1, 2, 0, 2, 3]) M.put(...q[i], k); };
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face([lo[i], lo[j], md[j], md[i]]); face([md[i], md[j], hi[j], hi[i]]); }
  if (top) face(hi);
}
let wreckRead = null;
function readWreck() {
  const raw = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
  return wreckRead ||= { pos: raw(WRECK.pos, Int16Array), nor: raw(WRECK.nor, Int8Array), col: raw(WRECK.col, Uint8Array), idx: raw(WRECK.idx, Uint16Array) };
}

function halls(M, plan, { ground, tops }) {
  M.at();
  for (const h of plan.halls) {
    const n = h.pts.length / 2, level = []; for (let i = 0; i < n; i++) level.push(ground(h.pts[i * 2], h.pts[i * 2 + 1]));
    const land = (q, s, o = 1.5) => ground(q.ax + q.ux * s + q.nx * o, q.az + q.uz * s + q.nz * o), q0 = edge(h.pts, h.e), door = [h.s, ...(h.id === 'reception' ? [.24] : [])], dy = land(q0, q0.L * h.s), base = min(...level) - .4, top = (tops?.[h.id] ?? max(...level) + h.h) + .02, high = (top - dy) / h.floors, off = .14, side = h.id === 'range';
    if (h.own) { const X = h.pts.filter((_, i) => !(i & 1)), Y = h.pts.filter((_, i) => i & 1); M.flat(min(...X), min(...Y), max(...X), max(...Y), top, 0x8d9190); } // a roof of its own
    for (let i = 0; i < n; i++) {
      const q = edge(h.pts, i), P = (s, y, o = off) => [q.ax + q.ux * s + q.nx * o, y, q.az + q.uz * s + q.nz * o], face = (s0, s1, y0, y1, hex, skin, o) => q.nx * q.uz - q.nz * q.ux > 0 ? M.quad(P(s1, y0, o), P(s0, y0, o), P(s0, y1, o), P(s1, y1, o), hex, skin) : M.quad(P(s0, y0, o), P(s1, y0, o), P(s1, y1, o), P(s0, y1, o), hex, skin);
      face(-off, q.L + off, base, top, h.tone, side ? SIDING : PLAIN); face(-off - .03, q.L + off + .03, base, dy + .55, h.band, PLAIN, off + .03); face(-off - .03, q.L + off + .03, top - .45, top + .05, h.band, PLAIN, off + .03);
      const bays = Math.floor((q.L - .6) / 3.2), gap = q.L / bays;
      if (bays > 0) for (let b = 0; b < bays; b++) for (let k = 0; k < h.floors; k++) {
        const m = (b + .5) * gap; if (i === h.e && !k && door.some(s => abs(m - q.L * s) < 3.4)) continue;
        const y = side ? top - 2.6 : dy + k * high + high * .28, tall = side ? 1.1 : min(1.7, high * .48), wide = side ? 1.1 : 1.05; if (y < max(land(q, m - wide, .3), land(q, m + wide, .3)) + .15) continue; face(m - wide, m + wide, y, y + tall, 0xffffff, 'pane', off + .05);
      }
      if (i === h.e) for (const s of door) {
        const m = q.L * s, shut = h.id === 'range' || h.id === 'screen', cell = shut ? 'shut' : 'glass', name = s === h.s ? h.id : 'cpr', dy = land(q, m);
        face(m - 1.5, m + 1.5, dy, dy + 2.5, 0xffffff, cell, off + .06);
        M.at(q.ax + q.ux * m + q.nx * off, dy, q.az + q.uz * m + q.nz * off, Math.atan2(q.nx, q.nz)); M.box(-2.2, 2.7, 0, 2.2, 2.92, 2.1, 0xdadcda, PLAIN, 'n'); for (const x of [-2, 2]) M.box(x - .06, -.3, 1.88, x + .06, 2.7, 2, 0x8b9092); M.box(-2.2, -.35, .06, 2.2, .03, 1.1, 0x9b9b96);
        M.box(-1.7, 2.62, 2.1, 1.7, 3.47, 2.2, 0x3a3d40, PLAIN, 's'); M.quad([-1.7, 2.62, 2.2], [1.7, 2.62, 2.2], [1.7, 3.47, 2.2], [-1.7, 3.47, 2.2], 0xffffff, name); M.at();
      }
    }
  }
}

function yard(M, plan, { ground }) {
  // the way in: two pillars, a gate slid open, a booth, fence to both sides
  const G = plan.gate, yaw = Math.atan2(-G.uz, G.ux), on = s => [G.x + G.ux * s, G.z + G.uz * s];
  for (const s of [-1, 1]) {
    const [x, z] = on(s * (G.half + .45)), y = ground(x, z); M.at(x, y, z, yaw); M.box(-.45, -.4, -.45, .45, 2.5, .45, 0xb5ada0); M.box(-.52, 2.5, -.52, .52, 2.66, .52, 0x8f897e);
    const L = G.wings[s < 0 ? 0 : 1], n = Math.round(L / 2);
    for (let i = 0; i < n; i++) { const a = G.half + .9 + i * L / n, [px, pz] = on(s * (a + L / n / 2)), w = L / n / 2, g = ground(px, pz); M.at(px, g, pz, yaw); M.box(-w, -.5, -.1, w, .7, .1, 0xaaa79e); M.box(-w - .03, .7, -.04, -w + .03, 2.1, .04, 0x5f6b62); for (const h of [.82, 1.98]) M.box(-w, h, -.02, w, h + .05, .02, 0x5f6b62, PLAIN, ''); for (let k = 1; k < 6; k++) M.box(-w + k * w / 3 - .015, .82, -.015, -w + k * w / 3 + .015, 1.98, .015, 0x5f6b62, PLAIN, 'tb'); }
  }
  { const [x, z] = on(-(G.half + 3.6)), y = ground(x, z); M.at(x, y, z, yaw); const i = -.2; M.box(-2, .85, i - .04, 2, 1.85, i + .04, 0x34463b, PLAIN, ''); for (const s of [1, -1]) M.quad([-1.95 * s, .88, i + s * .05], [1.95 * s, .88, i + s * .05], [1.95 * s, 1.82, i + s * .05], [-1.95 * s, 1.82, i + s * .05], 0xffffff, 'site'); }
  { const [x, z] = on(G.half + 2.6), X = x - G.uz * 2.4, Z = z + G.ux * 2.4, y = ground(X, Z); M.at(X, y, Z, yaw); M.box(-1.3, -.3, -1.2, 1.3, 2.5, 1.2, 0xc7c8c2, SIDING); M.box(-1.5, 2.5, -1.4, 1.5, 2.66, 1.4, 0x5d6f63, PLAIN, ''); for (const s of [1, -1]) M.quad([-1 * s, 1, s * 1.22], [s, 1, s * 1.22], [s, 2, s * 1.22], [-s, 2, s * 1.22], 0xffffff, 'slider'); M.quad([-1.32, 1, -.9], [-1.32, 1, .9], [-1.32, 2, .9], [-1.32, 2, -.9], 0xffffff, 'slider'); }
  // drill ground: a low stand under a roof, the flag
  const S = plan.stand; if (S) { const y = ground(S.x, S.z); M.at(S.x, y, S.z, S.yaw); M.box(-3, -.4, -1.5, 3, .6, 1.5, 0xa9a79f); for (const [h, d] of [[.2, 2.2], [.4, 1.85]]) M.box(-.9, -.3, 1.5, .9, h, d, 0x9a988f); for (const x of [-2.8, 2.8]) for (const z of [-1.3, 1.3]) M.box(x - .06, .6, z - .06, x + .06, 3.2, z + .06, 0xd5d7d4); M.box(-3.3, 3.2, -1.8, 3.3, 3.42, 1.8, 0x5d6f63, PLAIN, ''); M.box(-.35, .6, .5, .35, 1.65, .95, 0x7b6245);
    M.turn(5.2, 0, [[.09, -.2], [.05, 9]], 0xd9dcdd, 8); M.turn(5.2, 0, [[.001, 9], [.11, 9.08], [.001, 9.2]], 0xd2b45a, 8); for (const s of [1, -1]) M.quad([s > 0 ? 5.26 : 7.06, 7.7, s * .01], [s > 0 ? 7.06 : 5.26, 7.7, s * .01], [s > 0 ? 7.06 : 5.26, 8.9, s * .01], [s > 0 ? 5.26 : 7.06, 8.9, s * .01], 0xffffff, 'flag'); }
}

export function build(plan, given) {
  const M = maker();
  town(M, plan); halls(M, plan, given); yard(M, plan, given);
  const triangles = M.p.length / 9; M.at();
  for (const { pts: q, low, top } of walls(plan)) { const P = (i, y) => [q[i * 2], y, q[i * 2 + 1]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; M.quad(P(j, low), P(i, low), P(i, top), P(j, top), 0); } M.quad(P(3, top), P(2, top), P(1, top), P(0, top), 0); }
  return { p: M.p, n: M.n, c: M.c, t: M.t, triangles, shade: M.p.length / 9 - triangles };
}
