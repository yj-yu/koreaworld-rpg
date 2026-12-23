// Seongmodang, Daegu (1918): the brick and stone front that holds a copy of the Lourdes cave, facing its lawn.
// Place, angle and roof from an aerial view; front read off public tourism photographs (width about 14.8 m, height 11 m by
// scale of people, estimated). Known from those pictures: grey brick corner piers with small spires, blind arcade, pierced
// parapet, Latin votive line, statue on the right in the rock. Estimated: depth of the cave, the sides and the back.
import { addBox, addPolyFrustum, createLeveled, surface, mulberry32, GLOW } from '../leveled-kit.mjs';
import { group, plane, wall, opening, courses, lamp } from './parts.mjs';
import { tone, boxPts } from './hanok.mjs';

const RY = 2.906, X = 7.4, T = 10.1, D = -8.6, R = 4.9, SP = 1.55, CX = X;
export const SITE = { lat: 35.86095, lon: 128.586272, near: 700, name: '대구 성모당', nameEn: 'Seongmodang Grotto, Daegu', gu: '대구 중구',
  notes: 'Place, angle and roof from an aerial view; the front was compared with public tourism photographs. Size of the front (about 14.8 x 11 m) is estimated from people in the pictures; the depth of the cave, sides and back are estimated.',
  note: '남산동 성모당의 붉은 벽돌과 회색 벽돌 기둥 정면, 큰 아치 안의 바위 동굴과 성모상, 위쪽 라틴어 글귀까지 잔디 쪽을 바라보고 서 있습니다.' };
const F = { x: 0, z: 0, ry: RY };
export const POLY = boxPts(F, -9.5, 9.5, -14.5, 3.5);
const BR = 0xad6a50, BR2 = 0x955543, MO = 0xc6a18c, GR = 0x9d9a90, GR2 = 0x827f76, ST = 0xb5b1a5;

