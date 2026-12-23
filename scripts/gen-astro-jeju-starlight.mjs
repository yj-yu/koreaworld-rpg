// Jeju Starlight World Park (제주별빛누리공원), Seondolmokdong-gil 60, Jeju. From the
// air: a green roofed west block with a small silver dome on its end, a link with
// a round glass bay behind it, a long green roofed main block, a tilted box under
// a lattice roof, and a large white dome at the east end. The aerial view is
// oblique (the south walls show), so roofs are set back by their height onto the
// mapped footprint. The entrance front (basalt and glass strips, deep dark canopy,
// coloured letters, louvred boxes) follows a published photograph. Heights, floor
// levels, the walls at the back and what each room holds are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

// +Z looks north over the plaza, +X west; y = 0 lies 5 m under the pivot ground.
const b = startModel(2009, [.52, .5, .42]), id = 'astro-jeju-starlight', G = 3.4, F = 3.85, T = 15.2;
const basalt = 0x45444a, pier = 0x77757a, navy = 0x3a4152, louvre = 0x5b6068, frame = 0x565d64, steel = 0xa9b0b3, green = 0x5b8f6c, cream = 0xcfc6b8, grey = 0x9b9ea1, white = 0xdcdedd, silver = 0xb9bfc2;
// Polygons run left to right along the front, then round: frames point outwards.
const run = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [l, (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]]; };
const turn = (a, p, c) => (p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0]);
const inside = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
// Any flat or sloping roof over a polygon, y a number or y(x, z).
function lid(P, y, hex) {
  const Y = typeof y === 'function' ? y : () => y, v = [...P];
  while (v.length > 2) {
    let k = v.findIndex((p, i) => { const a = v[(i + v.length - 1) % v.length], c = v[(i + 1) % v.length]; return turn(a, p, c) < -1e-6 && !v.some(q => q !== a && q !== p && q !== c && turn(a, p, q) < 0 && turn(p, c, q) < 0 && turn(c, a, q) < 0); }); if (k < 0) k = 0;
    const [a, p, c] = [v[(k + v.length - 1) % v.length], v[k], v[(k + 1) % v.length]]; addTri(b, [a[0], Y(...a), a[1]], [p[0], Y(...p), p[1]], [c[0], Y(...c), c[1]], hex); v.splice(k, 1);
  }
}
const inset = (P, w) => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], n = (s, e) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); return [(e[1] - s[1]) / l, -(e[0] - s[0]) / l]; }, u = n(a, p), v = n(p, c), k = w / Math.max(.3, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; });
// Roof edge: coping on the wall line and the inner face down to the roof.
function rim(P, y0, y1, w, hex, open = []) { const Q = inset(P, w); P.forEach((p, i) => { if (open.includes(i)) return; const j = (i + 1) % P.length, q = P[j], r = Q[j], s = Q[i]; addQuad(b, [p[0], y1, p[1]], [q[0], y1, q[1]], [r[0], y1, r[1]], [s[0], y1, s[1]], hex); addQuad(b, [r[0], y0, r[1]], [s[0], y0, s[1]], [s[0], y1, s[1]], [r[0], y1, r[1]], shade(hex, .8)); }); }
function patches(P, y, s, hex, a = .1) { const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let x = Math.min(...X); x < Math.max(...X); x += s) for (let z = Math.min(...Z); z < Math.max(...Z); z += s) if ([[0, 0], [s, 0], [0, s], [s, s]].every(c => inside(P, x + c[0], z + c[1]))) addQuad(b, [x, y, z + s], [x + s, y, z + s], [x + s, y, z], [x, y, z], jitter(b, hex, a)); }

