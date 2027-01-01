// Shapes of Naksan Park, the way along the Seoul City Wall and Ihwa mural village: two meshes with one drawn picture sheet (scripts/textures/bake-naksan.py).
//   What is seen in road view of July 2026 (stairs and square: April 2015; Kakao Map, looked at only): the low wall of blocks with the strip of ivy and its half buried globe lamps,
//   the ochre walkway with granite kerbs and a black railing, brick path in the south, kerb and shelters inside, the hall with the white swept roof, tent stage and cafe of the square,
//   stone walls, painted stairs and murals of the village. Estimates: every size, which stairs carry which picture, the kind of roof of each house, the park's upper court.
import { CELLS } from './naksan-cells.js';
import { WALL, GATE, LANE, SQUARE, PICTURES, STONES, ROOFS, STAIRS } from './naksan-line.js';

const { sin, cos, PI, hypot, max, min, abs, atan2, floor, ceil, round } = Math, W = 2048, H = 1664, GLOW = [-3, -3, -3, -3];
const uvOf = ([x, y, w, h]) => [(x + .7) / W, (y + h - .7) / H, (x + w - .7) / W, (y + .7) / H];
export const UV = Object.fromEntries(Object.entries(CELLS).map(([k, c]) => [k, uvOf(c)]));
const DARK = 0x24262a, IRON = 0x3a3d40, GRAN = 0xb9b6ae, PALE = 0xd2d0c8, WOOD = 0x7a5232, WHITE = 0xe9e9e4, YELLOW = 0xe8b22c, BRONZE = 0x5b4636;
// Naksan Exhibition Hall. Fit the long and short axes of OSM way
// 608632437. Roof overhang and all facade dimensions are estimates.
export const HALL = { x: 2567.58, z: -1542.79, yaw: atan2(-11.4, 13.1), w: 17.3, d: 9.5, front: 2.55 };
export const END = WALL.at(-1)[0], noise = (a, b = 0) => { const s = sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - floor(s); };
/** The wall at a metre from the north: x, z, direction, and the heights beside it */
export function row(s) {
  s = max(0, min(END, s)); const i = min(WALL.length - 2, floor(s / 4)), a = WALL[i], b = WALL[i + 1], t = (s - a[0]) / (b[0] - a[0]), v = k => a[k] + (b[k] - a[k]) * t, L = hypot(v(3), v(4));
  return { s, x: v(1), z: v(2), ux: v(3) / L, uz: v(4) / L, way: v(5), edge: v(6), top: v(7), low: v(8), foot: v(9), bed: v(10), lane: a[11] && b[11] ? v(11) : 0 };
}
export const beside = (s, d) => { const r = row(s); return [r.x + r.uz * d, r.z - r.ux * d, r]; };

/** Four-cornered faces with a picture of the sheet, gathered by tint */
function faces() {
  const by = new Map();
  const api = {
    /** a b c d: corners from below left, round to above left, seen from the front. part: share of the cell [u, v] */
    q(cell, hex, a, b, c, d, part = [1, 1]) {
      let g = by.get(hex); if (!g) by.set(hex, g = { p: [], n: [], u: [] }); const [u0, v0, u1, v1] = cell ? UV[cell] : [-1, -1, -1, -1], U = u0 + (u1 - u0) * part[0], V = v0 + (v1 - v0) * part[1];
      const ax = c[0] - a[0], ay = c[1] - a[1], az = c[2] - a[2], bx = d[0] - b[0], by_ = d[1] - b[1], bz = d[2] - b[2]; let nx = ay * bz - az * by_, ny = az * bx - ax * bz, nz = ax * by_ - ay * bx; const L = hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
      for (const [P, u, v] of [[a, u0, v0], [b, U, v0], [c, U, V], [a, u0, v0], [c, U, V], [d, u0, V]]) { g.p.push(...P); g.n.push(nx, ny, nz); g.u.push(u, v); } return api;
    },
    /** upright face from x0,z0 to x1,z1 (left to right seen from the front), tiled every w x h metres */
    wall(cell, hex, x0, z0, x1, z1, y0, y1, w, h, y0b = y0, y1b = y1) {
      const L = hypot(x1 - x0, z1 - z0), n = max(1, round(L / w)), m = max(1, ceil((max(y1 - y0, y1b - y0b)) / h - .05));
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const P = (k, e) => { const t = k / n, lo = y0 + (y0b - y0) * t, hi = y1 + (y1b - y1) * t, y = min(hi, lo + e * h); return [x0 + (x1 - x0) * t, e === m ? hi : y, z0 + (z1 - z0) * t]; }; api.q(cell, hex, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [1, min(1, max(.05, (max(y1 - y0, y1b - y0b) - j * h) / h))]); } return api;
    },
    /** level face over a polygon, tiled every t metres. y: a number or a height for each point */
    floor(cell, hex, poly, y, t) {
      const X = poly.map(p => p[0]), Z = poly.map(p => p[1]), Y = typeof y === 'function' ? y : () => y;
      for (let x = floor(min(...X) / t) * t; x < max(...X); x += t) for (let z = floor(min(...Z) / t) * t; z < max(...Z); z += t) {
        let P = poly; for (const [ax, k, sg] of [[0, x, 1], [0, x + t, -1], [1, z, 1], [1, z + t, -1]]) { const o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = (p[ax] - k) * sg, b = (q[ax] - k) * sg; if (a >= 0) o.push(p); if (a * b < 0) { const u = a / (a - b); o.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); } }); P = o; if (!P.length) break; }
        if (P.length < 3) continue; let g = by.get(hex); if (!g) by.set(hex, g = { p: [], n: [], u: [] }); const [u0, v0, u1, v1] = UV[cell]; let a2 = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a2 += p[0] * q[1] - q[0] * p[1]; });
        for (let i = 1; i + 1 < P.length; i++) for (const p of a2 > 0 ? [P[0], P[i + 1], P[i]] : [P[0], P[i], P[i + 1]]) { g.p.push(p[0], Y(...p), p[1]); g.n.push(0, 1, 0); g.u.push(u0 + (u1 - u0) * (p[0] - x) / t, v0 + (v1 - v0) * (p[1] - z) / t); }
      } return api;
    },
    into(s, THREE) { s.at(0, 0, 0); for (const [hex, g] of by) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.p), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(g.n), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.u), 2)); s.add(geo, hex, 0, 0, 0, { uv: [0, 0, 1, 1] }); } },
  };
  return api;
}

// Only the sun draws the silhouettes of the plaza roofs. Keep them
// with the static batch so a camera turn never retires them, and
// dropping that batch also disposes the shadow geometry and material.
function plazaShade(THREE, parent, faces) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(faces, 3));
  const o = parent.position;
  g.translate(-o.x, -o.y, -o.z);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide, colorWrite: false, depthWrite: false,
  }));
  mesh.name = 'naksan-plaza-shadow';
  mesh.layers.set(29);
  mesh.layers.enable(28);
  mesh.castShadow = true;
  mesh.raycast = () => {};
  mesh.userData.still = mesh.userData.farShadow = true;
  parent.add(mesh);
}

