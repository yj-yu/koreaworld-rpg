// Palace of the Gaya theme park: main hall on a stone terrace, two storey east gate, two side gates, rear halls and walls.
// x east, z south, y = 0 at the main hall. Heights follow the sloping ground.
import { hanok, edge, slab } from './hanok.mjs';

const C = { stone: 0xa39c90, cap: 0xb8b2a6, joint: 0x7f786d, low: 0xb5a78f, wall: 0xc4a670, wood: 0x8a3626, panel: 0x7c3123, door: 0xc7a873, lattice: 0x5d3326, floor: 0x7a4a34, gate: 0x7a2c1f, green: 0x3f6a5a, green2: 0x557f86,
  fence: 0xcfc2a6, fenceLine: 0xa3957a, tile: [0x43474a, 0x4b4f52, 0x3e4245, 0x47494c], line: 0x2b2e31, ridge: 0x5b5d5e, soffit: 0x6f4a35, fascia: 0x54504a, gable: 0x8a3a28, rafter: 0xb98f4e };

export function gayaPalace(L) {
  const { b, d } = L, { hall, fence, steps, tone, spot } = hanok(L, C), T = -81;
  const gold = { h: .75, hex: 0xb9964c };
  // Main hall: nine by five bays on a tall terrace, stairs toward the east gate.
  { const c = [4.7, -1.3], H = hall({ c, turn: T, len: 28, dep: 18.4, y: .1, h: 4.6, rise: 6, over: 2, plinth: 1.5, lip: 2.2, foot: 4, faces: ['PPPDPPP', 'PDDDP', 'DDDDDDD', 'PDDDP'], w: 3.4, seg: 3, lift: .85, rw: .55, band: true, tip: gold, col: .24, rafters: 3.4, roof: { sag: .42, thick: .28 } });
    for (const x of [-7, 0, 7]) steps(H.P, x, x ? 2.6 : 4.4, H.v + 2.2, .1, 1.6, 6);
        // Low roof carried forward over the five middle bays.
    const { P, at, v, top } = H, z0 = v + .2, z1 = v + 3.4, X = 8.4, y0 = top - .7, y1 = top - 1.7;
    for (let i = 0; i < 9; i++) { const a = -X + i * 2 * X / 9, e = a + 2 * X / 9; b.pushQuad(0, at([a, y0, z0]), at([e, y0, z0]), at([e, y1, z1]), at([a, y1, z1]), tone(C.tile[i % 4], .02), [0, 1, 0]); if (i) d.pushQuad(0, at([a, y0 + .05, z0]), at([a + .1, y0 + .05, z0]), at([a + .1, y1 + .05, z1]), at([a, y1 + .05, z1]), C.line, [0, 1, 0]); }
    b.pushQuad(0, at([-X, y1 - .22, z1]), at([X, y1 - .22, z1]), at([X, y1, z1]), at([-X, y1, z1]), C.fascia); b.pushQuad(0, at([-X, y1 - .22, z1]), at([X, y1 - .22, z1]), at([X, y0 - .5, z0]), at([-X, y0 - .5, z0]), C.soffit, [0, -1, 0]);
    for (const s of [-1, 1]) b.pushTri(0, at([s * X, y0, z0]), at([s * X, y1, z1]), at([s * X, y0 - 1.2, z0]), C.gable);
    for (let i = 0; i < 6; i++) { const [x, z] = P(-X + .4 + i * (2 * X - .8) / 5, z1 - .9), r = .2; for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2, g = a + Math.PI / 2; b.pushQuad(0, [x + Math.cos(a) * r, H.f, z + Math.sin(a) * r], [x + Math.cos(a) * r, y1 - .1, z + Math.sin(a) * r], [x + Math.cos(g) * r, y1 - .1, z + Math.sin(g) * r], [x + Math.cos(g) * r, H.f, z + Math.sin(g) * r], tone(C.wood, .04)); } }
    // Name board without letters.
    const f = edge(P(1.3, z1 - .5), P(-1.3, z1 - .5), -1); f.quad(b, 0, f.len, y1 - 1.05, y1 - .3, .06, 0x2c2a28); f.quad(d, .08, f.len - .08, y1 - .97, y1 - .38, .08, 0x3a4a48); }
  // Gate pavilion: closed end bays and doors below, open floor with a balcony above.
  const gate = ({ c, turn, len, dep, y, bays, side, doors }) => {
    const h1 = 3.5, { P, at } = spot(c, turn), over = 1.5, G = hall({ c, turn, len, dep, y: y + h1 + .75, plinth: 0, base: false, h: 2.7, rise: 3.3, over, faces: ['O'.repeat(bays), 'O'.repeat(side), 'O'.repeat(bays), 'O'.repeat(side)], w: 3.8, seg: 2, lift: .7, rw: .42, band: true, tip: gold, col: .17, rafters: 4 }), { u, v } = G, f = y + .4;
    const r = (a, e) => [[-a, -e], [a, -e], [a, e], [-a, e]].map(p => P(...p));
    r(u + .7, v + .7).forEach((p, i, q) => { const e = edge(p, q[(i + 1) % 4], 1); e.quad(b, 0, e.len, y - 2.5, f, 0, tone(C.stone)); }); slab(b, r(u + .7, v + .7), f, C.cap);
    const fl = y + h1 + .75, R = r(u + .8, v + .8); slab(b, R, fl, C.floor); slab(b, R, fl - .35, C.soffit, { down: true });
    R.forEach((p, i) => { const e = edge(p, R[(i + 1) % 4], 1); e.quad(b, 0, e.len, fl - .4, fl + .02, .02, tone(C.wood)); for (const s of [1, -1]) e.quad(s > 0 ? b : d, 0, e.len, fl + .2, fl + .42, s * .03 - .03, tone(C.panel)); e.quad(b, 0, e.len, fl + .78, fl + .9, .03, C.wood); const n = Math.round(e.len / 1.4); for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .05, k / n * e.len); e.quad(d, Math.max(0, s - .05), s + .05, fl, fl + 1, .035, C.wood); } });
    r(u, v).forEach((p, i, q) => { const e = edge(p, q[(i + 1) % 4], 1), n = i % 2 ? side : bays, w = e.len / n;
      for (let k = 0; k < n; k++) { const s0 = k * w, end = i % 2 || k < (bays - doors) / 2 || k >= (bays + doors) / 2; if (end) { e.quad(b, s0, s0 + w, f, fl - .4, -.02, tone(C.wall, .03)); e.quad(b, s0, s0 + w, f + 1, f + 1.2, .02, C.wood); e.quad(d, s0 + w / 2 - .08, s0 + w / 2 + .08, f, fl - .4, .02, C.wood); }
        else { e.quad(b, s0, s0 + w, fl - 1.1, fl - .4, -.02, tone(C.panel)); for (let j = 0; j < 5; j++) e.quad(d, s0 + (j + .5) * w / 5 - .04, s0 + (j + .5) * w / 5 + .04, fl - 1.05, fl - .45, .02, C.green);
          if (i === 0) for (const [s, g] of [[s0, 1], [s0 + w, -1]]) b.pushQuad(0, e.p(s, f, -.1), e.p(s, fl - 1.1, -.1), e.p(s + g * .25, fl - 1.1, -w * .48), e.p(s + g * .25, f, -w * .48), tone(C.gate), [e.dx * g, 0, e.dz * g]); } }
      for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .2, Math.max(.2, k * w)); e.quad(b, s - .2, s + .2, f, fl - .4, .1, tone(C.wood, .04)); if (!(i % 2)) for (const g of [-1, 1]) b.pushQuad(0, e.p(s + g * .2, f, .1), e.p(s + g * .2, fl - .4, .1), e.p(s + g * .2, fl - .4, -.3), e.p(s + g * .2, f, -.3), tone(C.panel), [e.dx * g, 0, e.dz * g]); e.quad(d, s - .3, s + .3, f, f + .2, .16, C.cap); } });
    return { ...G, P, at }; };
  gate({ c: [50.2, 8.4], turn: T, len: 18, dep: 11.6, y: -1.4, bays: 5, side: 3, doors: 3 });
  gate({ c: [39.2, -27.6], turn: 9, len: 14.4, dep: 11, y: -2.4, bays: 3, side: 2, doors: 1 });
  gate({ c: [27.4, 41.4], turn: 9, len: 13.4, dep: 10.4, y: 2.8, bays: 3, side: 2, doors: 1 });
  // Halls behind and beside the main court.
  const small = { fine: false, w: 5, seg: 2, h: 3, rise: 2.7, over: 1.2, foot: 3.4 };
  hall({ ...small, c: [-39.6, -8], turn: T, len: 18.4, dep: 14.4, y: 2.5, h: 3.4, rise: 4, plinth: .9, lip: 1.2, faces: ['PPPPP', 'PDP', 'DDDDD', 'PDP'], band: true, tip: gold, col: .17 });
  hall({ ...small, c: [-20, -1.6], turn: T, len: 19, dep: 8.6, y: 1.5, faces: ['SSDSS', 'SS', 'DDDDD', 'SS'] });
  hall({ ...small, c: [-34, -25.6], turn: 9, len: 45, dep: 6.2, y: 2.4, h: 2.6, rise: 2, w: 5, faces: ['SSSSSSSS', 'S', 'DSDDSDDS', 'S'] });
  hall({ ...small, c: [-8.6, -34.4], turn: 9, len: 17, dep: 8.6, y: 1, faces: ['SSSS', 'SS', 'DDDD', 'SS'] });
  hall({ ...small, c: [-18.4, 25.6], turn: 9, len: 14.4, dep: 9, y: 2.8, faces: ['SSS', 'SS', 'DDD', 'SS'] });
  // Outer wall, following the ground, and the walls between the courts.
  fence([[47, -30.6], [55.6, -28.8], [53.4, -14], [51.8, -.6]], [-3, -3, -2, -1.4]);
  fence([[48.7, 17.4], [47, 28], [44.8, 41.6], [33.8, 41.8]], [-.6, .8, 3.6, 3.4]);
  fence([[21, 38.6], [6, 34.8], [-10.4, 31.4], [-29, 29.4]], [3.2, 3, 2.9, 3]);
  fence([[31.4, -32], [14, -35.8], [.4, -38.4]], [-2.2, -.6, .6]);
  fence([[-13.4, -14.4], [-10.6, 1], [-12.4, 16], [-13.2, 20.6]], [1, .9, 1.5, 2.2]);
  fence([[-57.4, -30], [-54.6, -8], [-50, 4], [-44, 12], [-33, 14.6], [-30, 28.6]], [3.6, 3, 2.8, 2.8, 2.6, 3]);
}
