// Munsan Catholic Church, Jinju: the pale blue church of 1937 with its bell tower and flared stair, and the hanok church of 1923.
// Known (https://encykorea.aks.ac.kr/Article/E0069926): reinforced concrete in Gothic style, front 10.205 m, length
// 37.826 m, height 23.370 m; the older church is a tiled timber building now used as a hall. Places and roof outlines from
// an aerial view, form and colours compared with public tourism photographs. Estimated: storey heights, windows, stair, hanok bays.
import { addBox, addPolyFrustum, createLeveled, edge, GLOW } from '../leveled-kit.mjs';
import { group, plane, wall, opening, face, roofPlane, courses } from './parts.mjs';
import { place, boxPts, giwaRoof, stoneBase, frame, C } from './hanok.mjs';

export const SITE = { lat: 35.1724, lon: 128.168831, near: 1100, name: '진주 문산성당', nameEn: 'Munsan Catholic Church, Jinju', gu: '경남 진주시',
  notes: 'Front 10.2 m, length 37.8 m and height 23.4 m from https://encykorea.aks.ac.kr/Article/E0069926; place and roof outlines from an aerial view; form compared with public tourism photographs. Estimated: storey heights, window sizes, the flared stair and the bays of the older hanok church.',
  note: '문산성당의 하늘빛 고딕 성당이 붉은 비늘창 종탑과 나팔처럼 벌어진 앞계단까지 보이고, 앞마당 쪽에 1923년 한옥 성당도 함께 서 있습니다.' };
export const POLY = [[-7, -25], [7, -25], [7.5, 24], [2, 32.5], [2, 47], [-27, 47], [-27, 32.5], [-9, 28], [-7, 10]];
const WALL = 0x9fb2c1, SHADE = 0x8ea3b4, WHITE = 0xd3d5d2, RED = 0x7b3a38, GLASS_ = 0x3d6488, STONE = 0xb1aea7, FL = 3.6, X = 5.1, Z0 = -18.8, Z1 = 12.2, EAVE = 9.6, RIDGE = 11.2, HAN = { x: -12.8, z: 39.4, y: -.1 };
const arch = (s, y, w, h, o = {}) => ({ pts: opening(s, y, w, h, w / 2 - .001, 6), bars: [2, 5], frame: 0x4a4a4c, sill: .16, sillHex: WHITE, depth: .28, glass: GLASS_, ...o });
const rect = (s, y, w, h, o = {}) => ({ pts: opening(s, y, w, h), bars: [2, 2], frame: 0x3f4448, sill: .14, sillHex: WHITE, depth: .2, ...o });

/** White surround of a round headed opening. */
function surround(L, e, h, w = .16, B = L.d) {
  const p = h.pts, xs = p.map(q => q[0]), ys = p.map(q => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, r = Math.max(...xs) - cx, sp = Math.max(...ys) - r;
  const out = q => q[1] <= sp + .01 ? [q[0] + Math.sign(q[0] - cx) * w, q[1]] : [cx + (q[0] - cx) * (1 + w / r), sp + (q[1] - sp) * (1 + w / r)], run = p.slice(1).concat([p[0]]);
  for (let i = 0; i + 1 < run.length; i++) { const [a, b] = [run[i], run[i + 1]]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .01) B.pushQuad(0, e.P(...a, .03), e.P(...b, .03), e.P(...out(b), .03), e.P(...out(a), .03), WHITE, e.n); }
}
/** Scored render: faint block joints, slightly uneven blocks. */
function scored(L, e, s0, s1, y0, y1, holes, step = .62) { courses(L, e, s0, s1, y0, y1, step, holes, 0x8699a8, .03); }

