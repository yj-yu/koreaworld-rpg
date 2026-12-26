// Small modelling kit for the animals. A shape is a list of corners that keep, besides their place, the part of the body they move with and the colour of the
// coat they show. Tubes are pulled over rings; their normals are shared, so a trunk of six sides is lit like a round one.
// Metres, feet at y = 0, +z ahead, +x to the left of the animal.
export const TRUNK = 0;
export const NECK = 1;
export const HEAD = 2;
export const LEG_FL = 3;
export const LEG_FR = 4;
export const LEG_HL = 5;
export const LEG_HR = 6;
export const TAIL = 7;
export const FIXED = 8; // fences and other things that never move

// colours of a coat, see coats.js
export const COAT = 0;
export const UNDER = 1;
export const DARK = 2;
export const EXTRA = 3;

const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => {
  const l = Math.hypot(...v) || 1;
  return v.map(q => q / l);
};

/** Outline of a ring as shares of its half width and half height, clockwise from the top */
const OUTLINE = {
  3: [[0, 1], [1, -.6], [-1, -.6]],
  4: [[1, 1], [1, -1], [-1, -1], [-1, 1]],
  6: [[.55, 1], [1, 0], [.55, -1], [-.55, -1], [-1, 0], [-.55, 1]],
};

export function model() {
  const corners = []; // { p, n, part, colour }

  /** Triangles of one smooth surface: corners at the same place share their normal */
  function smooth(faces) {
    const sum = new Map();
    // the corners of a ring are the same objects in every face they belong to
    for (const { corners: own, n } of faces) {
      for (const c of own) {
        const s = sum.get(c) || [0, 0, 0];
        sum.set(c, [s[0] + n[0], s[1] + n[1], s[2] + n[2]]);
      }
    }
    for (const f of faces) for (const c of f.corners) corners.push({ ...c, n: unit(sum.get(c)) });
  }

  const M = {
    get tris() { return corners.length / 3; },

    /**
     * A tube over rings { x, y, z, w, h, a, part, c, low }: middle, half width across, half height, direction of the tube in radians up from ahead.
     * low: colour of the corners below the middle. ends: which ends are closed, [first, last]
     */
    tube(sides, rings, ends = [true, true]) {
      const loops = rings.map(({ x = 0, y, z, w, h, a = 0, part = TRUNK, c = COAT, low = c }) => ({
        middle: [x, y, z],
        corners: OUTLINE[sides].map(([u, v]) => ({
          p: [x + u * w, y + v * h * Math.cos(a), z - v * h * Math.sin(a)], part, colour: v < -.1 ? low : c,
        })),
      }));
      const faces = [];
      const face = (a, b, c, inside) => {
        const n = cross(sub(b.p, a.p), sub(c.p, a.p));
        const out = [0, 1, 2].map(i => (a.p[i] + b.p[i] + c.p[i]) / 3 - inside[i]);
        faces.push(dot(n, out) < 0 ? { corners: [a, c, b], n: n.map(v => -v) } : { corners: [a, b, c], n });
      };
      for (let k = 1; k < loops.length; k++) {
        const [p, q] = [loops[k - 1], loops[k]];
        const inside = p.middle.map((v, i) => (v + q.middle[i]) / 2);
        for (let i = 0; i < sides; i++) {
          const j = (i + 1) % sides;
          face(p.corners[i], p.corners[j], q.corners[j], inside);
          face(p.corners[i], q.corners[j], q.corners[i], inside);
        }
      }
      const cap = (loop, next) => {
        for (let i = 2; i < sides; i++) face(loop.corners[0], loop.corners[i - 1], loop.corners[i], next.middle);
      };
      if (ends[0]) cap(loops[0], loops[1]);
      if (ends[1]) cap(loops.at(-1), loops.at(-2));
      smooth(faces);
      return M;
    },

    /** Thin flat things, seen from both sides: ears, horns, tails. The normal looks up or out. colour: one, or one for each corner */
    flat(points, part, colour, out = [0, 1, 0]) {
      for (let i = 2; i < points.length; i++) {
        for (const k of [0, i - 1, i]) corners.push({ p: points[k], n: unit(out), part, colour: Array.isArray(colour) ? colour[k] : colour });
      }
      return M;
    },

    /** The same on both sides of the body */
    pair(points, part, colour, out = [1, .6, 0]) {
      for (const s of [1, -1]) M.flat(points.map(([x, y, z]) => [s * x, y, z]), part, colour, [s * out[0], out[1], out[2]]);
      return M;
    },

    /** Box from a corner to the opposite one, without its underside */
    box([x0, y0, z0], [x1, y1, z1], colour, part = FIXED) {
      const side = (a, b, c, d, n) => {
        for (const p of [a, b, c, a, c, d]) corners.push({ p, n, part, colour });
      };
      side([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
      side([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
      side([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
      side([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
      side([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
      return M;
    },

    done: () => corners,
  };
  return M;
}
