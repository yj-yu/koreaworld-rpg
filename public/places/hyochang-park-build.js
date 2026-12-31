// Shapes of hyochang-park: the gate, the shrine in its walled yard, the graves, statue, fences and the court before the museum. Two meshes: solid things, and fences cut out of a picture.
import { shapes } from './shapes.js';
import { tools } from './yard-tools.js';
import { C, uv, rnd } from './hyochang-park-art.js';
const { sin, cos, hypot, max, min, PI, abs, atan2 } = Math;
const GRANITE = '#a8a296', LIGHT = '#b6b1a5', DARK = '#7d786e', RED = '#7a3427', GREEN = '#2f6a55', TILE = '#4a4f52', BRONZE = '#4b4738', W = '#ffffff', LAWN = '#74704a', PAVE = '#cfc9bd';
/** Middles of the places, metres of the game (x east, z south); yaw: where the front looks */
export const AT = {
  gate: { x: -1402, z: 2454.5, yaw: -.47 }, inner: { x: -1528, z: 2378.6, yaw: .357 }, shrine: { x: -1541.7, z: 2348, yaw: .357 },
  kim: { x: -1630, z: 2357, yaw: .9 }, three: { x: -1454.4, z: 2337.5, yaw: .245 }, cabinet: { x: -1342, z: 2457, yaw: 0 }, statue: { x: -1533, z: 2418, yaw: .5 },
};
export const YARD = [[-1565, 2343.3], [-1525, 2329.2], [-1508.3, 2371.7], [-1548.3, 2385.8]];

