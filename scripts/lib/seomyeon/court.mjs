// Busan High and District Court building, Geoje-dong (2001).
// Plan: OpenStreetMap outline, a U of about 112 x 58 m; the map gives 44 m for the roof.
// Estimated: floor count (11), lower wings, portico, courtyard hall, colours, lit rooms. No public drawings were found.
import { createLeveled, GLASS, GLOW, addStrut, slab, walls, railing } from '../leveled-kit.mjs';
import { blend, doors, facade, hash, offset, rect, roof, steps, turn } from './common.mjs';

const STONE = 0xcdc6b8, STONE2 = 0xb3ab9d, BASE = 0x8f897e, GLS = 0x4c6472, STEEL = 0xaeb5b8;
export function build() {
  const L = createLeveled({ emissive: [1, .88, .67] }), { b, d } = L;
  // Local z faces the street (south-east), x runs along the long front.
  const T = turn(-50.8 * Math.PI / 180), P = (x, y, z) => { const [u, v] = T(x, z); return [u, y, v]; }, ring = (x0, x1, z0, z1) => rect(x0, x1, z0, z1).map(p => T(...p));
  const box = (B, x0, x1, y0, y1, z0, z1, hex, { bucket = 0, bottom = false } = {}) => { const r = ring(x0, x1, z0, z1); walls(r, e => e.quad(B, 0, e.len, y0, y1, 0, hex, bucket)); slab(B, r, y1, hex, { bucket }); if (bottom) slab(B, r, y0, hex, { bucket, down: true }); };
  const FH = 3.85, G = 5.4, body = (r, floors, skip, seed, { s = {} } = {}) => walls(r, (e, i) => {
    if (skip.includes(i)) return; const c = 4.2, z = s[i] || [0, e.len], a = z[0], q = z[1], top = G + floors * FH;
    e.quad(b, a, q, -13, .9, .16, BASE); e.quad(b, a, q, .9, G, .02, STONE2); for (const y of [2, 3.1, 4.2]) e.quad(d, a, q, y, y + .06, .035, 0x958d80);
    const n = Math.max(2, Math.round((q - a - 2) / 4.4)), w = (q - a) / n; for (let k = 0; k < n; k++) { const on = hash(seed, i, k) < .22; e.quad(b, a + (k + .22) * w, a + (k + .78) * w, 1.5, 4.4, .05, on ? 0x7f969f : GLS, on ? GLOW : GLASS); e.bar(d, a + (k + .18) * w, a + (k + .82) * w, 1.36, 1.5, .02, .22, STONE); for (const u of [.4, .6]) e.quad(d, a + (k + u) * w - .035, a + (k + u) * w + .035, 1.5, 4.4, .08, STEEL); }
    e.bar(b, a, q, G - .35, G, 0, .4, STONE);
    for (const [s0, s1] of [[a, a + c], [q - c, q]]) { e.quad(b, s0, s1, G, top, .25, STONE); const s = s0 === a ? s1 : s0; b.pushQuad(0, e.p(s, G, -.35), e.p(s, top, -.35), e.p(s, top, .25), e.p(s, G, .25), STONE); for (let f = 1; f < floors; f++) e.quad(d, s0, s1, G + f * FH, G + f * FH + .07, .265, 0xa39b8d); }
    facade(L, e, { s0: a + c, s1: q - c, y0: G, floors, fh: FH, wall: STONE, glass: GLS, band: 1.45, bay: 4.6, pier: 1.15, depth: .35, mull: 2.3, lit: .1, seed: seed + i, detail: !(i === 2 && seed === 1) || true });
  });
  // Spine of 10 floors over the ground floor, wings of 8.
  const S = ring(-56, 56, -1, 29), W1 = ring(24, 57, -29, -1), W2 = ring(-55, -23, -29, -1);
  body(S, 10, [], 1, { s: { 0: [33, 79] } });
  // Rear strips of the spine above the wing roofs.
  walls(S, (e, i) => { if (i !== 0) return; for (const [s0, s1] of [[0, 33], [79, 112]]) facade(L, e, { s0, s1, y0: G + 8 * FH, floors: 2, fh: FH, wall: STONE, glass: GLS, band: 1.45, bay: 4.7, pier: 1.15, depth: .35, seed: 33, detail: false }); });
  body(W1, 8, [2], 11); body(W2, 8, [2], 21);
  const TOP = G + 10 * FH; roof(b, offset(S, .35), TOP, { up: 1.3, wall: STONE }); roof(b, offset(W1, .35), G + 8 * FH, { up: 1.2, wall: STONE }); roof(b, offset(W2, .35), G + 8 * FH, { up: 1.2, wall: STONE });
  // Street front: raised centre with six tall piers, glass behind, a deep flat crown.
  const C = 17, H = TOP + 3.6; const c = ring(-C, C, 28, 32.6);
  walls(c, (e, i) => { if (i === 0) return; if (i !== 2) { e.quad(b, 0, e.len, -13, H, 0, STONE); for (let f = 1; f < 12; f++) e.quad(d, 0, e.len, G + f * FH - 3.85, G + f * FH - 3.78, .02, 0xa39b8d); return; }
    e.quad(b, 0, e.len, -13, 1.6, .05, BASE); const n = 5, a = 2.6, w = (e.len - 2 * a) / n;
    for (const s of [0, e.len - a]) e.quad(b, s, s + a, 1.6, H, 0, STONE); e.quad(b, a, e.len - a, TOP - 1.2, H, 0, STONE);
    for (let k = 0; k < n; k++) for (let f = 0; f < 11; f++) { const y = f ? G + (f - 1) * FH : 1.6, y1 = f ? y + FH : G, top = Math.min(y1, TOP - 1.2), on = f && hash(k, f, 77) < .2; e.quad(b, a + k * w, a + (k + 1) * w, y + .7, top, -1.5, on ? 0x86a0aa : blend(0x57798b, 0x7f9fae, hash(f, k)), on ? GLOW : GLASS); e.quad(b, a + k * w, a + (k + 1) * w, y, y + .7, -1.45, 0x7e8b90); for (const u of [.25, .5, .75]) e.quad(d, a + (k + u) * w - .05, a + (k + u) * w + .05, y + .7, top, -1.42, STEEL); }
    for (let k = 0; k <= n; k++) { const s = a + k * w; e.bar(b, s - .75, s + .75, 1.6, TOP - 1.2, -1.5, .7, STONE); e.bar(d, s - .95, s + .95, 1.6, 2.5, .7, .85, STONE2); e.bar(d, s - .95, s + .95, TOP - 2, TOP - 1.2, .7, .9, STONE2); }
    e.bar(b, -1, e.len + 1, H - .2, H + .9, -4, 1.7, 0xd3cdc0);
    // Blank round plate over the doors, canopy, doors and grand stairs.
    const m = P(0, TOP + 1.2, 32.75), ox = e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0], oz = e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]; for (let k = 0; k < 16; k++) { const f = t => [m[0] + e.dx * Math.cos(t) * 1.5, m[1] + Math.sin(t) * 1.5, m[2] + e.dz * Math.cos(t) * 1.5]; b.pushTri(0, m, f(k / 8 * Math.PI), f((k + 1) / 8 * Math.PI), 0xa99b72, [ox, 0, oz]); }
    e.bar(b, 5, e.len - 5, 6.2, 6.9, -1.4, 7.2, 0xd3cdc0); for (const s of [6.2, e.len / 2 - 4.5, e.len / 2 + 4.5, e.len - 6.2]) e.bar(b, s - .5, s + .5, -8, 6.2, 5.6, 6.6, STONE); e.bar(b, 8, e.len - 8, 6.13, 6.19, 3, 3.3, 0xf0e4c8, GLOW);
    doors(L, e, e.len / 2, { w: 9, h: 3, y: 1.6, n: 6, o: -1.3 });
    e.bar(b, 1.5, e.len - 1.5, -8, 1.6, 0, 7.4, 0xb3ada1); steps(b, e, 3, e.len - 3, 1.6, 10, .36, 0xb8b2a6, 7.4);
    for (const s of [3.2, e.len / 3, e.len * 2 / 3, e.len - 3.2]) { addStrut(b, e.p(s, 2.5, 7.4), e.p(s, .95, 11), .045, STEEL); for (const [y, o] of [[1.6, 7.4], [.8, 9.2], [.05, 11]]) addStrut(d, e.p(s, y, o), e.p(s, y + .9, o), .035, STEEL); }
  }); roof(b, c, TOP + 2.4, { up: 1.2, wall: STONE });
  // Courtyard hall with a ridged skylight, rooftop plant, antenna, terrace rails.
  const yard = ring(-23, 24, -21, -1); walls(yard, (e, i) => { if (i !== 0) return; e.quad(b, 0, e.len, -13, .8, .05, BASE); const n = 9, w = e.len / n; for (let k = 0; k < n; k++) { const on = hash(k, 91) < .4; e.quad(b, k * w, (k + 1) * w, .8, 7.6, -.2, on ? 0x7f969f : GLS, on ? GLOW : GLASS); e.bar(b, k * w - .3, k * w + .3, .8, 8, -.2, .2, STONE); for (const u of [.33, .66]) e.quad(d, (k + u) * w - .05, (k + u) * w + .05, .8, 7.6, -.12, STEEL); } e.quad(d, 0, e.len, 4.1, 4.4, -.1, STEEL); }); roof(b, yard, 8, { up: .9, wall: STONE });
  for (let k = 0; k < 6; k++) { const x0 = -14 + k * 5, x1 = x0 + 4.4; for (const [p, q] of [[x0, (x0 + x1) / 2], [(x0 + x1) / 2, x1]]) b.pushQuad(GLASS, P(p, p < q && p === x0 ? 8.2 : 9.8, -17), P(q, q === x1 ? 8.2 : 9.8, -17), P(q, q === x1 ? 8.2 : 9.8, -5), P(p, p === x0 ? 8.2 : 9.8, -5), 0x6f8d9a); for (const z of [-17, -5]) b.pushTri(0, P(x0, 8.2, z), P((x0 + x1) / 2, 9.8, z), P(x1, 8.2, z), 0xa4abab); addStrut(d, P((x0 + x1) / 2, 9.83, -17), P((x0 + x1) / 2, 9.83, -5), .08, STEEL); }
  for (const [x0, x1, z0, z1, y, h] of [[-46, -28, 6, 18, TOP, 3.6], [28, 46, 6, 18, TOP, 3.6], [-9, 9, 8, 20, TOP, 4.6], [34, 48, -22, -10, G + 8 * FH, 3], [-46, -32, -22, -10, G + 8 * FH, 3]]) { box(b, x0, x1, y, y + h, z0, z1, 0xaeb1ad); for (let k = 1; k < 5; k++) box(d, x0 - .1, x1 + .1, y + h * k / 5, y + h * k / 5 + .12, z0 - .1, z1 + .1, 0x868b8b); }
  addStrut(b, P(6, TOP + 4.6, 12), P(6, TOP + 13, 12), .14, STEEL); addStrut(d, P(5, TOP + 10, 12), P(7, TOP + 10, 12), .06, STEEL);
  railing(d, [P(-56, TOP + 1.3, 29), P(-17.5, TOP + 1.3, 29)], { gap: 5, bars: 1, h: .7 }); railing(d, [P(17.5, TOP + 1.3, 29), P(56, TOP + 1.3, 29)], { gap: 5, bars: 1, h: .7 });
  return L;
}
