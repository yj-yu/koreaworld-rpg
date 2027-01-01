// Jeju Folklore and Natural History Museum, Ildo-dong (1984). Long basalt
// halls under low dark roofs with a pale rim stand round a court with a glass
// house, and a broad double flight of basalt steps climbs from the plaza on the
// south side to a white porch. A hall with a green roof stands apart to the
// south west. Plan after the aerial picture, set on the outline in the regional
// map tiles. Heights, bays and openings are estimates. Front +Z faces south.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { hareubang } from './lib/jeju-kit.mjs';

const b = startModel(1984, [.62, .47, .27]), id = 'jeju-folklore-nature-museum', G = 4, F = G + 3, E = F + 4.7;
const rock = 0x5f6061, rockD = 0x474849, rockL = 0x757575, white = 0xcfcbc0, roofHex = 0x444447, rim = 0xb9b3a8, glass = 0x43555c, frame = 0x4b4a45, green = 0x3f8f74, conc = 0xa39d91;

// Low cap: a bevel up from the eave, then an almost flat top, pale rim all round.
function cap(x0, x1, z0, z1, y, { rise = 1.1, inset = 2.4, over = .7, dots = null } = {}) {
  const a = [x0 - over, x1 + over, z0 - over, z1 + over], ring = (d, h) => [[a[0] + d, h, a[3] - d], [a[1] - d, h, a[3] - d], [a[1] - d, h, a[2] + d], [a[0] + d, h, a[2] + d]];
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, tiers = [ring(0, y + .42), ring(.35, y + .5), ring(inset * .5, y + .5 + rise * .62), ring(inset, y + .5 + rise)];
  addBox(b, a[0], a[1], y, y + .42, a[2], a[3], white, 0, { top: false, bottom: true });
  tiers.forEach((t, k) => { const n = tiers[k + 1]; for (let i = 0; i < 4 && n; i++) { const j = (i + 1) % 4; addQuad(b, t[i], t[j], n[j], n[i], k ? shade(roofHex, .95 + k * .06) : rim); } });
  const top = tiers[3], long = x1 - x0 > z1 - z0, n = Math.max(2, Math.round((long ? x1 - x0 : z1 - z0) / 5)); // felt laid in strips
  for (let i = 0; i < n; i++) { const m = t => long ? [top[0][0] + (top[1][0] - top[0][0]) * t, top[0][2], top[2][2]] : [top[2][2] + (top[0][2] - top[2][2]) * t, top[1][0], top[0][0]], p = m(i / n), q = m((i + 1) / n), h = top[0][1];
    if (long) addQuad(b, [p[0], h, p[1]], [q[0], h, p[1]], [q[0], h, p[2]], [p[0], h, p[2]], jitter(b, roofHex, .06)); else addQuad(b, [p[2], h, q[0]], [p[1], h, q[0]], [p[1], h, p[0]], [p[2], h, p[0]], jitter(b, roofHex, .06)); }
  for (const [x, z] of dots || []) addPolyFrustum(b, { cx: x, cz: z, y0: top[0][1] - .05, y1: top[0][1] + .5, r0: .75, r1: .35, sides: 6, hex: 0xc9ccca });
  return top[0][1];
}
// Basalt blocks between slim white posts, with a clerestory band under the eave.
function wall(f, u0, u1, y0, top, { bay = 6, fine = false, posts = true, band = true, slots = false } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / bay)), w = (u1 - u0) / n, hi = band ? top - .85 : top, h = fine ? .58 : 1.3, rows = Math.max(1, Math.round((hi - Math.max(y0, G - 1)) / h)), lo = Math.max(y0, G - 1), s = (hi - lo) / rows;
  panel(b, f, u0, u1, y0, top, 0, rockD);
  for (let j = 0; j < rows; j++) for (let u = u0; u < u1 - .05;) { let e = u + (fine ? 1.9 : 7) * (.6 + b.rng() * .8); if (u1 - e < .6) e = u1; panel(b, f, u + .018, e - .018, lo + j * s + .018, lo + (j + 1) * s - .018, .03, jitter(b, b.rng() < .25 ? rockL : rock, .15)); u = e; }
  for (let i = 0; i < n; i++) { const a = u0 + i * w, c = a + w;
    if (band) for (let k = 0; k < 2; k++) panel(b, f, a + .15 + k * (w - .15) / 2, a + (k + 1) * (w - .15) / 2, top - .8, top - .08, .035, jitter(b, glass, .15), b.rng() < .4 ? GLOW : 0);
    if (slots && i % 2) { bar(b, f, a + w / 2 - .75, a + w / 2 + .75, F + .9, F + 2.5, .02, .12, white); panel(b, f, a + w / 2 - .62, a + w / 2 + .62, F + 1.02, F + 2.38, .13, jitter(b, glass, .15), GLOW); } }
  if (posts) for (let i = 0; i <= n; i++) bar(b, f, u0 + i * w - .17, u0 + i * w + .17, Math.max(y0, G - 1.2), top, 0, .24, white);
}
const hall = (x0, x1, z0, z1, top, sides, roof) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (const [k, d, l] of [['front', (z1 - z0) / 2, (x1 - x0) / 2], ['back', (z1 - z0) / 2, (x1 - x0) / 2], ['left', (x1 - x0) / 2, (z1 - z0) / 2], ['right', (x1 - x0) / 2, (z1 - z0) / 2]]) if (sides[k]) wall(wallFrame(k, d, cx, cz), -l, l, 0, top, { ...sides[k] });
  return cap(x0, x1, z0, z1, top, roof); };
