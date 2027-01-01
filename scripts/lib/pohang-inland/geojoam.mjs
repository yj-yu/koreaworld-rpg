// Yeongsanjeon hall of Geojosa (Geojoam), Yeongcheon, National Treasure, built 1375.
// Published: 7 bays by 3, gable roof, brackets on the column heads only, five purlins, bowed columns,
// two tall middle columns in each end wall, high base of rough long stones and rubble with one plain
// stair (https://encykorea.aks.ac.kr/Article/E0042916); three storey stone pagoda 3.15 m tall on a
// two tier base in front of the hall (https://dh.aks.ac.kr/~heritage/wiki, page on that pagoda).
// Place, bearing and roof sizes of the four halls around the court: read from an aerial view (view only).
// Estimated: bay widths, heights, slatted windows, fronts of the side halls, walls and entrance pavilion.
// Local frame: x along the hall, z to the front (down the slope, north-east).
import { GLOW, createLeveled, place, at, tube, addBox, addTaperedBox, addPolyFrustum, quadUp, lerp, ringLatLon } from './shared.mjs';
import { gableEnds } from '../r8-daegu/songnim-hall.mjs';
import { C, giwaRoof, masonry, terrace, steps, outEdges, tone, body, balustrade } from './hanok.mjs';

const WOOD = 0x84705a, OLD = 0x6a5846, PLASTER = 0xcfc6b0, SLAT = 0x776450, HOLE = 0x2f2b27, STONE = 0xa9a398, EARTH = 0xb5aa92;
export const FRAME = { x: -4, z: -.5, ry: 2.185 };
const F = 1.5, Y0 = -.3, BW = 4.1, HX = BW * 3.5, ZS = [-5.1, -1.9, 1.9, 5.1], HZ = 5.1, YH = F + 3.35; // YH: column head

