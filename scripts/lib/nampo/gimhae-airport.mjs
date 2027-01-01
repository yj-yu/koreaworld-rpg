// Gimhae Airport international terminal, the middle 168 m between the walk-in wings of public/airports.
// s runs north along the kerb, t east to the forecourt. The game turns the frontage 7.4 degrees with the runway.
import { GLASS, GLOW, addStrut, slab, tube, edge, surface, ribbon } from '../leveled-kit.mjs';
import { WHITE, STEEL, DARK, frame, lamp } from './common.mjs';
import { lettering } from './jamo.mjs';

export const F = frame(0, 0, -.128179, -.991751), HALF = 84;
const BAYS = 6, W = HALF * 2 / BAYS, T0 = -20, T1 = 18.5, R0 = -24.5, R1 = 29;
const ALU = 0xb4babc, PANEL = 0xc0c3c2, TINT = [0x567079, 0x5e7a84, 0x506972, 0x66828b], WARM = 0x77746a;
/** Roof: six shallow vaults that lift towards the forecourt, taller in the middle. */
export const roofY = (s, t) => { const f = ((s + HALF) / W) % 1, u = (t - R0) / (R1 - R0), mid = 1 - (s / HALF) ** 2; return 12.6 + 1.5 * mid + 2.7 * Math.sin(Math.PI * Math.max(0, Math.min(1, f))) * (.7 + .3 * u) + 3.2 * u ** 1.6; };

