// Daegu Modern History Museum: former bank of 1932, two storeys, reinforced
// concrete, granite below and pale tile above, porches south and west.
import { addBox, addPolyFrustum, createLeveled, GLOW } from '../leveled-kit.mjs';
import { group, wall, opening, box4 } from './parts.mjs';

const TILE = 0xc7b695, TILE2 = 0xb7a482, STONE = 0xb9b4a8, STONE2 = 0xa39e92, CAP = 0xcfc7b3, IRON = 0x4a4d4c;
const W = 22.6, D = 32.2, X = W / 2, Z = D / 2, BASE = 2.0, TOP = 9.7, PAR = 11.2;

function facade(L, e, bays, { door = -1, fine = true, lit = () => false }) {
  const { b, d } = L, c = 1.35, w = (e.len - 2 * c) / bays, holes = [], out = [[0, -1], [e.len, -1], [e.len, TOP], [0, TOP]];
  for (let i = 0; i < bays; i++) {
    const s = c + (i + .5) * w;
    if (i !== door) holes.push({ pts: opening(s, 1.55, 2.05, 3.35), bars: [3, 4], frame: 0xe0ddd2, lit: lit(i, 0), sillHex: CAP });
    holes.push({ pts: opening(s, 6.25, 2.05, 2.35), bars: [3, 3], frame: 0xe0ddd2, lit: lit(i, 1), sillHex: CAP });
  }
  wall(L, e, out, holes, TILE, { depth: .34, reveal: TILE2 });
  // dressed granite up to the lower sills
  const dr = c + (door + .5) * w;
  const runs = door < 0 ? [[-.12, e.len + .12]] : [[-.12, dr - 1.9], [dr + 1.9, e.len + .12]];
  for (const [u, v] of runs) {
    e.bar(b, u, v, -3, 1.4, 0, .12, STONE, { low: false }); e.bar(b, u, v, -.6, .35, .12, .2, STONE2, { low: false });
    if (fine) { for (const y of [.36, .86]) e.quad(d, u, v, y, y + .03, .126, 0x857f74); for (let s = u + 1.1; s < v; s += 1.3) { e.quad(d, s, s + .03, .39, .86, .126, 0x857f74); e.quad(d, s + .6, s + .63, .89, 1.4, .126, 0x857f74); } }
  }
  if (fine) {
    // piers between the bays, standing out like columns, with a leaf panel on top
    for (let i = 0; i <= bays; i++) {
      const end = i === 0 || i === bays, s = c + i * w, a = i === 0 ? -.2 : s - .5, z = i === bays ? e.len + .2 : s + .5;
      e.bar(b, a, z, 1.4, 8.75, 0, .2, TILE, { low: false }); e.bar(b, a - .05, z + .05, 1.4, 1.75, .2, .27, CAP, { low: false });
      e.bar(b, a - .06, z + .06, 8.45, 8.6, .2, .28, CAP); e.bar(b, a - .06, z + .06, 9.25, 9.38, .2, .3, CAP);
      e.quad(b, a, z, 8.6, 9.25, .22, CAP);
      const m = (a + z) / 2; // square leaf panel (estimated drawing)
      e.quad(d, m - .27, m + .27, 8.65, 9.2, .235, TILE2);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) d.pushTri(0, e.P(m, 8.925, .27), e.P(m + u * .24, 8.925 + v * .05, .24), e.P(m + u * .24, 8.925 + v * .24, .24), CAP, e.n);
      for (const y of [2.6, 3.6, 4.6, 5.6, 6.6, 7.6]) e.quad(d, a, z, y, y + .025, .206, TILE2);
      if (end) for (const k of [-.14, .14]) e.quad(d, m + k - .012, m + k + .012, 1.8, 8.4, .206, TILE2);
    }
    // spandrels between the storeys with a tile diamond, and lintels
    for (let i = 0; i < bays; i++) {
      const s = c + (i + .5) * w;
      e.bar(b, s - 1.2, s + 1.2, 5.12, 5.95, 0, .09, TILE2); e.quad(d, s - 1.05, s + 1.05, 5.24, 5.83, .1, TILE);
      for (const k of [-.7, 0, .7]) d.pushQuad(0, e.P(s + k - .24, 5.535, .115), e.P(s + k, 5.31, .115), e.P(s + k + .24, 5.535, .115), e.P(s + k, 5.76, .115), CAP, e.n);
      e.bar(b, s - 1.2, s + 1.2, 8.68, 8.86, 0, .1, CAP);
    }
  } else e.bar(b, 0, e.len, 5.3, 5.55, 0, .08, TILE2, { ends: false });
  // eave band and parapet
  e.bar(b, -.45, e.len + .45, TOP - .15, TOP + .22, 0, .5, CAP, { ends: false }); e.bar(b, -.3, e.len + .3, TOP - .32, TOP - .15, 0, .32, TILE2, { ends: false });
  e.quad(b, -.05, e.len + .05, TOP + .22, PAR - .16, .05, TILE); e.bar(b, -.16, e.len + .16, PAR - .16, PAR, -.32, .16, CAP, { ends: false });
  if (fine) { for (let s = -.3; s < e.len + .3; s += .55) e.bar(d, s, s + .22, TOP - .32, TOP - .15, .32, .46, CAP); for (let i = 0; i < bays; i++) { const s = c + (i + .5) * w; e.bar(d, s - 1.4, s + 1.4, TOP + .5, TOP + 1.05, .05, .1, TILE2); } }
}

