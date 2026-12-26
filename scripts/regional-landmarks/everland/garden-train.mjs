// Four Seasons Garden inside the loop of the Festival Train: beds, pergola, fountain, sleepers and rails, and the open station.
import { PI, sin, cos, WALL, LIT, builder, levelled, smooth, frames, steelTrack, bar, box, prism, lathe, pool } from './kit.mjs';
import { place, circle } from './plan.mjs';

const at = place(-100, 247);
// OpenStreetMap way 614628723, metres from the anchor.
const PLAN = [[-45.6, -43], [-54, -41], [-63.6, -34], [-65.9, -26], [-66.4, 6], [-63.5, 15], [-62.6, 32], [-58.6, 38.6], [-50, 41.8], [-20, 42.8], [20, 43.4], [36.1, 43.4], [50.4, 40], [58.4, 32.4], [62, 24.6], [62.8, 4], [62.9, -22.7], [59.6, -30], [54.8, -35.4], [48, -38.6], [40, -41], [31.8, -41.5], [0, -42.2], [-25.9, -42.8]];
export const LEVEL = .42;
export const way = () => smooth(PLAN.map(([x, z]) => [x, LEVEL, z]), 1.5, true);
export const garden = {
  build() {
    const b = builder(1979), P = way(), F = frames(P, P.map(() => [0, 1, 0])), n = P.length;
    const lawn = PLAN.map(([x, z]) => [x * .955, z * .94]); prism(b, lawn, -4, .06, '#8b8173', { roofHex: '#b9ae9b' });
    for (let i = 0; i < n; i++) { const f = F[i], h = F[(i + 1) % n], q = (e, r, u) => e.at(r, u - LEVEL); b.pushQuad(WALL, q(f, -1.1, .2), q(f, 1.1, .2), q(h, 1.1, .2), q(h, -1.1, .2), i % 3 ? '#8d867b' : '#99917f'); for (const s of [-1, 1]) { const k = [q(f, s * 1.1, .2), q(f, s * 1.7, -1.6), q(h, s * 1.7, -1.6), q(h, s * 1.1, .2)]; b.pushQuad(WALL, ...(s > 0 ? k : k.reverse()), '#7d766b'); } }
    steelTrack(b, F, { gauge: .62, rail: .045, spine: 0, hex: '#8f9396', spineHex: '#5d4a3a', tieEvery: 1 });
    const bed = (pts, hex, h = .34) => prism(b, pts, -.4, h, '#cdbf9f', { roofHex: hex }), BLOOM = ['#d9574f', '#f0b63c', '#c65b92', '#f3ead2', '#8a5fae', '#ef8a4d'];
    // West half: ring walk round the pergola and its beds.
    const p = [-36, -3]; for (let i = 0; i < 12; i++) { const a0 = i / 12 * 2 * PI + .06, a1 = (i + 1) / 12 * 2 * PI - .06, R = (r, a) => [p[0] + r * cos(a), p[1] + r * sin(a)]; bed([R(12.4, a0), R(12.4, a1), R(15.4, a1), R(15.4, a0)], BLOOM[i % 6]); }
    for (const x of [-11, -5.5, 0, 5.5, 11]) { for (const [u, v, w] of [[1, 0, 1], [0, 1, 1]]) { const c = d => (u ? [p[0] + x, 0, p[1] + d] : [p[0] + d, 0, p[1] + x]), l = Math.sqrt(Math.max(0, 12.2 ** 2 - x * x)); if (l < 2) continue; bar(b, c(-l).map((q, k) => (k === 1 ? 3.1 : q)), c(l).map((q, k) => (k === 1 ? 3.1 : q)), .22, '#e9bd38', { r2: .3 }); for (let d = -l; d <= l + .1; d += Math.max(2.4, l / 3)) bar(b, c(d).map((q, k) => (k === 1 ? 0 : q)), c(d).map((q, k) => (k === 1 ? 3 : q)), .13, '#e0b02e'); } }
    box(b, p[0] - 5, p[0] + 5, 0, 3.6, p[1] - 4, p[1] + 4, '#dfe6e8', { roofHex: '#9fb1b7' }); b.pushQuad(LIT, [p[0] + 3, .4, p[1] + 4.04], [p[0] + 3, .4, p[1] + 4.04], [p[0] - 3, 3, p[1] + 4.04], [p[0] - 3, 3, p[1] + 4.04], '#ffe9bd');
    // Fountain in the middle walk.
    const f = [-4.8, -3]; pool(b, circle(7.4, 24, ...f), .42, { hex: '#5a9a98', rim: .3, rimHex: '#d8cbb0', w: .7, depth: 3 }); lathe(b, ...f, [[2, 0], [1.8, 1.4], [2.6, 1.7], [.7, 1.8], [.5, 3.4], [1.5, 3.7], [.4, 3.9], [.3, 5.2], [.05, 6]], ['#b3563f', '#c4664c', '#b3563f', '#c4664c', '#b3563f', '#d8a24a', '#c4664c', '#d8a24a'], { sides: 16 });
    // East half: strips of flowers between low hedges, bending like the beds in the picture.
    for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) { const x0 = 9 + i * 4.6, z0 = -31 + k * 10.4, s = 1.4 * sin(i * .9 + k), x1 = x0 + 3.5, z1 = z0 + 8.2; if (x1 > 50 || i === 4 && k > 1 && k < 4) continue; bed([[x0 + s, z0], [x1 + s, z0], [x1 - s, z1], [x0 - s, z1]], BLOOM[(i + k * 2) % 6], .3 + .12 * ((i + k) % 2)); bar(b, [x0 + s, .5, z0], [x0 - s, .5, z1], .18, '#5f8a48', { r2: .3 }); }
    box(b, 27.6, 32.6, -.5, .5, -10, 8.6, '#c9b896');
    for (const [x, z] of [[4, -28], [4, 24], [-14, -30], [-14, 26], [-58, -28], [-56, 30], [54, -26], [54, 26], [-20, 34], [20, 35], [-40, 34], [40, 34]]) { lathe(b, x, z, [[1.1, 0], [1.2, .6], [.9, 1.8], [.05, 4]], ['#c9b896', '#4f7f42', '#5d8f4c'], { sides: 9 }); }
    // Lamp posts along the walks.
    for (let i = 0; i < 16; i++) { const x = -56 + i * 7.4, z = i % 2 ? 31.6 : -34.4; bar(b, [x, -.4, z], [x, 3.6, z], .06, '#3f4a44'); lathe(b, x, z, [[.05, 3.5], [.26, 3.8], [.2, 4.2], [.02, 4.4]], '#ffe6b0', { sides: 7, bucket: LIT }); }
    // Station on the north side: platform and a striped canopy.
    box(b, -36, -16, -1.4, .75, -39.8, -36.8, '#c9b896', { roofHex: '#d9cbab' });
    for (let i = 0; i <= 5; i++) { bar(b, [-35.4 + i * 3.8, .7, -37.4], [-35.4 + i * 3.8, 3.8, -37.4], .11, '#8f3f2f'); }
    for (let i = 0; i < 10; i++) { const x0 = -36.4 + i * 2.08, q = [[x0, 3.6, -36.2], [x0 + 2.08, 3.6, -36.2], [x0 + 2.08, 4.5, -41.4], [x0, 4.5, -41.4]]; b.pushQuad(WALL, ...q, i % 2 ? '#d8574a' : '#f6efdf'); b.pushQuad(WALL, ...q.reverse(), '#e9dfca'); }
    for (const z of [-36.3, -41.3]) bar(b, [-36.4, z < -40 ? 4.4 : 3.5, z], [-15.6, z < -40 ? 4.4 : 3.5, z], .1, '#8f3f2f');
    for (let i = 0; i < 7; i++) bar(b, [-34 + i * 2.8, 3.3, -36.4], [-34 + i * 2.8, 3.5, -36.4], .12, '#ffe2a6', { bucket: LIT, caps: true });
    return b;
  },
  site: () => ({ id: 'everland-festival-train', name: '에버랜드 포시즌스 가든과 페스티벌 트레인', en: 'Everland Four Seasons Garden and Festival Train', ...at, footprint: [[-69.6, -27], [-66, -37], [-54, -45], [-26, -46], [33, -44.8], [50, -41.6], [62, -31.6], [66, -22], [66, 25], [61.6, 34.6], [52, 43.4], [37, 46.6], [-20, 46], [-51, 45], [-61, 41], [-66, 33], [-69.6, 8]], pads: levelled(at.lat, at.lon, PLAN.map(([x, z]) => [x * 1.1, z * 1.14])), coll: [{ pts: circle(8.2, 12, -4.8, -3), h: .7 }, [-41, -31, -7, 1, 3.6]],
    notes: 'Original procedural model by scripts/regional-landmarks/everland/garden-train.mjs, the train by movers.mjs in the same folder. Line of the track: OpenStreetMap (ODbL) way 614628723. Miniature railway of 1979: https://coasterpedia.net/wiki/Everland. The yellow pergola, the ring walk, the round fountain with its red centre, the striped beds to the east and white kiosks follow the satellite picture (Esri World Imagery, viewed only). Estimates: heights, gauge, planting, station and lights. The ground is levelled inside the track. No logos or lettering.' }),
};