function side(L, e, west) {
  const n = 8, w = (e.len - 1) / n, up = [], low = [];
  for (let i = 0; i < n; i++) { const s = .5 + (i + .5) * w, k = west ? i : n - 1 - i;
    up.push(arch(s, 5.3, 1.05, 3.1, { lit: k % 3 === 1 }));
    if (west && [0, 2, 4, 6, 7].includes(k)) low.push(k % 2 ? rect(s, 1.3, 1.1, 1.1) : arch(s, .1, 1.15, 2.4, { fill: k === 6 ? undefined : 0x5e8d86, bars: [2, 3], frame: 0xb9c6c4, sill: 0 })); else low.push(rect(s, 1.3, 1.1, 1.1)); }
  const all = [...up, ...low]; wall(L, e, [[0, 0], [e.len, 0], [e.len, EAVE], [0, EAVE]], all, WALL, { reveal: WHITE });
  up.forEach(h => surround(L, e, h)); scored(L, e, 0, e.len, .5, EAVE - .4, all);
  e.bar(L.b, 0, e.len, -3, .12, 0, .1, 0x8d9296, { low: false, ends: false }); e.bar(L.b, 0, e.len, FL - .1, FL + .1, 0, .08, WHITE, { ends: false }); e.bar(L.b, 0, e.len, EAVE - .35, EAVE, 0, .16, WHITE, { ends: false });
  for (let i = 0; i <= n; i++) { const s = Math.min(e.len - .24, Math.max(.24, .5 + i * w)); e.bar(L.b, s - .22, s + .22, -3, EAVE - .35, 0, .2, WHITE, { low: false }); e.bar(L.b, s - .22, s + .22, -3, 4.9, .2, .5, i % 2 ? WHITE : 0xcacdcb, { low: false });
    L.b.pushQuad(0, e.P(s - .22, 4.9, .5), e.P(s + .22, 4.9, .5), e.P(s + .22, 5.5, .2), e.P(s - .22, 5.5, .2), WHITE, [e.n[0], 1, e.n[2]]); }
  for (const s of [w * 2.5, w * 6.5]) e.bar(L.d, s - .06, s + .06, 0, EAVE - .1, .02, .14, 0x4e4744);
}

