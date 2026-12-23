// Yeongdo Lighthouse, Taejongdae. White round concrete tower, 35 m, with halls
// dug into the slope and a terrace over the sea. Rebuilt in 2004.
import { GLASS, GLOW, lathe, tube, railing, slab, walls, surface, addStrut } from '../leveled-kit.mjs';
import { WHITE, CONC, STONE, STEEL, DARK, curtain, prism, frame, lamp, stairs } from './common.mjs';

export const F = frame(0, 0, .8, -.6); // s along the contour, t down to the sea
export const G = 2.2, LOW = -2.8;
const arcPts = (s, t, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [s + Math.cos(a) * r, t + Math.sin(a) * r]; });
export const TERRACE = [[-25, -4], [25, -4], [25, 6], [21, 9.6], [6, 9.6], ...arcPts(-2, 9.6, 8, 0, Math.PI, 8).slice(1), [-21, 9.6], [-25, 6]];
export const HALL_A = [[-24, -13], [-6, -13], [-6, -3.2], [-9, -1.6], [-14, -.6], [-19, -.9], [-24, -2.4]];
export const HALL_B = [[7, -13], [18, -13], ...arcPts(18, -7, 6, -Math.PI / 2, Math.PI / 2, 8).slice(1), [7, -1]];

export function build(L) {
  const { b, d } = L, W = F.ring(TERRACE), C = F.xz(0, 1);
  // Terraces with coursed stone retaining walls
  const wall = (ring, y0, y1) => walls(ring, e => {
    e.quad(b, 0, e.len, y0, y1 - .35, 0, 0x99948a); e.bar(b, -.05, e.len + .05, y1 - .35, y1 + .05, -.3, .14, 0xc3beb3);
    for (let y = y1 - 1.3; y > y0 + 2; y -= .95) e.quad(d, 0, e.len, y, y + .05, .015, 0x77736a);
    for (let s = 1.2; s < e.len - .5; s += 2.4) for (let k = 0; k < 4; k++) { const y = y1 - 1.3 - k * .95; if (y > y0) e.quad(d, s + (k % 2) * 1.2, s + (k % 2) * 1.2 + .05, y + .05, y + .95, .015, 0x77736a); }
  });
  wall(W, -12, G); slab(b, W, G, 0xb3ada1);
  const lowRing = F.ring([[-24, 9.5], [6, 9.5], [6, 14], [2, 17], [-20, 17], [-24, 14]]);
  wall(lowRing, -20, LOW); slab(b, lowRing, LOW, 0xaaa498);
  for (let i = -8; i < 9; i++) { const a = F.P(i * 3 - .02, G + .012, i > -3 && i < 3 ? 5.5 : -.5), c = F.P(i * 3 + .04, G + .012, i > -3 && i < 3 ? 5.5 : -.5), q = F.P(i * 3 + .04, G + .012, 9.3), r = F.P(i * 3 - .02, G + .012, 9.3); if (Math.abs(i) < 7) d.pushQuad(0, a, c, q, r, 0x8d887d, [0, 1, 0]); }
  // Round open air stage seats stepping down from the bow
  for (let k = 0; k < 4; k++) { const y = G - .2 - (k + 1) * .95, r = 9.2 + k * 1.05; const pts = F.ring([...arcPts(-2, 9.6, r, .12, Math.PI - .12, 14)]); for (let i = 0; i < 14; i++) { const inn = F.ring(arcPts(-2, 9.6, r - 1.3, .12, Math.PI - .12, 14)); const P = (p, h) => [p[0], h, p[1]]; b.pushQuad(0, P(pts[i], y), P(pts[i + 1], y), P(inn[i + 1], y), P(inn[i], y), 0xbdb8ac, [0, 1, 0]); b.pushQuad(0, P(pts[i], y - 1), P(pts[i], y), P(pts[i + 1], y), P(pts[i + 1], y - 1), 0xa7a297); } }
  const [sx, sz] = F.xz(16, 9.6); // stair along the wall, down to the lower deck
  { const top = F.P(13.6, 0, 11), dir = [-.8, .6], n = 26; stairs(b, [top[0] + dir[0] * 9, LOW, top[2] + dir[1] * 9], [-dir[0], -dir[1]], 2, G - LOW, 9, n, 0xb0aa9e);
    F.box(b, 13.4, 16.2, -12, G, 9.5, 12.05, 0xa39d92); F.box(b, 4.4, 13.6, -14, LOW - .05, 9.5, 12.05, 0x99948a);
    for (const t of [9.98, 12]) railing(d, [F.P(4.6, LOW, t), F.P(13.6, G, t)], { gap: 1.5, bars: 2 }); railing(d, [F.P(13.6, G, 12), F.P(16.1, G, 12), F.P(16.1, G, 9.7)], { gap: 1.3, bars: 3 }); }
  const rl = r => r.map(([s, t]) => F.P(s, G + .05, t));
  railing(d, rl([[25, -4], [25, 6], [21, 9.45], [16.1, 9.45]]), { gap: 2, bars: 3, hex: 0xcfd1cd }); railing(d, rl([[13.4, 9.45], [6, 9.45], ...arcPts(-2, 9.6, 7.85, 0, Math.PI, 8).slice(1), [-21, 9.45], [-25, 6], [-25, -3]]), { gap: 2, bars: 3, hex: 0xcfd1cd });
  railing(d, [[-23.9, 9.6], [-23.9, 14], [-20, 16.9], [2, 16.9], [5.9, 14], [5.9, 12.2]].map(([s, t]) => F.P(s, LOW + .05, t)), { gap: 2.4, bars: 2, hex: 0xcfd1cd });

  // Two halls, cut into the hill: long curved gallery and the round ended museum
  const lobby = (R, seed, roof) => {
    const ring = F.ring(R); prism(b, ring, -4, roof, WHITE, { roof: 0xa5a29a });
    walls(ring, (e, i) => {
      e.bar(b, -.05, e.len + .05, roof - .35, roof + .7, -.25, .22, 0xcfccc4); e.quad(b, 0, e.len, roof, roof + .7, -.25, 0xbab7ae);
      if (R === HALL_A && i === 6) for (const q of [1.4, 4.4, 7.4]) for (const [y, h] of [[G + .9, 2.2], [G + 4.6, 1.7]]) { e.quad(b, q, q + 1.7, y, y + h, .04, 0x4a6470, GLASS); e.bar(d, q - .12, q + 1.82, y - .14, y, 0, .2, 0xc3beb3); e.bar(d, q + .8, q + .88, y, y + h, .04, .13, STEEL); }
      if (i === 0 || (R === HALL_A && (i === 6 || i === 1)) || (R === HALL_B && i === R.length - 1)) return; // hill and tower sides stay solid
      if (R === HALL_A || i === 9) {
        curtain(L, e, { s0: .3, s1: e.len - .3, ys: [G + .3, G + 3.9, roof - .75], bay: 1.7, band: .5, bandOut: .2, seed: seed + i, lit: .3, o: .06 });
      } else { const on = i % 3 === 0; e.quad(b, .35, e.len - .35, roof - 2.6, roof - 1.4, .05, on ? 0x827c6c : 0x4a6470, on ? GLOW : GLASS); e.quad(b, .8, e.len - .8, G + .9, G + 2.9, .05, 0x4a6470, GLASS); e.bar(d, .7, e.len - .7, G + .75, G + .9, 0, .2, 0xc3beb3); e.bar(d, e.len / 2 - .05, e.len / 2 + .05, G + .9, G + 2.9, .05, .14, STEEL); e.bar(d, 0, e.len, G + 3.55, G + 3.62, 0, .03, 0xb2afa6); }
    });
  };
  lobby(HALL_A, 3, G + 7.6); lobby(HALL_B, 21, G + 6.4);
  // Entrance canopies and doors
  F.box(b, 8.6, 13.2, G + 3.3, G + 3.55, -1, 1.5, WHITE, 0, { bottom: true });
  for (const s of [8.9, 12.9]) tube(b, [F.P(s, G, 1.25), F.P(s, G + 3.3, 1.25)], .1, STEEL, { sides: 6 });
  F.box(d, 10.4, 11.4, G + 3.26, G + 3.3, -.1, .5, 0x9a968a, GLOW, { bottom: true });
  // Link between the halls behind the tower
  F.box(b, -6, 7, -3, G + 4.4, -13, -4.6, 0xcbc8c0); F.box(b, -5.6, 6.6, G + .4, G + 3.7, -4.6, -4.54, 0x46616d, GLASS); F.box(b, -6.2, 7.2, G + 4.4, G + 4.7, -13, -4.1, WHITE, 0, { bottom: true });
  for (let s = -4; s < 6.5; s += 1.7) F.box(d, s - .05, s + .05, G + .4, G + 3.7, -4.54, -4.44, STEEL);

  // Tower
  const [cx, cz] = C, T = G + 35, R = y => 3.55 + (2.75 - 3.55) * (y - G - 2) / 24, la = (p, hex, o) => lathe(b, cx, cz, p, hex, { sides: 28, ...o }), ld = (p, hex, o) => lathe(d, cx, cz, p, hex, { sides: 28, ...o });
  la([[4.7, -4], [4.7, G + .5], [4.2, G + .55]], 0xb5b0a5); la([[4.2, G + .5], [4.1, G + 1.7], [3.6, G + 2.1], [R(G + 2.1), G + 2.1], [R(14), 14], [2.75, G + 26]], WHITE);
  for (let y = G + 5; y < G + 25.5; y += 3) ld([[R(y) + .012, y], [R(y) + .012, y + .05]], 0xb9b6ad);
  // Windows climbing with the inner stair
  for (let i = 0; i < 15; i++) {
    const y = G + 3.6 + i * 1.46, a = 1.25 + i * .72, c = Math.cos(a), s = Math.sin(a), at = (u, h, o) => { const r = R(y) + o; return [cx + c * r - s * u, h, cz + s * r + c * u]; };
    b.pushQuad(i % 4 === 1 ? GLOW : GLASS, at(-.33, y, .03), at(-.33, y + 1.05, .03), at(.33, y + 1.05, .03), at(.33, y, .03), i % 4 === 1 ? 0x787568 : 0x41565f, [c, 0, s]);
    for (const [u0, u1, h0, h1] of [[-.42, .42, -.12, 0], [-.42, .42, 1.05, 1.15], [-.42, -.33, 0, 1.05], [.33, .42, 0, 1.05]]) d.pushQuad(0, at(u0, y + h0, .1), at(u0, y + h1, .1), at(u1, y + h1, .1), at(u1, y + h0, .1), 0xc4c1b8, [c, 0, s]);
  }
  { const a = Math.atan2(.8, .6), c = Math.cos(a), s = Math.sin(a), at = (u, h, r = 4.22) => [cx + c * r - s * u, h, cz + s * r + c * u]; // door toward the sea
    b.pushQuad(GLASS, at(-.75, G + .1, 4.72), at(-.75, G + 2.5, 4.72), at(.75, G + 2.5, 4.72), at(.75, G + .1, 4.72), 0x41565f, [c, 0, s]);
    for (const u of [-.9, .9]) addStrut(b, at(u, G, 4.6), at(u, G + 2.7, 4.6), .18, WHITE); addStrut(b, at(-1.1, G + 2.7, 4.5), at(1.1, G + 2.7, 4.5), .28, WHITE); addStrut(d, at(0, G + .1, 4.75), at(0, G + 2.5, 4.75), .04, STEEL); }
  // Observation room, gallery, lantern and dome
  const O = G + 26;
  la([[2.75, O], [3.1, O + .4], [4, O + 1.1], [4.1, O + 1.5], [3.95, O + 1.55]], WHITE);
  la([[3.8, O + 1.5], [3.8, O + 3.7]], 0x4b6875, { bucket: GLASS }); la([[3.95, O + 3.65], [4.55, O + 3.85], [4.55, O + 4.15], [1.9, O + 4.2]], WHITE);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, p = (r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; tube(d, [p(3.86, O + 1.5), p(3.86, O + 3.7)], .06, WHITE, { sides: 4 }); tube(d, [p(4.4, O + 4.2), p(4.4, O + 5.25)], .03, 0xc9cbc7, { sides: 4 }); }
  for (const y of [.5, .8, 1.05]) tube(y > 1 ? b : d, Array.from({ length: 24 }, (_, i) => [cx + Math.cos(i / 12 * Math.PI) * 4.4, O + 4.2 + y, cz + Math.sin(i / 12 * Math.PI) * 4.4]), y > 1 ? .045 : .02, 0xc9cbc7, { sides: 4, closed: true });
  ld([[3.83, O + 1.55], [3.83, O + 1.75]], 0xb8ad93, { bucket: GLOW });
  la([[2, O + 4.2], [2, O + 5.2], [2.15, O + 5.25], [2.15, O + 5.4], [1.8, O + 5.42]], WHITE); la([[1.8, O + 5.4], [1.8, O + 7.3]], 0x7f959b, { bucket: GLOW });
  la([[1.95, O + 7.25], [2.1, O + 7.35], [2.1, O + 7.5], [1.85, O + 7.7], [1.2, O + 8.25], [.45, O + 8.55], [.25, O + 8.6], [.25, O + 8.85], [.05, O + 9]], 0xc9c8c3);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; tube(d, [[cx + Math.cos(a) * 1.83, O + 5.4, cz + Math.sin(a) * 1.83], [cx + Math.cos(a) * 1.83, O + 7.3, cz + Math.sin(a) * 1.83]], .045, WHITE, { sides: 4 }); }
  tube(b, [[cx, O + 8.9, cz], [cx, O + 11, cz]], .035, STEEL, { sides: 4 });

  // Endless Light sculpture: a tilted white hoop pierced by a red needle
  const q = F.xz(15.5, 4.6), hoop = Array.from({ length: 28 }, (_, i) => { const a = i / 14 * Math.PI; const u = Math.cos(a) * 2.9, v = Math.sin(a) * 2.9; return [q[0] + .8 * u - .6 * v * .3, G + 3.9 + v, q[1] - .6 * u - .8 * v * .3]; });
  lathe(b, q[0], q[1], [[2.1, G], [2.1, G + .45], [1.7, G + .5], [0, G + .5]], 0x9a958b, { sides: 16 }); tube(b, hoop, .24, 0xd4d2cc, { sides: 8, closed: true });
  tube(b, [[q[0] - .3, G + .4, q[1] + .3], [q[0], G + 4.5, q[1]], [q[0] + .45, G + 10.4, q[1] - .45]], u => .34 * (1 - u) + .03, 0x9a3f36, { sides: 8 });
  for (const [s, r] of [[-17, 1], [-13, .8]]) { // low stone pieces in the art garden
    const p = F.xz(s, 5.5); lathe(b, p[0], p[1], [[r, G], [r, G + .3]], 0xa9a398, { sides: 4, hard: true }); slab(b, [[-1, 0], [0, -1], [1, 0], [0, 1]].map(([x, z]) => [p[0] + x * r, p[1] + z * r]), G + .3, 0xa9a398);
    tube(b, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [p[0] + Math.cos(a) * r * .6, G + .3 + Math.sin(a) * 1.7 * r, p[1] + Math.sin(a * 2) * .2]; }), u => .16 + .12 * Math.sin(u * Math.PI), 0x6d6a63, { sides: 7 });
  }
  for (const [s, t] of [[-22, 6], [-10, 4], [6, 7], [21, 5]]) { const p = F.xz(s, t); lamp(d, p[0], p[1], G, 3.6); }
  for (const s of [-19, -8, 8.5]) { F.box(d, s - .9, s + .9, G + .36, G + .46, 7.4, 7.9, 0x86684a, 0, { bottom: true }); for (const k of [-.7, .7]) F.box(d, s + k - .06, s + k + .06, G, G + .36, 7.45, 7.85, 0x6a6e70); }
}
