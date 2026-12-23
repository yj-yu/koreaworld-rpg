// Myeongnyang victory memorial park at Usuyeong, Haenam, above the Uldolmok
// strait. Published parts of the park used here: the exhibition hall of the
// battle (opened in March 2017), the victory tower, statues of militia and
// soldiers, the tablet, the stone with the admiral's words and a viewing deck.
// The hall stands on a mapped 26 by 20.5 m outline that faces the strait; that
// this is the exhibition hall, its hull-like timber form, and the design and
// places of the tower, figures and stones are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, column, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1597, [.62, .47, .26]), id = 'memorial-haenam-myeongnyang', G = 3.7; // terrace level; y = 0 is 5.2 m below the pivot ground
const plank = [0x75614d, 0x685645, 0x806c57, 0x6f5d4c], dark = 0x3c332b, granite = 0x9d978a, glass = 0x3e5964, frame = 0x50575a, bronze = 0x57513f, pale = 0xbbb5a7;
const mix = (a, c, t) => a + (c - a) * t;

// Ground storey: granite piers and glass under the overhanging upper storeys.
const X = 12.2, Z = 9.4, H1 = 4.1, y0 = G + H1, y1 = y0 + 8.2;
for (const [side, d, U, n] of [['front', Z, X, 8], ['back', Z, X, 8], ['left', X, Z, 6], ['right', X, Z, 6]]) {
  const f = wallFrame(side, d, 0, .25), W = 2 * U / n; bar(b, f, -U, U, 0, G + .35, -.2, .15, 0x7d776b);
  for (let i = 0; i < n; i++) {
    const a = -U + i * W, c = a + W, door = side === 'front' && (i === 3 || i === 4), blind = side !== 'front' && i % 3 !== 1;
    if (blind) for (let r = 0; r < 6; r++) for (let k = 0; k < 2; k++) panel(b, f, a + k * W / 2 + .02, a + (k + 1) * W / 2 - .02, G + .37 + r * .62, G + .96 + r * .62, .02 + b.rng() * .02, jitter(b, granite, .09));
    else {
      const lit = b.rng() < .6; panel(b, f, a, c, G + .35, y0 + .3, -.05, lit ? shade(HUE.glassPale, .85) : jitter(b, glass, .15), lit ? GLOW : 0);
      for (const u of [a + W / 3, a + 2 * W / 3]) panel(b, f, u - .04, u + .04, G + .35, y0 + .3, .01, frame); panel(b, f, a, c, G + 2.75, G + 2.87, .015, frame);
      if (door) { panel(b, f, a + .3, c - .3, G + .04, G + 2.7, .17, 0x8ea2a6, GLOW); panel(b, f, (a + c) / 2 - .04, (a + c) / 2 + .04, G + .04, G + 2.7, .18, frame); for (const s of BOTH) panel(b, f, (a + c) / 2 + s * .16 - .025, (a + c) / 2 + s * .16 + .025, G + .9, G + 1.8, .2, 0xb9bcba); }
    }
  }
  for (let i = 0; i <= n; i += side === 'front' ? 1 : 2) { const u = -U + i * W, e = side === 'front'; for (let r = 0; r < 4; r++) bar(b, f, Math.max(-U, u - .34), Math.min(U, u + .34), G + r * 1.1 + .02, G + (r + 1) * 1.1 - .02, 0, e ? .5 : .16, jitter(b, 0xa7a093, .07)); }
}
{ const f = wallFrame('front', Z, 0, .25); bar(b, f, -3.6, 3.6, G + 2.95, G + 3.25, .1, 2.8, dark); for (const u of [-2.4, 0, 2.4]) panel(b, (a, y, d) => f(a, G + 2.94, 2.2 - (y - G)), u - .5, u + .5, G, G + .22, 0, 0xeadcb8, GLOW); }