function tower(L, z0, z1) {
  const { b, d } = L, t = 2.1, T = 16.5, box = [plane([-t, z1], [t, z1]), plane([t, z1], [t, z0]), plane([t, z0], [-t, z0]), plane([-t, z0], [-t, z1])];
  box.forEach((e, i) => {
    const m = e.len / 2, back = i === 2, y0 = back ? RIDGE - 1.5 : FL, holes = [];
    if (!back) holes.push({ ...arch(m, FL + .02, i ? 1.9 : 2.2, i ? 3.3 : 3.5, { fill: null, sill: 0, frame: WHITE, bars: [1, 1], depth: .4 }), deep: true, noSill: true }, arch(m, 9.1, 1.0, 2.1, { lit: !i }));
    holes.push(rect(m, 13.2, .95, 1.75, { fill: RED, bars: [1, 1], frame: null }));
    wall(L, e, [[0, y0], [e.len, y0], [e.len, T], [0, T]], holes, i === 1 ? SHADE : WALL, { reveal: WHITE }); holes.slice(0, 2).forEach((h, k) => !back && surround(L, e, h, k ? .15 : .24, L.b)); scored(L, e, .3, e.len - .3, y0 + .4, T - .4, holes);
    const lv = holes.at(-1).pts, a = lv[0][0], c = lv[1][0]; e.bar(b, a - .16, c + .16, 14.95, 15.12, 0, .06, WHITE); for (const s of [a - .16, c]) e.quad(b, s, s + .16, 13.2, 14.95, .04, WHITE);
    for (let y = 13.3; y < 14.9; y += .17) d.pushQuad(0, e.P(a, y, -.17), e.P(c, y, -.17), e.P(c, y + .1, -.05), e.P(a, y + .1, -.05), 0x94504a, [e.n[0], .7, e.n[2]]); e.quad(d, m - .04, m + .04, 13.2, 14.95, -.03, 0x5d2c2b);
    for (const s of [.2, e.len - .2]) e.bar(b, s - .2, s + .2, y0 - (back ? 0 : 0), T, 0, .07, WHITE);
    for (const y of [8.35, 12.35]) if (!back || y > RIDGE) e.bar(b, 0, e.len, y, y + .26, 0, .09, WHITE, { ends: false }); e.bar(b, -.1, e.len + .1, T - .3, T, 0, .16, WHITE);
  });
  // porch ceiling, the red door behind the arch, wall lamps
  b.pushQuad(0, [-t, 7.6, z0], [t, 7.6, z0], [t, 7.6, z1], [-t, 7.6, z1], WHITE, [0, -1, 0]);
  // parapet, pinnacles, slate spire with four small dormers, iron cross
  b.pushQuad(0, [-t, T, z0], [t, T, z0], [t, T, z1], [-t, T, z1], 0x8b8d8c, [0, 1, 0]); const cz = (z0 + z1) / 2;
  for (const u of [-1, 1]) for (const v of [z0, z1]) { const x = u * (t - .18), z = v + (v < cz ? .18 : -.18); addBox(b, x - .24, x + .24, T, T + .85, z - .24, z + .24, WHITE); addPolyFrustum(b, { cx: x, cz: z, y0: T + .85, y1: T + 1.12, r0: .3, r1: .02, sides: 4, hex: WHITE, angleOff: Math.PI / 4, capTop: false }); }
  for (const e of box) e.bar(b, .3, e.len - .3, T, T + .35, -.2, 0, WHITE);
  const S = 0x4a4745, A = Math.PI / 4; addPolyFrustum(b, { cx: 0, cz, y0: T, y1: T + .5, r0: 2.35, r1: 1.95, sides: 4, hex: S, angleOff: A, capTop: false }); addPolyFrustum(b, { cx: 0, cz, y0: T + .5, y1: 20.1, r0: 1.95, r1: .1, sides: 4, hex: S, altHex: 0x55514e, angleOff: A });
  for (let y = T + .8; y < 19.8; y += .32) { const r = 1.95 * (20.1 - y) / 3.1 * .7071 + .03; for (const [u, v] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) d.pushQuad(0, [u * r - v * r, y, cz + v * r + u * r], [u * r + v * r, y, cz + v * r - u * r], [u * r + v * r, y + .03, cz + v * r - u * r], [u * r - v * r, y + .03, cz + v * r + u * r], 0x37353a, [u, .4, v]); }
  for (const [u, v] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const o = 1.28, q = (s, y, k) => [u * k + v * s, y, cz + v * k - u * s]; b.pushQuad(0, q(-.3, T + .5, o), q(.3, T + .5, o), q(.3, T + 1.1, o), q(-.3, T + 1.1, o), 0x3a3130, [u, 0, v]); b.pushTri(0, q(-.38, T + 1.05, o), q(.38, T + 1.05, o), q(0, T + 1.6, o), WHITE, [u, 0, v]); for (const k of [-1, 1]) b.pushQuad(0, q(k * .42, T + 1.02, o + .06), q(0, T + 1.65, o + .06), q(0, T + 1.65, .4), q(k * .42, T + 1.02, .4), S, [v * k, 1, -u * k]); }
  const I = 0x3a3c40; addBox(b, -.05, .05, 20, 23.37, cz - .05, cz + .05, I); addBox(b, -.62, .62, 22.3, 22.4, cz - .05, cz + .05, I); addPolyFrustum(b, { cx: 0, cz, y0: 20.05, y1: 20.4, r0: .16, r1: .16, sides: 6, hex: I });
  for (const [x, y] of [[-.62, 22.35], [.62, 22.35], [0, 23.2]]) { addBox(d, x - .13, x + .13, y - .13, y + .13, cz - .03, cz + .03, I); } for (const k of [-1, 1]) for (const m of [-1, 1]) d.pushQuad(0, [k * .07, 22.35 + m * .42, cz], [k * .1, 22.35 + m * .46, cz], [k * .46, 22.35 + m * .1, cz], [k * .42, 22.35 + m * .07, cz], I, [0, 0, 1]);
}

