// Yeongildae sea pavilion off the Pohang beach. Published at planning (Seoul Shinmun, April 2013):
// 80 m footbridge, 738 m2 viewing deck, 123 m2 traditional pavilion. Plan, angle and position of
// the 20 m by 11.5 m roof: OpenStreetMap (ODbL). Unpainted timber on pale stone shafts, black tiles with
// lime ridges, pale balustrade, arched concrete skirt under deck and bridge, heights in proportion: visitor
// photo https://tong.visitkorea.or.kr/cms/resource/79/4078979_image2_1.jpg (viewed only).
// Estimated: five by three bays, bracket and joinery detail, arch spacing, inner stair.
// Deck (27 m by 26 m, the pavilion on its sea side) and bridge length: aerial imagery (viewed only).
// y = 0 is the sea. Local frame: x along the ridge (north-east), -z toward the beach.
import { addBox, addPolyFrustum, addTaperedBox, ribbon, GLOW } from '../leveled-kit.mjs';
import { createLeveled } from './common.mjs';
import { place, at, boxPts, steps } from '../andong/hanok.mjs';
import { paljak, column, gyeja } from '../r8-eastsea/giwa.mjs';

const RED = 0x89684a, GREEN = 0x6e533d, BLUE = 0x7b5e45, CREAM = 0xa58564, WOOD = 0x94795d, STONE = 0xc4bfb3, PALE = 0xc3beb2, CONC = 0xaca799, CONC2 = 0x8d887c, LAMP = 0xffe0a8;
const RY = Math.atan2(15.2, 13), Y = 5, HX = 13.6, HN = 17, HZ = 9.4, BW = 2.3, END = -103;
const span = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => a + (c - a) * i / n);

/** Pale precast balustrade along x or z: posts with a small cap, top and foot rail, close balusters. */
function balustrade({ b, d }, x0, z0, x1, z1, y, { finial = 0 } = {}) {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 4.7)), ux = (x1 - x0) / l, uz = (z1 - z0) / l;
  const w = Math.abs(uz) * .1, q = Math.abs(ux) * .1, X = [Math.min(x0, x1), Math.max(x0, x1)], Z = [Math.min(z0, z1), Math.max(z0, z1)];
  addBox(b, X[0] - w, X[1] + w, y + .92, y + 1.06, Z[0] - q, Z[1] + q, PALE, 0, { bottom: true });
  addBox(b, X[0] - w, X[1] + w, y - .02, y + .24, Z[0] - q, Z[1] + q, PALE);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ux * l * i / n, z = z0 + uz * l * i / n;
    addBox(b, x - .15, x + .15, y - .1, y + 1.2, z - .15, z + .15, 0xcbc6ba); 
    if (finial && i % finial === 1) addPolyFrustum(d, { cx: x, cz: z, y0: y + 1.2, y1: y + 1.58, r0: .14, r1: .08, sides: 5, hex: 0xb1aca0 });
    if (i < n) { const f = t => [x0 + ux * l * (i + t) / n, 0, z0 + uz * l * (i + t) / n];
      for (let k = 1; k < 8; k++) { if (k % 2 === 0 && finial || k === 4) continue; const a = f(k / 8), v = k === 2 || k === 6 || finial && (k === 3 || k === 5); ribbon(v ? b : d, [[a[0], y + .24, a[2]], [a[0], y + .92, a[2]]], v ? .16 : .13, 0xb8b3a7, { across: [ux, 0, uz] }); } }
  }
}