/** Everything as { along, village, lamps, solids }: two meshes, places of lamps, things to bump into. winter: brown ivy. A generator: the caller spreads the work over frames */
export function* build(K, sheet, { winter = false } = {}) {
  const { THREE } = K, gy = (x, z) => K.G().heightAt(x, z), solids = [], lamps = [], ramps = [];
  const ball = (r, a = 10, b = 6) => new THREE.SphereGeometry(r, a, b), solid = (pts, top) => { const X = pts.map(p => p[0]), Z = pts.map(p => p[1]); solids.push({ pts: new Float32Array(pts.flat()), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top, visit: 1 }); };
  /** corners of a box standing at x, z */
  const foot = (x, z, w, d, yaw) => { const c = cos(yaw), s = sin(yaw); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2 * c + b * d / 2 * s, z - a * w / 2 * s + b * d / 2 * c]); };
  const s = K.shapes(), F = faces(), IVY = winter ? 0xc9a56a : 0xffffff;

  // ---- outside the wall
  const ivy = (p, q) => { strip('ivy', IVY, p, q, 3, r => [r.edge + .42, r.bed + .06], r => [(r.edge + .5) * .5, (r.foot + r.bed) / 2 + .1]); strip('ivy', IVY, p, q, 3, r => [(r.edge + .5) * .5, (r.foot + r.bed) / 2 + .1], r => [.35, r.foot + .12]); };
  // the brick path lies on the highest ground across it, so that the map's own path stays below
  const high = new Map(), rise = i => { let v = high.get(i); if (v === undefined) { v = 0; const r = row(i * 1.5); for (let e = -1.3; e < 1.4; e += .26) v = max(v, min(.45, gy(r.x + r.uz * (r.way + e), r.z - r.ux * (r.way + e)) - r.low)); high.set(i, v); } return v; };
  const lie = r => { const i = round(r.s / 1.5); return r.low + .13 + max(rise(i), (rise(i - 1) + rise(i + 1)) / 2); };
  const strip = (cell, hex, s0, s1, t, A, B, part) => { if (t < 0) { back(cell, hex, s1, s0, A, B); return; } for (let a = s0; a < s1 - .01; a += t) { const b = min(s1, a + t), p = (k, f) => { const r = row(k), [d, y] = f(r); return [r.x + r.uz * d, y, r.z - r.ux * d]; }; F.q(cell, hex, p(b, A), p(a, A), p(a, B), p(b, B), part || [(b - a) / t, 1]); } };          // A: lower or outer edge, B: upper or inner edge
  const back = (cell, hex, a, b, A, B) => { const p = (k, f) => { const r = row(k), [d, y] = f(r); return [r.x + r.uz * d, y, r.z - r.ux * d]; }; F.q(cell, hex, p(a, A), p(b, A), p(b, B), p(a, B)); };          // looks towards the wall
  const boulders = [[24, 60], [96, 140], [322, 372]], rough = a => boulders.some(([p, q]) => a >= p && a < q), gate = a => a > GATE - 1.7 && a < GATE + 1.7;
  for (let a = 4; a < END - 14; a += 3) {
    const b = min(a + 3, END - 14), mid = (a + b) / 2, lane = mid < LANE, near = abs(mid - GATE) < 3.2, parts = near ? [[a, GATE - 1.5], [GATE + 1.5, b]].filter(([p, q]) => q > p + .1 && !(p < GATE - 1.5 && q > GATE + 1.5)) : [[a, b]];
    for (const [p, q] of parts) {
      if (lane || near) ivy(p, q); const face = r => r.edge + .74, cap = r => r.bed + .16, stone = rough(mid) || !lane, hi = lane ? cap : r => min(r.bed + .12, r.low + .5);
      // ivy (lawn) up to the foot of the stone, two rows
      strip(stone ? 'boulder' : 'block', 0xffffff, p, q, 3, r => [face(r), r.low - .12], r => [face(r) - (stone ? .1 : 0), hi(r)]);
      if (!stone) { strip(null, PALE, p, q, 3, r => [face(r) + .04, cap(r)], r => [face(r) + .04, cap(r) + .1]); strip(null, PALE, p, q, 3, r => [face(r) + .04, cap(r) + .1], r => [r.edge + .36, cap(r) + .1]); } else strip('ivy', IVY, p, q, 3, r => [face(r) - .1, hi(r)], r => [r.edge + .3, r.bed + .09]);
    }
    if (lane) {
      strip('concrete', 0x5d5e61, a, b, 3, r => [r.way + 2.62, r.low + .15], r => [r.way, r.low + .165]); strip('concrete', 0x5d5e61, a, b, 3, r => [r.way, r.low + .165], r => [r.edge + .74, r.low + .15]); for (const e of [[-2.42, .1], [-2.22, .1], [2.12, .1], [2.32, .1]]) strip(null, YELLOW, a, b, 3, r => [r.way + e[0] + e[1], r.low + .175], r => [r.way + e[0], r.low + .175]);
      strip(null, GRAN, b, a, -3, r => [r.way + 2.6, r.low - .05], r => [r.way + 2.6, r.low + .27]);
      kerb(a, b, 2.6, .18, .27); strip('ochre', 0xffffff, a, b, 3, r => [r.way + 5.1, r.low + .25], r => [r.way + 2.78, r.low + .26]); kerb(a, b, 5.1, .3, .29);
      strip('concrete', 0xffffff, a, b, 3, r => [r.way + 5.4, r.low - 1.6], r => [r.way + 5.4, r.low + .29]);
      // railing: two bars and thin uprights
      const R = 5.27, P = (k, y) => { const [x, z, r] = beside(k, row(k).way + R); return [x, r.low + .29 + y, z]; }; bar(P(a, .98), P(b, .98), .045, DARK); bar(P(a, .12), P(b, .12), .03, DARK);
      for (let k = a; k < b; k += .16) { const p = P(k, .12), r = row(k), t = .008; F.q(null, DARK, [p[0] - r.ux * t, p[1], p[2] - r.uz * t], [p[0] + r.ux * t, p[1], p[2] + r.uz * t], [p[0] + r.ux * t, p[1] + .86, p[2] + r.uz * t], [p[0] - r.ux * t, p[1] + .86, p[2] - r.uz * t]).q(null, DARK, [p[0] + r.ux * t, p[1], p[2] + r.uz * t], [p[0] - r.ux * t, p[1], p[2] - r.uz * t], [p[0] - r.ux * t, p[1] + .86, p[2] - r.uz * t], [p[0] + r.ux * t, p[1] + .86, p[2] + r.uz * t]); }
      { const p = P(a, 0), r = row(a); s.at(p[0], p[1], p[2], atan2(r.uz, -r.ux)).box(DARK, 0, 0, 0, .06, 1.02, .05); const q = P(b, 0); solid([[p[0], p[2]], [q[0], q[2]], [q[0] + .1 * r.uz, q[2] - .1 * r.ux], [p[0] + .1 * r.uz, p[2] - .1 * r.ux]], p[1] + 1); }
    } else {
      strip('brick', 0xffffff, a, b, 1.5, r => [r.way + 1.3, lie(r) + .0], r => [r.way, lie(r) + .015]); strip('brick', 0xffffff, a, b, 1.5, r => [r.way, lie(r) + .015], r => [r.way - 1.3, lie(r) + .0]);
      for (const e of [-1.42, 1.3]) { const T = r => [r.way + e + .12, lie(r) + .035]; strip(null, GRAN, a, b, 1.5, T, r => [r.way + e, lie(r) + .035]); strip(null, GRAN, a, b, 1.5, r => [r.way + e + .12, r.low - .1], T); }
    }
    if (a % 60 < 3) yield;
  }
  function kerb(a, b, d, w, h) { strip(null, GRAN, a, b, 3, r => [r.way + d + w, r.low + h], r => [r.way + d, r.low + h]); if (a % 6 < 3) strip(null, 0x8b8982, a, a + .03, 1, r => [r.way + d + w, r.low + h + .004], r => [r.way + d, r.low + h + .004]); }
  function bar(p, q, t, hex) { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = hypot(dx, dy, dz), l = hypot(dx, dz); s.at(0, 0, 0).add(new THREE.BoxGeometry(t, t, L), hex, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, { ry: atan2(dx, dz), rx: -atan2(dy, l) }); }
  // globe lamps, half sunk in the ivy, every 8 m in two loose rows
  for (let k = 8; k < LANE; k += 8) { if (gate(k)) continue; const f = .3 + .45 * noise(k), r = row(k), d = .5 + (r.edge - .5) * f, [x, z] = beside(k, d), y = r.foot + (r.bed - r.foot) * f + .16; s.at(x, y, z).add(new THREE.SphereGeometry(.21, 9, 5, 0, PI * 2, 0, PI * .55), 0xf2efe6, 0, 0, 0, { uv: GLOW }); lamps.push([x, y, z, 2.6, .5]); }
  // walkway lamps: a dark post with a flat head; from the brick path on, old-fashioned ones
  for (let k = 18; k < END - 20; k += k < LANE ? 27 : 22) {
    if (gate(k)) continue; const r = row(k), lane = k < LANE, d = lane ? r.way + 4.8 : r.way + 1.75, [x, z] = beside(k, d), y = r.low + (lane ? .26 : 0), yaw = atan2(-r.uz, r.ux);          // looks to the wall
    s.at(x, y, z, yaw);
    if (lane) s.box(IRON, 0, 0, 0, .13, 4.3, .13).box(IRON, 0, 4.22, .35, .2, .09, .85).box(0xfff1d6, 0, 4.205, .4, .14, .015, .6, { uv: GLOW });
    else s.post(DARK, 0, 0, 0, .15, .1, .5, 8).post(DARK, 0, .5, 0, .055, .045, 2.7, 8).post(DARK, 0, 3.2, 0, .05, .14, .1, 6).post(0xfff0cf, 0, 3.3, 0, .1, .17, .42, 6, { uv: GLOW }).post(DARK, 0, 3.72, 0, .24, .03, .2, 6).post(DARK, 0, 3.92, 0, .02, .01, .14, 5);
    lamps.push([x + sin(yaw) * .4, y, z + cos(yaw) * .4, lane ? 7 : 5.5, 1]); solid(foot(x, z, .16, .16, yaw), y + 4);
  }
  yield;
  { // the small gate: lintel, side stones and steps down to the road
    const r = row(GATE), yaw = atan2(r.uz, -r.ux); s.at(r.x, r.foot - .1, r.z, yaw); for (const e of [-1, 1]) s.box(0x9b968a, e * 1.22, 0, 0, .34, 2.5, 1.9).box(0x8d887d, e * 1.24, 0, .98, .5, 2.42, .12); s.box(0xa39e92, 0, 2.3, 0, 3, .5, 2.0).box(0x8a857a, 0, 2.8, 0, 2.7, .24, 1.7);
    // slabs over the bank, then nine steps down to the walkway between low cheeks of stone
    const n = 9, D0 = .7, D1 = r.edge + 1.45, DM = D1 - n * .235, top = d => r.foot + .02 + (r.bed + .31 - r.foot) * (d - D0) / (DM - D0), S0 = top(DM);
    for (let i = 0; i < 6; i++) { const w = (DM - D0) / 6, d = D0 + w * (i + .5); s.box(i & 1 ? 0xb3aea2 : 0xaaa599, 0, top(d) - r.foot - .2, d, 2.6, .3, w - .015); }
    for (let i = 0; i < n; i++) s.box(i & 1 ? 0xb3aea2 : 0xa8a397, 0, r.low - r.foot - .1, DM + .235 * (i + .5), 2.6, (S0 - r.low) * (n - i) / (n + 1) + .1, .237);
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) s.box(0x99948a, e * 1.43, r.low - r.foot - .1, DM + n * .235 * (i + .5) / 3, .26, (S0 - r.low) * (1 - i / 3) + .32, n * .235 / 3 - .01);
  }
  // ---- inside the wall: granite kerb between lane and lawn, low as a seat
  for (let a = 132; a < 600; a += 3) { const r = row(a), q = row(a + 3); if (!r.lane || !q.lane || gate(a + 1.5) || abs(a + 1.5 - GATE) < 4) continue; const D = 0, far = r.lane < -5.4 && q.lane < -5.4; if (far) for (const [e, f] of [[0, .5], [.5, 1]]) strip(winter ? 'soil' : 'ivy', winter ? 0xb9c3a4 : 0xe8ffd8, a, a + 3, 3, u => [-3.7 + (u.lane + 3.7) * e, u.top + .075], u => [-3.7 + (u.lane + 3.7) * f, u.top + .075]); strip('granite', 0xffffff, a, a + 3, 1.5, u => [u.lane + D + .02, u.top + .4], u => [u.lane + D - .28, u.top + .4]); for (const [d, k] of [[-.28, -1], [.02, 1]]) for (let i = 0; i < 2; i++) { const p = k > 0 ? beside(a + i * 1.5 + 1.5, r.lane + d) : beside(a + i * 1.5, r.lane + d), w = k > 0 ? beside(a + i * 1.5, r.lane + d) : beside(a + i * 1.5 + 1.5, r.lane + d); F.q('granite', 0xffffff, [p[0], p[2].top - .1, p[1]], [w[0], w[2].top - .1, w[1]], [w[0], w[2].top + .4, w[1]], [p[0], p[2].top + .4, p[1]], [1, .34]); } const A = beside(a, r.lane - .28), B = beside(a + 3, q.lane - .28), C = beside(a + 3, q.lane), E = beside(a, r.lane); solid([A, B, C, E].map(p => [p[0], p[1]]), r.top + .4); }
  yield;
  // shelter with a tiled-metal roof: x, z, yaw, w, d
  const shelter = (x, z, yaw, w, d) => { const y = max(...foot(x, z, w, d, yaw).map(p => gy(...p))); s.at(x, y, z, yaw).box(GRAN, 0, -.3, 0, w + .5, .36, d + .5); for (const a of [-1, 1]) for (const b of [-1, 1]) { s.box(WOOD, a * w / 2, .06, b * d / 2, .16, 2.5, .16); const p = foot(x, z, w * a, d * b, yaw)[2]; solid(foot(p[0], p[1], .2, .2, yaw), y + 2.5); } s.box(WOOD, 0, 2.5, d / 2, w + .5, .16, .12).box(WOOD, 0, 2.5, -d / 2, w + .5, .16, .12).box(WOOD, w / 2, 2.5, 0, .12, .16, d + .5).box(WOOD, -w / 2, 2.5, 0, .12, .16, d + .5); const e = [w / 2 + .75, d / 2 + .75], r = [max(.05, (w - d) / 2 + .05), .05], Y0 = 2.62, Y1 = 3.85, T = (a, b, h) => [x + a * cos(yaw) + b * sin(yaw), y + h, z - a * sin(yaw) + b * cos(yaw)]; F.q('tile', 0xc9b49a, T(-e[0], e[1], Y0), T(e[0], e[1], Y0), T(r[0], r[1], Y1), T(-r[0], r[1], Y1)).q('tile', 0xc9b49a, T(e[0], -e[1], Y0), T(-e[0], -e[1], Y0), T(-r[0], -r[1], Y1), T(r[0], -r[1], Y1)).q('tile', 0xc9b49a, T(e[0], e[1], Y0), T(e[0], -e[1], Y0), T(r[0], -r[1], Y1), T(r[0], r[1], Y1)).q('tile', 0xc9b49a, T(-e[0], -e[1], Y0), T(-e[0], e[1], Y0), T(-r[0], r[1], Y1), T(-r[0], -r[1], Y1)); s.box(WOOD, 0, .42, -d / 2 + .3, w - .4, .06, .4).box(WOOD, 0, .06, -d / 2 + .3, .1, .36, .3); };
  const along = (k, d, w, dd) => { const [x, z, r] = beside(k, d); shelter(x, z, atan2(r.uz, -r.ux), w, dd); }; { const [x, z, r] = beside(154, row(154).way + 7.6); if (gy(x, z) > row(154).low - 1.5) along(154, row(154).way + 7.6, 3.6, 2.6); } along(430, -9.5, 5, 3); along(268, -10.5, 3.4, 2.4);
  { const [x, z, r] = beside(304, r0(304) + 4.75), yaw = atan2(-r.uz, r.ux), y = r.low + .14; s.at(x, y, z, yaw).box(0xb3202a, 0, 0, 0, 1.05, 1.85, .7).box(0xf3efe8, 0, .95, .352, .86, .72, .01, { uv: GLOW }).box(0x7d1219, 0, .2, .355, .7, .22, .02).box(0xe8e4da, .4, .75, .36, .09, .14, .02); for (let i = 0; i < 12; i++) s.box([0x2f6fae, 0xc8402f, 0xe3b23a, 0x3f8f57][i % 4], -.33 + (i % 6) * .13, 1.02 + (i / 6 | 0) * .32, .365, .06, .17, .03); solid(foot(x, z, 1.05, .7, yaw), y + 1.85); }
  function r0(k) { return row(k).way; }
  // benches and litter bins of the soil path
  for (const k of [175, 215, 244, 282, 345, 368, 455, 470, 520, 545]) { const [x, z, r] = beside(k, -3.95), yaw = atan2(r.uz, -r.ux), y = r.top; s.at(x, y, z, yaw).box(IRON, -.7, 0, 0, .06, .42, .4).box(IRON, .7, 0, 0, .06, .42, .4); for (let i = 0; i < 3; i++) s.box(0x9c6d42, 0, .42, -.15 + i * .15, 1.7, .04, .12); for (let i = 0; i < 2; i++) s.box(0x9c6d42, 0, .6 + i * .15, -.24, 1.7, .11, .035); solid(foot(x, z, 1.7, .45, yaw), y + .45); }
  yield;

  // ---- the square of the park
  const Q = SQUARE.y, P = SQUARE.line; F.floor('granite', 0xf0ede6, P, Q + .07, 2); { const cx = 2562, cz = -1524, n = 40; for (const [a, b, hex] of [[1.4, 1.75, 0x8b867d], [3.6, 3.95, 0x9d978c], [6, 6.35, 0x8b867d]]) for (let i = 0; i < n; i++) { const p = (k, r) => [cx + r * cos(k / n * 2 * PI), Q + .085, cz + r * sin(k / n * 2 * PI)]; F.q('granite', hex, p(i, a), p(i + 1, a), p(i + 1, b), p(i, b), [.2, .2]); } for (let i = 0; i < 16; i++) { const t = i / 16 * 2 * PI, w = .09, a = [cos(t), sin(t)], o = [-a[1] * w, a[0] * w]; F.q('granite', 0x9d978c, [cx + a[0] * 1.75 - o[0], Q + .083, cz + a[1] * 1.75 - o[1]], [cx + a[0] * 1.75 + o[0], Q + .083, cz + a[1] * 1.75 + o[1]], [cx + a[0] * 6 + o[0], Q + .083, cz + a[1] * 6 + o[1]], [cx + a[0] * 6 - o[0], Q + .083, cz + a[1] * 6 - o[1]], [.05, .6]); } }
  { // granite wall below the terrace on the street side, with the frieze, and a parapet railing
    for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], mx = (ax + bx) / 2, mz = (az + bz) / 2, L = hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L, sg = hypot(mx + nx - 2562, mz + nz + 1524) > hypot(mx - nx - 2562, mz - nz + 1524) ? 1 : -1, out = gy(mx + nx * sg * 1.6, mz + nz * sg * 1.6); if (out > Q - .7) continue;
      const n = max(1, round(L / 2)); for (let j = 0; j < n; j++) { const at = t => [ax + (bx - ax) * t, az + (bz - az) * t], a = at(j / n), b = at((j + 1) / n), [mX, mZ] = at((j + .5) / n); if (SQUARE.ways.some(w => hypot(mX - w.from[0], mZ - w.from[1]) < w.half + .9)) continue; const o = .12, A = [a[0] + nx * sg * o, a[1] + nz * sg * o], B = [b[0] + nx * sg * o, b[1] + nz * sg * o], lo = min(gy(a[0] + nx * sg * 1.3, a[1] + nz * sg * 1.3), gy(b[0] + nx * sg * 1.3, b[1] + nz * sg * 1.3)) - .3, l = sg > 0 ? [B, A] : [A, B];
        F.wall('granite', 0xffffff, l[0][0], l[0][1], l[1][0], l[1][1], lo, Q + .1, 1.6, 1.6); s.at((A[0] + B[0]) / 2, Q + .1, (A[1] + B[1]) / 2, atan2(nx * sg, nz * sg)).box(GRAN, 0, 0, -.1, L / n + .02, .12, .5).box(0x8f9498, 0, 1.05, -.1, L / n + .02, .06, .06).box(0x8f9498, 0, .62, -.1, L / n + .02, .035, .035).box(0x8f9498, -L / n / 2, .12, -.1, .06, .95, .06); solid([A, B, [B[0] - nx * sg * .4, B[1] - nz * sg * .4], [A[0] - nx * sg * .4, A[1] - nz * sg * .4]], Q + 1.1); }
    }
    // Tread and nosing share one edge, so there is no coplanar strip
    // to shimmer at a distance. The wide steps span the old dirt path.
    // Dimensions estimated from the two landings. Keep the ends level
    // where ground triangles and the path round off the break of slope.
    for (const { from: [ax, az], to: [bx, bz], half, landing } of SQUARE.ways) {
      const L = hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, footY = gy(bx, bz);
      const n = round((Q - footY) / .165);
      if (n < 2 || n > 60) continue;
      const rise = (Q - footY) / n, wide = half > 2, end = L - .76;
      const at = (o, d, y) => [ax + ux * d + uz * o, y, az + uz * d - ux * o];
      const tread = (l, r, front, back, y, tint, cell = 'granite') =>
        F.q(cell, tint, at(l, front, y), at(l, back, y), at(r, back, y), at(r, front, y), [min(1, (back - front) / 1.6), 1]);
      const face = (d, y, bottom) =>
        F.q('granite', 0xb4b0a9, at(-half, d, bottom), at(half, d, bottom), at(half, d, y), at(-half, d, y), [1, .18]);
      let d = 0, y = Q + .081;
      for (let i = 1; i <= n; i++) {
        const edge = i === n ? L - .14 : landing + (end - landing) * i / n + (wide && i === n - 1 ? .18 : 0);
        const next = Q - i * rise + (i === n ? .122 : .104);
        tread(-half, half, d, edge - .035, y, 0xe7e2d9);
        tread(-half, half, edge - .035, edge, y, 0x797771, null);
        face(edge, y, next);
        d = edge; y = next;
      }
      tread(-half, half, d, L, y, 0xe7e2d9);
      face(L, y, y - .46);
      // Low granite cheeks continue under the landings. Connect
      // the handrail posts to the same slope the walker follows.
      const top = Q + .09, bottom = footY + .14;
      const line = [[0, top], [landing + .13, top], [end + .14, bottom], [L, bottom]];
      for (const e of wide ? [-1, 0, 1] : [-1, 1]) {
        const o = e * (half - .12), post = (d, h) => s.at(...at(o, d, h - .18)).post(0x9aa0a4, 0, 0, 0, .027, .027, 1.16, 6);
        post(0, top);
        for (let j = 1; j < line.length; j++) {
          const [a, h] = line[j - 1], [b, k] = line[j];
          bar(at(o, a, h + .98), at(o, b, k + .98), .052, 0x8a9297);
          const count = ceil((b - a) / 2.6);
          for (let i = 1; i <= count; i++) post(a + (b - a) * i / count, h + (k - h) * i / count);
          if (!e) continue;
          const u = e * half, v = e * (half + .14), A = at(u, a, h + .22), B = at(u, b, k + .22);
          const C = at(v, b, k + .22), D = at(v, a, h + .22);
          const [p, q] = e < 0 ? [D, C] : [C, D];
          const [l, r] = e < 0 ? [B, A] : [A, B];
          F.q(null, PALE, p, q, l, r);
          F.q(null, GRAN, [l[0], l[1] - .52, l[2]], [r[0], r[1] - .52, r[2]], r, l);
          F.wall('granite', 0xcdc9c2, p[0], p[2], q[0], q[2], p[1] - 1.25, p[1], 1.7, 1.6, q[1] - 1.25, q[1]);
          if (j === 1 || j === line.length - 1) {
            const t = j === 1 ? a : b, h0 = (j === 1 ? h : k), forwards = j === 1 ? e < 0 : e > 0;
            const x = forwards ? u : v, z = forwards ? v : u;
            F.q(null, GRAN, at(x, t, h0 - .44), at(z, t, h0 - .44), at(z, t, h0 + .22), at(x, t, h0 + .22));
          }
        }
      }
      ramps.push({ x: ax, z: az, ux, uz, top, bottom, half, start: line[1][0], end: line[2][0], length: L });
    }
  }
  yield;
  const shade = [];
  const cast = (a, b, c, d) => shade.push(...a, ...b, ...c, ...a, ...c, ...d);
  // Stop inside the walls. The proxy cannot paint a shadow on the
  // sunny side of its own facade, even at a low sun angle.
  function walls(T, w, back, front, h) {
    const corners = [[-w, back], [w, back], [w, front], [-w, front]];
    corners.forEach(([a, b], i) => {
      const [c, d] = corners[(i + 1) % 4];
      cast(T(a, 0, b), T(c, 0, d), T(c, h, d), T(a, h, b));
    });
  }
  // Thin panels face the plaza. Keep doors and mullions in the
  // same draw as the stonework, without adding box backs.
  const panels = T => (l, r, a, b, z, tint) =>
    F.q(null, tint, T(l, a, z), T(r, a, z), T(r, b, z), T(l, b, z));
  { // exhibition hall: brick box with a glass front under a white swept roof on white columns
    const { x, z, yaw, w, d, front: f } = HALL; s.at(x, Q, z, yaw); const T = (a, h, b) => [x + a * cos(yaw) + b * sin(yaw), Q + h, z - a * sin(yaw) + b * cos(yaw)], wl = (cell, a0, b0, a1, b1, h0, h1, tw, th, hex = 0xffffff) => { const p = T(a0, 0, b0), q = T(a1, 0, b1); F.wall(cell, hex, p[0], p[2], q[0], q[2], Q + h0, Q + h1, tw, th); };
    wl('redbrick', -w / 2, f, -3.2, f, 0, 3.4, 2, 1); wl('redbrick', 3.2, f, w / 2, f, 0, 3.4, 2, 1); wl('redbrick', w / 2, f, w / 2, -d / 2, 0, 3.4, 2, 1); wl('redbrick', w / 2, -d / 2, -w / 2, -d / 2, 0, 3.4, 2, 1); wl('redbrick', -w / 2, -d / 2, -w / 2, f, 0, 3.4, 2, 1);
    // VisitKorea, Naksan Park entrance (photo 2700914). Recessed
    // glazing, dark slats and a thin strip of glass below the eaves.
    const front = panels(T);
    s.box(0x303437, 0, 3.39, -1.1, w + .06, .65, d - 2.12)
      .box(0x242424, 0, 2.62, f + .04, w + .34, .79, .33)
      .box(0xd4d5d0, 0, .055, f + .25, 6.65, .095, 1.0);
    front(-3.2, 3.2, .13, 2.63, f - .07, 0x1f2b32);
    for (let i = -3; i < 3; i++) {
      const a = i * 1.06;
      front(a + .026, a + 1.04, .24, 2.5, f - .034, i < -1 || i > 0 ? 0x3c5960 : 0x263d43);
      front(a + .026, a + 1.04, 1.55, 2.5, f - .02, i & 1 ? 0x50747c : 0x587d86);
      front(a - .022, a + .022, .12, 2.6, f, 0xb5b9b7);
    }
    front(-3.18, 3.18, .97, 1.06, f, 0x96c3be);
    for (const e of [-1, 1]) {
      s.box(0xa7afaf, e * .13, .89, f + .04, .042, .49, .048);
      const u = e * 5.78;
      front(u - 2.21, u + 2.21, 3.43, 3.99, f + .03, 0x395260);
      for (let i = -2; i <= 2; i++) front(u + i * .86 - .026, u + i * .86 + .026, 3.43, 4, f + .05, IRON);
      for (let i = 0; i < 6; i++) {
        const h = 2.66 + .128 * i;
        front(u - 2.79, u + 2.79, h, h + .04, f + .226, 0x414243);
      }
      front(u - 2.66, u + 2.66, .06, .47, f + .015, 0x575455);
      for (const a of [e * 3.18, e * 8.1]) {
        const p = T(a, 0, 3.89);
        s.box(WHITE, a, 0, 3.89, .34, 4.45, .39).box(GRAN, a, 0, 3.89, .39, .48, .44);
        solid(foot(p[0], p[2], .39, .44, yaw), Q + 4.45);
      }
    }
    s.box(0x404247, 0, 2.58, f + .51, 6.84, .13, 1.35)
      .box(0xffefcc, 0, 2.56, f + 1, 5.21, .025, .078, { uv: GLOW });
    const N = 6, prof = t => 4.45 - .74 * t + .34 * t * t, D = t => d / 2 + 1.1 - t * (d + 2.2); for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, h0 = prof(t0), h1 = prof(t1), a = w / 2 + 1.1; F.q(null, 0xf1f1ed, T(-a, h0 + .22, D(t0)), T(a, h0 + .22, D(t0)), T(a, h1 + .22, D(t1)), T(-a, h1 + .22, D(t1))).q(null, 0xc9cac6, T(a, h0, D(t0)), T(-a, h0, D(t0)), T(-a, h1, D(t1)), T(a, h1, D(t1))); for (const e of [-1, 1]) { const u = [T(e * a, h0, D(t0)), T(e * a, h1, D(t1)), T(e * a, h1 + .22, D(t1)), T(e * a, h0 + .22, D(t0))]; F.q(null, WHITE, ...(e > 0 ? u : [u[1], u[0], u[3], u[2]])); } }
    walls(T, w / 2 - .08, .08 - d / 2, f - .12, 4);
    for (let i = 0; i < N; i++) {
      const p = (e, j) => T(e * (w / 2 + 1), prof(j / N) + .1, D(j / N));
      cast(p(-1, i), p(1, i), p(1, i + 1), p(-1, i + 1));
    }
    // Bake the over-door light into the same vertex channel as the
    // park lanterns. No dynamic lights or per-frame distance tests.
    for (const a of [-1.52, 1.52]) lamps.push([...T(a, 1.5, f + .88), 3.8, .48]);
    F.q(null, WHITE, T(-w / 2 - 1.1, prof(0), D(0)), T(w / 2 + 1.1, prof(0), D(0)), T(w / 2 + 1.1, prof(0) + .22, D(0)), T(-w / 2 - 1.1, prof(0) + .22, D(0))).q(null, WHITE, T(w / 2 + 1.1, prof(1), D(1)), T(-w / 2 - 1.1, prof(1), D(1)), T(-w / 2 - 1.1, prof(1) + .22, D(1)), T(w / 2 + 1.1, prof(1) + .22, D(1)));
    { const wa = T(-w / 2, 0, -d / 2), wb = T(w / 2, 0, -d / 2), wc = T(w / 2, 0, f), wd = T(-w / 2, 0, f); solid([wa, wb, wc, wd].map(p => [p[0], p[2]]), Q + 4.2); }
  }
  { // tent stage: white membrane on four masts over a wooden platform
    const x = 2549, z = -1534.5, yaw = atan2(.8, .6), R = 5; s.at(x, Q, z, yaw).box(0x8a6844, 0, 0, 0, 8.4, .42, 6.4).box(0x6b4f34, 0, .42, 0, 8.2, .02, 6.2); solid(foot(x, z, 8.4, 6.4, yaw), Q + .43);
    const N = 12, hgt = (u, v) => { const a = abs(u), b = abs(v), e = min(1, hypot(u, v)); return 3.1 + 2.7 * max(0, 1 - e) ** 1.7 + .9 * (a * b) ** 1.4; }, T = (i, j) => { const u = i / N * 2 - 1, v = j / N * 2 - 1, pull = 1 - .13 * (1 - v * v), pull2 = 1 - .13 * (1 - u * u), a = u * R * (abs(u) > .5 ? pull : 1), b = v * R * .86 * (abs(v) > .5 ? pull2 : 1); return [x + a * cos(yaw) + b * sin(yaw), Q + hgt(u, v), z - a * sin(yaw) + b * cos(yaw)]; };
    // Sample every second row of the canopy. The visible underside
    // and the upper surface share a single two-sided shadow face.
    for (let i = 0; i < N; i += 2) for (let j = 0; j < N; j += 2)
      cast(T(i, j), T(i + 2, j), T(i + 2, j + 2), T(i, j + 2));
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = [T(i, j + 1), T(i + 1, j + 1), T(i + 1, j), T(i, j)]; F.q(null, 0xf6f5f0, ...q).q(null, 0xffffff, q[1], q[0], q[3], q[2]); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { s.at(x, Q, z, yaw).post(0xdadcdc, a * R * .985, 0, b * R * .85, .09, .07, 4.1, 8); const p = foot(x, z, a * R * 1.97, b * R * 1.7, yaw)[2]; solid(foot(p[0], p[1], .2, .2, yaw), Q + 4); }
  }
  { // cafe with a raised wing roof, orange tables before it
    // Retain the vendor and table positions used by naksan-life.
    const x = 2577, z = -1519.5, yaw = atan2(-.85, -.25), w = 7, d = 4.6;
    const T = (a, h, b) => [x + a * cos(yaw) + b * sin(yaw), Q + h, z - a * sin(yaw) + b * cos(yaw)];
    const front = panels(T);
    s.at(x, Q, z, yaw).box(0xb1b4b2, 0, 0, -.2, w, 2.57, d - .4)
      .box(0x4c5e6a, 0, 2.55, -.2, w, .53, d - .4)
      .box(0x777974, 0, 0, -.2, w + .04, .38, d - .36);
    for (const e of [-1, 1]) {
      const a = e * w / 2;
      front(min(a, 0), max(a, 0), 2.64, 3.06, 1.932, 0x6996a1);
      const wing = [T(0, 3.04, 1.922), T(a, 3.04, 1.922), T(a, 3.69, 1.922), T(0, 3.09, 1.922)];
      F.q(null, IRON, ...(e < 0 ? wing.reverse() : wing));
    }
    front(-3.31, 3.34, .55, 2.53, 1.938, 0x212d31);
    front(-2.93, 1.97, .8, 2.45, 1.95, 0x4b5f63);
    front(2.37, 3.31, .12, 2.45, 1.96, DARK);
    for (let i = 0; i < 7; i++) {
      const a = -2.96 + .824 * i;
      front(a, a + .048, .72, 2.56, 1.98, 0x373d40);
      front(a, a + .033, 2.63, 3.08, 1.98, IRON);
    }
    s.box(0x535a5d, -.49, .74, 2.07, 5.07, .075, .46)
      .box(0x464c4b, -.51, 2.44, 2.13, 5.54, .105, .69)
      .box(0xffdfaf, -.5, 2.41, 2.32, 4.76, .031, .055, { uv: GLOW });
    for (let i = 0; i < 12; i++) {
      const a = -2.77 + i * .312;
      front(a, a + .24, .836, 1.12 + (i % 3) * .045, 1.984, [0x708d8c, 0xae7558, 0xb5ad76, 0x5e7a51][i % 4]);
    }
    for (const e of [-1, 1]) for (const [y, hex, up] of [[.18, 0xe9e8e2, 1], [0, 0xc4c6c5, -1]]) { const q = [T(0, 3.05 + y, 3.4), T(e * 5, 3.95 + y, 3.4), T(e * 5, 3.95 + y, -3), T(0, 3.05 + y, -3)]; F.q(null, hex, ...(e * up > 0 ? q : [q[1], q[0], q[3], q[2]])); } for (const e of [-1, 1]) F.q(null, WHITE, ...(e > 0 ? [T(0, 3.05, 3.4), T(5, 3.95, 3.4), T(5, 4.13, 3.4), T(0, 3.23, 3.4)] : [T(-5, 3.95, 3.4), T(0, 3.05, 3.4), T(0, 3.23, 3.4), T(-5, 4.13, 3.4)])); solid(foot(x + sin(yaw) * -.2, z + cos(yaw) * -.2, w, d - .4, yaw), Q + 3);
    walls(T, w / 2 - .08, .08 - d / 2, 1.82, 3.02);
    for (const e of [-1, 1]) {
      cast(T(0, 3.14, 3.4), T(e * 5, 4.04, 3.4), T(e * 5, 4.04, -3), T(0, 3.14, -3));
      lamps.push([...T(-.5 + e * 1.25, 1.47, 2.48), 3.8, .48]);
    }
    for (const [a, b] of TABLES) { const p = T(a, 0, b); s.at(p[0], Q, p[2], yaw).post(IRON, 0, 0, 0, .22, .2, .03, 10).post(IRON, 0, .03, 0, .03, .03, .69, 6).post(0xe2742a, 0, .72, 0, .4, .4, .03, 14); for (const e of [0, 2.1, 4.2]) chair(sin(e) * .75, cos(e) * .75, e, 0xe2742a); solid(foot(p[0], p[2], .7, .7, yaw), Q + .75); }
  }
  function chair(x, z, a, hex) { const c = cos(a), n = sin(a); for (const u of [-.17, .17]) for (const v of [-.16, .16]) s.box(IRON, x + u * c + v * n, 0, z - u * n + v * c, .025, .44, .025); s.box(hex, x, .44, z, .4, .03, .38, { ry: a }); s.box(hex, x + n * .19, .52, z + c * .19, .38, .34, .025, { ry: a, rx: .12 }); }
  function rock(r, i) { const g = new THREE.SphereGeometry(r, 7, 5).toNonIndexed(), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), f = .72 + .5 * noise(round(x * 40) + i * 9, round(y * 40) + round(z * 40) * 3); p.setXYZ(k, x * f * 1.15, y * f * .8, z * f); } g.computeVertexNormals(); return g; }
  // rocks of the bank behind the cafe, where water falls in summer
  for (let i = 0; i < 26; i++) {
    const x = 2584 + noise(i, 3) * 11, r = .7 + noise(i, 11) * 1.1;
    // The 2.6 m hill stairs climb from (2579.8, -1525.8) to
    // (2595.7, -1524.2). Clear their rails even at the widest facet.
    const path = -1525.8 + (x - 2579.8) * 1.6 / 15.9;
    const dz = -1531 + noise(i, 7) * 13 - path;
    const z = path + (dz < 0 ? -1 : 1) * max(abs(dz), 1.6 + 1.42 * r);
    const y = gy(x, z);
    s.at(x, y, z, i * 1.7).add(rock(r, i), [0x77705f, 0x857e6e, 0x676154][i % 3], 0, r * .05, 0);
    if (r > 1.2) solid(foot(x, z, r * 1.3, r * 1.3, 0), y + r * .6);
  }
  // boards with the plan of the park, dark green posts
  const map = (cell, x, z, yaw, w = 1.7, h = 1.13) => { const y = gy(x, z); s.at(x, y, z, yaw).box(0x274235, -w / 2 - .06, 0, 0, .1, 2.15, .1).box(0x274235, w / 2 + .06, 0, 0, .1, 2.15, .1).box(0x274235, 0, .78, 0, w + .12, h + .16, .08).box(0x1d3228, 0, 2.02, 0, w + .5, .1, .3); s.add(new THREE.PlaneGeometry(w, h), 0xffffff, 0, .86 + h / 2, .045, { uv: UV[cell] }); solid(foot(x, z, w + .2, .15, yaw), y + 2); };
  map('parkmap', 2546.5, -1521, atan2(.9, .4)); map('parkmap', 2671, -1588.5, atan2(.2, .98)); { const [x, z, r] = beside(214, -4.3); map('parkmap', x, z, atan2(-r.uz, r.ux)); }
  // lamps of the park, brown posts with a lantern
  for (const [x, z] of [[2548, -1516], [2558, -1506.5], [2572, -1512], [2556, -1541.5], [2578, -1534], [2668, -1592], [2683, -1594], [2684, -1608], [2667, -1609], [2697, -1555], [2655, -1583], [2690, -1530], [2676, -1520]]) { const y = gy(x, z); s.at(x, y, z).post(BRONZE, 0, 0, 0, .12, .09, .35, 8).post(BRONZE, 0, .35, 0, .055, .05, 3, 8).box(BRONZE, 0, 3.35, 0, .34, .06, .34).box(0xffeecb, 0, 3.41, 0, .26, .42, .26, { uv: GLOW }); for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(BRONZE, a * .14, 3.41, b * .14, .035, .42, .035); s.post(BRONZE, 0, 3.83, 0, .3, .04, .22, 4, { ry: PI / 4 }); lamps.push([x, y, z, 6, 1]); solid(foot(x, z, .2, .2, 0), y + 3.6); }
  yield;
  { // upper court: a round of brick with a ring of granite, four-post pavilion, wooden kiosk
    const cx = 2675, cz = -1600, n = 36, y = (x, z) => gy(x, z) + .06; for (const [r0, r1, c, hex] of [[0, 2, 'granite', 0xe9e6df], [2, 4.2, 'brick', 0xffffff], [4.2, 6.4, 'brick', 0xffffff], [6.4, 8.6, 'brick', 0xffffff], [8.6, 9, 'granite', 0xffffff]]) for (let i = 0; i < n; i++) { const p = (k, r) => { const x = cx + r * cos(k / n * 2 * PI), z = cz + r * sin(k / n * 2 * PI); return [x, y(x, z), z]; }; F.q(c, hex, p(i + 1, r0), p(i, r0), p(i, r1), p(i + 1, r1), [min(1, r1 * .15 + .15), 1]); }
    shelter(2676, -1614, 0, 3.6, 3.6); { const x = 2684, z = -1558, yw = atan2(-.7, .7), h = gy(x, z); s.at(x, h, z, yw).box(0x6e4a2e, 0, 0, 0, 3.4, 2.5, 2.4).box(0x4c3220, 0, 2.5, 0, 3.9, .16, 3).box(0x2a2e31, 0, 1, 1.21, 2.4, 1.1, .04).box(0xffe6bd, 0, 1.1, 1.235, 2.2, .85, .01, { uv: GLOW }).box(0x8f6540, 0, .92, 1.4, 2.7, .06, .45); for (let i = 0; i < 11; i++) s.box(0x5e3e26, -1.6 + i * .32, 0, 1.205, .02, .95, .02); solid(foot(x, z, 3.4, 2.4, yw), h + 2.6); }
  }
  yield; F.into(s, THREE); yield;
  const first = s.mesh('visit-naksan-along', { shadow: false, map: sheet });
  plazaShade(THREE, first, shade);
  yield;

  // ==== the village
  const V = faces();
  { const F = V; let blue = 0;
    for (const [i, t] of STAIRS.entries()) {
      // the painted flights: blue stripes at the fish stairs, flowers and hills on two more (which ones is an estimate)
      const m = t.pts[t.pts.length >> 1], paint = t.park ? null : hypot(m[0] - 2592, m[1] + 1224) < 14 ? 'riser0' : blue < 5 && t.pts.length > 7 && abs(m[1] + 1190) < 55 ? 'riser' + (1 + blue++ % 2) : null, y = t.pts.map((p, k) => { const [ax, az] = t.pts[max(0, k - 1)], [bx, bz] = t.pts[min(t.pts.length - 1, k + 1)], L = hypot(bx - ax, bz - az) || 1, c = gy(...p); let v = c; for (const e of [-.5, -.25, .25, .5]) v = max(v, min(c + .35, gy(p[0] - (bz - az) / L * t.w * e, p[1] + (bx - ax) / L * t.w * e))); return v + .03; }), top = t.park ? 0x9b7450 : 0xb8b4aa, up = y.at(-1) >= y[0], pts = up ? t.pts : [...t.pts].reverse(), Y = up ? y : [...y].reverse(), w = t.w / 2;
      for (let k = 0; k + 1 < pts.length; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L, dy = Y[k + 1] - Y[k]; if (dy < .03) continue; const n = max(1, round(dy / .17)), h = dy / n; for (let j = 0; j < n; j++) { const e = L * j / n, f = L * (j + 1) / n, y0 = Y[k] + h * j - .02, y1 = y0 + h + .06, S = (o, q, yy) => [ax + ux * o - uz * q, yy, az + uz * o + ux * q]; F.q(paint, paint ? 0xffffff : t.park ? 0x7a5636 : 0xa29e95, S(e, -w, y0 - .1), S(e, w, y0 - .1), S(e, w, y1), S(e, -w, y1)).q(t.park ? 'wood' : 'concrete', t.park ? 0xffffff : 0xe6e2da, S(e, -w, y1), S(e, w, y1), S(f, w, y1), S(f, -w, y1), [1, .3]); for (const g of [-w, w]) { const q = g < 0 ? [S(f, g, y0 - .5), S(e, g, y0 - .5), S(e, g, y1), S(f, g, y1)] : [S(e, g, y0 - .5), S(f, g, y0 - .5), S(f, g, y1), S(e, g, y1)]; F.q(null, top, ...q); } } }
      // hand rail
      if (pts.length > 3) for (let k = 0; k + 1 < pts.length; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = hypot(bx - ax, bz - az) || 1, ox = -(bz - az) / L * (w - .06), oz = (bx - ax) / L * (w - .06); for (const g of t.park ? [-1, 1] : [1]) { bar([ax + ox * g, Y[k] + .95, az + oz * g], [bx + ox * g, Y[k + 1] + .95, bz + oz * g], .05, t.park ? WOOD : 0x9aa0a4); if (t.park) bar([ax + ox * g, Y[k] + .5, az + oz * g], [bx + ox * g, Y[k + 1] + .5, bz + oz * g], .04, WOOD); s.at(ax + ox * g, Y[k], az + oz * g).box(t.park ? WOOD : 0x9aa0a4, 0, 0, 0, t.park ? .09 : .04, .97, t.park ? .09 : .04); } }
      if (i % 12 === 11) yield;
    }
    // stone walls at the foot of houses, tied stones with a cap
    for (const t of STONES) { const nx = sin(t.yaw), nz = cos(t.yaw), rx = nz, rz = -nx, o = .1, A = [t.x - rx * t.w / 2 + nx * o, t.z - rz * t.w / 2 + nz * o], B = [t.x + rx * t.w / 2 + nx * o, t.z + rz * t.w / 2 + nz * o], ya = gy(A[0] + nx * .3, A[1] + nz * .3), yb = gy(B[0] + nx * .3, B[1] + nz * .3), hi = max(ya, yb) + t.h; F.wall('rubble', 0xffffff, A[0], A[1], B[0], B[1], ya - .15, hi, 2.6, 2.6, yb - .15, hi); s.at(t.x + nx * .07, hi, t.z + nz * .07, t.yaw).box(PALE, 0, 0, 0, t.w + .1, .1, .26); for (const [p, e] of [[A, -1], [B, 1]]) { const q = [p[0] - nx * o, p[1] - nz * o], y = (e < 0 ? ya : yb) - .15; F.q('rubble', 0xffffff, ...(e < 0 ? [[q[0], y, q[1]], [p[0], y, p[1]], [p[0], hi, p[1]], [q[0], hi, q[1]]] : [[p[0], y, p[1]], [q[0], y, q[1]], [q[0], hi, q[1]], [p[0], hi, p[1]]]), [.05, 1]); } }
    // murals, each on a coat of plaster
    for (const p of PICTURES) { const nx = sin(p.yaw), nz = cos(p.yaw), rx = nz, rz = -nx, y = max(gy(p.x + nx * .4 - rx * p.w / 2, p.z + nz * .4 - rz * p.w / 2), gy(p.x + nx * .4 + rx * p.w / 2, p.z + nz * .4 + rz * p.w / 2)), lo = min(gy(p.x + nx * .4 - rx * p.w / 2, p.z + nz * .4 - rz * p.w / 2), gy(p.x + nx * .4 + rx * p.w / 2, p.z + nz * .4 + rz * p.w / 2)), g = .16, U = (a, o, h) => [p.x + rx * a + nx * o, h, p.z + rz * a + nz * o], w = p.w / 2 + g; p.y = y + p.up + p.h / 2;
      F.q('plaster', p.id === 'goldfish' ? 0x27449a : p.id === 'wings' ? 0x4f8fd0 : 0xffffff, U(-w, .05, lo - .1), U(w, .05, lo - .1), U(w, .05, y + p.up + p.h + g), U(-w, .05, y + p.up + p.h + g)).q(p.id, 0xffffff, U(-p.w / 2, .062, y + p.up), U(p.w / 2, .062, y + p.up), U(p.w / 2, .062, y + p.up + p.h), U(-p.w / 2, .062, y + p.up + p.h)); }
  }
  yield;
  // pitched roofs over the low houses
  const coll = K.G().streamer?.collider, TINT = [0xffffff, 0xffffff, 0xc4553c, 0x6fa27c], CELL = ['roofblue', 'tile', 'tile', 'roofblue'];
  for (const [i, [mx, mz, x, z, yaw, w, d, kind]] of ROOFS.entries()) {
    const y = coll?.roofAt?.(mx, mz, 1e4); if (!Number.isFinite(y) || y < gy(mx, mz) + 1.8 || y > gy(mx, mz) + 12) continue; const c = cos(yaw), n = sin(yaw), a = w / 2 + .3, b = d / 2 + .35, h = d * .26, r = kind === 1 || kind === 2 ? max(.4, a - b * .9) : a, T = (u, e, v) => [x + u * c + v * n, y + e, z - u * n + v * c], e0 = -.02, t = CELL[kind], col = TINT[kind];
    const m = max(1, round(w / 4.5)); for (let k = 0; k < m; k++) { const u0 = -1 + 2 * k / m, u1 = -1 + 2 * (k + 1) / m; for (const f of [1, -1]) V.q(t, col, T(u0 * a * f, e0, b * f), T(u1 * a * f, e0, b * f), T(u1 * r * f, h, 0), T(u0 * r * f, h, 0)); }
    for (const f of [1, -1]) { if (r < a) V.q(t, col, T(a * f, e0, -b * -f), T(a * f, e0, b * -f), T(r * f, h, 0), T(r * f, h, 0)); else V.q('plaster', 0xe2ddd2, T((a - .3) * f, e0, (b - .3) * f), T((a - .3) * f, e0, -(b - .3) * f), T((a - .3) * f, h - .08, 0), T((a - .3) * f, h - .08, 0)); }
    s.at(x, y, z, yaw).box([0x2d5c96, 0x3f4144, 0x8a3423, 0x47705a][kind], 0, h - .05, 0, r * 2 + .05, .12, .24); for (const f of [1, -1]) s.box(0x5a5d60, 0, -.12, b * f, a * 2, .12, .06); if (r === a) for (const f of [1, -1]) for (const g of [1, -1]) bar(T((a - .02) * f, -.04, b * g), T((a - .02) * f, h - .02, 0), .09, 0xcfcac0);
    if (i % 24 === 23) yield;
  }
  yield; const dress = { s, V, foot, solid, gy, bar, chair, map, lamps }; return { first, lamps, solids, ramps, dress, finish: () => { V.into(s, THREE); return s.mesh('visit-naksan-village', { shadow: false, map: sheet }); } };
}
export const TABLES = [[-3.4, 4.3], [-1, 4.6], [1.6, 4.3]];