/** Letters as strokes on a 4 wide, 6 high grid. */
const AB = { E: ['0060', '0646', '0040', '0333'], X: ['0046', '0640'], V: ['0620', '2046'], O: ['0060', '4046', '0040', '0646'], T: ['2026', '0646'], I: ['0006'], M: ['0006', '0622', '2246', '4046'], A: ['0026', '2640', '1232'], C: ['0006', '0646', '0040'], U: ['0006', '0040', '4046'], L: ['0006', '0040'], N: ['0006', '0640', '4046'], P: ['0006', '0646', '4346', '0343'] };
AB.E[0] = '0006'; AB.O[0] = '0006';
function letters(L, e, s0, y, text, h) {
  const u = h / 6; let s = s0; for (const ch of text) { if (ch === ' ') { s += u * 3; continue; }
    for (const k of AB[ch]) { const [a, c, p, q] = [...k].map(Number), dx = p - a, dy = q - c, l = Math.hypot(dx, dy), w = .42, nx = -dy / l * w, ny = dx / l * w, P = (m, n) => e.P(s + m * u, y + n * u, .075); L.d.pushQuad(0, P(a - nx, c - ny), P(p - nx, q - ny), P(p + nx, q + ny), P(a + nx, c + ny), 0xdedbd2, e.n); }
    s += u * (ch === 'I' ? 2 : 5.6); }
  return s;
}
/** Corner pier: grey bricks round a red panel, bands, cap and spire. */
function pier(L, s0, s1, e) {
  const { b, d } = L, o = .42, w = .5;
  e.bar(b, s0, s1, -1.5, T + .1, 0, o - .12, BR, { low: false });
  for (const [a, c] of [[s0 - .08, s0 + w], [s1 - w, s1 + .08]]) { e.bar(b, a, c, -1.5, T + .15, 0, o, GR, { low: false }); for (let y = .1, i = 0; y < T; y += .36, i++) e.quad(d, a, c, y, y + .03, o + .004, GR2), e.quad(d, a + (i % 2 ? .18 : .34), a + (i % 2 ? .21 : .37), y + .03, y + .36, o + .004, GR2); }
  for (const [y, h] of [[-.1, .55], [1.3, .16], [2.9, .16], [4.6, .16], [6.4, .16], [7.55, .2], [9.05, .2], [T, .3]]) e.bar(b, s0 - .16, s1 + .16, y, y + h, 0, o + .09, y > 9.9 ? ST : GR);
  for (let y = .7; y < 9; y += .24) e.quad(d, s0 + w, s1 - w, y, y + .025, o - .115, MO); for (const y of [.75, 8]) e.quad(b, (s0 + s1) / 2 - .16, (s0 + s1) / 2 + .16, y, y + .75, o - .1, ST);
  for (const s of [s0 + .2, s1 - .2]) { const p = e.P(s, 0, .16); addBox(b, p[0] - .3, p[0] + .3, T + .3, T + 1.15, p[2] - .3, p[2] + .3, GR); addBox(b, p[0] - .36, p[0] + .36, T + 1.15, T + 1.26, p[2] - .36, p[2] + .36, ST); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: T + 1.26, y1: T + 1.95, r0: .4, r1: .05, sides: 4, hex: ST, angleOff: Math.PI / 4, capTop: false }); addPolyFrustum(d, { cx: p[0], cz: p[2], y0: T + 1.9, y1: T + 2.12, r0: .05, r1: .1, sides: 5, hex: ST }); }
}
/** Rock vault behind the arch, uneven, with a dark mouth and a niche. */
function cave(L) {
  const { b, d } = L, bump = (u, v) => .22 * Math.sin(u * 13 + v * 7) + .16 * Math.sin(u * 29 - v * 11 + 2) + .12 * Math.cos(v * 17 + u * 5);
  const edge = u => { const a = Math.PI * (1 - u), k = SP; const n = u < .12 ? [-R, k * u / .12] : u > .88 ? [R, k * (1 - u) / .12] : [Math.cos(Math.PI * (1 - (u - .12) / .76)) * R, k + Math.sin(Math.PI * (u - .12) / .76) * R]; return n; };
  const rock = (u, v) => tone(0x8f8578, .74 + .3 * Math.abs(Math.sin(u * 17 + v * 9)) * (1 - v * .45) + .12 * Math.sin(v * 23 + u * 31));
  surface(b, (u, v) => { const [x, y] = edge(u), s = 1 - .5 * v ** 1.5, g = v ? bump(u, v) : 0; return [x * s + g * Math.max(-1, Math.min(1, x / 2)) * .7, (y * (1 - .36 * v ** 1.6)) + g * (y > .2 ? .8 : 0), -.55 - 5.2 * v ** .8]; }, 22, 7, rock);
  surface(b, (u, v) => { const x = (u - .5) * 6.8, y = v * 4.9, g = .3 * Math.sin(u * 11 + v * 8) + .22 * Math.sin(u * 23 - v * 15); return [x, y, -5.2 + g * (1 - .6 * v) + .9 * v * v]; }, 10, 7, (u, v) => tone(0x787065, .74 + .3 * Math.abs(Math.sin(u * 13 + v * 19))));
  // the fold of rock over the cave mouth, the mouth itself, the round niche
  surface(b, (u, v) => { const x = -4.3 + u * 7.4, h = 2.5 + 1.15 * Math.sin(u * 2.9) + .25 * Math.sin(u * 17); return [x, h + v * (.55 + .2 * Math.sin(u * 9)), -3.2 - 1.3 * v - .9 * Math.abs(u - .45) + .25 * Math.sin(u * 21 + v * 5)]; }, 14, 3, (u, v) => tone(0x948a7c, .82 + .3 * Math.abs(Math.sin(u * 19 + v * 7))));
  const M = 9; for (let i = 0; i < M; i++) { const f = k => [-3.9 + 6.2 * k / M, 2.75 + 1.0 * Math.sin(k / M * 2.9)], [p, q] = [f(i), f(i + 1)]; b.pushQuad(0, [p[0], 0, -4.35], [q[0], 0, -4.35], [q[0], q[1], -4.1], [p[0], p[1], -4.1], 0x201d1b, [0, 0, 1]); }
  const N = 9; for (const [x, y, rx, ry] of [[2.05, 4.3, .75, 1.15]]) for (let i = 1; i < N - 1; i++) { const q = k => [x + Math.cos(k / N * 6.283) * rx, y + Math.sin(k / N * 6.283) * ry, -2.75]; b.pushTri(0, q(0), q(i), q(i + 1), 0x342f2b, [0, 0, 1]); }
  const Q = (y0, y1, r0, r1, h, n = 7) => addPolyFrustum(b, { cx: 2.05, cz: -2.35, y0, y1, r0, r1, sides: n, hex: h }); addBox(b, 1.45, 2.65, 2.75, 3.25, -3.2, -1.95, 0x6a6258, 0, { bottom: true }); Q(3.25, 4.35, .27, .2, 0xe2e3e0); Q(4.35, 4.85, .24, .15, 0xe2e3e0); Q(4.85, 5.12, .13, .1, 0xe0cfba); addBox(d, 1.98, 2.12, 3.4, 4.2, -2.13, -2.09, 0x86a9c8); addPolyFrustum(b, { cx: 2.05, cz: -2.4, y0: 4.5, y1: 5.2, r0: .25, r1: .12, sides: 7, hex: 0xd4dbe2 });
  b.pushQuad(0, [-R, .12, -5.6], [R, .12, -5.6], [R, .12, .2], [-R, .12, .2], 0x9b9588, [0, 1, 0]);
  // altar, rail and candles
  addBox(b, -1.2, 1.2, .12, 1.1, -2.2, -1.4, 0xd1cdc2); addBox(b, -1.35, 1.35, 1.1, 1.22, -2.3, -1.3, 0xdedbd2); for (const x of [-.8, .8]) addBox(b, x - .05, x + .05, 1.22, 1.5, -1.85, -1.75, 0xf4dfae, GLOW);
  for (const [a, c] of [[-4.6, -1], [1, 4.6]]) { for (const y of [.55, .95]) addBox(b, a, c, y, y + .06, -.02, .06, 0x6b2c28); for (let x = a; x <= c + .01; x += .3) addBox(d, x - .02, x + .02, .12, .98, 0, .04, 0x6b2c28); }
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .88, metal: 0 }, emissive: [1, .8, .48] }), { b, d } = L, rng = mulberry32(1918);
  group(L, 0, 0, RY, () => {
    const e = plane([-X, 0], [X, 0]), arch = { pts: [[CX - R, -.4], [CX + R, -.4], ...Array.from({ length: 21 }, (_, i) => [CX + Math.cos(Math.PI * i / 20) * R, SP + Math.sin(Math.PI * i / 20) * R])], fill: null, bars: [1, 1], frame: 0x7b786f, sill: 0, depth: .6, deep: true, noSill: true };
    wall(L, e, [[0, -1.5], [e.len, -1.5], [e.len, T], [0, T]], [arch], BR, { reveal: GR2 });
    // brick courses, cut at the arch, some burnt bricks
    for (let y = .1; y < 7.6; y += .23) { const h = y - SP, q = h > 0 ? (Math.abs(h) < R + .6 ? Math.sqrt((R + .6) ** 2 - h * h) : 0) : R + .6; for (const [a, c] of q > .05 ? [[1.9, CX - q], [CX + q, e.len - 1.9]] : [[1.9, e.len - 1.9]]) { if (c - a < .1) continue; e.quad(d, a, c, y, y + .025, .008, MO); for (let k = 0; k < (c - a) * .7; k++) { const s = a + rng() * (c - a - .3); e.quad(d, s, s + .26, y + .035, y + .22, .006, tone(BR, .72 + rng() * .5)); } } }
    // arch ring: two rows of voussoirs and the date stone
    const n = 34; for (let i = 0; i < n; i++) { const a = Math.PI * i / n, c = Math.PI * (i + 1) / n, P = (t, r, o) => e.P(CX + Math.cos(t) * r, SP + Math.sin(t) * r, o), h = tone(GR, .9 + rng() * .2);
      b.pushQuad(0, P(a, R - .02, .16), P(c, R - .02, .16), P(c, R + .52, .16), P(a, R + .52, .16), h, e.n); b.pushQuad(0, P(a, R + .52, .16), P(c, R + .52, .16), P(c, R + .52, 0), P(a, R + .52, 0), GR2, [0, 1, 0]); b.pushQuad(0, P(a, R - .02, .16), P(c, R - .02, .16), P(c, R - .02, -.6), P(a, R - .02, -.6), tone(h, .85), [-Math.cos(a), -1, 0]); d.pushQuad(0, P(a, R - .02, .165), P(a + .006, R - .02, .165), P(a + .006, R + .52, .165), P(a, R + .52, .165), GR2, e.n); d.pushQuad(0, P(a, R + .24, .166), P(c, R + .24, .166), P(c, R + .27, .166), P(a, R + .27, .166), GR2, e.n); }
    for (const s of [CX - R - .5, CX + R]) { e.bar(b, s, s + .5, -.4, SP, 0, .18, GR, { low: false }); e.bar(b, s - .06, s + .56, SP - .12, SP + .06, 0, .24, ST); for (let y = 0; y < SP; y += .3) e.quad(d, s, s + .5, y, y + .025, .185, GR2); }
    e.bar(b, CX - .36, CX + .36, SP + R - .12, SP + R + .85, 0, .3, ST); e.quad(d, CX - .24, CX + .24, SP + R + .1, SP + R + .3, .305, GR2); e.quad(d, CX - .24, CX + .24, SP + R + .4, SP + R + .6, .305, GR2);
    // votive line between bands, blind arcade, cornice and pierced parapet
    const a0 = 1.9, a1 = e.len - 1.9; e.bar(b, a0, a1, 7.5, 7.62, 0, .16, GR, { ends: false }); e.quad(b, a0, a1, 7.62, 8.35, .04, 0xa05d49); e.bar(b, a0, a1, 8.35, 8.5, 0, .16, GR, { ends: false });
    const tx = 'EX VOTO IMMACULATAE CONCEPTIONI', wd = t => [...t].reduce((s, c) => s + (c === ' ' ? 3 : c === 'I' ? 2 : 5.6), 0) * .4 / 6; letters(L, e, CX - wd(tx) / 2, 7.79, tx, .4);
    for (let i = 0; i < 5; i++) { const w = (a1 - a0) / 5, c = a0 + (i + .5) * w, m = 8, r = w * .4; for (let k = 0; k < m; k++) { const P = (t, q, o) => e.P(c + Math.cos(t) * q, 8.62 + Math.sin(t) * q * .85, o), t0 = Math.PI * k / m, t1 = Math.PI * (k + 1) / m; b.pushQuad(0, P(t0, r, .1), P(t1, r, .1), P(t1, r + .14, .1), P(t0, r + .14, .1), GR, e.n); b.pushQuad(0, P(t0, r, .1), P(t1, r, .1), P(t1, r, 0), P(t0, r, 0), GR2, [0, -1, 0]); }
      for (let y = 8.7; y < 9.4; y += .23) e.quad(d, c - r * .8, c + r * .8, y, y + .025, .01, MO); }
    e.bar(b, a0, a1, 9.62, 9.78, 0, .2, GR, { ends: false }); for (let s = a0 + .1; s < a1; s += .42) e.bar(d, s, s + .2, 9.48, 9.62, 0, .16, GR, { ends: false });
    e.bar(b, a0, a1, 9.78, T, 0, .3, ST, { ends: false }); e.bar(b, a0, a1, T, T + .12, -.2, .2, ST, { ends: false }); e.bar(b, a0, a1, T + .62, T + .76, -.2, .24, ST, { ends: false }); e.quad(b, a0, a1, T + .62, T + .76, -.2, ST);
    const m = 22; for (let i = 0; i <= m; i++) { const s = a0 + (a1 - a0) * i / m; e.bar(b, s - .06, s + .06, T + .12, T + .62, -.08, .08, GR, { ends: true }); if (i < m) { const c = s + (a1 - a0) / m / 2, q = (u, v) => e.P(c + u, T + .37 + v, 0); for (const g of [-1, 1]) d.pushQuad(0, q(-.24, -.25 * g - .04), q(-.24, -.25 * g + .04), q(.24, .25 * g + .04), q(.24, .25 * g - .04), ST, e.n); } }
    pier(L, 0, 1.85, e); pier(L, e.len - 1.85, e.len, e);
    // sides and back in the same brick, flat pale roof behind the parapet
    for (const [p, q, h] of [[[X, 0], [X, D], T - .4], [[X, D], [2.6, D], T - .4], [[-2.6, D], [-X, D], T - .4], [[-X, D], [-X, 0], T - .4], [[2.6, D], [2.6, D - 4.2], 6.5], [[2.6, D - 4.2], [-2.6, D - 4.2], 6.5], [[-2.6, D - 4.2], [-2.6, D], 6.5]]) { const w = plane(p, q); w.quad(b, 0, w.len, -1.5, h, 0, BR); w.bar(b, 0, w.len, -1.5, .45, 0, .1, GR, { low: false, ends: false }); w.bar(b, 0, w.len, h - .3, h, 0, .14, ST, { ends: false }); w.bar(b, 0, w.len, h * .52, h * .52 + .16, 0, .08, GR, { ends: false }); for (let s = 0; s <= w.len + .01; s += w.len / Math.max(1, Math.round(w.len / 3))) w.bar(b, Math.max(0, s - .25), Math.min(w.len, s + .25), 0, h - .3, 0, .16, GR); courses(L, w, 0, w.len, .6, h - .4, .46, [], MO, .025); }
    b.pushQuad(0, [-X, T - .4, D], [X, T - .4, D], [X, T - .4, -.02], [-X, T - .4, -.02], 0xc9c7c0, [0, 1, 0]); b.pushQuad(0, [-2.6, 6.5, D - 4.2], [2.6, 6.5, D - 4.2], [2.6, 6.5, D], [-2.6, 6.5, D], 0xc2c0b9, [0, 1, 0]); e.quad(b, 0, e.len, T - .4, T, -.21, BR2); plane([2.6, D], [-2.6, D]).quad(b, 0, 5.2, 6.4, T - .4, 0, BR);
    // inner side of the front wall, so that the sun does not shine through it
    { const w = plane([X, -.1], [-X, -.1]); w.quad(b, 0, w.len, SP + R, T, 0, BR2); w.quad(b, 0, X - R, -1, SP + R, 0, BR2); w.quad(b, X + R, w.len, -1, SP + R, 0, BR2); for (const g of [-1, 1]) for (let i = 0; i < 5; i++) { const t = k => Math.PI / 2 * k / 5, P = (k, y) => w.P(X + g * Math.cos(t(k)) * R, y, 0); b.pushQuad(0, P(i, SP + Math.sin(t(i)) * R), P(i + 1, SP + Math.sin(t(i + 1)) * R), P(i + 1, SP + R), P(i, SP + R), BR2, w.n); } }
    cave(L);
    // name boards on the piers, candle cases and lamps by the path
    for (const s of [.92, e.len - .92]) e.bar(b, s - .32, s + .32, 3.1, 6.2, .3, .36, 0xd3d4d2);
    for (const [x, w] of [[-9, 1.5], [-6.6 + .1, 0], [5.6, 1.3]]) if (w) { addBox(b, x - w / 2, x + w / 2, -.6, 1.25, 1, 1.9, 0x8d7c62); addBox(b, x - w / 2 + .08, x + w / 2 - .08, 1.25, 1.75, 1.08, 1.82, 0xd9c08e, GLOW); addBox(b, x - w / 2 - .1, x + w / 2 + .1, 1.75, 1.88, .9, 2, 0x6c6558); }
    for (const x of [-8.6, 8.8]) lamp(L, x, 3, 3.6);
    b.pushQuad(0, [-7.4, .06, .4], [7.4, .06, .4], [7.4, .06, 2.8], [-7.4, .06, 2.8], 0x8c5b4c, [0, 1, 0]); for (let x = -7; x < 7.4; x += .5) d.pushQuad(0, [x, .064, .45], [x + .03, .064, .45], [x + .03, .064, 2.8], [x, .064, 2.8], 0xa58070, [0, 1, 0]); for (const [z, y] of [[2.8, .06]]) b.pushQuad(0, [-7.4, -1, z], [7.4, -1, z], [7.4, y, z], [-7.4, y, z], 0x9a7468, [0, 0, 1]);
  });
  return L;
}
export const COLL = () => [[-X, -R, -5.6, .45], [R, X, -5.6, .45], [-X, X, D, -5]].map(([a, c, u, v]) => ({ pts: boxPts(F, a, c, u, v), h: 10 })).concat([{ pts: boxPts(F, -2.6, 2.6, D - 4.2, D), h: 6.5 }, { pts: boxPts(F, -1.3, 1.3, -2.3, -1.3), h: 1.2 }]);
