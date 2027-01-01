// Seonmongdae pavilion above the Naeseongcheon, Baeksong-ri, Yecheon. Published (dapsa.kr blog 64499,
// encykorea.aks.ac.kr E0028686): four bays across on a stone base over bedrock, a half-bay railed
// veranda carried on extra posts along the front like a raised floor; a gate building six bays long
// with an upper room over the gate in the middle, heated rooms and a kitchen on both sides.
// The pavilion stands on its OpenStreetMap outline (ODbL, 10.4 by 6.6 m) on the river bank. Estimated:
// that this mapped outline is the pavilion, heights, bay
// widths, roof forms (place and turn of the gate building follow an aerial view), rock shapes, steps and walls.
// Local frame: z toward the river (north-north-east), x to the west; y = 0 at 89.7 m.
import { createLeveled, addBox, addPolyFrustum, addKoreanPine, edge } from '../leveled-kit.mjs';
import { C, giwaRoof, balustrade, steps, tone, masonry, outEdges, body, rock, noise } from './hanok.mjs';
import { place, tileWall, wing, room, board, heights, line } from './parts.mjs';

export const RY = 2.686;
export const ground = heights(-12, -8, 4, [
  [4.6, 4, 3.4, 2.8, 2.6, 2.2, 0, 0, -.2, -.7, -1.2, -1.9], [3.3, 2.7, 2.6, 2.4, 0, 0, -.2, -.6, -1.1, -1.7, -2.3, -2.9], [2.5, 2.4, 0, 0, -.2, -.6, -1, -1.5, -2, -2.6, -3.2, -3.9], [-.2, 0, -.2, -.5, -1, -1.4, -1.9, -2.4, -2.9, -3.5, -4.2, -4.9], [-.4, -.6, -.8, -1.2, -1.7, -2.1, -2.6, -3.2, -3.7, -3.8, -4.9, -5.8]]);
