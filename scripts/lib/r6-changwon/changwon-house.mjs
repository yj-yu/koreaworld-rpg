// Changwon House, 59 Sarim-ro 16beon-gil, Uichang-gu, Changwon: old house of the Sunheung An family.
// Published (seoul.co.kr 2016-02-22, news 20160222012001): about 10,208 m2, restored 1984 to 1986; raised gate
// with the name board, inner gate range, then the men's hall Seongtoeheon (four bays by one and a half) and the
// women's house (six bays by one and a half) one behind the other; farm tool hall, folk education hall, an
// animal driven stone mill, and an octagonal pavilion of two storeys on the rear rise that looks over it all.
// Places, turns and lengths of the halls follow the aerial view; the front gate, the seven bay long hall, the red three bay
// pavilion Toeunjeong with its deck and the octagonal pavilion follow visitor photos listed at
// https://info.koreacharts.com/tour/130318/contents.html (all only looked at). Estimated: heights, which range is the long hall
// of the photo, gate and wall line at the front, the spot of the octagonal pavilion.
// Frame: x east, z south; y = 0 at 33.4 m.
import { createLeveled, addBox, addPolyFrustum, addOctagonalRoof, lathe, GLOW } from '../leveled-kit.mjs';
import { C, place, tone } from './timber.mjs';
import { tileWall, wing, room, board, heights } from './parts.mjs';
import { steps as flight } from './modern.mjs';
import { shed } from './light.mjs';
import { jars } from './gate.mjs';
import { frontGate, longHall } from '../r8-coast/changwon-house-parts.mjs';

export const ground = heights(-50, -50, 10, [
  [-1.1, -.6, -.4, -.3, .4, .6, .8, 1.4, 1.7, 1.6, 1.6], [-1.1, -.4, -.3, -.1, .5, 1, 1.3, 1.6, 1.8, 1.6, 1.1], [-1.2, -.6, -.4, -.2, .5, 1.3, 1.8, 1.7, 1.5, 1.3, .8], [-2, -1.3, -.7, -.1, .5, 1.2, 1.7, 1.8, 1.2, .8, .6],
  [-3.4, -2.7, -1.6, -.6, .1, .7, 1.3, 1.4, .7, .1, .1], [-4.2, -3.6, -2.5, -1.4, -.7, 0, .5, .4, -.2, -.5, -.5], [-4.1, -3.6, -2.8, -2.1, -1.4, -.6, -.3, -.9, -1.2, -1.1, -1.2], [-4.4, -3.4, -2.8, -2.2, -1.6, -1, -.9, -1.3, -1.6, -1.9, -2],
  [-5, -3.8, -2.9, -2.1, -1.6, -1.5, -1.4, -1.4, -1.9, -2.4, -2.4], [-5.2, -4.4, -3.2, -2.2, -2.1, -2.2, -2.2, -2.1, -2.3, -2.4, -2.5], [-5.2, -4.3, -3.1, -2.3, -2.4, -2.4, -2.4, -2.4, -2.4, -2.4, -2.4]]);