// Jointed cladding on a dark ground, and glass strips set back in the wall.
function clad(f, u0, u1, y0, y1, w, h, hex, a = .1) { panel(b, f, u0, u1, y0, y1, -.02, shade(hex, .62)); const m = Math.max(1, Math.round((u1 - u0) / w)), n = Math.max(1, Math.round((y1 - y0) / h)), s = (u1 - u0) / m, r = (y1 - y0) / n; for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) panel(b, f, u0 + i * s + .012, u0 + (i + 1) * s - .012, y0 + k * r + .012, y0 + (k + 1) * r - .012, 0, jitter(b, hex, a)); }
function glass(f, u0, u1, y0, y1, cols, rows, { lit = .4, blind = 0, d = -.3, hex = 0x46606f, edge = basalt } = {}) {
  const s = (u1 - u0) / cols, r = (y1 - y0) / rows, q = shade(edge, .8);
  if (d) { addQuad(b, f(u0, y0, 0), f(u0, y0, d), f(u0, y1, d), f(u0, y1, 0), q); addQuad(b, f(u1, y0, d), f(u1, y0, 0), f(u1, y1, 0), f(u1, y1, d), q); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, 0), f(u0, y1, 0), q); addQuad(b, f(u0, y0, 0), f(u1, y0, 0), f(u1, y0, d), f(u0, y0, d), shade(edge, 1.25)); }
  for (let k = 0; k < rows; k++) for (let i = 0; i < cols; i++) { const sp = k >= rows - blind, on = !sp && b.rng() < lit; panel(b, f, u0 + i * s, u0 + (i + 1) * s, y0 + k * r, y0 + (k + 1) * r, d, sp ? jitter(b, 0x596e83, .1) : on ? shade(0x9aa39c, .85 + b.rng() * .3) : jitter(b, hex, .18), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) { const x = Math.min(u1 - .035, Math.max(u0 + .035, u0 + i * s)); panel(b, f, x - .035, x + .035, y0, y1, d + .05, frame); }
  for (let k = 0; k <= rows; k++) { const y = Math.min(y1 - .03, Math.max(y0 + .03, y0 + k * r)); panel(b, f, u0, u1, y - .03, y + .03, d + .055, frame); }
}
// Alternating wall: cuts holds the glass strips, the rest is basalt.
function strips(f, l, y0, y1, cuts, rows, blind, o = {}) { let u = 0; for (const [a, c, cols = 1] of [...cuts, [l, l, 0]]) { if (a - u > .05) clad(f, u, a, y0, y1, 1.1, .75, basalt, .13); if (cols) glass(f, a, c, y0, y1, cols, rows, { blind, lit: .6, ...o }); u = c; } }
const at = (P, i) => run(P[i], P[(i + 1) % P.length]);
// South and side walls: pale render, shallow piers and windows over the slope.
function render(f, l, y0, y1, bays, win = true) { const s = l / bays; clad(f, 0, l, y0, y1, 3.2, 2.4, cream, .035); for (let i = 0; i <= bays; i++) { const u = Math.min(l - .2, Math.max(.2, i * s)); bar(b, f, u - .2, u + .2, y0, y1, 0, .22, shade(cream, 1.07)); }
  if (win) for (let i = 0; i < bays; i++) for (const y of [y0 + 1.5, y0 + 5.6]) { const a = i * s + s * .24, c = (i + 1) * s - s * .24; bar(b, f, a - .1, c + .1, y - .16, y, 0, .16, shade(cream, .86)); glass(f, a, c, y, y + 1.9, 2, 1, { d: .02, lit: .35 }); } }

// Main block with the entrance front.
const M = [[-30, 4], [-20, 10.8], [-17.6, 8.5], [-15.6, 7.9], [26.2, 7.9], [26.2, -5], [8.7, -5], [8.7, -11.1], [-30, -11.1]];
for (let i = 0; i < M.length; i++) { const [l, f] = at(M, i); if (i === 4) continue; if (i === 3) { panel(b, f, 0, l, 0, F, 0, shade(basalt, .8)); continue; } panel(b, f, 0, l, 0, 4.6, 0, shade(i < 4 ? basalt : cream, .75));
  if (i === 1 || i === 2) clad(f, 0, l, 4.6, T, 1.6, 1.1, 0xb9bcb8, .04); else if (i === 7) { render(f, l, 4.6, T - .5, 7); bar(b, f, 0, l, T - .5, T + .05, 0, .45, grey); } else clad(f, 0, l, 4.6, T, 3, 2.2, i ? cream : basalt, .05); }
