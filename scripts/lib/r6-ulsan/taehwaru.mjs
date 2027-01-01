// Taehwaru, the riverside pavilion rebuilt in 2014 on the cliff over the Taehwa.
// Sources: main pavilion 233.28 m2, 7 by 4 bays with one-column brackets, gatehouse 106.56 m2,
// small gate 7.29 m2: https://mbiz.heraldcorp.com/article/108066 . Position:
// https://www.ktriptips.com/kor/tourspot/2502631 . Plans and angles: OpenStreetMap footprints (ODbL).
// 21.6 by 10.8 m gives the published area. Heights, stone base, railing and colours are estimated.
import { addBox, createLeveled, ribbon, slab } from '../leveled-kit.mjs';
import { giwaRoof, lerp, part, post, prism, range, stair } from './shared.mjs';

const RED = 0x7c4a3f, GREEN = 0x4f7d6d, BLUE = 0x4a6b86, STONE = 0xbdb8ab, STONE2 = 0xa8a396, FLOOR = 0x8d6a4c;
const HX = 10.8, HZ = 5.4, BASE = 1.1, DECK = 3.5, CAP = 7.3;

function hall(L) {
  const { b, d } = L;
  // Cut stone base; it reaches down the river slope.
  const ring = (x, z) => [[-x, -z], [x, -z], [x, z], [-x, z]];
  prism(b, ring(14.6, 8.9), -6, .45, STONE2, { top: STONE });
  prism(b, ring(12.6, 7.1), .45, BASE, STONE, { top: 0xc6c1b5 });
  for (const s of [-1, 1]) for (const y of [-.9, -.2]) { ribbon(d, [[-14.6, y, s * 8.92], [14.6, y, s * 8.92]], .04, 0x8f8a7e); ribbon(d, [[s * 14.62, y, -8.9], [s * 14.62, y, 8.9]], .04, 0x8f8a7e); }
  for (let i = -7; i <= 7; i++) for (const s of [-1, 1]) ribbon(d, [[i * 1.95, -.2, s * 8.92], [i * 1.95, .45, s * 8.92]], .04, 0x8f8a7e, { across: [1, 0, 0] });
  const xs = range(8).map(i => -HX + i * HX * 2 / 7), zs = range(5).map(i => -HZ + i * HZ / 2);
  for (const [i, x] of xs.entries()) for (const [j, z] of zs.entries()) {
    const rim = i % 7 === 0 || j % 4 === 0;
    addBox(b, x - .42, x + .42, BASE, BASE + .22, z - .42, z + .42, STONE);
    post(b, x, z, BASE + .22, DECK - .3, .27, RED, rim ? 8 : 6);
    if (!rim && j !== 1 && j !== 3) continue;           // open middle: two inner rows carry the roof
    if (rim || i % 2) post(b, x, z, DECK, CAP, .25, RED, 8, .23);
  }
  // Floor with its edge beam, and the railing on goose-neck posts.
  const DX = HX + .95, DZ = HZ + .95;
  addBox(b, -DX, DX, DECK - .34, DECK, -DZ, DZ, FLOOR, 0, { bottom: true });
  for (const s of [-1, 1]) {
    ribbon(d, [[-DX, DECK - .17, s * (DZ + .01)], [DX, DECK - .17, s * (DZ + .01)]], .16, GREEN);
    ribbon(d, [[s * (DX + .01), DECK - .17, -DZ], [s * (DX + .01), DECK - .17, DZ]], .16, GREEN);
  }
  const rail = (p, q) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(len / 1.05), at = (t, y) => [lerp(p[0], q[0], t), DECK + y, lerp(p[1], q[1], t)];
    const along = [(q[0] - p[0]) / len, 0, (q[1] - p[1]) / len];
    ribbon(b, [at(0, .27), at(1, .27)], .5, 0x7a4c3a);
    ribbon(b, [at(0, 1.02), at(1, 1.02)], .11, RED);
    ribbon(d, [at(0, .7), at(1, .7)], .06, RED);
    for (let i = 0; i <= n; i++) ribbon(b, [at(i / n, .5), at(i / n, 1)], .1, GREEN, { across: along });
    for (let i = 0; i < n; i++) ribbon(d, [at((i + .25) / n, .27), at((i + .75) / n, .27)], .16, 0x3d2c26, { across: [0, 1, 0] });
  };
  const rx = DX - .1, rz = DZ - .1;
  rail([-rx, rz], [rx, rz]); rail([rx, rz], [rx, -rz]); rail([-rx, -rz], [-rx, rz]);
  rail([-rx, -rz], [-1.6, -rz]); rail([1.6, -rz], [rx, -rz]);   // gap for the stair on the landward side
  stair(b, 0, -DZ, [0, -1], 2.9, BASE, DECK, 4, STONE, { cheek: .3 });
  stair(b, 0, -8.9, [0, -1], 7, -.05, .45, .9, STONE);
  // Tie beams, frieze and brackets.
  for (const s of [-1, 1]) {
    addBox(b, -HX, HX, CAP - .75, CAP - .35, s * HZ - .1, s * HZ + .1, GREEN, 0, { bottom: true });
    addBox(b, s * HX - .1, s * HX + .1, CAP - .75, CAP - .35, -HZ, HZ, GREEN, 0, { bottom: true });
    addBox(b, -HX - .3, HX + .3, CAP + .55, CAP + .85, s * HZ - .16, s * HZ + .16, 0x5c7f70, 0, { bottom: true });
    addBox(b, s * HX - .16, s * HX + .16, CAP + .55, CAP + .85, -HZ - .3, HZ + .3, 0x5c7f70, 0, { bottom: true });
    ribbon(d, [[-HX, CAP - .55, s * (HZ + .12)], [HX, CAP - .55, s * (HZ + .12)]], .1, 0xb9785a);
    ribbon(d, [[s * (HX + .12), CAP - .55, -HZ], [s * (HX + .12), CAP - .55, HZ]], .1, 0xb9785a);
  }
  const bracket = (x, z, ox, oz) => {
    const w = (k, along) => ox ? [k, along] : [along, k];
    const box = (o, a, y0, y1, hex, k = b) => { const [p, q] = w(o, a); addBox(k, x + ox * .1 - p, x + ox * .1 + p, CAP + y0, CAP + y1, z + oz * .1 - q, z + oz * .1 + q, hex, 0, { bottom: true }); };
    box(.3, .3, 0, .2, 0xb9785a); box(.62, .13, .2, .42, BLUE); box(.95, .12, .42, .62, GREEN);
    box(.13, .75, .26, .5, 0xa8674e, d);
  };
  for (const [i, x] of xs.entries()) for (const s of [-1, 1]) if (i % 7) bracket(x, s * HZ, 0, s);
  for (const [j, z] of zs.entries()) for (const s of [-1, 1]) if (j % 4) bracket(s * HX, z, s, 0);
  for (const s of [-1, 1]) for (const v of [-1, 1]) { bracket(s * HX, v * HZ, s, 0); bracket(s * HX, v * HZ, 0, v); }
  for (const x of xs.slice(1, -1)) addBox(b, x - .16, x + .16, CAP + .1, CAP + .55, -HZ, HZ, RED, 0, { bottom: true, top: false });
  slab(b, ring(HX, HZ), CAP + .95, 0x4a6a5e, { down: true });
  // Name boards on both long sides, as blank panels.
  for (const s of [-1, 1]) { addBox(b, -1.7, 1.7, CAP - .3, CAP + .85, s * (HZ + .75), s * (HZ + .85), 0x2c3030, 0, { bottom: true }); ribbon(d, [[-1.75, CAP + .85, s * (HZ + .87)], [1.75, CAP + .85, s * (HZ + .87)]], .1, 0xa8674e); ribbon(d, [[-1.75, CAP - .3, s * (HZ + .87)], [1.75, CAP - .3, s * (HZ + .87)]], .1, 0xa8674e); }
  giwaRoof(L, { ex: 13.7, ez: 8.3, rx: 9.6, hx: HX, hz: HZ, eave: CAP + .55, ridge: 13.2, split: .5, lift: .75, nx: 12, rows: .5, ridgeH: .75, rise: .5 });
}

