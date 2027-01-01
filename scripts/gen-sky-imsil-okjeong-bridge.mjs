// Okjeongho suspension bridge, Imsil: 420 m long, 1.5 m wide, one 83.5 m tower
// shaped like a crucian carp, steel grating deck, stainless mesh railing.
// x runs from Yosan Park (-) to Bungeoseom (+) along the mapped crossing.
// Tower place, its exact outline, cable sags and deck level are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(420, [.55, .5, .4]), id = 'sky-imsil-okjeong-bridge';
const L = 210, TX = -70, HW = .75, TOP = 85, NODE = 66;    // half length, tower, half width, tip, cable saddle (lake y = 1.5)
const mix = (a, c, t) => a + (c - a) * t;
const white = 0xb9b7af, steel = 0x7f868a, dark = 0x4b5257, wire = 0x99a0a2;
const deckY = x => { const e = x < TX ? 9.95 : 11.35, t = x < TX ? (x + L) / (TX + L) : (L - x) / (L - TX); return mix(e, 13.6, 1 - (1 - t) ** 2); };
const both = (p, q, r, s, c) => { addQuad(b, p, q, r, s, c); addQuad(b, s, r, q, p, c); };

// Open grating deck on cross beams between two edge girders.
const N = 525, w = 2 * L / N;
for (let i = 0; i < N; i++) { const x = -L + i * w, y = deckY(x + w / 2); if (Math.abs(x + w / 2 - TX) < 5) continue; addQuad(b, [x + .04, y, HW], [x + w - .24, y, HW], [x + w - .24, y, -HW], [x + .04, y, -HW], jitter(b, 0x8a9092, .08)); }
const S = 60, sx = i => -L + i * 2 * L / S, up = (x, z, h) => [x, deckY(x) + h, z];
for (let i = 0; i < S; i++) {
  const a = sx(i), c = sx(i + 1);
  for (const s of BOTH) {
    const z = s * (HW + .09), q = (x, d, h) => [x, deckY(x) + h, z + s * d];
    for (const [d, f] of [[.08, 1], [-.08, -1]]) { const p = [q(a, d, -.3), q(c, d, -.3), q(c, d, .06), q(a, d, .06)]; addQuad(b, ...(s * f > 0 ? p : p.reverse()), steel); }
    const t = [q(a, .08, .06), q(c, .08, .06), q(c, -.08, .06), q(a, -.08, .06)]; addQuad(b, ...(s > 0 ? t : t.reverse()), shade(steel, 1.15));
    const u = [q(a, -.08, -.3), q(c, -.08, -.3), q(c, .08, -.3), q(a, .08, -.3)]; addQuad(b, ...(s > 0 ? u : u.reverse()), dark);
    if (Math.abs((a + c) / 2 - TX) < 5) continue;
    addStrut(b, up(a, z, 1.25), up(c, z, 1.25), .045, 0xa9aeae);                      // stainless top rail
    for (const h of [.22, .42, .62, .82, 1.02]) both(up(a, z, h - .012), up(c, z, h - .012), up(c, z, h + .012), up(a, z, h + .012), wire);
    for (let k = 0; k < 9; k++) { const x = mix(a, c, k / 9); both(up(x - .012, z, .06), up(x + .012, z, .06), up(x + .012, z, 1.25), up(x - .012, z, 1.25), wire); }
  }
  if (Math.abs(a + 3.5 - TX) > 5) for (const z of [-HW + .02]) panel(b, wallFrame('front', z), a + .4, a + 1, deckY(a) + .1, deckY(a) + .16, .02, 0xe8d9b0, GLOW);
}
for (let i = 1; i < 140; i++) { const x = -L + i * 3, y = deckY(x); addBox(b, x - .06, x + .06, y - .26, y - .06, -HW - .45, HW + .45, dark, 0, { bottom: true, top: false }); }

