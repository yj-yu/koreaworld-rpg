// Yeongdo Lighthouse, Taejongdae. White round concrete tower, 35 m, below a green roofed hall and a white
// stepped house that follow the slope down to it. Rebuilt in 2004. Plan read by eye from an aerial view, faces from the
// tourism office photo at english.visitkorea.or.kr vcontsId=84952 (reference only). Heights and windows estimated.
import { GLASS, GLOW, lathe, tube, railing, slab, walls, addStrut } from '../leveled-kit.mjs';
import { WHITE, STEEL, prism, lamp } from './common.mjs';

export const G = 0;
const WOOD = 0x6d4f3a, SIDE = 0xcdd0d0;
export const UPPER = [[-29.8, -24.2], [-24.8, -23.6], [-23.1, -13.8], [-16, -10.9], [-16.4, -2.3], [-32.5, -9.2]];
export const STEP = [[-16.4, -10.6], [3, -8.8], [3, -5], [-4.8, -5], [-4.8, 1.2], [-16.4, -1.9]];
export const DECKS = [[-4.7, -4.9], [3, -4.9], [13, -1.4], [13, 8.2], [2, 8.2], [-4.7, 5.6]];
const HI = 28, topY = x => 20.6 - (x + 16.4) * .7; // heights above the tower foot

