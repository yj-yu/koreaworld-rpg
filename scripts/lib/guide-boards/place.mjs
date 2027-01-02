// Where a sign stands: BACK metres before the junction on the right of the driver's road, moved back in steps until the post
// is clear of every other road and of every building. The distance follows the usual advance sign and is an estimate.
import { cellOf, inPoly, segD, seoulChunk } from '../korea-cells.mjs';
import { snap, spacing } from '../road-signs/match.mjs';
import { BACK } from './junctions.mjs';

export const STEPS = [0, 15, 30, 45, -15, 60, 75], APART = 220;
// Where the game may set the post, metres beyond the edge of the road (road-signs/junctions.js), and the room it needs
export const VERGE = [.6, 1.4, 2.6, 4.5], ROOM = .5;

const cells = (x, z, r) => {
  const out = [];
  for (let i = Math.floor((x - r) / 500); i <= Math.floor((x + r) / 500); i++) for (let j = Math.floor((z - r) / 500); j <= Math.floor((z + r) / 500); j++) out.push(cellOf(i, j));
  return out;
};
const edgeDistance = (x, z, P) => { let d = Infinity; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1])); return d; };

// null when the post finds free ground all along the verge, else 'road' or 'building'
export function blocked(m, around = cells(m.x, m.z, 60)) {
  for (const v of VERGE) {
    const o = m.hw + v, x = m.x - m.uz * o, z = m.z + m.ux * o;
    for (const c of around) {
      for (const [hw, P] of c.r) for (let i = 2; i < P.length; i += 2) if (segD(x, z, P[i - 2], P[i - 1], P[i], P[i + 1]) < hw) return 'road';
      for (const P of c.b) if (inPoly(x, z, P) || edgeDistance(x, z, P) < ROOM) return 'building';
    }
  }
  return null;
}

// A spot as the tile keeps it (guide-codec.js): decimetres and whole degrees, so what is checked is what the game reads
const stored = m => {
  const a = Math.round(Math.atan2(m.uz, m.ux) * 180 / Math.PI) * Math.PI / 180;
  return { x: Math.round(m.x * 10) / 10, z: Math.round(m.z * 10) / 10, ux: Math.cos(a), uz: Math.sin(a), hw: Math.round(m.hw * 10) / 10 };
};

// taken(m): a board that already tells drivers of this road their destinations. Counts why a sign was dropped
export function createPlacer(near, taken) {
  const apart = spacing(APART), dropped = { seoul: 0, line: 0, road: 0, building: 0, taken: 0, close: 0 };
  return {
    dropped,
    // the spot for approach a, or null. keep(m) takes it, once the sign has something to say
    find(a) {
      let why = 'line';
      for (const s of STEPS) {
        const p = a.back(BACK + s), hit = p && snap(near, ...p, 2);
        if (!hit) continue;
        const m = stored(hit);
        if (seoulChunk(Math.floor(m.x / 500), Math.floor(m.z / 500))) { why = 'seoul'; break; }
        if (taken(m)) { why = 'taken'; break; }
        if (!apart.far(m.x, m.z, m.ux, m.uz, '', APART)) { why = 'close'; continue; }
        const b = blocked(m);
        if (b) { why = b; continue; }
        return m;
      }
      dropped[why]++;
      return null;
    },
    keep(m) { apart.add(m.x, m.z, m.ux, m.uz, ''); },
  };
}
