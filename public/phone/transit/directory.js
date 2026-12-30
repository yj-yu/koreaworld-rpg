import { stopUse, PICKUP_ONLY as BOARD, DROP_OFF_ONLY as EXIT } from '../../app-ext/regional-transit/planner-walk.js';
import { nextOrigin, serviceFor } from '../../app-ext/regional-transit/planner-time.js';
import { closest, hubType } from './catalog.js';

// Calendar expansion replaces the pack. Weak keys release these small indexes
// with the corresponding view, even when two areas share a physical stop.
const directory = new WeakMap();
const NEAR_HUB = 4;

function restrict(flags, stops) {
  const use = stopUse(stops);
  if (use) for (const [i, allowed] of use) flags[i] &= allowed;
  return flags;
}
const normalize = s => String(s).toLowerCase().replace(/\s+/g, '');

// Use the same day and direction rules for the whole directory and for
// an individual line. A different service at the same bay cannot supply
// a missing departure, or turn the selected line's terminal into a start.
function markCalls(flags, route, stops, minute) {
  const seq = route.stops, use = stopUse(stops);
  if (route.departures?.length !== 0) {
    let first = 0;
    while (first < seq.length && use?.get(seq[first]) === EXIT) first++;
    for (let i = first; i < seq.length; i++) {
      if (i > first) flags[seq[i]] |= EXIT;
      if (i + 1 < seq.length) flags[seq[i]] |= BOARD;
    }
    return;
  }
  if (!route.previousDepartures?.length && !route.nextDepartures?.length) return;
  // A day off can still have a previous service in flight. A rider
  // cannot exit from it until after a boardable visit in this window.
  const service = serviceFor(route, stops);
  let boarded = false;
  for (let i = 0; i < seq.length; i++) {
    if (boarded) flags[seq[i]] |= EXIT;
    if (i + 1 < seq.length && use?.get(seq[i]) !== EXIT && Number.isFinite(nextOrigin(service, i, minute))) {
      flags[seq[i]] |= BOARD;
      boarded = true;
    }
  }
}

// Use the stop's position in this view, not stop.index (a joined pack
// can carry a different index). A plain name search needs no timetable.
function indexFor(pack, minute, role) {
  let index = directory.get(pack);
  if (!index) {
    index = { links: new Map() };
    directory.set(pack, index);
  }
  if (!role) return index;
  if (!index.regular) {
    const flags = new Uint8Array(pack.stops.length);
    const overnight = [];
    for (const route of pack.routes || []) {
      if (route.departures?.length === 0) {
        if (route.previousDepartures?.length || route.nextDepartures?.length) overnight.push(route);
        continue;
      }
      markCalls(flags, route, pack.stops, minute);
    }
    index.regular = index.flags = restrict(flags, pack.stops);
    index.overnight = overnight;
  }
  if (!index.overnight.length || index.minute === minute) return index;

  // On a day off an earlier bus may still be in flight. Only those lines
  // can change flags as the clock advances. Always restart from regular
  // service so a missed departure cannot survive a later search.
  const flags = index.regular.slice();
  for (const route of index.overnight) {
    markCalls(flags, route, pack.stops, minute);
  }
  restrict(flags, pack.stops);
  if (flags.some((value, i) => value !== index.flags[i])) {
    index.links.delete(BOARD);
    index.links.delete(EXIT);
  }
  index.flags = flags;
  index.minute = minute;
  return index;
}

// The nearest four kerbs can all be on the other side of a large
// interchange. Confirm the full station name and reach before accepting
// a transfer centre or bare bay number (e.g. 하양역1).
function stationSign(stop, hubs) {
  if (!hubs) return false;
  const sign = /^(.+역)(?:(?:복합|광역)?환승센터(?:앞|건너|맞은편)?|[A-Z]|\d+(?:\.\d+)*)$/.exec(stop.name);
  if (!sign) return false;
  for (const [type, name, lat, lon, , radius = 650] of hubs) {
    if (type !== 'station' || (name.endsWith('역') ? name : name + '역') !== sign[1]) continue;
    const x = (lon - 126.978) * 88237.38064104556, z = (37.5665 - lat) * 110950;
    if (Math.hypot(stop.x - x, stop.z - z) <= Math.min(radius, 650)) return true;
  }
  return false;
}

