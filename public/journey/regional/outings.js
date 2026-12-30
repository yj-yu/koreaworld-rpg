// Only ferry edges and successive sections of the same run imply a connection.
import { offset, maxStops, normalize, placeLabel } from './plan.js';
import { piers } from '../islands/piers.js';
import { sailings, leg, next, minute, hold } from '../islands/network.js';
import { islandRuns, regions } from '../rural/places.js';
import { daily, clock } from '../rural/daily.js';

const portKeys = new Map(Object.entries(piers).map(([key, port]) => [port, key]));
const portId = key => 'islands:' + key;

export function cargoLeg(region) {
  const stops = Object.prototype.hasOwnProperty.call(islandRuns, region) && islandRuns[region];
  if (!stops || stops.length !== 2) return;
  const [start, end] = stops.map(stop => portKeys.get(stop));
  const edge = leg(start, end);
  if (edge && !edge.land) return edge;
}

function* deliveries(time, blocked) {
  const { day } = clock(time);
  for (const key of Object.keys(islandRuns)) {
    const edge = cargoLeg(key);
    if (!edge || !Object.prototype.hasOwnProperty.call(regions, key)) continue;
    const items = regions[key].crops.map(crop => daily(key, crop, day))
      .filter(item => item.allocation > 0);
    if (!items.length) continue;
    yield {
      kind:'delivery',
      ids:['rural:' + key, portId(edge.from), portId(edge.to)],
      goods:items.map(item => item.name),
      blocked, minutes:edge.minutes,
    };
  }
}

function* sail(time, blocked) {
  const now = minute(time);
  for (const { a, b } of sailings) {
    for (const [from, to] of [[a, b], [b, a]]) {
      const out = leg(from, to);
      const back = leg(to, from);
      if (!out || !back || out.land || back.land) continue;
      const visit = next(out, now);
      // Reserve 30 game minutes to explore. The return is a preview because
      // itinerary stops must be unique and no boat is reserved here.
      const home = next(back, visit.end + 30);
      yield {
        kind:'sea', ids:[portId(from), portId(to)], blocked,
        visit, home, minutes:out.minutes, sameDay:home.end < 1440,
      };
    }
  }
}

// No geometry here. The tracker still checks the actual endpoint before
// handing off automatically. A relation may have several disjoint runs.
function* rambles(rows, slots) {
  const byKey = slots === 1 ? null : new Map();
  if (byKey) for (const row of rows) if (row.parts > 1) byKey.set(row.key, row);
  for (const row of rows) {
    // A single-stage run cannot seed a pair. With just one slot left,
    // offer every valid stage once, without implying a connection.
    if (row.parts === 1 || slots === 1) {
      if (row.length > 0 && row.length <= 25000) yield {
        kind:row.group === 'cycle' ? 'cycle' : 'walk',
        ids:['trails:' + row.key], metres:row.length, gain:row.gain, views:row.views, first:row,
      };
      continue;
    }
    const ids = [];
    let metres = 0, gain = 0, views = 0;
    const prefix = row.key.slice(0, row.key.lastIndexOf('-') + 1);
    for (let i = row.part; i <= row.parts && ids.length < 3; i++) {
      const step = byKey.get(prefix + i);
      if (!step || step.name !== row.name || step.parts !== row.parts ||
          step.group !== row.group || step.run !== row.run || step.part !== i) break;
      if (metres + step.length > 25000) break;
      ids.push('trails:' + step.key);
      metres += step.length;
      gain += step.gain;
      views += step.views;
      if (ids.length >= 2) yield {
        kind:row.group === 'cycle' ? 'cycle' : 'walk',
        ids:ids.slice(), metres, gain, views, first:row,
      };
    }
  }
}

export function outingOptions({ rows, time, weather, slots = maxStops }) {
  if (slots < 1) return [];
  const blocked = hold(weather);
  // A delivery can reuse its origin but always needs two more ports.
  if (slots === 1) return [...sail(time, blocked), ...rambles(rows, slots)];
  return [...deliveries(time, blocked), ...sail(time, blocked), ...rambles(rows, slots)];
}

function outingMatcher(t, needle) {
  const translations = new Map();
  return (name, suffix) => {
    const { display, local } = placeLabel(name, t, translations);
    const part = suffix ? normalize(suffix) : '';
    return (display + part).includes(needle) || (local !== '' && (local + part).includes(needle));
  };
}

export function searchOutings(options, { index, ids, origin, recent, t, mode, query = '', fresh = false }) {
  const excluded = new Set(ids);
  if (fresh && recent) {
    for (const row of recent) if (typeof row.key === 'string' && row.key) excluded.add(row.kind + ':' + row.key);
  }
  const needle = normalize(query);
  const last = ids[ids.length - 1];
  const start = index.get(last) || origin;
  const matches = needle ? outingMatcher(t, needle) : null;
  const results = [];
  // Only a continuation can shorten one unique catalogue sequence into another.
  const addedStages = last?.startsWith('trails:') ? new Set() : null;
  nextOption: for (const option of options) {
    if (mode && mode !== option.kind) continue;
    // Allow continuing from the last stop, never duplicate a visited port.
    const skip = Number(option.ids[0] === last);
    if (ids.length + option.ids.length - skip > maxStops) continue;
    if (option.ids.length === skip) continue;
    for (let i = skip; i < option.ids.length; i++) {
      if (excluded.has(option.ids[i])) continue nextOption;
    }
    // Search the catalogue in place. Most options will not match typed
    // text, so defer copying the itinerary and its points until they do.
    const begin = option.first ? skip : 0;
    if (matches) {
      let found = false;
      for (let i = begin; i < option.ids.length; i++) {
        const point = index.get(option.ids[i]);
        if (!point) continue nextOption;
        if (matches(point.name, point.suffix)) { found = true; break; }
      }
      if (!found && !option.goods?.some(item => matches(item))) continue;
    }
    const append = option.ids.slice(skip);
    // A stage represents travel, whereas a port is a shared transfer point.
    // Both A-B-C and B-C may extend an itinerary ending at A. Only count
    // the distance and ascent of the new sections, and show them once.
    let trip = option;
    if (option.first && addedStages) {
      const sequence = append.join('/');
      if (addedStages.has(sequence)) continue;
      addedStages.add(sequence);
      if (skip) {
        const { first, metres, gain, views } = option;
        trip = { ...option, ids:append, metres:metres - first.length,
          gain:gain - first.gain, views:views - first.views };
      }
    }
    const points = new Array(trip.ids.length);
    for (let i = 0; i < trip.ids.length; i++) {
      const point = index.get(trip.ids[i]);
      if (!point) continue nextOption;
      points[i] = point;
    }
    const distance = offset(start, points[0])?.distance ?? Infinity;
    results.push({ ...trip, points, append, distance });
  }
  return results.sort((a, b) => a.distance - b.distance ||
    Number(b.sameDay ?? true) - Number(a.sameDay ?? true) ||
    a.ids.length - b.ids.length || a.ids[0].localeCompare(b.ids[0]));
}
