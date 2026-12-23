// Gochang Eupseong, north gate Gongbungnu with its curved outer wall.
// The Encyclopedia of Korean Culture gives walls 4 to 6 m high, random
// rubble with smaller stones towards the top and small wedges in the gaps, a
// gate pavilion raised on base stones instead of an arch, and an outer wall
// at the gate. Korean Wikipedia adds two storeys, field stone bases in front,
// granite pillars at the rear, and battlements with loopholes. Bays, pavilion size, colours and the outer wall plan are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, brackets, column, finishModel, jitter, paintedBeam, panel, paving, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1453), id = 'fort-gochang-eupseong';
const G = 1.5, STONE = 0x958e80, RED = 0x7a3a2b, GRASS = 0x6b7548, EARTH = 0x9b8b70;
const rnd = (a, c) => a + (c - a) * b.rng();

// Random rubble on a surface at(u, y) with length len. Stones shrink upwards.
const rubble = (len, y0, y1, at, big = 1) => {
  const dark = shade(0x5d584e, .75), n = Math.max(1, Math.round(len / 1.6));
  for (let i = 0; i < n; i++) addQuad(b, at(len * i / n, y0, -.05), at(len * (i + 1) / n, y0, -.05), at(len * (i + 1) / n, y1, -.05), at(len * i / n, y1, -.05), dark);
  // Courses undulate, joints lean, and some stones are stacked in pairs.
  const phase = [rnd(0, 6), rnd(0, 6)], wave = (u, k, y) => y >= y1 - .01 ? 0 : (Math.sin(u * 1.9 + k * 2.3 + phase[0]) * .055 + Math.sin(u * 4.7 + k * 5.1 + phase[1]) * .045) * big;
  const stone = (p, hex) => addQuad(b, ...p.map(([v, z]) => at(Math.max(0, Math.min(len, v)), z, rnd(.0, .085))), jitter(b, hex, .16));
  for (let y = y0, k = 0; y < y1 - .08; k++) {
    const t = (y - y0) / (y1 - y0), fit = (.6 - .27 * t) * big * rnd(.88, 1.12), h = y1 - y - fit < .2 ? y1 - y : fit;
    for (let u = -rnd(0, .4), lean = 0; u < len;) {
      const w = (.98 - .46 * t) * big * rnd(.55, 1.5), next = rnd(-.1, .1), c = u + w, g = .022;
      if (Math.min(len, c) - Math.max(0, u) > .12) {
        const tone = b.rng(), hex = tone > .87 ? 0x8a7a64 : tone < .22 ? 0x7d7d76 : STONE;
        const lo = v => y + wave(v, k, y) + g, hi = v => y + h + wave(v, k + 1, y + h) - g, L = Math.max(0, u), R = Math.min(len, c);
        const p = [[L + lean + g, lo(L)], [R + next - g, lo(R)], [R - next - g, hi(R)], [L - lean + g, hi(L)]];
        if (w < .62 * big && b.rng() < .4) {
          const f = rnd(.35, .65), m = (q, r) => [q[0] + (r[0] - q[0]) * f, q[1] + (r[1] - q[1]) * f], l = m(p[0], p[3]), r = m(p[1], p[2]);
          stone([p[0], p[1], [r[0], r[1] - g], [l[0], l[1] - g]], hex); stone([[l[0], l[1] + g], [r[0], r[1] + g], p[2], p[3]], STONE);
        } else if (b.rng() < .35) {   // one knocked-off corner
          const q = p[2], cut = rnd(.08, .16) * big;
          const v = [p[0], p[1], [q[0], q[1] - cut], [q[0] - cut * 1.2, q[1]], p[3]].map(([a, z]) => at(Math.max(0, Math.min(len, a)), z, rnd(0, .07))), col = jitter(b, hex, .16);
          addQuad(b, v[0], v[1], v[2], v[3], col); addQuad(b, v[0], v[3], v[4], v[4], col);
        } else stone(p, hex);
      }
      u = c; lean = next;
    }
    y += h;
  }
};
// Capping slabs and turf on top of a wall strip.
const PI = Math.PI, X = 4.5, Z = 2.65, WX = 5.35, END = 21.5, TOP = 5.9, zo = 2.1, zi = -1.9;

