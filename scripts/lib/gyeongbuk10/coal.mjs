// Mungyeong Coal Museum (1999), a drum like a coal briquette on the site of the old Eunseong mine.
// Plan: aerial view and OpenStreetMap (ODbL). Front: photograph on korean.visitkorea.or.kr.
// Estimated: heights (from the photograph with the plan radius), the back, the lift tower and its walkway.
import { createLeveled, lathe, ribbon } from '../leveled-kit.mjs';
import { frame } from './frame.mjs';

const STONE = 0xcfcbc0, ROUGH = 0xc6bfae, BACK = 0xa99785, DARK = 0x23282a, IRON = 0x2b332f;

export function build() {
  const L = createLeveled({ flat: 'all', seed: 5, matte: { rough: .8, metal: 0 } }), { b, d } = L;
  // u points out of the entrance, v to the left of someone leaving.
  const F = frame(0, 0, -.46, .888), at = (r, a, y) => F.p(r * Math.cos(a), y, r * Math.sin(a)), D = Math.PI / 180;
  const base = Math.atan2(.888, -.46); // angle of the entrance in the plan
  const drum = (prof, hex, o = {}) => lathe(b, 0, 0, prof, hex, { sides: 48, ...o });
  const wall = (B, r, a0, a1, y0, y1, hex, k = -1) => { const m = (a0 + a1) / 2; F.quad(B, [at(r, a0, y0), at(r, a1, y0), at(r, a1, y1), at(r, a0, y1)], hex, [Math.cos(m) * -k, 0, Math.sin(m) * -k]); };

  // Rim, soffit and recessed gallery at the top.
  drum([[16.4, 17.7], [16.4, 18.8]], 0x3b3d3a, { sides: 24 });
  drum([[16.6, 18.7], [19.2, 19.45]], 0xa39b8d);
  drum([[19.2, 19.45], [19.7, 19.6], [19.75, 20.1], [19, 20.2], [18.6, 19.6], [16.1, 19.6], [16.1, 20.2], [15.8, 20.2], [15.8, 19.2]], 0xc9c6bb);
  drum([[18.2, 17.75], [16.4, 17.75]], 0x8f9290, { sides: 24 });
  drum([[15.8, 19.25], [0, 19.25]], 0x7fae9c, { sides: 24 });
  drum([[18.25, 16.8], [18.5, 16.95], [18.5, 17.6], [18.2, 17.75]], 0xa9b5bb);
  for (let k = 0; k < 24; k++) { const a = (k + .5) * 15 * D, w = .012; for (const [p, q] of [[-w, w]]) wall(b, 17.5, a + p, a + q, 17.75, 19.05, 0xb4b1a6); }
  for (const s of [-3.7, 3.7]) for (const t of [0, 1]) {
    const c = t ? (x, y) => F.p(x, 19.32, y) : (x, y) => F.p(y, 19.32, x), len = 11.5;
    F.quad(b, [c(-len, s - .22), c(len, s - .22), c(len, s + .22), c(-len, s + .22)], 0x4d665d, [0, 1, 0]);
  }
  F.box(b, -2.2, 2.2, 19.25, 20.6, -2.2, 2.2, 0x667a72);

  // Drum of smooth granite with two rows of rough stone fields.
  drum([[18.25, 6.7], [18.25, 16.8]], STONE);
  drum([[18.25, 7.6], [18.45, 7.7], [18.45, 7.95], [18.25, 8.05]], 0xbdb9ae);
  drum([[15.2, 6.7], [18.25, 6.7]], 0xaaa294);
  for (let k = 0; k < 24; k++) for (const [y0, y1] of [[8.9, 11.9], [12.6, 15.9]]) {
    const a0 = (k * 15 + 1.7) * D, a1 = (k * 15 + 13.3) * D, r = 18.33, m = 3;
    for (let i = 0; i < m; i++) wall(b, r, a0 + (a1 - a0) * i / m, a0 + (a1 - a0) * (i + 1) / m, y0, y1, ROUGH + ((k * 5 + i * 3 + (y0 > 12 ? 1 : 0)) % 3 - 1) * 0x050505);
    // Coursed blocks stand a little proud, drawn as shaded joints.
    for (let j = 1; j < 8; j++) { const y = y0 + (y1 - y0) * j / 8; wall(d, r + .03, a0, (a0 + a1) / 2, y - .05, y + .02, 0x9f9888); wall(d, r + .03, (a0 + a1) / 2, a1, y - .05, y + .02, 0x9a9383); }
    for (let j = 0; j < 8; j += 2) { const a = a0 + (a1 - a0) * (.2 + ((j * 3 + k) % 5) * .14), y = y0 + (y1 - y0) * j / 8; wall(d, r + .03, a, a + .0035, y, y + (y1 - y0) / 8, 0x9f9888); }
  }
  for (let k = 0; k < 24; k++) { const a = k * 15 * D; wall(d, 18.29, a - .0015, a + .0015, 8.1, 16.8, 0xaaa79c); }
  for (const y of [12.25, 16.35]) for (let k = 0; k < 24; k++) wall(d, 18.29, k * 15 * D, (k + 1) * 15 * D, y - .02, y + .02, 0xaaa79c);

  // Open ground floor at the front: columns before a set back wall.
  const open = 58 * D;
  for (let k = 0; k < 12; k++) {
    const a0 = -open + 2 * open * k / 12, a1 = a0 + 2 * open / 12;
    wall(b, 14.8, a0, a1, 3.2, 6.7, k % 2 ? BACK : BACK + 0x040404); wall(b, 14.8, a0, a1, -2, 3.2, DARK);
    for (const f of [.02, .5]) wall(b, 14.86, a0 + (a1 - a0) * f, a0 + (a1 - a0) * f + .008, 0, 3.2, 0x3f7f72);
    F.quad(b, [at(14.8, a0, .12), at(14.8, a1, .12), at(18.9, a1, .12), at(18.9, a0, .12)], 0xb4aca0, [0, 1, 0]);
    wall(b, 18.9, a0, a1, -2, .12, 0xa39c90);
  }
  drum([[18.2, -2.5], [18.2, 4.3], [16.6, 4.35]], STONE, { sides: 36, from: base + open, to: base + Math.PI * 2 - open });
  drum([[16.6, 4.3], [16.6, 6.7]], 0x8d8478, { sides: 24, from: base + open, to: base + Math.PI * 2 - open });
  for (const s of [1, -1]) {
    F.quad(b, [at(14.8, open * s, -2), at(18.2, open * s, -2), at(18.2, open * s, 4.3), at(14.8, open * s, 4.3)], STONE, [Math.sin(open), 0, -s * Math.cos(open)]);
    for (const [q, w] of [[64, 2.4], [71, 3.6], [80, 3.6], [92, 3.6]]) wall(b, 18.25, (q * s - w / 2) * D, (q * s + w / 2) * D, 1, 3.1, 0x5f7f80);
  }
  for (const y of [1.4, 2.85]) wall(d, 18.23, open, open + .4, y, y + .03, 0xaaa79c), wall(d, 18.23, -open - .4, -open, y, y + .03, 0xaaa79c);
  for (let k = 0; k < 24; k++) {
    const a = (k + .5) * 15 * D, p = at(17.5, a, 0), near = Math.abs(((k + .5) * 15 + 180) % 360 - 180) < 58;
    lathe(b, p[0], p[2], near ? [[.82, .1], [.82, .6], [.62, .72], [.62, 6.7]] : [[.62, 4.3], [.62, 6.7]], 0xd3d0c6, { sides: near ? 10 : 6 });
    if (near) for (const y of [2.2, 3.7, 5.2]) lathe(d, p[0], p[2], [[.63, y], [.63, y + .04]], 0xaaa79c, { sides: 10 });
  }

  // Cast iron gate shaped like a pit mouth, with coal and miners in relief (kept abstract).
  const g = (v, y, o = 0) => F.p(17.9 + o, y, v), G = [[-2.3, -.5], [-2.3, 3.9], [0, 4.85], [2.3, 3.9], [2.3, -.5]], I = [[-1.95, -.5], [-1.95, 3.6], [0, 4.35], [1.95, 3.6], [1.95, -.5]];
  for (let i = 0; i < 4; i++) {
    F.quad(b, [g(...G[i], .4), g(...G[i + 1], .4), g(...I[i + 1], .4), g(...I[i], .4)], 0x1e2422, [1, 0, 0]);
    const o = [[0, 0, -1], [0, 1, -.3], [0, 1, .3], [0, 0, 1]][i];
    F.quad(b, [g(...G[i], .4), g(...G[i + 1], .4), g(...G[i + 1], -3), g(...G[i], -3)], IRON, o);
  }
  for (const s of [1, -1]) F.quad(b, [g(.85 * s, -.5, .1), g(1.95 * s, -.5, .1), g(1.95 * s, 3.6, .1), g(.85 * s, 3.2, .1)], IRON, [1, 0, 0]);
  F.quad(b, [g(-1.95, 3.6, .1), g(-.85, 2.8, .1), g(.85, 2.8, .1), g(1.95, 3.6, .1)], IRON, [1, 0, 0]); F.quad(b, [g(-1.95, 3.6, .1), g(0, 4.35, .1), g(1.95, 3.6, .1)], IRON, [1, 0, 0]);
  F.quad(b, [g(-.85, -.5, .02), g(.85, -.5, .02), g(.85, 2.8, .02), g(-.85, 2.8, .02)], 0x101211, [1, 0, 0]);
  for (let k = 0; k < 44; k++) { // lumps of the relief
    const v = (k % 2 ? 1 : -1) * (.95 + (k * 7 % 10) * .09), y = .3 + (k * 13 % 33) * .1, r = .1 + (k % 3) * .05, c = g(v, y, .22);
    for (const [p, q] of [[[-r, 0], [0, r]], [[0, r], [r, 0]], [[r, 0], [0, -r]], [[0, -r], [-r, 0]]]) F.quad(d, [g(v + p[0], y + p[1], .1), g(v + q[0], y + q[1], .1), c], 0x3c4742, [1, 0, p[0] + q[0]]);
  }
  // Paved approach and two rows of flower tubs beside it.
  F.quad(b, [F.p(18.9, .06, -3), F.p(34, .06, -3), F.p(34, .06, 3), F.p(18.9, .06, 3)], 0xb09a8c, [0, 1, 0]); F.quad(b, [F.p(18.9, .08, -.15), F.p(34, .08, -.15), F.p(34, .08, .15), F.p(18.9, .08, .15)], 0xb89c4e, [0, 1, 0]);
  for (let k = 0; k < 6; k++) for (const s of [2.6, -2.6]) { const p = F.p(21 + k * 2.4, 0, s); lathe(d, p[0], p[2], [[.22, 0], [.45, .6]], 0x7b5746, { sides: 6 }); lathe(d, p[0], p[2], [[.45, .6], [.3, .8], [0, .85]], k % 2 ? 0x8a8a4c : 0x7a7a50, { sides: 6 }); }

  // Lift tower at the back and the glazed walk to the replica pit on the hill.
  const T = frame(12.6, -22, .88, .474);
  T.sides(-3.6, 3.6, -3.6, 3.6).forEach((e, i) => { e.quad(b, 0, e.len, -1, 15, 0, 0xc3beb2); e.quad(b, 2.4, 4.8, 5, 14, .05, 0x5c7678); e.bar(b, 0, e.len, 14.6, 15.2, 0, .2, 0xaaa59a); for (const y of [7.3, 9.6, 11.9]) e.quad(d, 2.4, 4.8, y, y + .1, .1, 0xc9c7be); });
  T.quad(b, [T.p(-3.6, 15, -3.6), T.p(3.6, 15, -3.6), T.p(3.6, 15, 3.6), T.p(-3.6, 15, 3.6)], 0xb9b5aa, [0, 1, 0]);
  const N = frame(9.2, -15.8, .5, -.866); N.box(b, -4.5, 2.6, -1, 7.6, -1.6, 1.6, 0xb9b3a6);
  const W = frame(17.2, -31.6, .45, -.893);
  W.sides(-8.4, 8.4, -1.5, 1.5).forEach((e, i) => { e.quad(b, 0, e.len, 5, 7.9, 0, 0x7f9a9e); e.quad(b, 0, e.len, 4.6, 5.1, .05, 0x9a9d99); if (i % 2 === 0) for (let s = 0; s < e.len; s += 1.68) e.quad(b, s, s + .1, 5, 7.9, .05, 0xcfd1cc); });
  W.box(b, -8.4, 8.4, 7.9, 8.1, -1.7, 1.7, 0x9fb3b6);
  for (const u of [-3, 3]) W.box(b, u - .3, u + .3, -1, 4.6, -.3, .3, 0xa5a29a, { top: false });
  return L;
}