const along = (n, f) => Array.from({ length: n }, (_, i) => f(i)), O = {};

// Halls round the court. West and south wings form one L with a row of domes.
const W = [-34.5, -21.6, -21, 35.2], S = [-34.5, 17.8, 19.6, 35.2];
hall(...W, E, { left: O, right: { posts: false } }, { dots: along(11, i => [-28, -10 + i * 3.75]) });
hall(S[0] + 13, S[1], S[2], S[3], E - .012, { back: { posts: false }, right: O }, { dots: along(10, i => [-22 + i * 4.1, 27.6]) });
hall(-28.4, 2.4, -46, -15, E + .8, { left: { slots: true }, right: O, back: { slots: true }, front: { posts: false } }, { rise: 1.4, inset: 3.4 });
hall(12.9, 27.2, -31.4, 6, E + .1, { left: { posts: false }, right: O, back: O }, { dots: along(8, i => [20, -23 + i * 3.4]) });
hall(22.3, 38.4, 10, 52, E, { left: { fine: true, posts: false, band: false, slots: true }, right: { slots: true }, back: O, front: { fine: true, posts: false, slots: true } }, { rise: 1.3, inset: 2.8, dots: along(5, i => [31, 19 + i * 3.3]) });
hall(51.6, 66, 5, 34, G + 4.6, { left: O, right: O, back: O, front: O }, {});
// Green flat links, the blue service roof and the low rooms to the west.
const slab = (x0, x1, z0, z1, y, hex, wallHex = conc) => { addBox(b, x0, x1, 0, y, z0, z1, wallHex, 0, { top: false }); addBox(b, x0 - .1, x1 + .1, y, y + .3, z0 - .1, z1 + .1, rim); addQuad(b, [x0 + .3, y + .31, z1 - .3], [x1 - .3, y + .31, z1 - .3], [x1 - .3, y + .31, z0 + .3], [x0 + .3, y + .31, z0 + .3], hex); };
slab(2.4, 12.9, -30.6, -17.8, G + 5.4, 0x2f6b4c); slab(12, 22.3, 6, 20.2, G + 5.2, 0x7fae8c); slab(17.8, 22.3, 20.2, 40.6, G + 4.2, 0x86b194);
slab(38.4, 46.8, 17, 41.6, G + 3.4, 0x4f738f); slab(38.4, 48, 10.6, 16.6, G + 3.8, 0xaab0ae); slab(-41.2, -34.5, 3.4, 19.6, G + 3.4, roofHex, rock); slab(-41.2, -34.5, 19.8, 31, G + 2.6, 0x9fb7a9);
for (let i = 1; i < 7; i++) addBox(b, 38.5, 46.7, G + 3.72, G + 3.8, 17 + i * 3.5 - .06, 17 + i * 3.5 + .06, 0x3e5c74);

