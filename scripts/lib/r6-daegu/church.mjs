// Old First Presbyterian Church of Daegu: two storey red brick Gothic hall of
// 1933, long from north to south, with the five storey bell tower of 1937.
import { addBox, addPolyFrustum, addStrut, createLeveled, GLOW } from '../leveled-kit.mjs';
import { group, plane, wall, opening, courses, face, roofPlane, box4 } from './parts.mjs';

const BRICK = 0x8c5143, BRICK2 = 0x744035, MORTAR = 0xa06f61, STONE = 0xc2bbab, STONE2 = 0xa39c8e, ROOF = 0x5d6467, SPIRE = 0x6d8078, FRAME = 0xcac5b6, DOOR = 0x5b3f2e;
const X = 10, Z = 18.8, EAVE = 8.6, RIDGE = 15.6;
const g = (s, y, w, h, o = {}) => ({ pts: opening(s, y, w, h, 'gothic', 3), bars: [2, 4], frame: FRAME, sill: .2, sillHex: STONE, depth: .3, ...o });

/** Raised band of stone round a pointed opening. */
function hood(L, e, h, w = .16, o = .06, B = L.d, hex = STONE) {
  const p = h.pts, cx = (Math.min(...p.map(q => q[0])) + Math.max(...p.map(q => q[0]))) / 2, y0 = Math.min(...p.map(q => q[1])), half = Math.max(...p.map(q => q[0])) - cx, top = Math.max(...p.map(q => q[1])), sp = top - half * 1.732;
  const out = q => q[1] <= sp + .01 ? [q[0] + Math.sign(q[0] - cx) * w, q[1]] : [cx + (q[0] - cx) * (1 + w / half), sp + (q[1] - sp) * (1 + w / half)];
  const run = p.slice(1).concat([p[0]]).filter(q => q[1] >= Math.max(y0, sp - .5));
  if (y0 < sp - .5) { run.unshift([cx + half, sp - .45]); run.push([cx - half, sp - .45]); }
  for (let i = 0; i + 1 < run.length; i++) { const a = run[i], b = run[i + 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < .01) continue; B.pushQuad(0, e.P(...a, o), e.P(...b, o), e.P(...out(b), o), e.P(...out(a), o), hex, e.n); if (B === L.b) L.d.pushQuad(0, e.P(...out(a), 0), e.P(...out(b), 0), e.P(...out(b), o), e.P(...out(a), o), hex, [0, 1, 0]); }
}

/** Buttress in two set-backs with sloping stone caps. */
function buttress(L, e, s, w, y1, d0 = 1, d1 = .6, base = -3) {
  const { b } = L, m = y1 * .52, cap = (y, lo, hi) => { b.pushQuad(0, e.P(s - w / 2 - .04, y, hi + .05), e.P(s + w / 2 + .04, y, hi + .05), e.P(s + w / 2 + .04, y + (hi - lo) * 1.5, lo), e.P(s - w / 2 - .04, y + (hi - lo) * 1.5, lo), STONE, [e.n[0], .8, e.n[2]]); };
  e.bar(b, s - w / 2, s + w / 2, base, m, 0, d0, BRICK, { low: false }); cap(m, d1, d0);
  e.bar(b, s - w / 2, s + w / 2, m, y1, 0, d1, BRICK, { low: false }); cap(y1, 0, d1);
  for (const k of [-1, 1]) b.pushTri(0, e.P(s + k * w / 2, y1, 0), e.P(s + k * w / 2, y1, d1), e.P(s + k * w / 2, y1 + d1 * 1.5, 0), BRICK, [e.dx * k, 0, e.dz * k]);
  e.bar(L.d, s - w / 2 - .06, s + w / 2 + .06, base, .7, d0, d0 + .06, STONE2);
}