// Upper storeys: a planked hull that widens upwards and rises at both ends.
const R = 11, prof = t => .1 + 1.15 * t ** .75, sheer = (u, U) => .95 * Math.abs(u / U) ** 2.6;
for (const [side, d, U, N, long] of [['front', Z, X, 13, 1], ['back', Z, X, 13, 1], ['left', X, Z, 9, 0], ['right', X, Z, 9, 0]]) {
  const f = wallFrame(side, d, 0, .25), P = (i, r, o = 0) => { const t = r / R, w = U + prof(t), u = -w + 2 * w * i / N, up = long ? sheer(u, w) : .95; return f(u, mix(y0, y1, t) + up * t, prof(t) + o); };
  for (let i = 0; i < N; i++) addQuad(b, P(i, 0, -.16), P(i + 1, 0, -.16), P(i + 1, R, -.16), P(i, R, -.16), dark);
  for (let r = 0; r < R; r++) { let i = 0; while (i < N) { const w = Math.min(N - i, r % 2 && !i ? 1 : 2); 
    for (let k = i; k < i + w; k++) { const port = (r === 3 || r === 4 || r === 7 || r === 8) && k % 2 === 1 && k > 0 && k < N - 1; if (port) continue; const e = k === i + w - 1; if (k === i) var c = jitter(b, plank[(r * 5 + i) % 4], .1); const q = [P(k, r + .05), P(k + 1 - (e ? .02 : 0), r + .05), P(k + 1 - (e ? .02 : 0), r + .96), P(k, r + .96)]; addQuad(b, ...q, c); addQuad(b, P(k, r + .96), P(k + 1, r + .96), P(k + 1, r + .96, -.16), P(k, r + .96, -.16), shade(plank[2], 1.1)); }
    i += w; } }
  // Gun-port windows with propped shutters.
  for (const r of [3, 7]) for (let k = 1; k < N - 1; k += 2) { const q = [P(k, r, -.1), P(k + 1, r, -.1), P(k + 1, r + 2, -.1), P(k, r + 2, -.1)]; addQuad(b, ...q, b.rng() < .6 ? 0x93a19b : 0x4c646c, b.rng() < .65 ? GLOW : 0);
    const m = (P(k, r)[1] + P(k, r + 2)[1]) / 2; void m; addQuad(b, P(k + .47, r, -.05), P(k + .53, r, -.05), P(k + .53, r + 2, -.05), P(k + .47, r + 2, -.05), dark); addQuad(b, P(k, r + .95, -.05), P(k + 1, r + .95, -.05), P(k + 1, r + 1.08, -.05), P(k, r + 1.08, -.05), dark);
    const a = P(k + .02, r + 2, .02), c = P(k + .98, r + 2, .02), g = P(k + .98, r + 1.35, .85), h = P(k + .02, r + 1.35, .85); addQuad(b, h, g, c, a, jitter(b, 0x64503d, .1)); addQuad(b, a, c, g, h, 0x4a3b2d); }
  // Ribs and the rubbing strake.
  for (let k = 0; k <= N; k += long ? 2 : 3) { const n = Math.min(k, N), u = n === N ? n - .09 : n; for (let r = 0; r < R; r += 5.5) { const A = P(u, r, .14), B = P(u + .09, r, .14), C = P(u + .09, r + 5.5, .14), D = P(u, r + 5.5, .14), a = P(u, r), c = P(u + .09, r), e = P(u + .09, r + 5.5), g = P(u, r + 5.5); addQuad(b, A, B, C, D, 0x54402f); addQuad(b, a, A, D, g, 0x4a3829); addQuad(b, B, c, e, C, 0x4a3829); } }
  for (const [r, h, hex] of [[5.6, .5, 0x4f3c2d], [10.6, .55, 0x4f3c2d], [-.1, .45, 0x463629]]) for (let k = 0; k < N; k++) { addQuad(b, P(k, r, .24), P(k + 1, r, .24), P(k + 1, r + h, .24), P(k, r + h, .24), hex); addQuad(b, P(k, r + h, .24), P(k + 1, r + h, .24), P(k + 1, r + h, 0), P(k, r + h, 0), shade(hex, 1.3)); addQuad(b, P(k, r, 0), P(k + 1, r, 0), P(k + 1, r, .24), P(k, r, .24), shade(hex, .7)); }
  // Shield panels of the upper deck, each with a painted disc.
  for (let k = 0; k < N; k++) for (let j = 0; j < 2; j++) { const u = k + j / 2, o = [P(u + .03, R + .2, -.05), P(u + .47, R + .2, -.05), P(u + .47, R + 1.6, -.05), P(u + .03, R + 1.6, -.05)], c = jitter(b, plank[(k + j) % 4], .1); addQuad(b, ...o, c); addQuad(b, ...[...o].reverse().map(v => [v[0] * .99, v[1], (v[2] - .25) * .99 + .25]), shade(plank[1], .8)); addQuad(b, o[3], o[2], [o[2][0] * .99, o[2][1], (o[2][2] - .25) * .99 + .25], [o[3][0] * .99, o[3][1], (o[3][2] - .25) * .99 + .25], pale);
    if (side !== 'back') { const m = q => P(u + .25 + q[0] * .13, R + .9 + q[1] * .36, -.02); for (let s = 0; s < 6; s++) { const a = s / 6 * 6.2832, e = (s + 1) / 6 * 6.2832; addTri(b, m([0, 0]), m([Math.cos(a), Math.sin(a)]), m([Math.cos(e), Math.sin(e)]), (k + j) % 2 ? 0x7d3b2c : 0x3f5f57); } } }
}
addBox(b, -X - 1.1, X + 1.1, y1 - .05, y1 + .1, -Z - .85, Z + 1.35, 0x806e58);
addQuad(b, [-X - .3, y0, Z + .35], [-X - .3, y0, -Z + .15], [X + .3, y0, -Z + .15], [X + .3, y0, Z + .35], 0x7b6a54);
{ // Viewing deck pavilion, like the command post of a warship.
  const F = y1 + 1, cz = -.6, px = 4.1, pz = 2.7, T = F + 3;
  addBox(b, -5.2, 5.2, y1, F, cz - 3.8, cz + 3.8, 0x6a5341); for (const s of ['front', 'back', 'left', 'right']) { const l = s === 'front' || s === 'back', f = wallFrame(s, l ? 3.8 : 5.2, 0, cz), U = l ? 5.2 : 3.8; for (let i = 0; i < U * 2; i++) panel(b, f, -U + i + .02, Math.min(U, -U + i + .98), y1 + .05, F - .12, .02, jitter(b, plank[i % 4], .1)); }
  for (const x of [-px, -px / 3, px / 3, px]) for (const s of BOTH) column(b, x, cz + s * pz, F, T, .17, { sides: 8, head: HUE.green, footH: .14 });
  for (const s of ['front', 'back', 'left', 'right']) { const l = s === 'front' || s === 'back', f = wallFrame(s, l ? pz : px, 0, cz), U = l ? px : pz; bar(b, f, -U - .3, U + .3, T - .34, T - .04, -.12, .13, HUE.green); bar(b, f, -U - .4, U + .4, T - .04, T + .26, -.15, .2, HUE.redDark); if (l) for (let i = 0; i <= 6; i++) { const u = -U + i * U / 3; bar(b, f, u - .09, u + .09, T, T + .34, .2, .58, i % 2 ? HUE.teal : HUE.green); }
    const e = wallFrame(s, l ? 3.65 : 5.05, 0, cz), V = l ? 5.05 : 3.65; bar(b, e, -V, V, F + .85, F + .96, -.06, .06, HUE.red); bar(b, e, -V, V, F + .1, F + .2, -.05, .05, HUE.redDark); for (let i = 0; i <= Math.round(V * 1.6); i++) { const u = -V + i * 2 * V / Math.round(V * 1.6); bar(b, e, u - .05, u + .05, F, F + .9, -.05, .05, HUE.redDark); } }
  tiledRoof(b, { cz, X: px + 1.5, Z: pz + 1.5, eave: T + .36, ridge: T + 2.7, gx: px - .5, zg: 1.6, lift: .5, pitch: .55, seg: 3, rollR: .1, ridgeH: .42, ridgeW: .3, rafters: { step: .8, inset: 1.4, r: .07, flying: false } });
  for (const x of [-10.5, 10.5]) { addStrut(b, [x, y1, cz], [x, y1 + 6.4, cz], .06, dark); const s = Math.sign(x); for (let i = 0; i < 4; i++) { const u = q => x + q * .55, w = q => cz + .18 * Math.sin(q * 1.4), q = [[u(i), y1 + 4.3, w(i)], [u(i + 1), y1 + 4.3 + .06 * i, w(i + 1)], [u(i + 1), y1 + 6.1 + .06 * i, w(i + 1)], [u(i), y1 + 6.1, w(i)]], c = s > 0 ? 0x7c3a2d : 0x39586a; addQuad(b, ...q, c); addQuad(b, ...[...q].reverse(), shade(c, .85)); } }
}
{ const f = wallFrame('front', Z + 1, 0, .25); bar(b, f, -8.6, 8.6, y0 + 3.72, y0 + 5, -.2, .62, dark); signText(b, f, '명량대첩 해전사 기념전시관', 0, y0 + 3.93, .92, { d: .64, hex: 0xe2d8bd, gap: .17, w: .125 }); }

