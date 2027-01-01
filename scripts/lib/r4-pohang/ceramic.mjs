// Mungyeong ceramic museum, front matched to visitor photos on korean.visitkorea.or.kr: a grey granite
// hall with rough stone bands, a bowed white upper floor with five tall windows over a green glazed
// mural, an ochre tiled entrance block with a crackle-glaze picture round an arch, and a brick drum
// behind a curved granite wall. To the north a small climbing kiln of clay lumps under a shelter.
// The outline of every part was read from an aerial view. Estimated: heights, the sides and back,
// the mural pattern, the far side of the curved wall, and the size and place of the kiln.
// World frame: x east, z south; MAIN is turned so that its front (local z) faces the car park.
import { createLeveled, addBox, addPolyFrustum, addStrut, walls, edge, ribbon, surface, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, giwaRoof, tone } from './hanok.mjs';
import { lettering, face, cells } from '../r8-andong/parts.mjs';

export const MAIN = { x: 6.4, z: 5.4, ry: -.82, X: 11.2, Z: 7.9 }, DRUM = { x: -12.6, z: -15, r: 8.7, ring: 10.7, cap: 5.4 };
export const KILN = { x: 8.3, z: -27, y: -1.2, ry: .75 };
const FLOOR = .3, GRAN = 0xb3b4b3, GRAN2 = 0x9fa09f, ROUGH = 0x928b82, BRICK = 0xa48263, BRICK2 = 0x846a50, BAND = 0x82604a, OCHRE = 0xbf9f62, WHITE = 0xd3d1ca, LIME = 0xcfc8b9, STONE = 0x9c968b, WOOD = 0x6f5742, PANE = 0x47646c, FRAME = 0x7f8d8a, TOP = 10.2, TEAL = 0x6fa58e, TEALD = 0x4f8472, DARK = 0x4b4843;

export function ceramic() {
  const L = createLeveled({ seed: 61, flat: true, emissive: [1, .82, .52], matte: { rough: .82, metal: .02 } });
  place(L, MAIN, () => { main(L); link(L); entrance(L); bow(L); canopy(L); }); place(L, DRUM, () => drum(L)); place(L, KILN, () => kiln(L));
  return L;
}

/** Granite facing: courses and joints, with rough stone bands every fourth course. */
const BANDS = [1.35, 3.55, 5.75, 7.95];
function granite({ b, d }, e, y1, { s0 = 0, s1 = e.len, y0 = -2.5 } = {}) {
  e.quad(b, s0, s1, y0, .75, .04, GRAN2);
  let y = .75; for (const h of [...BANDS.filter(v => v < y1 - .8), y1 - .3]) { e.quad(b, s0, s1, y, h, 0, (h * 10 | 0) % 2 ? GRAN : tone(GRAN, .975)); e.bar(b, s0, s1, h, h + .3, 0, .09, h > y1 - .5 ? tone(ROUGH, 1.12) : ROUGH);
    for (let k = 1; k < 3; k++) { const v = y + (h - y) * k / 3; e.quad(d, s0, s1, v - .012, v + .012, .012, 0x8b8c8b); } y = h + .3; }
  const n = Math.round((s1 - s0) / 1.1); for (let k = 1; k < n; k++) e.quad(d, s0 + (s1 - s0) * k / n - .01, s0 + (s1 - s0) * k / n + .01, .75, y1 - .3, .011, 0x969796);
}
function pane({ b, d }, e, s, y0, y1, w, { lit = false, cols = 2, rows = 4, o = .03, rim = WHITE } = {}) {
  e.quad(b, s - w / 2, s + w / 2, y0, y1, o, lit ? 0xe6d3a6 : PANE, lit ? GLOW : GLASS);
  for (let i = 0; i <= cols; i++) e.quad(b, s - w / 2 + w * i / cols - .045, s - w / 2 + w * i / cols + .045, y0, y1, o + .03, FRAME);
  for (let i = 0; i <= rows; i++) e.quad(i % rows ? d : b, s - w / 2, s + w / 2, y0 + (y1 - y0) * i / rows - .035, y0 + (y1 - y0) * i / rows + .035, o + .035, FRAME);
  if (rim) e.bar(d, s - w / 2 - .1, s + w / 2 + .1, y0 - .16, y0 - .04, 0, .12, rim);
}