/** one material for both meshes, the first lies on the ground (flat): pictures where there are any, lamps that burn at night */
export function material(THREE, map, glow, flat = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, envMapIntensity: .6, map, polygonOffset: flat, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });          // flat: over the paving of the map (src/street-surfaces.js)
  m.onBeforeCompile = q => { q.uniforms.uGlow = glow; q.vertexShader = 'attribute float aLamp;varying float vLamp;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp=aLamp;'); q.fragmentShader = 'uniform float uGlow;varying float vLamp;\n' + q.fragmentShader.replace('#include <map_fragment>', 'if(vMapUv.x>=-.5){diffuseColor*=texture2D(map,vMapUv);}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.76,.46)*vLamp*uGlow;if(vMapUv.x<-2.)totalEmissiveRadiance+=vColor.rgb*vec3(1.,.8,.52)*uGlow*3.2;if(vMapUv.x>.75&&vMapUv.y>.8367)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.62)*uGlow*1.5;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(vMapUv.x>.75&&vMapUv.y>.8367)roughnessFactor=.14;'); };
  m.customProgramCacheKey = () => 'visit-naksan-3'; return m;
}

/** light of the lamps on what lies near them, one number a corner. lamps: [x, y, z, reach, strength] */
export function* lampLight(THREE, mesh, lamps) {
  const P = mesh.geometry.attributes.position, o = mesh.position, n = P.count, A = new Uint8Array(n), C = 12, at = new Map(); for (const l of lamps) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = (floor(l[0] / C) + i) * 4096 + floor(l[2] / C) + j; (at.get(k) || at.set(k, []).get(k)).push(l); }
  for (let i = 0; i < n; i++) { if (i % 12e3 === 11999) yield; const x = P.getX(i) + o.x, y = P.getY(i) + o.y, z = P.getZ(i) + o.z, L = at.get(floor(x / C) * 4096 + floor(z / C)); if (!L) continue; let v = 0; for (const [a, b, c, r, s] of L) { const d = hypot(x - a, (y - b) * .7, z - c) / (r * 1.35); if (d < 1) v += s * (1 - d) * (1 - d); } A[i] = min(255, v * 230); }
  mesh.geometry.setAttribute('aLamp', new THREE.BufferAttribute(A, 1, true));
}
/** the floodlight of the old wall: its own stone, lit warm from the foot. The lamps stand every 9 m or so (estimate) */
const FLOOD = { value: 0 }, done = new WeakSet();          // kept over visits: a wall changes its shader once
export const flood = v => { FLOOD.value = v; };
export function floodWall(root) {
  root.traverse(o => { const m = o.isMesh && o.material; if (!m || !m.name.startsWith('Hanyang_Wall_Stone') || done.has(m)) return; done.add(m); const was = m.onBeforeCompile;
    m.onBeforeCompile = function (q, r) { was?.call(this, q, r); q.uniforms.uNkGlow = FLOOD; q.vertexShader = 'varying vec3 vNkP,vNkN;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvNkP=(modelMatrix*vec4(position,1.)).xyz;vNkN=mat3(modelMatrix)*normal;'); q.fragmentShader = 'uniform float uNkGlow;varying vec3 vNkP,vNkN;\n' + q.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float p=.5+.5*cos((vNkP.x*.55+vNkP.z)*.7);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.4)*uNkGlow*(1.-smoothstep(.35,.8,abs(normalize(vNkN).y)))*(.3+.5*p*p);}'); };
    const key = m.customProgramCacheKey; m.customProgramCacheKey = function () { return (key?.call(this) || '') + 'nk-flood'; }; m.needsUpdate = true; });
}
