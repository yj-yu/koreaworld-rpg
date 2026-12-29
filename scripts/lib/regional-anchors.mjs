// Offline only. ESA WorldCover (40 m, public/korea/lc_*.bin) is a hint,
// not the rendered coastline. Never override mixed shore cells or existing
// buildings and roads. Leave unknown tiles, gaps and tiny islands alone.
import { around, bearingKey, STOP_KM } from '../../public/npc/regional-citizen.js';
import { landAt, toXZ } from '../bake-salt-pans.mjs';
import { roadsRound, builtOn } from './country/ground.mjs';

const WATER = 13;
const land = new Set([0, 1, 2, 11, 12]);
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos(a.lat * Math.PI / 180));

function square(x, z, test) {
  for (const dx of [0, 40, -40]) for (const dz of [0, 40, -40]) {
    if (!test(landAt(x + dx, z + dz)?.cover)) return false;
  }
  return true;
}

export function inWater(point) {
  const [x, z] = toXZ(point.lat, point.lon);
  if (!square(x, z, v => v === WATER)) return false;
  return !builtOn(x, z, 20) && roadsRound(x, z, 20).next().done;
}

// The destination needs both a dry neighbourhood and a local pedestrian
// approach. A bridge or a motorway by itself is not such an approach.
export function accessible(point) {
  const [x, z] = toXZ(point.lat, point.lon);
  if (!square(x, z, v => land.has(v))) return false;
  let approach = false;
  for (const road of roadsRound(x, z, 65)) {
    if (road.bridge) continue;
    if (road.d < 0) return false;
    if (road.c >= 1 && road.c <= 6) approach = true;
  }
  return approach;
}

// Rotating in alternating directions preserves the seed's original range.
// Use both directions on ties. Do not move to another circle when there is
// no safe option, for example around a small island without a road network.
export function dryBearing(reg, spec, stop) {
  const { seed, inner, outer } = spec;
  const sign = seed & 1 ? -1 : 1;
  for (let delta = 1; delta < 360; delta++) {
    const angle = (seed % 360 + sign * (delta & 1 ? delta + 1 : -delta) / 2 + 360) % 360;
    const next = around(reg, seed, inner, outer, angle);
    if (stop && km(stop, next) > STOP_KM) continue;
    if (accessible(next)) return angle;
  }
}

// Match the source point as well as the role. The real atlas sights and
// terminal stops in a resident's timetable are never synthetic inputs.
export function syntheticPoints(n, reg, h) {
  const kinds = [
    ['home', h, .4, 1.8], ['work', h >>> 3, .2, 1.2], ['work', h >>> 13, 1.5, 4],
    ['leisure', h >>> 7, .5, 1.5], ['shelter', h >>> 8, .2, .8],
  ];
  const result = [];
  for (const [kind, [role, seed, inner, outer]] of kinds.entries()) {
    const point = n.anchors[role];
    const original = around(reg, seed, inner, outer);
    if (original.lat !== point.lat || original.lon !== point.lon) continue;
    result.push({ key: bearingKey(kind, seed), role, point, seed, inner, outer });
  }
  return result;
}