/** Stone porch: two piers, side walls, flat canopy, steps, double door. */
function porch(L, e, s, { stair = true } = {}) {
  const { b, d } = L, w = 1.9, out = 1.15;
  const Q = (B, a, c, y0, y1, o0, o1, hex) => { e.bar(B, a, c, y0, y1, o0, o1, hex); };
  // threshold wall with the door in it
  e.quad(b, s - w, s + w, -1, .8, .02, STONE2); e.quad(b, s - w, s + w, .8, 4.9, .02, STONE);
  e.quad(b, s - 1.05, s + 1.05, .8, 3.3, .04, 0x5d4a38); e.quad(b, s - 1.05, s + 1.05, 3.38, 4.2, .04, 0x59646a, GLOW);
  for (const k of [-1, 1]) { e.quad(d, s + k * .52 - .36, s + k * .52 + .36, 1.65, 3.1, .055, 0x39444a); e.bar(d, s + k * .12 - .02, s + k * .12 + .02, 1.7, 2.3, .055, .12, 0xb59b60); for (const y of [2.1, 2.6]) e.quad(d, s + k * .52 - .36, s + k * .52 + .36, y, y + .04, .065, 0x5d4a38); }
  for (const x of [-.35, .35]) e.quad(d, s + x - .02, s + x + .02, 3.38, 4.2, .055, IRON);
  Q(b, s - w - .25, s + w + .25, -3, .8, 0, out, STONE2);
  for (const k of [-1, 1]) {
    const a = s + k * w, x0 = Math.min(a, a - k * .75), x1 = Math.max(a, a - k * .75);
    Q(b, x0, x1, .8, 4.3, out - .75, out - .05, STONE); Q(d, x0 - .06, x1 + .06, .8, 1.15, out - .05, out + .02, STONE2); Q(b, x0 - .08, x1 + .08, 4.05, 4.3, out - .82, out + .04, CAP);
    for (const y of [1.7, 2.4, 3.1, 3.7]) e.quad(d, x0, x1, y, y + .03, out - .044, 0x857f74);
  }
  Q(b, s - w - .15, s + w + .15, 4.3, 5.0, 0, out + .1, STONE); Q(b, s - w - .32, s + w + .32, 5.0, 5.22, 0, out + .3, CAP);
  e.quad(d, s - 1.5, s + 1.5, 4.48, 4.84, out + .11, STONE2);
  if (stair) for (let i = 0; i < 3; i++) Q(b, s - 1.6, s + 1.6, -1, .6 - i * .2, out + i * .28, out + (i + 1) * .28, i % 2 ? STONE : 0xaca79b);
  for (const k of [-1, 1]) Q(b, s + k * 1.78 - .18, s + k * 1.78 + .18, -1, .8, out, out + .85, STONE);
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: 0 } }), { b, d } = L;
  group(L, 0, 0, .0727, () => {
    const [s, e, n, w] = box4(-X, X, -Z, Z);
    facade(L, s, 5, { door: 2, lit: (i, r) => r === 0 && i === 3 });
    facade(L, w, 7, { door: 3, lit: (i, r) => r === 0 && (i === 1 || i === 5) });
    facade(L, e, 7, { fine: false, lit: (i, r) => r === 1 && i === 5 }); facade(L, n, 5, { fine: false });
    porch(L, s, s.len / 2); porch(L, w, w.len / 2);
    // roof slab, inner parapet faces and roof house
    b.pushQuad(0, [-X, TOP + .4, Z], [X, TOP + .4, Z], [X, TOP + .4, -Z], [-X, TOP + .4, -Z], 0x9a978d, [0, 1, 0]);
    for (const q of box4(-X + .32, X - .32, -Z + .32, Z - .32)) q.quad(b, 0, q.len, TOP + .4, PAR - .05, 0, TILE2);
    addBox(b, 3.2, 8.2, TOP + .4, TOP + 2.9, -12, -7, TILE2); addBox(b, 3, 8.4, TOP + 2.9, TOP + 3.1, -12.2, -6.8, CAP);
    for (const [x, z] of [[-6, -9], [-6, -6.5], [-3.6, -9]]) { addBox(b, x - .7, x + .7, TOP + .4, TOP + 1.3, z - .5, z + .5, 0xaeb0ac); addPolyFrustum(d, { cx: x, cz: z, y0: TOP + 1.3, y1: TOP + 1.38, r0: .4, r1: .4, sides: 8, hex: IRON }); }
    // down pipes on the plain sides
    for (const q of [e, n]) for (const s0 of [1, q.len - 1]) q.bar(b, s0 - .06, s0 + .06, .1, TOP - .3, 0, .13, 0x8d8674);
  });
  return L;
}