// Main wall on both sides, with an earth bank behind it.
for (const s of BOTH) {
  const len = END - WX, flat = (z, k) => (u, y, d) => [s * (k > 0 === s > 0 ? WX + u : END - u), y, z + k * (d - (y - G) * .05)];
  rubble(len, G - .5, TOP, flat(zo, 1));
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x0 = s * (WX + len * i / n), x1 = s * (WX + len * (i + 1) / n);
    addQuad(b, [x0, TOP, zo - .7], [x1, TOP, zo - .7], [x1, TOP, zi], [x0, TOP, zi], jitter(b, i % 3 ? EARTH : 0x8c8060, .07));
for (let k = 0; k < 4; k++) {   // uneven turf
      const at = (x, i, k) => [x, TOP - (TOP - G) * k / 4 + (k % 4 && i % n ? Math.sin(i * 2.1 + k * 3.7 + s) * .13 : 0), zi - 3.1 * k / 4 - (k % 4 && i % n ? Math.sin(i * 1.3 + k) * .1 : 0)];
      addQuad(b, at(x0, i, k), at(x1, i + 1, k), at(x1, i + 1, k + 1), at(x0, i, k + 1), jitter(b, k > 1 ? GRASS : 0x6d7446, .12));
    }
  }
  for (let u = 0; u < len;) { const w = Math.min(len - u, rnd(.6, 1.2)), v = u + w, p = s * (WX + u + .02), q = s * (WX + v - .02); addBox(b, Math.min(p, q), Math.max(p, q), TOP - .1, TOP + rnd(.06, .13), zo - .85, zo - .1, jitter(b, STONE, .14)); u = v; }
  // Dressed corner of the opening.
  const inner = wallFrame(s < 0 ? 'right' : 'left', -WX, 0, 0);
  rubble(zo - zi, G - .5, TOP, (u, y, d) => inner(u + (s < 0 ? -zo : zi), y, d), 1.15);
  // Rubble cheek of the bank, cut to its slope.
  const cheek = (u, y, d) => { const reach = 3.1 * Math.min(1, Math.max(0, (TOP - y) / (TOP - G))), v = Math.min(u, reach); return [s * (WX - d), y, s < 0 ? zi - v : zi - reach + Math.max(0, u - 3.1 + reach)]; };
  rubble(3.1, G - .5, TOP - .05, cheek, 1.1);
  addQuad(b, [s * END, 0, zi], [s * END, G, zi - 3.1], [s * END, TOP, zi], [s * END, TOP, zi], shade(GRASS, .8));
  addQuad(b, [s * END, 0, zo], [s * END, 0, zi], [s * END, TOP, zi], [s * END, TOP, zo - .2], shade(STONE, .8));
  rubble(zo - zi - .3, G - .4, TOP, (u, y, d) => [s * (END + d), y, s > 0 ? zo - .15 - u : zi + .15 + u], 1.1);
}