// Court: grit, planting, a long glass house and a small pale pavilion.
addQuad(b, [-21.6, G + .06, 19.6], [22, G + .06, 19.6], [22, G + .06, -17.8], [-21.6, G + .06, -17.8], 0x787460);
for (let i = 0; i < 9; i++) { const x0 = -20 + i * 1.62, mid = i < 5 ? 0 : .5, y = G + 3.4 - mid; addQuad(b, [x0, y, 19.4], [x0 + 1.56, y + .35, 19.4], [x0 + 1.56, y + .35, -1.6], [x0, y, -1.6], jitter(b, 0x5f7a88, .16)); addBox(b, x0 - .04, x0 + .04, y - .1, y + .42, -1.6, 19.4, 0xb4bcbe); }
panel(b, wallFrame('back', 1.6, -12.7), -7.3, 7.3, G, G + 3.6, 0, 0x4d6570, GLOW); panel(b, wallFrame('right', 7.3, -12.7, 8.9), -10.5, 10.5, G, G + 2.9, .1, 0x4d6570); for (let i = 0; i < 8; i++) bar(b, wallFrame('back', 1.6, -12.7), -7.3 + i * 2.08 - .05, -7.3 + i * 2.08 + .05, G, G + 3.5, 0, .1, 0xb4bcbe);
addBox(b, -3.4, 3.8, G, G + 3, 1, 7.4, conc, 0, { top: false }); addBox(b, -3.9, 4.3, G + 3, G + 3.35, .5, 7.9, 0xb59a88, 0, { bottom: true });
for (const [x, z, r] of [[-15, -7, 1.7], [-8, -10, 1.3], [-1, -7, 1.9], [6, -3, 1.4], [8, 9, 1.5], [6, 14.6, 1.8]]) addBlob(b, { x, y: G + r * .5, z, rx: r * 1.2, ry: r * .8, rz: r, sub: 1, jit: .24, hex: r > 1.6 ? 0x4c5836 : rock, seed: Math.round(r * 90 + z) });