/** Parapet ring: outer face, top and inner face down to the roof. */
function parapet(b, ring, y0, y1, t, hex) {
  const n = ring.length, cx = ring.reduce((s, p) => s + p[0], 0) / n, cz = ring.reduce((s, p) => s + p[1], 0) / n, inn = ring.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz); return [x - (x - cx) / l * t, z - (z - cz) / l * t]; });
  for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], u = inn[i], v = inn[(i + 1) % n], N = [(p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz];
    b.pushQuad(0, [p[0], y1, p[1]], [q[0], y1, q[1]], [v[0], y1, v[1]], [u[0], y1, u[1]], tone(hex, 1.06), [0, 1, 0]); b.pushQuad(0, [u[0], y0, u[1]], [v[0], y0, v[1]], [v[0], y1, v[1]], [u[0], y1, u[1]], tone(hex, .9), N.map(k => -k)); }
}

function main(L) {
  const { b, d } = L, { X, Z } = MAIN, R = [[-X, Z], [X, Z], [X, -Z], [-X, -Z]];
  walls(R, e => {
    granite(L, e, TOP + .55); const c = e.p(e.len / 2, 0, 0), flip = e.p(1, 0)[2] > e.p(0, 0)[2];
    if (c[0] > X - .1) for (const s of [2.2, 5.4, 10.4, 13.6]) for (const [y0, y1] of [[1.8, 3.4], [6.2, 7.8]]) pane(L, e, flip ? s : e.len - s, y0, y1, 1.1, { rows: 2, rim: null, o: .1 });
    if (c[2] < -Z + .1) for (let k = 0; k < 6; k++) for (const y of [1.85, 6.2]) pane(L, e, (k + .5) * e.len / 6, y, y + 1.4, 1.5, { rows: 2, rim: null, o: .1, lit: k === 2 && y > 5 });
  });
  // Flat roof: teal deck, dark membrane over the south-east part, a sunk plant yard at the north corner.
  parapet(b, R, TOP - .5, TOP + .55, .55, 0xa9a39a); const flat = (x0, x1, z0, z1, y, hex) => b.pushQuad(0, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], hex, [0, 1, 0]), x0 = -X + .4, x1 = X - .4, z0 = -Z + .4, z1 = Z - .4;
  flat(x0, .9, -2.6, z1, TOP, TEAL); flat(-4.4, .9, z0, -2.6, TOP, TEALD); flat(.9, x1, z0, z1, TOP + .06, DARK); flat(x0, -4.4, z0, -2.6, TOP - 1.6, 0x3f4742);
  for (const [p, q] of [[[x0, -2.6], [-4.4, -2.6]], [[-4.4, -2.6], [-4.4, z0]]]) b.pushQuad(0, [p[0], TOP - 1.6, p[1]], [q[0], TOP - 1.6, q[1]], [q[0], TOP + .3, q[1]], [p[0], TOP + .3, p[1]], LIME, p[1] === q[1] ? [0, 0, -1] : [-1, 0, 0]);
  addBox(b, .7, 1, TOP, TOP + .25, z0, z1, LIME); addBox(b, -2.2, 1.2, TOP, TOP + 1.8, z0 + .3, z0 + 3.3, 0xc9c7c0); addBox(b, -8.6, -6.6, TOP - .1, TOP + .9, -2.5, -.8, 0xc4c2b9);
  for (let i = 0; i < 3; i++) addBox(d, -1.9 + i * 1.05, -1.1 + i * 1.05, TOP + 1.8, TOP + 2.3, z0 + 1, z0 + 2, 0xb8bab6);
}

