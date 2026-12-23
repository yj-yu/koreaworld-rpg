// Busan City Hall complex, Yeonsan-dong (1998): 26 floor tower, council hall and police agency.
// From general knowledge, not checked against a source: 26 floors above ground; city hall, council
//   and metropolitan police stand side by side, and which map outline is which.
// Plan, axis and roof heights of the tower (95 m) and police block (47.5 m): the game map (OpenStreetMap, ODbL).
// Estimated: facade layout, council height and drum, podium, crown, canopy, colours, lit rooms.
import { createLeveled, GLASS, GLOW, addStrut, edge, lathe, ribbon, slab, walls, railing } from '../leveled-kit.mjs';
import { blend, doors, facade, hash, offset, rect, roof, steps, turn } from './common.mjs';

const STONE = 0xcbc5b8, STONE2 = 0xb7b0a3, DARK = 0x8e8a82, GLS = 0x4f6b7b, STEEL = 0xb3babd;
export function build() {
  const L = createLeveled({ emissive: [1, .88, .68] }), { b, d } = L;
  // Local x runs north-north-east along the axis, local z faces the plaza (east-south-east).
  const A = -59 * Math.PI / 180, T = turn(A), ring = (x0, x1, z0, z1) => rect(x0, x1, z0, z1).map(p => T(...p));
  const P = (x, y, z) => { const [u, v] = T(x, z); return [u, y, v]; };
  const box = (B, x0, x1, y0, y1, z0, z1, hex, { bucket = 0, bottom = false, top = true } = {}) => {
    const r = ring(x0, x1, z0, z1); walls(r, e => e.quad(B, 0, e.len, y0, y1, 0, hex, bucket));
    if (top) slab(B, r, y1, hex, { bucket }); if (bottom) slab(B, r, y0, hex, { bucket, down: true });
  };
  // Tower: corner blocks in stone, wide window bays, a glazed slot on the plaza and rear fronts.
  const X = 25.7, Z = 24.5, FH = 3.55, Y0 = 9.8, FL = 23, TOP = Y0 + FL * FH;       // about 91.5 m
  walls(ring(-X, X, -Z, Z), (e, i) => {
    const front = i % 2 === 0, c = front ? 6.4 : 7.2, L0 = e.len;
    for (const [s0, s1] of [[0, c], [L0 - c, L0]]) {
      e.quad(b, s0, s1, -4, TOP + 3.5, .5, STONE); for (const s of [s0, s1]) b.pushQuad(0, e.p(s, 0, -.4), e.p(s, TOP + 3.5, -.4), e.p(s, TOP + 3.5, .5), e.p(s, 0, .5), STONE);
      for (let f = 0; f < 25; f++) { const y = 3.2 + f * FH, m = (s0 + s1) / 2, on = hash(i, f, s0) < .1; e.quad(f % 1 ? d : b, m - .75, m + .75, y, y + 1.9, .53, on ? 0x7f969f : 0x40525d, on ? GLOW : GLASS); d.pushQuad(0, e.p(m - .85, y - .06, .5), e.p(m - .85, y - .06, .72), e.p(m + .85, y - .06, .72), e.p(m + .85, y - .06, .5), STONE2, [0, 1, 0]); e.quad(d, m - .04, m + .04, y, y + 1.9, .56, 0xaab0b0); }
      for (let f = 0; f < 26; f += 2) e.quad(d, s0, s1, 2.2 + f * FH, 2.3 + f * FH, .515, 0x9d978b);
    }
    const slot = front ? 8.2 : 0, m = L0 / 2;
    const bays = front ? [[c, m - slot / 2], [m + slot / 2, L0 - c]] : [[c, L0 - c]];
    bays.forEach(([s0, s1], q) => facade(L, e, { s0, s1, y0: Y0, floors: FL, fh: FH, wall: STONE, glass: GLS, band: 1.35, bay: 5.2, pier: .8, depth: .3, mull: 2.6, lit: .13, seed: i * 7 + q }));
    if (front) {
      for (let f = 0; f < FL + 1; f++) for (const [s0, s1] of [[m - slot / 2, m], [m, m + slot / 2]]) { const y = Y0 + f * FH, on = hash(f, i, s0) < .22; e.quad(b, s0, s1, y, y + FH - .5, -.9, on ? 0x86a0aa : blend(0x5b8095, 0x87a5b3, hash(i, f, s1)), on ? GLOW : GLASS); e.quad(b, s0, s1, y + FH - .5, y + FH, -.85, 0x7f939c); }
      for (const s of [m - slot / 2, m + slot / 2]) b.pushQuad(0, e.p(s, Y0, -.9), e.p(s, TOP + 3.5, -.9), e.p(s, TOP + 3.5, .2), e.p(s, Y0, .2), STONE2);
      for (let k = 1; k < 6; k++) e.bar(d, m - slot / 2 + k * slot / 6 - .06, m - slot / 2 + k * slot / 6 + .06, Y0, TOP, -.9, -.6, STEEL);
    }
    e.quad(b, c, L0 - c, TOP, TOP + 3.5, .12, STONE);
    // Ground arcade: glazed hall behind square columns.
    e.quad(b, c, L0 - c, -4, .4, -2.2, DARK); slab(b, [e.p(c, 0, .5), e.p(L0 - c, 0, .5), e.p(L0 - c, 0, -2.3), e.p(c, 0, -2.3)].map(p => [p[0], p[2]]), Y0, STONE2, { down: true });
    const n = 7, w = (L0 - 2 * c) / n; for (let k = 0; k < n; k++) for (const [y0, y1] of [[.4, 4.9], [5.2, Y0]]) { const on = hash(k, i, y0) < .5; e.quad(b, c + k * w, c + (k + 1) * w, y0, y1, -2.2, on ? 0x7f969f : 0x4b6473, on ? GLOW : GLASS); } e.quad(b, c, L0 - c, 4.9, 5.2, -2.15, STEEL);
    for (let k = 1; k < n; k++) { const s = c + k * w; e.bar(b, s - .55, s + .55, -4, Y0, -.9, .2, STONE); } for (let k = 1; k < n * 3; k++) e.quad(d, c + k * w / 3 - .05, c + k * w / 3 + .05, .4, Y0, -2.12, STEEL);
  });
  const crown = ring(-X, X, -Z, Z); roof(b, offset(crown, .5), TOP + 3.5 - 1.1, { wall: STONE, t: .8 });
  // Crown: set back plant floor with louvres and a thin flat hat.
  walls(ring(-17, 17, -15, 15), e => { e.quad(b, 0, e.len, TOP + 2.3, TOP + 8.6, 0, 0x9aa1a1); for (let k = 1; k < 8; k++) e.quad(d, .5, e.len - .5, TOP + 2.6 + k * .7, TOP + 2.8 + k * .7, .1, 0x7e8687); });
  box(b, -19.5, 19.5, TOP + 8.6, TOP + 9.5, -17.5, 17.5, STONE, { bottom: true }); box(b, -7, 7, TOP + 9.5, TOP + 11, -7, 7, 0xa9adaa);
  addStrut(b, P(12, TOP + 9.5, -10), P(12, TOP + 17, -10), .16, STEEL); railing(d, [P(-7, TOP + 11, -7), P(7, TOP + 11, -7), P(7, TOP + 11, 7), P(-7, TOP + 11, 7), P(-7, TOP + 11, -7)], { gap: 7, bars: 1 });
  // Plaza side podium with a curved glass front and a wide canopy.
  const bow = z => 9 * (1 - (z / 19) ** 2), arc = Array.from({ length: 9 }, (_, k) => { const x = -19 + k * 38 / 8; return T(x, Z + 1.2 + bow(x)); }), pod = [T(-19, Z + .6), T(19, Z + .6), ...arc.slice().reverse()];
  roof(b, pod, 8.3, { up: .9, wall: STONE, top: 0xa4a6a2 });
  walls(pod, (e, i) => { if (i === 0) return; e.quad(b, 0, e.len, -4, .35, 0, DARK); const on = i % 3 === 0; for (const [y0, y1] of [[.35, 3.9], [4.2, 7.9]]) e.quad(b, 0, e.len, y0, y1, -.05, on ? 0x7f969f : blend(GLS, 0x86a5b2, hash(i, 4)), on ? GLOW : GLASS); e.quad(b, 0, e.len, 3.9, 4.2, 0, STEEL); e.bar(b, 0, .4, .35, 7.9, -.05, .25, STONE); for (let k = 1; k < 4; k++) e.bar(d, k * e.len / 4 - .05, k * e.len / 4 + .05, .35, 7.9, -.05, .1, STEEL); });
  const fe = edge(T(-8, Z + 9.6), T(8, Z + 9.6), 1), fo = fe.p(0, 0, 1)[0] * T(0, 1)[0] + fe.p(0, 0, 1)[2] * T(0, 1)[1] > fe.p(0, 0, 0)[0] * T(0, 1)[0] + fe.p(0, 0, 0)[2] * T(0, 1)[1] ? 1 : -1, F = edge(T(-8, Z + 9.6), T(8, Z + 9.6), fo);
  box(b, -8, 8, -4, .3, Z + 8, Z + 12.5, STONE2); doors(L, F, 8, { w: 9, h: 2.9, y: .3, n: 6, o: .75 }); F.quad(b, 2.5, 13.5, .3, 4, .7, 0x5b7a8a, GLASS);
  box(b, -11, 11, 5, 5.5, Z + 8.5, Z + 17, 0xd2cfc6, { bottom: true }); for (const x of [-9.6, 9.6]) box(b, x - .45, x + .45, -4, 5, Z + 15, Z + 15.9, STONE); box(b, -9, 9, 4.93, 4.99, Z + 13, Z + 13.35, 0xf1e6cf, { bucket: GLOW, bottom: true });
  // Council hall: colonnaded block with a drum over the chamber.
  const cr = ring(42.5, 87.5, -26.7, 20.3), CH = 19;
  walls(cr, (e, i) => { e.quad(b, 0, e.len, -7, 1, .12, DARK); facade(L, e, { y0: 1, floors: 4, fh: 4.5, wall: STONE, glass: GLS, band: 1.2, bay: 5, pier: .9, depth: .7, mull: 1.7, lit: .15, seed: 40 + i }); });
  walls(offset(cr, 1.1), e => e.bar(b, 0, e.len, CH, CH + 1.5, -1.6, 0, 0xd2cdc2)); roof(b, cr, CH + .4, { wall: STONE });
  const [cx, cz] = T(65, -3); lathe(b, cx, cz, [[14, CH], [14, CH + 5]], STONE, { sides: 32 }); lathe(b, cx, cz, [[14.05, CH + 1.8], [14.05, CH + 4]], 0x55707f, { sides: 32, bucket: GLASS }); lathe(b, cx, cz, [[15, CH + 4.6], [15, CH + 5.4], [8, CH + 7.4], [0.1, CH + 8.2]], 0x8fa39f, { sides: 32 });
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; addStrut(d, [cx + Math.cos(a) * 14.2, CH + 1.4, cz + Math.sin(a) * 14.2], [cx + Math.cos(a) * 14.2, CH + 4.6, cz + Math.sin(a) * 14.2], .22, STONE); ribbon(d, [[cx + Math.cos(a) * 14.8, CH + 5.5, cz + Math.sin(a) * 14.8], [cx + Math.cos(a) * 8, CH + 7.45, cz + Math.sin(a) * 8]], 0.16, 0x7b8f8b, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
  walls(cr, (e, i) => { if (i !== 2) return; e.quad(b, e.len / 2 - 6.5, e.len / 2 + 6.5, 0, 5.2, .15, STONE2); doors(L, e, e.len / 2, { w: 7, h: 3, y: 1, n: 4, o: .2 }); steps(b, e, e.len / 2 - 7, e.len / 2 + 7, 1, 6, .35, 0xb6b2a8, 1.5); e.bar(b, e.len / 2 - 7, e.len / 2 + 7, .7, 1, .1, 1.5, 0xb6b2a8); e.bar(b, e.len / 2 - 7.5, e.len / 2 + 7.5, 4.6, 5.1, 0, 4.5, 0xd2cfc6); for (const s of [-6.8, 6.8]) e.bar(b, e.len / 2 + s - .4, e.len / 2 + s + .4, -4, 4.6, 3.4, 4.2, STONE); });
  // Glazed bridge between tower and council.
  box(b, X + .4, 42.6, 4.4, 5, -7, 5, STONE, { bottom: true }); box(b, X + .4, 42.6, 5, 8.1, -6.6, 4.6, 0x5f7f8f, { bucket: GLASS, top: false }); box(b, X + .4, 42.6, 8.1, 8.9, -7, 5, STONE, { bottom: true });
  for (let k = 0; k < 9; k++) for (const z of [-6.7, 4.7]) box(d, X + 1 + k * 1.95, X + 1.16 + k * 1.95, 5, 8.1, z - .08, z + .08, STEEL, { top: false }); for (const x of [31, 37]) for (const z of [-5, 3]) box(b, x - .4, x + .4, -6, 4.4, z - .4, z + .4, STONE, { top: false });
  // Police agency: twelve floor block on lower ground to the south-west.
  const G = -6, pr = ring(-151.4, -108.4, -36.5, 18.5), PF = 11;
  walls(pr, (e, i) => { e.quad(b, 0, e.len, G - 5, G + .6, .1, DARK); const c = i % 2 ? 6 : 5;
    for (const [s0, s1] of [[0, c], [e.len - c, e.len]]) { e.quad(b, s0, s1, G, 41.5, .4, STONE2); const s = s0 ? s0 : s1; b.pushQuad(0, e.p(s, G, -.3), e.p(s, 41.5, -.3), e.p(s, 41.5, .4), e.p(s, G, .4), STONE2); for (let f = 0; f < 12; f++) e.quad(d, (s0 + s1) / 2 - .5, (s0 + s1) / 2 + .5, G + 1.6 + f * 3.9, G + 3.4 + f * 3.9, .43, 0x40525d, GLASS); }
    facade(L, e, { s0: c, s1: e.len - c, y0: G + 4.8, floors: PF, fh: 3.75, wall: STONE, glass: 0x4a6170, band: 1.5, bay: 6.2, pier: .7, mull: 3.1, lit: .2, seed: 70 + i });
    const n = 6, w = (e.len - 2 * c) / n; for (let k = 0; k < n; k++) { const on = hash(k, i) < .5; e.quad(b, c + k * w, c + (k + 1) * w, G + .6, G + 4.8, -.6, on ? 0x7f969f : 0x4a6170, on ? GLOW : GLASS); e.bar(b, c + k * w - .4, c + k * w + .4, G, G + 4.8, -.6, .12, STONE); } });
  roof(b, offset(pr, .4), 40.4, { wall: STONE2 }); box(b, -140, -120, 40.4, 45, -20, 2, 0xa4a9a7); box(d, -137, -123, 45, 46.6, -15, -3, 0x8f9695);
  walls(pr, (e, i) => { if (i !== 2) return; e.bar(b, e.len / 2 - 8, e.len / 2 + 8, G + 4.4, G + 4.9, 0, 6, 0xd2cfc6); for (const s of [-7, 7]) e.bar(b, e.len / 2 + s - .4, e.len / 2 + s + .4, G - 4, G + 4.4, 4.8, 5.6, STONE); doors(L, e, e.len / 2, { w: 7, h: 2.8, y: G + .6, n: 4, o: -.5 }); });
  return L;
}
