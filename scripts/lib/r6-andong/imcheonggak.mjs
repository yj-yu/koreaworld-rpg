// Imcheonggak, Andong. Published: head house of the Goseong Yi family, founded in 1519; the main house
// has the plan of the character for "use" laid on its side, on stepped terraces; the long servants'
// wing stands along the front; the pavilion Gunjajeong has a T plan with one row of rooms under a
// gable roof on the west and a hall of 2 by 2 bays under a hip and gable roof with double eaves on
// the east, a railed veranda all round and a pond beside it (Encyclopedia of Korean Culture E0034661).
// Outline and direction come from the map footprints (ODbL). Estimated: how the rows and
// yards divide inside the outline, bay counts, all heights, pond size, garden walls, colours.
import { createLeveled, addBox, addPolyFrustum, edge } from '../leveled-kit.mjs';
import { C, giwaRoof, frame, gable, stoneBase, steps, place, tone, boxPts, outEdges, body } from './hanok.mjs';
import { gyeja, fieldstone } from './temple.mjs';

export const F = { ry: .6135 };
const wood = 0x75624e, opt = { paper: 0xd2c7ab, plaster: 0xd2cabb, leaves: 2 };
const cuts = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
/** One wing: roof outline x0..x1, z0..z1, ridge along x or z. */
function wing(L, { x0, x1, z0, z1, floor, base = -3, post = 2.5, rise, n, m = 2, sides, along = 'x', over = .85, end = .75 }) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, [l, w] = along === 'x' ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0];
  place(L, { x: cx, z: cz, ry: along === 'x' ? 0 : Math.PI / 2 }, () => {
    const wx = l / 2 - end, wz = w / 2 - over;
    if (base != null) stoneBase(L, -wx - .5, wx + .5, -wz - .5, wz + .5, base, floor);
    frame(L, { xs: cuts(-wx, wx, n), zs: cuts(-wz, wz, m), y0: floor, y1: floor + post, r: .13, wood, sides, opt, head: .24, foot: false, thin: 1, slim: true });
    gable(L, { X: l / 2, Z: w / 2, y: floor + post - .12, h: rise ?? w * .3, wx, wz, nu: l > 24 ? 4 : 2, gap: 3 });
  });
}
const yard = (b, x0, x1, z0, z1, y, hex = 0xa39880) => addBox(b, x0, x1, y - 2, y, z0, z1, hex);
/** Earth and stone garden wall with a tiled cap. */
function gwall({ b, d }, p, q, y0, y1, h = 1.7) {
  const e = edge(p, q), P = (s, y, o) => { const v = e.p(s, 0, o); return [v[0], y0 + (y1 - y0) * s / e.len + y, v[2]]; };
  for (const o of [-1, 1]) {
    b.pushQuad(0, P(0, -2, o * .2), P(e.len, -2, o * .2), P(e.len, h, o * .2), P(0, h, o * .2), 0xb3a68d, [e.p(0, 0, o)[0] - p[0], 0, e.p(0, 0, o)[2] - p[1]]);
    b.pushQuad(0, P(-.1, h - .06, o * .42), P(e.len + .1, h - .06, o * .42), P(e.len + .1, h + .3, 0), P(-.1, h + .3, 0), C.tile, [0, 1, 0]);
    for (let r = 0; r < 2; r++) for (let s = .3 + (r % 2) * .35; s < e.len - .5; s += 2.4) d.pushQuad(0, P(s, .15 + r * .5, o * .215), P(s + .55, .15 + r * .5, o * .215), P(s + .5, .48 + r * .5, o * .215), P(s + .05, .5 + r * .5, o * .215), r % 2 ? 0x958b7b : 0xa39a8a);
  }
  for (const s of [0, e.len]) b.pushQuad(0, P(s, -2, -.2), P(s, -2, .2), P(s, h, .2), P(s, h, -.2), 0xb3a68d);
}
export function build() {
  const L = createLeveled({ flat: true, seed: 14, matte: { rough: .9, metal: 0 }, emissive: [1, .8, .5] });
  place(L, F, () => {
    const { b, d } = L;
    // Three rows stepping up the slope: servants' wing, middle row, main row.
    const P = 'plaster', W = 'window', D = 'door', K = 'plank', O = 'open';
    wing(L, { x0: -15.8, x1: 19.4, z0: 9.3, z1: 13.4, floor: -.9, base: -4, post: 2.35, n: 13, m: 1, sides: { front: [P, W, P, W, P, W, K, W, P, W, P, W, P], back: [D, P, D, K, D, P, 'open', K, D, P, D, K, D], left: [P], right: [P] } });
    wing(L, { x0: -13.9, x1: 15.7, z0: .1, z1: 5.1, floor: .55, post: 2.5, rise: 1.6, n: 11, m: 2, sides: { front: [W, D, D, P, D, D, W, D, D, D, D], back: [K, D, K, D, D, K, P, P, D, D, P], left: [P, W], right: [D, D] } });
    wing(L, { x0: -13.9, x1: 16.1, z0: -10.2, z1: -5.4, floor: 2.1, base: -2, post: 2.75, rise: 1.65, n: 11, m: 2, sides: { front: [D, D, O, O, O, D, D, D, O, O, D], back: [P, W, K, K, K, W, P, W, K, K, W], left: [P, W], right: [W, D] } });
    // Back wall of the open wooden halls.
    for (const [p, q] of [[-7.5, 0], [8.2, 12.5]]) { b.pushQuad(0, [p, 2.35, -7.8], [q, 2.35, -7.8], [q, 4.7, -7.8], [p, 4.7, -7.8], 0x6b5945, [0, 0, 1]); addBox(b, p, q, 2.12, 2.42, -9, -6.1, 0x8a7356); for (let x = p + .5; x < q; x += 1) d.pushQuad(0, [x - .012, 2.425, -6.12], [x + .012, 2.425, -6.12], [x + .012, 2.425, -7.8], [x - .012, 2.425, -7.8], 0x5d4c3b); }
    // Cross wings that close the yards.
    wing(L, { x0: -13.9, x1: -9.8, z0: -7.6, z1: 2.4, floor: 1.25, post: 2.55, rise: 1.3, along: 'z', n: 4, m: 1, sides: { front: [P, W, W, P], back: [D, D, D, P], left: 'none', right: 'none' } });
    wing(L, { x0: -1.9, x1: 2.1, z0: -7.6, z1: 2.4, floor: 1.25, post: 2.55, rise: 1.3, along: 'z', n: 4, m: 1, sides: { front: [P, D, D, P], back: [P, W, D, P], left: 'none', right: 'none' } });
    wing(L, { x0: 4.6, x1: 8.3, z0: -7.6, z1: 2.4, floor: 1.25, post: 2.5, rise: 1.2, along: 'z', n: 4, m: 1, sides: { front: [P, D, D, P], back: [P, W, W, P], left: 'none', right: 'none' } });
    for (const [x0, x1] of [[-13.9, -10.2], [4.8, 8.3]]) wing(L, { x0, x1, z0: 2.6, z1: 11.2, floor: -.1, post: 2.35, rise: 1.15, along: 'z', n: 3, m: 1, sides: { front: [P, W, P], back: [P, D, P], left: 'none', right: 'none' } });
    yard(b, -9.9, -1.8, -6, .9, .72); yard(b, 2, 4.8, -6, .9, .72); yard(b, 8, 15.4, -6, .9, .62); yard(b, -10.6, 5, 4.4, 10.2, -.62);
    // Steps from yard to yard.
    steps(b, -6.4, -4.2, -5.9, -4.4, .7, 2.08, 4); steps(b, 9.6, 11.6, -5.9, -4.4, .6, 2.08, 4); steps(b, -4.9, -3.1, 5, 6.2, -.65, .52, 3); steps(b, 10.4, 12.2, 5, 6.6, -.9, .52, 4);
    // Gunjajeong, after a visitor photo of its front: a plastered room block under a gable roof steps
    // forward on the west; the hall to its east is closed on the front by a lattice door and a plank
    // window in white plaster; railed veranda on short posts, stone stair, white tile ends.
    const y = 3.35, fl = y + 1.4, W2 = 0x5f4737, PL2 = 0xd8cfbd, top = fl + 2.75;
    addBox(b, 22.1, 33.6, .5, y, -15.7, -1.9, 0x8f8778); outEdges(22.1, 33.6, -15.7, -1.9).forEach((e, i) => fieldstone(i === 2 ? d : b, e, { y0: 1.5, y1: y, row: .85, seed: 31 + i, o: .02 }));
    const bx0 = 22.95, bx1 = 26.25, bz0 = -14.9, bz1 = -2.9, hx1 = 32.45, hz0 = -12.1, hz1 = -5.9;
    /** Plaster bay with a framed opening: lattice (paper) or plank leaves. */
    const wall = (e, s0, s1, kind, w = 0, h = 0, sill = 0) => {
      e.quad(b, s0, s1, fl, top - .26, -.02, PL2); e.quad(b, s0, s1, fl, fl + .16, .05, W2); if (!w) return; const m = (s0 + s1) / 2, u = fl + sill, v = u + h;
      e.quad(b, m - w / 2, m + w / 2, u, v, .02, kind === 'lattice' ? 0xc9bfa4 : tone(W2, .86)); for (const [p, q, r, t] of [[m - w / 2 - .13, m - w / 2, u - .1, v + .13], [m + w / 2, m + w / 2 + .13, u - .1, v + .13], [m - w / 2, m + w / 2, v, v + .13], [m - w / 2, m + w / 2, u - .1, u]]) e.quad(b, p, q, r, t, .07, W2);
      e.quad(b, m - .06, m + .06, u, v, .06, W2); const hip = h > 1.6 ? .6 : 0; if (hip) e.quad(b, m - w / 2, m + w / 2, u, u + hip, .03, tone(W2, .92));
      if (kind === 'lattice') { for (let i = 1; i < 12; i++) if (i !== 6) e.quad(d, m - w / 2 + w * i / 12 - .014, m - w / 2 + w * i / 12 + .014, u + hip, v, .032, W2); for (const k of [.1, .16, .47, .53, .84, .9]) e.quad(d, m - w / 2, m + w / 2, u + hip + (h - hip) * k - .014, u + hip + (h - hip) * k + .014, .036, W2); }
      else for (const k of [.08, .36, .64, .92]) e.quad(d, m - w / 2, m + w / 2, u + h * k - .05, u + h * k + .05, .045, tone(W2, 1.1));
    };
    const post = (x, z, y0 = y, r = .17) => addPolyFrustum(b, { cx: x, cz: z, y0, y1: top, r0: r, r1: r * .9, sides: 6, hex: W2, capTop: false });
    const sill = (e, s0 = -.1, s1 = e.len + .1) => { e.quad(b, s0, s1, top - .26, top, .12, W2); e.quad(b, s0, s1, fl - .3, fl, .1, W2); };
    // Room block: four bays deep, stone and clay base with a fire hole.
    const R = outEdges(bx0, bx1, bz0, bz1), bay4 = [0, 3, 6, 9]; R.forEach((e, i) => { sill(e); if (i === 0) wall(e, .15, e.len - .15, 'lattice', 1.75, 1.35, .42); else if (i === 2) wall(e, .15, e.len - .15, 'plank', 1.4, 1.1, .5); else for (const s of bay4) wall(e, s + .14, s + 2.86, s % 2 ? 'lattice' : 'plank', i === 3 || s === 0 ? 1.4 : 0, 1.2, .45); });
    for (const z of [-14.9, -11.9, -8.9, -5.9, -2.9]) for (const x of [bx0, bx1]) post(x, z);
    addBox(b, bx0 + .1, bx1 - .1, y, fl - .3, bz0 + .1, bz1 - .1, 0xa5917a);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const q = bx0 + .16 + i * .5 + (r % 2) * .12; d.pushQuad(0, [q, y + .06 + r * .25, bz1 - .085], [q + .4, y + .06 + r * .25, bz1 - .085], [q + .38, y + .27 + r * .25, bz1 - .085], [q + .03, y + .27 + r * .25, bz1 - .085], tone(r < 2 ? 0x9d9284 : 0xb09372, .9 + ((i * 3 + r) % 5) * .05), [0, 0, 1]); }
    b.pushQuad(0, [24.35, y, bz1 - .07], [24.85, y, bz1 - .07], [24.85, y + .45, bz1 - .07], [24.35, y + .45, bz1 - .07], 0x1f1b17, [0, 0, 1]);
    const eaveTiles = (hx, hz, y0, lift) => { for (let i = 0; i < Math.round(hx / .22); i++) { const u = (i + .5) / Math.round(hx / .22) * 2 - 1, v = y0 + lift * Math.abs(u) ** 3; d.pushQuad(0, [u * hx - .085, v - .1, hz + .015], [u * hx + .085, v - .1, hz + .015], [u * hx + .085, v + .07, hz + .015], [u * hx - .085, v + .07, hz + .015], 0xd5d1c6, [0, 0, 1]); } };
    place(L, { x: 24.6, z: -8.9, ry: Math.PI / 2 }, () => { gable(L, { X: 7.2, Z: 2.75, y: top - .1, h: 1.65, wx: 6, wz: 1.65, gap: 1.1 }); eaveTiles(7.1, 2.75, top - .08, 0); });
    // Boarded gable end above the front window.
    b.pushQuad(0, [bx0, top, bz1 + .03], [bx1, top, bz1 + .03], [bx1, top + .3, bz1 + .03], [bx0, top + .3, bz1 + .03], tone(W2, .95), [0, 0, 1]); b.pushTri(0, [bx0, top + .3, bz1 + .03], [bx1, top + .3, bz1 + .03], [24.6, top + 1.35, bz1 + .03], tone(W2, 1.05), [0, 0, 1]); for (let i = 1; i < 8; i++) d.pushQuad(0, [bx0 + i * .41 - .012, top, bz1 + .04], [bx0 + i * .41 + .012, top, bz1 + .04], [bx0 + i * .41 + .012, top + .3 + (1 - Math.abs(i / 4 - 1)) * 1, bz1 + .04], [bx0 + i * .41 - .012, top + .3 + (1 - Math.abs(i / 4 - 1)) * 1, bz1 + .04], 0x3f3027, [0, 0, 1]);
    // Hall.
    const H = outEdges(bx1, hx1, hz0, hz1); H.forEach((e, i) => { if (i === 3) return; sill(e); if (i === 0) { wall(e, .2, 2.95, 'lattice', 1.35, 2.05, .02); wall(e, 3.25, 6, 'plank', 1.75, 1.5, .3); } if (i === 2) for (const s of [.2, 3.25]) wall(e, s, s + 2.75, 'plank', 1.7, 1.5, .3); e.quad(b, -.1, e.len + .1, top + .16, top + .3, .1, W2); for (const s of [0, 3.1, 6.2]) { e.bar(i ? d : b, s - .09, s + .09, top - .1, top + .22, 0, .5, tone(W2, 1.05)); e.bar(d, s - .4, s + .4, top + .02, top + .17, -.07, .07, tone(W2, 1.15)); } });
    b.pushQuad(0, [bx1, fl - .02, hz0], [hx1, fl - .02, hz0], [hx1, fl - .02, hz1], [bx1, fl - .02, hz1], 0x7d6650, [0, 1, 0]);
    for (const x of [29.35, hx1]) for (const z of [hz0, -9, hz1]) if (!(x === 29.35 && z === -9)) post(x, z, y, .19);
    place(L, { x: 29.6, z: -9 }, () => { giwaRoof(L, { X: 5.2, Z: 5, y: top + .1, h: 2.75, g: .5, wx: 2.85, wz: 3.1, lift: .5, ridgeLift: .16, nu: 6, gap: .85, flat: true, rafters: .62, rafterR: .06, soffit: 0x6d5642, rafter: 0x513c2e, gable: 0x9a8568, ornament: .3, ridgeH: .34 }); eaveTiles(5.1, 5, top + .12, .5); });
    // Veranda on short posts, curved rail with a gap at the stair.
    const V = 1.05, vq = (x0, x1, z0, z1) => { addBox(b, x0, x1, fl - .2, fl - .04, z0, z1, tone(W2, 1.12), 0, { bottom: true }); };
    vq(bx0 - .75, bx1 + .75, bz1, bz1 + V); vq(bx1 + .1, hx1 + V, hz1, hz1 + V); vq(hx1, hx1 + V, hz0, hz1); vq(bx1 - .1, bx1 + .75, hz1 + V, bz1);
    for (const [x, z] of [[27.3, hz1 + .85], [30.3, hz1 + .85], [hx1 + .85, hz1 + .85], [hx1 + .85, -9], [hx1 + .85, hz0 + .15], [bx0 - .5, bz1 + .85], [bx1 + .5, bz1 + .85]]) addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: fl - .2, r0: .13, r1: .12, sides: 5, hex: W2, capTop: false });
    const rail = p => gyeja(L, p.map(([x, z]) => [x, fl - .04, z]), { h: .55, gap: 1.5, wood: tone(W2, 1.1), sides: 1 });
    rail([[bx0 - .7, bz1 + .05], [bx0 - .7, bz1 + V - .05], [bx1 + .7, bz1 + V - .05], [bx1 + .7, hz1 + V + .1]]); rail([[29, hz1 + V - .05], [hx1 + V - .05, hz1 + V - .05], [hx1 + V - .05, hz0]]);
    addBox(b, 27.2, 28.05, top - .62, top - .24, hz1 + .13, hz1 + .19, 0x24211d); for (let i = 0; i < 3; i++) for (const o of [-.06, .05]) d.pushQuad(0, [27.4 + i * .22 - .07, top - .43 + o, hz1 + .2], [27.4 + i * .22 + .07, top - .43 + o, hz1 + .2], [27.4 + i * .22 + .07, top - .39 + o, hz1 + .2], [27.4 + i * .22 - .07, top - .39 + o, hz1 + .2], 0xcfc6ae, [0, 0, 1]);
    steps(b, 27.15, 28.7, hz1 + V, -2.6, y, fl - .12, 6, 0x9f978a); for (const x of [27.05, 28.7]) { b.pushQuad(0, [x, y, -2.6], [x, y + .25, -2.6], [x, fl - .02, hz1 + V], [x, y, hz1 + V], 0x8f887c, [x < 28 ? -1 : 1, 0, 0]); addBox(d, x - .02, x + .14, y, y + .3, -2.7, -2.5, 0xa79f92); }
    steps(b, 28, 29.5, -1.9, -.1, 1.35, y, 5);
    // Square pond with a round island.
    const pw = 2.55;
    for (const [x0, x1, z0, z1] of [[34.6, 40.6, -11.9, -11.4], [34.6, 40.6, -6.3, -5.8], [34.6, 35.1, -11.4, -6.3], [40.1, 40.6, -11.4, -6.3]]) addBox(b, x0, x1, 0, pw + .35, z0, z1, 0x9b9384);
    b.pushQuad(0, [35.1, pw, -11.4], [40.1, pw, -11.4], [40.1, pw, -6.3], [35.1, pw, -6.3], 0x4b5a4c, [0, 1, 0]);
    addPolyFrustum(b, { cx: 37.6, cz: -8.85, y0: pw - .1, y1: pw + .5, r0: 1.05, r1: .9, sides: 7, hex: 0x9b9384 }); addPolyFrustum(b, { cx: 37.6, cz: -8.85, y0: pw + .5, y1: pw + .62, r0: .8, r1: .5, sides: 7, hex: 0x85855a });
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 1.35 + (i % 4) * .28, x = 37.6 + Math.cos(a) * r, z = -8.85 + Math.sin(a) * r; addPolyFrustum(d, { cx: x, cz: z, y0: pw + .02, y1: pw + .05, r0: .2, r1: .22, sides: 6, hex: 0x6f7a4f }); }
    // Garden wall round the pavilion, with a small gate beside the servants' wing.
    gwall(L, [19.4, 10.6], [21.2, 10.6], -1, -.9); gwall(L, [23.8, 10.6], [41.5, 8.6], -.6, .2); gwall(L, [41.5, 8.6], [44.5, -4], .2, 1.8); gwall(L, [44.5, -4], [44.5, -15.5], 1.8, 3);
    for (const x of [21.4, 23.6]) addBox(b, x - .13, x + .13, -3, 1.75, 10.47, 10.73, wood);
    place(L, { x: 22.5, z: 10.6 }, () => gable(L, { X: 1.9, Z: 1.15, y: 1.6, h: .62, wx: 1.1, wz: .2, gap: .7 }));
    b.pushQuad(0, [21.5, -.8, 10.6], [22.05, -.8, 9.7], [22.05, 1.5, 9.7], [21.5, 1.5, 10.6], 0x6a5745); b.pushQuad(0, [23.5, -.8, 10.6], [22.95, -.8, 9.7], [22.95, 1.5, 9.7], [23.5, 1.5, 10.6], 0x6a5745);
  });
  return L;
}
const q = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h });
export const coll = [
  q(-15.2, 18.8, 10, 12.7, 3), q(-13.3, 15.1, .8, 4.4, 4.5), q(-13.3, 15.5, -9.5, -6.1, 6), q(-13.2, -10.5, -6.1, .8, 4.8), q(-1.2, 1.4, -6.1, .8, 4.8), q(5.3, 7.6, -6.1, .8, 4.8), q(-13.2, -10.9, 4.4, 10, 3), q(5.5, 7.6, 4.4, 10, 3),
  q(-9.9, -1.2, -6.1, .9, .72), q(7.6, 15.4, -6.1, .9, .62), q(-10.9, 5.5, 4.4, 10, -.62),
  q(22.1, 33.6, -15.7, -1.9, 3.35), q(22.9, 26.3, -14.95, -2.85, 9), q(26.3, 32.5, -12.15, -5.85, 9), q(26.3, 33.5, -5.85, -4.85, 4.75), q(32.5, 33.5, -12.1, -5.85, 4.75), q(22.2, 27, -2.85, -1.85, 4.75), q(34.6, 40.6, -11.9, -5.8, 2.9),
  ...Array.from({ length: 6 }, (_, i) => q(27.15, 28.7, -4.85, -2.6 - i * .375, +(3.56 + i * .213).toFixed(2))), ...Array.from({ length: 5 }, (_, i) => q(28, 29.5, -1.9, -.1 - i * .36, +(1.75 + i * .4).toFixed(2))),
];
