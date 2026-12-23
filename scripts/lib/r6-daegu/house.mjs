// The three missionary houses on Cheongna Hill (about 1906 to 1910): two storey
// red brick in American bond, sash windows under segmental brick heads, gable
// roofs with shed dormers, raised wooden porches. Front of the local frame is +z.
import { addBox, addPolyFrustum, addStrut, createLeveled, GLOW } from '../leveled-kit.mjs';
import { group, plane, wall, opening, courses, face, roofPlane } from './parts.mjs';

let BRICK = 0x8d5647, BRICK2 = 0x784538, MORTAR = 0xa27264;
const bricks = (a, b, c) => { [BRICK, BRICK2, MORTAR] = [a, b, c]; };
const WHITE = 0xd6d2c6, STONE = 0xa7a195, JOINT = 0x7c766b, WOOD = 0xcdc8ba, DARK = 0x3d4344;

/** Sash window under a segmental head of upright bricks. */
const sash = (s, y, w = 1.05, h = 1.75, lit = false) => ({ pts: opening(s, y, w, h, .13, 4), bars: [3, 4], sill: .16, sillHex: BRICK2, frame: WHITE, lit });
function heads(L, e, holes) {
  for (const { pts } of holes) {
    const ss = pts.map(p => p[0]), y1 = Math.max(...pts.map(p => p[1])), a = Math.min(...ss) - .06, b = Math.max(...ss) + .06, n = 7;
    e.bar(L.d, a, b, y1 + .01, y1 + .22, 0, .035, BRICK2);
    for (let i = 1; i < n; i++) e.quad(L.d, a + (b - a) * i / n - .008, a + (b - a) * i / n + .008, y1 + .02, y1 + .21, .04, MORTAR);
    e.quad(L.d, a, b, (y1 + Math.max(...pts.map(p => p[1] === y1 ? 0 : p[1]))) / 2, y1 + .01, .02, BRICK2);
  }
}

/** Brick face on a stone or concrete base, with bond courses and a saw-tooth band. */
function brick(L, e, eave, holes, o) {
  const { b, d } = L, { floor, band, peak = null, down = 3, base = STONE, rough = true } = o;
  const line = peak ? [[0, floor], [e.len, floor], [e.len, eave], [peak[0], peak[1]], [0, eave]] : [[0, floor], [e.len, floor], [e.len, eave], [0, eave]];
  wall(L, e, line, holes, BRICK, { depth: .16, reveal: BRICK2 });
  heads(L, e, holes);
  courses(L, e, 0, e.len, floor + .36, eave - .05, .46, holes, MORTAR, .03);
  if (peak) for (let y = eave + .3; y < peak[1] - .5; y += .46) { const t = (y - eave) / (peak[1] - eave), l = peak[0] * t + .1, r = e.len - (e.len - peak[0]) * t - .1; courses(L, e, l, r, y, y + .1, .46, holes, MORTAR, .03); }
  // base in squared stones, standing out a little
  e.bar(b, -.06, e.len + .06, -down, floor, 0, .08, base, { low: false });
  if (rough) for (let r = 0, y = -.25; y < floor - .1; y += .42, r++) { e.quad(d, 0, e.len, y, y + .03, .086, JOINT); for (let s = .5 + (r % 2) * .45; s < e.len - .2; s += .95 + ((r * 7 + Math.round(s * 3)) % 4) * .12) e.quad(d, s, s + .03, y + .03, Math.min(floor, y + .42), .086, JOINT); }
  if (peak && o.plainGable) { for (let i = 0; i < 260; i++) { const r = v => { const x = Math.sin(i * v + e.len) * 9871.3; return x - Math.floor(x); }, y = floor + .1 + Math.floor(r(12.9) * (peak[1] - floor - .4) / .153) * .153, t = Math.max(0, (y - eave) / (peak[1] - eave)), l = peak[0] * t + .15, w = e.len - (e.len - peak[0]) * t - .4 - l; if (w < .3) continue; const q = l + r(78.2) * w; if (holes.some(h => { const ss = h.pts.map(p => p[0]), ys = h.pts.map(p => p[1]); return q > Math.min(...ss) - .4 && q < Math.max(...ss) + .15 && y > Math.min(...ys) - .3 && y < Math.max(...ys) + .3; })) continue; e.quad(d, q, q + .22, y, y + .1, .008, i % 3 ? BRICK2 : 0xb98a66); } return; }
  e.bar(b, -.02, e.len + .02, band, band + .16, 0, .07, BRICK2, { ends: false });
  for (let s = .05; s < e.len - .12; s += .24) e.bar(d, s, s + .12, band - .1, band, 0, .06, BRICK, { ends: true });
}

