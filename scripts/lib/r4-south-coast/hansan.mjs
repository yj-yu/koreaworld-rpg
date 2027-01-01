// Hansan Battle Plaza, Tongyeong: group of bronze soldiers and rowers, eight poem stones and two gate pillars with warships on top.
// Sources: 30 figures of soldiers and rowers, 8 folding-screen stones with the admiral's poem, 2 gate pillars carrying a turtle ship and a
// panokseon, crane-wing motif in the paving (https://www.khan.co.kr/article/201608281547001); address 267 Tongyeonghaean-ro
// (https://www.ktriptips.com/kor/festival/507454). Spot, length and turn of the bronze group in the plaza
// and the two bases by the road from an aerial view (viewed only). Estimated: every other size, poses, colours, and that those bases are the gate pillars. The stones carry plain grooves, not the text.
import { createLeveled, addBox, addStrut, ribbon, tube, GLOW } from '../leveled-kit.mjs';
import { placedL, facet, loft, TAU } from './parts.mjs';
import { blob } from './shapes.mjs';

const BR = 0x655842, BR2 = 0x574c3b, BR3 = 0x76674d, GRAN = 0xbdb8ac, GRAN2 = 0xa9a498, DARK = 0x6f6e6a;

/** Thin three-sided bar. */
const stick = (b, p, q, r, hex) => tube(b, [p, q], r * 1.15, hex, { sides: 3 });

/** Bronze man about 1.8 m tall looking toward local +z. pose: 0 spear, 1 bow, 2 rower at the oar, 3 commander, 4 drummer. */
function man(L, x, y, z, ry, pose, k) {
  const { b, d } = placedL(L, { x, y, z, ry }), low = pose === 2 ? -.28 : 0, ly = v => v + low, c = k % 2 ? BR : BR2, g = pose === 3 ? 1.14 : 1, sit = pose === 2;
  const ring = (r, q, yy, dz = 0, n = 6) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + .26; return [Math.cos(a) * r * g, yy * g, Math.sin(a) * q * g + dz]; });
  // Legs apart, coat skirt, chest, neck, head and helmet.
  for (const s of [-1, 1]) { stick(b, [s * .17 * g, 0, sit ? s * .22 : s * .08], [s * .12 * g, ly(.8) * g, 0], .095 * g, c); addBox(d, s * .17 - .07, s * .17 + .07, 0, .1, (sit ? s * .22 : s * .08) - .08, (sit ? s * .22 : s * .08) + .2, BR2); }
  const lean = sit ? -.16 : 0; loft(b, ring(.33, .28, ly(.5)), ring(.21, .17, ly(1.02), lean * .3), c, { top: false }); loft(b, ring(.21, .17, ly(1.02), lean * .3), ring(.27, .18, ly(1.42), lean), BR3);
  const hz = lean * 1.25, hy = ly(1.62) * g; blob(b, [0, hy, hz], [.115 * g, .15 * g, .125 * g], BR3, { nu: 5, nv: 3 });
  if (sit) tube(b, [[0, hy + .06, hz], [0, hy + .1, hz]], .135, c, { sides: 6 }); else { loft(pose === 3 ? b : d, ring(.2, .22, hy / g + .04, hz), ring(.12, .13, hy / g + .13, hz), c); loft(b, ring(.15, .16, hy / g + .08, hz), ring(.015, .015, hy / g + .3, hz), c, { top: false }); }
  const sh = s => [s * .29 * g, ly(1.36) * g, lean], arm = (s, elbow, hand) => { stick(b, sh(s), elbow, .07 * g, c); stick(b, elbow, hand, .055 * g, BR3); };
  if (pose === 0) { arm(1, [.4, ly(1.1), .1], [.42, ly(1.2), .34]); arm(-1, [-.42, ly(1.08), .02], [-.34, ly(.88), .2]); stick(b, [.42, 0, .34], [.42, 2.55, .34], .022, BR2); facet(b, [[.36, 2.5, .34], [.48, 2.5, .34], [.42, 2.86, .34]], [.42, 2.5, 9], BR3); }
  if (pose === 1) { arm(1, [.34, ly(1.4), .28], [.3, ly(1.44), .58]); arm(-1, [-.46, ly(1.38), -.12], [-.1, ly(1.44), .12]); ribbon(b, Array.from({ length: 6 }, (_, i) => { const a = -1.1 + 2.2 * i / 5; return [.3, 1.44 + Math.sin(a) * .7, .28 + Math.cos(a) * .36]; }), .045, BR2, { across: [1, 0, 0] }); ribbon(d, [[.3, .82, .44], [-.08, 1.44, .12], [.3, 2.06, .44]], .012, BR3, { across: [1, 0, 0] }); stick(b, [-.1, 1.44, .12], [.32, 1.44, .82], .012, BR3); addBox(d, -.3, -.14, .9, 1.4, -.3, -.2, BR2); }
  if (pose === 2) { for (const s of [1, -1]) arm(s, [s * .32, ly(1.12), .18], [s * .2, ly(1.2), .46]); stick(b, [-.55, .98, .47], [2.2, .42, .47], .04, BR2); }
  if (pose === 3) { arm(1, [.46, 1.58, .22], [.62, 1.9, .56]); arm(-1, [-.5, 1.2, -.04], [-.34, .98, .16]); stick(b, [-.36, 1.12, .3], [-.44, .62, -.52], .03, BR2); stick(b, [.62, 1.86, .54], [.86, 2.36, .98], .026, BR3); loft(b, ring(.3, .1, .3, -.28, 4), ring(.27, .06, 1.4, -.16, 4), BR2, { top: false }); }
  if (pose === 4) { arm(1, [.44, 1.4, .2], [.3, 1.66, .46]); arm(-1, [-.44, 1.12, .2], [-.26, 1.3, .5]); for (const s of [1, -1]) stick(b, [s * .28, s > 0 ? 1.66 : 1.3, .46], [s * .1, s > 0 ? 1.5 : 1.16, .7], .02, BR3); }
  // Belt, shoulder plates, coat seams.
  for (let i = 0; i < 6; i++) { const r = ring(.225, .185, ly(1), lean * .3), t = ring(.225, .185, ly(1.07), lean * .35); facet(d, [r[i], r[(i + 1) % 6], t[(i + 1) % 6], t[i]], [0, ly(1.03) * g, 0], BR2); } if (!sit) for (const s of [1, -1]) facet(d, [[s * .2 * g, ly(1.47) * g, -.14], [s * .2 * g, ly(1.47) * g, .14], [s * .41 * g, ly(1.32) * g, .13], [s * .41 * g, ly(1.32) * g, -.13]], [0, 1, 0], BR3);
}

