import { metersBetween } from '../../public/app-ext/regional-transit/planner-walk.js';

const clean = value => String(value ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

function stopOf(row) {
  const id = clean(row.nodeid), name = clean(row.nodenm);
  const lat = Number(row.gpslati), lon = Number(row.gpslong);
  if (id && name && lat >= 32 && lat <= 39 && lon >= 124 && lon <= 132) {
    return { id, name, lat, lon };
  }
}

function kindOf(type) {
  if (/농어촌|농촌|농어민/.test(type)) return 'rural';
  if (/지선|마을/.test(type)) return 'branch';
  return 'bus';
}

function directionOf(row) {
  const code = clean(row.updowncd);
  return code === '0' ? 'up' : code === '1' ? 'down' : 'unknown';
}

function stationMap(stations, report) {
  const byId = new Map();
  for (const row of stations) {
    const stop = stopOf(row);
    if (!stop) {
      report.invalidStations++;
      continue;
    }
    if (byId.has(stop.id)) {
      const prior = byId.get(stop.id);
      if (prior && metersBetween(prior, stop) > 70) {
        report.ambiguousStations++;
        byId.set(stop.id, null);
      }
    } else byId.set(stop.id, stop);
  }
  return byId;
}

function resolve(row, catalog, known, report) {
  const id = clean(row.nodeid);
  const station = catalog.get(id);
  const observed = stopOf(row);
  if (!id || station === null || (!station && !observed)) return;
  if (station && observed) {
    if (station.name !== observed.name) report.nameDifferences++;
    if (metersBetween(station, observed) > 70) {
      report.coordinateConflicts++;
      return;
    }
    report.crossChecked++;
  } else if (station) report.recoveredFromCatalog++;
  else report.sequenceOnly++;
  const stop = station ?? observed;
  if (known.has(id) && metersBetween(known.get(id), stop) > 70) {
    report.coordinateConflicts++;
    return;
  }
  known.set(id, stop);
  return stop;
}

// Keep direction-specific order. Some feeds restart nodeord at one on the
// return trip. A repeated ID later in a trip is a real visit, not a duplicate.
function sections(rows, routeId) {
  const groups = new Map();
  for (const row of rows) {
    const direction = directionOf(row);
    if (!groups.has(direction)) groups.set(direction, new Map());
    const positions = groups.get(direction);
    const n = Number(row.nodeord);
    if (!clean(row.nodeord) || !Number.isSafeInteger(n) || n < 0 ||
        (clean(row.routeid) && clean(row.routeid) !== routeId)) return [];
    if (positions.has(n)) {
      if (clean(positions.get(n).nodeid) !== clean(row.nodeid)) return [];
    } else positions.set(n, row);
  }
  // A partly missing directional field cannot be used to reconstruct
  // continuity safely. Keep it for review outside the playable graph.
  if (groups.has('unknown') && groups.size > 1) return [];
  return [...groups].sort(([a], [b]) => compare(a, b))
    .map(([direction, positions]) => [direction, [...positions].sort(([a], [b]) => a - b)]);
}

export function normalizeCity({ cityCode, name, stations, routes }) {
  const report = {
    invalidStations: 0, ambiguousStations: 0, nameDifferences: 0, coordinateConflicts: 0,
    crossChecked: 0, recoveredFromCatalog: 0, sequenceOnly: 0, rejected: []
  };
  const catalog = stationMap(stations, report);
  const known = new Map(), indexes = new Map(), seen = new Set();
  const pack = {
    id: 'tago-' + cityCode, name: clean(name), source: 'MOLIT TAGO 15098529, 15098534',
    stops: [], routes: []
  };
  const ordered = routes.slice().sort((a, b) => compare(clean(a.routeid), clean(b.routeid)));
  for (const route of ordered) {
    const routeId = clean(route.routeid);
    if (!routeId || seen.has(routeId)) throw new Error('TAGO missing or duplicate route ID');
    seen.add(routeId);
    const groups = sections(route.rows, routeId);
    if (!groups.length) report.rejected.push({ routeId, reason: 'order-or-direction' });
    for (const [direction, positions] of groups) {
      const sequence = [];
      let reason;
      for (let i = 0; i < positions.length; i++) {
        const [n, row] = positions[i];
        if (i && n !== positions[i - 1][0] + 1) {
          reason = 'missing-order';
          break;
        }
        const stop = resolve(row, catalog, known, report);
        if (!stop) {
          reason = 'invalid-platform';
          break;
        }
        if (stop.id !== sequence.at(-1)?.id) sequence.push(stop);
      }
      if (reason || sequence.length < 2) {
        report.rejected.push({ routeId, direction, reason: reason ?? 'too-short' });
        continue;
      }
      const loop = sequence[0].id === sequence.at(-1).id;
      const stops = sequence.map(stop => {
        if (!indexes.has(stop.id)) {
          indexes.set(stop.id, pack.stops.length);
          pack.stops.push(stop);
        }
        return indexes.get(stop.id);
      });
      // First and last vehicle fields on a route do not constitute a
      // timetable, especially for a separately numbered return direction.
      pack.routes.push({
        id: routeId + ':' + direction, name: clean(route.routeno) || routeId,
        direction: loop ? 'loop' : direction, kind: kindOf(clean(route.routetp)), stops
      });
    }
  }
  return { pack, report };
}

// Arrival forecasts are transient. Check route membership and nonnegative
// estimates without exporting forecasts as scheduled departures.
export function validateArrivals(pack, samples) {
  const result = { sampled: samples.length, matched: 0, unexpected: 0, invalid: 0, empty: 0 };
  const byNode = new Map(pack.stops.map((s, i) => [s.id, i]));
  for (const { nodeId, rows } of samples) {
    const index = byNode.get(nodeId);
    const expected = new Set(pack.routes.filter(r => r.stops.includes(index))
      .map(r => r.id.slice(0, r.id.lastIndexOf(':'))));
    if (!rows.length) result.empty++;
    for (const row of rows) {
      if (clean(row.nodeid) !== nodeId || !/^\d+$/.test(clean(row.arrtime)) ||
          !/^\d+$/.test(clean(row.arrprevstationcnt))) result.invalid++;
      else if (expected.has(clean(row.routeid))) result.matched++;
      else result.unexpected++;
    }
  }
  return result;
}
