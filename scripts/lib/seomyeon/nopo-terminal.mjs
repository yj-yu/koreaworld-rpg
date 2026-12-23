// Busan Central Bus Terminal, Nopo-dong (opened 20 September 2001).
// Facts: three floors; ground floor holds all departure and arrival platforms and food stalls, second floor the ticket
//   offices, third floor restaurants and offices; the front faces west to Jungang-daero.
//   https://ko.wikipedia.org/wiki/%EB%B6%80%EC%82%B0%EC%A2%85%ED%95%A9%EB%B2%84%EC%8A%A4%ED%84%B0%EB%AF%B8%EB%84%90
// Plan: OpenStreetMap outline (5,237 m2, front hall 49 x 26 m on a 78 x 51 m block), 18.5 m in the game map.
// Compared by eye with public aerial imagery (nothing stored): a flat cream hall roof over the whole street side with
//   stepped ranks of dark roof lights, a plain cream block at the south end with two slots, cars parked on the deck behind.
// Estimated: facade bays, platform set-back and doors, canopy, stairs, roof plant, colours, lit rooms.
import { createLeveled, GLASS, GLOW, ribbon, slab, tube, walls } from '../leveled-kit.mjs';
import { lettering } from '../nampo/jamo.mjs';
import { blend, hash, steps } from './common.mjs';
import { frame, lip, skin } from './frame.mjs';