// Curved outer wall. It leaves the main wall on the left and stops short on
// the right, where the road slips in.
const cz = 2.1, RO = 13.4, TH = 2.7, RI = RO - TH, H = 4.35, a0 = PI, a1 = PI * .235;
const arc = (r, dir) => (u, y, d) => { const a = dir > 0 ? a0 - u / r : a1 + u / r, q = r + dir * (d - (y - G) * .05); return [Math.cos(a) * q, y, cz + Math.sin(a) * q]; };
rubble(RO * (a0 - a1), G - .5, H, arc(RO, 1), 1.02);
rubble(RI * (a0 - a1), G - .5, H, arc(RI, -1), 1.12);
const tip = (r, y) => [Math.cos(a1) * r, y, cz + Math.sin(a1) * r];
rubble(TH - .3, G - .5, H, (u, y, d) => { const p = tip(RO - .15 - u, y); return [p[0] + Math.sin(a1) * d, y, p[2] - Math.cos(a1) * d]; }, 1.2);
const N = 26;
for (let i = 0; i < N; i++) {
  const q = (k, r, y) => { const a = a0 + (a1 - a0) * k / N; return [Math.cos(a) * r, y, cz + Math.sin(a) * r]; };
  addQuad(b, q(i, RO - .75, H), q(i + 1, RO - .75, H), q(i + 1, RI + .7, H), q(i, RI + .7, H), jitter(b, i % 4 ? EARTH : 0x86805c, .08));
  const y = H + rnd(.05, .11), t = jitter(b, STONE, .14), k = i + .985, r0 = RI + .8, r1 = RI + .12;
  addQuad(b, q(i, r0, y), q(k, r0, y), q(k, r1, y), q(i, r1, y), t);
  addQuad(b, q(i, r0, H - .1), q(k, r0, H - .1), q(k, r0, y), q(i, r0, y), shade(t, .9));
  addQuad(b, q(k, r1, H - .1), q(i, r1, H - .1), q(i, r1, y), q(k, r1, y), shade(t, .85));
}
// Battlements of the outer wall: merlons with one loophole each and a slab cap.
const M = 11, step = (a0 - a1) / M, PH = 1.05;
for (let i = 0; i < M; i++) {
  const g = .19 / RO, b0 = a0 - i * step - g, b1 = a0 - (i + 1) * step + g, ro = RO - .3, ri = RO - .92, L = (b0 - b1) * ro;
  const p = (u, y, r) => { const a = b0 - u / ro; return [Math.cos(a) * r, y, cz + Math.sin(a) * r]; };
  const c = L / 2, cuts = [[0, c - .16], [c + .16, L]];
  for (const [u0, u1] of cuts) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) {
    const w = (u1 - u0) / 2;
    const v0 = u0 + k * w + (k ? (j % 2 ? .12 : -.1) : 0), v1 = u0 + (k + 1) * w + (k ? 0 : (j % 2 ? .12 : -.1)), y = H - .02 + j * PH / 3, top = y + PH / 3 - .02;
    addQuad(b, p(v0 + .012, y, ro + rnd(0, .05)), p(v1 - .012, y, ro + rnd(0, .05)), p(v1 - .012, top, ro + rnd(0, .05)), p(v0 + .012, top, ro + rnd(0, .05)), jitter(b, STONE, .16));
    addQuad(b, p(v1 - .012, y, ri - rnd(0, .05)), p(v0 + .012, y, ri - rnd(0, .05)), p(v0 + .012, top, ri - rnd(0, .05)), p(v1 - .012, top, ri - rnd(0, .05)), jitter(b, STONE, .16));
  }
  const core = shade(0x5d584e, .8), T = H + PH;
  for (const [u0, u1] of cuts) { addQuad(b, p(u0, H, ro - .02), p(u1, H, ro - .02), p(u1, T, ro - .02), p(u0, T, ro - .02), core); addQuad(b, p(u1, H, ri + .02), p(u0, H, ri + .02), p(u0, T, ri + .02), p(u1, T, ri + .02), core); }
  for (const [u, f] of [[0, 1], [c - .16, 1], [c + .16, 1], [L, 1]]) addQuad(b, p(u, H, ri), p(u, H, ro), p(u, T, ro), p(u, T, ri), shade(STONE, .85));
  // Loophole sill and lintel leave a small square opening.
  for (const [y0, y1] of [[H, H + .38], [H + .68, T]]) for (const r of [ro + .01, ri - .01]) addQuad(b, p(c - .16, y0, r), p(c + .16, y0, r), p(c + .16, y1, r), p(c - .16, y1, r), jitter(b, STONE, .12));
  addQuad(b, p(c - .16, H + .38, ro), p(c + .16, H + .38, ro), p(c + .16, H + .38, ri), p(c - .16, H + .38, ri), STONE);
  for (let k = 0; k < 2; k++) {
    const u0 = -.05 + k * (L + .1) / 2 + .01, u1 = -.05 + (k + 1) * (L + .1) / 2 - .01, tone = jitter(b, 0x87827a, .1), A = r => p(u0, T, r), B = r => p(u1, T, r), up = v => [v[0], T + .17, v[2]], lo = ri - .1, hi = ro + .1;
    addQuad(b, A(hi), B(hi), up(B(hi - .06)), up(A(hi - .06)), tone); addQuad(b, B(lo), A(lo), up(A(lo + .06)), up(B(lo + .06)), tone);
    addQuad(b, up(A(hi - .06)), up(B(hi - .06)), up(B(lo + .06)), up(A(lo + .06)), shade(tone, 1.1));
    addQuad(b, A(lo), A(hi), up(A(hi)), up(A(lo)), tone); addQuad(b, B(hi), B(lo), up(B(lo)), up(B(hi)), tone);
  }
}
addBox(b, -5.2, 5.2, 0, G + .06, zi - 1.2, zo + 1.2, shade(STONE, .8));
paving(b, -2, 2, zo + 1.2, zo + 9.4, G + .05, { size: .95, hex: 0x8f877a });
paving(b, -5.2, 5.2, zi - 1.2, zo + 1.2, G + .09, { size: .9, hex: 0x968e81 });

