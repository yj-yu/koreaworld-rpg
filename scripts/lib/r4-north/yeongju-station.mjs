// Yeongju station, the building opened in 2024. Published (redaily.co.kr idxno 976, namu.wiki): three
// floors, 4,260 square metres, begun March 2021; the design is said to take up Sosu Seowon, the ridge line of the
// Sobaek mountains and the swelling columns of Muryangsujeon hall.
// Plan 84.5 by 20 m, angle and place: OpenStreetMap outline (ODbL). Roof: flat, from press aerials
// (www.imaeil.com 2024-06-30, www.newscj.com 2026-03-03, for reference only). Estimated: all heights, column count and spacing, window layout, materials, doors and the lit name.
// Local frame: x along the front to the south, z toward the station square; y = 0 at 143.7 m.
import { createLeveled, addBox, addPolyFrustum, surface, lathe, ribbon, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, tone, outEdges } from './hanok.mjs';

export const RY = -1.166;
const X = 41.6, Z = 9.6, SX = 43.4, F = 15, B = -11.4, RZ = -.8;
// The aerial photographs of 2024 and 2026 show one flat grey roof with a slight fall to both sides, no mountain line.
const ridge = () => 13.3, eave = () => 11.9;
/** Roof height at u along the length (-1..1) and depth z. */
export const roofY = (u, z) => { const t = z > RZ ? (F - z) / (F - RZ) : (z - B) / (RZ - B); return eave(u) + (ridge(u) - eave(u)) * (.62 * t + .38 * t * t); };
/** Station name in plain strokes, unit cells, y up. */
const NAME = [
  { ring: [[.33, .74, .19], [.55, .17, .17]], bar: [[.72, .83, .36, 1], [.5, .74, .82, .9], [.5, .74, .6, .68]] },
  { ring: [], bar: [[.2, .8, .86, .96], [.06, .94, .36, .46], [.45, .55, 0, .4]], line: [[.5, .9, .2, .54], [.5, .9, .8, .54]] },
  { ring: [[.33, .72, .2]], bar: [[.72, .83, .4, 1], [.52, .74, .78, .87], [.52, .74, .58, .67], [.2, .83, .24, .34], [.72, .83, 0, .34]] },
];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .62, metal: .05 }, emissive: [1, .88, .68], seed: 3 }), { b, d } = L;
  const ST = 0xbdb7aa, WD = 0x8c7459, GL = 0x62747c, ME = 0x54585b, RF = 0x757e86, CO = 0xcdc7ba;
  place(L, { ry: RY }, () => {
    // Ground floor slab and front paving.
    for (const e of outEdges(-X - .4, X + .4, -Z - .4, 14.4)) e.quad(b, 0, e.len, -2.5, .16, 0, 0x8f8a80); b.pushQuad(0, [-X - .4, .16, -Z - .4], [-X - .4, .16, 14.4], [X + .4, .16, 14.4], [X + .4, .16, -Z - .4], 0xaaa59a, [0, 1, 0]);
    for (let i = 0; i < 20; i++) ribbon(d, [[-40 + i * 4.2, .17, Z], [-40 + i * 4.2, .17, 14.3]], .1, 0x8c877d, { across: [1, 0, 0] }); d.pushQuad(0, [-39, .17, 11.2], [39, .17, 11.2], [39, .17, 11.5], [-39, .17, 11.5], 0xc3a758, [0, 1, 0]);
    // Roof with a mountain ridge line, timber soffit and dark edge.
    const nu = 34; for (const [z0, z1] of [[F, RZ], [B, RZ]]) surface(b, (a, v) => { const u = z0 > 0 ? a * 2 - 1 : 1 - a * 2, z = z0 + (z1 - z0) * v; return [u * SX, roofY(u, z), z]; }, nu, 4, (a, v) => tone(RF, .95 + .1 * v));
    const m = 14, low = (u, z) => roofY(u, z) - .62; for (const [z0, z1, s] of [[F, Z, 1], [B, -Z, -1]]) for (let i = 0; i < m; i++) { const [u, v] = [i, i + 1].map(k => k / m * 2 - 1), P = (q, z, y) => [q * SX, y, z]; b.pushQuad(0, P(u, z0, eave(u)), P(v, z0, eave(v)), P(v, z0, eave(v) - .55), P(u, z0, eave(u) - .55), ME, [0, 0, s]); b.pushQuad(0, P(u, z0, eave(u) - .55), P(v, z0, eave(v) - .55), P(v, z1, 11.55), P(u, z1, 11.55), WD, [0, -1, 0]); }
    for (let i = 0; i < 58; i++) { const x = -42.6 + i * 1.495, u = x / SX; d.pushQuad(0, [x - .07, 11.38, Z], [x + .07, 11.38, Z], [x + .07, eave(u) - .72, F - .1], [x - .07, eave(u) - .72, F - .1], tone(WD, .72), [0, -1, 0]); }
    for (let i = 0; i < 58; i++) { const x = -42.8 + i * 1.5, u = x / SX; for (const [z0, k] of [[F, 3], [B, 2]]) for (let j = 0; j < k; j++) { const [p, q] = [j, j + 1].map(v => { const z = z0 + (RZ - z0) * v / k; return [x, roofY(u, z) + .07, z]; }); ribbon(d, [p, q], .12, 0x747c82, { across: [1, 0, 0] }); } }
    for (let i = 0; i < 24; i++) { const [u, v] = [i, i + 1].map(k => k / 24 * 2 - 1); b.pushQuad(0, [u * SX, ridge(u) + .2, RZ + .35], [v * SX, ridge(v) + .2, RZ + .35], [v * SX, ridge(v) + .2, RZ - .35], [u * SX, ridge(u) + .2, RZ - .35], ME, [0, 1, 0]); }
    // Gable ends: stone wall with a timber lattice under the slope.
    for (const s of [-1, 1]) { const zs = [-Z, -6, -3, RZ, 3, 6, Z], x = s * X, top = z => roofY(s * .96, z) - .2; for (let i = 0; i + 1 < zs.length; i++) { const [p, q] = [zs[i], zs[i + 1]]; b.pushQuad(0, [x, .16, p], [x, .16, q], [x, 10.2, q], [x, 10.2, p], ST, [s, 0, 0]); b.pushQuad(0, [x, 10.2, p], [x, 10.2, q], [x, top(q), q], [x, top(p), p], tone(ST, 1.02), [s, 0, 0]); }
      for (let i = 0; i < 19; i++) { const z = -9 + i; d.pushQuad(0, [x + s * .06, 10.25, z - .08], [x + s * .06, 10.25, z + .08], [x + s * .06, top(z) - .05, z + .08], [x + s * .06, top(z) - .05, z - .08], tone(WD, .65), [s, 0, 0]); }
      for (const [z0, z1] of [[-7, -3.2], [-1.4, 2.4], [4.2, 8]]) for (const y of [1.2, 4.6, 7.8]) { b.pushQuad(GLASS, [x + s * .02, y, z0], [x + s * .02, y, z1], [x + s * .02, y + 1.7, z1], [x + s * .02, y + 1.7, z0], GL, [s, 0, 0]); for (const k of [0, .5, 1]) { const z = z0 + (z1 - z0) * k; d.pushQuad(0, [x + s * .05, y, z - .05], [x + s * .05, y, z + .05], [x + s * .05, y + 1.7, z + .05], [x + s * .05, y + 1.7, z - .05], ME, [s, 0, 0]); } b.pushQuad(0, [x, y, z0 - .1], [x, y, z1 + .1], [x + s * .14, y, z1 + .1], [x + s * .14, y, z0 - .1], tone(ST, .85), [0, 1, 0]); }
      for (const y of [4, 7.3]) d.pushQuad(0, [x + s * .02, y, -Z], [x + s * .02, y, Z], [x + s * .02, y + .04, Z], [x + s * .02, y + .04, -Z], 0x8a857a, [s, 0, 0]);
      for (let i = 1; i < 6; i++) d.pushQuad(0, [x + s * .02, .2, -Z + i * 3.2], [x + s * .02, .2, -Z + i * 3.2 + .04], [x + s * .02, 1.1, -Z + i * 3.2 + .04], [x + s * .02, 1.1, -Z + i * 3.2], 0x8a857a, [s, 0, 0]);
      b.pushQuad(0, [s * SX, eave(1) - .55, F], [s * SX, eave(1), F], [s * SX, roofY(1, 5), 5], [s * SX, roofY(1, 5) - .55, 5], ME, [s, 0, 0]); b.pushQuad(0, [s * SX, roofY(1, 5) - .55, 5], [s * SX, roofY(1, 5), 5], [s * SX, ridge(1) + .2, RZ], [s * SX, ridge(1) - .5, RZ], ME, [s, 0, 0]); b.pushQuad(0, [s * SX, eave(1) - .55, B], [s * SX, eave(1), B], [s * SX, ridge(1) + .2, RZ], [s * SX, ridge(1) - .5, RZ], ME, [s, 0, 0]);
      for (const [z0, z1] of [[F, 5], [5, RZ], [RZ, B]]) b.pushQuad(0, [s * SX, roofY(1, z0) - .55, z0], [s * SX, roofY(1, z1) - .55, z1], [x, roofY(1, z1) - .6, z1], [x, roofY(1, z0) - .6, z0], WD, [0, -1, 0]); }
    // Front: stone ends with windows, a tall glass hall between, storey band and doors.
    const e = edge([-X, Z], [X, Z], 1), f = e.p(1, 0, 1)[2] > Z ? e : edge([-X, Z], [X, Z], -1), H = 11.55, a0 = 15.2, a1 = 68;
    for (const [s0, s1] of [[0, a0], [a1, f.len]]) { f.quad(b, s0, s1, .16, 1, .04, 0x8b867c); let y = .16; for (const [u, v] of [[1.3, 3.9], [5.1, 7.1], [8.3, 10.3]]) { f.quad(b, s0, s1, y, u, 0, ST); const n = 4, w = (s1 - s0) / n; for (let i = 0; i < n; i++) { const p = s0 + i * w + .5, q = s0 + (i + 1) * w - .5; f.quad(b, s0 + i * w, p, u, v, 0, ST); f.quad(b, q, s0 + (i + 1) * w, u, v, 0, ST); f.quad(b, p, q, u, v, -.3, GL, GLASS); b.pushQuad(0, f.p(p, u, 0), f.p(q, u, 0), f.p(q, u, -.3), f.p(p, u, -.3), tone(ST, .9), [0, 1, 0]); b.pushQuad(0, f.p(p, v, 0), f.p(q, v, 0), f.p(q, v, -.3), f.p(p, v, -.3), tone(ST, .6), [0, -1, 0]); for (const [k, o] of [[p, 1], [q, -1]]) b.pushQuad(0, f.p(k, u, 0), f.p(k, v, 0), f.p(k, v, -.3), f.p(k, u, -.3), tone(ST, .8), [o, 0, 0]); for (const k of [.5]) f.quad(d, p + (q - p) * k - .04, p + (q - p) * k + .04, u, v, -.25, ME); f.quad(d, p, q, u + (v - u) * .7, u + (v - u) * .7 + .07, -.24, ME); } y = v; } f.quad(b, s0, s1, y, H, 0, ST); for (const v of [4.5, 7.7]) f.quad(d, s0, s1, v, v + .04, .012, 0x8a857a); }
    f.quad(b, a0, a1, 3.6, H, -.35, GL, GLASS); f.quad(b, a0, a1, .16, 3.6, -.35, 0x6b7e85, GLASS); const n = 24, w = (a1 - a0) / n;
    for (const s of [a0, a1]) b.pushQuad(0, f.p(s, .16, 0), f.p(s, H, 0), f.p(s, H, -.35), f.p(s, .16, -.35), tone(ST, .85), [s === a0 ? 1 : -1, 0, 0]);
    for (let i = 0; i <= n; i++) { const s = a0 + i * w; if (i % 2) f.quad(b, s - .05, s + .05, .16, H, -.3, ME); else f.bar(b, s - .1, s + .1, .16, H, -.35, .02, WD); if (i < n) f.quad(d, s + w / 2 - .03, s + w / 2 + .03, 4.3, H, -.31, ME); }
    f.bar(b, a0, a1, 3.55, 4.25, -.35, .1, tone(ST, .95)); for (const v of [6.1, 8, 9.8]) f.quad(b, a0, a1, v, v + .1, -.28, ME); for (const v of [2.7]) f.quad(d, a0, a1, v, v + .07, -.28, ME); f.bar(b, a0, a1, 10.9, H, -.35, .06, WD);
    for (let i = 0; i < 48; i++) f.bar(d, a0 + .3 + i * 1.1, a0 + .42 + i * 1.1, 10.95, H - .02, .06, .14, tone(WD, .7));
    // Warm light behind the ground floor panes and a few upper ones.
    for (const i of [2, 3, 6, 7, 10, 13, 16, 17, 20, 21]) f.quad(b, a0 + i * w + .14, a0 + (i + 1) * w - .1, .3, 2.65, -.32, 0xbfb08e, GLOW); for (const i of [4, 5, 11, 12, 18]) f.quad(b, a0 + i * w + .14, a0 + (i + 1) * w - .1, 6.25, 7.95, -.32, 0xb0a386, GLOW);
    // Glazed entrance lobbies.
    for (const s of [-12.6, 12.6]) { addBox(b, s - 3.1, s + 3.1, 3.05, 3.5, Z, Z + 2.5, ME, 0, { bottom: true }); for (const q of [-2.9, 2.9]) b.pushQuad(GLASS, [s + q, .17, Z], [s + q, .17, Z + 2.2], [s + q, 3.05, Z + 2.2], [s + q, 3.05, Z], 0x6d848e, [q, 0, 0]); for (const q of [-2.9, -1.5, 1.5, 2.9]) addBox(b, s + q - .06, s + q + .06, .17, 3.05, Z + 2.14, Z + 2.26, ME); for (const [p, q] of [[-2.84, -1.56], [1.56, 2.84]]) b.pushQuad(GLASS, [s + p, .17, Z + 2.2], [s + q, .17, Z + 2.2], [s + q, 3.05, Z + 2.2], [s + p, 3.05, Z + 2.2], 0x6d848e, [0, 0, 1]); addBox(d, s - 1.5, s + 1.5, 2.4, 2.48, Z + 2.16, Z + 2.24, ME, 0, { bottom: true }); addBox(d, s - .04, s + .04, .17, 2.4, Z + 2.16, Z + 2.24, ME); for (const q of [-.2, .2]) addBox(d, s + q - .02, s + q + .02, .9, 1.5, Z + 2.26, Z + 2.31, 0xb9bcbc); }
    // Swelling columns along the front.
    for (let i = 0; i < 14; i++) { const x = -40.95 + i * 6.3, u = x / SX, t = roofY(u, 12.9) - .62 - .2; addBox(b, x - .75, x + .75, .16, .42, 12.15, 13.65, 0xa39d91); lathe(b, x, 12.9, [[.44, .42], [.54, 3.7], [.49, 7], [.35, t - .5]], CO, { sides: 9 }); addPolyFrustum(b, { cx: x, cz: 12.9, y0: t - .5, y1: t + .1, r0: .38, r1: .78, sides: 4, hex: WD }); }
    addBox(b, -42, 42, 11, 11.32, 12.7, 13.1, tone(WD, .85), 0, { bottom: true });
    // Track side: storeys of strip windows between stone bands.
    const r0 = edge([-X, -Z], [X, -Z], 1), r = r0.p(1, 0, 1)[2] < -Z ? r0 : edge([-X, -Z], [X, -Z], -1); let y = .16; for (const [u, v] of [[1.2, 3.5], [5, 7], [8.4, 10.4]]) { r.quad(b, 0, r.len, y, u, 0, ST); const k = 14, q = r.len / k; for (let i = 0; i < k; i++) { r.quad(b, i * q, i * q + .8, u, v, 0, ST); r.quad(b, i * q + .8, (i + 1) * q, u, v, -.2, GL, GLASS); for (const t of [.36, .64]) r.quad(d, i * q + q * t + .3, i * q + q * t + .38, u, v, -.15, ME); } b.pushQuad(0, r.p(0, u, 0), r.p(r.len, u, 0), r.p(r.len, u, -.2), r.p(0, u, -.2), tone(ST, .9), [0, 1, 0]); y = v; } r.quad(b, 0, r.len, y, 11.6, 0, ST);
    // Name over the hall.
    const U = 1.5, yN = 4.72; addBox(b, -2.75, 2.75, 4.45, 6.5, Z - .1, Z + .12, 0x3b4044, 0, { bottom: true });
    const put = (...p) => b.pushQuad(GLOW, ...p, 0xefe6d2, [0, 0, 1]); NAME.forEach((c, i) => { const o = -2.5 + i * 1.75, P = (a, v) => [o + a * U, yN + v * U, Z + .14]; for (const [p, q, v, k] of c.bar) put(P(p, v), P(q, v), P(q, k), P(p, k)); for (const [p, v, q, k] of c.line ?? []) put(P(p - .06, v), P(p + .06, v), P(q + .06, k), P(q - .06, k)); for (const [p, v, k] of c.ring) for (let j = 0; j < 12; j++) { const A = (h, l) => P(p + Math.cos(h * Math.PI / 6) * l, v + Math.sin(h * Math.PI / 6) * l); put(A(j, k - .09), A(j, k), A(j + 1, k), A(j + 1, k - .09)); } });
    // Benches, bollards and downlights close by.
    for (const x of [-33, -24, 24, 33]) { addBox(d, x - 1.1, x + 1.1, .5, .62, 11, 11.6, WD, 0, { bottom: true }); for (const q of [-.8, .8]) addBox(d, x + q - .1, x + q + .1, .16, .5, 11.1, 11.5, 0x8a857a); }
    for (let i = 0; i < 13; i++) { const x = -37.8 + i * 6.3; addPolyFrustum(d, { cx: x, cz: 14, y0: .16, y1: 1, r0: .1, r1: .1, sides: 6, hex: 0x6a6d6f }); d.pushQuad(GLOW, [x - .2, 11.3, 11.4], [x + .2, 11.3, 11.4], [x + .2, 11.33, 11.8], [x - .2, 11.33, 11.8], 0xffe9c4, [0, -1, 0]); }
  });
  return L;
}