/** Low block between drum and hall, behind the entrance. */
function link({ b, d }) {
  const l0 = -20.4, l1 = -MAIN.X, g0 = -3.6, g1 = 7; addBox(b, l0, l1, -2, 6.4, g0, g1, GRAN); addBox(b, l0 - .1, l1, 6.4, 6.7, g0 - .1, g1, ROUGH); addBox(b, l0 + .3, l1, 6.7, 6.78, g0 + .3, g1, TEAL);
  const e = edge([l0, g0], [l1, g0], 1), f = e.p(0, 0, 1)[2] < g0 ? e : edge([l0, g0], [l1, g0], -1); for (const s of [2, 4.6, 7.2]) f.quad(b, s - .7, s + .7, 1.6, 3.4, .03, PANE, GLASS); addBox(d, -15, -13.4, 6.78, 7.6, 0, 1.4, 0xb8bab6);
}

// Entrance block: ochre clay tiles; the crackle picture falls from the left top to the foot of the arch.
const E0 = -21.2, E1 = -11.6, EZ = 9.9, EH = 9.5, AX = 6.0, AW = 1.75, AY = 2.35;
const CURVE = [[0, 7.7], [1.3, 7.5], [2.4, 7.15], [3.5, 6.6], [4.6, 6.1], [6, 5.6], [7.2, 4.85], [8, 3.9], [8.6, 2.6], [8.7, 0]];
const under = s => { let i = 0; while (i < CURVE.length - 2 && s > CURVE[i + 1][0]) i++; const [p, q] = [CURVE[i], CURVE[i + 1]]; return p[1] + (q[1] - p[1]) * Math.min(1, (s - p[0]) / (q[0] - p[0])); };
const arch = (w, up = 0) => [[AX - w, 0], ...Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1 - i / 10); return [AX + Math.cos(a) * w, AY + Math.sin(a) * w + up]; }), [AX + w, 0]];
const inArch = (s, y, w) => Math.abs(s - AX) < w && (y < AY || Math.hypot(s - AX, y - AY) < w);
function entrance({ b, d }) {
  const W = E1 - E0, at = o => (s, y) => [E0 + s, y, EZ + o], N = [0, 0, 1], rng = mulberry32(17), y0 = -.1, A = arch(AW).map(([s, y]) => [s, Math.max(y, y0)]);
  face(b, [[0, y0], A[0], ...A.slice(1, -1), A.at(-1), [W, y0], [W, EH], [0, EH]], at(0), N, OCHRE); b.pushQuad(0, [E0, -2, EZ], [E1, -2, EZ], [E1, y0, EZ], [E0, y0, EZ], STONE, N);
  for (const [x, k] of [[E0, -1], [E1, 1]]) b.pushQuad(0, [x, -2, EZ], [x, -2, 6.6], [x, EH, 6.6], [x, EH, EZ], tone(OCHRE, .92), [k, 0, 0]); addBox(b, E0 - .04, E1 + .04, EH, EH + .12, 6.6, EZ + .05, 0x8a7c62); b.pushQuad(0, [E0, 6.4, 6.6], [E1, 6.4, 6.6], [E1, EH, 6.6], [E0, EH, 6.6], tone(OCHRE, .85), [0, 0, -1]);
  // Tile courses: some tiles a little lighter or darker.
  for (let r = 0; r < 22; r++) { const y = .1 + r * .425; d.pushQuad(0, ...[[0, y], [W, y], [W, y + .03], [0, y + .03]].map(p => at(.012)(...p)), 0x9a7a40, N);
    for (let c = 0; c < 20; c++) { const s = (c + (r % 2) / 2) * W / 20.5; if (rng() < .62 || y < under(s) + .1 || y < under(s + .45) + .1 || y > EH - .45) continue; (rng() < .5 ? b : d).pushQuad(0, ...[[s, y + .03], [s + .44, y + .03], [s + .44, y + .42], [s, y + .42]].map(p => at(.02)(...p)), tone(OCHRE, .84 + rng() * .3), N); } }
  // Crackle: dark clay ground, ochre cells with a paler heart.
  const O = arch(AW + .42); face(b, [[0, .02], ...CURVE.slice().reverse().map(([s, y]) => [s, Math.max(.02, y)]).reverse(), [O.at(-1)[0], .02], ...O.slice(1, -1).reverse(), [O[0][0], .02]], at(.045), N, 0x6c6353);
  const pts = []; for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) pts.push([.45 + c * 1.02 + (r % 2) * .5 + (rng() - .5) * .5, .4 + r * .92 + (rng() - .5) * .45]);
  cells(pts, [.08, .08, W, EH], .11).forEach((c, i) => { let m = [c.reduce((s, p) => s + p[0], 0) / c.length, c.reduce((s, p) => s + p[1], 0) / c.length]; const ok = ([s, y]) => y < under(s) - .1 && !inArch(s, y, AW + .5); if (!ok(m)) return;
    const q = c.map(p => { let v = p, k = 1; while (!ok(v) && k > .3) { k -= .1; v = [m[0] + (p[0] - m[0]) * k, m[1] + (p[1] - m[1]) * k]; } return v; }), hex = tone(0xb99a5e, .85 + rng() * .3); if (!q.every(ok)) return;
    face(b, q, at(.075), N, hex); face(d, q.map(p => [m[0] + (p[0] - m[0]) * .62, m[1] + (p[1] - m[1]) * .62]), at(.1), N, tone(hex, 1.13)); });
  // Arch band, deep reveal, doors at the back, steps.
  const I = A, J = O.map(([s, y]) => [s, Math.max(y, y0)]), z1 = EZ - 1.9;
  for (let i = 0; i + 1 < I.length; i++) { const h = i % 2 ? 0xc9a868 : 0xbb9756; b.pushQuad(0, at(.12)(...I[i]), at(.12)(...I[i + 1]), at(.12)(...J[i + 1]), at(.12)(...J[i]), h, N); const n = [AX - (I[i][0] + I[i + 1][0]) / 2, i ? AY - (I[i][1] + I[i + 1][1]) / 2 : 0, 0]; b.pushQuad(0, at(.12)(...I[i]), at(.12)(...I[i + 1]), [E0 + I[i + 1][0], I[i + 1][1], z1], [E0 + I[i][0], I[i][1], z1], 0xb0a288, n); }
  face(b, I.map(([s, y]) => [s, Math.max(y, .02)]), (s, y) => [E0 + s, y, z1], N, 0x3d4c50, [], GLASS); const x = E0 + AX;
  b.pushQuad(GLOW, [x - 1.2, 3.12, z1 + .04], [x + 1.2, 3.12, z1 + .04], [x + 1, 3.4, z1 + .04], [x - 1, 3.4, z1 + .04], 0xeedcae, N);
  for (const s of [-1.7, -.85, 0, .85, 1.7]) addBox(b, x + s - .04, x + s + .04, .4, Math.abs(s) > 1 ? 2.9 : 3.9, z1, z1 + .08, 0xb9bdbd); addBox(b, x - 1.72, x + 1.72, 2.6, 2.72, z1, z1 + .1, 0xb9bdbd); for (const s of [-.14, .14]) addBox(d, x + s - .02, x + s + .02, 1.3, 2, z1 + .08, z1 + .14, 0x8d9494);
  for (let k = 0; k < 3; k++) addBox(b, x - AW, x + AW, -1, .42 - k * .14, z1, EZ - 1.1 + k * .36, k % 2 ? 0x9c978d : 0xaba69c);
  // Name in white letters at the upper right, three lines.
  ['문경', '도자기', '박물관'].forEach((t, i) => { const z = .95; lettering(b, t, z, (u, v) => at(.09)(W - 2.15 + u + (i ? 0 : .1), EH - 2 - i * 1.18 + v), N, 0xe2e0d9, { w: .075 }); });
  // Round ochre inlay in the paving in front.
  const cx = x + 1.6, cz = EZ + 2.9, C = (r, a) => [cx + Math.cos(a) * r * 1.6, .1, cz + Math.sin(a) * r]; addPolyFrustum(b, { cx, cz, y0: -.8, y1: .06, r0: 2.75, r1: 2.7, sides: 24, hex: 0xb7b5af, sx: 1 }); for (let i = 0; i < 24; i++) { const p = i / 24 * 6.2832, q = (i + 1) / 24 * 6.2832; b.pushTri(0, C(0, 0), C(1.6, p), C(1.6, q), i % 2 ? 0xb58f4c : 0xbd9a5a, [0, 1, 0]); }
}