/** Concrete skirt with round arches along x or z between s0 and s1, on square piers and piles. dir = side it faces. */
function arcade({ b, d }, axis, s0, s1, at, dir, n, { top, spring, t = .7, w = .95, foot = .9, back = true, low = -6 }) {
  const P = (s, y, o) => axis === 'x' ? [s, y, at + dir * o] : [at + dir * o, y, s], N = v => axis === 'x' ? [0, 0, dir * v] : [dir * v, 0, 0], A = v => axis === 'x' ? [v, 0, 0] : [0, 0, v];
  const m = (s1 - s0) / n, r = (m - w) / 2, seg = 6;
  for (let i = 0; i <= n; i++) {
    const c = s0 + m * i, a = Math.max(s0, c - w / 2), e = Math.min(s1, c + w / 2);
    b.pushQuad(0, P(a, foot, 0), P(e, foot, 0), P(e, top, 0), P(a, top, 0), CONC, N(1)); if (back) b.pushQuad(0, P(a, foot, -t), P(e, foot, -t), P(e, top, -t), P(a, top, -t), CONC2, N(-1));
    b.pushQuad(0, P(a, foot, 0), P(a, foot, -t), P(a, spring, -t), P(a, spring, 0), CONC2, A(-1)); b.pushQuad(0, P(e, foot, 0), P(e, foot, -t), P(e, spring, -t), P(e, spring, 0), CONC2, A(1));
    
    const q = P((a + e) / 2, 0, -t / 2); addPolyFrustum(b, { cx: q[0], cz: q[2], y0: low, y1: foot, r0: .34, r1: .34, sides: 4, hex: 0x8f8b80, capTop: false }); addPolyFrustum(d, { cx: q[0], cz: q[2], y0: low, y1: .35, r0: .352, r1: .35, sides: 4, hex: 0x5c5a50, capTop: false });
    if (i === n) continue;
    const o = c + w / 2 + r, k = j => { const g = Math.PI * j / seg; return [o - Math.cos(g) * r, spring + Math.sin(g) * r * .92]; };
    for (let j = 0; j < seg; j++) { const [u, y] = k(j), [v, z] = k(j + 1);
      b.pushQuad(0, P(u, y, 0), P(v, z, 0), P(v, top, 0), P(u, top, 0), CONC, N(1));
      if (j % 2 === 0) { const [x2, y2] = k(j + 2); b.pushQuad(0, P(u, y, 0), P(x2, y2, 0), P(x2, y2, -t), P(u, y, -t), 0x7f7b70, [0, -1, 0]); } }
  }
}

