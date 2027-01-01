import { edge, slab, walls } from '../leveled-kit.mjs';
import { pane, sea, core, steel, white, deck, cornice } from './dream-glass.mjs';
import { east, south } from './nohyeong.mjs';

const glass = 0x9fe4eb, zinc = 0x94a9ac;
const service = (x, z, w, d) => [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]];

function plant(L, front) {
  const { b, d } = L;
  const plan = front ? service(36, -43, 9, 19) : service(1, 38, 19, 6.5);
  slab(b, plan, 166.53, steel);
  walls(plan, ({ len, quad }) => {
    quad(b, 0, len, cornice, 166.54, 0, zinc);
    quad(b, 0, len, 166.28, 166.61, .14, white);
    const n = Math.ceil(len / 5.1);
    for (let i = 0; i < n; i++) {
      const a = i * len / n + .4, c = (i + 1) * len / n - .4;
      quad(b, a, c, 163.18, 165.91, .107, core);
      for (let j = 0; j < 4; j++) quad(d, a, c, 163.37 + j * .62, 163.57 + j * .62, .24, steel);
    }
  });
  for (const left of [-1, 1]) {
    const c = front ? service(36, -43 + left * 8, 5, 5.2) : service(1 + left * 9, 38, 5.1, 4);
    slab(b, c, 167.78, core);
    walls(c, ({ quad, len }) => {
      quad(b, 0, len, 166.44, 167.78, 0, steel);
      quad(d, 0, len, 167.53, 167.91, .081, zinc);
    });
  }
}

// Both convex and concave elevations taper into solid metal blade
// walls. The last two rows are the continuous lookout and dining band.
export function towers(L) {
  const { b, d } = L;
  for (const plan of [east, south]) {
    const front = plan === east;
    const broad = front ? [5, 6, 7, 8, 11, 12, 13, 14, 15] : [0, 1, 2, 3, 6, 7, 8, 9];
    const blade = front ? [1, 2, 3, 9, 10] : [4, 5, 10, 11, 12];
    const high = front ? [11, 12, 13, 14, 15] : [0, 1, 2, 3];
    const rise = (cornice - deck) / 30;
    slab(b, plan, cornice, 0x557178);
    for (const [i, point] of plan.entries()) {
      // These survey rings wind clockwise in the local XZ plane.
      const e = edge(plan[(i + 1) % plan.length], point);
      const { len, quad, bar } = e;
      const main = broad.includes(i), narrow = blade.includes(i);
      const n = Math.max(1, Math.round(len / (main ? 2.67 : 2.08)));
      const start = ((front ? 3 : 11) + i * 11) % (64 - n);
      const left = narrow ? len * .16 : 0;
      const right = len - left;
      if (narrow) quad(b, 0, len, deck, cornice, -.11, sea);
      L.pane(b, pane(e, left, right, deck, cornice), start, start + n, 0, 30, narrow ? glass : 0xf5ffff);
      quad(b, 0, len, deck - .3, deck + .39, .19, core);
      quad(b, 0, len, cornice - 2 * rise - .37, cornice - 2 * rise + .36, .19, sea);
      quad(b, 0, len, cornice - .78, cornice, .18, steel);
      const strip = main ? .21 : .71;
      quad(b, 0, strip, deck, cornice, .17, main ? steel : core);
      for (let j = 1; j < n; j++) {
        const x = left + j * (right - left) / n;
        quad(d, x - .052, x + .052, deck, cornice, .109, main ? 0x80a9b3 : steel);
      }
      if (main) {
        // Alternating reflected courses on the seaward and landward arcs.
        for (let row = 1; row < 30; row++) {
          if (row === 28 || row % 2 && row > 4 && row < 25) continue;
          const y = deck + row * rise;
          quad(d, 0, len, y - .18, y + .11, .128, row % 4 ? sea : 0x497d89);
        }
      }
      const crown = high.includes(i);
      const top = crown ? 169 : main ? 166.11 : 164.18;
      quad(b, 0, len, cornice, top, 0, main ? steel : sea);
      quad(b, len, 0, cornice, top, -.17, core);
      quad(b, 0, len, top - .32, top, .133, zinc);
      if (main) {
        const pieces = Math.round(len / 2);
        L.light(b, pane(e, .05, len - .05, cornice + .53, cornice + 1, .21), 'red', 0xceb8cd);
        for (let j = 0; j < pieces; j++) {
          const a = len * j / pieces;
          const c = len * (j + 1) / pieces;
          quad(b, a + .25, c - .07, cornice + .29, top - .31, .16, 0x657991);
          bar(d, a, a + .21, cornice, top, -.19, .55, zinc);
          if (crown || j % 2 === 0)
            L.light(b, pane(e, a + .33, a + .58, cornice + .44, top - .3, .28), 'red');
        }
        if (crown) L.light(b, pane(e, 0, len, top - .36, top - .13, .2), 'red');
      } else if (!narrow) {
        L.light(b, pane(e, .08, .27, deck + .31, cornice - .81, .26), 'blue', 0xb4cee7);
      }
    }
    plant(L, front);
  }
}
