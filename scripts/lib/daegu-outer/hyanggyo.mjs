// Daegu Hyanggyo, Namsan-dong. Published (encykorea.aks.ac.kr E0014147): shrine hall three
// by three bays with a gable roof on five purlins; school on the left and shrine on the
// right side by side; lecture hall and gates rebuilt 1974, dormitories 1990; old steles.
// Plan, sizes and position of all eleven roofs: OpenStreetMap (ODbL). Estimated: heights,
// bay counts of the other halls, the lecture hall's hipped gable, doors, colours, walls.
// Frame: true axes, x east, z south.
import { createLeveled, addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { C, place, giwaRoof, steps, tone, outEdges, boxPts } from './hanok.mjs';
import { PL, terrace, body, gable } from './court.mjs';

/** Middle, half eave sizes, ground level, facing in quarter turns (0 south, 1 east, -1 west). */
export const H = {
  shrine: { x: -21.4, z: -38.2, X: 8.75, Z: 6.25, y: -.1 }, muE: { x: -9.55, z: -24.8, X: 5.75, Z: 3.25, y: .3, f: -1 }, muW: { x: -33.6, z: -25.3, X: 5.75, Z: 3.25, y: -.4, f: 1 },
  gate: { x: -22.7, z: -6.3, X: 4.75, Z: 3, y: -1 },
  hall: { x: 7.8, z: -35.4, X: 8.75, Z: 6.25, y: .3 }, dormW: { x: .8, z: -19.5, X: 7.75, Z: 3, y: .4, f: 1 }, dormE: { x: 18.6, z: -20.3, X: 8, Z: 3.25, y: .3, f: -1 },
  study: { x: 29.4, z: -25.4, X: 5.75, Z: 4.8, y: -.5, f: -.905 }, annex: { x: 32.2, z: -8.2, X: 6.5, Z: 3.25, y: 0, f: -1 },
  outW: { x: -22.6, z: 25.8, X: 9.25, Z: 3, y: -2.4 }, outE: { x: 9.1, z: 22, X: 9, Z: 3.5, y: 1.3 },
};
const GX = [-40, -24, -8, 8, 24, 40], GZ = [-48, -32, -16, 0, 16, 32];
const GY = [[-.9, -1, -.7, .1, -1.9, -4], [-.6, .3, .3, .4, -.8, -2], [-.7, -.4, .4, .4, .2, -.8], [-2.4, -1.6, -.5, .4, .4, .3], [-3.5, -2.7, -1.5, .5, 2.3, 2.3], [-3.8, -2.7, -.8, 1.5, 4.4, 5.3]]; // terrain model
export const ground = (x, z) => { const f = (a, v) => { let i = 0; while (i < 4 && v > a[i + 1]) i++; return [i, Math.max(0, Math.min(1, (v - a[i]) / 16))]; }, [i, u] = f(GX, x), [j, v] = f(GZ, z); return (GY[j][i] * (1 - u) + GY[j][i + 1] * u) * (1 - v) + (GY[j + 1][i] * (1 - u) + GY[j + 1][i + 1] * u) * v; };
const RED = 0x7a4639, WOOD = 0x7b634c, PAPER = 0xd8cfb8, GREEN = 0x4f7262;
export const WALLS = [[-38.3, -46, 17, -46], [-38.3, -5.6, -38.3, -46], [-4.3, -45.8, -4.3, -6.5], [-38.3, -6.3, -27.6, -6.3], [-17.8, -6.3, -4.3, -6.3], [17, -46, 17, -33], [22.2, -14, 28.6, -14], [-38.3, 25.8, -38.3, -6.3], [-38.3, 25.8, -32, 25.8], [-13.2, 25.8, 0, 22.5]];

export function hyanggyo() {
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 }, seed: 6 });
  const line = (n, w) => Array.from({ length: n + 1 }, (_, i) => -w / 2 + w * i / n);
  const roof = o => giwaRoof(L, { nu: 3, ribW: .11, flat: true, rafterR: .09, soffit: 0x94816a, rafter: 0x5f4c3a, gable: PL, rafters: 2.8, gap: 1.25, ridgeH: .55, ridgeW: .4, ornament: .4, lift: .34, ridgeLift: .14, ...o });
  // Plaster and posts closing each gable end between the wall plate and the gable board.
  const ends = ({ b }, X, zz, y0, y1, wood, posts = [0]) => { for (const s of [-1, 1]) { const x = s * (X + .02), o = x + s * .05, n = [s, 0, 0], q = (z0, z1, a, c, hex, u) => b.pushQuad(0, [u, a, z0], [u, a, z1], [u, c, z1], [u, c, z0], hex, n);
    q(-zz, zz, y0, y1, PL, x); q(-zz, zz, y1 - .16, y1, wood, o); for (const z of posts) q(z - .1, z + .1, y0, y1, wood, o); } };
  const put = (h, fn) => place(L, { x: h.x, y: h.y, z: h.z, ry: (h.f || 0) * Math.PI / 2 }, fn);
  put(H.shrine, L => { // Daeseongjeon on a tall stone base with two stairs.
    const xs = line(3, 13.8), zs = [-4.1, -1.4, 1.4, 4.1], y = 1.35;
    terrace(L, -8.2, 8.2, -5.6, 5.9, -2.4, y);
    for (const x of [-4.6, 4.6]) steps(L.b, x - .9, x + .9, 5.9, 7.6, -.4, y, 4);
    body(L, { xs, zs, y0: y, y1: y + 3.6, r: .23, wood: RED, round: 6, sides: { front: 'door', back: 'plaster', left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: 0xb08f70, leaves: 4 } });
    for (const s of [-1, 1]) { addBox(L.b, -7, 7, y + 3.6, y + 3.86, s * 4 - .16, s * 4 + .16, GREEN); for (let i = 0; i < 7; i++) addBox(L.d, -6.9 + i * 2.3 - .1, -6.9 + i * 2.3 + .1, y + 3.25, y + 3.75, s > 0 ? 4.05 : -4.75, s > 0 ? 4.75 : -4.05, i % 2 ? GREEN : 0x6b4438, 0, { bottom: true }); }
    ends(L, 6.9, 4.1, y + 3.55, y + 4.55, RED, [-1.4, 1.4]);
    roof({ X: 8.75, Z: 6.25, kind: 'matbae', y: y + 3.65, h: 3.5, wx: 6.95, wz: 4.05, ridgeH: .6, rafter: 0x55705f });
    addBox(L.b, -.95, .95, y + 3.1, y + 3.9, 4.45, 4.55, 0x2f3230); L.d.pushQuad(0, [-.8, y + 3.22, 4.57], [.8, y + 3.22, 4.57], [.8, y + 3.78, 4.57], [-.8, y + 3.78, 4.57], 0x45504c, [0, 0, 1]);
  });
  for (const k of ['muE', 'muW']) put(H[k], L => { // Side shrines, plank doors to the court.
    const xs = line(3, 9.9), y = .7; terrace(L, -5.4, 5.4, -2.6, 2.7, -2.6, y); steps(L.b, -.8, .8, 2.7, 3.6, -.5, y, 2);
    body(L, { xs, zs: [-1.9, 1.9], y0: y, y1: y + 2.5, r: .15, wood: RED, sides: { front: ['plank', 'door', 'plank'], back: 'plaster', left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: 0xb08f70 } });
    ends(L, 4.95, 1.9, y + 2.45, y + 3, RED);
    gable(L, { ...H[k], y: y + 2.45, h: 1.9, wx: 5, wz: 1.95 });
  });
  put(H.hall, L => { // Myeongnyundang: open floor between two rooms, hipped gable roof.
    const xs = line(5, 14), zs = [-3.9, 0, 3.9], y = 1.3; terrace(L, -8, 8, -5.4, 5.7, -2, y - .45);
    addBox(L.b, -7.2, 7.2, y - .45, y, -4.1, 4.2, tone(WOOD, .95));
    body(L, { xs, zs, y0: y, y1: y + 3.1, r: .2, wood: WOOD, round: 6, inner: true, sides: { front: ['door', 'open', 'open', 'open', 'door'], back: ['window', 'plank', 'plank', 'plank', 'window'], left: 'window', right: 'window' }, opt: { plaster: PL, paper: PAPER, leaves: 4 } });
    for (const s of [-1, 1]) { addBox(L.b, s * 4.2 - .06, s * 4.2 + .06, y, y + 3, -3.8, 3.8, PL); for (const v of [y + 1.2, y + 2.3]) addBox(L.d, s * 4.2 - .1, s * 4.2 + .1, v, v + .14, -3.8, 3.8, WOOD); steps(L.b, s * 2.8 - .8, s * 2.8 + .8, 5.7, 7, -.5, y - .45, 3); }
    for (const x of [-4.2, -1.4, 1.4, 4.2]) addBox(L.b, x - .17, x + .17, y + 2.75, y + 3.15, -4, 4, tone(WOOD, .9), 0, { bottom: true });
    roof({ X: 8.75, Z: 6.25, y: y + 3.1, h: 3.4, wx: 7.1, wz: 3.95 });
    addBox(L.b, -1.4, 1.4, y + 2.9, y + 3.7, 4.3, 4.4, 0xcfc8b6); L.d.pushQuad(0, [-1.28, y + 3, 4.42], [1.28, y + 3, 4.42], [1.28, y + 3.6, 4.42], [-1.28, y + 3.6, 4.42], 0x2e2c29, [0, 0, 1]);
  });
  for (const k of ['dormE', 'dormW', 'annex', 'study']) put(H[k], L => { // Dormitories and study halls.
    const h = H[k], w = h.X - .7, xs = line(k === 'study' ? 3 : 5, w * 2 - .6), zz = h.Z - 1.15, y = .85, side = k === 'study' ? ['door', 'open', 'door'] : ['door', 'door', 'open', 'door', 'door'];
    terrace(L, -w - .1, w + .1, -zz - .6, zz + 1.05, -2.6, y - .3); addBox(L.b, -w, w, y - .3, y, -zz - .1, zz + .7, tone(WOOD, .92));
    body(L, { xs, zs: [-zz, zz], y0: y, y1: y + 2.4, r: .14, wood: WOOD, head: .22, sides: { front: side, back: side.map(t => t === 'door' ? 'window' : 'plank'), left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: PAPER } });
    const m = side.indexOf('open'); for (const x of [xs[m], xs[m + 1]]) addBox(L.b, x - .05, x + .05, y, y + 2.3, -zz, zz, PL);
    ends(L, w - .3, zz, y + 2.35, y + 2.88, WOOD);
    gable(L, { ...h, y: y + 2.35, h: h.Z * .64, wx: w - .25, wz: zz + .05 });
  });
  // Gates: three plank doors under one roof, long front gates with rooms on both sides.
  const gate = (h, bays, wz, t, rooms) => put(h, L => {
    const xs = bays, w = xs.at(-1), n = xs.length - 1, c = n / 2 | 0; terrace(L, -w - .4, w + .4, -wz - .4, wz + .4, -2.4, .3); steps(L.b, -1.3, 1.3, wz + .4, wz + 1.3, -.5, .3, 2);
    const wall = Array.from({ length: n }, (_, i) => rooms && i !== c ? i % 2 ? 'window' : 'plaster' : 'open');
    body(L, { xs, zs: [-wz, wz], y0: .3, y1: .3 + t, r: .16, wood: RED, sides: { front: wall, back: wall, left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: PAPER } });
    if (rooms) for (const x of [xs[c], xs[c + 1]]) addBox(L.b, x - .06, x + .06, .3, .3 + t, -wz, wz, PL);
    for (let i = rooms ? c : 0; i < (rooms ? c + 1 : n); i++) for (const s of [-1, 1]) { const a = (xs[i] + xs[i + 1]) / 2, q = (xs[i + 1] - xs[i]) / 2 - .18; if (i === c) addBox(L.b, a + s * q - .05, a + s * q + .05, .45, t, .05, .05 + q, tone(RED, .9)); else addBox(L.b, a + (s < 0 ? -q : .02), a + (s < 0 ? -.02 : q), .45, t, -.05, .05, tone(RED, .95)); }
    ends(L, w, wz, .25 + t, .92 + t, RED);
    gable(L, { ...h, y: .25 + t, h: h.Z * .62, wx: w + .05, wz: wz + .05 });
  });
  gate(H.gate, [-3.9, -1.35, 1.35, 3.9], 1.5, 2.9); gate(H.outW, [-8.5, -5.1, -1.6, 1.6, 5.1, 8.5], 1.8, 2.8, true); gate(H.outE, [-8.2, -5, -1.7, 1.7, 5, 8.2], 2.2, 3.1, true);
  // Tile-capped court walls stepping with the ground.
  for (const [x0, z0, x1, z1] of WALLS) {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 17)), ry = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i < n; i++) { const t = (i + .5) / n; place(L, { x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n, y: ground(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t), ry }, L => {
      const w = l / n, h = 1.75; for (const e of outEdges(0, w, -.22, .22).filter((_, k) => k % 2 === 0)) { e.quad(L.b, 0, e.len, -1.8, .55, .04, 0x9b9486); e.quad(L.b, 0, e.len, .55, 1.3, 0, 0xc4b79c); for (let r = 0; r < 3; r++) e.quad(L.d, 0, e.len, .1 + r * .42, .13 + r * .42, r < 2 ? .05 : .012, 0x7d766a); }
      for (const s of [-1, 1]) L.b.pushQuad(0, [-.05, 1.26, s * .5], [w + .05, 1.26, s * .5], [w + .05, h, 0], [-.05, h, 0], C.tile, [0, .8, s]);
      L.b.pushQuad(0, [-.05, 1.26, -.5], [w + .05, 1.26, -.5], [w + .05, 1.26, .5], [-.05, 1.26, .5], C.tileDark, [0, -1, 0]); L.b.pushQuad(0, [-.05, h + .1, -.12], [w + .05, h + .1, -.12], [w + .05, h + .1, .12], [-.05, h + .1, .12], C.tileDark, [0, 1, 0]);
      for (const s of [-1, 1]) L.d.pushQuad(0, [-.05, h - .1, s * .12], [w + .05, h - .1, s * .12], [w + .05, h + .1, s * .12], [-.05, h + .1, s * .12], C.tileDark, [0, 0, s]);
      for (const x of [0, w]) { L.b.pushTri(0, [x, 1.26, -.5], [x, 1.26, .5], [x, h, 0], 0xb8ad97, [x ? 1 : -1, 0, 0]); L.b.pushQuad(0, [x, -1.8, -.26], [x, -1.8, .26], [x, 1.3, .26], [x, 1.3, -.26], 0xa49a86, [x ? 1 : -1, 0, 0]); }
    }); }
  }
  // Row of old steles in the front yard.
  for (let i = 0; i < 9; i++) { const x = -36.4, z = -1 + i * 2.5, y = ground(x, z), h = 1.45 + (i * 7 % 4) * .14; addBox(L.b, x - .4, x + .4, y - 1, y + .3, z - .6, z + .6, 0x9a9387); addBox(L.b, x - .1, x + .1, y + .3, y + .3 + h, z - .32, z + .32, 0x77756e); addBox(L.d, x - .24, x + .24, y + .3 + h, y + .5 + h, z - .46, z + .46, 0x8d887d); for (let k = -1; k < 2; k++) L.d.pushQuad(0, [x + .11, y + .55, z + k * .17 - .02], [x + .11, y + .55, z + k * .17 + .02], [x + .11, y + .1 + h, z + k * .17 + .02], [x + .11, y + .1 + h, z + k * .17 - .02], 0x55534d, [1, 0, 0]); }
  // Paved axis from the inner gate to the shrine hall.
  for (let i = 0; i < 4; i++) { const z = -28.5 + i * 4.8, y = ground(-22, z + 2.4); addBox(L.b, -24, -21.4, y - 1, y + .1, z, z + 4.8, i % 2 ? 0xaea898 : 0xa39d8e); for (let k = 1; k < 4; k++) L.d.pushQuad(0, [-24, y + .11, z + k * 1.2], [-21.4, y + .11, z + k * 1.2], [-21.4, y + .11, z + k * 1.2 + .04], [-24, y + .11, z + k * 1.2 + .04], 0x7d766a, [0, 1, 0]); }
  const y = ground(-18, -28); addPolyFrustum(L.b, { cx: -18, cz: -28, y0: y - 1, y1: y + 1.3, r0: .4, r1: .14, sides: 6, hex: C.granite }); addPolyFrustum(L.b, { cx: -18, cz: -28, y0: y + 1.3, y1: y + 1.5, r0: .42, r1: .46, sides: 6, hex: C.granite });
  return { L, coll: Object.entries(H).filter(([k]) => !/^(gate|out)/.test(k)).map(([k, h]) => ({ pts: boxPts({ ...h, ry: (h.f || 0) * Math.PI / 2 }, -h.X + 1.3, h.X - 1.3, -h.Z + 1.3, h.Z - 1.3), h: k === 'shrine' || k === 'hall' ? 8 : 5 })).concat(['outW', 'outE'].flatMap(k => [-1, 1].map(s => { const h = H[k]; return [Math.min(h.x + s * 1.8, h.x + s * 8.4), Math.max(h.x + s * 1.8, h.x + s * 8.4), h.z - 2.2, h.z + 2.2, 5].map(v => +v.toFixed(2)); })), WALLS.map(([a, b, c, d]) => [Math.min(a, c) - .3, Math.max(a, c) + .3, Math.min(b, d) - .3, Math.max(b, d) + .3, 1.8].map(v => +v.toFixed(2))).filter(w => Math.min(w[1] - w[0], w[3] - w[2]) < 1)) };
}