const PANEL = 0xc9cac6, PANEL2 = 0xb2b6b5, STONE = 0xa7a196, GLS = 0x4c6876, STEEL = 0xa9b0b2, DARK = 0x4d5356, BLUE = 0x46708f, METAL = 0x9aa5aa, CONC = 0x99968e;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .66, metal: .08 }, emissive: [1, .92, .76] }), { b, d } = L;
  // Local z faces the street (west-north-west), x runs along it to the south.
  const F = frame(108.2), { P, V, ring, box, line } = F, pane = (k, s, m = .15) => hash(k, s, 7) < m ? [0x80959a, GLOW] : [blend(GLS, 0x8ea6b0, hash(s, k) * .6), GLASS];
  const X = 38.9, Z0 = -42.9, Z1 = 8.1, G = 5.6, F2 = 10.8, TOP = 15.6;
  // Bus level: platform slab, waiting hall set back 6 m behind it, columns at the edge.
  box(b, -X, X, -7, .15, Z0, Z1, CONC); slab(b, ring(-X, X, Z0, Z1), G, 0xb0b1ac, { down: true });
  const hall = ring(-X + 6.5, X - 6.5, Z0 + 6.5, Z1);
  walls(hall, (e, i) => { if (i === 2) return; const n = Math.round(e.len / 4), w = e.len / n; e.quad(b, 0, e.len, 3.35, G, 0, PANEL2);
    for (let k = 0; k < n; k++) { const a = k * w, c = a + w, m = a + w / 2, [h, g] = pane(k, i + 11, .5); e.quad(b, a, c, .15, 3.35, 0, h, g); e.bar(b, a - .14, a + .14, .15, G, 0, .16, PANEL); for (const u of [.32, .5, .68]) e.quad(d, a + w * u - .035, a + w * u + .035, .15, u === .5 ? 2.5 : 3.35, .05, DARK); e.quad(d, a, c, 2.5, 2.6, .05, DARK);
      // Blank bay board over each door, lit from inside, with a steel frame.
      e.bar(b, m - 1.25, m + 1.25, 3.6, 4.35, .1, .5, k % 3 ? BLUE : 0x5c7d5a); e.quad(d, m - .95, m - .35, 3.72, 4.23, .515, 0xd4d4cc); e.quad(d, m - .2, m + 1, 3.88, 4.08, .515, 0xd4d4cc); } });
  for (const [x, zs] of [[-X + .9, 7], [X - .9, 7]]) for (let k = 0; k <= zs; k++) { const z = Z0 + .9 + k * (Z1 - Z0 - 1.8) / zs; box(b, x - .4, x + .4, .1, G, z - .4, z + .4, PANEL, { top: false }); box(d, x - .43, x + .43, .15, 1.15, z - .43, z + .43, 0xb79a3c, { top: false }); }
  for (let k = 1; k < 10; k++) { const x = -X + .9 + k * (2 * X - 1.8) / 10; box(b, x - .4, x + .4, .1, G, Z0 + .5, Z0 + 1.3, PANEL, { top: false }); box(d, x - .43, x + .43, .15, 1.15, Z0 + .47, Z0 + 1.33, 0xb79a3c, { top: false }); }
  for (let k = 0; k < 9; k++) { const z = Z0 + 4 + k * 5.2; for (const x of [-X + 3.4, X - 3.4]) { box(b, x - .08, x + .08, G - .1, G - .04, z, z + 2.4, 0xe4dfcf, { bucket: GLOW, bottom: true }); if (k % 2) { box(b, x + (x < 0 ? .8 : -1.4), x + (x < 0 ? 1.4 : -.8), .15, .58, z, z + 2.6, 0x7f8c93); } } }
  // Upper floors: panel frames, long windows, a blue line between the storeys.
  walls(ring(-X, X, Z0, Z1), (e, i) => {
    const n = Math.round(e.len / 5.55), w = e.len / n, front = i === 2, hid = () => front;
    lip(b, e, -.35, e.len + .35, G - .55, G + .5, .35, PANEL, 0); e.quad(b, -.36, e.len + .36, G - .1, G + .15, .37, BLUE);
    for (let k = 0; k < n; k++) { if (hid(k)) continue; const a = k * w, c = a + w, stair = !front && (k === 1 || k === n - 2);
      if (stair) { e.bar(b, a, c, G + .5, TOP + 1.3, -.2, .5, PANEL2); for (let f = 0; f < 5; f++) { e.quad(b, a + 1.6, c - 1.6, G + 1.2 + f * 2, G + 2.6 + f * 2, .52, GLS, GLASS); } for (let y = G + 1.5; y < TOP + 1; y += 1.6) e.quad(d, a, c, y, y + .04, .512, 0x969b9a); continue; }
      e.quad(b, a, c, G + .5, G + 1.5, 0, PANEL); e.quad(b, a, c, F2 - .9, F2 + .7, 0, PANEL); e.quad(b, a, c, TOP - 1.3, TOP + 1, 0, PANEL);
      for (const [f, y0, y1] of [[0, G + 1.5, F2 - .9], [1, F2 + .7, TOP - 1.3]]) { const [h, g] = pane(k + f * 31, i, .16); e.quad(b, a, c, y0, y1, -.22, h, g); lip(d, e, a, c, y0 - .1, y0, .14, STEEL, -.22); for (const u of [.25, .5, .75]) e.quad(d, a + w * u - .045, a + w * u + .045, y0, y1, -.15, STEEL); e.quad(d, a, c, y0 + 1, y0 + 1.07, -.15, STEEL); }
      e.bar(b, a - .22, a + .22, G + .5, TOP + 1, -.22, .16, PANEL2); e.quad(d, a, c, F2 - .12, F2 - .08, .01, 0x969b9a); }
    lip(b, e, -.4, e.len + .4, TOP + .99, TOP + 1.4, .4, STEEL, -.35);
  });
  for (const x of [-X, X]) for (const z of [Z0, Z1]) box(b, x - .35, x + .35, G + .4, TOP + 1.05, z - .35, z + .35, PANEL2);
  walls(ring(-X + .35, X - .35, Z0 + .35, Z1 - .35), e => e.quad(b, 0, e.len, TOP, TOP + 1.4, 0, PANEL2)); slab(b, ring(-X, X, Z0, Z1), TOP + .02, 0x8f9492);
  // Car park on the roof deck: bay lines, parked cars, planted strips.
  const flatBox = (B, x0, x1, y0, y1, z0, z1, hex, hexTop = hex) => { const q = ring(x0, x1, z0, z1); walls(q, e => e.quad(B, 0, e.len, y0, y1, 0, hex)); slab(B, q, y1, hexTop); };
  for (const [zc, s] of [[-40.2, 1], [-29.4, -1], [-24.6, 1], [-13.6, -1], [-8.8, 1], [3.4, -1]]) for (let k = 0; k < 27; k++) {
    const x = -34 + k * 2.6; slab(d, ring(x - 1.35, x - 1.25, zc - 2.3, zc + 2.3), TOP + .05, 0xc9c9c2); if (hash(k, zc, 3) < .48 || k > 25) continue;
    const c = [0xd6d6d1, 0xc3c6c8, 0x3c4146, 0x8d9296, 0x4a5a6c, 0xcfcfca, 0x54585c, 0x7c3d38][Math.floor(hash(zc, k, 9) * 8)], z = zc + s * .2; flatBox(b, x - .9, x + .9, TOP + .3, TOP + 1.05, z - 2.1, z + 2.1, c); flatBox(d, x - .75, x + .75, TOP + 1.05, TOP + 1.5, z - 1.2, z + 1.1, 0x39434a, c);
  }
  for (const [x, z] of [[-14, -27], [18, -27], [-14, -11.2], [18, -11.2]]) { flatBox(b, x - 3, x + 3, TOP, TOP + .4, z - .5, z + .5, STONE); flatBox(b, x - 2.6, x + 2.6, TOP + .4, TOP + 1.7, z - .4, z + .4, 0x66704a, 0x74805a); }
  // Front hall: tall curtain wall under a flat cream roof, along the whole street side.
  const A = -38.5, B = 43.6, C = (A + B) / 2, ZF = 36.6, ov = .9, RY = 17.4, ry = () => RY, N = 1, CREAM = 0xd0c8b4, o0 = (B - A - 48.7) / 2;
  box(b, A, B, -7, 3.8, Z1, ZF, STONE);
  for (const x of [A, B]) { const s = Math.sign(x - C), e = line([x, Z1], [x, ZF], [s, 0]); e.quad(b, 0, e.len, 3.8, 5.2, 0, PANEL2); const n = 5, w = e.len / n; for (let k = 0; k < n; k++) { const [h, g] = pane(k, 41 + s, .2); e.quad(b, k * w, (k + 1) * w, 5.2, 9.2, -.15, h, g); e.quad(b, k * w, (k + 1) * w, 9.2, 10.2, 0, PANEL); const [h2, g2] = pane(k + 9, 41 + s, .2); e.quad(b, k * w, (k + 1) * w, 10.2, 13.2, -.15, h2, g2); e.bar(b, k * w - .2, k * w + .2, 3.8, 14.8, -.15, .2, PANEL); for (const u of [.33, .66]) e.quad(d, (k + u) * w - .05, (k + u) * w + .05, 5.2, 13.2, -.08, STEEL); } e.quad(b, 0, e.len, 13.2, ry(x), 0, PANEL); }
  { const e = line([A, ZF], [B, ZF], [0, 1]), n = 24, w = e.len / n, dir = e.p(1, 0)[0] - e.p(0, 0)[0] === (P(1, 0, 0)[0] - P(0, 0, 0)[0]) ? 1 : 1;
    for (let k = 0; k < n; k++) { const a = k * w, c = a + w, xa = A + a, xc = A + c; for (const [r, y0, y1] of [[0, 3.8, 6.8], [1, 7.6, 9.8], [2, 10, 11.9], [3, 12.1, 14]]) { const [h, g] = pane(k + r * 17, 55, r ? .2 : .55); e.quad(b, a, c, y0, y1, 0, h, g); } b.pushQuad(GLASS, e.p(a, 14.2, 0), e.p(a, ry(xa) - .4, 0), e.p(c, ry(xc) - .4, 0), e.p(c, 14.2, 0), blend(GLS, 0x7e98a4, hash(k, 3)), V(0, 0, 1)); e.quad(b, a, c, 6.8, 7.6, .05, PANEL); for (const y of [9.8, 11.9, 14]) e.quad(b, a, c, y, y + .2, .04, STEEL); if (k) e.bar(k % 2 ? d : b, a - .09, a + .09, 3.8, ry(xa) - .4, 0, .22, k % 2 ? STEEL : PANEL); e.quad(d, a + w / 2 - .03, a + w / 2 + .03, 3.8, 14, .05, STEEL); }
    for (const [s0, s1] of [[-.4, 1.2], [e.len - 1.2, e.len + .4]]) e.bar(b, s0, s1, -7, 14.4, -.5, .5, PANEL);
    // Canopy with the terminal name standing on it, doors and stairs below.
    e.bar(b, o0 + 9, e.len - o0 - 9, 6.75, 7.35, 0, 5.2, PANEL2); e.quad(b, o0 + 9, e.len - o0 - 9, 6.9, 7.2, 5.215, BLUE); for (const s of [o0 + 10.5, o0 + 24.35, e.len - o0 - 10.5]) { tube(b, [e.p(s, -2, 4.6), e.p(s, 6.8, 4.6)], .24, STEEL, { sides: 8 }); ribbon(d, [e.p(s, 7.35, 4.9), e.p(s, 10, .1)], .09, STEEL); } for (let k = 0; k < 6; k++) { const s = o0 + 11.5 + k * 4.6; b.pushQuad(GLOW, e.p(s, 6.73, 2), e.p(s + 2, 6.73, 2), e.p(s + 2, 6.73, 2.5), e.p(s, 6.73, 2.5), 0xe4dfcf, [0, -1, 0]); }
    for (const s of [16, 24.35, 32.7].map(v => v + o0)) { e.quad(b, s - 2.4, s + 2.4, 3.8, 6.5, .1, 0x80959a, GLOW); for (let k = 0; k <= 4; k++) e.bar(d, s - 2.4 + k * 1.2 - .05, s - 2.4 + k * 1.2 + .05, 3.8, 6.5, .1, .22, DARK); e.quad(d, s - 2.4, s + 2.4, 6, 6.12, .16, DARK); }
    lettering(b, '부산종합버스터미널', 1.75, (u, v) => P(C + u, 7.6 + v, ZF + 5.05), 0xd8d6cc, { weight: .15, bucket: GLOW }); lettering(d, '부산종합버스터미널', 1.75, (u, v) => P(C + u, 7.6 + v, ZF + 4.92), 0x2b4d66, { weight: .15 });
    steps(b, e, o0 + 9.5, e.len - o0 - 9.5, 3.8, 9, .4, 0xb0aaa0, 0); for (const s of [9.5, 19.9, 28.8, 39.2].map(v => v + o0)) { ribbon(b, [e.p(s, 4.75, 0), e.p(s, 3.85, 1.7)], .07, STEEL); for (const [y, o] of [[3.8, .1], [2.95, 1.65]]) ribbon(d, [e.p(s, y, o), e.p(s, y + .92, o)], .06, STEEL, { across: V(1, 0, 0) }); } }
  { const z0 = Z1 - 1.2, z1 = ZF + .9, fn = (o, zz0 = z0, zz1 = z1) => (u, t) => { const x = A - ov + (B - A + 2 * ov) * u; return P(x, ry(x) + o, zz0 + (zz1 - zz0) * t); };
    skin(b, fn(.35), N, 1, CREAM); skin(b, fn(-.25), N, 1, 0xb9bcb8, [0, -1, 0]); for (const [z, s] of [[z0, -1], [z1, 1]]) skin(b, (u, t) => { const x = A - ov + (B - A + 2 * ov) * u; return P(x, ry(x) - .35 + .8 * t, z); }, N, 1, PANEL, V(0, 0, s)); for (const x of [A - ov, B + ov]) line([x, z0], [x, z1], [Math.sign(x - C), 0]).quad(b, 0, z1 - z0, ry(x) - .35, ry(x) + .45, 0, PANEL);
    // Ranks of dark roof lights, stepping toward the street from north to south, then a plain block with two slots.
    const E = RY + .36, saw = (x0, x1, za, zb, h, n) => { const w = (x1 - x0) / n; flatBox(b, x0 - .5, x1 + .5, E - .05, E + .35, za - .5, zb + .5, 0xb9b2a0); for (let k = 0; k < n; k++) { const a = x0 + k * w, m = a + w * .62; b.pushQuad(GLASS, P(a, E + .4, za), P(m, E + h, za), P(m, E + h, zb), P(a, E + .4, zb), k % 2 ? 0x4b5552 : 0x56615d, V(-1, 1, 0)); b.pushQuad(0, P(m, E + h, za), P(a + w, E + .4, za), P(a + w, E + .4, zb), P(m, E + h, zb), 0x7d8580, V(1, 1, 0)); for (const z of [za, zb]) b.pushTri(0, P(a, E + .4, z), P(m, E + h, z), P(a + w, E + .4, z), CREAM); for (let j = 1; j < 6; j++) { const z = za + (zb - za) * j / 6; ribbon(d, [P(a, E + .46, z), P(m, E + h + .06, z)], .09, STEEL, { across: V(0, 0, 1) }); } } };
    saw(-36.2, -27.5, 11.5, 27, 1.5, 3); saw(-26.4, -18.5, 13, 31, 1.5, 3); saw(-17.4, -9.4, 15, 34.5, 1.5, 3); saw(-8.3, 9, 20.5, 35, 1.5, 6); saw(15, 27, 17, 35, 1.3, 4);
    slab(b, ring(-8, 10.4, 9.2, 19.2), E + .1, 0xa9a9a6); flatBox(b, 28.2, B + ov, E - .1, E + .9, z0 + 1, z1, CREAM); for (const [za, zb] of [[20.6, 23], [28.6, 31]]) slab(b, ring(31, 42, za, zb), E + .93, 0x4b5552);
    const back = line([A - ov, z0 + .4], [B + ov, z0 + .4], [0, -1]); for (let k = 0; k < N; k++) { const x0 = A - ov + (B - A + 2 * ov) * k / N, x1 = x0 + (B - A + 2 * ov) / N; b.pushQuad(0, P(x0, TOP - 1, z0 + .4), P(x0, ry(x0), z0 + .4), P(x1, ry(x1), z0 + .4), P(x1, TOP - 1, z0 + .4), PANEL2, V(0, 0, -1)); } }
  return L;
}