/** Porch of white posts and rails on a stone base. Opening for steps at `stair` = [x, side]. */
function porch(L, { x0, x1, z0, z1, floor, top, high, posts, stair, roofHex, seam, low = 0, gable = false }) {
  const { b, d } = L;
  addBox(b, x0, x1, floor - .22, floor, z0, z1, 0xa99f8d); addBox(b, x0 + .1, x1 - .1, -3, floor - .22, z0, z1 - .1, STONE);
  for (let x = x0 + .7; x < x1 - .3; x += .9) d.pushQuad(0, [x, 0, z1 - .094], [x + .03, 0, z1 - .094], [x + .03, floor - .22, z1 - .094], [x, floor - .22, z1 - .094], JOINT, [0, 0, 1]);
  const post = (x, z) => { addBox(b, x - .09, x + .09, floor, top, z - .09, z + .09, WOOD); addBox(d, x - .14, x + .14, floor, floor + .18, z - .14, z + .14, WOOD); addBox(d, x - .14, x + .14, top - .16, top, z - .14, z + .14, WOOD); for (const k of [-1, 1]) if (x + k * .5 > x0 && x + k * .5 < x1) addStrut(d, [x, top - .5, z], [x + k * .45, top - .05, z], .035, WOOD); };
  posts.forEach(x => post(x, z1 - .14)); for (const x of [posts[0], posts.at(-1)]) post(x, z0 + .12);
  addBox(b, x0, x1, top, top + .24, z1 - .24, z1 - .04, WOOD, 0, { bottom: true });
  for (const x of [x0 + .05, x1 - .23]) addBox(b, x, x + .18, top, top + .24, z0, z1 - .1, WOOD, 0, { bottom: true });
  b.pushQuad(0, [x0, top + .02, z0], [x1, top + .02, z0], [x1, top + .02, z1 - .1], [x0, top + .02, z1 - .1], WOOD, [0, -1, 0]);
  const rail = (p, q) => {
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .16)), ax = Math.abs(q[0] - p[0]) > .1;
    for (const y of [floor + .12, floor + .88]) addStrut(b, [p[0], y, p[1]], [q[0], y, q[1]], .035, WOOD);
    for (let i = 1; i < n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n, w = .018; d.pushQuad(0, ax ? [x - w, floor + .12, z] : [x, floor + .12, z - w], ax ? [x + w, floor + .12, z] : [x, floor + .12, z + w], ax ? [x + w, floor + .88, z] : [x, floor + .88, z + w], ax ? [x - w, floor + .88, z] : [x, floor + .88, z - w], WOOD, ax ? [0, 0, 1] : [1, 0, 0]); }
  };
  for (let i = 0; i + 1 < posts.length; i++) if (!(stair.side === 'front' && stair.bay === i)) rail([posts[i] + .1, z1 - .14], [posts[i + 1] - .1, z1 - .14]);
  for (const [x, k] of [[posts[0], 'left'], [posts.at(-1), 'right']]) if (stair.side !== k) rail([x, z0 + .2], [x, z1 - .24]);
  // steps with low side walls
  const n = Math.max(3, Math.round((floor + low) / .17)), rise = (floor + low) / n;
  if (stair.side === 'front') {
    const a = posts[stair.bay], c = posts[stair.bay + 1];
    for (let i = 1; i < n; i++) addBox(b, a, c, -2.5, floor - i * rise, z1 + (i - 1) * .28, z1 + i * .28, i % 2 ? 0xb1ab9e : 0xa7a194);
    for (const x of [a - .16, c]) b.pushQuad(0, [x, -2.5, z1], [x, floor - .1, z1], [x, .2 - low, z1 + n * .28 - .2], [x, -2.5, z1 + n * .28 - .2], STONE, [Math.sign(x - (a + c) / 2), 0, 0]);
    for (const x of [a, c]) { addStrut(d, [x, floor + .85, z1 - .1], [x, .85 - low, z1 + (n - 1) * .28], .03, DARK); addStrut(d, [x, -low, z1 + (n - 1) * .28], [x, .86 - low, z1 + (n - 1) * .28], .025, DARK); }
  } else {
    const k = stair.side === 'right' ? 1 : -1, x = k > 0 ? x1 : x0;
    for (let i = 1; i < n; i++) addBox(b, x + k * (i - 1) * .28, x + k * i * .28, -2.5, floor - i * rise, z0 + .35, z1 - .25, i % 2 ? 0xb1ab9e : 0xa7a194);
  }
  if (gable) {
    const m = (x0 + x1) / 2, r = high, o = .3;
    roofPlane(L, [x0 - o, top + .14, z1 + o], [x0 - o, top + .14, z0], [m, r, z0], [m, r, z1 + o], roofHex, { thick: .12, seam });
    roofPlane(L, [x1 + o, top + .14, z1 + o], [x1 + o, top + .14, z0], [m, r, z0], [m, r, z1 + o], roofHex, { thick: .12, seam });
    const e = plane([x0, z1 - .06], [x1, z1 - .06]); face(b, e, [[0, top + .2], [e.len, top + .2], [e.len / 2, r - .1]], [], 0, WOOD);
    for (let s = .3; s < e.len - .2; s += .3) e.quad(d, s, s + .02, top + .24, top + .24 + (r - top - .4) * (1 - Math.abs(s - e.len / 2) / (e.len / 2)), .01, 0x9a9486);
  } else {
    roofPlane(L, [x0 - .3, top + .2, z1 + .3], [x1 + .3, top + .2, z1 + .3], [x1 + .3, high, z0], [x0 - .3, high, z0], roofHex, { thick: .12, seam });
    for (const x of [x0 + .06, x1 - .06]) b.pushTri(0, [x, top + .2, z0], [x, top + .2, z1], [x, high - .1, z0], WOOD, [Math.sign(x - (x0 + x1) / 2), 0, 0]);
  }
}