/** Lintel, bracket sets and wall plate over the columns. */
function frieze({ b, d }, xs, zs, y, h) {
  const hx = xs.at(-1), hz = zs.at(-1), a = y + h * .34, c = y + h * .8;
  for (const s of [-1, 1]) {
    for (const [y0, y1, t, hex] of [[y, a, .13, GREEN], [a, c, .04, CREAM], [c, y + h, .17, RED]]) {
      addBox(b, -hx, hx, y0, y1, s * hz - t, s * hz + t, hex, 0, { bottom: t > .1 }); addBox(b, s * hx - t, s * hx + t, y0, y1, -hz, hz, hex, 0, { bottom: t > .1 });
    }
    // White and red stripe on the lintel ends.
    for (const x of xs) for (const [o, w, hex] of [[.34, .05, 0xc49b69], [.44, .05, 0x6b4a31]]) for (const m of [-1, 1]) if (Math.abs(x + m * o) < hx) d.pushQuad(0, [x + m * o - w, y + .02, s * (hz + .135)], [x + m * o + w, y + .02, s * (hz + .135)], [x + m * o + w, a - .02, s * (hz + .135)], [x + m * o - w, a - .02, s * (hz + .135)], hex, [0, 0, s]);
    const set = (k, x, z, ox, oz) => { for (const [L, y0, y1, w, hex] of [[.5, a - .06, a + .2, .13, BLUE], [.85, a + .2, c, .11, RED]]) addBox(L < .6 ? d : k, x + (ox ? Math.min(0, ox * L) : -w), x + (ox ? Math.max(0, ox * L) : w), y0, y1, z + (oz ? Math.min(0, oz * L) : -w), z + (oz ? Math.max(0, oz * L) : w), hex, 0, { bottom: true }); };
    xs.forEach((x, i) => { set(b, x, s * hz, 0, s); if (i) set(d, (x + xs[i - 1]) / 2, s * hz, 0, s); });
    zs.forEach((z, i) => { set(b, s * hx, z, s, 0); if (i) set(d, s * hx, (z + zs[i - 1]) / 2, s, 0); });
  }
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: 0 }, emissive: [1, .8, .5], seed: 4 }), f = { ry: RY };
  const F = Y + .75, U = F + 3.55, T = U + 2.75, hx = 7.6, hz = 3.75, xs = span(-hx, hx, 5), zs = span(-hz, hz, 3);
  place(L, f, L => {
    const { b, d } = L;
    // Deck on round piles, boards along the shore, pale edge beam.
    addBox(b, -HX, HX, Y - .55, Y, -HN, HZ, PALE, 0, { bottom: true });
    b.pushQuad(0, [-HX + .35, Y + .012, -HN + .35], [-HX + .35, Y + .012, HZ - .35], [HX - .35, Y + .012, HZ - .35], [HX - .35, Y + .012, -HN + .35], WOOD, [0, 1, 0]);
    for (let z = -HN + 1; z < HZ - .5; z += 1.5) d.pushQuad(0, [-HX + .35, Y + .022, z], [-HX + .35, Y + .022, z + .04], [HX - .35, Y + .022, z + .04], [HX - .35, Y + .022, z], 0x6f5945, [0, 1, 0]);
    { const o = { top: Y - .5, spring: 2.5 }; arcade(L, 'x', -HX + .25, HX - .25, HZ - .25, 1, 7, o); arcade(L, 'x', -HX + .25, HX - .25, -HN + .25, -1, 7, o); arcade(L, 'z', -HN + .25, HZ - .25, HX - .25, 1, 7, o); arcade(L, 'z', -HN + .25, HZ - .25, -HX + .25, -1, 7, o); }
    for (const x of [-5, 5]) for (const z of [-9, 1]) { const q = .4; addBox(b, x - q, x + q, -6, Y - .5, z - q, z + q, CONC2); }
    // Footbridge.
    addBox(b, -BW, BW, Y - .7, Y, END, -HN, PALE, 0, { bottom: true });
    b.pushQuad(0, [-BW + .3, Y + .012, END], [-BW + .3, Y + .012, -HN + .35], [BW - .3, Y + .012, -HN + .35], [BW - .3, Y + .012, END], WOOD, [0, 1, 0]);
    for (let z = END + 1; z < -HN; z += 2) d.pushQuad(0, [-BW + .3, Y + .022, z], [-BW + .3, Y + .022, z + .05], [BW - .3, Y + .022, z + .05], [BW - .3, Y + .022, z], 0x6f5945, [0, 1, 0]);
    for (const z of [-27, -45, -63, -81]) { const o = { top: Y - .68, spring: 2.7, back: false, t: 4 }; for (const s of [1, -1]) arcade(L, 'z', z - 4.3, z + 4.3, s * 2, s, 2, { ...o, t: 1.99 }); for (const s of [-1, 1]) b.pushQuad(0, [-2, .9, z + s * 4.3], [2, .9, z + s * 4.3], [2, Y - .68, z + s * 4.3], [-2, Y - .68, z + s * 4.3], CONC, [0, 0, s]); }
    addBox(b, -BW - .5, BW + .5, -1, Y - .02, END - .8, END + 1, STONE);
    for (const s of [-1, 1]) {
      balustrade(L, s * (BW - .15), END, s * (BW - .15), -HN + .15, Y, { finial: 2 });
      balustrade(L, s * (HX - .2), -HN + .2, s * (HX - .2), HZ - .2, Y);
      balustrade(L, s * (HX - .2), -HN + .2, s * (BW - .15), -HN + .2, Y);
      // Gate posts at the beach.
      addBox(b, s * BW - .38, s * BW + .38, -.5, Y + 2.1, END - .5, END + .26, STONE); addTaperedBox(b, s * BW - .52, s * BW + .52, END - .64, END + .4, s * BW - .1, s * BW + .1, END - .22, END - .02, Y + 2.1, Y + 2.55, 0x565b61);
      // Warm line under the bridge edge.
      b.pushQuad(GLOW, [s * (BW + .01), Y - .3, END + 1], [s * (BW + .01), Y - .3, -HN], [s * (BW + .01), Y - .2, -HN], [s * (BW + .01), Y - .2, END + 1], LAMP, [s, 0, 0]);
    }
    balustrade(L, -HX + .2, HZ - .2, HX - .2, HZ - .2, Y);
    // Stone base with stairs on both long sides.
    addBox(b, -hx - 1.5, hx + 1.5, Y, F - .2, -hz - 1.45, hz + 1.45, 0xaaa499); addBox(b, -hx - 1.62, hx + 1.62, F - .2, F, -hz - 1.57, hz + 1.57, STONE);
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) d.pushQuad(0, [-8 + i * 1.45, Y, s * (hz + 1.46)], [-7.97 + i * 1.45, Y, s * (hz + 1.46)], [-7.97 + i * 1.45, F - .2, s * (hz + 1.46)], [-8 + i * 1.45, F - .2, s * (hz + 1.46)], 0x7f7a71, [0, 0, s]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = hz + 1.57, o = z + 1.4 - i * .35; addBox(s > 0 && i < 3 ? d : b, -1.7, 1.7, Y, Y + .19 * (i + 1) - .01, s > 0 ? z : -o, s > 0 ? o : -z, i % 2 ? STONE : 0xaea89c); }
    // Lower storey: round columns on base stones, no walls.
    for (const x of xs) for (const z of zs) { addBox(b, x - .29, x + .29, F, F + 1.75, z - .29, z + .29, 0xd0ccc2); column(Math.abs(x) > 7 || Math.abs(z) > 3 ? b : d, x, z, F + 1.75, U - .35, .24, RED, 6); addBox(d, x - .4, x + .4, F, F + .16, z - .4, z + .4, STONE); }
    for (const z of zs) addBox(b, -hx, hx, U - .75, U - .3, z - .13, z + .13, GREEN, 0, { bottom: true });
    for (const x of xs) addBox(b, x - .12, x + .12, U - .62, U - .3, -hz - .9, hz + .9, RED, 0, { bottom: true });
    // Upper floor with a rail all round.
    addBox(b, -hx - 1.05, hx + 1.05, U - .3, U, -hz - 1.05, hz + 1.05, WOOD, 0, { bottom: true });
    addBox(d, -hx - 1.1, hx + 1.1, U - .2, U - .06, -hz - 1.1, hz + 1.1, GREEN);
    gyeja(L, [[-hx - .95, -hz - .95], [hx + .95, -hz - .95], [hx + .95, hz + .95], [-hx - .95, hz + .95]], U, { h: 1, hex: 0xa08059, closed: true });
    // Inside stair to the upper floor.
    for (let i = 0; i < 9; i++) addBox(d, 3.2 + i * .36, 3.56 + i * .36, F + .2 + i * .36, F + .36 + i * .36, -.75, .75, WOOD, 0, { bottom: true });
    for (const s of [-1, 1]) b.pushQuad(0, [3.1, F, s * .77], [3.1, F + .42, s * .77], [6.5, U - .3, s * .77], [6.5, U - .72, s * .77], 0x7f5c3e, [0, 0, s]);
    for (const x of xs) for (const z of zs) if (Math.abs(x) > 7 || Math.abs(z) > 3) column(b, x, z, U, T + .1, .2, RED, 6);
    // Hanging frieze under the lintel and slim door frames folded open.
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { addBox(d, xs[i] + .2, xs[i + 1] - .2, T - .34, T - .28, s * hz - .04, s * hz + .04, GREEN, 0, { bottom: true }); for (let k = 1; k < 6; k++) { const x = xs[i] + (xs[i + 1] - xs[i]) * k / 6; ribbon(d, [[x, T - .3, s * hz], [x, T, s * hz]], .05, GREEN, { across: [1, 0, 0] }); } }
    frieze(L, xs, zs, T, 1.25);
    b.pushQuad(0, [-hx, T + 1.1, -hz], [hx, T + 1.1, -hz], [hx, T + 1.1, hz], [-hx, T + 1.1, hz], 0x8a6242, [0, -1, 0]);
    for (const x of xs.slice(1, -1)) addBox(b, x - .16, x + .16, T + .4, T + .85, -hz, hz, GREEN, 0, { bottom: true });
    paljak(L, { ex: 10.1, ez: 6.1, gx: 6.7, vg: .44, y0: T + .75, y1: T + 4.3, lift: .8, bx: hx + .16, bz: hz + .16, yb: T + 1.25, nu: 10, step: .92, ridgeW: .42, ridgeH: .55, gable: 0x97805f, soffit: 0x75593f, rafter: 0x8a6a4b, tip: 0xb89a72, verge: 0x6d4c33, tile: 0x34383d, rib: 0x4a4f55, lime: 0xc9c7c0 });
    // Name board, dark with a pale rim, on the beach and sea fronts.
    for (const s of [-1, 1]) { addBox(b, -1.35, 1.35, T - .12, T + .88, s * (hz + .92), s * (hz + 1), 0xc3a566, 0, { bottom: true }); addBox(b, -1.2, 1.2, T, T + .76, s * (hz + .98), s * (hz + 1.05), 0x23303a); }
    // Lamps between the lower columns and a warm line behind the upper lintel.
    for (const s of [-1, 1]) { addBox(b, -hx + .3, hx - .3, T - .14, T - .06, s * (hz - .3) - .05, s * (hz - .3) + .05, LAMP, GLOW, { bottom: true }); b.pushQuad(GLOW, [-hx - 1, U - .29, s * (hz + 1.07)], [hx + 1, U - .29, s * (hz + 1.07)], [hx + 1, U - .22, s * (hz + 1.07)], [-hx - 1, U - .22, s * (hz + 1.07)], LAMP, [0, 0, s]);
      b.pushQuad(GLOW, [s * (hx + 1.07), U - .29, -hz - 1], [s * (hx + 1.07), U - .29, hz + 1], [s * (hx + 1.07), U - .22, hz + 1], [s * (hx + 1.07), U - .22, -hz - 1], LAMP, [s, 0, 0]);
      b.pushQuad(GLOW, [-hx, T + 1.2, s * (hz + .2)], [hx, T + 1.2, s * (hz + .2)], [hx, T + 1.12, s * (hz + .5)], [-hx, T + 1.12, s * (hz + .5)], LAMP, [0, -1, 0]);
      b.pushQuad(GLOW, [s * (hx + .2), T + 1.2, -hz], [s * (hx + .2), T + 1.2, hz], [s * (hx + .5), T + 1.12, hz], [s * (hx + .5), T + 1.12, -hz], LAMP, [0, -1, 0]); }
    for (const x of [-4.56, 0]) { addBox(b, x - .22, x + .22, U - .62, U - .32, -.22, .22, LAMP, GLOW, { bottom: true }); }
  });
  L.coll = [[-HX, HX, -HN, HZ, Y, 0], [-BW, BW, END - .8, -HN, Y, 0], [-hx - 1.62, hx + 1.62, -hz - 1.57, hz + 1.57, F, Y]].map(([x0, x1, z0, z1, h]) => ({ pts: boxPts(f, x0, x1, z0, z1), h }));
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const z = hz + 1.57, o = z + 1.4 - i * .7; L.coll.push({ pts: boxPts(f, -1.7, 1.7, s > 0 ? z : -o, s > 0 ? o : -z), h: Y + .38 * (i + 1) - .1 }); }
  for (const x of xs) for (const z of zs) L.coll.push({ pts: boxPts(f, x - .25, x + .25, z - .25, z + .25), h: U - .4 });
  L.exPoly = boxPts(f, -HX - 1, HX + 1, -HN - 1, HZ + 1);
  L.top = T + 5.1;
  return L;
}
