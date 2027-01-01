// Where pedestrian fences and planters stand along the kerb. The baked rows (public/chunks/bake_*.json) put one 2 m fence every 22 m, a lone
// piece that keeps nobody off the road, and planters 2.05 m behind the kerb, on the yellow guide strip the pavement shader draws at 2.2 to 2.5 m.
//   Fences: the national guideline for pavements wants them "as continuous as possible" (보도 설치 및 관리지침, 2011.07: "방호울타리의 기능을 위해서는
//   가능한 한 연속시키는 것이 좋다", codil.or.kr CIKCLS121046). Every row becomes a run of up to 2 * REACH + 1 panels that follows the kerb and stops
//   before crossings, bus stops, bike stations, subway exits and side streets. A row with no kerb beside it is left out.
//   Planters: moved to the row of the street trees, between two trees.
//   Seoul calls these the fences that keep people from crossing where there is no crossing (mediahub.seoul.go.kr/archives/2012287, 2024.09).
//   The fence stands .25 m behind the kerb: at .55 m the street lamps (1 m behind it) found no room and one in five went missing.
// The length of the runs, the set-backs and the gaps are estimates, not a survey.
import { paintedCrossings } from '../npc/crosswalk.js';

export const PANEL = 2, REACH = 3, SETBACK = .25, TREE_LINE = 1.5;
const { sin, cos, atan2, hypot, abs, floor, round } = Math;

// metres from (x, z) toward (nx, nz) to the first asphalt with pavement all the way there, or -1
export function kerb(coll, x, z, nx, nz, most = 1.3) {
  for (let d = 0; d <= most; d += .1) { const k = coll.kindAt(x + nx * d, z + nz * d); if (k === 1) return d; if (k !== 2) return -1; }
  return -1;
}

export function kerbLine(coll) {
  const bars = new WeakMap(), runs = new Map(), spots = new Map();
  let last;
  const ready = (x, z) => [-8, 8].every(a => [-8, 8].every(b => coll.hasRoad(floor((x + a) / 500), floor((z + b) / 500)))) && (coll.roadReady?.(x, z, 9) ?? true);
  const crossings = (x, z) => {
    const out = [], seen = new Set();
    for (const a of [-20, 20]) for (const b of [-20, 20]) {
      const pk = coll.hasRoad(floor((x + a) / 500), floor((z + b) / 500));
      if (!pk || seen.has(pk)) continue;
      seen.add(pk);
      if (!bars.has(pk)) { const g = paintedCrossings(pk); let r = g.next(); while (!r.done) r = g.next(); bars.set(pk, r.value || []); }
      out.push(...bars.get(pk));
    }
    return out;
  };
  // the mouth of a painted crossing, as wide as its zebra and a metre more to each side, `back` metres deep
  const mouth = (list, x, z, back = 3) => list.some(b => { const u = x - b.x, v = z - b.z; return abs(u * b.ux + v * b.uz) < b.w + back && abs(v * b.ux - u * b.uz) < b.depth / 2 + 1; });
  const level = (x, z, y) => { const g = coll.sidewalkAt(x, z); return abs(g - y) < .25 ? g : null; };
  return {
    // [[x, y, z, yaw], ...] for the fence row at (x, y, z), whose front (yaw) faces the road; null while the roads are not in yet.
    // clear(x, z): nothing else stands there
    fence(x, y, z, yaw, clear = () => true) {
      const id = round(x * 10) + ',' + round(z * 10);
      if (runs.has(id)) return runs.get(id);
      if (!ready(x, z)) return null;
      const out = [], zebra = crossings(x, z), nx = sin(yaw), nz = cos(yaw), d0 = kerb(coll, x, z, nx, nz), g0 = coll.sidewalkAt(x, z);
      runs.set(id, out);
      if (d0 < 0 || abs(g0 - y) > .5 || mouth(zebra, x, z) || !clear(x, z)) return out;
      const cx = x + nx * (d0 - SETBACK), cz = z + nz * (d0 - SETBACK);
      out.push([cx, g0, cz, yaw]);
      for (const side of [1, -1]) {
        // local +x is (cos yaw, -sin yaw); a walks along the kerb from the end of the first panel
        let a = yaw, px = cx + cos(yaw) * side * PANEL / 2, pz = cz - sin(yaw) * side * PANEL / 2, h = g0;
        for (let k = 0; k < REACH; k++) {
          let best = null;
          for (const turn of [0, .04, -.04, .08, -.08, .13, -.13]) {
            const b = a + turn, ex = px + cos(b) * side * PANEL, ez = pz - sin(b) * side * PANEL, d = kerb(coll, ex, ez, sin(b), cos(b));
            if (d < 0) continue;
            const off = abs(d - SETBACK);
            if (off < .13 && (!best || off < best[0] - .04)) best = [off, b, ex, ez];
            if (off < .06) break;
          }
          if (!best) break;
          const [, b, ex, ez] = best, mx = (px + ex) / 2, mz = (pz + ez) / 2, g = level(mx, mz, h);
          if (g == null || kerb(coll, mx, mz, sin(b), cos(b)) < .1 || mouth(zebra, mx, mz) || mouth(zebra, ex, ez) || !clear(mx, mz) || !clear(ex, ez)) break;
          out.push([mx, g, mz, b]);
          a = b; px = ex; pz = ez; h = g;
        }
      }
      return out;
    },
    // [x, z] for the planter row, back in line with the trees; null where no place is free, the old place while it cannot be told
    planter(x, z, yaw, trees, clear = () => true) {
      if (!ready(x, z)) return [x, z];
      const id = round(x * 10) + ',' + round(z * 10) + ',' + trees.length;
      if (spots.has(id)) return spots.get(id);
      const nx = sin(yaw), nz = cos(yaw), d = kerb(coll, x, z, nx, nz, 3.2);
      let at = [x, z];
      if (d > TREE_LINE) {
        at = null;
        for (const s of [0, 1.2, -1.2, 2.4, -2.4]) {
          const qx = x + nx * (d - TREE_LINE) + cos(yaw) * s, qz = z + nz * (d - TREE_LINE) - sin(yaw) * s;
          if (trees.some(t => hypot(t.x - qx, t.z - qz) < 1.5) || !clear(qx, qz) || [-.67, .67].some(e => coll.kindAt(qx + cos(yaw) * e + nx * .35, qz - sin(yaw) * e + nz * .35) !== 2)) continue;
          at = [qx, qz]; break;
        }
      }
      spots.set(id, at);
      return at;
    },
    // in front of a painted crossing
    crossing: (x, z, back) => mouth(crossings(x, z), x, z, back),
    // tag: what clear() can know by now. Another tag forgets the places found so far.
    seen(tag) { if (tag !== last) { last = tag; runs.clear(); spots.clear(); } },
  };
}
