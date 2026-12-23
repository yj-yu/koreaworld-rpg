// Andong rest area, Busan-bound side of the Jungang Expressway (36.55324, 128.64197).
// Place and angle: OpenStreetMap (ODbL). The parts and their roofs were read from an aerial view: a
// long flat middle with a ribbed glass roof and a light band along the front, a north part between two
// bowed teal roofs, a bowed teal roof across the south end, two low houses behind and a red deck in
// front. Estimated: heights, facades, colours of the walls, fittings.
// Local frame: x along the front (north), z toward the parking lot (east).
import { addBox, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { newModel, place, glazed, stall, bench, planter, lamp, sides, surf } from './parts.mjs';

export const AZ = Math.atan2(.970, .2425);
const PLASTER = 0xcdc8bb, BAND = 0xe2d6b6, FRAME = 0x565b5c, STONE = 0xa39d91, TEAL = 0x3b6d69, TEALD = 0x2f605e, GREEN = 0x6fa183;
export const PART = { mid: [-27, 11.5, 1, 16.8, 7], north: [14.6, 30.4, -5.2, 17.6, 5.6], link: [11.5, 14.6, 2, 13, 5], south: [-35.6, -27, -6, 17.4, 4.6], shed: [-3.6, 10.4, -13.6, -7.1, 4], store: [-16.5, -6.5, -13.8, -6.8, 3.8] };

/** Panel wall with glass bays between piers. */
function wall({ b, d }, e, top, n, kind, lit = -1) {
  const w = e.len / n; e.quad(b, 0, e.len, 0, top, 0, PLASTER); e.quad(b, 0, e.len, 0, .5, .05, STONE);
  for (let i = 0; i < n; i++) { const a = i * w + .25, c = (i + 1) * w - .25, k = kind(i); if (k === 'plain') { e.quad(d, a, c, .55, .59, .02, 0x9a958a); continue; }
    if (k === 'window') { e.quad(b, a + .3, c - .3, 1.3, top - 1.5, .05, 0x55676f, GLASS); e.bar(d, a + .2, c - .2, 1.16, 1.3, 0, .12, FRAME); e.quad(d, (a + c) / 2 - .04, (a + c) / 2 + .04, 1.3, top - 1.5, .08, FRAME); }
    else glazed({ b, d }, e, a, c, .08, top - 1.3, { cols: 2, o: .05, frame: FRAME, doors: k === 'door' ? [0, 1] : [], sill: k === 'door' ? 0 : .4, lit: () => i === lit }); }
}
const flat = (k, a, c, u, v, y, hex, bucket = 0) => k.pushQuad(bucket, [a, y, u], [a, y, v], [c, y, v], [c, y, u], hex, [0, 1, 0]);
/** Low bowed metal roof; the bow runs across z (or across x). */
function bow({ b, d }, x0, x1, z0, z1, y, h, across = 'z') {
  const n = 6, P = (s, t, o = 0) => across === 'z' ? [x0 + (x1 - x0) * s, y + o + h * Math.sin(Math.PI * t), z0 + (z1 - z0) * t] : [x0 + (x1 - x0) * t, y + o + h * Math.sin(Math.PI * t), z0 + (z1 - z0) * s];
  surf(b, (u, v) => P(u, v), 1, n, TEAL);
  const l = across === 'z' ? x1 - x0 : z1 - z0, m = Math.round(l / 1.1); for (let i = 1; i < m; i++) ribbon(d, [0, .25, .5, .75, 1].map(t => P(i / m, t, .04)), .1, TEALD, { across: across === 'z' ? [1, 0, 0] : [0, 0, 1] });
  for (const s of [0, 1]) for (let i = 0; i < n; i++) { const p = P(s, i / n), q = P(s, (i + 1) / n), N = across === 'z' ? [s ? 1 : -1, 0, 0] : [0, 0, s ? 1 : -1]; b.pushQuad(0, [p[0], y - .4, p[2]], [q[0], y - .4, q[2]], q, p, BAND, N); }
  for (const t of [0, 1]) { const p = P(0, t), q = P(1, t); b.pushQuad(0, [p[0], y - .4, p[2]], [q[0], y - .4, q[2]], q, p, TEALD, across === 'z' ? [0, 0, t ? 1 : -1] : [t ? 1 : -1, 0, 0]); }
  b.pushQuad(0, [x0, y - .4, z0], [x1, y - .4, z0], [x1, y - .4, z1], [x0, y - .4, z1], 0xb9b4a6, [0, -1, 0]);
}

export function build() {
  const L = newModel(15), { b, d } = L;
  addBox(b, -37, 32, -7.5, 0, -6.6, 20.5, STONE); addBox(b, -17.5, 11.4, -7.5, 0, -14.6, -6.6, STONE);
  const box = (p, kinds, ns) => { const [x0, x1, z0, z1, h] = p, s = sides(x0, x1, z0, z1); ['front', 'left', 'right', 'back'].forEach((k, i) => wall(L, s[k], h, ns[i], kinds[i] ?? (() => 'plain'), i ? -1 : 2)); };
  // Middle: glazed front under the light band, ribbed glass roof, green flat roof toward the north.
  box(PART.mid, [i => ['glass', 'door', 'glass'][i % 3], null, i => 'window', i => i % 3 === 1 ? 'plain' : 'window'], [9, 3, 3, 9]);
  { const [x0, x1, z0, z1, h] = PART.mid; flat(b, x0, x1, z0, z1, h - .25, 0x54605a);
    for (const [a, c, u, v] of [[x0, x1, z0, z0 + .3], [x0, x0 + .3, z0, z1], [x1 - .3, x1, z0, z1]]) addBox(b, a, c, h - .3, h + .35, u, v, 0x77776d);
    addBox(b, x0 - .6, x1 + .6, h - 1.1, h + 1.1, z1 - 1.9, z1 + .9, BAND, 0, { bottom: true }); for (let i = 0; i < 9; i++) e9(d, x0 + 2 + i * 4.3, z1 + .92, h);
    flat(b, .6, x1 - .6, z0 + .6, z1 - 3.2, h + .02, GREEN); for (const [a, c, u, v] of [[5.4, 5.7, 2.2, 8.6], [10, 10.3, 2.2, 8.6], [5.4, 10.3, 2.2, 2.5], [5.4, 10.3, 8.3, 8.6]]) addBox(b, a, c, h, h + .9, u, v, 0xb0b59a);
    const r0 = -25, r1 = -.6, u = z0 + 1.2, v = z1 - 3.4, m = (u + v) / 2; for (const s of [-1, 1]) b.pushQuad(GLASS, [r0, h + .3, m + s * (v - u) / 2], [r1, h + .3, m + s * (v - u) / 2], [r1, h + 1.2, m], [r0, h + 1.2, m], 0x4b5f5c, [0, 1, s * .3]);
    for (const x of [r0, r1]) b.pushTri(0, [x, h + .3, u], [x, h + .3, v], [x, h + 1.2, m], 0x7a8580, [x === r0 ? -1 : 1, 0, 0]);
    for (let i = 0; i <= 12; i++) { const x = r0 + (r1 - r0) * i / 12; ribbon(b, [[x, h + .36, u], [x, h + 1.27, m], [x, h + .36, v]], .28, 0xa9b1a8, { across: [1, 0, 0] }); } }
  // Name board on the band, lit from below.
  addBox(b, -9.6, -3.4, 6.45, 7.6, 17.72, 17.9, 0x3f5a58); ribbon(b, [[-9.1, 7.02, 17.93], [-3.9, 7.02, 17.93]], .6, 0xe9e4d4); addBox(b, -26.6, 11.2, 5.7, 5.82, 17, 17.3, 0xf0e6c8, GLOW, { bottom: true });
  // North part: bright green flat roof between two bowed ones.
  box(PART.north, [i => i === 1 ? 'door' : 'glass', i => i === 2 ? 'door' : 'window', i => 'window', null], [4, 6, 6, 4]);
  { const [x0, x1, z0, z1, h] = PART.north; bow(L, x0 - .4, x1 + .4, z0 - .5, .6, h + .3, 1); bow(L, x0 - .4, x1 + .4, 11.6, z1 + .7, h + .3, 1.1); flat(b, x0, x1, .6, 11.6, h + .5, 0x74a985); for (const x of [x0 - .1, x1 - .15]) addBox(b, x, x + .25, h - .3, h + .8, .6, 11.6, PLASTER); addBox(b, 17, 19, h + .5, h + 1.5, 3, 5.4, 0xc9cbc6); }
  box(PART.link, [() => 'glass'], [1, 1, 1, 1]); flat(b, 11.5, 14.6, 2, 13, 5, 0x5c645f);
  // South part under one wide bow.
  box(PART.south, [() => 'glass', null, i => i % 2 ? 'window' : 'plain', () => 'window'], [2, 6, 6, 2]); { const [x0, x1, z0, z1, h] = PART.south; bow(L, x0 - .8, x1 + .3, z0 - .5, z1 + .8, h + .4, 1.5, 'x'); }
  // Service houses behind.
  for (const [p, hex] of [[PART.shed, 0xc3ccd0], [PART.store, 0x445a87]]) { box(p, [i => 'plain', null, null, i => i % 2 ? 'door' : 'window'], [3, 2, 2, 3]); const [x0, x1, z0, z1, h] = p; for (const s of [0, 1]) b.pushQuad(0, [x0 - .4, h, s ? z1 + .4 : z0 - .4], [x1 + .4, h, s ? z1 + .4 : z0 - .4], [x1 + .4, h + 1, (z0 + z1) / 2], [x0 - .4, h + 1, (z0 + z1) / 2], hex, [0, 1, s ? .3 : -.3]); for (const x of [x0, x1]) b.pushTri(0, [x, h, z0], [x, h, z1], [x, h + .9, (z0 + z1) / 2], PLASTER, [x === x0 ? -1 : 1, 0, 0]); }
  // Red deck, blue awning and stalls in front.
  flat(b, -18, 3.5, 17.6, 23.6, .16, 0x74453f); { const s = sides(-18, 3.5, 17.6, 23.6); for (const k of ['front', 'left', 'right']) s[k].quad(b, 0, s[k].len, -5, .16, 0, 0x7d706a); }
  flat(b, -31, -20.4, 18.6, 26, 3.25, 0x4c5c8c); b.pushQuad(0, [-31, 3.18, 18.6], [-20.4, 3.18, 18.6], [-20.4, 3.18, 26], [-31, 3.18, 26], 0x8d97b8, [0, -1, 0]); for (const x of [-30.8, -25.7, -20.6]) for (const z of [18.8, 25.8]) addBox(b, x - .07, x + .07, -5, 3.2, z - .07, z + .07, 0x9aa1a4);
  for (const [i, x] of [-28.4, -23, 7].entries()) stall(L, x, 20, 3, [0x8a6a4c, 0x6e7f68, 0xa88a50][i % 3], 0);
  for (const x of [-15, -10.5, -6, -1.5]) bench(L, x, 20.4, 1.9); planter(L, 14, 23, 19, 20.3);
  for (const x of [-25.4, 25.6]) lamp(L, x, 20.2, 6.5);
  return place(newModel(15), L, 0, 0, 0, AZ);
}
/** Thin upright joint in the light band. */
function e9(k, x, z, h) { k.pushQuad(0, [x - .02, h - 1.05, z], [x + .02, h - 1.05, z], [x + .02, h + 1.05, z], [x - .02, h + 1.05, z], 0xb5a988, [0, 0, 1]); }