// South front: open glazed ground level under the main floor, basalt above.
const sf = wallFrame('front', S[3]), n = 7, w = (S[1] - S[0]) / n;
panel(b, sf, S[0], S[1], 0, E, -.6, rockD); addBox(b, S[0], S[1], F - .35, F, S[3] - .7, S[3] + .12, white, 0, { bottom: true });
wall(sf, S[0], -6.4, F, E, { fine: true, bay: w }); wall(sf, 10.6, S[1], F, E, { fine: true, bay: w });
for (let i = 0; i < 4; i++) { const a = S[0] + i * w; for (let k = 0; k < 4; k++) { const p = a + .3 + k * (w - .3) / 4; panel(b, sf, p, p + (w - .6) / 4, G - .6, F - .4, -.55, jitter(b, 0x34474d, .15), k % 2 ? GLOW : 0); } bar(b, sf, a - .17, a + .17, 0, F, -.5, .24, white); }
// Glass lift tower beside the steps.
{ const x0 = -9.6, x1 = -6.7, z0 = S[3] + .3, z1 = S[3] + 3; addBox(b, x0, x1, G - 1.6, F + 5, z0, z1, 0x7fa0a4); for (const x of [x0, (x0 + x1) / 2, x1]) for (const z of [z0, z1]) addBox(b, x - .06, x + .06, G - 1.6, F + 5, z - .06, z + .06, 0xc4cccc); for (let i = 0; i < 6; i++) addBox(b, x0 - .05, x1 + .05, G - .4 + i * 1.6, G - .3 + i * 1.6, z0 - .05, z1 + .05, 0xc4cccc); addBox(b, x0 - .15, x1 + .15, F + 5, F + 5.2, z0 - .15, z1 + .15, white); }
// Porch: a thin white roof on four posts before a dark glazed hall.
const P0 = -5.6, P1 = 9.8, pz = 42.4, pw = wallFrame('front', S[3], 2.1);
panel(b, pw, -8.5, 8.5, F, E, .02, 0x2f3231);
for (let i = 0; i < 9; i++) { const a = -7.6 + i * 1.69; panel(b, pw, a + .05, a + 1.64, F + .08, F + 2.5, .06, jitter(b, glass, .12), i % 2 ? GLOW : 0); bar(b, pw, a - .04, a + .04, F, F + 3.7, .06, .16, 0x9da2a0); }
bar(b, pw, -7.7, 7.7, F + 2.5, F + 2.64, .06, .18, 0x9da2a0); panel(b, pw, -7.6, 7.6, F + 2.64, F + 3.7, .06, 0x465a63, GLOW);
addBox(b, P0 - .5, P1 + .5, F + 3.75, F + 4.35, S[3], pz, white, 0, { bottom: true }); addBox(b, P0 - .1, P1 + .1, F + 4.35, F + 4.6, S[3], pz - .4, roofHex);
for (const x of [P0 + .2, P0 + 4, P1 - 4, P1 - .2]) addBox(b, x - .24, x + .24, F, F + 3.8, pz - 1, pz - .5, white, 0, { top: false });
{ const f = wallFrame('front', pz - .62, 2.1); bar(b, f, -3.5, 3.5, F + 2.75, F + 3.72, 0, .1, 0x2f5f86); signText(b, f, '제주민속자연사박물관', 0, F + 2.95, .56, { d: .12, hex: 0xe6e8e6 }); for (const x of [-2.4, 2.4]) addBox(b, 2.1 + x - .2, 2.1 + x + .2, F + 3.7, F + 3.75, 38.6, 39, 0xe6cf9c, GLOW, { bottom: true }); }

// Two flights of basalt steps, planter walls and planting in between.
const L1 = G + 1.4, step = 0x666564; addBox(b, -6.4, 10.6, 0, F, S[3], 44.6, rock); paving(b, -6.3, 10.5, S[3], 44.5, F + .015, { size: 3.2, hex: 0x86827a, joint: .02 });
steps(b, { u: 2.1, w: 15.4, edge: 44.6, y0: L1, y1: F, n: 9, tread: .42, hex: step, cheek: false, base: 0 });
addBox(b, -13.4, 14, 0, L1, 44.6, 56.4, rock); paving(b, -13.3, 13.9, 48.4, 56.3, L1 + .015, { size: 3.6, hex: 0x86827a, joint: .02 });
steps(b, { u: .3, w: 27.4, edge: 56.4, y0: G - 1.25, y1: L1, n: 16, tread: .42, hex: step, cheek: false, base: 0 });
const block = (x0, x1, z0, z1, top, plant) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; addBox(b, x0 + .04, x1 - .04, 0, top, z0 + .04, z1 - .04, plant ? 0x565840 : rockD);
  for (const [k, d, l] of [['front', (z1 - z0) / 2, (x1 - x0) / 2], ['left', (x1 - x0) / 2, (z1 - z0) / 2], ['right', (x1 - x0) / 2, (z1 - z0) / 2]]) wall(wallFrame(k, d - .03, cx, cz), -l, l, 0, top, { fine: true, posts: false, band: false });
  if (plant) for (let i = 0; i < 3; i++) addBlob(b, { x: x0 + (x1 - x0) * (.25 + i * .25), y: top + .25, z: cz + (i % 2 ? .22 : -.2) * (z1 - z0), rx: (x1 - x0) * .2, ry: .55, rz: (z1 - z0) * .26, sub: 1, jit: .2, hex: 0x47542f, seed: 30 + i + Math.round(x0) }); };