function hall(L) {
  const { b, d } = L;
  terrace(b, -HX - 1.5, HX + 1.5, -HZ - 1.6, HZ + 1.7, -3, F, { course: .75, len: 2.4, vary: .18, cap: 0xb0a99c, floor: 0xb3a88f, hex: STONE });
  steps(b, -1.7, 1.7, HZ + 1.7, HZ + 4.1, Y0, F - .02, 7, 0xaea89c); for (const s of [-1, 1]) addBox(b, s * 1.7, s * 2.1, Y0 - .5, Y0 + .5, HZ + 1.7, HZ + 4.2, STONE);
  const xs = Array.from({ length: 8 }, (_, i) => -HX + i * BW);
  const col = (x, z, y1, r) => { addPolyFrustum(d, { cx: x, cz: z, y0: F - .05, y1: F + .2, r0: r * 1.9, r1: r * 1.6, sides: 5, hex: 0x9a948a }); // bowed shaft
    for (const [h0, h1, r0, r1] of [[.2, 1.35, .92, 1.08], [1.35, y1 - F, 1.08, .86]]) addPolyFrustum(b, { cx: x, cz: z, y0: F + h0, y1: F + h1, r0: r * r0, r1: r * r1, sides: 5, hex: WOOD, capTop: false }); };
  for (const x of xs) for (const z of [-HZ, HZ]) col(x, z, YH, .23);
  for (const s of [-1, 1]) for (const z of [-1.9, 1.9]) col(s * HX, z, YH + 1.55, .25);
  outEdges(-HX, HX, -HZ, HZ).forEach((g, k) => {
    // Frame bars without their hidden ends: front, top and bottom only.
    const e = { ...g, bar: (q, s0, s1, y0, y1, o0, o1, hex) => { g.quad(q, s0, s1, y0, y1, o1, hex); const tall = y1 - y0 > s1 - s0;
      if (tall) for (const s of [s0, s1]) d.pushQuad(0, g.p(s, y0, o0), g.p(s, y1, o0), g.p(s, y1, o1), g.p(s, y0, o1), hex); else for (const y of [y0, y1]) (q === b && o1 > .15 ? b : d).pushQuad(0, g.p(s0, y, o0), g.p(s0, y, o1), g.p(s1, y, o1), g.p(s1, y, o0), hex, [0, y === y1 ? 1 : -1, 0]); } };
    const long = k % 2 === 0, cuts = long ? xs.map(x => x + HX) : ZS.map(z => z + HZ), n = cuts.length - 1;
    e.bar(b, -.35, e.len + .35, YH - .32, YH - .04, -.12, .12, WOOD); e.bar(b, 0, e.len, F + .02, F + .24, -.12, .13, OLD);
    for (let i = 0; i < n; i++) {
      const s0 = cuts[i] + .19, s1 = cuts[i + 1] - .19, m = (s0 + s1) / 2, top = YH - .32, o = -.05;
      if (k === 0 && i === 3) { // plank doors in the middle bay with slats above
        e.quad(b, s0, s1, F + .24, top, o, PLASTER); const w = 1.05, h = F + 2.45;
        for (const a of [-1, 1]) { e.quad(b, m + (a < 0 ? -w : 0), m + (a < 0 ? 0 : w), F + .24, h, .02, a < 0 ? OLD : tone(OLD, .94)); for (const t of [.35, .7]) e.quad(d, m + a * t - .012, m + a * t + .012, F + .24, h, .03, HOLE); e.bar(d, m + a * .1 - .03, m + a * .1 + .03, F + 1.15, F + 1.35, .02, .08, 0x3a3a3a); }
        for (const y of [.55, 1.35, 2.1]) e.bar(d, m - w, m + w, F + y, F + y + .1, .02, .06, WOOD); for (const a of [-1, 1]) e.bar(b, m + a * (w + .08) - .1, m + a * (w + .08) + .1, F + .24, top, o, .09, WOOD); e.bar(b, m - w - .2, m + w + .2, h, h + .14, o, .1, WOOD); continue;
      }
      e.quad(b, s0, s1, F + .24, top, o, PLASTER);
      const w = long ? .95 : .62, y0 = F + 1.12, y1 = F + 2.3, win = k === 0 || (k === 2 ? i % 2 === 1 : i === 1);
      e.bar(b, s0, s1, F + .95, F + 1.1, o, .05, WOOD); // middle rail
      if (!win) { e.bar(b, m - .08, m + .08, F + .24, top, o, .04, WOOD); continue; }
      e.quad(b, m - w, m + w, y0, y1, o + .02, HOLE);
      for (const a of [-1, 1]) e.bar(b, m + a * w - .07, m + a * w + .07, F + 1.1, top, o, .06, WOOD); for (const y of [y0 - .02, y1]) e.bar(b, m - w - .07, m + w + .07, y, y + .1, o, .08, WOOD);
      for (let j = 0; j < 9; j++) { const s = m - w + .07 + (j + .5) * (2 * w - .14) / 9; e.quad(j % 2 ? d : b, s - .042, s + .042, y0 + .08, y1, .02, SLAT); }
      e.quad(d, m - w, m + w, (y0 + y1) / 2 - .03, (y0 + y1) / 2 + .03, .03, SLAT); for (const a of [-1, 1]) e.bar(d, m + a * 1.45 - .05, m + a * 1.45 + .05, F + .24, F + .95, o, .035, WOOD);
    }
    // Bracket sets only above columns: block, two arms, upper block.
    if (long) for (const s of cuts) { e.bar(b, s - .24, s + .24, YH - .04, YH + .2, -.24, .26, OLD); e.bar(b, s - .6, s + .6, YH + .2, YH + .4, -.09, .1, WOOD); e.bar(b, s - .1, s + .1, YH + .02, YH + .42, .1, .78, WOOD); e.bar(d, s - .1, s + .1, YH + .42, YH + .6, .1, 1.02, WOOD); for (const a of [-.52, .52]) e.bar(d, s + a - .1, s + a + .1, YH + .4, YH + .54, -.1, .14, OLD); }
    if (long) { e.quad(b, 0, e.len, YH - .04, YH + .56, -.08, PLASTER); e.bar(b, -1.2, e.len + 1.2, YH + .54, YH + .76, -.13, .13, WOOD); e.bar(b, -1.2, e.len + 1.2, YH + .56, YH + .74, .72, .95, WOOD); }
  });
  for (const x of [-HX, HX]) b.pushQuad(0, [x, YH - .1, -HZ], [x, YH + 1.32, -HZ], [x, YH + 1.32, HZ], [x, YH - .1, HZ], PLASTER, [x, 0, 0]);
  // End walls: tie beams between the tall columns and plaster fields up to the roof.
  for (const s of [-1, 1]) { const x = s * (HX + .02); for (const [y, z] of [[YH + 1.5, 2.6], [YH + 2.75, 1.4]]) addBox(b, x - .14, x + .16 * s + .0, y - .16, y + .16, -z, z, WOOD, 0, { bottom: true }); addBox(b, x - .14, x + .16, YH + 1.66, YH + 2.6, -.16, .16, WOOD); addBox(b, x - .14, x + .16, YH + 2.9, YH + 3.7, -.14, .14, WOOD); for (const z of [-3.5, 3.5]) addBox(b, x - .12, x + .15, YH + .5, YH + .8, z - 1.6, z + 1.6, WOOD, 0, { bottom: true }); }
  giwaRoof(L, { X: HX + 1.75, Z: HZ + 2.15, y: YH + .42, h: 4.3, kind: 'matbae', lift: .16, ridgeLift: .12, wx: HX - .02, wz: HZ, flat: true, rafters: 1.2, gap: .95, soffit: OLD, rafter: WOOD, ornament: .32, ridgeH: .5, ridgeW: .42, gable: PLASTER, nu: 6 });
}