const DARK = tone(C.wood, .72);
/** Places: x, z, turn. */
export const AT = { gate: { x: -8.3, z: 28.4, ry: -.29 }, sarang: { x: -11.3, z: -5.5 }, anchae: { x: -10.7, z: -21.4 }, tools: { x: -36.2, z: -13.6, ry: .03 }, folk: { x: 8.4, z: -7, ry: -Math.PI / 2 + .03 }, long: { x: 33.4, z: 24.4, ry: .85 + Math.PI }, toeun: { x: 38, z: -4.6, ry: -.3 }, tower: { x: -4, z: -31 } };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, emissive: [.95, .74, .44], seed: 15 }), { b, d } = L, W = tone(C.wood, .96), g = ground;
  {
    // Men's hall: four bays, open hall in the middle, veranda along the front.
    place(L, AT.sarang, () => {
      const y = .75; room(L, { wood: DARK, bays: 4, w: 11.2, z: 4.4, zs: [-2.2, 1.1, 2.3], y, h: 2.6, r: .15, deep: -2, out: [.6, .9], front: 0, sides: { front: 'open', back: ['window', 'plank', 'window', 'plaster'], left: ['plaster', 'none'], right: ['window', 'none'] }, opt: { bars: 3 } });
      inner(L, [-5.6, -2.8, 0, 2.8, 5.6], 1.1, y, 2.36, ['door', null, 'door', 'door']);
      wing(L, 7.1, 3.6, y + 2.45, 2.3, { kind: 'paljak', wx: 5.6, wz: 2.3, g: .44, gap: 1.2, lift: .34, ridgeLift: .18, rafters: 1.2 }); board(L, -1.4, y + 2.1, 1.2, 1.7, .55);
      flight(b, -2.2, -.6, 3.2, -.75, y - .3, 4, 0xa59d8e); addBox(b, -5.4, -3.2, y - .3, y - .06, 2.5, 3, 0x958d7f);
    });
    // Women's house: six bays, kitchen at the west end, two bays of open hall.
    place(L, AT.anchae, () => {
      const y = 1.75; room(L, { wood: DARK, bays: 6, w: 16.2, z: 4.4, zs: [-2.2, 1.1, 2.3], y, h: 2.6, r: .15, deep: -1.4, out: [.6, .9], sides: { front: 'open', back: ['plank', 'window', 'plank', 'plank', 'window', 'plaster'], left: ['plank', 'none'], right: ['window', 'none'] }, opt: { bars: 3 } });
      inner(L, [-8.1, -5.4, -2.7, 0, 2.7, 5.4, 8.1], 1.1, y, 2.36, ['plank', 'door', null, null, 'door', 'door']);
      wing(L, 9.6, 3.6, y + 2.45, 2.35, { kind: 'paljak', wx: 8.1, wz: 2.3, g: .44, gap: 1.4, lift: .34, ridgeLift: .18, rafters: 0 });
      flight(b, -1.6, 1.6, 3.2, .35, y - .3, 4, 0xa59d8e);
    });
    jars(L, -23, -24, g(-23, -24) + .1, 3);
    // West hall, long hall beside the east court, and the longest range on the south east side.
    place(L, AT.tools, () => shed(L, { wood: DARK, bays: 5, w: 13, z: 4.6, y: -1.3, h: 2.6, deep: -5.5, front: ['plank', 'door', 'plank'], back: ['plaster', 'window'], over: 1.2, side: .9, gap: 1.35 }));
    place(L, AT.folk, () => shed(L, { wood: DARK, bays: 7, w: 18.5, z: 4.8, y: 2, h: 2.6, deep: -1.5, front: ['window', 'door', 'door', 'open', 'open', 'door', 'window'], back: ['window', 'plaster'], over: 1.2, side: .9, gap: 1.35 }));
    place(L, AT.long, () => longHall(L, { y: -1.2, deep: -4.5 }));
    // Main gate: raised middle bay with the name board, one lower bay on each side.
    place(L, AT.gate, () => frontGate(L, { y: -1.6, deep: -3.4 }));
    for (const [x, y, z] of [[-8.3, .7, 28], [-11.3, 2.8, -3.8], [-10.9, 3.8, -19.7]]) { addPolyFrustum(b, { cx: x, cz: z, y0: y - .2, y1: y + .12, r0: .13, r1: .17, sides: 6, hex: 0xcbbd98, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .12, y1: y + .2, r0: .19, r1: .06, sides: 6, hex: 0x3a3632 }); }
    // Toeunjeong: red deck on pale stone blocks, three bays by two, painted beams.
    place(L, { ...AT.toeun, y: .15 }, () => {
      const X = 4.35, Z = 2.6, F = 1.75, T = 4.75, R = 0x522922, GR = 0x4a7a64, xs = [-X, -1.5, 1.5, X], zs = [-Z, 0, Z], ox = X + 1.25, oz = Z + 1.1;
      for (const x of xs) for (const z of zs) { if (z === 0 && Math.abs(x) < 2) continue; addPolyFrustum(b, { cx: x, cz: z, y0: -2, y1: F - .45, r0: .5, r1: .4, sides: 4, hex: 0xb9b5aa }); addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: T, r0: .19, r1: .165, sides: 8, hex: R, capTop: false }); addPolyFrustum(d, { cx: x, cz: z, y0: T - .56, y1: T - .32, r0: .19, r1: .19, sides: 6, hex: 0x587f8c, capTop: false }); }
      addBox(b, -ox, ox, F - .45, F, -oz, oz, R, 0, { bottom: true }); addBox(b, -ox + .1, ox - .1, F, F + .02, -oz + .1, oz - .1, 0x5c3f33);
      const f = [[[-ox, oz], [-1.3, oz]], [[1.3, oz], [ox, oz]], [[ox, oz], [ox, -oz]], [[ox, -oz], [-ox, -oz]], [[-ox, -oz], [-ox, oz]]];
      for (const [p, q] of f) { const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(len / .8), N = [(p[0] + q[0]), 0, (p[1] + q[1])], V = (t, y, o) => [p[0] + (q[0] - p[0]) * t + Math.sign(p[0] === q[0] ? p[0] : 0) * o, y, p[1] + (q[1] - p[1]) * t + Math.sign(p[1] === q[1] ? p[1] : 0) * o];
        b.pushQuad(0, V(0, F + .02, 0), V(0, F + .5, .06), V(1, F + .5, .06), V(1, F + .02, 0), tone(R, .92), N); b.pushQuad(0, V(0, F + .78, .16), V(0, F + .9, .16), V(1, F + .9, .16), V(1, F + .78, .16), tone(R, 1.12), N); b.pushQuad(0, V(0, F + .9, .02), V(0, F + .9, .16), V(1, F + .9, .16), V(1, F + .9, .02), tone(R, 1.2), [0, 1, 0]);
        for (let i = 0; i <= n; i++) { const t = i / n, w = .05 / len; (i % 2 ? d : b).pushQuad(0, V(t - w, F + .02, .03), V(t - w, F + .8, .18), V(t + w, F + .8, .18), V(t + w, F + .02, .03), tone(R, .75), N); } }
      for (let i = 0; i < 8; i++) { const y = F - .22 * i, z = oz + .3 * i; b.pushQuad(0, [-1.2, y - .22, z], [1.2, y - .22, z], [1.2, y, z], [-1.2, y, z], tone(R, .82), [0, 0, 1]); b.pushQuad(0, [-1.2, y - .22, z], [-1.2, y - .22, z + .33], [1.2, y - .22, z + .33], [1.2, y - .22, z], tone(R, 1.12), [0, 1, 0]); }
      for (const s of [-1, 1]) { b.pushQuad(0, [s * 1.25, F - .45, oz], [s * 1.25, F + .3, oz], [s * 1.25, F - 1.5, oz + 2.5], [s * 1.25, F - 2.2, oz + 2.4], tone(R, .8), [s, 0, 0]); b.pushQuad(0, [s * 1.25, F + .82, oz], [s * 1.25, F + .94, oz], [s * 1.25, F - .85, oz + 2.5], [s * 1.25, F - .97, oz + 2.5], tone(R, 1.1), [s, 0, 0]); addBox(b, s * 1.25 - .07, s * 1.25 + .07, F - 2, F - .8, oz + 2.4, oz + 2.54, R); }
      for (const [x0, x1, z0, z1] of [[-X, X, Z, Z], [-X, X, -Z, -Z], [X, X, -Z, Z], [-X, -X, -Z, Z]]) { const h = .09; addBox(b, x0 - h, x1 + h, T - .32, T, z0 - h, z1 + h, GR, 0, { bottom: true }); addBox(b, x0 - h * .7, x1 + h * .7, T, T + .3, z0 - h * .7, z1 + h * .7, 0x8f9d84); addBox(b, x0 - .13, x1 + .13, T + .3, T + .5, z0 - .13, z1 + .13, 0x6e3f35);
        // Painted panels: patterned ends and a pale middle on each bay, outside faces only.
        const al = x0 === x1, ps = al ? zs : xs, o = Math.sign(al ? x0 : z0), at = (u, y, v) => al ? [x0 + o * v, y, u] : [u, y, z0 + o * v], N = at(0, 0, 1).map((q, k) => q - at(0, 0, 0)[k]), q = (k, a, c, y0, y1, v, hex) => k.pushQuad(0, at(a, y0, v), at(c, y0, v), at(c, y1, v), at(a, y1, v), hex, N);
        for (let i = 0; i + 1 < ps.length; i++) { const a = ps[i] + .2, c = ps[i + 1] - .2, u = (c - a) * .26; q(b, a, c, T + .02, T + .28, .075, 0xa5a27c); for (const [p, r] of [[a, a + u], [c - u, c]]) { q(b, p, r, T - .3, T + .28, .105, 0x44756c); if (!al) for (const [m, hex] of [[.22, 0xa2503f], [.5, 0x2f5f86], [.78, 0xa2503f]]) q(d, p + (r - p) * m - .07, p + (r - p) * m + .07, T - .26, T + .24, .115, hex); q(d, p, r, T - .04, T + .02, .12, 0xc4b98a); } } }
      wing(L, X + 2.15, Z + 2, T + .55, 2.35, { kind: 'paljak', wx: X, wz: Z, g: .42, gap: .85, lift: .5, ridgeLift: .2, rafters: 1, soffit: 0x4b7d68, rafter: 0x3d6f5b }); board(L, 0, T - .02, Z + .2, 1.7, .62);
    });
    // Octagonal pavilion of two storeys on the rise at the back.
    place(L, { ...AT.tower, y: g(-4, -31) }, () => {
      const R = 2.75, f = 3.1, top = 5.75, P = (i, r) => { const a = (i + .5) / 8 * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }, red = 0x7d4a38;
      lathe(b, 0, 0, [[4.1, -1.8], [4.1, .35], [0, .35]], 0xa49d90, { sides: 8, hard: true, from: Math.PI / 8, to: Math.PI * 2 + Math.PI / 8 });
      for (let i = 0; i < 8; i++) { const [x, z] = P(i, R), [u, v] = P(i + 1, R), o = P(i, R + .7), q = P(i + 1, R + .7), m = [x + u, 0, z + v];
        addPolyFrustum(b, { cx: x, cz: z, y0: .3, y1: top, r0: .18, r1: .15, sides: 5, hex: red, capTop: false }); addPolyFrustum(d, { cx: x, cz: z, y0: .3, y1: .62, r0: .32, r1: .22, sides: 6, hex: C.granite });
        for (const [y0, y1, r, hex] of [[f - .5, f - .28, R + .02, red], [f - .28, f, R + .7, tone(W, .85)], [top - .3, top, R + .05, red], [top, top + .22, R + .16, 0x5c7a69]]) { const [a, c] = [P(i, r), P(i + 1, r)]; b.pushQuad(0, [a[0], y0, a[1]], [a[0], y1, a[1]], [c[0], y1, c[1]], [c[0], y0, c[1]], hex, m); }
        for (const y of [f - .28, f]) b.pushTri(0, [0, y, 0], [o[0], y, o[1]], [q[0], y, q[1]], tone(W, y === f ? 1.05 : .75), [0, y === f ? 1 : -1, 0]);
        const e = P(i, 4.1), h = P(i + 1, 4.1), t = top + .3; b.pushQuad(0, [x, top + .2, z], [u, top + .2, v], [h[0], t - .12, h[1]], [e[0], t - .12, e[1]], 0x6b7d6c, [0, -1, 0]);
        // Rail with crossed bars.
        for (const [y, hh] of [[f + .28, .07], [f + .82, .1]]) b.pushQuad(0, [o[0] * .97, y, o[1] * .97], [o[0] * .97, y + hh, o[1] * .97], [q[0] * .97, y + hh, q[1] * .97], [q[0] * .97, y, q[1] * .97], red, m);
        for (let k = 0; k < 4; k++) { const s = (k + .5) / 4, x0 = (o[0] + (q[0] - o[0]) * s) * .97, z0 = (o[1] + (q[1] - o[1]) * s) * .97, w = .05; (k ? d : b).pushQuad(0, [x0 - w * m[2] / 6, f, z0 + w * m[0] / 6], [x0 + w * m[2] / 6, f, z0 - w * m[0] / 6], [x0 + w * m[2] / 6, f + .84, z0 - w * m[0] / 6], [x0 - w * m[2] / 6, f + .84, z0 + w * m[0] / 6], red, m); } }
      addOctagonalRoof(b, { eaveR: 4.25, eaveY: top + .3, apexY: top + 2.75, addGlow: false, rings: 2, eaveLift: .35 });
      for (let k = 0; k < 8; k++) { const y0 = .35 + k * f / 9, r = 1.75, a = k * .42 + .3, s = [Math.cos(a), Math.sin(a)], n = [-s[1] * .28, s[0] * .28]; b.pushQuad(0, [s[0] * .5 - n[0], y0 + .3, s[1] * .5 - n[1]], [s[0] * r - n[0], y0 + .3, s[1] * r - n[1]], [s[0] * r + n[0], y0 + .3, s[1] * r + n[1]], [s[0] * .5 + n[0], y0 + .3, s[1] * .5 + n[1]], W, [0, 1, 0]); }
      board(L, 0, top - .1, R + .1, 1.2, .42); });
    // Stone wall with a tiled cap along the front, stepped with the slope.
    const W0 = [[-42.8, 18.2], [-29, 22.2], [-13.1, 27]], E0 = [[-3.5, 29.8], [9, 33.5], [19.2, 36.5]];
    tileWall(L, [[-45, -4], [-44, 8], ...W0], g, { seed: 1, h: 1.8, len: 12, hex: 0xb7b2a5, stone: 0xaba698 }); tileWall(L, E0, g, { seed: 3, h: 1.8, len: 10, hex: 0xb7b2a5, stone: 0xaba698 });
  }
  return L;
}
/** Wall set back behind the veranda; null leaves a bay open as a floored hall. */
function inner({ b, d }, xs, z, y, h, types) {
  const W = DARK, q = (k, x0, x1, y0, y1, o, hex, m = 0) => k.pushQuad(m, [x0, y0, z + o], [x1, y0, z + o], [x1, y1, z + o], [x0, y1, z + o], hex, [0, 0, 1]);
  xs.slice(0, -1).forEach((x, i) => { const x1 = xs[i + 1], t = types[i], m = (x + x1) / 2;
    for (const [s, n] of [[x, i ? types[i - 1] : t], [x1, types[i + 1] ?? t]]) if (!t && n) b.pushQuad(0, [s, y, -2.1], [s, y, z], [s, y + h, z], [s, y + h, -2.1], C.plaster, [m - s, 0, 0]);
    if (!t) return; const p = t === 'plank';
    q(b, x, x1, y, y + h, 0, p ? tone(W, .95) : C.plaster); q(b, x, x1, y, y + .24, .02, W); q(b, x, x1, y + h - .2, y + h, .03, W); if (p) { for (let k = 1; k < 6; k++) q(d, x + (x1 - x) * k / 6 - .015, x + (x1 - x) * k / 6 + .015, y + .2, y + h - .2, .015, tone(W, .6)); q(b, m - .06, m + .06, y + .2, y + h - .2, .03, tone(W, .8)); return; }
    const u = .9, a = y + .24, c = y + h - .3, on = i % 4 === 2; q(b, m - u, m + u, a, c, .02, on ? 0xb9ad90 : C.paper, on ? GLOW : 0); q(b, m - u, m + u, a, a + .4, .035, W); for (const v of [-u, -.05, u - .1]) q(b, m + v, m + v + .1, a, c, .045, tone(W, .85));
    for (const v of [-.68, -.48, -.28, .28, .48, .68]) q(d, m + v * u - .012, m + v * u + .012, a + .4, c, .03, tone(W, .75)); for (const v of [.35, .6, .85]) q(d, m - u, m + u, a + (c - a) * v, a + (c - a) * v + .026, .035, tone(W, .75)); });
}