export function build(L) {
  const { b, d } = L, P = F.P, box = F.box;
  const side = (s0, t0, s1, t1) => edge(F.xz(s0, t0), F.xz(s1, t1), -1);
  for (const [t, o] of [[T1, 1], [T0, -1]]) for (const s of [0]) {
    const e = side(-HALF * o, t, HALF * o, t), n = 42, w = e.len / n, S = q => o * (q - HALF), front = o > 0;
    const top = q => roofY(Math.max(-HALF, Math.min(HALF - .001, S(q))), t) - .55;
    e.quad(b, 0, e.len, -2, .16, .1, 0x9d998f); e.bar(b, 0, e.len, 5, 5.9, -.05, .3, WHITE);
    for (let k = 0; k < n; k++) {
      const a = k * w, c = a + w, on = (k * 5 + (front ? 0 : 3)) % 11 < 2, tint = TINT[(k * 7) % 4];
      // Ground: glass and doors to the kerb, bag hall shutters to the apron
      const shut = !front && k % 6 !== 5;
      e.quad(b, a, c, .16, 5, front ? -1.4 : 0, shut ? (k % 2 ? 0xa3a8a9 : 0xacb0b0) : on ? WARM : 0x3f5a67, shut ? 0 : on ? GLOW : GLASS);
      if (shut) { for (let y = 1; y < 4.6; y += .9) e.quad(d, a + .3, c - .3, y, y + .07, .04, 0x858b8d); e.quad(b, a + .3, a + .42, .16, 4.4, .05, 0x7b8183); }
      else if (front) { e.quad(b, a, c, 2.9, 3.05, -1.34, STEEL); e.quad(d, a + w / 2 - .04, a + w / 2 + .04, .16, 5, -1.34, STEEL); }
      // Departure hall: one tall glass wall up to the vaults, split by two rails
      const y1 = 9.6, ya = top(a), yc = top(c);
      e.quad(b, a, c, 5.9, y1, 0, on ? WARM : tint, on ? GLOW : GLASS); b.pushQuad(GLASS, e.p(a, y1), e.p(a, ya), e.p(c, yc), e.p(c, y1), TINT[(k * 7 + 1) % 4], e.out);
      if (k % 7) e.quad(b, a - .07, a + .07, 5.9, ya, .12, 0xc5c9c8); else pillar(e, Math.max(.35, a), top);
      e.quad(d, a + w / 2 - .035, a + w / 2 + .035, 5.9, (ya + yc) / 2, .06, 0xaab1b3); e.quad(d, a, c, 7.7, 7.77, .06, 0xaab1b3); e.quad(d, a, c, 11.6, 11.67, .06, 0xaab1b3);
      if (k % 7) d.pushQuad(0, e.p(a, 5.9, 0), e.p(a, ya, 0), e.p(a, ya, .34), e.p(a, 5.9, .34), 0xb4babc); // glass fins
    }
    pillar(e, e.len - .35, top); e.bar(b, 0, e.len, y9, y9 + .3, 0, .2, 0xc5c9c8);
  }
  function pillar(e, s, top) { const y = top(Math.min(e.len, s)); e.quad(b, s - .35, s + .35, .16, y, .4, WHITE); for (const k of [-1, 1]) b.pushQuad(0, e.p(s + k * .35, .16, -1.4), e.p(s + k * .35, y, -1.4), e.p(s + k * .35, y, .4), e.p(s + k * .35, .16, .4), WHITE); }
  // Closed ends above the lower wings
  for (const k of [-1, 1]) { const e = edge(F.xz(k * HALF, T0), F.xz(k * HALF, T1), k), n = 8; for (let i = 0; i < n; i++) { const a = e.len * i / n, c = e.len * (i + 1) / n, y = q => roofY(k * HALF * .9999, T0 + q) - .5; b.pushQuad(0, e.p(a, -2), e.p(a, y(a)), e.p(c, y(c)), e.p(c, -2), i % 2 ? PANEL : 0xb7bbba); e.quad(d, a, a + .06, 0, y(a), .03, 0x8f9596); } }
  // Vaulted roof, soffit, thick lit front edge
  const g = 1.2, sx = (i, k) => -HALF + (i + k) * W, clampS = s => Math.max(-HALF, Math.min(HALF - .001, s));
  for (let i = 0; i < BAYS; i++) {
    const at = (u, t, y) => { const s = sx(i, u), m = 1 - (s / HALF) ** 2, q = (t - R0) / (R1 - R0); return P(s, 12.6 + 1.5 * m + 2.7 * Math.sin(Math.PI * u) * (.7 + .3 * q) + 3.2 * q ** 1.6 + y, t); }, tt = v => R0 + (R1 - R0) * v;
    surface(b, (u, v) => at(1 - u, tt(v), 0), 10, 5, ALU); surface(b, (u, v) => at(u, tt(v), -.6), 8, 4, 0xc9ccca);
    for (const v of [0, 1]) for (let k = 0; k < 10; k++) b.pushQuad(0, at(k / 10, tt(v), -.65), at(k / 10, tt(v), .08), at(k / 10 + .1, tt(v), .08), at(k / 10 + .1, tt(v), -.65), WHITE, F.N(0, v ? 1 : -1));
    for (let k = 0; k < 10; k++) b.pushQuad(GLOW, at(k / 10, R1 - .5, -.63), at(k / 10 + .1, R1 - .5, -.63), at(k / 10 + .1, R1 - .85, -.63), at(k / 10, R1 - .85, -.63), 0x9a978d, [0, -1, 0]);
    // Standing seams, a long roof light on each crown, gutter in each valley
    for (let k = 1; k < 14; k++) if (k !== 7) ribbon(d, Array.from({ length: 6 }, (_, j) => at(k / 14, tt(j / 5), .05)), .13, 0x979ea1, { across: F.N(1, 0) });
    for (let j = 0; j < 5; j++) { const a = -16 + j * 7.4, c = a + 6; b.pushQuad(GLASS, at(.43, a, .22), at(.57, a, .22), at(.57, c, .22), at(.43, c, .22), 0x64828f, [0, 1, 0]); for (const u of [.425, .575]) b.pushQuad(0, at(u, a, -.1), at(u, a, .24), at(u, c, .24), at(u, c, -.1), WHITE); for (const t of [a, c]) b.pushQuad(0, at(.425, t, -.1), at(.425, t, .24), at(.575, t, .24), at(.575, t, -.1), WHITE); }
    if (i) for (let j = 0; j < 5; j++) { const q = (v, s, y) => { const p = at(0, tt(v), y); const n = F.N(1, 0); return [p[0] + n[0] * s, p[1], p[2] + n[2] * s]; }; b.pushQuad(0, q(j / 5, -.4, .1), q(j / 5, .4, .1), q(j / 5 + .2, .4, .1), q(j / 5 + .2, -.4, .1), 0x7f878a, [0, 1, 0]); }
  }
  for (const k of [-1, 1]) for (let j = 0; j < 5; j++) { const t = v => R0 + (R1 - R0) * v, y = v => roofY(k * HALF * .99999, t(v)), a = j / 5, c = a + .2; b.pushQuad(0, P(k * HALF, y(a) - .65, t(a)), P(k * HALF, y(a) + .08, t(a)), P(k * HALF, y(c) + .08, t(c)), P(k * HALF, y(c) - .65, t(c)), WHITE); }
  // Kerb: leaning masts with branching arms under each valley, canopy over the pavement
  for (let i = 0; i <= BAYS; i++) {
    const s = Math.max(-HALF + 1, Math.min(HALF - 1, -HALF + i * W)), base = P(s, .1, 24.4), knee = P(s, 9.4, 25.4); tube(b, [P(s, -2, 24.2), base, knee], q => .5 - .16 * q, WHITE, { sides: 9 }); box(b, s - .8, s + .8, 0, .7, 23.6, 25.2, 0x9d998f);
    for (const o of [-7, 7]) { const q = s + o; if (Math.abs(q) > HALF) continue; for (const t of [22, 27.8]) addStrut(b, knee, P(q, roofY(q, t) - .6, t), .17, WHITE); }
    for (const t of [21.4, 28]) addStrut(b, knee, P(s, roofY(clampS(s), t) - .6, t), .15, WHITE);
  }
  box(b, -HALF, HALF, 4.65, 5.2, T1 - .2, 28, 0xc3c8c9, 0, { bottom: true }); box(b, -HALF, HALF, 4.5, 5.35, 28, 28.25, 0x47718a, 0, { bottom: true });
  for (let s = -HALF + 7; s < HALF; s += 14) if (Math.abs((s + HALF) % W) > 1) { const p = P(s, 0, 27); tube(b, [[p[0], -1, p[2]], [p[0], 4.65, p[2]]], .16, STEEL, { sides: 6 }); }
  for (let s = -HALF + 4; s < HALF - 2; s += 7) box(b, s, s + 2.4, 4.6, 4.65, 22.4, 22.8, 0x9a978d, GLOW, { bottom: true, top: false });
  box(b, -HALF, HALF, -2, .16, T1 - 1.5, 30.4, 0xa29e95); for (let s = -HALF + 3; s < HALF; s += 3.5) box(d, s, s + .04, .16, .165, T1, 30.2, 0x817d75);
  for (let s = -HALF + 2; s < HALF; s += 5.25) { const p = P(s, .16, 29.9); tube(d, [p, [p[0], 1.05, p[2]]], .09, STEEL, { sides: 5 }); }
  // Door bays, benches, bag trolleys
  for (const s of [-56, -28, 0, 28, 56]) {
    box(b, s - 4, s + 4, .16, 3.5, T1 - 1.4, T1 + .9, 0x48646f, GLASS, { top: false }); box(b, s - 4.3, s + 4.3, 3.5, 4, T1 - 1.4, T1 + 1.3, WHITE, 0, { bottom: true }); box(b, s - 3.4, s + 3.4, 3.62, 3.88, T1 + 1.31, T1 + 1.34, 0x3a5a78);
    for (const q of [-4, -2, 0, 2, 4]) box(b, s + q - .06, s + q + .06, .16, 3.5, T1 + .86, T1 + .98, WHITE, 0, { top: false }); box(d, s - 4, s + 4, 2.5, 2.6, T1 + .88, T1 + .97, WHITE, 0, { bottom: true });
    for (const q of [8, 12]) { box(d, s + q, s + q + 2.4, .55, .63, 20.4, 20.9, 0x7f8f97, 0, { bottom: true }); for (const z of [.2, 2.1]) box(d, s + q + z, s + q + z + .1, .16, .55, 20.4, 20.9, DARK, 0, { top: false }); }
  }
  // Name standing on the canopy
  box(b, -15.5, 15.5, 5.2, 5.6, 26.3, 26.6, 0x47718a); lettering(b, '김해국제공항', 3.4, (x, y) => P(x, 5.75 + y, 26.45), 0xd6dadb, { weight: .13, gap: .3 });
  for (let s = -14; s <= 14; s += 4) addStrut(d, P(s, 5.2, 25.2), P(s, 7, 26.35), .05, STEEL);
  // Apron side: gate rotundas with short fixed bridges on legs, ground lights, roof plant
  for (const s of [-63, -21, 21, 63]) {
    box(b, s - 1.8, s + 1.8, 4.6, 5.1, -33, T0, STEEL, 0, { bottom: true }); box(b, s - 1.8, s + 1.8, 7.9, 8.2, -33, T0, PANEL); for (const q of [-1.8, 1.7]) box(b, s + q, s + q + .1, 5.1, 7.9, -33, T0, 0x4f7080, GLASS, { top: false });
    for (let t = -32; t < T0; t += 2.4) for (const q of [-1.88, 1.74]) box(d, s + q, s + q + .14, 5.1, 7.9, t, t + .14, WHITE, 0, { top: false });
    box(b, s - 2.4, s + 2.4, 4.4, 8.5, -37, -33, PANEL, 0, { bottom: true }); box(b, s - 1.6, s + 1.6, 5.2, 7.7, -37.06, -37, 0x3a4a55); for (const q of [-1.6, 1.6]) { const p = P(s + q, 0, -35); tube(b, [[p[0], -2, p[2]], [p[0], 4.4, p[2]]], .28, STEEL, { sides: 7 }); }
  }
}
const y9 = 9.6;
