// Keep only recent ride details. Challenge progress is cumulative and contains
// no routes, coordinates or platform arrays beyond the first three line labels.
const MAX_RIDES = 30;
// One small summary per area supported by the byte-sized boarding index.
const MAX_AREAS = 256;
export const LINE_GOAL = 3;
export const AREA_GOAL = 5;

function name(value, max = 96) {
  if (typeof value !== 'string' || value.length > max || /[\x00-\x1f]/.test(value)) return '';
  return value.trim();
}

function trip(row) {
  if (!row || !Number.isSafeInteger(row.time) || row.time <= 0 || row.time > 253402268399999) return null;
  const region = name(row.region, 64), route = name(row.route);
  const from = name(row.from, 160), to = name(row.to, 160);
  if (!region || !route || !from || !to) return null;
  if (row.stops != null && (!Number.isSafeInteger(row.stops) || row.stops < 1 || row.stops > 65535)) return null;
  return { region, route, from, to, time: row.time, transfer: row.transfer === true, stops: row.stops ?? null };
}

export function readJournal(value) {
  if (value?.version !== 1 || !Array.isArray(value.trips)) return [];
  const trips = [];
  for (const row of value.trips.slice(0, MAX_RIDES)) {
    const entry = trip(row);
    if (entry) {
      if (entry.transfer && row.unlinked === true) entry.unlinked = true;
      trips.push(entry);
    } else {
      // Filtering a damaged row brings unrelated rides together. Keep
      // this boundary through subsequent saves without losing the
      // transfer itself or any valid older rides.
      const newer = trips[trips.length - 1];
      if (newer?.transfer) newer.unlinked = true;
    }
  }
  return trips;
}

function credit(areas, region, route, transfer) {
  let area = areas.get(region);
  if (!area) {
    if (areas.size >= MAX_AREAS) return;
    area = { region, lines: [], transferred: false };
    areas.set(region, area);
  }
  if (area.lines.length < LINE_GOAL && !area.lines.includes(route)) area.lines.push(route);
  if (transfer) area.transferred = true;
}

// Area names are user data. A Map keeps even names like "__proto__" harmless.
// Replay the retained rides for legacy phone saves and partially lost summaries.
export function readChallenges(value) {
  const areas = new Map();
  const trips = readJournal(value);
  let crossed = false;
  if (value?.version === 1 && Array.isArray(value.areas)) {
    for (const row of value.areas.slice(0, MAX_AREAS)) {
      const region = name(row?.region, 64);
      if (!region || !Array.isArray(row.lines)) continue;
      for (const label of row.lines.slice(0, LINE_GOAL)) {
        const route = name(label);
        if (route) credit(areas, region, route, row.transferred === true);
      }
    }
    crossed = value.crossed === true && areas.size >= 2 && [...areas.values()].some(a => a.transferred);
  }
  for (let i = trips.length - 1; i >= 0; i--) {
    const entry = trips[i];
    credit(areas, entry.region, entry.route, entry.transfer);
    if (entry.transfer && !entry.unlinked && trips[i + 1] && trips[i + 1].region !== entry.region) crossed = true;
  }
  return { trips, areas, crossed };
}

export function record(value, pack, leg, time) {
  const { trips, areas, crossed } = readChallenges(value);
  const route = pack.routes[leg.route];
  const entry = route && trip({
    region: route.areaName ?? pack.name,
    route: route.name == null ? '' : String(route.name),
    from: pack.stops[leg.from]?.name, to: pack.stops[leg.to]?.name,
    time, transfer: leg.transfer, stops: leg.end - leg.start
  });
  let changedArea = false;
  if (entry) {
    if (entry.transfer) {
      // The first surviving ride may not be the actual previous ride.
      if (!trips.length || !trip(value.trips[0])) entry.unlinked = true;
      else changedArea = trips[0].region !== entry.region;
    }
    credit(areas, entry.region, entry.route, entry.transfer);
    trips.unshift(entry);
  }
  // Additive fields keep old readers compatible with the 30-ride list.
  return { version: 1, trips: trips.slice(0, MAX_RIDES), areas: [...areas.values()], crossed: crossed || changedArea };
}

// Existing callers with only a list still get the original recent-window view.
export function progress(trips, region) {
  const here = trips.filter(t => t.region === region);
  return {
    lines: new Set(here.map(t => t.route)).size,
    regions: new Set(trips.map(t => t.region)).size,
    transferred: here.some(t => t.transfer)
  };
}
