// Cheonmachong: the entrance cut into the east foot of the mound in Daereungwon. The game already
// draws the mounds themselves from OpenStreetMap outlines (public/props/heritage-data.js), so this
// model adds what a visitor meets there: stone-faced cutting, glazed door, name stone, paving, rails.
// Published: mound 47 m across and 12.7 m high, opened to visitors (encykorea.aks.ac.kr E0055857).
// Estimated: side of the entrance, every size of the cutting, materials, signs.
import { createLeveled, addBox, addStrut, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { masonry, tone } from './hanok.mjs';
import { edge } from '../leveled-kit.mjs';
import { stone } from './parts.mjs';

const TURF = 0x667f40; // the green of the mounds the game draws
// x points away from the mound (east). The door face stands at x = 0.
export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .8, .54], matte: { rough: .88, metal: .02 } }), { b, d } = L;
  const S = 0xa8a297, cap = 0xbab4a8, H = 3.9;
  // Lintel block with turf over it, running back into the mound.
  addBox(b, -9, 0, 2.95, H, -3.4, 3.4, 0x9d978b, 0, { bottom: true, top: false }); addBox(b, -.35, .12, 2.85, H + .12, -3.6, 3.6, cap, 0, { bottom: true });
  // Turf berm that rises from the lintel into the dome.
  const ys = [[-.35, H + .02], [-4, 5.6], [-9, 7.4]];
  for (let i = 0; i < 2; i++) { const [[x0, y0], [x1, y1]] = [ys[i], ys[i + 1]];
    b.pushQuad(0, [x0, y0, -3.6], [x0, y0, 3.6], [x1, y1, 3.6], [x1, y1, -3.6], i ? TURF : tone(TURF, .95), [.4, 1, 0]);
    for (const s of [-1, 1]) b.pushQuad(0, [x0, y0, s * 3.6], [x1, y1, s * 3.6], [x1, y1 - 3.4, s * 8.6], [x0, y0 - 3.9, s * 8.8], tone(TURF, i ? .97 : .92), [.2, 1, s]); }
  for (const s of [-1, 1]) b.pushQuad(0, [-.35, H + .02, s * 3.6], [-.35, .02, s * 8.8], [-.35, -1.5, s * 8.8], [-.35, -1.5, s * 3.6], tone(TURF, .86), [1, 0, 0]);
  // Wing walls that open toward the path and step down with the slope.
  for (const s of [-1, 1]) {
    const line = [[0, 2.35], [2.6, 2.75], [5.4, 3.5], [8, 4.6]], tops = [3.95, 3.1, 1.95, .75];
    for (let i = 0; i < 3; i++) {
      const a = [line[i][0], s * line[i][1]], c = [line[i + 1][0], s * line[i + 1][1]], e = edge(a, c, s), y1 = tops[i];
      for (const f of [-1, 1]) { const q = edge(a, c, s * f), o = f > 0 ? 0 : .5; if (f > 0) masonry(b, q, { y0: -.6, y1, course: .5, len: 1.1, o, hex: S, vary: .1, seed: 11 + i * 3 + s }); else q.quad(b, 0, q.len, -1.5, y1, o, S); }
      const T = (t, o) => e.p(t, y1, o), len = e.len; b.pushQuad(0, T(0, -.08), T(len, -.08), T(len, .58), T(0, .58), cap, [0, 1, 0]);
      for (const o of [-.08, .58]) e.quad(b, 0, len, y1 - .16, y1, o, tone(cap, .93));
      e.p(0, 0); const E = (t, y, o) => e.p(t, y, o); for (const t of [0, len]) b.pushQuad(0, E(t, -.6, 0), E(t, -.6, .5), E(t, y1, .5), E(t, y1, 0), tone(S, .9));
    }
    addBox(b, -6, .02, -1, 2.95, s * 2.35 - .25, s * 2.35 + .25, S);
  }
  // Recessed glass front: two sliding leaves and side lights, warm hall behind.
  b.pushQuad(GLASS, [-.9, .1, -2.1], [-.9, .1, 2.1], [-.9, 2.85, 2.1], [-.9, 2.85, -2.1], 0x39444a, [1, 0, 0]);
  b.pushQuad(GLOW, [-.88, 2.3, -2], [-.88, 2.3, 2], [-.88, 2.72, 2], [-.88, 2.72, -2], 0xe9cf9a, [1, 0, 0]); b.pushQuad(GLOW, [-.88, .3, -.95], [-.88, .3, .95], [-.88, 2.12, .95], [-.88, 2.12, -.95], 0xa98a5c, [1, 0, 0]);
  for (const z of [-2.06, -1.02, 0, 1.02, 2.06]) addBox(b, -.92, -.78, .1, 2.86, z - .045, z + .045, 0x4b4f50); addBox(b, -.92, -.78, 2.14, 2.28, -2.1, 2.1, 0x4b4f50);
  for (const z of [-.16, .16]) addStrut(d, [-.72, .9, z], [-.72, 1.5, z], .025, 0xc3c6c6);
  for (const z of [-1.5, 1.5]) d.pushQuad(0, [-.86, 1.05, z - .4], [-.86, 1.05, z + .4], [-.86, 1.12, z + .4], [-.86, 1.12, z - .4], 0xc9c5ba, [1, 0, 0]);
  addBox(b, -.95, .1, 2.82, 2.95, -2.3, 2.3, tone(S, .8), 0, { bottom: true });
  // Name panel over the door, letters as plain strokes.
  addBox(b, .1, .2, 3.08, 3.72, -1.5, 1.5, 0x4a4037);
  // The name in plain strokes: [u0, v0, u1, v1] on a unit square per letter.
  const oct = Array.from({ length: 8 }, (_, i) => [i, i + 1].flatMap(k => [.5 + Math.cos(k * Math.PI / 4) * .2, .17 + Math.sin(k * Math.PI / 4) * .15]));
  const word = [
    [[.24, .97, .42, .97], [.08, .83, .56, .83], [.32, .83, .08, .5], [.32, .83, .56, .5], [.86, 1, .86, .36], [.62, .66, .86, .66], [.26, .32, .26, .05], [.26, .05, .9, .05]],
    [[.05, .22, .05, .8], [.05, .8, .5, .8], [.5, .8, .5, .22], [.5, .22, .05, .22], [.76, 1, .76, 0], [.76, .52, 1, .52]],
    [[.4, 1, .6, 1], [.2, .88, .8, .88], [.5, .88, .22, .66], [.5, .88, .78, .66], [.5, .62, .5, .46], [0, .46, 1, .46], ...oct]];
  word.forEach((w, i) => { for (const [u0, v0, u1, v1] of w) { const S = .48, k = .032, l = Math.hypot(u1 - u0, v1 - v0), x = (u1 - u0) / l * k, y = (v1 - v0) / l * k, q = (u, v) => [.215, 3.16 + v * S, -(-1.14 + i * .9 + u * S)]; d.pushQuad(0, q(u0 - x - y, v0 - y + x), q(u1 + x - y, v1 + y + x), q(u1 + x + y, v1 + y - x), q(u0 - x + y, v0 - y - x), 0xd9d2bd, [1, 0, 0]); } });
  // Paving out to the park path, joints up close.
  const pave = [[-.9, 2.1], [2.6, 2.6], [8, 4.4], [12.5, 4.6]];
  for (let i = 0; i < 3; i++) { const [[x0, w0], [x1, w1]] = [pave[i], pave[i + 1]]; b.pushQuad(0, [x0, .1, -w0], [x0, .1, w0], [x1, .08, w1], [x1, .08, -w1], 0xb1aa9c, [0, 1, 0]); }
  for (const s of [-1, 1]) b.pushQuad(0, [8, -1.2, s * 4.4], [12.5, -1.2, s * 4.6], [12.5, .08, s * 4.6], [8, .08, s * 4.4], 0x958e82, [0, 0, s]); b.pushQuad(0, [12.5, -1.2, -4.6], [12.5, -1.2, 4.6], [12.5, .08, 4.6], [12.5, .08, -4.6], 0x958e82, [1, 0, 0]);
  for (let i = 1; i < 13; i++) { const x = i * .95, w = x < 2.6 ? 2.2 : x < 8 ? 2.6 + (x - 2.6) * .33 : 4.4; d.pushQuad(0, [x - .015, .115, -w], [x - .015, .115, w], [x + .015, .115, w], [x + .015, .115, -w], 0x857e72, [0, 1, 0]); for (let k = -3; k <= 3; k++) { const z = k * 1.2 + (i % 2) * .6; if (Math.abs(z) < w) d.pushQuad(0, [x, .115, z - .012], [x + .95, .115, z - .012], [x + .95, .115, z + .012], [x, .115, z + .012], 0x857e72, [0, 1, 0]); } }
  // Low lamps along the walls.
  for (const s of [-1, 1]) for (const [x, w] of [[1.4, 2.3], [4.1, 2.9], [6.8, 3.85]]) addBox(b, x - .12, x + .12, .5, .62, s * w - .04, s * w + .04, 0xe8d6ac, GLOW);
  // Queue rail, one side of the path.
  for (const z of [1.15]) { for (const h of [.5, .95]) ribbon(b, [[.4, h + .1, z], [6.6, h + .1, z]], h > .6 ? .06 : .035, 0x8c8f8c); for (let x = .4; x < 6.7; x += 1.55) addStrut(b, [x, .08, z], [x, 1.07, z], .03, 0x8c8f8c); }
  // Information board and a rough name stone beside the path.
  for (const z of [5.7, 7.1]) addBox(b, 9.4, 9.52, -.8, 1.75, z - .06, z + .06, 0x55493d); addBox(b, 9.36, 9.56, .85, 1.7, 5.6, 7.2, 0x6a5b4a); b.pushQuad(0, [9.58, .92, 5.7], [9.58, .92, 7.1], [9.58, 1.63, 7.1], [9.58, 1.63, 5.7], 0xd4cfc1, [1, 0, 0]);
  for (let i = 0; i < 5; i++) d.pushQuad(0, [9.59, 1.5 - i * .12, 5.8], [9.59, 1.5 - i * .12, 6.9 - (i % 2) * .3], [9.59, 1.54 - i * .12, 6.9 - (i % 2) * .3], [9.59, 1.54 - i * .12, 5.8], 0x6d675c, [1, 0, 0]);
  stone(b, 9.6, -6.6, -.8, 1.35, .45, 1.15, 0xa59d8f, { seed: 5, taper: .72 });
  // Rope posts that keep people off the turf.
  for (const s of [-1, 1]) { const pts = [[8.4, 5], [8.2, 8.4], [6.4, 11.4], [3.6, 13.6]].map(([x, z]) => [x, 0, s * z]); for (const p of pts) addBox(b, p[0] - .07, p[0] + .07, -.8, .62, p[2] - .07, p[2] + .07, 0x6d5a45); for (let i = 0; i < 3; i++) { const [p, q] = [pts[i], pts[i + 1]]; ribbon(b, [[p[0], .52, p[2]], [(p[0] + q[0]) / 2, .4, (p[2] + q[2]) / 2], [q[0], .52, q[2]]], .05, 0x8a7a60); } }
  return L;
}
export const coll = [
  { pts: [[-9, -3.6], [.1, -3.6], [.1, -2.1], [-9, -2.1]], h: 4 }, { pts: [[-9, 2.1], [.1, 2.1], [.1, 3.6], [-9, 3.6]], h: 4 }, { pts: [[-9, -2.1], [-.8, -2.1], [-.8, 2.1], [-9, 2.1]], h: 4 }, { pts: [[-.8, -2.1], [.1, -2.1], [.1, 2.1], [-.8, 2.1]], h: 4, low: 2.82 },
  ...[-1, 1].flatMap(s => [{ pts: [[0, s * 2.35], [2.6, s * 2.75], [2.6, s * 3.25], [0, s * 2.85]], h: 3.9 }, { pts: [[2.6, s * 2.75], [5.4, s * 3.5], [5.3, s * 4], [2.5, s * 3.25]], h: 3.1 }, { pts: [[5.4, s * 3.5], [8, s * 4.6], [7.8, s * 5.1], [5.2, s * 4]], h: 1.95 }]),
  { pts: [[9.3, 5.6], [9.6, 5.6], [9.6, 7.2], [9.3, 7.2]], h: 1.75 }, { pts: [[9.2, -7.7], [10, -7.7], [10, -5.5], [9.2, -5.5]], h: 1.35 }, { pts: [[.4, 1.1], [6.6, 1.1], [6.6, 1.2], [.4, 1.2]], h: 1.07 },
];