/** Warship in bronze, bow toward local +x, about 4.4 m. turtle: closed spiked back; otherwise a deck castle. */
function warship(L, o, turtle) {
  const { b, d } = placedL(L, o), S = [[-2, .62, .82], [-1, .78, .66], [.4, .8, .62], [1.5, .66, .68], [2.1, .5, .84]], p = (i, s, k) => { const [x, w, h] = S[i]; return [x * (k ? 1 : .8), k ? h : 0, s * w * (k ? 1 : .6)]; };
  for (let i = 0; i < 4; i++) { for (const s of [1, -1]) { facet(b, [p(i, s, 0), p(i + 1, s, 0), p(i + 1, s, 1), p(i, s, 1)], [0, .3, 0], i % 2 ? BR : BR2); const q = m => p(i, s, 1).map((v, a) => v * (1 - m) + p(i + 1, s, 1)[a] * m); ribbon(d, [q(0), q(1)].map(v => [v[0], v[1] - .2, v[2] + s * .015]), .04, BR3); } facet(b, [p(i, -1, 1), p(i + 1, -1, 1), p(i + 1, 1, 1), p(i, 1, 1)], [0, -4, 0], BR2); }
  for (const i of [0, 4]) facet(b, [p(i, -1, 0), p(i, 1, 0), p(i, 1, 1), p(i, -1, 1)], [0, .3, 0], BR);
  addBox(b, -1.8, 1.75, .72, 1.12, -.95, .95, BR, 0, { bottom: true }); for (const s of [1, -1]) for (let k = 0; k < 8; k++) { ribbon(b, [[-1.5 + k * .42, .74, s * .8], [-1.75 + k * .42, .02, s * 1.75]], .07, BR3, { across: [1, 0, 0] }); addBox(d, -1.56 + k * .42, -1.4 + k * .42, .84, 1, s * .95 - .02, s * .95 + .02, 0x3f3a30); }
  if (turtle) {
    const q = (u, v) => { const a = Math.PI * v; return [-1.9 + 3.75 * u, 1.12 + Math.sin(a) * .62 * (1 - .25 * (2 * u - 1) ** 2), Math.cos(a) * .98]; };
    for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) facet(b, [q(i / 7, j / 6), q((i + 1) / 7, j / 6), q((i + 1) / 7, (j + 1) / 6), q(i / 7, (j + 1) / 6)], [0, .6, 0], (i + j) % 2 ? BR : BR3);
    for (const u of [0, 1]) for (let j = 0; j < 6; j++) facet(b, [q(u, j / 6), q(u, (j + 1) / 6), [q(u, 0)[0], 1.12, 0]], [0, 1.2, 0], BR2);
    for (let i = 0; i < 7; i++) for (let j = 1; j < 6; j++) { const [x, y, z] = q((i + .5) / 7, j / 6), a = Math.PI * j / 6; stick(j === 3 ? b : d, [x, y, z], [x, y + Math.sin(a) * .2, z + Math.cos(a) * .2], .022, BR3); }
    tube(b, [[1.7, .95, 0], [2.15, 1.05, 0], [2.4, 1.45, 0], [2.75, 1.55, 0]], t => .19 - .05 * t, BR3, { sides: 7 }); blob(b, [2.85, 1.58, 0], [.34, .19, .19], BR3, { nu: 8, nv: 5 }); for (const s of [1, -1]) { addStrut(b, [2.65, 1.7, s * .1], [2.35, 2, s * .2], .03, BR); addStrut(d, [3, 1.5, s * .14], [2.8, 1.2, s * .3], .015, BR); } addBox(b, 3.02, 3.2, 1.44, 1.5, -.1, .1, BR);
    for (const x of [-.5, .8]) { addStrut(b, [x, 1.6, 0], [x, 3, 0], .035, BR2); addBox(b, x - .55, x + .35, 2.0, 2.85, -.015, .015, BR3, 0, { bottom: true }); for (const y of [2.2, 2.42, 2.64]) addBox(d, x - .57, x + .37, y, y + .03, -.03, .03, BR2); }
  } else {
    for (const s of [1, -1]) for (let k = 0; k < 9; k++) addBox(k % 2 ? d : b, -1.75 + k * .4, -1.45 + k * .4, 1.12, 1.4, s * .95 - .03, s * .95 + .03, BR3); for (const x of [-1.78, 1.73]) addBox(b, x - .03, x + .03, 1.12, 1.4, -.95, .95, BR3);
    for (const x of [-.55, .35]) for (const z of [-.4, .4]) addStrut(b, [x, 1.12, z], [x, 2.05, z], .045, BR2); addBox(b, -.68, .48, 1.5, 1.58, -.53, .53, BR, 0, { bottom: true }); for (const s of [1, -1]) addBox(b, -.68, .48, 1.58, 1.74, s * .5 - .02, s * .5 + .02, BR3);
    loft(b, [[-.95, 2.05, .78], [.75, 2.05, .78], [.75, 2.05, -.78], [-.95, 2.05, -.78]], [[-.5, 2.5, .02], [.3, 2.5, .02], [.3, 2.5, -.02], [-.5, 2.5, -.02]], BR2, { bottom: true }); addBox(b, -.52, .32, 2.48, 2.56, -.05, .05, BR);
    for (const x of [-1.2, 1.1]) { addStrut(b, [x, 1.12, 0], [x, 3.05, 0], .035, BR2); addBox(b, x - .45, x + .4, 2.05, 2.9, -.015, .015, BR3, 0, { bottom: true }); for (const y of [2.25, 2.47, 2.69]) addBox(d, x - .47, x + .42, y, y + .03, -.03, .03, BR2); }
  }
}