export function build(K) {
  const { THREE } = K, S = shapes(THREE), P = shapes(THREE), solids = [], parts = [], coll = K.coll(), r = rnd(11), M = new THREE.Matrix4();
  const h = (x, z) => K.g.heightAt(x, z), road = (x, z) => coll?.kindAt?.(x, z, true) === 1;
  const T = tools(THREE, { S, P, C, uv, h, road, solids, parts }), { frame, bx, quad, lathe, block, box, skin, strip, along, roof, stoneWall, flight, rod } = T;
  const F = k => frame(AT[k].x, AT[k].z, AT[k].yaw), high = (f, us, vs, g = max) => g(...us.flatMap(u => vs.map(v => h(...f.at(u, v))))), at = (f, u, y, v) => { const p = f.at(u, v); return [p[0], y, p[1]]; };
  const put = (f, u, y, v, w, H, d, cell, col, q) => { const p = f.at(u, v); bx(S, p[0], y, p[1], w, H, d, cell, col, f.yaw, q); }, wood = '#8f3a29';
  const roofed = { under: '#5d8a74', gable: '#8e3a2a', edge: '#33373a' };

  /** A hall or gate of red posts: hw, hd: half sizes between the outer posts; us: where posts stand along the front; H: height of the posts */
  function frameOf(f, y, us, vs, H, rad = .19) {
    for (const u of us) for (const v of vs) { const p = f.at(u, v); S.tube(p[0], y - .02, p[1], rad * 1.75, rad * 1.5, .2, GRANITE, 10); S.tube(p[0], y + .16, p[1], rad * 1.04, rad * .96, H - .16, RED, 10); box(p[0], p[1], rad * 2, rad * 2, f.yaw, y + H, y - 1); }
    const a = us[0] - .25, b = us.at(-1) + .25, c = vs[0] - .25, d = vs.at(-1) + .25, L = b - a, D = d - c;
    // beam and brackets all round, painted
    for (const [u, v, w, e] of [[(a + b) / 2, d - .25, L, 0], [(a + b) / 2, c + .25, L, 0], [a + .25, (c + d) / 2, D, 1], [b - .25, (c + d) / 2, D, 1]]) { const n = max(1, Math.round(w / 2.4)); for (let i = 0; i < n; i++) { const k = -w / 2 + w * (i + .5) / n, U = e ? u : u + k, V = e ? v + k : v, p = f.at(U, V); bx(S, p[0], y + H - .5, p[1], w / n + .01, .92, .26, C.dan, W, f.yaw + (e ? PI / 2 : 0)); } }
  }
  const leaf = (f, u, y, v, w, H) => { put(f, u, y + .12, v, w, H - .12, .09, C.door, W); put(f, u, y, v, w + .1, .14, .16, C.wood, wood); };
  const plaque = (f, u, y, v, i, w = 1.9) => { const p = f.at(u, v); S.face(p[0], y, p[1], w, w * .33, f.yaw, uv(C.plaques, 0, 1 - (i + 1) * .328, 1, 1 - i * .328)); put(f, u, y - .03, v - .05, w + .06, w * .33 + .06, .08, null, '#6d281d'); };

  // ---- 창열문, the main gate: three bays, the doors stand open
  { const f = F('gate'), us = [-5.7, -2.1, 2.1, 5.7], y = high(f, [-6, 0, 6], [-2.6, 0, 2.6]) + .16; put(f, 0, y - 1.2, 0, 13, 1.2, 6, C.slab, PAVE, [0, 0, 1, .3]); block(f, -6.5, 6.5, -3, 3, y);
    frameOf(f, y, us, [-2.2, 0, 2.2], 3.7, .22); roof(f, 7.5, 4.1, y + 4.15, y + 7, 5.4, { ...roofed, lift: .6, n: 7 });
    for (const u of us) for (const k of [-1, 1]) if (abs(u) > 1 && (u + k * .05 > -5.7 && u + k * .05 < 5.7)) { const p = f.at(u + k * .28, -1); bx(S, p[0], y + .1, p[1], .09, 3, 1.7, C.door, W, f.yaw, [0, 0, .5, 1]); } plaque(f, 0, y + 3.7, 2.42, 0, 2.2);
    for (const e of [1, -1]) for (let i = 0; i < 2; i++) { const g = high(f, [-6, 0, 6], [e * (3.2 + i * .36)], min), top = y - .16 * (i + 1); if (top > g + .02) { put(f, 0, g - .3, e * (3.18 + i * .36), 13, top - g + .3, .38, null, GRANITE); block(f, -6.5, 6.5, min(e * 3, e * (3.37 + i * .36)), max(e * 3, e * (3.37 + i * .36)), top); } } }

  // ---- 의열사: wall, gate, stairs, hall
  { const f = F('inner'), [A, B, D, E] = YARD, g1 = f.at(5.2, 0), g2 = f.at(-5.2, 0); stoneWall([g1, D, B, A, E, g2], 1.55, true, 2.8);
    const us = [-4.2, -1.5, 1.5, 4.2], y = high(f, [-4.4, 0, 4.4], [-1.8, 0, 1.8]) + .2; put(f, 0, y - 1.6, 0, 9.8, 1.6, 4.4, C.slab, PAVE, [0, 0, 1, .4]); block(f, -4.9, 4.9, -2.2, 2.2, y); frameOf(f, y, us, [-1.5, 1.5], 3, .18); roof(f, 5.7, 3.1, y + 3.4, y + 5.6, 4, { ...roofed, lift: .45, n: 6 });
    leaf(f, -2.85, y, 0, 2.5, 2.55); leaf(f, 2.85, y, 0, 2.5, 2.55); for (const e of [1, -1]) { const p = f.at(e * 1.3, -.75); bx(S, p[0], y + .1, p[1], .09, 2.5, 1.4, C.door, W, f.yaw, [0, 0, .5, 1]); box(...f.at(e * 2.85, 0), 2.6, .2, f.yaw, y + 2.7, y - 1); } plaque(f, 0, y + 3, 1.7, 1, 1.7);
    const foot = f.at(0, 6.4), top = f.at(0, 2.2); if (y - h(...foot) > .25) { const n = Math.ceil((y - h(...foot)) / .16), t = 4.2 / n; for (let i = 0; i < n; i++) { const Y = y - (y - h(...foot)) * i / n, v = 2.2 + t * i; put(f, 0, Y - 1.4, v + t / 2, 8.6, 1.4, t + .02, null, i % 3 ? GRANITE : LIGHT); block(f, -4.3, 4.3, v, v + t, Y); } for (const e of [1, -1]) put(f, e * 4.5, y - 2.2, 4.1, .4, 2.35, 4.4, null, LIGHT); }
    const s = F('shrine'), Y = high(s, [-8, 0, 8], [-4, 0, 4.4]) + .75, a = f.at(0, -2.3), b = s.at(0, 12.4); let k = 1, best = -1e9; for (let i = 1; i <= 20; i++) { const e = h(a[0] + (b[0] - a[0]) * i / 20, a[1] + (b[1] - a[1]) * i / 20); if (e > best + .12) { best = e; k = i / 20; } } const c = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; flight(a, c, 3, .16, false); if (k < 1) strip([c, b], 3, 2, C.slab, PAVE); // up to the court of the hall
    skin(s, -8.6, 8.6, 5.4, 12.4, 1.8, C.slab, null, PAVE);
    put(s, 0, Y - 2.4, .2, 17.6, 2.4, 9.6, C.rubble, W, [0, 0, 1, .6]); put(s, 0, Y - .16, .2, 17.9, .17, 9.9, C.slab, PAVE, [0, 0, 1, .5]); block(s, -8.9, 8.9, -4.7, 5.1, Y); for (let i = 0; i < 5; i++) { put(s, 0, Y - 1.6, 5.3 + i * .34, 4.2, 1.6 - .16 * (i + 1), .36, null, i % 2 ? GRANITE : LIGHT); block(s, -2.1, 2.1, 5.1 + i * .34, 5.46 + i * .34, Y - .16 * (i + 1)); }
    const U = [-7.5, -4.6, -1.6, 1.6, 4.6, 7.5]; frameOf(s, Y, U, [-3.3, 1.2, 3.3], 3.7, .21); roof(s, 9.6, 5.6, Y + 4.15, Y + 8, 7.1, { ...roofed, lift: .7, n: 8 });
    for (let i = 0; i < 5; i++) leaf(s, (U[i] + U[i + 1]) / 2, Y, 1.2, U[i + 1] - U[i] - .4, 3.2); put(s, 0, Y, -3.3, 15, 3.4, .2, null, '#ded6c4'); for (const e of [1, -1]) { put(s, e * 7.5, Y, -1.05, .2, 3.4, 4.5, null, '#ded6c4'); put(s, e * 7.5, Y, -1.05, .24, 1.1, 4.5, C.rubble, W, [0, 0, 1, .4]); } box(...s.at(0, -1), 15, 4.6, s.yaw, Y + 4, Y - 1); plaque(s, 0, Y + 3.7, 3.52, 2, 2.1);
    const ce = s.at(0, 9); lathe(S, ce[0], h(...ce) + .1, ce[1], [[.3, 0], [.24, .1], [.15, .3], [.36, .62], [.42, .85], [.3, .92]], '#5b5a4c', 10); box(ce[0], ce[1], .8, .8, 0, h(...ce) + 1.05); // incense burner
    // the paved court before the gate and its long wall along the road
    const q = F('inner'); skin(q, -9, 31, 6.2, 14.6, 2, C.brick, (x, z) => !road(x, z)); stoneWall([[-1533, 2401.6], [-1509, 2410.6], [-1494, 2417.6], [-1479, 2425.6]], 1.25, true, 3); }

  // ---- graves. A mound of turf in a ring of stone, a table, a lantern, a stele
  const turf = (x, y, z, R, H) => { const n = 16, m = 5; for (let j = 0; j < m; j++) { const a0 = j / m * PI / 2, a1 = (j + 1) / m * PI / 2; for (let i = 0; i < n; i++) { const p = (k, a) => [x + cos(k / n * 2 * PI) * R * cos(a), y + H * sin(a), z + sin(k / n * 2 * PI) * R * cos(a)]; const g = new THREE.BufferGeometry(), V = [p(i, a0), p(i + 1, a0), p(i + 1, a1), p(i, a1)], N = V.map(v => { const d = [(v[0] - x) / R / R, (v[1] - y) / H / H, (v[2] - z) / R / R], l = hypot(...d); return d.map(e => e / l); }); g.setAttribute('position', new THREE.Float32BufferAttribute(V.flat(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 2, 1, 0, 3, 2]); { const k = .86 + .24 * r(); S.geo(g, [.455 * k, .435 * k, .285 * k], null, uv(C.grass)); } g.dispose(); } } };
  const mound = (f, u, v, R, H, ring = .45) => { const [x, z] = f.at(u, v), y = min(h(x + R, z), h(x - R, z), h(x, z + R), h(x, z - R)); const n = 16; for (let i = 0; i < n; i++) { const a = (i + .5) / n * 2 * PI, l = 2 * (R + .05) * Math.tan(PI / n); bx(S, x + cos(a) * R, y - .5, z + sin(a) * R, l, ring + .5, .3, null, i % 2 ? GRANITE : LIGHT, -a + PI / 2); } turf(x, y + ring - .04, z, R - .06, H); solids.push({ pts: [x - R * .8, z - R * .8, x + R * .8, z - R * .8, x + R * .8, z + R * .8, x - R * .8, z + R * .8], x0: x - R * .8, x1: x + R * .8, z0: z - R * .8, z1: z + R * .8, top: y + H + ring }); };
  const table = (f, u, v, w, d, H = .55) => { const y = h(...f.at(u, v)); for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = f.at(u + a * w * .36, v + b * d * .3); S.tube(p[0], y - .1, p[1], .13, .13, H - .1, DARK, 8); } put(f, u, y + H - .22, v, w, .24, d, null, LIGHT); box(...f.at(u, v), w, d, f.yaw, y + H + .05); };
  const stele = (f, u, v, H, dark, cap) => { const y = h(...f.at(u, v)), p = f.at(u, v), w = H * .34; put(f, u, y - .3, v, w * 1.7, .62, w, null, GRANITE); put(f, u, y + .3, v, w, H, .26, null, dark ? '#4a4b4c' : '#aaa69b'); for (const e of [1, -1]) { const q = f.at(u, v + e * .135); S.face(q[0], y + .34, q[1], w * .96, H * .94, f.yaw + (e < 0 ? PI : 0), uv(C.stone, dark ? .5 : 0, 0, dark ? 1 : .5, 1), '#dcd8cf'); } if (cap) { put(f, u, y + .3 + H, v, w * 1.6, .16, .72, null, GRANITE); put(f, u, y + .46 + H, v, w * 1.2, .14, .46, null, LIGHT); put(f, u, y + .6 + H, v, w * .8, .1, .24, null, GRANITE); } box(p[0], p[1], w * 1.7, w, f.yaw, y + H + .4); };
  const lantern = (f, u, v, s = 1) => { const [x, z] = f.at(u, v), y = h(x, z); S.box(x, y - .3, z, .8 * s, .5, .8 * s, DARK, f.yaw); lathe(S, x, y + .2, z, [[.32 * s, 0], [.17 * s, .16 * s], [.15 * s, .75 * s], [.34 * s, .92 * s], [.34 * s, 1.02 * s]], LIGHT, 8); for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = f.at(u + a * .22 * s, v + b * .22 * s); S.box(p[0], y + .2 + 1.02 * s, p[1], .1 * s, .36 * s, .1 * s, GRANITE, f.yaw); } lathe(S, x, y + .2 + 1.36 * s, z, [[.36 * s, 0], [.52 * s, .06 * s], [.26 * s, .26 * s], [.08 * s, .36 * s], [.12 * s, .46 * s], [.01, .6 * s]], GRANITE, 8); box(x, z, .8 * s, .8 * s, f.yaw, y + 2.2 * s); };
  const post = (f, u, v, H = 1.9) => { const [x, z] = f.at(u, v), y = h(x, z); lathe(S, x, y - .1, z, [[.32, 0], [.3, .28], [.16, .4], [.14, .4 + H * .7], [.24, .5 + H * .7], [.16, .6 + H * .7], [.01, .5 + H]], LIGHT, 8); box(x, z, .5, .5, 0, y + H); };
  const picket = (pts, H, cell, w = 2) => { const L = along(pts, w); for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1]; if (road(a.x, a.z) || road(b.x, b.z)) continue; const ya = h(a.x, a.z) - .06, yb = h(b.x, b.z) - .06; P.quad([a.x, ya, a.z], [b.x, yb, b.z], [b.x, yb + H, b.z], [a.x, ya + H, a.z], W, uv(cell, .005, .01, .995, .99)); if (cell === C.picket && i % 2 === 0) S.box(a.x, ya - .2, a.z, .11, H + .34, .11, '#5a3626'); const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; box(x, z, hypot(b.x - a.x, b.z - a.z), .12, atan2(-(b.z - a.z), b.x - a.x), max(ya, yb) + H, min(ya, yb) - 1); } };
  const ledge = (f, pts, H = .45) => { const L = along(pts.map(p => f.at(...p)), 2.4); for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], y = min(h(a.x, a.z), h(b.x, b.z)); bx(S, (a.x + b.x) / 2, y - .5, (a.z + b.z) / 2, hypot(b.x - a.x, b.z - a.z) + .02, H + .5 + abs(h(a.x, a.z) - h(b.x, b.z)), .32, null, i % 2 ? GRANITE : LIGHT, atan2(-(b.z - a.z), b.x - a.x)); } };
  const arc = (x, z, R, a, b, n = 26, sq = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * PI / 180; return [x + sin(t) * R, z - cos(t) * R * sq]; });

  // 백범김구 묘
  { const f = F('kim'); mound(f, 0, 0, 3.1, 2.2, .55); table(f, 0, 4.7, 2.3, 1.3); put(f, 0, h(...f.at(0, 5.9)) - .1, 5.9, .55, .5, .45, null, GRANITE); lantern(f, 0, 7.6, 1.05); post(f, -3.6, 5); post(f, 3.6, 5); stele(f, 5.4, 4.4, 2, false, true);
    ledge(f, [[-11, 9.6], [-1.8, 9.6]]); ledge(f, [[1.8, 9.6], [11, 9.6]]); ledge(f, [[-11, 9.6], [-11, -6]], .25); ledge(f, [[11, 9.6], [11, -6]], .25);
    const a = f.at(0, 9.8), b = f.at(0, 15); flight(b, a, 3.4); strip([b, [-1616.4, 2369.1], [-1580.9, 2387.4]], 3.4, 3, C.slab, PAVE); picket(arc(-1630, 2357, 27, 126, 330, 40), .85, C.picket); }
  // 삼의사 묘 and the empty grave kept for 안중근 at its left end
  { const f = F('three'); for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 4.8; mound(f, u, -1.2, 1.75, 1.25, .32); table(f, u, 1.9, 1.3, .8, .42); if (i) stele(f, u + 1.55, 1.7, 1.25, true, false); else put(f, u + 1.55, h(...f.at(u, 1.7)) - .1, 1.7, .9, .6, .3, null, LIGHT); }
    lantern(f, 0, 5.2, 1); post(f, -9.8, 2.6, 1.6); post(f, 9.8, 2.6, 1.6); skin(f, -10.4, 10.4, 7.6, 20.2, 2.6, C.slab, null, PAVE);
    // the wall under the terrace with its four carved letters, one half on each side of the stairs
    for (const e of [1, -1]) for (let i = 0; i < 3; i++) { const u = e * (3.4 + i * 3.1), p = f.at(u, 20.6), y = h(...p) + .28; put(f, u, y - 1.5, 20.6, 3.1, 1.5, .5, null, GRANITE); put(f, u, y, 20.6, 3.14, .14, .62, null, LIGHT); box(p[0], p[1], 3.1, .5, f.yaw, y + .14); if (i === 1) for (const s of [0, 1]) { const q = f.at(u + (s - .5) * 1.3, 20.87), k = (e < 0 ? 0 : 2) + s; S.face(q[0], y - 1.06, q[1], 1, 1, f.yaw, uv(C.virtue, k / 4 + .02, .38, k / 4 + .23, .61)); } }
    const a = f.at(0, 20.9), b = [-1436.5, 2408.1]; strip([[-1449.6, 2362.6], b], 3.5, 3, C.slab, PAVE); flight(f.at(0, 25), a, 3.4); }
  // 임정요인 묘
  { const f = F('cabinet'); for (let i = 0; i < 3; i++) { const u = (i - 1) * 6.2; mound(f, u, 0, 1.95, 1.4, .36); table(f, u, 3.2, 1.4, .85, .45); stele(f, u + 2.3, 2.7, 1.5, false, true); } lantern(f, 0, 6.6); ledge(f, [[-13, 8.6], [13, 8.6]], .3); picket([[-1368, 2489], [-1345, 2490.5], [-1322, 2489]], .85, C.picket); }

  // ---- 이봉창 의사 상: white steps and pedestal, a man of bronze about to throw
  { const f = F('statue'), [x, z] = f.at(0, 0), y = h(x, z) + .12; skin(f, -5, 5, -5, 5, 1.7, C.slab, null, PAVE);
    S.tube(x, y - .5, z, 2.7, 2.7, .72, LIGHT, 8); S.tube(x, y + .2, z, 2.1, 2.1, .26, GRANITE, 8); lathe(S, x, y + .46, z, [[1.5, 0], [1.42, .3], [1.22, .36], [1.1, 2.3], [1.3, 2.42], [1.3, 2.62]], LIGHT, 8); put(f, 0, y + 1.35, 1.2, .95, .7, .1, null, '#4c4940'); box(x, z, 3, 3, f.yaw, y + 3);
    const Y = y + 3.08, ball = (u, v, w, R, sy = 1) => { const p = at(f, u, v, w); S.ball(p[0], p[1], p[2], R, BRONZE, 9, sy); };
    // bones from joint to joint, thicker at one end, with round joints: legs apart, the right arm drawn back, the left pointing ahead, an open coat
    put(f, 0, Y - .1, 0, 1.3, .12, 1.1, null, '#57523f'); const limb = (a, b, R0, R1, seg = 10) => { const A = new THREE.Vector3(...at(f, ...a)), D = new THREE.Vector3(...at(f, ...b)).sub(A), l = D.length(), g = new THREE.CylinderGeometry(R1, R0, l, seg, 1), J = new THREE.SphereGeometry(R1 * 1.01, seg, 6); S.geo(g, BRONZE, new THREE.Matrix4().compose(A.clone().addScaledVector(D, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()), new THREE.Vector3(1, 1, 1))); S.geo(J, BRONZE, new THREE.Matrix4().setPosition(...at(f, ...b))); g.dispose(); J.dispose(); };
    limb([-.2, Y + .06, .36], [-.17, Y + .5, .3], .075, .1); limb([-.17, Y + .5, .3], [-.11, Y + .98, .03], .1, .14); limb([.22, Y + .06, -.38], [.19, Y + .5, -.2], .075, .1); limb([.19, Y + .5, -.2], [.11, Y + .98, -.01], .1, .14); for (const [u, v] of [[-.2, .43], [.23, -.31]]) { ball(u, v, Y + .05, .1, .7); ball(u, v + .1, Y + .04, .08, .7); }
    limb([0, Y + .74, -.02], [0, Y + 1.12, 0], .3, .2, 12); limb([0, Y + 1.1, 0], [.02, Y + 1.46, -.04], .19, .225, 12); limb([-.17, Y + 1.5, .02], [.21, Y + 1.53, -.1], .1, .1); limb([.02, Y + 1.5, -.05], [.02, Y + 1.68, 0], .075, .065); ball(.02, .02, Y + 1.76, .105, 1.25); ball(.02, -.01, Y + 1.81, .112, .9);
    limb([.21, Y + 1.53, -.1], [.5, Y + 1.55, -.3], .085, .065); limb([.5, Y + 1.55, -.3], [.52, Y + 1.83, -.36], .062, .045); ball(.52, -.36, Y + 1.88, .06, 1.1); ball(.53, -.35, Y + 1.97, .05, 1.3); limb([-.17, Y + 1.5, .02], [-.3, Y + 1.42, .3], .08, .062); limb([-.3, Y + 1.42, .3], [-.24, Y + 1.5, .56], .06, .042); ball(-.23, .62, Y + 1.51, .05, .8); }

  // ---- signposts, the cast fence at the fork, the court before the museum
  for (const [x, z, a, list] of [[-1408.4, 2461.8, -.47, [0, 1, 2, 3]], [-1535.6, 2400.6, .4, [0, 3, 1]]]) { const y = h(x, z), f = frame(x, z, a); S.box(x, y - .3, z, .16, 2.9, .16, '#5e4231', a); list.forEach((k, i) => { const v = 2.2 - i * .3, d = i % 2 ? -.5 : .5, p = f.at(d, .1); bx(S, p[0], y + v, p[1], 1.25, .27, .06, null, '#6b4a33', a); const q = f.at(d, .135); S.face(q[0], y + v, q[1], 1.25, .27, a, uv(C.words, 0, 1 - (k + 1) / 4 + .01, 1, 1 - k / 4)); }); box(x, z, .2, .2, 0, y + 2.5); }
  picket([[-1549.6, 2403.2], [-1558, 2399.4], [-1572, 2396.6], [-1590, 2400.6]], 1.05, C.rail, 1.7);
  { const f = frame(-1609.2, 2451.2, 1.0965); skin(f, -14.5, 16.5, 10.4, 26.8, 2.6, C.slab, (x, z) => !road(x, z), PAVE); const a = f.at(1, 29.4), b = f.at(1, 26.8); if (!road(...a)) flight(a, b, 31, .16); }
  // stones and low clipped hedges beside the stairs
  for (const [k, u, v, s] of [['statue', 7, 1, 1], ['statue', -6.4, 3, .8], ['gate', 9.6, 3.4, 1.1], ['gate', -9.4, 3.8, .9]]) { const [x, z] = F(k).at(u, v); if (road(x, z)) continue; const g = new THREE.SphereGeometry(.8 * s, 6, 4); S.geo(g, '#8b857a', M.makeScale(1.3, .75, 1).setPosition(x, h(x, z) + .25 * s, z)); g.dispose(); box(x, z, 1.5 * s, 1.2 * s, 0, h(x, z) + .8 * s); }
  return { S, P, solids, parts };
}