function side(L, e, lit) {
  const n = 7, m = .9, w = (e.len - 2 * m) / n, holes = [];
  for (let i = 0; i < n; i++) { const s = m + (i + .5) * w; holes.push(g(s, 4.5, 1.6, 3.5, { lit: lit(i), bars: [2, 4] }), { pts: opening(s, 1.2, 1.4, 2.1, .69, 5), bars: [2, 3], frame: FRAME, sill: .18, sillHex: STONE, depth: .3 }); }
  wall(L, e, [[0, 0], [e.len, 0], [e.len, EAVE], [0, EAVE]], holes, BRICK, { reveal: BRICK2 }); holes.forEach((h, i) => i % 2 || hood(L, e, h));
  courses(L, e, 0, e.len, 1, EAVE - .5, .92, holes, MORTAR, .03);
  e.bar(L.b, 0, e.len, -3, .8, 0, .12, STONE2, { low: false, ends: false }); e.bar(L.b, 0, e.len, 3.75, 3.95, 0, .1, STONE, { ends: false });
  e.bar(L.b, 0, e.len, EAVE - .4, EAVE, 0, .16, BRICK2, { ends: false }); for (let s = .2; s < e.len; s += 1.6) e.bar(L.d, s, s + .8, EAVE - .62, EAVE - .4, 0, .14, BRICK, { ends: false });
  for (let i = 0; i <= n; i++) buttress(L, e, m + i * w, .75, 7.2);
}