const stationSide = /[가-힣0-9]역(?:\d+번?승강장|[동서남북](?:부광장|광장|부|측|편|문)|뒤편|[A-Z]?주차장|종점|버스환승센터)(?:$|[.(\s]|\d+$)/;

function category(stop, filter, hubs) {
  const { name } = stop;
  if (filter === 'rail') {
    if (!name.includes('역')) return null;
    // Keep bare bay numbers tied to a nearby station. A named gate,
    // boarding stand or side is explicit even without a mapped hall.
    if (stationSide.test(name) && !/지역|구역|방역|해역|무역|권역|유역/.test(name)) return 'rail';
    if (stationSign(stop, hubs)) return 'rail';
    // A sign can also name a coach terminal. Keep its original coach match.
    // Numbered exits distinguish station signs such as 탄방역1번출구
    // from 방역 and 구역. A bare number can be a village (입석역3리).
    if (name.includes('출') && /역\s*(?:\d+\()?\d+(?:번?[.,\u00b7]\d+)*번?\s*출입?구/.test(name)) return 'rail';
  }
  // Most signs name neither terminal type. Skip unrelated patterns
  // during a full-area search without retaining an index per filter.
  if (filter === 'coach' && !/터미널|정류|버스공|승하차/.test(name)) return null;
  if (filter === 'port' && !/여객|유람선|부두|선착장|페리|항구|크루즈|도선장/.test(name)) return null;
  if (/공항.*터미널|화물터미널/.test(name)) return null;
  // 여객터미널 also appears on intercity bus signs. Gimhae and Jangyu
  // omit the vehicle type, and some kerbs fall outside the linked hub.
  if (/(?:버스|자동차|종합|^김해|^장유)\s*여객\s*터미널/.test(name)) return 'coach';
  if (/여객\s*터미널|유람선|여객선|부두|선착장/.test(name)) return 'port';
  // A roadside intercity call can be a 정류소 or 정류장. A direction
  // such as 시외방향 alone is not evidence of intercity service.
  if (/공용정류장|공동정류장|시외\s*(?:버스\s*)?정류[장소]|고속\s*버스\s*정류[장소]/.test(name)) return 'coach';
  if (/시외\s*버스\s*(?:[가-힣]{2}정류[장소]|승하차)/.test(name)) return 'coach';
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
  // Hash collisions only cost a Map lookup. Always verify the full cell.
  const occupied = new Uint32Array(32);
  const key = (x, z) => Math.floor(x / 700) * 4099 + Math.floor(z / 700);
  // Reserve only cells a facility will actually inspect. Most platforms
  // in a rural district lie far outside every interchange's walking range.
  for (const [, , lat, lon] of pack.hubs) {
    const center = key((lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const code = center + dx * 4099 + dz;
      occupied[(code >>> 5) & 31] |= 1 << (code & 31);
      cells.set(code, null);
    }
  }
  for (let i = 0; i < pack.stops.length; i++) {
    const stop = pack.stops[i];
    if (role && !(index.flags[i] & role)) continue;
    const code = key(stop.x, stop.z);
    if (!(occupied[(code >>> 5) & 31] & (1 << (code & 31)))) continue;
    const bucket = cells.get(code);
    if (bucket === undefined) continue;
    if (role && !index.overnight.length) index.flags[i] |= NEAR_HUB;
    if (bucket) bucket.push(stop);
    else cells.set(code, [stop]);
  }
  // Only the closest usable boarding or exit platforms for each facility.
  // Keep nearby alternative kerbs, never merge IDs. Check the same walking
  // radius as interchange navigation, including optional shelter offsets.
  for (const [type, name, lat, lon, , radius = 650] of pack.hubs || []) {
    const x = (lon - 126.978) * 88237.38064104556, z = (37.5665 - lat) * 110950;
    const kind = type === 'station' ? 'rail' : type;
    const pool = [];
    const reach = Math.min(radius, 650);
    const center = key(x, z);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const bucket = cells.get(center + dx * 4099 + dz);
      if (!bucket) continue;
      // A busy terminal can have hundreds of nearby signs. Discard
      // those outside its bounding square before ranking the nearest four.
      for (const stop of bucket) {
        if (Math.abs(stop.x - x) <= reach && Math.abs(stop.z - z) <= reach) pool.push(stop);
      }
    }
    const candidates = closest(pool, { x, z }, undefined, 4);
    for (const [stop, d] of candidates) {
      if (d > reach || d > candidates[0][1] + 65) break;
      if (!links.has(stop)) links.set(stop, []);
      links.get(stop).push({ kind, name });
    }
  }
  index.links.set(role, links);
  return links;
}

// A partial sign match must not reintroduce 서경주역 for 경주역. Limit
// this exception to a single cardinal prefix on a full facility query.
function differentDirection(name, q) {
  const label = normalize(name);
  return /^[동서남북]/.test(label) && label.startsWith(q, 1);
}

// Only an existing facility link can supply a shorter search name. Compare
// the whole locality, including direction prefixes like 서경주. Distinct
// coach bays can share a query without sharing a boarding position.
function facilityAlias(q, filter) {
  if ((!filter || filter === 'rail') && /^[가-힣0-9]{2,}역$/.test(q)) {
    const station = q.slice(0, -1);
    if (!station.endsWith('역')) return hub => hub.kind === 'rail' && normalize(hub.name) === station;
  }
  if ((!filter || filter === 'coach') && /^[가-힣0-9]{2,}터미널$/.test(q)) {
    const place = q.slice(0, -3);
    return hub => {
      if (hub.kind !== 'coach') return false;
      const name = normalize(hub.name);
      return name.startsWith(place) &&
        /^(?:종합|시외|고속|공용|공동|여객|버스|자동차)+터미널$/.test(name.slice(place.length));
    };
  }
  return null;
}

// The phone prints the agency label verbatim, including village names,
// directions and punctuation. Keep separators significant: 2-S is not 2S.
// Most labels and signs are already lowercase or Hangul with no spaces.
function sameLabel(value, q) {
  const s = String(value);
  return s === q || (/[^\da-z가-힣~_.()-]/.test(s) && normalize(s) === q);
}

const lineLabel = q => q.replace(/번$/, '');

// A departure board opened from a line hit must accept the same set of
// variants as the directory. 번 explicitly selects a place-only line too.
export function matchesLine(route, label) {
  if (route.name == null) return false;
  const name = String(route.name);
  return sameLabel(name, label) || (name.includes('번') && lineLabel(normalize(name)) === label);
}

// Pool only exact public labels, including loops and short workings.
// The one-byte-per-stop scratch space is discarded after each search.
function lineCalls(pack, q, minute) {
  const label = lineLabel(q);
  if (!label) return null;
  let flags;
  for (const route of pack.routes || []) {
    if (!matchesLine(route, label)) continue;
    flags ??= new Uint8Array(pack.stops.length);
    markCalls(flags, route, pack.stops, minute);
  }
  return flags && restrict(flags, pack.stops);
}

// Only expand a named facility. Keep the rest of the sign, including
// apartment numbers, school gates and the side of the road.
function alternateSign(q) {
  const part = /[가-힣0-9](초등학교|초교|아파트|apt)(?=$|앞|건너|맞은편|입구|옆|뒤|[삼사네]거리|교차로|방면|종점|상가|단지|[동서남북][측편]|[정후동서남북중]문|[가-힣]{0,2}분교|[0-9().,;/-])/.exec(q);
  if (!part) return null;
  const other = { 초등학교: '초교', 초교: '초등학교', 아파트: 'apt', apt: '아파트' };
  const start = part.index + 1;
  return q.slice(0, start) + other[part[1]] + q.slice(start + part[1].length);
}

// Match platform codes, initials, local scripts and the displayed name.
// Keep results bounded even for a one-character search on a small screen.
export function findStops(pack, origin, query, names, match, filter, use, minute = 0, includeLine = false) {
  const q = normalize(query);
  const alias = q && facilityAlias(q, filter);
  const role = use === 'board' ? BOARD : use === 'exit' ? EXIT : 0;
  const explicit = /\d|[가-힣][~_-][가-힣]|방면$|번$/.test(q);
  const line = explicit && lineCalls(pack, q, minute);
  // The selected service already has its own direction and day flags.
  // Build the full directory only for a facility filter or a competing
  // exact stop name/code, not for every village line lookup.
  let index = !line || filter ? indexFor(pack, minute, role) : null;
  const nativeId = alias || ((line || pack.id?.startsWith('kr-')) && /[가-힣]/.test(q));
  const hubs = filter || (q && !line) ? hubLinks(pack, index, role) : null;
  // Only stable day flags can keep the nearby-cell hint between queries.
  // Overnight roles may change with the clock and always use the Map.
  const nearby = hubs && role && !index.overnight.length ? index.flags : null;
  // Most labels keep their native spelling. Avoid a second name or
  // initials scan when the display translation returns the same string.
  const matches = s => {
    if (match(s, q)) return !alias || !differentDirection(s, q);
    const display = names(s);
    return display !== s && match(display, q) && (!alias || !differentDirection(display, q));
  };
  const exact = s => {
    if (sameLabel(s, q)) return true;
    const display = names(s);
    return display !== s && normalize(display) === q;
  };
  const hits = closest(pack.stops, origin, (stop, position) => {
    if (role && index && !(index.flags[position] & role)) return false;
    const outside = nearby && !(nearby[position] & NEAR_HUB);
    if (outside && filter === 'rail' && !stop.name.includes('역')) return false;
    const links = outside ? null : hubs?.get(stop);
    if (filter && category(stop, filter, pack.hubs) !== filter && !links?.some(h => h.kind === filter)) return false;
    if (!q) return 1;
    // A syllable cannot match an ASCII platform code even after the
    // phone's initials conversion. Keep codes written in native script.
    const checkId = !nativeId || /[가-힣]/.test(stop.id);
    const code = checkId && normalize(stop.id) === q;
    if (line) {
      // Preserve exact platform names and codes. Partial digits in an
      // unrelated national ID would otherwise crowd out the real line.
      const called = line[position] & (role || BOARD | EXIT);
      if (!code && !exact(stop.name)) return called ? 2 : 0;
      if (!called && role) {
        index ??= indexFor(pack, minute, role);
        if (!(index.flags[position] & role)) return 0;
      }
      return code ? 4 : 3;
    }
    if (code) return 4;
    // A village name often occurs in every nearby school, junction and
    // industrial park. Keep its own platforms ahead of those partial hits.
    const named = matches(stop.name);
    if (named && exact(stop.name)) return 3;
    if (alias && links?.some(alias)) return 2;
    if (named || (checkId && match(String(stop.id), q))) return 1;
    return links?.some(h => (!filter || filter === h.kind) && matches(h.name)) ? 1 : 0;
  }, 14);
  // Keep existing place results for e.g. 용두마을. A few public labels
  // (안좌두리, 동곡순환) have no corresponding sign or hub. An empty
  // search may use that exact line, never a similar branch or a substring.
  if (!explicit && !hits.length && q.length >= 2 && /[가-힣]/.test(q)) {
    const fallback = lineCalls(pack, q, minute);
    if (fallback) {
      const found = closest(pack.stops, origin, (stop, position) => {
        if (!(fallback[position] & (role || BOARD | EXIT))) return 0;
        if (filter && category(stop, filter, pack.hubs) !== filter && !hubs.get(stop)?.some(h => h.kind === filter)) return 0;
        return 1;
      }, 14);
      if (includeLine && role === BOARD) for (const hit of found) hit.push(q);
      return found;
    }
  }
  // An exact service, platform code or existing place result takes priority.
  // Do not search alternate spellings in IDs, routes or transfer links.
  if (!hits.length && !line && !filter) {
    const alternate = alternateSign(q);
    if (alternate) return closest(pack.stops, origin, (stop, position) => {
      if (role && !(index.flags[position] & role)) return 0;
      const name = normalize(stop.name);
      if (name === alternate) return 2;
      const start = name.indexOf(alternate);
      if (start < 0) return 0;
      const tail = name.slice(start + alternate.length);
      if (alternate.endsWith('초교') && tail.startsWith('육')) return 0;
      if (alternate.endsWith('apt') && /^[a-z]/.test(tail)) return 0;
      return 1;
    }, 14);
  }
  // Carry only a short label to the board. Never keep the per-stop flags
  // alive through an event handler or narrow a platform-name selection.
  if (includeLine && role === BOARD && line) {
    const label = lineLabel(q);
    for (const hit of hits) {
      const stop = hit[0];
      if (normalize(stop.id) !== q && !exact(stop.name)) hit.push(label);
    }
  }
  return hits;
}

export function listPage(items, start, render, change, button) {
  const size = 12;
  const page = Array.from(items.slice(start, start + size), (item, i) => render(item, start + i)).join('');
  if (items.length <= size) return page;
  const prev = button('‹', () => change(start - size), 'k', !start);
  const next = button('›', () => change(start + size), 'k', start + size >= items.length);
  return page + '<div class="two">' + prev + next + '</div>' +
    '<center>' + (start + 1) + ' / ' + items.length + '</center>';
}