/** Five-bay gatehouse, the three middle bays with double doors. */
function gate(L) {
  const { b, d } = L, w = 7.4, h = 3.6, c = 3.7;
  addBox(b, -8.1, 8.1, -2.5, .3, -3.9, 3.9, STONE2);
  for (let i = 0; i <= 5; i++) for (const z of [-h, 0, h]) if (z || i > 0 && i < 5) post(b, -w + i * 2.96, z, .3, c, .2, RED, 6);
  for (const s of [-1, 1]) {
    // End rooms: white plaster between timbers.
    addBox(b, s * 4.44, s * w, .3, c - .1, -h + .1, h - .1, 0xd5d0c2);
    for (const z of [-h, h]) { ribbon(d, [[s * 4.44, 1.15, z], [s * w, 1.15, z]], .14, RED); ribbon(d, [[s * 5.92 - .6, 2.1, z * .98], [s * 5.92 + .6, 2.1, z * .98]], .9, 0x7d5a45); }
    ribbon(d, [[s * (w - .08), 1.15, -h], [s * (w - .08), 1.15, h]], .14, RED);
    addBox(b, -w - .2, w + .2, c - .25, c + .1, s * h - .12, s * h + .12, GREEN, 0, { bottom: true });
    addBox(b, s * w - .1, s * w + .1, c - .25, c + .1, -h, h, GREEN, 0, { bottom: true });
  }
  for (const i of [-1, 0, 1]) for (const v of [-1, 1]) {
    const x = i * 2.96 + v * .68;
    addBox(b, x - .64, x + .64, .4, 3.1, -.06, .06, 0x74493a);
    for (const y of [.9, 1.7, 2.5]) for (const s of [-1, 1]) ribbon(d, [[x - .6, y, s * .08], [x + .6, y, s * .08]], .09, 0x4b3a34);
  }
  addBox(b, -4.44, 4.44, 3.1, c, -.09, .09, 0xc9b98f);
  giwaRoof(L, { kind: 'matbae', ex: 9.4, ez: 4.7, rx: 9.2, hx: w, hz: h, eave: c - .05, ridge: 6.6, lift: .3, nx: 6, rows: .6, rise: .4, gable: 0xcfc8b6 });
}

function smallGate(L) {
  const { b } = L;
  addBox(b, -1.7, 1.7, -2, .15, -1.7, 1.7, STONE2);
  for (const x of [-1.35, 1.35]) for (const z of [-1.35, 1.35]) post(b, x, z, .15, 2.7, .15, RED, 6);
  for (const s of [-1, 1]) addBox(b, s * .02, s * 1.25, .2, 2.5, -.05, .05, 0x74493a);
  addBox(b, -1.5, 1.5, 2.55, 2.8, -1.45, 1.45, GREEN, 0, { bottom: true });
  giwaRoof(L, { kind: 'matbae', ex: 2.3, ez: 2.2, rx: 2.3, hx: 1.35, hz: 1.35, eave: 2.7, ridge: 4.2, lift: .15, nx: 2, rows: .6, rise: .3, ridgeH: .4, gable: 0xcfc8b6 });
}

export function build() {
  const L = createLeveled({ flat: true, seed: 61 }), A = Math.PI / 4;
  part(L, hall, A, 0, 0);
  part(L, gate, A + Math.PI / 2, 24.6, 3.2, .3);       // footprints next to the pavilion, seen from its centre
  part(L, smallGate, A, -5.7, -27.6, .5);
  return L;
}