/** Bowed upper floor on a recessed ground floor with the glazed mural. */
const BN = 5, BOW = Array.from({ length: BN + 1 }, (_, i) => { const t = i / BN; return [E1 + (10.6) * t, 9.85 - 1.45 * t + 2.1 * t * (1 - t)]; }), MUR = BOW.map(([x, z]) => [x, Math.max(7.99, z - 1.15)]);
function bow(L) {
  const { b, d } = L, y0 = 4.35, y1 = 9, rng = mulberry32(23);
  for (let i = 0; i < BN; i++) { const e = edge(BOW[i], BOW[i + 1], edge(BOW[i], BOW[i + 1]).p(0, 0, 1)[2] > BOW[i][1] ? 1 : -1);
    e.quad(b, 0, e.len, y0, y1, 0, WHITE); e.bar(b, 0, e.len, y1, y1 + .18, -.3, .06, 0xb9b7b0); const m = e.len / 2; pane(L, e, m, 5.2, 8.35, 1.42, { cols: 2, rows: 5, lit: i === 1, rim: 0xc0beb6 });
    for (const [s, k] of [[m - .75, 1], [m + .75, -1]]) e.bar(d, Math.min(s, s - k * .07), Math.max(s, s - k * .07), 5.15, 8.4, 0, .1, 0xbfbdb5); e.bar(d, m - .82, m + .82, 8.35, 8.45, 0, .1, 0xbfbdb5);
    const p = BOW[i], q = BOW[i + 1]; b.pushQuad(0, [p[0], y1 + .02, p[1]], [q[0], y1 + .02, q[1]], [q[0], y1 + .02, 6], [p[0], y1 + .02, 6], TEALD, [0, 1, 0]); b.pushQuad(0, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y0, 6], [p[0], y0, 6], 0xa9a79f, [0, -1, 0]);
    // Mural: green glaze tiles with overlapping coloured petals.
    const w = edge(MUR[i], MUR[i + 1], edge(MUR[i], MUR[i + 1]).p(0, 0, 1)[2] > MUR[i][1] ? 1 : -1); w.quad(b, 0, w.len, -2, .6, .05, 0x77756f); w.quad(b, 0, w.len, .6, 3.9, 0, 0x44633f); w.quad(b, 0, w.len, 3.9, y0, .06, 0x3c3631);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) if (rng() < .6) w.quad(r % 2 ? b : d, c * w.len / 4 + .03, (c + 1) * w.len / 4 - .03, .63 + r * .545, .63 + r * .545 + .5, .015, tone(0x4a6b42, .78 + rng() * .5)); }
  const col = [0xa93a30, 0xc7a02f, 0x2d4c86, 0xd0cec6, 0x25272b], P = []; for (let i = 0; i < 24; i++) P.push([.5 + i * .4, 1.75 + (i % 3) * .55 + (rng() - .5) * .3]);
  P.forEach(([s, y], i) => { const r = .4 + rng() * .14, a0 = rng() * 6, at = u => { const t = Math.max(0, Math.min(.999, (u - E1) / 10.6)) * BN, k = t | 0; return MUR[k][1] + (MUR[k + 1][1] - MUR[k][1]) * (t - k) + .05 + (i % 4) * .015; };
    face(b, Array.from({ length: 7 }, (_, j) => { const a = a0 + j / 7 * 6.2832, m = r * (j % 2 ? .82 : 1.08); return [E1 + s + Math.cos(a) * m, y + Math.sin(a) * m]; }), (u, v) => [u, v, at(u)], [0, 0, 1], col[(i * 3 + (i / 5 | 0)) % 5]); });
  for (let i = 0; i < 6; i++) { const t = i / 6 + .06, z = 9.85 - 1.45 * t + 2.1 * t * (1 - t) - .55; addBox(b, E1 + .5 + i * 1.65, E1 + 2 + i * 1.65, -.5, .68 + (i % 2) * .06, z - .3, z + .3, i % 2 ? 0x4c5a35 : 0x546239); }
  const e = BOW.at(-1); addBox(b, e[0] - .1, e[0] + .55, -1, y1, MAIN.Z - .1, e[1] + .25, GRAN);
}