// Terrace toward the strait: stone wall, paving, viewing rail and steps.
const TX0 = -15, TX1 = 13.4, TZ = 26;
addBox(b, TX0, TX1, 0, G - .05, 9, TZ, 0x5d574b);
for (const [f, L] of [[wallFrame('front', TZ, (TX0 + TX1) / 2), (TX1 - TX0) / 2], [wallFrame('left', -TX0, 0, 17.5), 8.5], [wallFrame('right', TX1, 0, 17.5), 8.5]]) { let y = G - .25; while (y > .05) { const h = Math.min(y, .5 + b.rng() * .25); let u = -L; while (u < L - .05) { let w = .8 + b.rng() * 1; if (L - u - w < .5) w = L - u; panel(b, f, u + .025, u + w - .025, y - h + .03, y - .02, .03 + b.rng() * .06, jitter(b, 0x837d70, .15)); u += w; } y -= h; } bar(b, f, -L, L, G - .25, G + .05, 0, .16, 0xa9a294); }
paving(b, TX0, TX1, 10, TZ, G, { size: 1.75, hex: 0x968f81 });
handrail(b, [[TX1 - .15, G, 21.8], [TX1 - .15, G, TZ - .15], [TX0 + .15, G, TZ - .15], [TX0 + .15, G, 11]], { step: 1.8, rails: 4, hex: 0x7f8789 });
steps(b, { u: 18.6, w: 6, edge: TX1, y0: G - 1.75, y1: G, n: 8, tread: .34, dir: 'x+', base: 0, hex: 0x9a9385 });