export function build(L) {
  const { b, d } = L;
  // Terrace on a stone retaining wall over the steep slope.
  walls(DECKS, e => {
    e.quad(b, 0, e.len, -19, -.4, 0, 0x99948a); e.bar(b, -.05, e.len + .05, -.4, .06, -.3, .16, 0xc3beb3);
    for (let y = -1.5; y > -13; y -= 1) { e.quad(d, 0, e.len, y, y + .06, .02, 0x77736a); for (let s = (y & 1) * .8 + .6; s < e.len; s += 2.3) e.quad(d, s, s + .05, y + .06, y + 1, .02, 0x77736a); }
  });
  slab(b, DECKS, .04, 0x9a7f69);
  for (let x = -4; x < 13; x += .55) d.pushQuad(0, [x, .055, x < 3 ? -4.8 : -4.8 + (x - 3) * .35], [x + .04, .055, x < 3 ? -4.8 : -4.8 + (x - 3) * .35], [x + .04, .055, x < 2 ? 5.7 + (x + 4.7) * .39 : 8.1], [x, .055, x < 2 ? 5.7 + (x + 4.7) * .39 : 8.1], 0x6f5a48, [0, 1, 0]);
  railing(b, [[3.2, .05, -4.6], [12.8, .05, -1.2], [12.8, .05, 8], [2, .05, 8], [-4.5, .05, 5.5]], { gap: 2.2, bars: 1, h: 1.15, hex: WOOD, r: .055 });
  railing(d, [[3.2, .05, -4.6], [12.8, .05, -1.2], [12.8, .05, 8], [2, .05, 8], [-4.5, .05, 5.5]], { gap: 9, bars: 2, h: .78, hex: WOOD, r: .05 });
  // White drum of the fog signal at the outer corner.
  lathe(b, 10.4, 5.6, [[1.25, 0], [1.25, 2.2], [1.45, 2.25], [1.45, 2.45], [.5, 2.95], [0, 3]], WHITE, { sides: 16 }); tube(b, [[10.4, 2.9, 5.6], [10.4, 4.4, 5.6]], .05, STEEL, { sides: 4 });

  // Upper hall: white walls, louvred glass gallery to the south east, green flat roof behind a parapet.
  prism(b, UPPER, 6, HI, WHITE, { roof: 0x4f7f62 });
  walls(UPPER, (e, i) => {
    e.bar(b, -.05, e.len + .05, HI - .3, HI + .75, -.25, .15, 0xcfccc4); e.quad(b, 0, e.len, HI, HI + .75, -.25, 0xbab7ae);
    for (const y of [20, 24]) e.bar(d, 0, e.len, y, y + .1, 0, .06, 0xb5b2aa);
    if (i === 4) { // long south face
      const m = e.len * .56;
      e.bar(b, 0, m, 20.6, 27.2, 0, 1.5, 0x8d9698); e.quad(b, .3, m - .3, 21.1, 26.7, 1.52, 0x3d5563, GLASS);
      for (let k = 0; k < 13; k++) e.bar(b, .15, m - .15, 21.05 + k * .44, 21.2 + k * .44, 1.52, 1.8, 0x9fa9a9);
      for (let s = .15; s < m; s += 1.9) e.bar(d, s, s + .08, 20.8, 27, 1.55, 1.86, 0x7e8788);
      e.quad(b, .4, m - .4, 16.8, 19.9, .05, 0x46606b, GLASS); for (let s = .4; s < m; s += 1.5) e.bar(b, s, s + .09, 16.8, 19.9, .05, .16, 0xb9bcba);
      for (const [s, y, w] of [[m + 1.1, 23.6, 2.4], [m + 4.4, 23.6, 1.8]]) { e.quad(b, s, s + w, y, y + 1.7, .04, 0x46606b, GLASS); e.bar(b, s - .1, s + w + .1, y - .14, y, 0, .18, 0xbcb9b1); e.quad(d, s + w / 2 - .04, s + w / 2 + .04, y, y + 1.7, .09, 0xb9bcba); }
      e.bar(b, m + .6, e.len - .6, 22.4, 22.6, 0, 1.4, 0xc4c2ba);
    } else if (i === 3 || i === 0 || i === 1) for (let s = 1; s + 1.4 < e.len; s += 2.4) for (const y of [17.6, 21.4, 25]) { const on = (Math.round(s) + i + y) % 5 < 1; e.quad(b, s, s + 1.4, y, y + 1.3, .04, on ? 0x827c6c : 0x46606b, on ? GLOW : GLASS); e.bar(d, s - .08, s + 1.48, y - .12, y, 0, .14, 0xbcb9b1); }
  });
  for (const [x, z, w, h] of [[-26.5, -16, 2, 1.6], [-21, -7.5, 1.4, 1.1], [-27.5, -20.5, 1.2, 1]]) prism(b, [[x - w, z - w], [x + w, z - w], [x + w, z + w], [x - w, z + w]], HI, HI + h, 0xc0beb6);

  // Stepped house: pale boarded walls, roof falling as wide stairs from the hall to the tower.
  walls(STEP, (e, i) => {
    const q = STEP[i], r = STEP[(i + 1) % 6], y0 = topY(q[0]), y1 = topY(r[0]), at = (s, o = 0) => e.p(s, y0 + (y1 - y0) * s / e.len, o);
    b.pushQuad(0, e.p(0, -9), at(0), at(e.len), e.p(e.len, -9), SIDE, e.p(0, 0, 1).map((v, k) => v - e.p(0, 0)[k]));
    const cap = (o0, o1, h) => [at(0, o0), at(e.len, o0), at(e.len, o1), at(0, o1)].map(p => [p[0], p[1] + h, p[2]]);
    b.pushQuad(0, ...cap(-.3, .12, .95), 0xdad8d2, [0, 1, 0]); for (const o of [-.3, .12]) { const lo = cap(o, o, -.05), hi = cap(o, o, .95); b.pushQuad(0, lo[0], hi[0], hi[1], lo[1], 0xd0cfc9); }
    const top = s => y0 + (y1 - y0) * s / e.len;
    for (let y = -4; y < Math.max(y0, y1) - .3; y += .62) { let s0 = 0, s1 = e.len; if (y > Math.min(y0, y1)) { const c = (y - y0) / (y1 - y0) * e.len; if (y1 < y0) s1 = c; else s0 = c; } e.quad(d, s0, s1, y, y + .05, .015, 0xa3a8a8); }
    if (i === 4 || i === 1 || i === 3) for (let k = 0; k < Math.floor(e.len / 5.5) * 2; k++) for (let m = 0; m < 3; m++) { const s = 1.2 + Math.floor(k / 2) * 5.4 + m * 1.05, y = Math.floor((top(s + .7) - 2.6 - (k % 2) * 3.6) / .62) * .62; if (y > -3 && s + .7 < e.len && y + 1.5 < top(s) && y + 1.5 < top(s + .7)) { const on = (k + m) % 4 === 0; e.quad(b, s, s + .7, y, y + .75, .04, on ? 0x827c6c : 0x46606b, on ? GLOW : GLASS); e.bar(d, s - .06, s + .76, y - .08, y, 0, .1, 0xbcbebc); } }
    if (i === 3) { e.quad(b, 1.6, 4.4, .1, 2.7, .05, 0x46606b, GLASS); e.bar(b, 1.3, 4.7, 2.7, 2.95, 0, 1.3, WHITE); }
  });
  // Stair treads on the falling roof.
  const n = 30, x0 = -16.3, dx = 19.2 / n;
  for (let i = 0; i < n; i++) { const x = x0 + i * dx, y = topY(x + dx) - .1, z1 = u => u < -4.8 ? 1.2 - (-4.8 - u) * .267 - .3 : -5.3, z0 = u => -10.6 + (u + 16.4) * .093 + .3, a = z1(x + dx * .5), c = z0(x + dx * .5);
    b.pushQuad(0, [x, y, c], [x, y, a], [x + dx, y, a], [x + dx, y, c], i % 6 === 5 ? 0xb3aea4 : 0xa8a49b, [0, 1, 0]); b.pushQuad(0, [x, y, c], [x, y + dx * .7, c], [x, y + dx * .7, a], [x, y, a], 0x918d84, [1, 0, 0]); }

  // Tower
  const [cx, cz] = [0, 0], T = G + 35, R = y => 3.55 + (2.75 - 3.55) * (y - G - 2) / 24, la = (p, hex, o) => lathe(b, cx, cz, p, hex, { sides: 28, ...o }), ld = (p, hex, o) => lathe(d, cx, cz, p, hex, { sides: 28, ...o });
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

  // Endless Light sculpture on the slope south west of the tower: a tall red hoop with a white needle.
  const S = [-33.5, 21.4], SY = 12.9, hoop = Array.from({ length: 26 }, (_, i) => { const a = i / 13 * Math.PI, u = Math.cos(a) * 2.6, v = Math.sin(a) * 5; return [S[0] + .95 * u - v * .16, SY + 5.4 + v, S[1] + .3 * u + v * .5]; });
  lathe(b, S[0], S[1], [[3.2, SY - 7], [3.2, SY + .45], [2.8, SY + .5], [0, SY + .5]], 0xa89f92, { sides: 18 }); tube(b, hoop, .26, 0xa8483c, { sides: 7, closed: true });
  tube(b, [[S[0] - .6, SY + .4, S[1] + 1.4], [S[0], SY + 6, S[1]], [S[0] + .7, SY + 12.4, S[1] - 1.5]], u => .36 * (1 - u) + .03, WHITE, { sides: 7 });
  for (const [x, z] of [[11.8, 1], [3.5, 6.9], [-3.6, 4.6]]) lamp(d, x, z, 0, 3.4);
}
