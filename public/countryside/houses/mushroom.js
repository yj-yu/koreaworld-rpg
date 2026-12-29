// Mushroom farms: dark insulated houses with their coolers, spent sawdust bags beside them, and shiitake on oak logs under a shade net.
// Source: Korea Forest Service, forest.go.kr imsan_02_01.pdf: logs 1 to 1.2 m long and 10 to 14 cm thick, leaning at 60 degrees on both sides of a rail 80 cm high under
//   nets that keep out nine tenths of the light; low stacks of 60 to 80 cm in the first spring; sawdust bags of 1.2 to 4 kg; bags and logs are soaked for a day.
// ESTIMATED: size and colour of the houses, height of the net, the number of rows, the heap of spent bags.
import { hash, tint } from '../../nature/kit.js';
import { ARCH, CONCRETE, DARK, LAYER, STEEL, endWall, face, footing, pane, skin } from './parts.js';

const COVER = [[.24, .27, .25], [.56, .58, .57], [.2, .3, .26]];
const BARK = [.36, .29, .23];
const WOOD = [.7, .58, .42];
const NET = [.13, .15, .15];
const CAP = [.5, .33, .2];
const { sin, cos, PI } = Math;

export function* mushroomHouse(h, state, { second = false }) {
  const { far, near, drop, seed, d } = h;
  const w = 6;
  const z = d / 2 - .4;
  const high = 3.4;
  const col = COVER[(seed - (second ? 1 : 0)) % 3];
  const P = ARCH.map(([x, y]) => [x * w, y * high]);
  skin(far, P, -z, z, col);
  for (const way of [-1, 1]) endWall(far, [[-w / 2, -drop], ...P, [w / 2, -drop]], way * z, way, [.82, .83, .8]);
  for (const e of [-1, 1]) far.box(e * w / 2, -drop, 0, .16, drop + .35, 2 * z, CONCRETE);
  yield;
  // ropes over the cover, an insulated door, the cooler beside it and its fan
  for (let i = 0; i <= 5; i++) skin(near, P.map(([x, y]) => [x * 1.008, y + .035]), (i / 5 - .5) * 2 * (z - .3) - .03, (i / 5 - .5) * 2 * (z - .3) + .03, tint(col, .7));
  pane(near, -.6, .03, z + LAYER, 1.5, 2.1, [.6, .65, .66]);
  near.box(-.02, 1, z + .06, .05, .24, .06, DARK, { bottom: true });
  far.box(1.75, .05, z + .22, .95, .9, .36, [.8, .81, .79], { bottom: true });
  near.bar([1.65, .5, z + .38], [1.65, .5, z + .43], .32, .32, 9, DARK, 1);
  near.bar([2.1, .9, z + .15], [2.1, 1.9, z + .02], .04, .04, 4, [.86, .86, .84]);
  for (const x of [-1.7, 1.5]) pane(near, x, 2.15, -z - LAYER, .6, .4, DARK, -1);
  h.block(0, 0, w, 2 * z, high);
}

/** Spent sawdust bags thrown on a heap, some of them burst */
export function* bagHeap(h) {
  const { far, near, seed } = h;
  const col = [.55, .44, .33];
  far.rock(0, 0, -.3, 1.25, 1.2, 2, col, { seed, rough: .22, sunk: .5, sides: 9, rows: 3 });
  for (let i = 0; i < 26; i++) { // on the skin of the heap
    const a = i * 2.4;
    const t = .15 + .7 * hash(seed, i, 4);
    const [x, z] = [cos(a) * 1.25 * t * .9, -.3 + sin(a) * 2 * t * .9];
    const y = .04 + 1.2 * .86 * Math.sqrt(1 - t * t);
    const [dx, dz] = [.15 * cos(a * 3), .15 * sin(a * 3)];
    near.bar([x - dx, y, z - dz], [x + dx, y + .04, z + dz], .08, .08, 5, i % 4 ? [.78, .72, .62] : tint(col, .8), 2);
    if (i % 9 === 8) yield;
  }
  h.block(0, -.3, 2.2, 3.6, 1.1);
}