/** Covered walk along the south-east end: white posts, pale sheet roof. */
function canopy({ b, d }) {
  const x0 = 12.6, x1 = 15.4; b.pushQuad(0, [x0 - .5, 3.9, -7], [x1 + .4, 3.35, -7], [x1 + .4, 3.35, 9], [x0 - .5, 3.9, 9], 0xc3cac6, [.2, 1, 0]); b.pushQuad(0, [x0 - .5, 3.8, -7], [x1 + .4, 3.25, -7], [x1 + .4, 3.25, 9], [x0 - .5, 3.8, 9], 0xaab2ae, [0, -1, 0]);
  for (const [z, k] of [[-7, -1], [9, 1]]) b.pushQuad(0, [x0 - .5, 3.8, z], [x1 + .4, 3.25, z], [x1 + .4, 3.38, z], [x0 - .5, 3.92, z], WHITE, [0, 0, k]); for (const [x, y, k] of [[x0 - .5, 3.8, -1], [x1 + .4, 3.25, 1]]) b.pushQuad(0, [x, y, -7], [x, y, 9], [x, y + .16, 9], [x, y + .16, -7], WHITE, [k, 0, 0]);
  for (let i = 0; i < 5; i++) { const z = -6 + i * 3.5; addPolyFrustum(b, { cx: 14, cz: z, y0: -1.5, y1: 3.2, r0: .15, r1: .15, sides: 8, hex: WHITE, capTop: false }); addStrut(b, [14, 2.9, z], [x0 - .2, 3.75, z], .06, WHITE); addStrut(b, [14, 2.9, z], [x1 + .1, 3.25, z], .06, WHITE); }
}