// Gate pavilion: doors on the middle row.
const xs = [-X, -1.62, 1.62, X], zs = [-Z, 0, Z], DECK = 5.35, HEAD = 8.15;
for (const x of xs) for (const z of zs) {
  const stone = z < 0 ? 1.45 : .3;   // tall granite pillars at the rear, low field stones in front
  addPolyFrustum(b, { cx: x, cz: z, y0: G - .3, y1: G + .24, r0: .52, r1: .46, sides: 8, hex: shade(HUE.granite, .85) });
  addPolyFrustum(b, { cx: x, cz: z, y0: G + .2, y1: G + stone, r0: .36, r1: .3, sides: 8, hex: HUE.granite });
  addPolyFrustum(b, { cx: x, cz: z, y0: G + stone, y1: DECK, r0: .25, r1: .24, sides: 10, hex: RED, capTop: false });
  if (z || Math.abs(x) > 2) column(b, x, z, DECK, HEAD, .2, { hex: RED, foot: RED, footH: .06, sides: 10, head: HUE.green });
}
const sides = [['front', X, Z, 3], ['back', X, Z, 3], ['left', Z, X, 2], ['right', Z, X, 2]];
// Deck with joists seen from the passage.
addBox(b, -X - .75, X + .75, DECK - .1, DECK, -Z - .75, Z + .75, 0x74573f, 0, { bottom: true });
for (let i = 0; i <= 14; i++) { const x = -X + 2 * X * i / 14; addBox(b, x - .07, x + .07, DECK - .3, DECK - .1, -Z - .7, Z + .7, shade(RED, .8), 0, { bottom: true }); }
for (const z of zs) addBox(b, -X - .4, X + .4, DECK - .62, DECK - .3, z - .14, z + .14, z ? HUE.green : RED, 0, { bottom: true });
for (const [side, U, dist, bays] of sides) {
  const f = wallFrame(side, dist);
  bar(b, f, -U - .78, U + .78, DECK - .14, DECK + .06, .5, .8, RED);
  // Railing: posts, boarded panel with cut slots, round top rail.
  const L = U + .66, m = Math.round(2 * L / .92);
  for (let i = 0; i <= m; i++) { const u = -L + 2 * L * i / m; bar(b, f, u - .05, u + .05, DECK, DECK + .95, .6, .72, RED); if (i < m) { const w = 2 * L / m; bar(b, f, u + .07, u + w - .07, DECK + .1, DECK + .5, .63, .68, 0x8b4b36); panel(b, f, u + w * .3, u + w * .7, DECK + .24, DECK + .36, .69, 0x33231c); panel(b, f, u + w * .3, u + w * .7, DECK + .24, DECK + .36, .62, 0x33231c); } }
  bar(b, f, -L, L, DECK + .52, DECK + .6, .6, .72, HUE.green);
  addStrut(b, f(-L - .1, DECK + .99, .68), f(L + .1, DECK + .99, .68), .055, RED);
  // Head beams with painted ends, brackets, eave purlin.
  paintedBeam(b, f, U + .1, HEAD - .42, .36, { bays, hex: HUE.green });
  bar(b, f, -U - .3, U + .3, HEAD - .06, HEAD + .1, -.16, .22, RED);
  brackets(b, f, U, HEAD + .1, .62, { sets: bays * 2, levels: 2, reach: .26, size: .2, back: 0x6d3a2b });
  for (let i = 0; i < bays; i++) for (const s of BOTH) {
    const u = -U + 2 * U * (i + .5) / bays + s * (U / bays - .3);
    bar(b, f, u - .22, u + .22, HEAD - .72, HEAD - .42, -.05, .05, HUE.teal);
  }
}
// Ceiling beams and a warm light inside the pavilion.
for (const x of xs) addBox(b, x - .15, x + .15, HEAD - .1, HEAD + .25, -Z, Z, HUE.green, 0, { bottom: true });
addBox(b, -X, X, HEAD + .72, HEAD + .76, -Z, Z, 0x5a3427, 0, { bottom: true });
for (const x of [-3, 0, 3]) addBox(b, x - .12, x + .12, HEAD + .25, HEAD + .45, -.12, .12, 0xffdca0, GLOW, { bottom: true });
for (const s of BOTH) addBox(b, s * 1.62 - .1, s * 1.62 + .1, DECK - 1, DECK - .72, Z + .26, Z + .46, 0xffdca0, GLOW, { bottom: true });