export function* logRows(h, [fruiting]) {
  const { far, near, drop, seed } = h;
  const [w, d, high] = [8.6, 8.6, 2.5];
  // net over wires between posts, a little slack in the middle
  for (const [a, b] of [[-1, 0], [0, 1]]) {
    const at = (x, z) => [x * w / 2, high - (x ? 0 : .16), z * d / 2];
    const P = [at(a, 1), at(b, 1), at(b, -1), at(a, -1)];
    face(far, P, NET, [0, 1, 0]);
    face(far, P, tint(NET, .8), [0, -1, 0]);
  }
  for (const x of [-1, 0, 1]) {
    for (const z of [-1, 0, 1]) {
      const [u, v] = [x * (w / 2 - .05), z * (d / 2 - .05)];
      far.bar([u, -drop, v], [u, high - (x ? .02 : .18), v], .035, .035, 4, STEEL);
    }
  }
  for (const e of [-1, 1]) for (const back of [0, 1]) { // the net hangs down at two sides, seen from both
    const P = [[e * w / 2, high, -d / 2], [e * w / 2, high, d / 2], [e * w / 2, high - .7, d / 2], [e * w / 2, high - .7, -d / 2]];
    face(far, P, NET, [back ? -e : e, 0, 0]);
  }
  yield;
  const long = 1.1;
  const up = long * sin(PI / 3);
  const out = long * cos(PI / 3);
  for (let r = 0; r < 3; r++) {
    const z = (r - 1) * 2.6;
    const l = w - 1.6;
    near.box(0, .76, z, l + .3, .06, .06, tint(BARK, .8), { bottom: true });
    for (const e of [-1, 1]) {
      const foot = z + e * (out + .06);
      const head = z + e * .06;
      // far away the row is a slope of bark, close by there are logs
      face(far, [[-l / 2, 0, foot], [l / 2, 0, foot], [l / 2, up, head], [-l / 2, up, head]], tint(BARK, .75), [0, 1, e]);
      for (let i = 0; i < 15; i++) {
        const x = (i / 14 - .5) * (l - .1) + .06 * (hash(seed + r, i, e) - .5);
        near.bar([x, -.03, foot], [x, up, head], .07, .06, 3, tint(BARK, .85 + .3 * hash(seed + i, r, e)));
        if (!fruiting || i % 2) continue;
        const t = .3 + .5 * hash(seed + i, r, e + 5);
        const p = [x, up * t + .06, foot + (head - foot) * t + e * .07];
        face(near, [[p[0] - .05, p[1], p[2]], [p[0] + .05, p[1], p[2]], [p[0], p[1] + .08, p[2] - e * .02]], tint(CAP, 1.2), [0, .3, e]);
      }
      yield;
    }
    h.block(0, z, l, 1.1, up);
  }
}

/** Logs of the coming year: felled in winter, or stacked crosswise with the spawn in them. Nothing in summer */
export function* logPile(h, [what]) {
  const { far, near, seed } = h;
  if (!what) return;
  const felled = what === 'felled';
  const layers = felled ? 6 : 5;
  const r = .065;
  const pitch = .125;
  if (felled) far.box(0, 0, 0, 1.9, layers * pitch, 1, tint(BARK, .75), { taper: .72 });
  else for (const x of [-.75, .75]) far.box(x, 0, 0, 1, layers * pitch - .02, 1, tint(BARK, .6));
  for (let i = 0; i < layers; i++) {
    const y = r + i * pitch;
    if (felled) { // all one way, sawn ends to the front
      const n = 12 - i;
      for (let k = 0; k < n; k++) near.bar([(k - (n - 1) / 2) * .15, y, .3], [(k - (n - 1) / 2) * .15, y, .54 + .05 * hash(seed, k, i)], r, r, 5, k % 3 ? WOOD : tint(WOOD, .85), 1);
    } else { // crosswise, five to a layer
      for (let k = 0; k < 5; k++) {
        const t = (k / 4 - .5) * .98;
        const [a, b] = i % 2 ? [[t, y, -.56], [t, y, .56]] : [[-.56, y, t], [.56, y, t]];
        for (const x of [-.75, .75]) near.bar([a[0] + x, y, a[2]], [b[0] + x, y, b[2]], r, r, 4, tint(BARK, .85 + .3 * hash(seed + k, i, 8)), 2);
      }
    }
    if (i % 3 === 2) yield;
  }
  h.block(0, 0, 2.6, 1.2, layers * pitch);
}

/** Tub in which logs and bags lie in water for a day before they fruit */
export function* soakTub(h) {
  const { far, near, drop } = h;
  footing(far, 0, 0, 2.5, 1.35, drop, .05);
  const blue = [.24, .42, .58];
  for (const e of [-1, 1]) {
    far.box(0, .05, e * .6, 2.4, .7, .07, blue);
    far.box(e * 1.165, .05, 0, .07, .7, 1.13, blue);
  }
  far.quad([-1.13, .58, .565], [1.13, .58, .565], [1.13, .58, -.565], [-1.13, .58, -.565], [.16, .2, .2]);
  yield;
  for (let i = 0; i < 5; i++) near.bar([-.55, .57, (i - 2) * .2], [.55, .59, (i - 2) * .2], .055, .055, 4, tint(BARK, .8), 2);
  near.bar([1.3, 0, .3], [1.3, 1, .3], .025, .025, 4, STEEL);
  near.bar([1.3, .98, .3], [1.05, .98, .3], .025, .025, 4, STEEL, 1);
  h.block(0, 0, 2.4, 1.3, .75);
}