export const GATE = { x: 18.4, z: 3.1, ry: .77 };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, emissive: [.95, .74, .44], seed: 7 }), { b, d } = L, W = tone(C.wood, .9), n = noise(4);
  place(L, { ry: RY }, () => {
    // Bedrock bluff stepping down toward the river.
    const crag = (x, z, rx, rz, lo, h, s, nu = 12, nv = 4) => rock(b, (a, t) => { const c = Math.cos(a), q = Math.sin(a), k = (1 - .26 * t ** 2) * (1 + .2 * n(c * 1.8 + s, t * 2.2, q * 1.8)), f = v => Math.sign(v) * Math.abs(v) ** .62; return [x + f(c) * rx * k, lo + (h - lo) * Math.min(1, t * 1.08) * (1 + .05 * n(c * 3 + s, q * 3)), z + f(q) * rz * k]; }, { nu, nv, hex: s % 2 ? 0x8f8778 : 0x9a9182, vary: .13, stain: .13, seed: s });
    crag(-.2, 2, 6.9, 4.3, -3.4, .75, 3, 18, 6); crag(-4.6, 5.2, 3.4, 2.6, -3.6, .35, 4); crag(1.2, 6.8, 4.2, 2.3, -4.2, -.3, 5, 14); crag(6.4, 5.2, 2.2, 2.2, -4.4, -.55, 6); crag(-7.3, 1.6, 1.8, 2.7, -2, 1.5, 7, 10); crag(-2.2, 9.6, 2.6, 1.6, -4.6, -1.7, 8, 10);
    // Dry stone base.
    outEdges(-4.75, 4.75, -3, 2.15).forEach((e, i) => { masonry(b, e, { y0: i === 2 ? 1.4 : -.4, y1: 2.2, course: .43, len: .95, seed: 21 + i, hex: 0x9b9384, gap: .03, vary: .17 }); e.bar(b, -.05, e.len + .05, 2.2, 2.36, -.4, .06, 0xada597); if (i % 2) e.quad(b, 0, e.len, -2.4, -.4, 0, 0x8d8678); });
    b.pushQuad(0, [-4.75, 2.34, -3], [-4.75, 2.34, 2.15], [4.75, 2.34, 2.15], [4.75, 2.34, -3], 0xaca28d, [0, 1, 0]);
    const y = 3.1, t = y + 2.45, x0 = 4, zb = -2.2, zm = 1.05, zf = 2.3;
    for (const x of line(4, 8)) { addPolyFrustum(b, { cx: x, cz: zf, y0: .3, y1: .85, r0: .34, r1: .24, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: zf, y0: .85, y1: y - .2, r0: .17, r1: .16, sides: 8, hex: W, capTop: false }); addPolyFrustum(b, { cx: x, cz: zb, y0: 2.3, y1: y, r0: .24, r1: .2, sides: 5, hex: C.granite }); }
    addBox(b, -4.55, 4.55, y - .2, y, zb - .1, zf + .62, tone(C.wood, 1.02), 0, { bottom: true }); addBox(b, -4.05, 4.05, 2.34, y - .2, zb + .05, zm + .1, 0xb5a88c);
    for (let i = 1; i < 14; i++) d.pushQuad(0, [-4.5 + i * .64, y + .006, zm], [-4.5 + i * .64 + .025, y + .006, zm], [-4.5 + i * .64 + .025, y + .006, zf + .6], [-4.5 + i * .64, y + .006, zf + .6], tone(W, .6), [0, 1, 0]);
    body(L, { xs: line(4, 8), zs: [zm, zf], y0: y, y1: t, r: .14, round: 8, wood: W, base: .02, head: .28, footing: W, sides: { front: 'open', back: 'none', left: 'open', right: 'open' } });
    place(L, { z: (zb + zm) / 2 }, () => body(L, { xs: line(4, 8), zs: [(zb - zm) / 2, (zm - zb) / 2], y0: y, y1: t, r: .14, round: 6, wood: W, base: .02, head: .28, footing: W, sides: { front: ['door', 'plank', 'plank', 'none'], back: ['window', 'plank', 'plank', 'window'], left: 'window', right: 'plank' }, opt: { bars: 6 } }));
    place(L, { x: 3, z: zm }, () => body(L, { xs: [-1, 1], zs: [-1.2, 0], y0: y, y1: t - .02, r: .12, round: 4, wood: W, base: .02, head: .28, footing: W, sides: { front: 'door', back: 'none', left: 'plaster', right: 'none' }, opt: { lit: true, bars: 7 } }));
    // Curved rail on the veranda.
    balustrade(L, [[-4.5, y, zm - .1], [-4.5, y, zf + .55], [4.5, y, zf + .55], [4.5, y, zm + .4]], { h: .5, gap: 1.12 }); for (const [p, q] of [[[-4.5, zf + .55], [4.5, zf + .55]], [[4.5, zf + .55], [4.5, zm + .4]], [[-4.5, zf + .55], [-4.5, zm - .1]]]) { const e0 = edge(p, q), v = e0.p(1, 0, 1), m = e0.p(1, 0, 0), e = edge(p, q, (v[0] - m[0]) * m[0] / 4 + (v[2] - m[2]) > 0 ? 1 : -1), k = Math.round(e.len / 1.12); e.bar(b, -.1, e.len + .1, y + .68, y + .76, .08, .17, W); for (let j = 0; j <= k; j++) { const u = e.len * j / k; d.pushQuad(0, e.p(u - .035, y + .45, .05), e.p(u + .035, y + .45, .05), e.p(u + .035, y + .7, .15), e.p(u - .035, y + .7, .15), W); for (const o of [-.03, .03]) d.pushQuad(0, e.p(u + o, y + .45, .05), e.p(u + o, y + .7, .15), e.p(u + o, y + .7, .08), e.p(u + o, y + .45, 0), W); } }
    giwaRoof(L, { X: 5.3, Z: 3.55, y: t + .04, h: 2.4, kind: 'paljak', g: .46, wx: x0, wz: 2.25, nu: 8, gap: .42, ribW: .075, rafters: .45, rafterR: .055, flat: true, lift: .5, ridgeLift: .22, ridgeH: .38, ridgeW: .3, ornament: .34 }); board(L, 0, t - .12, zf + .12, 1.6, .56);
    // Stone steps up the west side to the veranda end.
    place(L, { x: 4.55, z: .1, ry: Math.PI / 2 }, () => { steps(b, -.7, .7, 0, 4.2, -.9, 3.1, 11, 0xa39b8c); for (const s of [-1, 1]) b.pushQuad(0, [s * .72, -3, 0], [s * .72, -3, 4.3], [s * .72, -.75, 4.3], [s * .72, 3, 0], 0x938b7d); });
    // Gate building: low wings with a two-storey gate bay between them.
    place(L, GATE, () => { const y = -.1;
      for (const s of [-1, 1]) place(L, { x: s * 3.95 }, () => { room(L, { bays: s < 0 ? 3 : 2, w: 5.2, z: 3.8, y, deep: -6.4, h: 2.25, r: .12, out: [.3, .45], sides: { front: s < 0 ? ['window', 'plaster', 'window'] : ['plaster', 'window'], back: s < 0 ? ['door', 'door', 'plaster'] : ['plank', 'open'], left: 'plaster', right: 'plaster' } }); wing(L, 3.25, 2.8, y + 2.2, 1.75, { kind: 'matbae', nu: 2, wx: 2.6, wz: 1.95, gap: .5, ribW: .09, rafters: .8 }); });
      const f = 2.35, u = f + 1.75; for (const e of outEdges(-1.35, 1.35, -1.75, 1.75)) masonry(b, e, { y0: -5.8, y1: -.42, course: .9, len: 1.4, seed: 60, hex: 0x968e7f }); b.pushQuad(0, [-1.35, -.4, -1.75], [-1.35, -.4, 1.75], [1.35, -.4, 1.75], [1.35, -.4, -1.75], 0xa9a192, [0, 1, 0]);
      for (const x of [-1.2, 1.2]) for (const z of [-1.3, 1.3]) addPolyFrustum(b, { cx: x, cz: z, y0: -.4, y1: u, r0: .15, r1: .14, sides: 6, hex: W, capTop: false });
      addBox(b, -1.5, 1.5, f - .22, f, -1.7, 1.7, W, 0, { bottom: true }); for (const z of [-1.3, 1.3]) addBox(b, -1.3, 1.3, u - .2, u + .05, z - .09, z + .09, W, 0, { bottom: true }); for (const x of [-1.2, 1.2]) addBox(b, x - .08, x + .08, u - .2, u + .05, -1.3, 1.3, W, 0, { bottom: true });
      balustrade(L, [[-1.45, f, 1.65], [1.45, f, 1.65], [1.45, f, -1.65], [-1.45, f, -1.65], [-1.45, f, 1.65]], { h: .55, gap: .97 }); for (const s of [-1, 1]) { b.pushQuad(0, [s * 1.12, -.35, .3], [s * .85, -.35, 1.35], [s * .85, 1.9, 1.35], [s * 1.12, 1.9, .3], tone(W, .85)); for (const v of [.2, 1.4]) d.pushQuad(0, [s * 1.1, v, .33], [s * .83, v, 1.36], [s * .83, v + .1, 1.36], [s * 1.1, v + .1, .33], 0x3c342b); } addBox(b, -1.1, 1.1, 1.9, 2.13, .18, .36, W, 0, { bottom: true });
      wing(L, 2.35, 2.35, u + .02, 1.55, { kind: 'paljak', nu: 4, g: .45, wx: 1.25, wz: 1.35, gap: .42, ribW: .08, rafters: .6, rafterR: .05, lift: .3 });
      steps(b, -1, 1, 1.75, 4.6, -3, -.4, 7, 0xa39b8c); });
    // Walls tie the gate building to the slope.
    tileWall(L, [[24.6, -3.6], [21.4, -8.4], [11, -8]], ground, { seed: 3, h: 1.3, len: 4 }); tileWall(L, [[12.8, 11.2], [6.9, 5]], ground, { seed: 5, h: 1.3, len: 3 });
    addKoreanPine(b, { x: -9.6, z: 5.4, y: -1.6, scale: 1.7, leanX: -.5, leanZ: .9, seed: 5, detail: 'low' }); addKoreanPine(b, { x: 8.2, z: -6.5, y: -.4, scale: 1.8, leanX: .3, leanZ: -.4, seed: 14, detail: 'low' });
  });
  return L;
}