// Plank doors: middle pair stands open, side pairs are shut.
const leaf = (f, w) => {
  const top = DECK - .72, base = G + .16;
  for (let i = 0; i < 4; i++) { panel(b, f, w * i / 4 + .012, w * (i + 1) / 4 - .012, base, top, .05, jitter(b, RED, .1)); panel(b, f, w * (i + 1) / 4 - .012, w * i / 4 + .012, base, top, -.05, jitter(b, RED, .1)); }
  for (const y of [.12, .5, .86]) { const v = base + (top - base) * y; bar(b, f, .04, w - .04, v - .07, v + .07, .05, .1, 0x4a3a30); for (let i = 0; i < 4; i++) panel(b, f, w * (i + .5) / 4 - .04, w * (i + .5) / 4 + .04, v - .04, v + .04, .108, 0x9a917f); }
  panel(b, f, 0, w, base, top, 0, shade(RED, .55));   // closed core between the planks
};
for (const [i, c] of [-1, 0, 1].entries()) {
  const lo = xs[i] + .3, hi = xs[i + 1] - .3, w = (hi - lo) / 2;
  addBox(b, lo - .1, hi + .1, DECK - .74, DECK - .6, -.1, .1, RED, 0, { bottom: true });
  addBox(b, lo - .1, hi + .1, G, G + .16, -.12, .12, 0x5d4636);
  for (const s of BOTH) {
    const hx = s < 0 ? lo : hi;
    addBox(b, hx - .06, hx + .06, G, DECK - .6, -.1, .1, shade(RED, .85));
    leaf(c ? (u, y, d) => [hx - s * u, y, d] : (u, y, d) => [hx - s * (u * .22 + d * .97), y, -u * .97], w);
  }
}
// Plaster panels close the ends beside the wall, below the deck.
for (const s of BOTH) for (const z of [-Z / 2, Z / 2]) addBox(b, s * X - .06, s * X + .06, G + .3, DECK - .62, z - 1.05, z + 1.05, HUE.plaster);
// Wooden stair up from the inner side.
for (let i = 0; i < 9; i++) addBox(b, 3.1, 4.2, G + .32 + i * .4, G + .4 + i * .4, -Z - 3.6 + i * .33, -Z - 3.25 + i * .33, 0x6d5039, 0, { bottom: true });
for (const x of [3.05, 4.25]) for (const h of [0, .95]) addStrut(b, [x, G + .2 + h, -Z - 3.7], [x, DECK + h, -Z - .55], h ? .045 : .09, RED);
// Name board without lettering.
const fr = wallFrame('front', Z);
bar(b, fr, -.95, .95, HEAD - .1, HEAD + .72, .62, .76, HUE.gold);
panel(b, fr, -.82, .82, HEAD, HEAD + .62, .77, 0x25211d);

tiledRoof(b, { X: 6.75, Z: 4.75, eave: 8.75, ridge: 11.75, gx: 4.35, zg: 2.15, lift: .7, sag: .3, pitch: .46, seg: 4, ridgeH: .62, ridgeW: .4, gable: RED, rafters: { step: .5, r: .07, hex: HUE.green, inset: 1.95, tip: HUE.white } });
await finishModel(b, id);