function pagoda({ b, d }, x, z) {
  const S = 0xada79b, S2 = 0x98928a; let y = Y0; const box = (w, h, hex, k = b, o = {}) => { addBox(k, x - w / 2, x + w / 2, y, y + h, z - w / 2, z + w / 2, hex, 0, o); y += h; };
  box(1.9, .12, S2); box(1.45, .3, S); box(1.6, .08, S2, b, { bottom: true }); box(1.12, .52, S); box(1.32, .09, S2, b, { bottom: true });
  for (const [w, h, e] of [[.7, .5, 1.16], [.6, .2, 1.0], [.5, .17, .86]]) {
    const y0 = y; box(w, h, S); for (const a of [-1, 1]) for (const c of [-1, 1]) addBox(d, x + a * (w / 2 - .05) - .055, x + a * (w / 2 - .05) + .055, y0, y0 + h, z + c * (w / 2 - .05) - .055, z + c * (w / 2 - .05) + .055, S2);
    for (let i = 0; i < 5; i++) { const q = w + (e - w) * .16 * (i + 1); box(q, .024, i % 2 ? S : S2, i % 2 ? d : b, { bottom: true }); }
    const h0 = e / 2, t = w * .43; addBox(b, x - h0, x + h0, y, y + .055, z - h0, z + h0, S, 0, { bottom: true, top: false }); addTaperedBox(b, x - h0, x + h0, z - h0, z + h0, x - t, x + t, z - t, z + t, y + .055, y + .055 + e * .15, S); y += .055 + e * .15;
  }
  box(.26, .1, S2); addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + .13, r0: .1, r1: .17, sides: 8, hex: S }); return y + .13;
}