function door(L, e, s, floor, w = 1.1) {
  e.bar(L.b, s - w / 2 - .12, s + w / 2 + .12, floor, floor + 2.75, 0, .05, WHITE); e.quad(L.b, s - w / 2, s + w / 2, floor + .02, floor + 2.1, .06, 0x5b4636);
  e.quad(L.b, s - w / 2, s + w / 2, floor + 2.2, floor + 2.62, .06, 0x53605f, GLOW);
  e.quad(L.d, s - w / 2 + .15, s + w / 2 - .15, floor + 1, floor + 1.95, .07, 0x46555c); for (const y of [.15, .55]) e.quad(L.d, s - w / 2 + .15, s + w / 2 - .15, floor + y, floor + y + .3, .07, 0x6d5442);
}

/** Shed dormer on the slope facing side k (+1 front, -1 back). */
function dormer(L, o, k, x0, x1, n, inset = .35) {
  const { eave, ridge, zr, zf, zb, hex, seam } = o, z = k > 0 ? zf - inset : zb + inset, slope = (ridge - eave) / Math.abs((k > 0 ? zf : zb) - zr), foot = eave + inset * slope;
  const head = foot + 1.75, e = k > 0 ? plane([x0, z], [x1, z]) : plane([x1, z], [x0, z]), w = Math.min(1, (e.len - .3) / n - .18), holes = [];
  for (let i = 0; i < n; i++) holes.push({ pts: opening((i + .5) * e.len / n, foot + .42, w, 1.1), bars: [3, 2], sill: .07, sillHex: WHITE, frame: WHITE, depth: .08, lit: false });
  wall(L, e, [[0, foot - .1], [e.len, foot - .1], [e.len, head], [0, head]], holes, 0xb9b3a4, { depth: .08 });
  courses(L, e, 0, e.len, foot + .2, head, .22, holes, 0x9a9486, .015);
  // roof runs up to the main slope a little below the ridge
  const top = ridge - .28, zt = zr + k * (ridge - top) / slope, ov = .38;
  const p = [[x0 - .25, head + .02, z + k * ov], [x1 + .25, head + .02, z + k * ov], [x1 + .25, top + .06, zt], [x0 - .25, top + .06, zt]];
  roofPlane(L, ...p, hex, { thick: .12, seam });
  for (const x of [x0, x1]) L.b.pushQuad(0, [x, foot - .1, z], [x, head, z], [x, top, zt], [x, top - .05, zt], 0xada797, [Math.sign(x - (x0 + x1) / 2), 0, 0]);
}