// Carp tower seen along the walk: the body opens round the deck, the ribs
// close towards the saddle, the tail spreads above it.
const out = y => y < NODE ? mix(5.2, 1.45, (y - 4) / (NODE - 4)) + 6.6 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - 4) / (NODE - 4))) ** .86) : 1.45 + 7.2 * ((y - NODE) / (TOP - NODE)) ** 1.35;
const rows = Array.from({ length: 35 }, (_, i) => i < 27 ? 4 + i * (NODE - 4) / 26 : NODE + (i - 26) * (TOP - NODE) / 8);
const wide = y => y < NODE ? mix(1.15, .8, y / NODE) : mix(.8, .3, (y - NODE) / (TOP - NODE)), deep = y => mix(1.5, .75, y / TOP);
for (const s of BOTH) for (let i = 1; i < rows.length; i++) {
  const R = y => { const o = s * out(y), a = wide(y), d = deep(y); return [[TX + d, y, o + a], [TX + d, y, o - a], [TX - d, y, o - a], [TX - d, y, o + a]]; };
  const p = R(rows[i - 1]), q = R(rows[i]);
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; addQuad(b, p[k], p[n], q[n], q[k], shade(white, [.98, .9, .98, 1.04][k] * (i % 2 ? 1 : .985))); }
  if (i === rows.length - 1) addQuad(b, q[0], q[1], q[2], q[3], white);
}
// Ribs: cross beams between the two legs, with the eye ring in the head end.
for (const y of [7.6, 24, 33, 42, 50.5, 58, 63.5, NODE + 1]) { const o = out(y) - wide(y) + .1, d = deep(y) * .62; addBox(b, TX - d, TX + d, y - .42, y + .42, -o, o, shade(white, .93), 0, { bottom: true }); }
for (const [y0, y1] of [[24, 33], [33, 42], [42, 50.5], [50.5, 58]]) for (const s of BOTH) addStrut(b, [TX, y0, s * (out(y0) - .6)], [TX, y1, 0], .2, shade(white, .85));
for (let i = 0; i < 20; i++) { const p = (k, r) => { const a = k / 20 * 2 * Math.PI; return [r[1], 19.8 + Math.sin(a) * r[0], Math.cos(a) * r[0]]; }; for (const s of BOTH) { const x = TX + s * .35, q = [p(i, [1.5, x]), p(i, [2, x]), p(i + 1, [2, x]), p(i + 1, [1.5, x])]; addQuad(b, ...(s < 0 ? q : q.reverse()), 0x8d9294); } const e = [p(i, [2, TX + .35]), p(i, [2, TX - .35]), p(i + 1, [2, TX - .35]), p(i + 1, [2, TX + .35])]; addQuad(b, ...e.reverse(), 0x777d80); const g = [p(i, [1.5, TX + .35]), p(i, [1.5, TX - .35]), p(i + 1, [1.5, TX - .35]), p(i + 1, [1.5, TX + .35])]; addQuad(b, ...g, 0x777d80); }
for (const [z0, z1] of [[-12, -1.95], [1.95, 12]]) { const o = out(19.8) - wide(19.8); addStrut(b, [TX, 19.8, Math.max(z0, -o)], [TX, 19.8, Math.min(z1, o)], .22, shade(white, .85)); }
// Tail rays between the fin tips.
for (let i = 1; i < 6; i++) { const z = mix(-1, 1, i / 6); addStrut(b, [TX, NODE + 1.2, z * 1.1], [TX, TOP - 2 - 5.5 * (1 - Math.abs(z)), z * 7.3], .24, shade(white, .92)); }
for (const s of BOTH) addStrut(b, [TX, TOP - 7.2, 0], [TX, TOP - 1.1, s * 7.6], .32, shade(white, .95));
// Pier in the lake.
for (const s of BOTH) { addPolyFrustum(b, { cx: TX, cz: s * 5.4, y0: 0, y1: 4.3, r0: 2.7, r1: 2.4, sides: 16, hex: 0x99968e }); }
addBox(b, TX - 1.5, TX + 1.5, 1, 3.4, -5.4, 5.4, 0x928f87, 0, { bottom: true });
// Viewing platform round the walkway at the tower.
{
  const y = deckY(TX), P = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * Math.PI; return [TX + Math.cos(a) * 5.4, Math.sin(a) * 5]; });
  for (let i = 0; i < 28; i++) {
    const [ax, az] = P[i], [cx, cz] = P[(i + 1) % 28];
    b.pushTri(0, [TX, y + .08, 0], [cx, y + .08, cz], [ax, y + .08, az], jitter(b, 0x868c8d, .05)); b.pushTri(0, [TX, y - .25, 0], [ax, y - .25, az], [cx, y - .25, cz], dark);
    addQuad(b, [ax, y - .3, az], [ax, y + .1, az], [cx, y + .1, cz], [cx, y - .3, cz], steel);
    if (Math.min(Math.abs(az), Math.abs(cz)) < .9 && Math.max(Math.abs(az), Math.abs(cz)) < 1.3) continue;
    addStrut(b, [ax, y + 1.25, az], [cx, y + 1.25, cz], .045, 0xa9aeae); addStrut(b, [ax, y, az], [ax, y + 1.25, az], .035, wire);
    for (const h of [.25, .5, .75, 1]) both([ax, y + h - .012, az], [cx, y + h - .012, cz], [cx, y + h + .012, cz], [ax, y + h + .012, az], wire);
    if (i % 2) panel(b, (u, v) => [mix(ax, cx, u) * 1, v, mix(az, cz, u)], .2, .8, y - .16, y - .08, 0, 0xe8d9b0, GLOW);
  }
  for (const s of BOTH) for (const k of BOTH) { // rails across the joint
    const z = s * (HW + .09), a = TX + k * 7, c = TX + k * 5.2; addStrut(b, up(a, z, 1.25), up(c, z, 1.25), .045, 0xa9aeae); addStrut(b, up(c, z, 0), up(c, z, 1.25), .035, wire);
    for (const h of [.25, .5, .75, 1]) both(up(a, z, h - .012), up(c, z, h - .012), up(c, z, h + .012), up(a, z, h + .012), wire);
  }
  for (const s of BOTH) for (const k of BOTH) addStrut(b, [TX + k * 3.6, y - .3, s * 3], [TX + k * .6, y - 4.6, s * (out(y - 4.6) - .4)], .14, steel);
}
// Main cables: parabola from the saddle to each bank, hangers every 5 m.
const cable = (x, s) => { const far = x < TX ? -L - 3 : L + 3, t = (x - TX) / (far - TX), low = x < TX ? 9.6 : 11; return [x, mix(NODE, low, t) - (x < TX ? 9 : 26) * 4 * t * (1 - t) * .62, s * mix(1.25, 2.6, t * t)]; };
for (const s of BOTH) for (const e of BOTH) {
  const far = e * (L + 3), n = e < 0 ? 16 : 34; let p = cable(TX + e * .01, s);
  for (let i = 1; i <= n; i++) { const q = cable(mix(TX, far, i / n), s); addStrut(b, p, q, .13, 0x8b9091); p = q; }
  for (let x = TX + e * 10; Math.abs(x) < L - 4; x += e * 5) { const c = cable(x, s), y = deckY(x); if (c[1] > y + .4) addStrut(b, c, [x, y - .15, s * (HW + .3)], .028, wire); }
  // Storm cable: a shallow bow beside and below the deck, tied to the beams.
  const bow = x => { const t = (x - TX) / (e * (L - 12) - TX); return [x, deckY(x) - 1.1 - 2.2 * 4 * t * (1 - t) - (1 - t) * 1.5, s * (4 + (1 - t) * 1.6 - 4 * t * (1 - t) * 2.2)]; };
  const m = e < 0 ? 12 : 22; p = bow(TX);
  for (let i = 1; i <= m; i++) { const q = bow(mix(TX, e * (L - 12), i / m)); addStrut(b, p, q, .05, 0x7e8486); if (i < m) addStrut(b, q, [q[0], deckY(q[0]) - .2, s * (HW + .4)], .025, wire); p = q; }
}
// Banks: anchor blocks, landing slab, portal with the name of the bridge.
for (const e of BOTH) {
  const y = deckY(e * L), g = e < 0 ? 9.7 : 11, x = d => e * (L + d), X = (p, q) => [Math.min(x(p), x(q)), Math.max(x(p), x(q))];
  const [a, c] = X(-6, 2.4); addBox(b, a, c, 4.5, y - .32, -2.6, 2.6, 0x98958d); addBox(b, ...X(-.2, 2.4), y - .32, y, -2.6, 2.6, 0xa5a198);
  for (const s of BOTH) {
    addBox(b, ...X(-1.6, 4), 6, y + 1.1, s > 0 ? 2 : -3.6, s > 0 ? 3.6 : -2, 0x94918a);
    addBox(b, ...X(-15, -9), 3.5, deckY(e * (L - 12)) - .5, s > 0 ? 3.1 : -5, s > 0 ? 5 : -3.1, 0x8f8c84);
    addBox(b, ...X(-.45, .15), y, y + 3.5, s > 0 ? 1.05 : -1.5, s > 0 ? 1.5 : -1.05, white);
  }
  addBox(b, ...X(-.5, .2), y + 2.75, y + 3.75, -2.6, 2.6, white, 0, { bottom: true });
  const f = wallFrame(e > 0 ? 'right' : 'left', L + .2), k = wallFrame(e > 0 ? 'left' : 'right', -(L - .5));
  bar(b, f, -2.45, 2.45, y + 2.88, y + 3.62, 0, .05, 0x4c5a5e); signText(b, f, '옥정호 출렁다리', 0, y + 3.02, .46, { d: .065, hex: 0xe9e3d2, gap: .2, w: .12 });
  bar(b, k, -2.45, 2.45, y + 2.88, y + 3.62, 0, .05, 0x4c5a5e); signText(b, k, e > 0 ? '붕어섬' : '요산공원', 0, y + 3.02, .46, { d: .065, hex: 0xe9e3d2, gap: .2, w: .12 });
  panel(b, f, -1, 1, y + 2.62, y + 2.7, -.02, 0xe8d9b0, GLOW);
  for (let i = 0; i < 3; i++) addBox(b, ...X(2.4 + i * .36, 2.76 + i * .36), 6, y - (i + 1) * .16, -1.5, 1.5, shade(0xa09c93, i % 2 ? 1 : .93));
  // Fenced waiting area on the bank.
  for (const s of BOTH) for (let i = 0; i < 4; i++) { const p = x(4.1 + i * 1.6 * .5), q = x(4.1 + (i + 1) * 1.6 * .5); addStrut(b, [p, g + 1.1, s * 2.2], [q, g + 1.1, s * 2.2], .04, 0xa9aeae); addStrut(b, [q, g - .5, s * 2.2], [q, g + 1.1, s * 2.2], .035, wire); }
}
await finishModel(b, id, { quantum: .008, fine: .33 });