const E = 26.2, front = (u, y, d = 0) => [u, y, 7.9 + d], C = 16.6, CY = F + 4.05; // u = x here
{ const shift = u => u + 15.6, f = at(M, 3)[1], up = CY + 1.3;
  // Upper floors: strips as in the photograph, repeated along the unseen east part.
  strips(f, E + 15.6, up, T, [[-14.4, -12], [-9.8, -7.4], [-5.2, -2.8], [-.6, 1.8], [4.6, 7.1], [8.7, 11.2], [12.1, 13.3], [15.5, 18], [20.1, 21.5], [22.7, 23.9], [24.7, 26.1]].map(([a, c]) => [shift(a), shift(c)]), 6, 2);
  // Wide window over the canopy, with its rail.
  bar(b, front, 13.7, 19.5, up + .05, up + 2.85, -.1, .1, 0x8d959b); glass(front, 13.8, 19.4, up + .15, up + 2.75, 5, 2, { d: .13, lit: 1 }); for (const y of [.55, .85, 1.15]) bar(b, front, 13.8, 19.4, up + y, up + y + .04, .3, .34, steel);
  // Ground floor: stone piers, tall panes and the glazed doors.
  strips(f, E + 15.6, F, up, [[-13.6, -10, 2], [-8, -4.4, 2], [-2.4, 1.2, 2]].map(([a, c]) => [shift(a), shift(c), 2]).concat([[shift(4), shift(E), 0]]), 3, 1, { lit: .35 });
  let u = 4; for (const [a, c, n] of [[7.3, 10.3, 2], [11.5, 12.6, 1], [13.7, 20, 6], [21, 22.3, 1], [23.4, 26.1, 2]]) { clad(front, u, a, F, CY, 1, .9, pier, .1); glass(front, a, c, F + .02, CY, n, n === 6 ? 2 : 3, { lit: .9, edge: pier }); u = c; } clad(front, u, E, F, CY, .4, .9, pier);
  for (const x of [14.75, 15.8, 16.85, 17.9, 18.95]) bar(b, front, x - .05, x + .05, F + 1, F + 1.35, -.24, -.12, steel);
  bar(b, front, 13.7, 20, F + 2, F + 2.12, -.25, -.1, 0x3f7fb0);
  panel(b, front, 22.42, 23.3, F + 1.2, F + 2.7, .03, 0xd9dcdc); panel(b, front, 22.5, 23.22, F + 1.75, F + 2.5, .04, 0x7f9fb4);
}
// Canopy: thin pale soffit, dark panelled fascia, letters and stars.
{ const x0 = 2.4, x1 = E - .02, z0 = 7.9, z1 = 11.6, y0 = CY, y1 = CY + 1.3; addQuad(b, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0x6b6f75); addQuad(b, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0xd3d2cc);
  addQuad(b, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], navy); const f = (u, y, d = 0) => [u, y, z1 + d]; clad(f, x0, x1, y0, y1, 1.5, 1.3, navy, .06); bar(b, f, x0, x1, y1, y1 + .07, -.1, .05, 0x70777f);
  for (let x = 4; x < 26; x += 2.8) for (const z of [9, 10.4]) addQuad(b, [x - .16, y0 - .01, z - .16], [x + .16, y0 - .01, z - .16], [x + .16, y0 - .01, z + .16], [x - .16, y0 - .01, z + .16], 0xf0ead6, GLOW);
  [...'제주별빛누리공원'].forEach((c, i) => signText(b, f, c, C + (i - 3.5) * 1.36, y0 + .5, 1.34, { d: .16, w: .17, hex: [0xd24aa8, 0xd24aa8, 0x3f8bd0, 0xe3c52a, 0xd8343c, 0xd8343c, 0xe2582a, 0xe2582a][i] }));
  const star = (x, y, r, hex) => { const p = i => { const a = Math.PI / 2 + .2 + i * Math.PI / 5, q = i % 2 ? r * .5 : r; return f(x + Math.cos(a) * q, y + Math.sin(a) * q, .14); }; for (let i = 0; i < 10; i++) addTri(b, f(x, y, .22), p(i), p(i + 1), hex); };
  [[3.4, .5, .2, 0xa05ac0], [5.4, .55, .24, 0xd05ab0], [7.2, .5, .2, 0xc95aa8], [9, .75, .18, 0xd8343c], [9.6, 1.35, .3, 0xd8343c], [22.6, 1.5, .28, 0xd8343c], [23.4, .5, .28, 0xe0453a], [24.9, .75, .3, 0x343a46], [16.1, 2.2, .28, 0x5fae4a]].forEach(([x, y, r, h]) => star(x, y0 + y, r, h)); }
