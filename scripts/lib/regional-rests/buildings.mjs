// Small buildings of a rest area that the game's own building tiles do not have. The survey says that a toilet or a filling station
// exists (A4 flags), not where: the place is an estimate on free ground of the outline or just behind it.
import { overlap, rect, spots } from './bays.mjs';
import { toPaths } from './paving.mjs';
import { inside, STOP } from './sites.mjs';

const { abs, hypot, max, min } = Math;
export const HALL = 0, TOILET = 1, SHELTER = 2, FUEL = 3, FRONT = 4, SIGN = 5;
// Half sizes along and across the road. margin: how far behind the outline it may stand.
export const PLAN = { [HALL]: [[22, 8], [16, 7], [11, 5]], [TOILET]: [[4.5, 2.6], [3, 2]], [SHELTER]: [[2.6, 1.8]], [FUEL]: [[9, 6], [7, 5]], [SIGN]: [[.5, 2]] };
const BEHIND = { [HALL]: 24, [TOILET]: 9, [SHELTER]: 6, [FUEL]: 0, [SIGN]: 6 };

export function placeBuildings(site, f, near, taken) {
  const lanes = toPaths(site.paths, ['in', 'through', 'out']), R = site.ring.map(p => f.to(...p)), u0 = min(...R.map(p => p[0])), u1 = max(...R.map(p => p[0])), n0 = min(...R.map(p => p[1])), n1 = max(...R.map(p => p[1])), out = [];
  const free = (Q, behind) => {
    if (taken.some(T => overlap(Q, T, 0)) || out.some(b => overlap(Q, b.R, -1.5))) return false;
    for (const [x, z] of spots(Q)) {
      if (lanes(x, z) < 2.6 || near.offRoad(x, z) < 2 || near.built(x, z, 1.5)) return false;
      if (!inside(x, z, site.ring) && !(behind && edgeOf(site.ring, x, z) < behind && f.to(x, z)[1] > n0 + 2)) return false;
    }
    return true;
  };
  const put = (kind, wish) => {
    for (const [hu, hn] of PLAN[kind]) {
      let best = null, bs = Infinity;
      for (let u = u0 + hu; u <= u1 - hu; u += 2) for (let n = n0 + hn; n <= n1 + BEHIND[kind]; n += 1.5) {
        // Far from the expressway and near the wished place along it.
        const s = abs((u - u0) / (u1 - u0) - wish) * (u1 - u0) * .6 + (n1 - n) * (kind === FUEL ? .2 : kind === SIGN ? .05 : 1); if (s >= bs) continue;
        const [x, z] = f.from(u, n), Q = rect(x, z, f.ux, f.uz, hu, hn);
        if (free(Q, BEHIND[kind])) { bs = s; best = { kind, x, z, hu, hn, R: Q }; }
      }
      if (best) { out.push(best); return best; }
    }
    return null;
  };
  const near25 = near.buildings.filter(b => { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; return inside(x, z, site.ring) || edgeOf(site.ring, x, z) < 25; });
  const roof = b => { let a = 0; for (let i = 0; i < b.P.length; i += 2) { const j = (i + 2) % b.P.length; a += b.P[i] * b.P[j + 1] - b.P[j] * b.P[i + 1]; } return abs(a / 2); };
  put(SIGN, .04);
  if (site.kind === STOP) { if (site.toilet && !near25.length) put(TOILET, .6); put(SHELTER, .4); }
  else {
    // The hall of the game's own buildings: only where its front is, for the people who walk there. Its place is that of the building.
    const hall = near25.filter(b => roof(b) > 250).sort((p, q) => roof(q) - roof(p))[0];
    if (hall) { const Q = hall.P.flatMap((_, i) => i % 2 ? [] : [f.to(hall.P[i], hall.P[i + 1])]), a = min(...Q.map(q => q[0])), b = max(...Q.map(q => q[0])), [x, z] = f.from((a + b) / 2, min(...Q.map(q => q[1]))); out.push({ kind: FRONT, x, z, hu: min(40, (b - a) / 2), hn: 0, R: rect(x, z, f.ux, f.uz, .1, .1) }); }
    else put(HALL, .5); if (site.gas && !site.fuelNear) put(FUEL, .92);
  }
  return out;
}
export function edgeOf(R, x, z) { let d = Infinity; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [ax, az] = R[j], dx = R[i][0] - ax, dz = R[i][1] - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(ax + dx * t - x, az + dz * t - z)); } return d; }
