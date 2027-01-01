// Seongnyugul, limestone cave at Uljin: the low mouth in the cliff over the Wangpicheon. Published: the mouth is a small
// gap between big rocks below a cliff, entered bent over, reached from the car park by a path along the river
// (https://www.sidae.com/article/2019082716588075193). Estimated: exact spot (foot of the hill at the end of the mapped
// road, OpenStreetMap ODbL), cliff shape, mouth size, rockfall gallery, terrace, helmet booth, name stone, colours.
import { createLeveled, addBox, addPolyFrustum, addStrut, addBlob, createHeritageBuilder, ribbon, GLOW } from '../leveled-kit.mjs';
import { place, rail, south, north, east, west, plate, lamp, write, hash, mix } from './common.mjs';

const ROCK = [0x9f9b91, 0xaeaaa0, 0x8c887e, 0xa69a84], WET = 0x6c6962, CON = 0x9c998f, PAVE = 0xa9a49a, ST = 0x6f7b7e, ROOF = 0x617a70, OLIVE = [0x55603f, 0x626b48, 0x4a5538], TILE = 0x474b50;
const M0 = 2.1, M1 = 3.9, MH = 1.45; // mouth, metres along z and up

/** Rock face as rows of joints; steps back at ledges, breaks up along vertical cracks. */
function cliff({ b }) {
  const zs = [-19, -17, -15.2, -13.6, -12, -10.2, -8.6, -7, -5.4, -3.8, -2.4, -1, .4, M0 - .5, M0, M1, M1 + .6, 6, 7.6, 9.2, 11, 12.6, 14.4, 16.4, 18.6, 21];
  const pr = [[3.2, -3], [3.1, 0], [3.1, MH], [3.5, 2.7], [4.1, 3.9], [3.9, 5.1], [4.7, 6.4], [5.6, 7.2], [5.7, 8.7], [7.2, 9.7], [9.6, 10], [11, 11.7], [15, 12.3], [18.5, 13.4], [22.5, 13], [26, 9.5]];
  const at = (i, j) => {
    const z = zs[i], [x, y] = pr[j], end = Math.max(0, Math.abs(z - 1) - 8) / 12, low = 1 - .62 * end ** 1.6, near = z > M0 - .6 && z < M1 + .7 && j < 3;
    const crack = near ? 0 : (hash(i, 0, 3) - .35) * 1.5 + (hash(i, Math.floor(j / 2), 5) - .5) * .9;
    // Below its crest the face runs into the hill at both ends.
    return [x + crack * (j > 9 ? 1.6 : 1) + end * end * 3.2 + (near ? 0 : (hash(i, j) - .5) * .5), y > 0 ? y * low + (near ? 0 : (hash(i, j, 11) - .5) * .8) : y, z + (near ? 0 : (hash(i, j, 21) - .5) * .7)];
  };
  for (let i = 0; i + 1 < zs.length; i++) for (let j = 0; j + 1 < pr.length; j++) {
    if (zs[i] === M0 && j === 1) continue;
    const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], v = hash(i, j, 31);
    let c = ROCK[Math.floor(hash(i, Math.floor(j / 3), 17) * 4)]; if (hash(i, j, 40) > .82) c = mix(c, 0xa88c62, .45); if (j < 3) c = mix(c, WET, .35);
    if (j >= 9 && hash(i, j, 50) > .45) c = mix(c, 0x7d7a58, .6);
    c = mix(c, v > .5 ? 0xc4c0b6 : 0x6d6a63, Math.abs(v - .5) * .5);
    b.pushTri(0, p, q, r, c, up(p, q, r)); b.pushTri(0, p, r, s, mix(c, 0x7d7a72, .18), up(p, r, s));
  }
  // Close both ends down into the hill.
  for (const [i, n] of [[0, -1], [zs.length - 1, 1]]) for (let j = 1; j + 1 < pr.length; j++) { const p = at(i, j), q = at(i, j + 1); b.pushQuad(0, [p[0], -4, p[2]], p, q, [q[0], -4, q[2]], mix(ROCK[j % 4], WET, .3), [0, 0, n]); }
}
/** Faceted boulder in the tones of the cliff. */
function boulder(b, o) {
  const t = createHeritageBuilder({}); addBlob(t, o); const { pos, idx } = t.buckets[0], at = i => pos.slice(i * 3, i * 3 + 3);
  for (let i = 0; i < idx.length; i += 3) { const p = [at(idx[i]), at(idx[i + 1]), at(idx[i + 2])], m = [0, 1, 2].map(k => p[0][k] + p[1][k] + p[2][k] - 3 * [o.x, o.y, o.z][k]), v = hash(i, o.seed); b.pushTri(0, ...p, mix(ROCK[o.seed % 3], v > .5 ? 0xc0bcb1 : 0x6a6760, .1 + Math.abs(v - .5) * .5), m.map((q, k) => q / [o.rx, o.ry, o.rz][k])); }
}
const up = (a, b, c) => { const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (n[0] - n[1] > 0) n = n.map(x => -x); return n; };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .93, metal: 0 }, emissive: [1, .84, .56], seed: 14 }), { b, d } = L;
  cliff(L);
  // Passage behind the mouth: narrow, falling away, one lamp lit inside.
  { const x0 = 3.05, x1 = 6.3, D = 0x3b3833, D2 = 0x55514a, y1 = MH, f = .02;
    b.pushQuad(0, [x0, 0, M0], [x1, f, M0 + .3], [x1, 1.1, M0 + .3], [x0, y1, M0], D2, [0, 0, 1]); b.pushQuad(0, [x0, 0, M1], [x1, f, M1 - .3], [x1, 1.1, M1 - .3], [x0, y1, M1], D, [0, 0, -1]);
    b.pushQuad(0, [x0, y1, M0], [x1, 1.1, M0 + .3], [x1, 1.1, M1 - .3], [x0, y1, M1], D, [0, -1, 0]); b.pushQuad(0, [x0, 0, M0], [x1, f, M0 + .3], [x1, f, M1 - .3], [x0, 0, M1], D2, [0, 1, 0]);
    b.pushQuad(0, [x1, f, M0], [x1, f, M1], [x1, y1, M1], [x1, y1, M0], 0x24211e, [-1, 0, 0]); lamp(b, 5.6, .98, M1 - .32, 0xcaa468, .12); lamp(b, 4.3, 1.22, M0 + .16, 0xcaa468, .09); }
  // Boulders wedged round the mouth.
  for (const [x, y, z, rx, ry, rz] of [[2.95, .5, M0 - .55, .8, .85, .65], [2.8, .35, M1 + .7, .85, .75, .8], [2.95, MH + .55, 3, .75, .62, 1.55], [3.05, 1.5, M0 - .75, .7, .75, .7], [3.05, 1.35, M1 + .95, .7, .85, .75], [2.6, .2, -.2, .7, .5, .8], [2.5, .2, 6.2, .8, .6, .9], [2.7, .3, 8.6, .9, .7, 1.1]])
    boulder(b, { x, y, z, rx, ry, rz, jit: .2, sub: 1, seed: Math.round(z * 9 + 60), flattenBottom: 1 });
  // Steel gate folded open, low headroom bar with a padded strip, rail to hold.
  for (const y of [0, 1.3]) addBox(b, 1.9, 2.75, y + .04, y + .1, M1 + .02, M1 + .08, ST); for (let k = 0; k < 6; k++) addStrut(k % 2 ? d : b, [1.93 + k * .16, .06, M1 + .05], [1.93 + k * .16, 1.36, M1 + .05], .02, ST);
  addStrut(b, [2.4, MH - .06, M0 - .1], [2.4, MH - .06, M1 + .1], .07, 0xbd9a3a); for (let k = 0; k < 4; k++) addBox(d, 2.31, 2.49, MH - .15, MH + .03, M0 + .1 + k * .45, M0 + .3 + k * .45, 0x33332f);
  rail(L, [[2.6, 0, M0 - .1], [.4, 0, M0 - .1]], { h: .95, hex: ST }); 
  // Terrace held up on a stone wall above the river bank.
  const X0 = -5.4, Z0 = -4, Z1 = 14.5;
  b.pushQuad(0, [X0, 0, Z0], [3.4, 0, Z0], [3.4, 0, Z1], [X0, 0, Z1], PAVE, [0, 1, 0]);
  for (let x = X0 + 1.1; x < 3; x += 1.1) d.pushQuad(0, [x, .012, Z0], [x + .03, .012, Z0], [x + .03, .012, Z1], [x, .012, Z1], 0x8d887e, [0, 1, 0]); for (let z = Z0 + 1.1; z < Z1; z += 1.1) d.pushQuad(0, [X0, .012, z], [3, .012, z], [3, .012, z + .03], [X0, .012, z + .03], 0x8d887e, [0, 1, 0]);
  const block = (e, h0) => { const n = Math.ceil(e.len / 1.35), rows = 4; for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) { const a = Math.max(0, (k - (r % 2) * .5) * e.len / n), c = Math.min(e.len, (k + 1 - (r % 2) * .5) * e.len / n); if (c > a) e.quad(b, a, c, h0 * (r + 1) / rows - .25, h0 * r / rows - .25, 0, mix(0x8f8b81, 0x6f6c64, hash(k, r, e.len))); } e.bar(b, 0, e.len, -.25, .12, -.4, .1, CON); };
  block(west(Z0, Z1, X0), -7); block(north(X0, .4, Z0), -6); block(south(X0, 3.4, Z1), -6);
  rail(L, [[.2, .1, Z0 + .1], [X0 + .2, .1, Z0 + .1], [X0 + .2, .1, Z1 - .1], [2.6, .1, Z1 - .1]], { h: 1.1, hex: ST, mid: 3 });
  // Rockfall gallery from the road end: deck on a wall, posts on the river side, roof sloped off the cliff.
  const G0 = -21, G1 = -.6, gx0 = .3, gx1 = 3.3;
  b.pushQuad(0, [gx0, .02, G0], [gx1 + .6, .02, G0], [gx1 + .6, .02, Z0], [gx0, .02, Z0], PAVE, [0, 1, 0]); { const e = west(G0, Z0, gx0); block(e, -5); } north(gx0, gx1 + .6, G0).quad(b, 0, 3.6, -4, .02, 0, CON);
  const N = 8; for (let k = 0; k <= N; k++) { const z = G0 + .3 + (G1 - G0 - .6) * k / N; addBox(b, gx0 + .12, gx0 + .3, 0, 2.62, z - .09, z + .09, ST); addStrut(b, [gx0 + .1, 2.6, z], [gx1 + .4, 3.35, z], .09, ST); addStrut(d, [gx0 + .2, 1.9, z], [gx0 + 1, 2.72, z], .05, ST); addBox(d, gx0 + .05, gx0 + .37, 0, .05, z - .18, z + .18, 0x8f979a); if (k % 2) lamp(b, 1.9, 2.72, z + .2, 0xcfc09a, .13); }
  { const lo = [gx0 - .35, 2.62], hi = [gx1 + .9, 3.52]; b.pushQuad(0, [...lo, G0 - .3], [...hi, G0 - .3], [...hi, G1 + .3], [...lo, G1 + .3], ROOF, [-.24, .97, 0]); b.pushQuad(0, [lo[0], lo[1] - .1, G0 - .3], [hi[0], hi[1] - .1, G0 - .3], [hi[0], hi[1] - .1, G1 + .3], [lo[0], lo[1] - .1, G1 + .3], 0xaaa99f, [.24, -.97, 0]);
    b.pushQuad(0, [...lo, G0 - .3], [...lo, G1 + .3], [lo[0], lo[1] - .14, G1 + .3], [lo[0], lo[1] - .14, G0 - .3], 0x4f665d, [-1, 0, 0]); for (const [z, n] of [[G0 - .3, -1], [G1 + .3, 1]]) b.pushQuad(0, [...lo, z], [...hi, z], [hi[0], hi[1] - .14, z], [lo[0], lo[1] - .14, z], 0x4f665d, [0, 0, n]);
    const sl = (hi[1] - lo[1]) / (hi[0] - lo[0]); for (let z = G0; z < G1; z += .75) d.pushQuad(0, [lo[0], lo[1] + .03, z], [hi[0], hi[1] + .03, z], [hi[0], hi[1] + .03, z + .06], [lo[0], lo[1] + .03, z + .06], 0x546b61, [-sl, 1, 0]); }
  rail(L, [[gx0 + .15, 0, G0 + .3], [gx0 + .15, 0, Z0]], { h: 1.05, hex: ST, gap: 2.45 });
  // Landing at the north end, steps east to the road, a name board over the gallery.
  const Q = G0 - 2.4; plate(b, gx0, 4.5, -5, .02, Q, G0, CON, false); for (let k = 0; k < 7; k++) plate(b, 4.5 + k * .34, 4.84 + k * .34, -4, -.02 - (k + 1) * .17, Q, G0 - .3, CON, false);
  rail(L, [[gx0 + .15, 0, G0 + .3], [gx0 + .15, 0, Q + .1], [4.5, 0, Q + .1], [6.88, -1.2, Q + .1]], { h: 1.05, hex: ST });
  addBox(b, gx0 - .2, gx1 + .7, 3.6, 4.7, G0 - .5, G0 - .32, 0x6c5643); write(b, north(gx0 - .2, gx1 + .7, G0 - .5), '성류굴', { s: .72, y: 3.78, size: .72, o: .03, hex: 0xd8d3c4, w: .07 }); for (const x of [gx0 + .1, gx1 + .4]) addBox(b, x - .1, x + .1, -1, 3.6, G0 - .5, G0 - .32, 0x6c5643);
  // Helmet booth with a tiled roof, and shelves of helmets.
  place(L, { x: -2.9, z: 11.2 }, () => {
    const s = 1.7, t = 1.45; for (const e of [south(-s, s, t), east(-t, t, s), west(-t, t, -s)]) { e.quad(b, 0, e.len, 0, 2.5, 0, 0xcfc9ba); e.quad(b, 0, e.len, 0, .6, .02, 0x8b8579); }
    const e = north(-s, s, -t); e.quad(b, 0, 3.4, 0, 1, 0, 0x7d654e); e.quad(b, 0, 3.4, 2.2, 2.5, 0, 0x7d654e); for (const q of [0, 3.2]) e.quad(b, q, q + .2, 1, 2.2, 0, 0x7d654e); e.quad(b, .2, 3.2, 1, 2.2, -.05, 0x6c6250, GLOW); e.bar(b, 0, 3.4, .95, 1.03, 0, .35, 0x9a7b5b);
    for (let k = 0; k < 6; k++) addPolyFrustum(k % 2 ? d : b, { cx: 1.4 - k * .52, cz: -t - .18, y0: 1.03, y1: 1.22, r0: .15, r1: .07, sides: 7, hex: k % 3 ? 0xc9a63a : 0xc8c6bd });
    const X = 2.35, Z = 2.1, y0 = 2.42, y1 = 3.75, R = 1; // hipped tile roof with ridge rolls
    for (const g of [1, -1]) { b.pushQuad(0, [-X, y0, g * Z], [X, y0, g * Z], [R, y1, 0], [-R, y1, 0], TILE, [0, Z, g * (y1 - y0)]); b.pushTri(0, [g * X, y0, -Z], [g * X, y0, Z], [g * R, y1, 0], 0x51555a, [y1 - y0, X - R, 0].map((v, i) => i ? v : v * g)); for (const q of [1, -1]) addStrut(b, [g * X, y0 + .05, q * Z], [g * R, y1 + .05, 0], .08, 0x5d6166); b.pushQuad(0, [-X, y0, g * Z], [X, y0, g * Z], [X, y0 - .14, g * Z], [-X, y0 - .14, g * Z], 0x5b4636, [0, 0, g]); b.pushQuad(0, [g * X, y0, -Z], [g * X, y0, Z], [g * X, y0 - .14, Z], [g * X, y0 - .14, -Z], 0x5b4636, [g, 0, 0]); }
    addStrut(b, [-R, y1 + .06, 0], [R, y1 + .06, 0], .11, 0x5d6166); b.pushQuad(0, [-X, y0 - .1, -Z], [X, y0 - .1, -Z], [X, y0 - .1, Z], [-X, y0 - .1, Z], 0x7d654e, [0, -1, 0]);
    for (let k = -8; k <= 8; k++) for (const g of [1, -1]) { const x = k * .27, t = Math.min(1, (X - Math.abs(x)) / (X - R)); ribbon(d, [[x, y0 + .04, g * Z], [x, y0 + (y1 - y0) * t + .04, g * Z * (1 - t)]], .07, 0x62666b, { across: [1, 0, 0] }); }
  });
  // Name stone beside the mouth, benches.
  addPolyFrustum(b, { cx: -.6, cz: 7.2, y0: -.05, y1: .4, r0: 1.25, r1: 1.05, sides: 7, hex: 0x85817a });
  b.pushQuad(0, [-1.35, .4, 6.4], [-1.35, 3.1, 6.65], [-1.35, 3.35, 7.5], [-1.35, .4, 8], 0xa19d94, [-1, 0, 0]);
  for (const [p, q] of [[[6.4, 6.65], [.4, 3.1]], [[8, 7.5], [.4, 3.35]]]) b.pushQuad(0, [-1.35, q[0], p[0]], [-1.35, q[1], p[1]], [-.6, q[1] - .2, p[1]], [-.25, q[0], p[0]], 0x8b877e, [0, 0, p[0] < 7 ? -1 : 1]);
  b.pushQuad(0, [-1.35, 3.1, 6.65], [-1.35, 3.35, 7.5], [-.6, 3.15, 7.5], [-.6, 2.9, 6.65], 0xb0aca2, [0, 1, 0]); b.pushQuad(0, [-.25, .4, 6.4], [-.25, .4, 8], [-.6, 3.15, 7.5], [-.6, 2.9, 6.65], 0x8b877e, [1, 0, 0]);
  { const e = west(6.4, 8, -1.35); [...'성류굴'].forEach((c, i) => write(b, e, c, { s: .5, y: 2.35 - i * .78, size: .6, o: .02, hex: 0x3f3a33, w: .065 })); }
  for (const z of [.2, 3.4]) { plate(b, -4.4, -3.95, .42, .5, z, z + 1.8, 0x8f7050); for (const q of [.15, 1.5]) addBox(b, -4.35, -4, 0, .42, z + q, z + q + .15, 0x85817a); }
  // Arborvitae and brush rooted on the ledges.
  for (let k = 0; k < 26; k++) { const z = -16.5 + k * 1.38 + (hash(k) - .5), hi = k % 3, end = Math.max(0, Math.abs(z - 1) - 8) / 12, low = 1 - .62 * end ** 1.6, x = [6.2, 9.4, 13.5][hi] + end * end * 3.2 + hash(k, 1) * 1.2, y = [7.7, 10.3, 12.3][hi] * low, r = .7 + hash(k, 2) * .75; addBlob(b, { x, y: y + r * .45, z, rx: r, ry: r * (1.05 + hash(k, 3) * .5), rz: r, hex: OLIVE[k % 3], jit: .22, sub: 1, seed: k + 3 }); }
  return L;
}