// Steps, ramp and the brick forecourt.
for (let i = 0; i < 3; i++) addBox(b, 10 - i * .02, E - .05, G - .3, F - i * .15, 7.9, 12 + i * .36, i % 2 ? 0x8a8a8c : 0x96969a);
{ const q = (x, z, y) => [x, y, z]; addQuad(b, q(3.4, 10.4, G + .01), q(10, 10.4, F), q(10, 8.6, F), q(3.4, 8.6, G + .01), 0xa09e98); addQuad(b, q(3.4, 10.4, G - .1), q(10, 10.4, G - .1), q(10, 10.4, F), q(3.4, 10.4, G), 0x85837f); addBox(b, -15.4, 10, G - .2, G + .12, 7.9, 8.6, 0x6e6d6b); handrail(b, [[3.6, G, 10.3], [10, F, 10.3], [10, F, 11.8]], { h: .95, step: 1.6, rails: 2 }); }
addBox(b, -16, E + .4, 1, G - .02, 7.4, 21, 0x75716a); for (let x = -16; x < 26; x += 2.1) for (let z = 8.6; z < 21; z += 2.05) addQuad(b, [x + .02, G, z + 2.03], [x + 2.08, G, z + 2.03], [x + 2.08, G, z + .02], [x + .02, G, z + .02], jitter(b, Math.abs(x - 15) < 2.2 ? 0xa39a8c : 0x94705f, .08));
// Main roof: green coat, edge, grey raised bars, louvred boxes stepping up west.
lid(M, T - .32, green); rim(M, T - .32, T + .05, .35, grey, [4, 5]); patches(M.map(p => [p[0] * .94, p[1] * .8]), T - .31, 4.4, green, .06);
addBox(b, -15.4, 8, T - .3, T + .75, 5.7, 7.4, 0x8b8f93); addBox(b, -15, 8.4, T - .3, T + .35, -9.5, -8.2, 0x7d8286);
[[8.2, 12.1, 1.3, 4.6], [12.1, 16, 1.85, 4.6], [16, 20.4, 2.4, -4.6], [20.4, 25.4, 2.95, -4.6]].forEach(([a, c, h, z]) => { addBox(b, a, c, T - .3, T + h, z, 6.7, louvre); const f = (u, y, d = 0) => [u, y, 6.7 + d]; for (let y = .15; y < h - .1; y += .3) bar(b, f, a, c, T + y, T + y + .12, 0, .07, 0x757b84); addBox(b, a - .04, c + .04, T + h, T + h + .08, z, 6.8, 0x868d94); });
addBox(b, 9, 16, T - .3, T + .1, -4.8, 4.5, white); for (let i = 0; i < 26; i++) { const x = 9.4 + b.rng() * 5.8, z = -4.4 + b.rng() * 8, s = .2 + b.rng() * .5; addQuad(b, [x, T + .115, z + s], [x + s, T + .115, z + s], [x + s, T + .115, z], [x, T + .115, z], i % 3 ? 0xb5a79f : 0x857a76); }

// West block: tall glazing beside the entrance, green roof with a broad pale edge.
const W = [[E, 12.7], [44.8, 13.3], [50.4, -11.2], [E, -11.2]], WT = T - .3;
{ let [l, f] = at(W, 0); panel(b, f, 0, l, 0, G, 0, shade(basalt, .75)); strips(f, l, G, WT, [[1.4, 3.6], [6, 8.2], [10.6, 12.8], [15.2, 17.4]], 8, 2, { lit: .15 });
  [l, f] = at(W, 1); panel(b, f, 0, l, 0, 2, 0, shade(basalt, .75)); clad(f, 0, l, 2, WT, 2.6, 1.7, 0xb4b3ae, .05); for (const u of [2.5, 21]) for (const y of [4.6, 9.2]) glass(f, u, u + 2.2, y, y + 2, 2, 1, { d: .02 });
  [l, f] = at(W, 2); panel(b, f, 0, l, 0, 3.4, 0, shade(cream, .75)); render(f, l, 3.4, WT - .5, 5); bar(b, f, 0, l, WT - .5, WT + .05, 0, .45, grey);
  [l, f] = at(W, 3); panel(b, f, 0, l, 0, G, 0, shade(basalt, .75)); clad(f, 0, 6.2, G, WT, 3, 2.2, cream, .05); glass(f, 19.1, l, G, WT, 3, 8, { blind: 1, lit: .12, d: .03 });
  lid(W, WT - .32, green); rim(W, WT - .32, WT + .05, .4, grey, [0]); patches([[E, 11], [44, 11], [48, -10], [E, -10]], WT - .31, 3, green, .06); addBox(b, E, 44.6, WT - .4, WT + .06, 11, 12.75, 0xb9bcb9); addBox(b, E + .5, 46, WT - .3, WT + .4, -9.4, -8.2, 0x8a8f8d); }