// Victory tower: three tapering stone blades round a bronze flame of waves.
const tx = -9.2, tz = 18.6;
for (let i = 0; i < 3; i++) addPolyFrustum(b, { cx: tx, cz: tz, y0: G + i * .3 - (i ? .02 : .1), y1: G + (i + 1) * .3, r0: 4.5 - i * .5, r1: 4.5 - i * .5, sides: 24, hex: shade(granite, 1 - i * .04), altHex: 0x969083 });
for (let k = 0; k < 3; k++) {
  const a = k * Math.PI * 2 / 3 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), P = (r, w, y) => [tx + c * r - s * w, y, tz + s * r + c * w], S = 9, top = G + 16.4;
  const o = t => [mix(2.5, .5, t ** .8), mix(1.35, .22, t), mix(.8, .24, t)]; // outer radius, inner radius, half thickness
  for (let j = 0; j < S; j++) { const t = j / S, v = (j + 1) / S, [A, B, W] = o(t), [C, D, V] = o(v), y = mix(G + .85, top, t), z = mix(G + .85, top, v) - .04, h = jitter(b, 0xaaa496, .06);
    addQuad(b, P(A, -W, y), P(A, W, y), P(C, V, z), P(C, -V, z), h); addQuad(b, P(A, W, y), P(B, W, y), P(D, V, z), P(C, V, z), shade(h === 0 ? 0 : 0xa09a8c, .95 + b.rng() * .08)); addQuad(b, P(B, -W, y), P(A, -W, y), P(C, -V, z), P(D, -V, z), shade(0xa09a8c, .95 + b.rng() * .08)); addQuad(b, P(B, W, y), P(B, -W, y), P(D, -V, z), P(D, V, z), 0x7f7a6f);
    addQuad(b, P(A + .004, -W, y - .04), P(A + .004, W, y - .04), P(A + .004, W, y), P(A + .004, -W, y), 0x6b665b); }
}
for (let j = 0; j < 7; j++) addPolyFrustum(b, { cx: tx, cz: tz, y0: G + .9 + j * 1.5, y1: G + 2.35 + j * 1.5, r0: 1.15 - j * .13, r1: .85 - j * .1, sides: 9, hex: jitter(b, bronze, .15), angleOff: j * .35, capTop: true });
for (const s of BOTH) addBox(b, tx + s * 3.3 - .16, tx + s * 3.3 + .16, G + .58, G + .8, tz + 2.2, tz + 2.5, 0xe9d9ae, GLOW);
{ const f = wallFrame('front', 3.46, tx, tz); addBox(b, tx - 1.7, tx + 1.7, G + .3, G + 1.15, tz + 3.1, tz + 3.6, 0x77715f); signText(b, (u, y, d) => f(u, y, .15 + d), '명량대첩탑', 0, G + .52, .46, { d: .012, hex: 0xd6cba9, gap: .2 }); }