function drum(L) {
  const { b, d } = L, n = 28, { r, ring, cap } = DRUM, C = (q, m = n) => Array.from({ length: m }, (_, i) => [q * Math.cos(i / m * 6.2832), q * Math.sin(i / m * 6.2832)]), H = 9.6;
  walls(C(r), (e, i) => { // Brick skin under a dark metal eave.
    e.quad(b, 0, e.len, -2.5, .8, .05, STONE); e.quad(b, 0, e.len, .8, H, 0, i % 2 ? BRICK : tone(BRICK, .97)); for (const y of [3.4, 6.6]) e.quad(b, 0, e.len, y, y + .5, .02, BAND); for (let y = 1.1; y < H - .3; y += .3) e.quad(d, 0, e.len, y - .012, y + .012, .025, BRICK2);
    e.bar(b, 0, e.len, H - .1, H + .35, 0, .28, 0x4a433d);
  });
  parapet(b, C(r + .28), H - .3, H + .35, .6, 0x5a534c); const T = C(r - .3), I = C(cap, n);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.pushQuad(0, [T[i][0], H - .1, T[i][1]], [T[j][0], H - .1, T[j][1]], [I[j][0], H - .1, I[j][1]], [I[i][0], H - .1, I[i][1]], 0x5a6d61, [0, 1, 0]); }
  addPolyFrustum(b, { cx: 0, cz: 0, y0: H - .1, y1: H + .7, r0: cap, r1: cap, sides: 24, hex: 0xa9a99c, capTop: false }); addPolyFrustum(b, { cx: 0, cz: 0, y0: H + .7, y1: H + .85, r0: cap + .25, r1: cap + .15, sides: 24, hex: 0x86b39f, capTop: false, capBot: true }); addPolyFrustum(b, { cx: 0, cz: 0, y0: H + .85, y1: H + 1.4, r0: cap + .15, r1: .2, sides: 24, hex: TEAL });
  // Curved granite wall: solid toward the car park, open posts and beam on the hall side.
  const O = C(ring), P = C(ring - .45), Q = 7.6; for (let i = 0; i < n; i++) { const j = (i + 1) % n, [p, q, u, v] = [O[i], O[j], P[i], P[j]], N = [p[0] + q[0], 0, p[1] + q[1]], a = (i + .5) / n * 360, solid = a > 108 && a < 330, e0 = edge(p, q), e = (() => { const w = e0.p(.5, 0, 1); return Math.hypot(w[0], w[2]) > ring ? e0 : edge(p, q, -1); })();
    if (solid) granite(L, e, Q); else e.bar(b, 0, e.len, Q - .7, Q, -.45, 0, ROUGH);
    const y0 = solid ? -2.5 : Q - .7; b.pushQuad(0, [u[0], y0, u[1]], [v[0], y0, v[1]], [v[0], Q, v[1]], [u[0], Q, u[1]], tone(GRAN, .85), N.map(k => -k)); b.pushQuad(0, [p[0], Q, p[1]], [q[0], Q, q[1]], [v[0], Q, v[1]], [u[0], Q, u[1]], 0xbab2a5, [0, 1, 0]);
    const k0 = (i + n - 1) % n, a0 = (k0 + .5) / n * 360, was = a0 > 108 && a0 < 330; if (was !== solid) { const k = solid ? 1 : -1; b.pushQuad(0, [p[0], -2.5, p[1]], [u[0], -2.5, u[1]], [u[0], Q, u[1]], [p[0], Q, p[1]], GRAN2, [(q[0] - p[0]) * -k, 0, (q[1] - p[1]) * -k]); }
    if (i % 2 === 0) { const w = i / n * 6.2832, m = ring - .3; addStrut(b, [m * Math.cos(w), Q - .4, m * Math.sin(w)], [(r - .1) * Math.cos(w), Q - .4, (r - .1) * Math.sin(w)], .13, GRAN); if (!solid && !was) addPolyFrustum(b, { cx: m * Math.cos(w), cz: m * Math.sin(w), y0: -2, y1: Q - .7, r0: .24, r1: .22, sides: 7, hex: LIME, capTop: false }); } }
}