function gableWall(L, e, holes, o) {
  wall(L, e, [[0, 0], [e.len, 0], [e.len, EAVE], [e.len / 2, RIDGE], [0, EAVE]], holes, BRICK, { reveal: BRICK2 });
  courses(L, e, .1, e.len - .1, 1, EAVE - .2, .69, holes, MORTAR, .03);
  for (let y = EAVE; y < RIDGE - 1; y += .69) { const t = (y - EAVE) / (RIDGE - EAVE) * e.len / 2 + .3; courses(L, e, t, e.len - t, y, y + .1, .46, holes, MORTAR, .03); }
  e.bar(L.b, 0, e.len, -3, .8, 0, .12, STONE2, { low: false }); e.bar(L.b, 0, e.len, 3.95, 4.13, 0, .1, STONE, { ends: false });
  // stone coping above the roof line
  const c = .45; for (const k of [-1, 1]) { const m = e.len / 2, a = [m + k * (m + .35), EAVE - .35 + .1], p = [m, RIDGE + .1]; const q = (o0, o1, h0, h1, n) => L.b.pushQuad(0, e.P(a[0], a[1] + h0, o0), e.P(p[0], p[1] + h0, o0), e.P(p[0], p[1] + h1, o1), e.P(a[0], a[1] + h1, o1), STONE, n); q(.14, .14, -.1, c, e.n); q(.14, -.4, c, c, [k * .5, .8, 0]); q(-.4, -.4, -.1, c, e.n.map(v => -v)); q(.14, 0, -.1, -.1, [0, -1, 0]); }
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .85, metal: 0 } }), { b, d } = L;
  group(L, 0, 0, -.1316, () => {
    const [s, e, n, w] = box4(-X, X, -Z, Z);
    side(L, e, i => i === 2 || i === 4); side(L, w, i => i === 3 || i === 5);
    // front: one large pointed window with a pair on each side over the entrance, one lancet to the west
    const c = X, front = [g(c - 2.8, 6.3, .85, 3.0, { bars: [2, 4] }), g(c - 1.7, 6.3, .85, 3.6, { bars: [2, 5] }), g(c, 6.2, 1.9, 5.5, { bars: [3, 7], lit: true }), g(c + 1.7, 6.3, .85, 3.6, { bars: [2, 5] }), g(c + 2.8, 6.3, .85, 3.0, { bars: [2, 4] }), g(3.2, 5.0, 1.2, 3.1), { pts: opening(3.2, 1.4, 1.2, 1.9, .16, 4), bars: [2, 3], frame: FRAME, sill: .18, sillHex: STONE }, g(c, 12.7, .7, 1.4, { bars: [1, 1], fill: DOOR })];
    gableWall(L, s, front); front.slice(0, 6).forEach((h, i) => hood(L, s, h, i === 2 ? .2 : .11, .07, L.b)); hood(L, s, front[7]);
    buttress(L, s, .45, .9, 7.4); buttress(L, s, 5.9, .8, 9.6); buttress(L, s, 14.0, .7, 8.8);
    const back = [g(c - 5, 5, 1.4, 3.2), g(c, 5, 1.6, 4.4, { bars: [3, 5] }), g(c + 5, 5, 1.4, 3.2), { pts: opening(c - 5, 1.3, 1.4, 1.9, .2, 4), bars: [2, 3], frame: FRAME }, { pts: opening(c + 5, 1.3, 1.4, 1.9, .2, 4), bars: [2, 3], frame: FRAME }];
    gableWall(L, n, back); for (const q of [.45, 7, 13, 19.55]) buttress(L, n, q, .8, 7.4);
    // roof between the two copings
    const sl = (RIDGE - EAVE) / X, ov = .55, y = EAVE - ov * sl + .1; for (const k of [-1, 1]) roofPlane(L, [k * (X + ov), y, Z - .35], [k * (X + ov), y, -Z + .35], [0, RIDGE + .1, -Z + .35], [0, RIDGE + .1, Z - .35], ROOF, { thick: .18, seam: 1.3, seamHex: 0x4b5255, edge: STONE2 });
    addBox(b, -.2, .2, RIDGE + .05, RIDGE + .28, -Z + .4, Z - .4, ROOF);
    // entrance porch with its own small gable
    const pz = Z + 2.2, p = plane([-2.3, pz], [2.3, pz]), arch = opening(2.3, 1, 2.3, 3.4, 'gothic', 5);
    wall(L, p, [[0, 0], [4.6, 0], [4.6, 4.3], [2.3, 6.1], [0, 4.3]], [{ pts: arch, fill: DOOR, bars: [1, 1], frame: null, sill: 0, depth: .55, deep: true }], BRICK, { reveal: STONE }); hood(L, p, { pts: arch }, .26, .09, b);
    p.quad(d, 2.28, 2.32, 1.05, 4.2, -.53, 0x3a281e); for (const k of [-1, 1]) { for (const h of [1.7, 3.0]) p.quad(d, 2.3 + k * .15 + (k < 0 ? -.85 : 0), 2.3 + k * .15 + (k < 0 ? 0 : .85), h, h + .07, -.53, 0x2f2b28); p.quad(d, 2.3 + k * .12 - .03, 2.3 + k * .12 + .03, 2.0, 2.35, -.52, 0xa58a55); }
    for (const k of [-1, 1]) { p.bar(d, 2.3 + k * 1.75 - .03, 2.3 + k * 1.75 + .03, 3.05, 3.12, 0, .3, 0x2f2b28); p.bar(b, 2.3 + k * 1.75 - .11, 2.3 + k * 1.75 + .11, 2.7, 3.05, .18, .4, 0x8c8069, { glow: true }); }
    for (const k of [-1, 1]) { const q = k > 0 ? plane([2.3, pz], [2.3, Z]) : plane([-2.3, Z], [-2.3, pz]); wall(L, q, [[0, 0], [2.2, 0], [2.2, 4.3], [0, 4.3]], [g(1.1, 2, .6, 1.7, { bars: [1, 3] })], BRICK, { reveal: BRICK2 }); q.bar(b, -.05, 2.2, -3, 1, 0, .1, STONE2, { low: false });
      roofPlane(L, [k * 2.6, 4.12, pz + .2], [k * 2.6, 4.12, Z], [0, 6.2, Z], [0, 6.2, pz + .2], ROOF, { thick: .24, edge: STONE }); }
    p.bar(b, -.06, 1.05, -3, 1, 0, .1, STONE2, { low: false }); p.bar(b, 3.55, 4.66, -3, 1, 0, .1, STONE2, { low: false });
    for (let i = 0; i < 5; i++) addBox(b, -1.7 - i * .06, 1.7 + i * .06, -1.5, 1 - i * .2, pz - (i ? 0 : .5) + (i ? (i - 1) * .32 + .02 : 0), pz + i * .32 + .02, i % 2 ? STONE2 : STONE);
    // gable cross
    addBox(b, -.11, .11, RIDGE + .5, RIDGE + 2.3, Z - .25, Z - .03, STONE); addBox(b, -.55, .55, RIDGE + 1.45, RIDGE + 1.67, Z - .24, Z - .04, STONE);
    tower(L, 7.35, Z - 1.5);
  });
  return L;
}

