// Puts pieces of public/industry/shapes.js on the ground of a site (map.mjs) and keeps the list that becomes public/data/industry/<id>.json.
//   put() moves a piece to the nearest free rectangle or gives up.
import { KINDS } from '../../public/industry/shapes.js';
import { hash } from '../../public/nature/kit.js';
import { BUILT, WATER, TAKEN, OUTSIDE, WAY, RAIL, WOOD, deg, inside } from './map.mjs';
const { round, sin, cos } = Math,
  r1 = v => round(v * 10) / 10;
export const LAND = BUILT | WAY | RAIL | WATER | TAKEN,
  FIELD = LAND | OUTSIDE | WOOD,
  SEAWARD = BUILT | TAKEN | WAY | RAIL;
export function placer(M, id) {
  const rows = [],
    lost = [],
    seed = [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7);
  let n = 0;
  const T = {
    M,
    rows,
    lost,
    short: [],
    rnd: () => hash(seed, n++),
    heading: d => deg(d),
    keep(kind, q, a, own = false) {
      rows.push([kind, r1(q.x), r1(q.z), r1(((((q.yaw * 180) / Math.PI) % 360) + 360) % 360), ...a.map(v => round(v * 100) / 100)]);
      if (own) T.own.add(rows.length - 1);
      return q;
    },
    own: new Set(),
    put(kind, x, z, yaw, a, { far = 60, turn = [0], bits = LAND, pad = 2, say = true } = {}) {
      const [w, l] = KINDS[kind][2](a),
        q = M.fit({ x, z, yaw, w, l }, far, { turn, bits, pad });
      if (!q) {
        if (say) lost.push(`${kind} ${round(x)},${round(z)}`);
        return null;
      }
      return T.keep(kind, q, a);
    },
    /** Open water beside a quay, for a hull afloat */
    afloat(x, z, yaw, w, l, far = 260) {
      for (let d = 0; d <= far; d += 14)
        for (let i = 0, m = d ? 16 : 1; i < m; i++) {
          const q = { x: x + sin((i / m) * 6.2832) * d, z: z + cos((i / m) * 6.2832) * d, yaw, w, l },
            s = sin(yaw),
            c = cos(yaw);
          let ok = M.free(q, SEAWARD);
          for (let u = -1; ok && u <= 1; u++)
            for (let v = -4; ok && v <= 4; v++) {
              const a = (u * w) / 2,
                b = (v * l) / 8;
              ok = !!(M.at(q.x + c * a + s * b, q.z - s * a + c * b) & WATER);
            }
          if (ok) return M.take(q, 6);
        }
      return null;
    },
    inside,
  };
  return T;
}
/** Points on a turned grid over an outline, in a fixed order */
export function* grid(P, yaw, du, dv) {
  const s = sin(yaw),
    c = cos(yaw),
    U = P.map(([x, z]) => c * x - s * z),
    V = P.map(([x, z]) => s * x + c * z),
    u1 = Math.max(...U),
    v1 = Math.max(...V);
  for (let v = Math.min(...V) + dv / 2; v < v1; v += dv)
    for (let u = Math.min(...U) + du / 2; u < u1; u += du) {
      const x = c * u + s * v,
        z = c * v - s * u;
      if (inside(x, z, P)) yield [x, z];
    }
}