// Bronze militia and soldiers, plain working clothes and felt hats, on a rock base.
function limb(p, q, r0, r1, hex, n = 6) { const d = [0, 1, 2].map(j => q[j] - p[j]), l = Math.hypot(...d), t = d.map(v => v / l), u = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], c = (m, o) => [m[1] * o[2] - m[2] * o[1], m[2] * o[0] - m[0] * o[2], m[0] * o[1] - m[1] * o[0]]; let s = c(t, u); const k = Math.hypot(...s); s = s.map(v => v / k); const w = c(t, s), P = (o, r, i) => { const a = i / n * 6.2832; return [0, 1, 2].map(j => o[j] + (s[j] * Math.cos(a) + w[j] * Math.sin(a)) * r); };
  for (let i = 0; i < n; i++) addQuad(b, P(p, r0, i), P(p, r0, i + 1), P(q, r1, i + 1), P(q, r1, i), jitter(b, hex, .1)); }
function fighter(x, y, z, a, { lean = .25, tool = 0, k = 1.18 } = {}) {
  const c = Math.cos(a), s = Math.sin(a), m = (u, h, v) => [x + (u * c + v * s) * k, y + h * k, z + (-u * s + v * c) * k], L = lean, hip = m(0, .92, 0), chest = m(0, 1.42, L * .8), neck = m(0, 1.55, L);
  for (const [g, v] of [[-.18, .42], [.18, -.4]]) { const knee = m(g, .5, v * .75 + .06), foot = m(g * 1.1, .08, v); limb(m(g * .7, .95, 0), knee, .15, .1, bronze); limb(knee, foot, .1, .07, bronze); limb(m(g * 1.1, .06, v - .06), m(g * 1.1, .05, v + .22), .075, .05, bronze, 5); }
  limb(m(0, .72, -.04), hip, .3, .22, bronze, 7); limb(hip, chest, .2, .25, bronze, 7); limb(chest, neck, .25, .08, bronze, 7); limb(neck, m(0, 1.86, L * 1.15), .12, .1, 0x5e5744, 7); limb(m(0, 1.76, L * 1.1), m(0, 1.8, L * 1.1), .27, .25, bronze, 8); limb(m(0, 1.8, L * 1.1), m(0, 1.98, L * 1.1), .25, .06, bronze, 8);
  const h1 = tool ? m(.2, 1.55, L + .5) : m(.12, 1.25, L + .48), h2 = tool ? m(-.28, 1.95, L + .1) : m(-.3, 1.1, L - .12);
  for (const [g, h] of [[.25, h1], [-.25, h2]]) { const e = m(g * 1.5, 1.2 + (tool && g < 0 ? .35 : 0), L + (g > 0 ? .2 : -.05)); limb(m(g, 1.42, L * .8), e, .09, .075, bronze, 5); limb(e, h, .075, .05, bronze, 5); }
  if (tool) limb(m(-.36, 1.7, L - .2), m(-.1, 2.75, L + .7), .03, .045, 0x4a4538, 4); else { limb(m(-.5, .95, L - .9), m(.4, 1.42, L + 1.6), .028, .028, 0x4a4538, 4); limb(m(.4, 1.42, L + 1.6), m(.47, 1.47, L + 1.95), .07, .005, 0x6d675a, 4); }
}
const rock = (x, z, r, h, i, y = G) => addPolyFrustum(b, { cx: x, cz: z, y0: y - .1, y1: y + h, r0: r, r1: r * .82, sides: 7, hex: jitter(b, 0x827b6c, .1), altHex: 0x8d8676, angleOff: i });
rock(3.2, 20.4, 2.9, .55, .2); rock(5.6, 20.6, 1.8, .8, 1); rock(1.2, 21, 1.6, .75, .6);
fighter(5.5, G + .8, 20.8, .2, { tool: 1, lean: .2 }); fighter(3.7, G + .54, 21.4, .1); fighter(2.2, G + .54, 19.6, -.25, { lean: .35 }); fighter(1.1, G + .74, 21.2, -.3, { tool: 1 });

