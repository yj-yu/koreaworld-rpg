import { nextOrigin, serviceFor } from '../../app-ext/regional-transit/planner-time.js';
import { closest, hubType } from './catalog.js';

// Calendar expansion replaces the pack. Weak keys release these small indexes
// with the corresponding view, even when two areas share a physical stop.
const directory = new WeakMap();
const BOARD = 1, EXIT = 2;
const normalize = s => String(s).toLowerCase().replace(/\s+/g, '');

function indexFor(pack, minute) {
  const cached = directory.get(pack);
  if (cached && (cached.minute == null || cached.minute === minute)) return cached;
  let timed = false;
  const flags = new Uint8Array(pack.stops.length);
  for (const route of pack.routes || []) {
    const seq = route.stops;
    if (route.departures?.length === 0) {
      if (!route.previousDepartures?.length && !route.nextDepartures?.length) continue;
      // A day off can still have a previous service in flight. A rider
      // cannot exit from it until after a boardable visit in this window.
      timed = true;
      const service = serviceFor(route, pack.stops);
      let boarded = false;
      for (let i = 0; i < seq.length; i++) {
        if (boarded) flags[seq[i]] |= EXIT;
        if (i + 1 < seq.length && Number.isFinite(nextOrigin(service, i, minute))) {
          flags[seq[i]] |= BOARD;
          boarded = true;
        }
      }
      continue;
    }
    for (let i = 0; i < seq.length; i++) {
      if (i) flags[seq[i]] |= EXIT;
      if (i + 1 < seq.length) flags[seq[i]] |= BOARD;
    }
  }
  // A joined view's indices can be offset or shared. Route sequences above
  // and array positions here both refer to the view's native platform order.
  const positions = new Map(pack.stops.map((stop, i) => [stop, i]));
  const result = { flags, positions, links: new Map(), minute: timed ? minute : null };
  directory.set(pack, result);
  return result;
}

function category(name) {
  if (/공항.*터미널|화물터미널/.test(name)) return null;
  // 여객터미널 also appears on intercity bus signs. Gimhae and Jangyu
  // omit the vehicle type, and some kerbs fall outside the linked hub.
  if (/(?:버스|자동차|종합|^김해|^장유)\s*여객\s*터미널/.test(name)) return 'coach';
  if (/여객\s*터미널|유람선|여객선|부두|선착장/.test(name)) return 'port';
  if (/공용정류장|공동정류장|시외정류장|고속버스정류장/.test(name)) return 'coach';
  if (/역(건너|맞은편|공영주차장|정문|동광장|서광장)/.test(name) && !/지역|구역|방역|해역/.test(name)) return 'rail';
  return hubType(name);
}

function hubLinks(pack, index, role) {
  if (index.links.has(role)) return index.links.get(role);
  const links = new Map();
  if (!pack.hubs?.length) {
    index.links.set(role, links);
    return links;
  }
  // The temporary grid covers every platform within 650 m in nine cells.
  const cells = new Map();
  const key = (x, z) => Math.floor(x / 700) * 4096 + Math.floor(z / 700);
  for (const [i, stop] of pack.stops.entries()) {
    if (role && !(index.flags[i] & role)) continue;
    const code = key(stop.x, stop.z);
    if (!cells.has(code)) cells.set(code, []);
    cells.get(code).push(stop);
  }
  // Only the closest usable boarding or exit platforms for each facility.
  // Keep nearby alternative kerbs, never merge IDs. Check the same walking
  // radius as interchange navigation, including optional shelter offsets.
  for (const [type, name, lat, lon] of pack.hubs || []) {
    const x = (lon - 126.978) * 88237.38064104556, z = (37.5665 - lat) * 110950;
    const kind = type === 'station' ? 'rail' : type;
    const pool = [];
    const center = key(x, z);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const bucket = cells.get(center + dx * 4096 + dz);
      if (bucket) pool.push(...bucket);
    }
    const candidates = closest(pool, { x, z }, undefined, 4);
    for (const [stop, d] of candidates) {
      if (d > 650 || d > candidates[0][1] + 65) break;
      if (!links.has(stop)) links.set(stop, []);
      links.get(stop).push({ kind, name });
    }
  }
  index.links.set(role, links);
  return links;
}

// Match platform codes, initials, local scripts and the displayed name.
// Keep results bounded even for a one-character search on a small screen.
export function findStops(pack, origin, query, names, match, filter, use, minute = 0) {
  const q = normalize(query);
  const role = use === 'board' ? BOARD : use === 'exit' ? EXIT : 0;
  const index = indexFor(pack, minute);
  const hubs = filter || q ? hubLinks(pack, index, role) : null;
  const matches = s => match(s, q) || match(names(s), q);
  return closest(pack.stops, origin, stop => {
    if (role && !(index.flags[index.positions.get(stop)] & role)) return false;
    const links = hubs?.get(stop);
    if (filter && category(stop.name) !== filter && !links?.some(h => h.kind === filter)) return false;
    if (!q) return 1;
    if (normalize(stop.id) === q) return 3;
    // A village name often occurs in every nearby school, junction and
    // industrial park. Keep its own platforms ahead of those partial hits.
    if (matches(stop.name)) {
      return normalize(stop.name) === q || normalize(names(stop.name)) === q ? 2 : 1;
    }
    if (match(String(stop.id), q)) return 1;
    return links?.some(h => (!filter || filter === h.kind) && matches(h.name)) ? 1 : 0;
  }, 14);
}

export function listPage(items, start, render, change, button) {
  const size = 12;
  const page = items.slice(start, start + size).map((item, i) => render(item, start + i)).join('');
  if (items.length <= size) return page;
  const prev = button('‹', () => change(start - size), 'k', !start);
  const next = button('›', () => change(start + size), 'k', start + size >= items.length);
  return page + '<div class="two">' + prev + next + '</div>' +
    '<center>' + (start + 1) + ' / ' + items.length + '</center>';
}
