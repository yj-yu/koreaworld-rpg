// The leading edge of each I Park blade is different. For an observer
// off the west breakwater T1 tips north, T2 and T3 south. Only this arc
// rises all the way. The other wings end on their own flatter parapets.
import { CatmullRomCurve3, Vector3 } from 'three';

const sails = {
  // KR vertex indices, subdivisions, height profile relative to last
  // occupied level, and type. Each break is also a break in the normals.
  1: [[0, 4, 14, 1, 'tip'], [4, 7, 6, .53], [7, 8, 2, .47], [8, 9, 1, .42],
    [9, 10, 3, .46], [10, 12, 7, .58], [12, 14, 4, .4], [14, 0, 2, .44]],
  2: [[0, 3, 14, -1, 'tip'], [3, 4, 2, .2], [4, 5, 2, .3], [5, 7, 7, .39],
    [7, 8, 3, .21], [8, 9, 2, .22], [9, 10, 4, .3], [10, 0, 3, .23]],
  3: [[0, 3, 14, -1, 'tip'], [3, 4, 2, .26], [4, 5, 3, .29], [5, 8, 7, .39],
    [8, 9, 3, .23], [9, 10, 2, .23], [10, 0, 6, .29]],
  4: [[8, 0, 13, -1, 'tip'], [0, 1, 3, .36], [1, 2, 2, .26], [2, 3, 4, .27],
    [3, 4, 1, .25], [4, 5, 1, .31], [5, 6, 1, .31], [6, 8, 5, .35]],
};

// Four rounded outer lobes meet at the recessed service cores. Their
// crossing points come from the two adjoining surveyed corners.
const leaves = { 101: [14, 2, 6, 10], 102: [11, 2, 5, 8], 103: [10, 1, 4, 7] };

export function wings({ num, plan, top, last, kind }) {
  const petal = kind === 'zenith';
  const runs = petal ? leaves[num].map((i, k, r) => [i, r[(k + 1) % 4], 10, [1, .81, .96, .86][k], 'leaf'])
    : sails[num];
  let first = num * 3 % 16;
  const groups = runs.map(([start, end, count, fraction, tag], index) => {
    const route = start < end ? plan.slice(start, end + 1) : [...plan.slice(start), ...plan.slice(0, end + 1)];
    const arc = new CatmullRomCurve3(route.map(([x, z]) => new Vector3(x, 0, z)));
    const length = arc.getLength();
    const bays = Math.max(1, Math.round(length / (kind === 'hyatt' ? 2.8 : 2.13)));
    if (first + bays > 64) first = Math.min(64 - bays, 3 * index % 19);
    const points = arc.getSpacedPoints(count).map(({ x, z }, i) => {
      const t = i / count, direction = arc.getTangentAt(t);
      const normal = [direction.z, 0, -direction.x];
      let ratio = fraction;
      if (tag === 'tip') {
        const q = fraction === 1 ? t : 1 - t;
        ratio = .105 + .895 * Math.sqrt(1 - (1 - q) ** 2);
      } else if (petal) ratio *= .255 + .745 * Math.sin(t * Math.PI) ** 1.4;
      return { x, z, normal, roof: last + (top - last) * ratio, u: first + t * bays };
    });
    first += bays;
    return { start, tag, points, length, bays, index };
  });
  // Give adjacent surfaces one intersection of their two offset lines.
  // Smooth arcs still use their actual radial normal for the glass.
  for (const [i, g] of groups.entries()) {
    const a = groups.at(i - 1).points.at(-1), b = g.points[0];
    const k = Math.max(.42, 1 + a.normal[0] * b.normal[0] + a.normal[2] * b.normal[2]);
    a.offset = b.offset = [(a.normal[0] + b.normal[0]) / k, 0, (a.normal[2] + b.normal[2]) / k];
  }
  return groups;
}

// Plan points on adjoining arcs are shared at every elevation, including
// the inward slant at the top of the sail.
export function point(q, h, o = 0) {
  const n = q.offset || q.normal;
  return [q.x + n[0] * o, h, q.z + n[2] * o];
}

export const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export function wall(a, b) {
  const p = (t, h, o = 0) => mix(point(a, h, o), point(b, h, o), t);
  const rect = (y, h, o, l = 0, r = 1) => [p(l, y, o), p(l, h, o), p(r, h, o), p(r, y, o)];
  const strip = (k, y, h, o, c, l, r) => k.pushQuad(0, ...rect(y, h, o, l, r), c);
  const ledge = (k, y, from, to, c, l = 0, r = 1) => k.pushQuad(0,
    p(l, y, from), p(r, y, from), p(r, y, to), p(l, y, to), c, [0, 1, 0]);
  const w = Math.hypot(a.x - b.x, a.z - b.z);
  return { p, rect, strip, ledge, w };
}
