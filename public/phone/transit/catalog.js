import { validShelter } from '../../app-ext/regional-transit/planner-walk.js';
import { expandShortTurns } from './short-turns.js';
import { LOCAL_RADIUS } from './nearby.js';

// The nationwide manifest is small. Keep only one selected service area in memory.
export function catalog(regions, origin, position) {
  const lat = origin.lat - position.z / origin.kz;
  const lon = origin.lon + position.x / origin.kx;
  return regions.map((region, slot) => {
    const [w, s, e, n] = region.bbox;
    const dx = Math.max(0, w - lon, lon - e) * origin.kx;
    const dz = Math.max(0, s - lat, lat - n) * origin.kz;
    return { ...region, slot, distance: Math.hypot(dx, dz) };
  }).sort((a, b) => a.distance - b.distance || a.name.localeCompare(b.name, 'ko'));
}

// These county snapshots lack headways. Select the rural simulation
// profile without changing the source classification or agency data.
const countyAreas = new Set(['영덕', '울진', '청송', '울릉']);

export function preparePack(pack, id, project, fromJSON = false) {
  if (pack.id !== id || !pack.routes?.length || !pack.stops?.length) throw Error('Invalid area');
  const stops = pack.stops.map((s, index) => {
    if (!(s.lat >= 32 && s.lat <= 39 && s.lon >= 124 && s.lon <= 132 && s.name)) throw Error('Invalid platform');
    const projected = project(s.lat, s.lon);
    const shelter = s.shelter;
    const position = shelter && validShelter(shelter, projected[0], projected[1]) ? shelter : projected;
    if (!fromJSON) {
      const [x, z] = position;
      return { ...s, x, z, index };
    }
    const x = position[0], z = position[1];
    // JSON platforms with the standard fields can store the projected point
    // in the object itself. Keep additional fields on extended stop records.
    // Count plain JSON fields without allocating a key array per stop.
    let fields = 0;
    for (const _ in s) fields++;
    if (s.id !== undefined && fields === (shelter === undefined ? 4 : 5)) {
      const { id, name, lat, lon } = s;
      return shelter === undefined ? { id, name, lat, lon, x, z, index }
        : { id, name, lat, lon, shelter, x, z, index };
    }
    return { ...s, x, z, index };
  });
  for (const r of pack.routes) {
    const sequence = r.stops;
    if (sequence.length < 2) throw Error('Invalid sequence');
    for (let j = 0; j < sequence.length; j++) {
      const i = sequence[j];
      if (!Number.isInteger(i) || !stops[i]) throw Error('Invalid sequence');
    }
  }
  if (pack.shortTurns || pack.extensions) {
    const { shortTurns, extensions, ...area } = pack;
    return { ...area, stops, routes: expandShortTurns(pack) };
  }
  const county = id.startsWith('osm-') && countyAreas.has(pack.name);
  const routes = county ? pack.routes.map(r => r.kind === 'bus' && r.departures == null
    ? { ...r, kind: 'rural', kindEstimated: true } : r) : pack.routes;
  return { ...pack, stops, routes };
}

// Rank before cutting the list. Zero excludes a stop, positive ranks
// prefer stronger matches, with distance breaking ties within each rank.
export function closest(stops, p, rank = () => 1, limit = 8) {
  const found = [];
  let position = 0;
  for (const stop of stops) {
    const priority = rank(stop, position++);
    if (!priority) continue;
    const d = (stop.x - p.x) ** 2 + (stop.z - p.z) ** 2;
    let i = found.length;
    while (i) {
      const other = found[i - 1];
      if (other.priority > priority || (other.priority === priority && other.d <= d)) break;
      i--;
    }
    if (i === limit) continue;
    // Reuse the displaced tail even if the feed is farthest first.
    // Equal-priority ties still follow native platform order.
    const row = found.length === limit ? found.pop() : { stop, d, priority };
    row.stop = stop;
    row.d = d;
    row.priority = priority;
    for (let j = found.length; j > i; j--) found[j] = found[j - 1];
    found[i] = row;
  }
  return found.map(({ stop, d }) => [stop, Math.sqrt(d)]);
}

// Fetch only tiles whose rectangle intersects the walking radius.
// Do not deduplicate by name. Opposite platforms often share a sign.
export async function localBoards(p, load, radius = LOCAL_RADIUS) {
  const { k } = await load('data/korea-bus-stops.json');
  const jobs = [];
  const gap = (v, tile) => Math.max(0, tile * 16000 - v, v - (tile + 1) * 16000);
  const reach = radius + 64;
  // Test the radius in native decimetres. A 960 m by 280 m offset
  // belongs on the 1 km boundary even when metres round up.
  const x0 = p.x, z0 = p.z, px = x0 * 10, pz = z0 * 10;
  const range = radius * 10, range2 = range * range;
  const limit = 8, boards = [], scores = [], sources = [];
  async function readTile(x, z, source) {
    let rows;
    try {
      rows = await load('korea/bs_' + x + '_' + z + '.json');
    } catch {
      // Installed and missing tiles can share an edge.
      return;
    }
    if (!Array.isArray(rows)) return;
    for (const row of rows) {
      if (!Array.isArray(row) || typeof row[4] !== 'string' ||
          !Number.isFinite(row[0]) || !Number.isFinite(row[1])) continue;
      const dx = row[0] - px;
      if (Math.abs(dx) > range) continue;
      const dz = row[1] - pz;
      if (!(dx * dx + dz * dz <= range2)) continue;
      // Keep the planner's metre-based ranking and displayed precision.
      const d = (row[0] / 10 - x0) ** 2 + (row[1] / 10 - z0) ** 2;
      // Tie order is manifest order, then row order, even when a later
      // tile arrives first and has already filled all eight slots.
      let i = boards.length;
      while (i && (d < scores[i - 1] || (d === scores[i - 1] && source < sources[i - 1]))) {
        if (i < limit) {
          boards[i] = boards[i - 1];
          scores[i] = scores[i - 1];
          sources[i] = sources[i - 1];
        }
        i--;
      }
      if (i === limit) continue;
      boards[i] = row;
      scores[i] = d;
      sources[i] = source;
    }
  }

  for (let i = 0; i < k.length; i += 2) {
    const x = k[i], z = k[i + 1];
    const dx = gap(x0, x);
    if (dx > reach) continue;
    const dz = gap(z0, z);
    if (dz > reach || Math.hypot(dx, dz) > reach) continue;
    jobs.push(readTile(x, z, i));
  }
  // The fulfilled promises retain no tile arrays while slower tiles load.
  await Promise.all(jobs);
  return boards.map(([a, b, , , name, ref, routes], i) => [
    { x: a / 10, z: b / 10, name, ref, routes }, Math.min(radius, Math.sqrt(scores[i]))
  ]);
}

export function hubType(name) {
  if (/여객선|선착장|페리(?!움)|크루즈\s*터미널|도선장|항구|항여객|항구입구|연안부두/.test(name)) return 'port';
  if (/터미널|정류소.*시외|버스공용|버스공동|버스정류장.*시외/.test(name)) return 'coach';
  if (/기차역|철도역|역(앞|광장|입구|후문|동문|서문|환승|[.(\s]|$)/.test(name) && !/지역|구역|방역|해역/.test(name)) return 'rail';
  return null;
}
