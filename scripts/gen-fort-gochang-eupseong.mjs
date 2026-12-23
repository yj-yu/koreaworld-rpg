// Gochang Eupseong (Moyangseong): the whole ring of wall, about 1.6 km round, with
// the north gate Gongbungnu at the pivot, the east and west gates Deungyangnu and
// Jinseoru, their three half-round outer walls and three square bastions. The line of
// the wall and the way each outer wall opens were taken by eye from aerial photographs.
// The Encyclopedia of Korean Culture gives walls 4 to 6 m high, random
// rubble with smaller stones towards the top and small wedges in the gaps, a
// gate pavilion raised on base stones instead of an arch, and an outer wall
// at the gate. Korean Wikipedia adds two storeys, field stone bases in front,
// granite pillars at the rear, and battlements with loopholes. Bays, pavilion size,
// colours and the build of the east and west gates are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, brackets, finishModel, jitter, paintedBeam, panel, paving, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1453), id = 'fort-gochang-eupseong';
const G = 1.5, STONE = 0x958e80, RED = 0x7a3a2b, GRASS = 0x757050, EARTH = 0x9b8b70;
const rnd = (a, c) => a + (c - a) * b.rng();

// Random rubble on a surface at(u, y) with length len. Stones shrink upwards.
const rubble = (len, y0, y1, at, big = 1) => {
  big *= 1.7;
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
        } else if (b.rng() < .12) {   // one knocked-off corner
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
  const n = 6;
  for (let i = 0; i < n; i++) {
    const x0 = s * (WX + len * i / n), x1 = s * (WX + len * (i + 1) / n);
    addQuad(b, [x0, TOP, zo - .7], [x1, TOP, zo - .7], [x1, TOP, zi], [x0, TOP, zi], jitter(b, i % 3 ? EARTH : 0x8c8060, .07));
for (let k = 0; k < 4; k++) {   // uneven turf
      const at = (x, i, k) => [x, TOP - (TOP - G) * k / 4 + (k % 4 && i % n ? Math.sin(i * 2.1 + k * 3.7 + s) * .13 : 0), zi - 3.1 * k / 4 - (k % 4 && i % n ? Math.sin(i * 1.3 + k) * .1 : 0)];
      addQuad(b, at(x0, i, k), at(x1, i + 1, k), at(x1, i + 1, k + 1), at(x0, i, k + 1), jitter(b, k > 1 ? GRASS : 0x7c7654, .12));
    }
  }
  for (let u = 0; u < len;) { const w = Math.min(len - u, rnd(1.3, 2.4)), v = u + w, p = s * (WX + u + .02), q = s * (WX + v - .02); addBox(b, Math.min(p, q), Math.max(p, q), TOP - .1, TOP + rnd(.06, .13), zo - .85, zo - .1, jitter(b, STONE, .14)); u = v; }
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
const cz = 3.6, RO = 13.2, TH = 3.9, RI = RO - TH, H = 4.35, a0 = PI, a1 = PI * .235;
const arc = (r, dir) => (u, y, d) => { const a = dir > 0 ? a0 - u / r : a1 + u / r, q = r + dir * (d - (y - G) * .05); return [Math.cos(a) * q, y, cz + Math.sin(a) * q]; };
rubble(RO * (a0 - a1), G - .5, H, arc(RO, 1), 1.02);
rubble(RI * (a0 - a1), G - .5, H, arc(RI, -1), 1.12);
const tip = (r, y) => [Math.cos(a1) * r, y, cz + Math.sin(a1) * r];
rubble(TH - .3, G - .5, H, (u, y, d) => { const p = tip(RO - .15 - u, y); return [p[0] + Math.sin(a1) * d, y, p[2] - Math.cos(a1) * d]; }, 1.2);
const N = 13;
for (let i = 0; i < N; i++) {
  const q = (k, r, y) => { const a = a0 + (a1 - a0) * k / N; return [Math.cos(a) * r, y, cz + Math.sin(a) * r]; };
  addQuad(b, q(i, RO - .75, H), q(i + 1, RO - .75, H), q(i + 1, RI + .7, H), q(i, RI + .7, H), jitter(b, i % 4 ? EARTH : 0x86805c, .08));
  const y = H + rnd(.05, .11), t = jitter(b, STONE, .14), k = i + .985, r0 = RI + .8, r1 = RI + .12;
  addQuad(b, q(i, r0, y), q(k, r0, y), q(k, r1, y), q(i, r1, y), t);
  addQuad(b, q(i, r0, H - .1), q(k, r0, H - .1), q(k, r0, y), q(i, r0, y), shade(t, .9));
  addQuad(b, q(k, r1, H - .1), q(i, r1, H - .1), q(i, r1, y), q(k, r1, y), shade(t, .85));
}
// Battlements of the outer wall: merlons with one loophole each and a slab cap.
const M = 9, step = (a0 - a1) / M, PH = 1.05;
for (let i = 0; i < M; i++) {
  const g = .19 / RO, b0 = a0 - i * step - g, b1 = a0 - (i + 1) * step + g, ro = RO - .3, ri = RO - .92, L = (b0 - b1) * ro;
  const p = (u, y, r) => { const a = b0 - u / ro; return [Math.cos(a) * r, y, cz + Math.sin(a) * r]; };
  const c = L / 2, cuts = [[0, c - .16], [c + .16, L]];
  for (const [u0, u1] of cuts) for (let j = 0; j < 2; j++) for (let k = 0; k < 1; k++) {
    const v0 = u0, v1 = u1, y = H - .02 + j * PH / 2, top = y + PH / 2 - .03;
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
paving(b, -2, 2, zo + 1.2, zo + 9.4, G + .05, { size: 1.9, hex: 0x8f877a });
paving(b, -5.2, 5.2, zi - 1.2, zo + 1.2, G + .09, { size: 1.7, hex: 0x968e81 });

// Gate pavilion: doors on the middle row.
const xs = [-X, -1.62, 1.62, X], zs = [-Z, 0, Z], DECK = 5.35, HEAD = 8.15;
for (const x of xs) for (const z of zs) {
  const stone = z < 0 ? 1.45 : .3;   // tall granite pillars at the rear, low field stones in front
  addPolyFrustum(b, { cx: x, cz: z, y0: G - .3, y1: G + .24, r0: .52, r1: .46, sides: 5, capTop: false, hex: shade(HUE.granite, .85) });
  addPolyFrustum(b, { cx: x, cz: z, y0: G + .2, y1: G + stone, r0: .36, r1: .3, sides: 5, hex: HUE.granite });
  addPolyFrustum(b, { cx: x, cz: z, y0: G + stone, y1: DECK, r0: .25, r1: .24, sides: 8, hex: RED, capTop: false });
  if (z || Math.abs(x) > 2) { addPolyFrustum(b, { cx: x, cz: z, y0: DECK, y1: HEAD - .5, r0: .21, r1: .2, sides: 8, hex: RED, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: HEAD - .5, y1: HEAD, r0: .2, r1: .19, sides: 8, hex: HUE.green, capTop: false }); }
}
const sides = [['front', X, Z, 3], ['back', X, Z, 3], ['left', Z, X, 2], ['right', Z, X, 2]];
// Deck with joists seen from the passage.
addBox(b, -X - .75, X + .75, DECK - .1, DECK, -Z - .75, Z + .75, 0x74573f, 0, { bottom: true });
for (let i = 0; i <= 8; i++) { const x = -X + 2 * X * i / 8; addBox(b, x - .07, x + .07, DECK - .3, DECK - .1, -Z - .7, Z + .7, shade(RED, .8), 0, { bottom: true }); }
for (const z of zs) addBox(b, -X - .4, X + .4, DECK - .62, DECK - .3, z - .14, z + .14, z ? HUE.green : RED, 0, { bottom: true });
for (const [side, U, dist, bays] of sides) {
  const f = wallFrame(side, dist);
  bar(b, f, -U - .78, U + .78, DECK - .14, DECK + .06, .5, .8, RED);
  // Railing: posts, boarded panel with cut slots, round top rail.
  const L = U + .66, m = Math.round(2 * L / 1.9);
  for (let i = 0; i <= m; i++) { const u = -L + 2 * L * i / m; bar(b, f, u - .05, u + .05, DECK, DECK + .95, .6, .72, RED); if (i < m) { const w = 2 * L / m; bar(b, f, u + .07, u + w - .07, DECK + .1, DECK + .5, .63, .68, 0x8b4b36); panel(b, f, u + w * .3, u + w * .7, DECK + .24, DECK + .36, .715, 0x33231c); panel(b, f, u + w * .3, u + w * .7, DECK + .24, DECK + .36, .6, 0x33231c); } }
  bar(b, f, -L, L, DECK + .52, DECK + .6, .6, .72, HUE.green);
  addStrut(b, f(-L - .1, DECK + .99, .68), f(L + .1, DECK + .99, .68), .055, RED);
  // Head beams with painted ends, brackets, eave purlin.
  paintedBeam(b, f, U + .1, HEAD - .42, .36, { bays, hex: HUE.green });
  bar(b, f, -U - .3, U + .3, HEAD - .06, HEAD + .1, -.16, .22, RED);
  brackets(b, f, U, HEAD + .1, .62, { sets: bays, levels: 2, reach: .26, size: .2, back: 0x6d3a2b });
  for (let i = 0; i < bays; i++) for (const s of BOTH) {
    const u = -U + 2 * U * (i + .5) / bays + s * (U / bays - .3);
    panel(b, f, u - .22, u + .22, HEAD - .72, HEAD - .42, .05, HUE.teal);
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
  for (const y of [.16, .8]) { const v = base + (top - base) * y; bar(b, f, .04, w - .04, v - .07, v + .07, .05, .1, 0x4a3a30); }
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
const fr = wallFrame('front', Z);
bar(b, fr, -.95, .95, HEAD - .1, HEAD + .72, .62, .76, HUE.gold);
panel(b, fr, -.82, .82, HEAD, HEAD + .62, .79, 0x25211d);
signText(b, fr, '공북루', 0, HEAD + .14, .36, { d: .82, hex: 0xcfc4a6, gap: .22 });

tiledRoof(b, { X: 6.75, Z: 4.75, eave: 8.75, ridge: 11.75, gx: 4.35, zg: 2.15, lift: .7, sag: .3, pitch: 1.1, seg: 2, rollR: .14, ridgeH: .62, ridgeW: .4, gable: RED, rafters: { step: 1.6, r: .1, hex: HUE.green, inset: 1.95, tip: HUE.white } });

// The ring. Each row: x, z, then the ground 2.2 m outside, on the line and 4.6 m inside,
// metres above the pivot; clockwise from the east end of the gate wall to its west end.
const RING = [
  [-21.5, 0, .2, .6, 1.5], [-36.3, -2.6, 1.7, 2.3, 3.4], [-58.5, -14.4, 6.2, 6.6, 7.6], [-74.9, -34.9, 12.7, 13, 13.6], [-83, -47.1, 14.7, 15.1, 15.7],
  [-91, -59.4, 15.9, 16.3, 17], [-98, -74.2, 17.1, 17.4, 18], [-105, -89, 17.8, 18, 18], [-113.8, -107.4, 17.5, 17.7, 18.1], [-122.5, -125.8, 17.8, 18.3, 19.2],
  [-128.1, -142.4, 18.2, 18.8, 19.7], [-133.6, -159, 19, 19.7, 20.7], [-135.5, -177.3, 21.2, 21.7, 22.6], [-137.4, -195.7, 22.6, 23.2, 24], [-126.6, -217.4, 24.1, 24.5, 25.3],
  [-120.5, -242.1, 24, 24.4, 25.2], [-120.8, -256.4, 23.2, 23.6, 24.6], [-121.2, -270.8, 22.7, 23.2, 24.2], [-120.1, -283.2, 23.6, 24.1, 25], [-122.3, -293.6, 24.9, 25.4, 26.3],
  [-127.5, -310.6, 29.1, 29.5, 30.3], [-132.7, -327.6, 33.6, 33.9, 34.8], [-142.6, -347.1, 37.3, 37.7, 38.4], [-152.5, -366.5, 37.1, 37.4, 38.1], [-130, -381.5, 38.5, 38.9, 39.8],
  [-112.6, -394.1, 39.3, 39.8, 40.7], [-89.6, -401.6, 39.8, 40.3, 41.3], [-69.7, -404.6, 40.8, 41.1, 41.8], [-53.1, -420.6, 40, 40.3, 41], [-37.2, -440, 39.3, 39.6, 40.4],
  [-18.5, -456.4, 40.7, 41.1, 41.7], [5.7, -468.5, 44.5, 44.6, 44.9], [32.6, -472.9, 43.4, 43.7, 44.2], [55, -465.9, 42.9, 43.2, 43.9], [71.9, -455.3, 44.4, 44.6, 45.1],
  [88.9, -444.6, 45.5, 45.7, 46.2], [108.7, -433.8, 47.1, 47.4, 47.9], [128.6, -423.1, 50.4, 50.6, 51.1], [145.9, -417.6, 54.1, 54.4, 54.7], [163.3, -412.1, 57.7, 58, 58.7],
  [188.9, -410, 61, 61.6, 62.4], [203.8, -412.2, 60.8, 61.2, 62.1], [218.7, -414.3, 60.4, 60.7, 61.3], [229.6, -399, 60.9, 61.2, 61.9], [240.4, -383.7, 59.6, 60, 60.6],
  [247.7, -367.5, 58, 58.3, 58.8], [254.9, -351.3, 56.3, 56.4, 56.8], [262.6, -331.2, 53.8, 53.9, 54.1], [270.3, -311.1, 50.2, 50.5, 51.1], [276.3, -293.1, 46.9, 47.3, 48.4],
  [282.4, -275.1, 44.4, 44.9, 46], [288.5, -257.1, 41.8, 42.4, 43.6], [293.6, -240.7, 39, 39.6, 41], [298.7, -224.3, 36.6, 37.2, 38.4], [303.8, -207.9, 34.6, 35, 35.9],
  [310.5, -189.9, 30.9, 31.2, 31.9], [317.2, -172, 25.6, 26.1, 27.1], [306.9, -156.4, 23.4, 24, 25.2], [296.5, -140.7, 20.7, 21.2, 22.2], [285.4, -127.1, 18.7, 19.2, 20.1],
  [274.2, -113.5, 17.3, 17.6, 18.4], [259.8, -100.8, 16.7, 17, 17.7], [243.8, -85.7, 16.1, 16.5, 17.3], [229.6, -71.1, 15.6, 16.1, 17], [215.4, -56.5, 14.4, 14.8, 15.6],
  [203.4, -44.4, 13.4, 13.8, 14.6], [191.5, -32.4, 12.4, 12.9, 13.9], [179.5, -20.3, 12.5, 13.1, 14.3], [162.2, -7.8, 13.8, 14.4, 15.5], [139.3, 2.2, 14.9, 15.5, 16.6],
  [121.3, 3.2, 15.1, 15.6, 16.6], [103.3, 4.1, 12.4, 13, 13.9], [82.5, 3.8, 7, 7.4, 8.3], [61.7, 3.5, 2.3, 2.7, 3.4], [41.6, 1.8, .2, .5, 1],
  [21.5, 0, -.7, -.5, -.1],
];
const BASTIONS = [[-91.0, -59.4], [-152.5, -366.5], [139.3, 2.2]], mix = (a, c, t) => a + (c - a) * t;
const GATES = [[-116.8, -282.4, 24.7, 4.976, -1, 10.6, 4.9, '등양루'], [258.8, -100.7, 17.1, .788, 1, 11.6, 5.8, '진서루']];
{
  const last = RING.length - 1, top = RING.map((q, i) => i === 0 || i === last ? TOP : G + (RING[Math.max(0, i - 1)][3] + 2 * q[3] + RING[Math.min(last, i + 1)][3]) / 4 + 3.8);
  // Mitred offset of the line: d metres outwards.
  const off = (i, d) => { const p = RING[Math.max(0, i - 1)], q = RING[Math.min(last, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [RING[i][0] + (q[1] - p[1]) / l * d, RING[i][1] - (q[0] - p[0]) / l * d]; };
  for (let i = 0; i < last; i++) {
    // Leave a gap where a gate stands.
    let s0 = 0, s1 = 1; const pieces = [];
    for (const [gx, gz] of GATES) { const [ax, az] = RING[i], dx = RING[i + 1][0] - ax, dz = RING[i + 1][1] - az, l = Math.hypot(dx, dz), t = ((gx - ax) * dx + (gz - az) * dz) / l / l, w = Math.hypot(gx - ax - t * dx, gz - az - t * dz); if (w > 5) continue; const a = t - 5.3 / l, c = t + 5.3 / l; if (c <= 0 || a >= 1) continue; if (a > 0) pieces.push([0, a]); s0 = c; }
    if (s0 < 1) pieces.push([s0, s1]);
    for (const [ta, tc] of pieces) {
      if (tc - ta < .02) continue;
      const at = (t, d, y) => { const p = off(i, d), q = off(i + 1, d); return [mix(p[0], q[0], t), y, mix(p[1], q[1], t)]; }, T = t => mix(top[i], top[i + 1], t), base = (t, k) => G + mix(RING[i][k], RING[i + 1][k], t);
      const lo = t => Math.max(0, Math.min(base(t, 2), base(t, 3)) - 1), n = Math.max(1, Math.round((tc - ta) * 3));
      for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) {   // coarse stone face, darker below
        const e = j ? 0 : (k % 2 ? .3 : -.3) * (tc - ta) / n, a = ta + (tc - ta) * k / n + (k ? e : 0), c = ta + (tc - ta) * (k + 1) / n + (k < n - 1 ? -e : 0), y = (t, f) => mix(lo(t), T(t), f), f0 = j * .52, f1 = j ? 1 : .52, d = f => 2.1 - f * .25;
        addQuad(b, at(c, d(f0), y(c, f0)), at(a, d(f0), y(a, f0)), at(a, d(f1), y(a, f1)), at(c, d(f1), y(c, f1)), jitter(b, j ? STONE : 0x877f70, .13));
      }
      const strip = (d0, y0, d1, y1, hex) => addQuad(b, at(tc, d0, y0(tc)), at(ta, d0, y0(ta)), at(ta, d1, y1(ta)), at(tc, d1, y1(tc)), jitter(b, hex, .06));
      strip(1.85, T, 1.05, t => T(t) + .04, 0xa39c8d);          // coping stones
      strip(1.05, t => T(t) + .04, -1.6, T, 0xb3a78e);          // trodden path on the wall
      strip(-1.6, T, -4.6, t => Math.min(T(t), base(t, 4) - .35), GRASS);   // turf bank inside
    }
  }
  // Square bastions standing out from the wall.
  for (const i of RING.map((_, k) => k).filter(k => BASTIONS.some(([x, z]) => Math.hypot(RING[k][0] - x, RING[k][1] - z) < 6))) {
    const o = off(i, 1), p = off(i, 7.4), l = Math.hypot(p[0] - o[0], p[1] - o[1]), nx = (p[0] - o[0]) / l, nz = (p[1] - o[1]) / l, y1 = top[i] + .1, y0 = Math.max(0, G + RING[i][2] - 4), at = (u, y, d) => [RING[i][0] + nx * d - nz * u, y, RING[i][1] + nz * d + nx * u];
    const side = (u0, d0, u1, d1) => { const m = Math.round(Math.hypot(u1 - u0, d1 - d0) / 2.4); for (let j = 0; j < 3; j++) for (let k = 0; k < m; k++) { const q = (t, f) => at(mix(u0, u1, t) * (1.05 - f * .05), mix(y0, y1, f), mix(d0, d1, t)); addQuad(b, q(k / m, j / 3), q((k + 1) / m, j / 3), q((k + 1) / m, (j + 1) / 3), q(k / m, (j + 1) / 3), jitter(b, STONE, .13)); } };
    side(4, 1, 4, 8.6); side(4, 8.6, -4, 8.6); side(-4, 8.6, -4, 1); side(4, .2, -4, .2);
    addQuad(b, at(4, y1, .2), at(4, y1, 8.6), at(-4, y1, 8.6), at(-4, y1, .2), 0xb3a78e);
  }
}

// East and west gates: a passage between two stone blocks, an open pavilion above
// and a half-round outer wall that opens on side k.
for (const [tx, tz, rise, yaw, k, RO, RI, name] of GATES) {
  const ca = Math.cos(yaw), sa = Math.sin(yaw), turn = p => [tx + p[0] * ca + p[2] * sa, p[1] + G + rise, tz - p[0] * sa + p[2] * ca], { pushTri, pushQuad } = b; let inner = false;
  b.pushQuad = (m, p, q, r, s, hex) => { inner = true; const v = pushQuad(m, turn(p), turn(q), turn(r), turn(s), hex); inner = false; return v; };
  b.pushTri = (m, p, q, r, hex) => inner ? pushTri(m, p, q, r, hex) : pushTri(m, turn(p), turn(q), turn(r), hex);
  const W = 3.8, D = 4.05, E = 6.55, U = 4.1, V = 2.3;
  const face = (f, len, y0, y1, rows, step) => { const n = Math.max(1, Math.round(len / step)); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const y = h => mix(y0, y1, h / rows); addQuad(b, f(len * i / n, y(j)), f(len * (i + 1) / n, y(j)), f(len * (i + 1) / n, y(j + 1)), f(len * i / n, y(j + 1)), jitter(b, j ? STONE : 0x877f70, .14)); } };
  for (const s of BOTH) {
    const x0 = s > 0 ? 1.7 : -6, x1 = s > 0 ? 6 : -1.7;
    face((u, y) => [x0 + u, y, 2.1], 4.3, -1.6, W, 3, 1.5); face((u, y) => [x1 - u, y, -2.4], 4.3, -1, W, 2, 2.2); face((u, y) => s > 0 ? [1.7, y, -2.4 + u] : [-1.7, y, 2.1 - u], 4.5, -1, W, 3, 1.5);
    addQuad(b, [x0, W, 2.1], [x1, W, 2.1], [x1, W, -2.4], [x0, W, -2.4], 0xb3a78e);
    // Plank doors stand open in the passage.
    addBox(b, s > 0 ? 1.5 : -1.62, s > 0 ? 1.62 : -1.5, .15, W - .4, -1.7, -.1, RED);
  }
  addQuad(b, [-1.7, .08, 2.6], [1.7, .08, 2.6], [1.7, .08, -3], [-1.7, .08, -3], 0x968e81);
  // Pavilion.
  addBox(b, -U - .6, U + .6, D - .28, D, -V - .6, V + .6, 0x74573f, 0, { bottom: true });
  for (const x of [-U, -1.5, 1.5, U]) for (const z of [-V, V]) { addPolyFrustum(b, { cx: x, cz: z, y0: Math.abs(x) < 2 ? 0 : W - .1, y1: D - .2, r0: .27, r1: .25, sides: 5, hex: RED, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: D, y1: E, r0: .19, r1: .17, sides: 5, hex: RED, capTop: false }); }
  for (const [side, L, dist] of [['front', U, V], ['back', U, V], ['left', V, U], ['right', V, U]]) {
    const f = wallFrame(side, dist);
    bar(b, f, -L - .55, L + .55, D + .72, D + .84, .44, .56, RED); panel(b, f, -L - .55, L + .55, D + .05, D + .42, .52, 0x8b4b36); panel(b, f, L + .55, -L - .55, D + .05, D + .42, .46, 0x8b4b36);
    const m = side === 'front' || side === 'back' ? 5 : 3; for (let i = 0; i <= m; i++) { const u = -L - .5 + (2 * L + 1) * i / m; panel(b, f, u - .05, u + .05, D, D + .8, .57, RED); }
    bar(b, f, -L - .3, L + .3, E - .36, E, -.13, .14, HUE.green); panel(b, f, -L, L, E + .12, E + .62, 0, 0x6d3a2b);
    for (const u of side === 'front' || side === 'back' ? [-U, -1.5, 1.5, U] : []) bar(b, f, u - .11, u + .11, E + .1, E + .5, 0, .72, HUE.green);
  }
  const f = wallFrame('front', V); panel(b, f, -.95, .95, E - .02, E + .6, .76, 0x25211d); signText(b, f, name, 0, E + .12, .34, { d: .79, hex: 0xcfc4a6, gap: .2 });
  tiledRoof(b, { X: 6.4, Z: 4.5, eave: E + .55, ridge: E + 3.2, gx: 4.1, zg: 2, lift: .65, sag: .3, pitch: 2, seg: 1, rollR: .16, ridgeH: .55, ridgeW: .38, gable: RED, lime: false });
  // Outer wall: from the wall on side -k round to the opening.
  const zc = 5.2, a0 = k > 0 ? Math.PI * 1.06 : -Math.PI * .06, a1 = k > 0 ? Math.PI * .1 : Math.PI * .9, H = W - .1, n = 10, P = (i, r, y) => { const a = mix(a0, a1, i / n); return [Math.cos(a) * r, y, zc + Math.sin(a) * r]; }, q = (u, v, w, x, hex) => k > 0 ? addQuad(b, u, v, w, x, hex) : addQuad(b, v, u, x, w, hex);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) { const y = h => mix(-6, H, h / 3), r = h => RO + .35 - h * .12; q(P(i, r(j), y(j)), P(i + 1, r(j), y(j)), P(i + 1, r(j + 1), y(j + 1)), P(i, r(j + 1), y(j + 1)), jitter(b, j ? STONE : 0x877f70, .13)); }
    for (let j = 0; j < 2; j++) { const y = h => mix(-2.5, H, h / 2); q(P(i + 1, RI, y(j)), P(i, RI, y(j)), P(i, RI, y(j + 1)), P(i + 1, RI, y(j + 1)), jitter(b, STONE, .13)); }
    q(P(i, RO, H), P(i + 1, RO, H), P(i + 1, RI, H), P(i, RI, H), jitter(b, k > 0 ? 0x7f7a58 : 0xb3a78e, .06));
    const g = i + .1, h = i + .9, y = H + .95; q(P(g, RO - .08, H), P(h, RO - .08, H), P(h, RO - .08, y), P(g, RO - .08, y), jitter(b, STONE, .12)); q(P(h, RO - .7, H), P(g, RO - .7, H), P(g, RO - .7, y), P(h, RO - .7, y), jitter(b, STONE, .12)); q(P(g, RO - .08, y), P(h, RO - .08, y), P(h, RO - .7, y), P(g, RO - .7, y), 0x87827a);
  }
  for (let j = 0; j < 3; j++) { const y = h => mix(-6, H, h / 3); q(P(n, RO + .2, y(j)), P(n, RI, y(j)), P(n, RI, y(j + 1)), P(n, RO, y(j + 1)), jitter(b, STONE, .12)); }
  Object.assign(b, { pushTri, pushQuad });
}
await finishModel(b, id, { quantum: .015, fine: 1 });