const SIDES = { front: ['plaster', 'door', 'door', 'door', 'plaster'], left: 'plaster', right: 'plaster', back: 'plaster' };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 }, emissive: [1, .8, .5], seed: 6 }), { b, d } = L;
  place(L, FRAME, () => {
    hall(L); L.pagodaTop = pagoda(L, 0, 13.2);
    // Court on a stone retaining wall, open where the stair comes up from under the pavilion.
    const XA = -28, XB = 25, z0 = 6, z1 = 28.6, sa = 2.1, sb = 5.9, zs = 24;
    for (const [a, c, e, f] of [[XA, XB, z0, zs], [XA, sa, zs, z1], [sb, XB, zs, z1]]) quadUp(b, a, c, e, f, Y0, EARTH);
    outEdges(XA, XB, z0, z1).forEach((e, i) => { if (i === 2) return; for (const [s0, s1] of i ? [[0, e.len]] : [[0, sa - XA], [sb - XA, e.len]]) { e.quad(b, s0, s1, i ? -5 : -7, Y0 - .15, 0, 0x8b8579); masonry(L.d, e, { s0, s1, y0: -2.4, y1: Y0 - .15, course: 1, len: 4, o: .02, seed: 11 + i + s0, hex: 0x9c968b }); e.bar(b, s0, s1, Y0 - .15, Y0 + .02, -.5, .05, 0xb0a99c); } });
    for (const [x, n] of [[sa, 1], [sb, -1]]) b.pushQuad(0, [x, -7, zs], [x, Y0, zs], [x, Y0, z1], [x, -7, z1], 0x8f897f, [n, 0, 0]);
    steps(b, sa, sb, zs, 34, -5.2, Y0 - .02, 14, 0xaaa498);
    // Low halls closing the two ends of the court, gable roofs across the line of the main hall.
    for (const [x, z, ry, X] of [[31.2, 15.2, -Math.PI / 2, 8.6], [-35, 15.2, Math.PI / 2, 9.4]]) place(L, { x, z, ry }, () => {
      const HX2 = X - 1.4, xs = [-1, -.6, -.2, .2, .6, 1].map(k => k * HX2), zs2 = [-3.6, 0, 3.6], T = .35;
      terrace(b, -HX2 - 1, HX2 + 1, -4.6, 4.7, -4, T, { course: 1.45, len: 4.6, vary: .14, cap: 0xb0a99c, floor: 0xb3a88f, hex: STONE });
      steps(b, -1.3, 1.3, 4.7, 5.6, Y0, T, 2, 0xaea89c);
      body(L, { xs, zs: zs2, y0: T, y1: T + 2.75, r: .16, wood: WOOD, base: .16, head: .3, round: 4, lite: true, sides: SIDES });
      gableEnds(L, HX2, zs2, T + 2.75, T + 3.85, { wood: OLD, plaster: PLASTER }); // plaster between the wall plate and the gable
      giwaRoof(L, { X, Z: 5.3, y: T + 2.85, h: 3, kind: 'matbae', lift: .12, ridgeLift: .1, wx: HX2, wz: 3.6, flat: true, rafters: 1.5, gap: 1.15, soffit: OLD, rafter: WOOD, ornament: 0, ridgeH: .42, gable: PLASTER, nu: 3 });
    });
    // Entrance pavilion: open ground floor at the foot of the wall, hall above level with the court.
place(L, { x: 4, z: 29.3 }, () => {
        const px = [-6, -3.6, -1.6, 1.6, 3.6, 6], pz = [0, 3.6, 7.2], red = 0x74432f, green = 0x52695a, U = Y0 + .05, G = -6.2;
    for (const x of px) for (const z of pz) { addPolyFrustum(d, { cx: x, cz: z, y0: G - .8, y1: G + .9, r0: .36, r1: .3, sides: 5, hex: STONE }); addPolyFrustum(b, { cx: x, cz: z, y0: G - .8, y1: U - .3, r0: .2, r1: .19, sides: 4, hex: red, capTop: false }); }
    addBox(b, -6.8, 6.8, U - .3, U, -.6, 7.8, 0x8a6f52, 0, { bottom: true }); for (const z of pz) addBox(b, -6.6, 6.6, U - .58, U - .3, z - .13, z + .13, green, 0, { bottom: true });
    body(L, { xs: px, zs: pz, y0: U, y1: U + 2.7, r: .17, wood: red, base: .1, head: .3, round: 4, lite: true });
    for (const e of outEdges(-6, 6, 0, 7.2)) { e.bar(b, -.3, e.len + .3, U + 2.7, U + 2.95, -.2, .2, green); const n = Math.round(e.len / 1.3); for (let i = 0; i <= n; i++) { const s = e.len * i / n; e.bar(d, s - .14, s + .14, U + 2.95, U + 3.25, -.1, .36, i % 2 ? green : red); } e.quad(b, 0, e.len, U + 2.95, U + 3.3, -.05, 0xc9bfa8); }
    balustrade(L, [[6.6, U, -.3], [6.6, U, 7.6], [-6.6, U, 7.6], [-6.6, U, -.3]], { h: .8, gap: 1.2, wood: red });
    addBox(b, -1.3, 1.3, U + 2.35, U + 2.95, 7.36, 7.46, 0x2f2f2d); addBox(d, -1.4, 1.4, U + 2.27, U + 2.35, 7.34, 7.52, green); addBox(d, -1.4, 1.4, U + 2.95, U + 3.03, 7.34, 7.52, green); // blank name board
    for (const [x, z] of [[-3.6, 3.6], [3.6, 3.6]]) addPolyFrustum(b, { cx: x, cz: z + .5, y0: U + 2.05, y1: U + 2.4, r0: .13, r1: .16, sides: 6, hex: 0xe6d3a4, bucket: GLOW, capBot: true });
    place(L, { z: 3.6 }, () => giwaRoof(L, { X: 7.6, Z: 5.9, y: U + 3.12, h: 3.2, wx: 6, wz: 3.6, flat: true, rafters: 1.3, gap: 1, lift: .42, soffit: 0x7d5b44, rafter: green, ornament: .35, nu: 6 }));
    });
  });
  return L;
}
const p2 = (x, z) => at(FRAME, [x, z]), bx = (x0, x1, z0, z1, h) => ({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => p2(...p)), h });
export const SITE = { ring: [[-42, -8], [38, -8], [38, 26], [27, 29], [13, 38], [-5, 38], [-8, 29.5], [-42, 26]].map(p => p2(...p)),
  coll: [bx(-HX - 1.5, HX + 1.5, -6.7, 6.8, F), bx(-HX - .25, HX + .25, -HZ - .25, HZ + .25, 9.4), bx(-28, 25, 6.8, 24, Y0), bx(-28, 2.1, 24, 28.6, Y0), bx(5.9, 25, 24, 28.6, Y0), bx(-.95, .95, 12.25, 14.15, 2.85), bx(27.4, 35, 7.8, 22.6, 6), bx(-38.8, -31.2, 7, 23.4, 6)] };