function tower(L, cx, cz) {
  const { b, d } = L, r = 2.75, T = 24.2, lev = [5.2, 10.4, 15.4, 19.4];
  box4(cx - r, cx + r, cz - r, cz + r).forEach((e, i) => {
    const m = r, holes = [], hidden = i >= 2;
    if (!hidden) holes.push(g(m, 1.5, 1.1, 2.6, { bars: [2, 4] }));
    if (!hidden) holes.push(g(m, 6.3, 1.1, 3.0, { bars: [2, 5] }));
    holes.push(g(m, 11.9, .95, 2.3, { bars: [2, 3], lit: i === 0 }), g(m, 16.4, .8, 1.9, { bars: [1, 1] }));
    const bell = [g(m - .95, 20.3, 1.05, 3.1, { fill: 0x37322e, bars: [1, 1], frame: null }), g(m + .95, 20.3, 1.05, 3.1, { fill: 0x37322e, bars: [1, 1], frame: null })];
    holes.push(...bell);
    wall(L, e, [[0, 0], [e.len, 0], [e.len, T], [0, T]], holes, BRICK, { reveal: BRICK2 }); holes.forEach(h => hood(L, e, h, .14, .06, bell.includes(h) ? b : d));
    courses(L, e, 0, e.len, 1, T - .5, .69, holes, MORTAR, .03);
    for (const h of bell) { const c = (h.pts[0][0] + h.pts[1][0]) / 2; for (let y = 20.5; y < 22.6; y += .42) d.pushQuad(0, e.P(c - .5, y, -.26), e.P(c + .5, y, -.26), e.P(c + .5, y + .2, -.08), e.P(c - .5, y + .2, -.08), 0x847b6c, [e.n[0], .6, e.n[2]]); }
    e.bar(b, -.1, e.len + .1, -3, .9, 0, .14, STONE2, { low: false }); for (const y of lev) e.bar(b, -.05, e.len + .05, y, y + .22, 0, .12, STONE);
    // corner buttresses on both faces, dying into the belfry
    for (const s of [.42, e.len - .42]) { buttress(L, e, s, .8, 18.6, .85, .5); }
    // corbel table and battlement
    e.bar(b, -.12, e.len + .12, T - .35, T, 0, .2, STONE); for (let s = .1; s < e.len - .2; s += .78) e.bar(d, s, s + .4, T - .65, T - .35, 0, .16, BRICK2);
    e.bar(b, -.12, e.len + .12, T, T + .7, -.25, .2, BRICK); for (const [u, v] of [[.75, 1.55], [2.35, 3.15], [3.95, 4.75]]) { e.bar(b, u, v, T + .7, T + 1.3, -.25, .2, BRICK); e.bar(b, u - .05, v + .05, T + 1.3, T + 1.42, -.3, .25, STONE); }
  });
  for (const u of [-1, 1]) for (const v of [-1, 1]) { const x = cx + u * r, z = cz + v * r; addBox(b, x - .42, x + .42, T - .1, T + 1.9, z - .42, z + .42, BRICK); addBox(b, x - .5, x + .5, T + 1.9, T + 2.05, z - .5, z + .5, STONE); addPolyFrustum(b, { cx: x, cz: z, y0: T + 2.05, y1: T + 3.7, r0: .6, r1: .04, sides: 4, hex: STONE, angleOff: Math.PI / 4, capTop: false }); }
  // octagonal metal spire
  addPolyFrustum(b, { cx, cz, y0: T + .3, y1: T + 1.3, r0: 2.5, r1: 2.25, sides: 8, hex: 0x58685f, capTop: false }); addPolyFrustum(b, { cx, cz, y0: T + 1.3, y1: 31.4, r0: 2.4, r1: .1, sides: 8, hex: SPIRE, altHex: 0x65776f, capTop: false });
  b.pushQuad(0, [cx - r, T + .3, cz - r], [cx + r, T + .3, cz - r], [cx + r, T + .3, cz + r], [cx - r, T + .3, cz + r], STONE2, [0, 1, 0]);
  for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; addStrut(d, [cx + Math.cos(a) * 2.42, T + 1.3, cz + Math.sin(a) * 2.42], [cx + Math.cos(a) * .12, 31.4, cz + Math.sin(a) * .12], .05, 0x50615a); }
  addBox(b, cx - .07, cx + .07, 31.2, 33, cz - .07, cz + .07, 0xb9b8b0); addBox(b, cx - .5, cx + .5, 32.2, 32.34, cz - .07, cz + .07, 0xb9b8b0);
}