// Memorial tablet on its base with a tiled cap, and the stone with the words.
{ const x = 9.7, z = 20.8; addBox(b, x - 1.15, x + 1.15, G, G + .5, z - .65, z + .65, 0x89836f); addBox(b, x - .75, x + .75, G + .48, G + .75, z - .4, z + .4, granite); addBox(b, x - .55, x + .55, G + .74, G + 3.1, z - .16, z + .16, 0x5b5a55);
  addPolyFrustum(b, { cx: x, cz: z, y0: G + 3.1, y1: G + 3.24, r0: 1.1, r1: 1.1, sides: 4, hex: granite, angleOff: Math.PI / 4 }); addPolyFrustum(b, { cx: x, cz: z, y0: G + 3.24, y1: G + 3.72, r0: 1.08, r1: .12, sides: 4, hex: 0x938d7f, angleOff: Math.PI / 4 });
  const f = wallFrame('front', .165, x, z); [...'명량대첩비'].forEach((c, i) => signText(b, f, c, 0, G + 2.6 - i * .42, .36, { d: .012, hex: 0xc9c2ae })); }
{ const x = 11.3, z = 14.6, f = wallFrame('front', .45, x, z); rock(x, z - .1, 1.9, .3, .4); const o = [[-1.35, .2], [1.4, .2], [1.5, 1.4], [.9, 2.35], [-.5, 2.6], [-1.45, 1.7]]; o.forEach((p, i) => { const q = o[(i + 1) % 6]; addTri(b, f(0, G + 1.35, .05), f(p[0], G + p[1], 0), f(q[0], G + q[1], 0), 0x8f897b); addQuad(b, f(q[0], G + q[1], 0), f(p[0], G + p[1], 0), f(p[0] * .9, G + p[1] * .97, -.75), f(q[0] * .9, G + q[1] * .97, -.75), jitter(b, 0x7d7769, .08)); const r = [f(0, G + 1.3, -.8), f(q[0] * .9, G + q[1] * .97, -.75), f(p[0] * .9, G + p[1] * .97, -.75)]; addTri(b, ...r, 0x767062); });
  signText(b, f, '필사즉생', 0, G + 1.42, .46, { d: .07, hex: 0x37342e, gap: .14 }); signText(b, f, '필생즉사', 0, G + .82, .46, { d: .07, hex: 0x37342e, gap: .14 }); }
for (const [x, z] of [[-14, 11.6], [-3.6, 25], [12.2, 25]]) { addStrut(b, [x, G, z], [x, G + 3.7, z], .055, frame); addBox(b, x - .16, x + .16, G + 3.7, G + 4.05, z - .16, z + .16, 0xe9dcb6, GLOW); addPolyFrustum(b, { cx: x, cz: z, y0: G + 4.05, y1: G + 4.2, r0: .3, r1: .08, sides: 4, hex: frame }); }
await finishModel(b, id, { quantum: .001, fine: 1 });