/** Climbing kiln: fire box and four clay domes growing uphill, chimney holes at the end. */
export const DOMES = Array.from({ length: 4 }, (_, i) => ({ x: -2.35 + i * 1.75 + i * i * .05, y: .25 + i * .3, r: 1.05 + i * .09, w: 1.35 + i * .1 }));
function kiln(L) {
  const { b, d } = L, CLAY = 0xa9794f, DARK = 0x3a2a20, rng = mulberry32(9);
  // Sloping earth bed.
  const e0 = [-5.6, .05], e1 = [5.2, 1.5]; for (const s of [-1, 1]) b.pushQuad(0, [e0[0], -1.6, s * 2.2], [e1[0], -1.6, s * 2.2], [e1[0], e1[1], s * 1.9], [e0[0], e0[1], s * 1.9], 0x8d7756, [0, .1, s]);
  b.pushQuad(0, [e0[0], e0[1], -1.9], [e1[0], e1[1], -1.9], [e1[0], e1[1], 1.9], [e0[0], e0[1], 1.9], 0x9a8360, [0, 1, 0]); b.pushQuad(0, [e1[0], -1.6, -2.2], [e1[0], -1.6, 2.2], [e1[0], e1[1], 1.9], [e1[0], e1[1], -1.9], 0x8d7756, [1, 0, 0]);
  const dome = (x, y, r, w, h, hex) => {
    const n = 14, m = 5, P = (u, v) => { const a = u * 6.2832, c = Math.max(0, Math.cos(v * 1.5708)) ** .8; return [x + Math.cos(a) * r * c, y + h * Math.sin(v * 1.5708), Math.sin(a) * w * c]; };
    surface(b, (u, v) => P(-u, v), n, m, (u, v) => tone(hex, .9 + .16 * Math.abs(Math.sin(u * 40 + v * 17))));
    // Ends of the clay lumps show as rows of ovals.
    for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { const u = (i + (j % 2) / 2) / 16, v = .1 + j * .2, p = P(u, v), c = [p[0] - x, (p[1] - y) * .6, p[2]], l = Math.hypot(...c), N = c.map(k => k / l), t = [-Math.sin(u * 6.2832), 0, Math.cos(u * 6.2832)], q = .11, o = p.map((k, n) => k + N[n] * .02), up = [0, .085, 0]; if (Math.abs(p[2]) < w * .35) continue; d.pushQuad(0, o.map((k, n) => k - t[n] * q), o.map((k, n) => k - up[n]), o.map((k, n) => k + t[n] * q), o.map((k, n) => k + up[n]), tone(0xbc8a5c, .85 + rng() * .3), N); }
  };
  // Fire box with its stoke mouth.
  dome(-4.2, .1, 1.15, 1.05, 1.15, 0x98694a); addBox(b, -5.52, -4.8, 0, .95, -.55, .55, 0x7c5a43); addBox(b, -5.56, -5.5, .08, .7, -.32, .32, DARK); addBox(d, -5.58, -5.5, .7, .84, -.45, .45, 0x8d8478);
  DOMES.forEach((c, i) => { dome(c.x, c.y, c.r, c.w, 1.35 + i * .07, i % 2 ? CLAY : 0xa27248);
    // Side door of each chamber, half bricked.
    const z = c.w * .97; for (const [w, h, o, hex] of [[.42, .95, .03, 0x7c5a43], [.3, .8, .06, i % 2 ? DARK : 0x86664c]]) { const pts = [[-w, 0], [w, 0], [w, h * .65], [w * .5, h], [-w * .5, h], [-w, h * .65]].map(([x, y]) => [c.x + x, c.y + .05 + y, z + o - y * .16]); for (let k = 1; k < 5; k++) b.pushTri(0, pts[0], pts[k], pts[k + 1], hex, [0, .2, 1]); } });
  const l = DOMES.at(-1); addBox(b, l.x + 1.15, l.x + 1.6, l.y - .3, l.y + 1.9, -1.2, 1.2, 0x8c6648); for (let i = 0; i < 4; i++) addBox(d, l.x + 1.22, l.x + 1.52, l.y + 1.9, l.y + 2, -.95 + i * .52, -.65 + i * .52, DARK);
  // Shelter: log posts, tie beams, one pale gable roof.
  for (const [x0, x1, y] of [[-5.9, 5.6, 4]]) {
    for (const x of [x0 + .5, (x0 + x1) / 2, x1 - .4]) { for (const s of [-1, 1]) { addPolyFrustum(b, { cx: x, cz: s * 3, y0: -1.2, y1: y, r0: .15, r1: .12, sides: 6, hex: WOOD, capTop: false }); addPolyFrustum(d, { cx: x, cz: s * 3, y0: -.3, y1: .15, r0: .3, r1: .25, sides: 6, hex: STONE }); addStrut(d, [x, y - .9, s * 3], [x, y - .1, s * 2.2], .06, WOOD); } addStrut(b, [x, y - .05, -3], [x, y - .05, 3], .11, WOOD); addStrut(b, [x, y, 0], [x, y + 1.3, 0], .09, WOOD); }
    for (const s of [-1, 1]) addStrut(b, [x0, y, s * 3], [x1, y, s * 3], .12, WOOD);
    place(L, { x: (x0 + x1) / 2 }, () => giwaRoof(L, { X: (x1 - x0) / 2 + .25, Z: 4, y: y + .05, h: 1.55, kind: 'matbae', wx: (x1 - x0) / 2 - .4, wz: 3, lift: .12, ridgeLift: .06, nu: 2, flat: true, gap: .75, ribW: .12, rafters: 1.2, ornament: 0, ridgeH: .3, gable: 0x9a7a55, tile: 0xa39a86 }));
  }
}
