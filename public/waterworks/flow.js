// Geometry of the moving water of a work, and of the face of its notice board, as plain lists for water.js. aFlow of a corner: kind, metres across, metres down,
//   number of the gate it belongs to (STEADY: always there).
//   0 water shooting down concrete   1 foam on the pool below   2 spray   3 thin water sliding over a sill   4 the notice board, whose second and third are u, v
export const STEADY = 24;
const { min, max, hypot, ceil } = Math;

export function createFlow() {
  const p = [];
  const n = [];
  const k = [];
  const index = [];
  const corner = (x, y, z, flow, up = [0, 1, 0]) => { p.push(x, y, z); n.push(...up); k.push(...flow); return p.length / 3 - 1; };
  const quads = (rows, cols, first) => {
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const a = first + i * (cols + 1) + j;
      const b = a + cols + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  };
  return {
    get empty() { return !index.length; },
    /** water on a path between s - w/2 and s + w/2. A point of the path: metres downstream, height, and where a chute turns or narrows how far its middle has
     *  gone aside and the share of its width that is left. centre: the middle of the whole row of gates */
    sheet(axis, { s, w, path, slot, kind = 0, centre = s }) {
      const first = p.length / 3;
      const cols = max(1, min(4, ceil(w / 14)));
      let run = 0;
      path.forEach(([d, y, aside = 0, share = 1], i) => {
        if (i) run += hypot(d - path[i - 1][0], y - path[i - 1][1]);
        for (let j = 0; j <= cols; j++) {
          const o = (s - centre + (j / cols - .5) * w) * share + aside;
          const [x, z] = axis.local(centre + o, d);
          corner(x, y, z, [kind, o + centre, run, slot]);
        }
      });
      quads(path.length - 1, cols, first);
    },
    /** white water on the pool, from the foot of the sheet downstream. down: metres until it is gone */
    foam(axis, y, { s, w, d, down, slot }) {
      const first = p.length / 3;
      const rows = 6;
      for (let i = 0; i <= rows; i++) for (let j = 0; j <= 2; j++) {
        const o = (j / 2 - .5) * w * (1 + .5 * i / rows);
        const [x, z] = axis.local(s + o, d + down * i / rows);
        corner(x, y(x, z), z, [1, s + o, i / rows, slot]);
      }
      quads(rows, 2, first);
    },
    /** a curtain of spray across the foot, w wide and h high */
    spray(axis, y, { s, w, d, h, slot }) {
      for (const [dd, k1] of [[0, 1], [h * .45, .7]]) {
        const first = p.length / 3;
        for (let i = 0; i <= 1; i++) for (let j = 0; j <= 2; j++) {
          const [x, z] = axis.local(s + (j / 2 - .5) * w * 1.25, d + dd);
          corner(x, y + i * h * k1, z, [2, (j / 2 - .5) * w, i, slot]);
        }
        quads(1, 2, first);
      }
    },
    /** upright board: its lower middle at x, y, z, facing the angle a */
    board(x, y, z, a, w, h) {
      const first = p.length / 3;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      for (const v of [1, 0]) for (const u of [0, 1]) corner(x + c * (u - .5) * w, y + v * h, z - s * (u - .5) * w, [4, u, v, STEADY], [s, 0, c]);
      index.push(first, first + 2, first + 1, first + 1, first + 2, first + 3);
    },
    lists: () => ({ p: new Float32Array(p), n: new Int8Array(n.map(v => Math.round(v * 127))), k: new Float32Array(k), i: new Uint16Array(index) }),
  };
}

/** Water of every outlet: the sheet, the foam and the spray. pool(x, z): height of the water or ground below. steady: stretches [from, to] of a fixed sill */
export function flowOf(axis, { outlets, down, pool, river, steady = [], y = 0 }) {
  const F = createFlow();
  const centre = outlets.length ? (outlets[0].s + outlets.at(-1).s) / 2 : 0;
  outlets.forEach((o, slot) => {
    const [d, foot, aside = 0, share = 1] = o.path.at(-1);
    const fall = o.sill - foot;
    const s = centre + (o.s - centre) * share + aside;
    const w = o.w * share;
    F.sheet(axis, { s: o.s, w: o.w, path: o.path, slot, centre });
    F.foam(axis, pool, { s, w: w * 1.1, d: d - 1, down: river ? 45 : min(150, 40 + fall * 1.6), slot });
    F.spray(axis, max(down, foot - 1), { s, w, d: d + 2, h: river ? 3.2 : min(38, 5 + fall * .4), slot });
  });
  for (const [a, b] of steady) {
    const n = ceil((b - a) / 60);
    for (let i = 0; i < n; i++) F.sheet(axis, { s: a + (b - a) * (i + .5) / n, w: (b - a) / n, path: [[-1, y + 1], [.8, y + .86], [4.4, y + .1], [9, y + .06]], slot: STEADY, kind: 3 });
  }
  return F;
}