function chimney(L, x, z, y0, y1, w = .62, dz = .9) {
  addBox(L.b, x - w / 2, x + w / 2, y0, y1, z - dz / 2, z + dz / 2, BRICK2); addBox(L.b, x - w / 2 - .07, x + w / 2 + .07, y1 - .28, y1 - .1, z - dz / 2 - .07, z + dz / 2 + .07, BRICK); addBox(L.b, x - w / 2 - .03, x + w / 2 + .03, y1, y1 + .08, z - dz / 2 - .03, z + dz / 2 + .03, STONE);
  for (const k of [-.2, .2]) addPolyFrustum(L.d, { cx: x, cz: z + k, y0: y1 + .08, y1: y1 + .4, r0: .11, r1: .09, sides: 6, hex: 0xa86a50 });
}

/** Main volume. X half length, zb..zf depth, ridge along x. */
function body(L, o, { front, back, left, right }) {
  const { X, zf, zb, eave, ridge, zr, hex, seam, slate, floor } = o, { d } = L, over = .55, slope = (ridge - eave) / (zf - zr);
  brick(L, plane([-X, zf], [X, zf]), eave, front, o); brick(L, plane([X, zb], [-X, zb]), eave, back, o);
  brick(L, plane([X, zf], [X, zb]), eave, right, { ...o, peak: [zf - zr, ridge] }); brick(L, plane([-X, zb], [-X, zf]), eave, left, { ...o, peak: [zr - zb, ridge] });
  for (const k of [1, -1]) {
    const ze = k > 0 ? zf + over : zb - over, y = eave - over * slope + .16, r = ridge + .16, p = [[-X - .5, y, ze], [X + .5, y, ze], [X + .5, r, zr], [-X - .5, r, zr]];
    roofPlane(L, ...p, hex, { thick: .16, seam, seamHex: 0x42463f, edge: o.edge ?? WHITE });
    if (slate) { // diamond slates, drawn as crossed lines
      const len = 2 * X + 1, run = Math.hypot(ze - zr, r - y), at = (s, t) => [-X - .5 + s, y + (r - y) * t / run + .012, ze + (zr - ze) * t / run], w = .012;
      for (const g of [1, -1]) for (let s = -run; s < len + run; s += .62) { let a = [s, 0], c = [s + g * run, run]; const cut = (p1, p2) => { const f = v => (v - p1[0]) / (p2[0] - p1[0]); let t0 = 0, t1 = 1; for (const v of [0, len]) { const t = f(v), inside = q => q[0] >= 0 && q[0] <= len; if (t > 0 && t < 1) { if (!inside(p1)) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); } } const m = t => [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t]; return [m(t0), m(t1)]; };
        [a, c] = cut(a, c); if (a[0] < -.01 || a[0] > len + .01 || c[0] < -.01 || c[0] > len + .01) continue; d.pushQuad(0, at(a[0] - w, a[1]), at(a[0] + w, a[1]), at(c[0] + w, c[1]), at(c[0] - w, c[1]), slate, [0, 1, k]); }
    }
    // gutter and pipes
    addBox(L.b, -X - .5, X + .5, y - .16, y - .04, ze - .05, ze + .07, o.edge ?? WHITE);
    for (const x of [-X + .15, X - .15]) addBox(d, x - .04, x + .04, .1, y, (k > 0 ? zf + .1 : zb - .18), (k > 0 ? zf + .18 : zb - .1), o.edge ?? WHITE);
  }
  addBox(L.b, -X - .52, X + .52, ridge + .12, ridge + .26, zr - .13, zr + .13, hex);
}

