// Public cemeteries outside Seoul (공원묘지, 추모공원): terraces of graves along the contour of a slope, walls for urns in memorial parks, lanes, stairs, the stone with
// the name, car park and office. A site module of public/countryside; every field, lane and piece at the gate is a site of its own.
//   Which and where: public/data/country/cemeteries.json, scripts/bake-country-cemeteries.mjs. Its places are ESTIMATED, see there.
//   terrace.js treads on the ground    plan.js what stands on them    graves.js, urn-walls.js shapes    lane.js, gate.js the way in    calendar.js flowers
//   The graves of families on the hills are another thing: public/countryside/hill/graves.js.
import { hash } from '../../nature/kit.js';
import { createAreas } from '../compact.js';
import { visits, yearOf } from './calendar.js';
import { buildField } from './field.js';
import { FIELD, decodeCemetery } from './format.js';
import { buildOffice, buildStone } from './gate.js';
import { buildLane, buildPark } from './lane.js';
import { styleOf } from './plan.js';

export const id = 'cemetery';
export const R = 200;
export const FINE = 15;
/** Sites whose flowers are of another day are taken away */
export const follows = 'at:';

/** Direction from a point to the nearest lane */
function toLane(lanes, x, z) {
  let best = [Infinity, 0];
  for (const l of lanes) {
    for (let i = 0; i + 1 < l.length; i++) {
      const [[ax, az], [bx, bz]] = [l[i], l[i + 1]];
      const [dx, dz] = [bx - ax, bz - az];
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const [px, pz] = [ax + dx * t - x, az + dz * t - z];
      const d = Math.hypot(px, pz);
      if (d < best[0]) best = [d, Math.atan2(px, pz)];
    }
  }
  return best[1];
}

/** All sites of a cemetery */
export function sitesOf(place) {
  const seed = Math.floor(hash(place.x, place.z, 81) * 1e6);
  const out = place.fields.map(([x, z], i) => ({ kind: 'field', x, z, r: FIELD, yaw: toLane(place.lanes, x, z), style: styleOf(place.memorial, i, seed) }));
  for (const points of place.lanes) {
    const [xs, zs] = [0, 1].map(k => points.map(p => p[k]));
    const [x, z] = [xs, zs].map(v => (Math.min(...v) + Math.max(...v)) / 2);
    out.push({ kind: 'lane', x, z, r: Math.max(...points.map(p => Math.hypot(p[0] - x, p[1] - z))) + 2, points });
  }
  if (place.stone) out.push({ kind: 'stone', ...place.stone, r: 2.2, name: place.name });
  if (place.park) out.push({ kind: 'park', ...place.park, r: 13.5 });
  if (place.office) out.push({ kind: 'office', ...(place.office.house ? { house: place.office.house, x: place.office.house.x, z: place.office.house.z, r: place.office.house.r + 1 } : { ...place.office, r: 5.5 }) });
  return out.map((s, i) => ({ ...s, seed: seed + i * 13, key: `${s.kind === 'field' ? follows : ''}${Math.round(s.x)},${Math.round(s.z)},${s.kind}` }));
}

export const load = async env => createAreas((await env.json('country/cemeteries.json')).places.flatMap(row => sitesOf(decodeCemetery(row))));

export function sites(areas, x, z, r, env) {
  const flowers = visits(env.day, yearOf(env));
  const day = flowers.fresh ? 'f' : 'p';
  return areas.near(x, z, r).map(s => {
    if (s.kind !== 'field') return (s.k ||= s.key, s);
    if (s.now?.day !== day) s.now = { ...s, now: null, day, visits: flowers, k: `${s.key},${day}`, was: s.now?.k };
    return s.now;
  });
}

const BUILD = { field: (s, env, out) => buildField(s, env, out, s.visits), lane: buildLane, stone: buildStone, park: buildPark, office: buildOffice };

export function* build(site, env, out) {
  yield* BUILD[site.kind](site, env, out);
}