// Round glass bay on the garden side.
{ const B = [[24.9, -4.9], ...Array.from({ length: 13 }, (_, i) => { const a = -i / 12 * Math.PI; return [17.2 + Math.cos(a) * 7.7, -8 + Math.sin(a) * 7.3]; }), [9.5, -4.9]], y = 13.7; for (let i = 1; i < 13; i++) { const [l, f] = at(B, i); panel(b, f, 0, l, 0, 5, 0, shade(cream, .8)); glass(f, 0, l, 5, y - .4, 2, 5, { d: 0, lit: .3, hex: 0x5a7377 }); bar(b, f, 0, l, y - .4, y, -.05, .2, grey); }
  B.forEach((p, i) => { const q = B[(i + 1) % B.length], c = [17.2, y + .75, -6.4], m = (s, t) => [c[0] + (s[0] - c[0]) * t, y + .75 * (1 - t), c[2] + (s[1] - c[2]) * t]; for (const [t, k, h] of [[1, .7, 0x8f9184], [.7, .4, 0x99998a], [.4, 0, 0x8c8d80]]) k ? addQuad(b, m(p, t), m(q, t), m(q, k), m(p, k), jitter(b, h, .04)) : addTri(b, m(p, t), m(q, t), c, h); }); }

// Tilted box under the lattice roof.
const L = [[-32.7, 15.5], [-19.9, 13.4], [-22.6, -3.6], [-35.5, -1.1]], LT = 17.3;
for (let i = 0; i < 4; i++) { const [l, f] = at(L, i); panel(b, f, 0, l, 0, 3.6, 0, shade(basalt, .8)); if (i === 1) clad(f, 0, l, 3.6, LT - .7, 2.4, 1.6, 0xaeb2b1, .05); else { clad(f, 0, .9, 3.6, LT - .7, 1, 1.4, basalt); clad(f, l - .9, l, 3.6, LT - .7, 1, 1.4, basalt); glass(f, .9, l - .9, 3.6, LT - .7, i % 2 ? 8 : 6, 7, { lit: .1, d: -.2, blind: 1, hex: 0x4d6673 }); } }
{ const Q = inset(L, -.9); lid(Q, LT - .5, 0x6f7f83); for (let i = 0; i < 4; i++) { const [l, f] = at(Q, i); bar(b, f, 0, l, LT - .75, LT + .05, -.4, 0, 0x8c9698); } addQuad(b, ...[3, 2, 1, 0].map(i => [Q[i][0], LT - .75, Q[i][1]]), 0x8f979a);
  const m = (s, t) => [0, 1].map(k => (Q[0][k] * (1 - s) + Q[1][k] * s) * (1 - t) + (Q[3][k] * (1 - s) + Q[2][k] * s) * t), rib = (p, q, w, y) => { const [l, f] = run(p, q); addQuad(b, f(0, y, w), f(l, y, w), f(l, y, -w), f(0, y, -w), 0xa9b5b6); };
  for (let i = 1; i < 12; i++) rib(m(i / 12, 0), m(i / 12, 1), .13, LT - .02); for (let i = 1; i < 15; i++) rib(m(0, i / 15), m(1, i / 15), .13, LT); }