/** Switzer house: stone base from the old town wall, metal roof, porch on the right of the front. */
export function switzer() {
  bricks(0x8d5647, 0x784538, 0xa27264);
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 } });
  group(L, 0, 0, -.6137, () => {
    const o = { X: 7.2, zf: 3.5, zb: -5.8, zr: -1.15, floor: 1.15, band: 4.25, eave: 5.35, ridge: 9.5, hex: 0x62665f, seam: .5, down: 4 }, y = 1.95, u = 5.75;
    body(L, o, {
      front: [sash(1.5, y), sash(3.1, y, 1.05, 1.75, true), sash(5.4, y), sash(12.9, y)],
      back: [sash(2, y), sash(5, y), sash(8.6, y + .4, .8, 1.2), sash(12, y)],
      right: [sash(2.3, y), sash(6.6, y), sash(3.3, u), sash(5.9, u, 1.05, 1.75, true)],
      left: [sash(2.6, y), sash(6.9, y), sash(3.4, u), sash(6, u)] });
    door(L, plane([-7.2, 3.5], [7.2, 3.5]), 10.2, o.floor);
    porch(L, { x0: 1.1, x1: 7.2, z0: 3.5, z1: 5.8, floor: 1.15, top: 3.75, high: 4.75, posts: [1.3, 3.2, 5.1, 7], stair: { side: 'front', bay: 0 }, roofHex: o.hex, seam: .5, low: .7 });
    dormer(L, o, 1, -3, 3.2, 4); dormer(L, o, -1, -2.6, 2.6, 3);
    chimney(L, -5, -1.4, 7.5, 10.6); chimney(L, 4.6, -2.6, 7, 10.3);
  });
  return L;
}

/** Chamness house: long north to south, steep slate roof down to the ground floor, wide shed dormers east and
 * west, porch along the west side, white deck at the south end. The north gable follows a photo, the plan, both
 * chimneys, the west dormer and the deck an aerial view (looked at only). East and south sides estimated. */