/** Terrace in front of the doors, then the stair that turns down to the west. */
function terrace(L, z0, z1) {
  const { b, d } = L, W = 5.6, e = [plane([-W, z1], [W, z1]), plane([W, z1], [W, z0]), plane([-W, z0], [-W, z1])];
  e.forEach((p, i) => { const h = i === 0 ? [arch(1.6, .55, 1.15, 1.9, { frame: 0xb9c6c4, bars: [2, 3] })] : []; wall(L, p, [[0, -3], [p.len, -3], [p.len, FL], [0, FL]], h, WALL, { reveal: WHITE }); h.forEach(q => surround(L, p, q, .16, b)); scored(L, p, 0, p.len, .4, FL - .3, h); p.bar(b, -.12, p.len + .12, FL - .25, FL + .02, 0, .14, WHITE); });
  b.pushQuad(0, [-W, FL, z0], [W, FL, z0], [W, FL, z1], [-W, FL, z1], 0xaaa79f, [0, 1, 0]);
  const run = (p, a, c) => { p.bar(b, a, c, FL + .82, FL + .96, -.13, .06, WHITE); p.quad(b, a, c, FL + .82, FL + .96, -.13, WHITE); p.bar(b, a, c, FL, FL + .1, -.13, .04, WHITE); const n = Math.round((c - a) / .42); for (let i = 0; i <= n; i++) { const q = p.P(a + (c - a) * i / n, 0, -.04); if (i % 4 === 0) addBox(b, q[0] - .12, q[0] + .12, FL, FL + 1.02, q[2] - .12, q[2] + .12, WHITE); else { addPolyFrustum(d, { cx: q[0], cz: q[2], y0: FL + .1, y1: FL + .46, r0: .06, r1: .1, sides: 5, hex: WHITE, capTop: false, capBot: false }); addPolyFrustum(d, { cx: q[0], cz: q[2], y0: FL + .46, y1: FL + .82, r0: .1, r1: .05, sides: 5, hex: WHITE, capTop: false, capBot: false }); } } };
  run(e[0], 0, W - 2.4); run(e[0], W + 2.4, 2 * W); run(e[1], 0, e[1].len); run(e[2], 0, e[2].len);
  // flared stair: every step wider than the one above
  const n = 20, G = 0xb4b0a6, y = i => FL * (1 - i / n), z = i => z1 + .5 + i * .31, w = i => 2.4 + 2.3 * (i / n) ** 1.7; b.pushQuad(0, [-2.4, FL, z1], [2.4, FL, z1], [2.4, FL, z(0)], [-2.4, FL, z(0)], G, [0, 1, 0]);
  for (let i = 0; i < n; i++) { const h = y(i + 1), [u, v] = [w(i), w(i + 1)], t = i % 2 ? G : 0xa9a59b;
    b.pushQuad(0, [-u, h, z(i)], [u, h, z(i)], [v, h, z(i + 1)], [-v, h, z(i + 1)], t, [0, 1, 0]); b.pushQuad(0, [-u, h, z(i)], [u, h, z(i)], [u, y(i), z(i)], [-u, y(i), z(i)], 0x8f8b82, [0, 0, 1]);
    for (const k of [-1, 1]) { const p = [k * u, z(i)], q = [k * v, z(i + 1)], o = [k * (u + .3), z(i)], r = [k * (v + .3), z(i + 1)], Q = (m, c, g0, g1, B, hex, nn) => B.pushQuad(0, [m[0], g0[0], m[1]], [c[0], g0[1], c[1]], [c[0], g1[1], c[1]], [m[0], g1[0], m[1]], hex, nn);
      Q(o, r, [-3, -3], [y(i) + .25, h + .25], b, WHITE, [k, 0, .2]); Q(p, q, [h - .3, h - .3], [y(i) + .25, h + .25], b, WHITE, [-k, 0, -.2]); b.pushQuad(0, [p[0], y(i) + .25, p[1]], [q[0], h + .25, q[1]], [r[0], h + .25, r[1]], [o[0], y(i) + .25, o[1]], WHITE, [0, 1, 0]);
      for (const g of [.45, .68, .92]) Q([k * (u + .15), z(i)], [k * (v + .15), z(i + 1)], [y(i) + g, h + g], [y(i) + g + .06, h + g + .06], g > .9 ? b : d, 0x9aa0a2, [k, 0, 0]);
      if (i % 4 === 0 || i === n - 1) { const x = k * (u + .15); addBox(b, x - .15, x + .15, y(i), y(i) + 1.08, z(i) - .15, z(i) + .15, WHITE); addPolyFrustum(d, { cx: x, cz: z(i), y0: y(i) + 1.08, y1: y(i) + 1.34, r0: .16, r1: .05, sides: 6, hex: WHITE }); } } }
}
/** Four petals in a ring, the blind rose beside the tower. */
function rose({ b, d }, e, s, y) { const n = 14, q = (r, a, o) => e.P(s + Math.cos(a) * r, y + Math.sin(a) * r, o); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, c = (i + 1) / n * 6.2832; b.pushQuad(0, q(.68, a, .03), q(.68, c, .03), q(.8, c, .03), q(.8, a, .03), WHITE, e.n); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.pushQuad(0, q(.06, a, .035), q(.42, a - .42, .035), q(.62, a, .035), q(.42, a + .42, .035), WHITE, e.n); } }