block(-12.6, -7.2, 40.4, 52.6, F + .9, true); block(-4.7, -1.4, 46.6, 51.4, L1 + 1.3, true); block(8.2, 13.6, 44.8, 54, L1 + 1.4, true); block(14, 21.6, 41.6, 53.6, G + 2.3, true);
for (const x of [-6.6, 3.4]) handrail(b, [[x, F, 44.7], [x, L1, 48.4]], { h: .9, step: 2, rails: 2, hex: 0xa8adad }); for (const x of [-4.4, 5]) handrail(b, [[x, L1, 56.5], [x, G - 1.1, 63.2]], { h: .9, step: 2.3, rails: 2, hex: 0xa8adad });
addBox(b, -4, -2.1, L1 + .55, L1 + 1.05, 51.4, 51.5, 0x3b3835); signText(b, wallFrame('front', 51.5, -3.05), '박물관', 0, L1 + .65, .3, { d: .02, hex: 0xd8b45a });

// The separate hall with the green roof, down on the plaza.
{ const x0 = -51.6, x1 = -24, z0 = 40.8, z1 = 60, y = G + 5.2; hall0(x0, x1, z0, z1, y); slabTop(x0, x1, z0, z1, y); addBox(b, -33.6, -28, 0, G + 3.6, 60, 64.2, rock); addBox(b, -33.8, -27.8, G + 3.6, G + 3.9, 59.9, 64.4, white); addQuad(b, [-33.4, G + 3.92, 64], [-28.2, G + 3.92, 64], [-28.2, G + 3.92, 60], [-33.4, G + 3.92, 60], green); }
function hall0(x0, x1, z0, z1, y) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const [k, d, l] of [['front', (z1 - z0) / 2, (x1 - x0) / 2], ['back', (z1 - z0) / 2, (x1 - x0) / 2], ['left', (x1 - x0) / 2, (z1 - z0) / 2], ['right', (x1 - x0) / 2, (z1 - z0) / 2]]) wall(wallFrame(k, d, cx, cz), -l, l, 0, y, { slots: false, bay: 5.5 }); }
function slabTop(x0, x1, z0, z1, y) { addBox(b, x0 - .4, x1 + .4, y, y + .7, z0 - .4, z1 + .4, white, 0, { bottom: true }); addQuad(b, [x0, y + .71, z1], [x1, y + .71, z1], [x1, y + .71, z0], [x0, y + .71, z0], green); for (const [a, c, d, e] of [[x0 - .4, x1 + .4, z1, z1 + .4], [x0 - .4, x1 + .4, z0 - .4, z0], [x0 - .4, x0, z0, z1], [x1, x1 + .4, z0, z1]]) addBox(b, a, c, y + .7, y + .95, d, e, white); }
{ const f = wallFrame('right', 27.6 / 2, -37.8, 50.4); for (let i = 0; i < 3; i++) { panel(b, f, -2.6 + i * 1.8, -.95 + i * 1.8, G - 1.2, G + 1.6, .05, glass, GLOW); } bar(b, f, -3, 3.1, G + 1.6, G + 1.9, 0, 1.6, white); }

// Stone grandfathers and two lamps at the foot of the steps.
for (const x of [-12.2, 12.8]) { const y = G - 1.2; addBox(b, x - .8, x + .8, 0, y + .5, 65, 66.6, rockD); hareubang(b, x, 65.8, y + .5, 1.35, rock); }
for (const x of [-16, 16.4]) { addPolyFrustum(b, { cx: x, cz: 64, y0: 0, y1: G + 2.6, r0: .09, r1: .06, sides: 6, hex: 0x575b5a }); for (const s of BOTH) addPolyFrustum(b, { cx: x + s * .4, cz: 64, y0: G + 2.4, y1: G + 2.85, r0: .2, r1: .2, sides: 6, hex: 0xe6dcb8, bucket: GLOW, capBot: true }); }
await finishModel(b, id, { quantum: .004, fine: 1 });