// Low link and the large white dome.
const K = [[-44, 9.6], [-33, 9.6], [-34.5, -4], [-44, -4]], KT = 9.6;
for (const i of [0, 2]) { const [l, f] = at(K, i); panel(b, f, 0, l, 0, 3, 0, shade(basalt, .8)); clad(f, 0, l, 3, KT, 1.6, 1.1, i ? cream : basalt, .1); glass(f, 1.5, l - 3, 4, 7.6, 4, 2, { d: .02 }); } lid(K, KT - .25, 0x8f8f94); rim(K, KT - .25, KT, .3, grey);
const ring = (x, z, r, k) => Array.from({ length: k }, (_, i) => { const a = -i / k * 6.28319; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
const drum = (x, z, r, k, fn) => { const R = ring(x, z, r, k); R.forEach((p, i) => { const [l, f] = run(p, R[(i + 1) % k]); fn(l, f, i); }); };
function cupola(x, z, y, r, seg, rows, hex, up = 1, t0 = 0) { const q = (i, j) => { const a = i / seg * 6.28319, t = t0 + (Math.PI / 2 - t0) * j / rows; return [x + Math.cos(a) * Math.cos(t) * r, y + Math.sin(t) * r * up, z + Math.sin(a) * Math.cos(t) * r]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const h = jitter(b, hex, .025); if (j < rows - 1) addQuad(b, q(i + 1, j), q(i, j), q(i, j + 1), q(i + 1, j + 1), h); else addTri(b, q(i + 1, j), q(i, j), q(i, rows), h); } }
const DX = -48.5, DZ = 8.2; drum(DX, DZ, 8.4, 36, (l, f, i) => { clad(f, 0, l, 0, 3.4, 2, 1.7, basalt, .1); panel(b, f, 0, l, 3.4, 8.6, 0, jitter(b, white, .025)); bar(b, f, 0, l, 3.35, 3.6, 0, .15, grey); if (i % 4 === 1) glass(f, .25, l - .25, 4.4, 6.6, 1, 2, { d: .02 }); }); cupola(DX, DZ, 8.6, 8.65, 36, 9, white, 1, -.1);
// Small silver dome in its ring on the west end.
{ const x = 47.3, z = .3; drum(x, z, 6.3, 28, (l, f, i) => { panel(b, f, 0, l, 0, 2, 0, shade(basalt, .75)); clad(f, 0, l, 2, WT + .3, 2, 2.2, 0xc3c4c0, .04); bar(b, f, 0, l, WT + .3, WT + .6, -.3, .2, silver); if (i % 3 === 0) glass(f, .4, l - .4, 9.6, 11.6, 1, 1, { d: .02 }); });
  addPolyFrustum(b, { cx: x, cz: z, y0: WT, y1: WT + .35, r0: 6.2, r1: 6.2, sides: 28, hex: 0xaab2b0 }); drum(x, z, 4.9, 24, (l, f) => { panel(b, f, 0, l, WT + .3, WT + 1.1, 0, jitter(b, silver, .05)); bar(b, f, 0, l, WT + 1, WT + 1.2, 0, .12, 0x7e868a); }); cupola(x, z, WT + 1.1, 4.85, 20, 6, silver, .82); }

// Two planet globes seen on the ring of the plaza.
for (const [x, hex] of [[15, 0x6f9cc0], [-8.2, 0x86a4c4]]) { const z = 50; addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: 1.7, r0: .7, r1: .5, sides: 10, hex: 0x6a6864 }); const k = 14, n = 8, q = (i, j) => { const a = i / k * 6.28319, t = (j / n - .5) * Math.PI; return [x + Math.cos(a) * Math.cos(t) * 1.2, 2.8 + Math.sin(t) * 1.2, z + Math.sin(a) * Math.cos(t) * 1.2]; }; for (let j = 0; j < n; j++) for (let i = 0; i < k; i++) { const h = jitter(b, j % 3 ? hex : 0xc9d3da, .08); j ? j < n - 1 ? addQuad(b, q(i + 1, j), q(i, j), q(i, j + 1), q(i + 1, j + 1), h) : addTri(b, q(i + 1, j), q(i, j), q(i, n), h) : addTri(b, q(i, 0), q(i, 1), q(i + 1, 1), h); } }
await finishModel(b, id, { quantum: .002, fine: 1 });