function hanok(L) {
  const { b, d } = L, W = 0x6f3530, xs = [-8.4, -5.6, -2.8, 0, 2.8, 5.6, 8.4], zs = [-3, 3];
  stoneBase(L, -9.4, 9.4, -4, 4, -2, .75); for (let i = 0; i < 4; i++) addBox(b, -4.4, -1.2, -1, .6 - i * .19, 4 + i * .32, 4.32 + i * .32, STONE);
  frame(L, { xs, zs, y0: .75, y1: 3.6, r: .15, wood: W, head: .26, sides: { front: ['window', 'window', 'door', 'window', 'window', 'window'], back: 'window', left: 'plaster', right: 'plaster' }, opt: { paper: 0x4d5f66, plaster: 0xd4d3cc, leaves: 4 } });
  // yellow window sashes, lit at evening mass
  const e = edge([-8.4, 3], [8.4, 3], -1); for (const i of [0, 1, 3, 4, 5]) { const s = 1.4 + i * 2.8; for (const k of [-.6, .6]) { d.pushQuad(0, [-8.4 + s + k - .55, 2.0, 3.03], [-8.4 + s + k + .55, 2.0, 3.03], [-8.4 + s + k + .55, 3.2, 3.03], [-8.4 + s + k - .55, 3.2, 3.03], 0xb18d49, [0, 0, 1]); b.pushQuad(i === 3 ? GLOW : 0, [-8.4 + s + k - .46, 2.08, 3.05], [-8.4 + s + k + .46, 2.08, 3.05], [-8.4 + s + k + .46, 3.12, 3.05], [-8.4 + s + k - .46, 3.12, 3.05], i === 3 ? 0x8d8a76 : 0x4d6168, [0, 0, 1]); } }
  giwaRoof(L, { X: 10, Z: 4.5, y: 3.55, h: 2.5, wx: 8.4, wz: 3, g: .45, nu: 6, gap: .75, flat: true, lift: .3, soffit: 0x8a5a48, rafter: 0x6b3a30, rafters: 1.2, ornament: .2, ridgeH: .4 });
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, emissive: [1, .8, .5] }), { b, d } = L;
  side(L, plane([-X, Z0], [-X, Z1]), true); side(L, plane([X, Z1], [X, Z0]), false);
  // front block with its flat top hides the roof
  const F = plane([-X, Z1], [X, Z1]), top = 11.7, dr = [arch(X, FL, 1.7, 2.9, { fill: RED, sill: 0, bars: [2, 1], frame: 0x5d2c2b }), rect(1.6, FL + .9, 1.0, 1.35, { fill: 0x7a3435 }), rect(2 * X - 1.6, FL + .9, 1.0, 1.35, { fill: 0x7a3435 })];
  wall(L, F, [[0, 0], [F.len, 0], [F.len, top], [0, top]], dr, WALL, { reveal: WHITE }); scored(L, F, .3, F.len - .3, 4, top - .4, dr); for (const s of [1.55, F.len - 1.55]) { rose(L, F, s, 9.4); F.bar(b, s - .75, s + .75, FL + 2.45, FL + 2.6, 0, .35, WHITE); }
  for (const s of [.22, F.len - .22]) F.bar(b, s - .22, s + .22, FL, top, 0, .08, WHITE); F.bar(b, 0, F.len, top - .28, top, 0, .14, WHITE); F.bar(b, 0, F.len, 7.6, 7.85, 0, .08, WHITE, { ends: false });
  for (const [p, q] of [[[X, Z1], [X, Z1 - 1.1]], [[-X, Z1 - 1.1], [-X, Z1]], [[X, Z1 - 1.1], [-X, Z1 - 1.1]]]) { const e = plane(p, q); e.quad(b, 0, e.len, EAVE - .4, top, .02, WALL); e.bar(b, -.02, e.len + .02, top - .28, top, 0, .12, WHITE); }
  b.pushQuad(0, [-X, top, Z1 - 1.1], [X, top, Z1 - 1.1], [X, top, Z1], [-X, top, Z1], 0xc3c5c2, [0, 1, 0]);
  // roof: brown metal sheets with standing seams
  const o = .7, s = (RIDGE - EAVE) / X, y = EAVE - o * s + .14; for (const k of [-1, 1]) roofPlane(L, [k * (X + o), y, Z1 - 1.1], [k * (X + o), y, Z0], [0, RIDGE + .14, Z0], [0, RIDGE + .14, Z1 - 1.1], k > 0 ? 0x7a6052 : 0x715a4d, { thick: .16, seam: .8, seamHex: 0x5d4a40, edge: 0x5a4d45 });
  addBox(b, -.16, .16, RIDGE + .06, RIDGE + .28, Z0, Z1 - 1.1, 0x5d4a40);
  // five sided apse
  const a = 3.4, R = [[-X, Z0], [-a, Z0 - 2.4], [0, Z0 - 3.3], [a, Z0 - 2.4], [X, Z0]]; for (let i = 3; i >= 0; i--) { const e = plane(R[i + 1], R[i]), h = [arch(e.len / 2, 5.3, .9, 2.8)]; h.forEach(q => surround(L, e, q)); scored(L, e, 0, e.len, 1, 5, [], 1.24); wall(L, e, [[0, -3], [e.len, -3], [e.len, EAVE], [0, EAVE]], h, WALL, { reveal: WHITE }); e.bar(b, 0, e.len, EAVE - .35, EAVE, 0, .16, WHITE); e.bar(b, 0, e.len, FL - .1, FL + .1, 0, .08, WHITE, { ends: false });
    const v = p => { const m = Math.hypot(p[0], p[1] - Z0) || 1; return [p[0] * 1.13, EAVE - .1, Z0 + (p[1] - Z0) * 1.2]; }; b.pushTri(0, v(R[i]), v(R[i + 1]), [0, RIDGE + .14, Z0], 0x66544a, [R[i][0] + R[i + 1][0], 4, -5]); }
  tower(L, Z1, Z1 + 3.9); terrace(L, Z1, Z1 + 5.4);
  for (const x of [-.8, .8]) addBox(b, x - .1, x + .1, FL + 2.75, FL + 3.05, Z1 + .02, Z1 + .2, 0xd9c79a, GLOW);
  // statue on a granite block in the garden
  addBox(b, -.9, .9, -.6, .25, 27.1, 28.9, 0x9d9a94); addBox(b, -.5, .5, .25, 2.6, 27.5, 28.5, 0xa7a39c); const f = (y0, y1, r0, r1, n = 7) => addPolyFrustum(b, { cx: 0, cz: 28, y0, y1, r0, r1, sides: n, hex: 0xd4d2cb }); f(2.6, 2.75, .42, .42); f(2.75, 4, .36, .3); f(4, 4.6, .32, .27); f(4.6, 4.75, .2, .1); f(4.75, 5.1, .15, .12); addBox(d, -.22, .22, 4.1, 4.3, 28.2, 28.42, 0xcfcdc6);
  place(L, HAN, () => hanok(L));
  return L;
}
export const COLL = () => [[-X - .3, X + .3, Z0, Z1, 11], [-3.4, 3.4, Z0 - 3.2, Z0, 9.6], [-5.6, 5.6, Z1, Z1 + 5.4, FL], [-2.1, -1.5, Z1 + 3.3, Z1 + 3.9, 16], [1.5, 2.1, Z1 + 3.3, Z1 + 3.9, 16], { pts: boxPts(HAN, -9.4, 9.4, -4, 4), h: .65 }, { pts: boxPts(HAN, -8.5, 8.5, -3.1, 3.1), h: 5.5 }];