export function hansan() {
  const R = createLeveled({ seed: 76, flat: true, matte: { rough: .62, metal: .12 } }), L = placedL(R, { ry: .13 }), { b, d } = L, X = 5.6, Z = 10.6, Y = .16;
  // Long low base for the group, granite joints.
  addBox(b, -X, X, -2, Y, -Z, Z, GRAN); addBox(b, -X - .25, X + .25, -2, Y - .08, -Z - .25, Z + .25, GRAN2, 0, { top: true });
  for (let k = -5; k <= 5; k++) ribbon(d, [[k * 1.05, Y + .004, -Z], [k * 1.05, Y + .004, Z]], .025, 0x9d988c, { across: [1, 0, 0] }); for (let k = -10; k <= 10; k++) ribbon(d, [[-X, Y + .004, k * 1.05], [X, Y + .004, k * 1.05]], .025, 0x9d988c, { across: [0, 0, 1] });
  // Eight poem stones set like a folding screen, each with plain grooves.
  for (let k = 0; k < 8; k++) { const S = placedL(R, { x: 13.8 + k * 1.5, y: Y, z: -16.6 - k * .27, ry: .18 + (k % 2 ? .3 : -.3) }); addBox(S.b, -.8, .8, -1.5, .28, -.32, .32, GRAN2); addBox(S.b, -.72, .72, .28, 2.95, -.11, .11, 0x5f6163); addBox(S.b, -.77, .77, 2.95, 3.07, -.16, .16, GRAN2, 0, { bottom: true }); addBox(S.d, -.62, .62, .5, 2.8, .11, .125, 0x54575a); for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) if ((c * 3 + r + k) % 7) ribbon(S.d, [[.44 - c * .22, 2.6 - r * .52, .13], [.44 - c * .22, 2.22 - r * .52, .13]], .045, 0xb9b5a8, { across: [1, 0, 0] }); }
  // Gate pillars.
  for (const [s, turtle, px, pz, py] of [[-1, true, -15.5, 52, -.95], [1, false, 31.5, 41, -2.25]]) { const L = placedL(R, { x: px, y: py - .16, z: pz, ry: .27 }), { b, d } = L, x = 0, z = 0; addBox(b, -1.7, 1.7, -1.6, Y, -1.7, 1.7, GRAN2); addBox(b, x - 1.35, x + 1.35, Y, .6, z - 1.35, z + 1.35, GRAN2); addBox(b, x - 1.1, x + 1.1, .6, .95, z - 1.1, z + 1.1, GRAN);
    const P = placedL(L, { x, z }); for (let k = 0; k < 6; k++) { const y0 = .95 + k * .95, r = .86 - k * .025; addBox(P.b, -r, r, y0, y0 + .9, -r, r, k % 2 ? GRAN : 0xb5b0a4); addBox(k === 5 ? P.b : P.d, -r + .06, r - .06, y0 + .9, y0 + .95, -r + .06, r - .06, 0x8b877c); }
    for (const q of [0, 1, 2, 3]) { const F = placedL(P, { ry: q * TAU / 4 }); addBox(F.d, -.42, .42, 2.95, 4.6, .8, .87, BR); addBox(F.d, -.34, .34, 3.05, 4.5, .87, .89, BR2); for (let i = 0; i < 3; i++) ribbon(F.d, Array.from({ length: 6 }, (_, j) => [-.3 + j * .12, 3.3 + i * .4 + Math.sin(j * 1.3 + i) * .08, .9]), .05, BR3); }
    addBox(b, x - 1.05, x + 1.05, 6.65, 6.95, z - 1.05, z + 1.05, GRAN2, 0, { bottom: true }); addBox(b, x - 1.5, x + 1.5, 6.95, 7.25, z - 1.2, z + 1.2, GRAN, 0, { bottom: true });
    for (let k = 0; k < 7; k++) blob(b, [x - 1.5 + k * .5, 7.3, z + (k % 2 ? .25 : -.2)], [.42, .2, .75], 0x7f9095, { nu: 5, nv: 3, turn: k }); warship(L, { x, y: 7.35, z, ry: s > 0 ? Math.PI : 0 }, turtle); for (const q of [1, -1]) addBox(b, x + q * 1.1 - .14, x + q * 1.1 + .14, .95, 1.1, z + .98, z + 1.12, 0xffe4b4, GLOW); }
  // Figures: the admiral and the drummer in front, seven rows behind with rowers outside and soldiers inside. Thirty in all.
  addBox(b, -4.4, 4.4, Y, .5, -9.6, 5.6, GRAN2); addBox(b, -1.7, 1.7, Y, .72, 6.9, 9.4, GRAN2);
  let n = 0; const add = (x, y, z, ry, p) => man(L, x, y, z, ry, p, n++);
  add(0, .72, 8.2, 0, 3); add(0, .5, 3.6, 0, 4);
  for (let k = 0; k < 7; k++) for (const s of [1, -1]) { const z = 2.9 - k * 1.95; add(s * 3.3, .5, z, s > 0 ? .35 : -.35, k % 3 === 2 ? 0 : 2); add(s * (1.15 + (k % 2) * .25), .5, z - .7, s * .06, k < 2 ? 1 : 0); }
  // War drum on its stand.
  const D = placedL(L, { x: 0, y: .5, z: 3.6 }); tube(D.b, [[0, 1.0, .72], [0, 1.0, .82], [0, 1.0, 1.1], [0, 1.0, 1.2]], t => t > .1 && t < .9 ? .4 : .33, BR2, { sides: 10 }); for (const z of [.72, 1.2]) facet(D.b, Array.from({ length: 4 }, (_, i) => [Math.cos(i * TAU / 4) * .33, 1 + Math.sin(i * TAU / 4) * .33, z]), [0, 1, .96], BR3); for (const s of [1, -1]) addStrut(D.b, [s * .35, 0, .96], [s * .2, .75, .96], .04, BR2);
  for (const z of [-7.5, -2.5, 2.5]) for (const s of [1, -1]) addBox(b, s * 5 - .12, s * 5 + .12, Y, .26, z - .1, z + .1, 0xffe4b4, GLOW);
  return R;
}