export function chamness() {
  bricks(0xa56b4b, 0x86503a, 0xb68f72);
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 } }), { b, d } = L, INK = 0x35332f;
  group(L, 0, 0, -85 * Math.PI / 180, () => {
    const o = { X: 8.4, zf: 4.9, zb: -4.9, zr: 0, floor: .3, band: 3.05, eave: 3.6, ridge: 8.8, hex: 0x5f5a53, slate: 0x4c4843, seam: 0, down: 4, base: 0x9d978b, rough: false, plainGable: true, edge: INK };
    const dark = (s, y, w, h, bars = [3, 4]) => ({ pts: opening(s, y, w, h, .12, 4), bars, sill: .17, sillHex: BRICK2, frame: INK });
    body(L, o, {
      front: [dark(1.6, 1.05, 1.05, 1.65), dark(3.6, 1.05, 1.05, 1.65), dark(8.4, 1.05, 1.05, 1.65), dark(12.4, 1.05, 1.05, 1.65), dark(15.2, 1.05, 1.05, 1.65)],
      back: [dark(2, 1.05, 1.05, 1.65), dark(4.6, 1.05, 1.05, 1.65), dark(8.2, 1.35, .8, 1.2), dark(12, 1.05, 1.05, 1.65), dark(14.8, 1.05, 1.05, 1.65)],
      right: [dark(2.2, 1.05, 1.1, 1.65), dark(4.1, 4.55, .85, 1.4), dark(5.7, 4.55, .85, 1.4)],
      left: [{ pts: opening(3.45, 1.35, 1.55, 1.55, .775, 8), bars: [4, 3], sill: .17, sillHex: BRICK2, frame: INK }, dark(5.35, 1.55, .5, .75, [2, 3]), dark(8.1, 1.2, .85, 1.0, [3, 3]), dark(4.0, 4.55, .8, 1.4), dark(5.4, 4.55, .8, 1.4)] });
    // North gable: panelled cream door under a transom, stone steps, brick arch ring, vent, dark barge boards.
    const n = plane([-8.4, -4.9], [-8.4, 4.9]);
    n.quad(b, .8, 1.8, .45, 2.95, .02, BRICK2); n.quad(b, .88, 1.72, .5, 2.5, .035, 0xc9c0ab); n.quad(b, .88, 1.72, 2.56, 2.87, .035, 0x56625f); for (const [a, c] of [[.7, .88], [1.72, 1.9]]) n.quad(d, a - .02 + (a > 1 ? .02 : .1), c, .45, 2.95, .045, 0xb4aa94);
    for (const [s0, s1, y0, y1] of [[.96, 1.26, .62, 1.3], [1.34, 1.64, .62, 1.3], [.96, 1.26, 1.45, 2.38], [1.34, 1.64, 1.45, 2.38]]) n.quad(d, s0, s1, y0, y1, .045, 0xb8ae98);
    for (let i = 0; i < 3; i++) addBox(b, -8.4 - .35 * (i + 1), -8.4 - .35 * i, -1, .42 - i * .15, -4.35, -2.75, i % 2 ? 0x958f82 : 0xa49e91);
    for (let i = 0; i < 11; i++) { const a = i / 10 * Math.PI, c = [Math.cos(a), Math.sin(a)], P = (r, q) => n.P(3.45 + c[0] * r - c[1] * q, 2.125 + c[1] * r + c[0] * q, .02); d.pushQuad(0, P(.82, -.1), P(.82, .1), P(1.05, .12), P(1.05, -.12), i % 2 ? BRICK2 : 0xb27a58, n.n); }
    for (const s of [4.0, 5.4]) for (let i = 0; i < 6; i++) n.quad(d, s - .42 + i * .14, s - .3 + i * .14, 5.99, 6.24, .02, i % 2 ? BRICK2 : 0xb27a58);
    n.quad(b, 4.75, 5.05, 7.9, 8.0, .02, 0x4c3a30); n.quad(b, 3.1, 5.2, .0, .28, .03, 0xa6a196);
    for (const x of [-8.95, 8.82]) for (const k of [1, -1]) { const p = (z, y) => [x + (x < 0 ? -.02 : .15), y, z * k], q = 5.2 / 4.9; b.pushQuad(0, p(5.5, 3.6 - .6 * q - .16), p(0, 8.65), p(0, 9.02), p(5.5, 3.6 - .6 * q + .2), INK, [Math.sign(x), 0, 0]); }
    dormer(L, o, 1, -4.0, 5.2, 6, .5); dormer(L, o, -1, -3, 6, 5, .5);
    porch(L, { x0: -1.2, x1: 5.8, z0: 4.9, z1: 6.9, floor: .75, top: 2.5, high: 3.02, posts: [-1.05, .7, 2.3, 3.9, 5.65], stair: { side: 'front', bay: 1 }, roofHex: o.hex, seam: 0, low: 1.7 });
    door(L, plane([-8.4, 4.9], [8.4, 4.9]), 9.9, .5, 1);
    // white deck beside the south gable
    addBox(b, 8.4, 10.7, .55, .75, -4.9, .3, 0xa39a88, 0, { bottom: true }); for (const [x, z] of [[10.6, -4.8], [10.6, -2.3], [10.6, .2], [8.55, -4.8], [8.55, .2]]) addBox(b, x - .08, x + .08, -2.5, 1.75, z - .08, z + .08, WHITE);
    for (const y of [.9, 1.65]) { addBox(b, 10.55, 10.65, y, y + .08, -4.9, .3, WHITE); for (const z of [-4.85, .15]) addBox(b, 8.4, 10.6, y, y + .08, z, z + .1, WHITE); } for (let i = 1; i < 26; i++) d.pushQuad(0, [10.6, .9, -4.9 + i * .2], [10.6, .9, -4.86 + i * .2], [10.6, 1.65, -4.86 + i * .2], [10.6, 1.65, -4.9 + i * .2], WHITE, [1, 0, 0]);
    chimney(L, -7.1, 1.35, 6, 9.9, .95, 1.05); chimney(L, 1.3, .35, 8, 10.1, .7, 1.1);
  });
  return L;
}
