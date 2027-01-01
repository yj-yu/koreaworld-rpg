import { fingerprint } from './city-chain.js';

export const checkRadius = 75;
const valid = p => Number.isFinite(p?.lat) && Number.isFinite(p?.lon) &&
  p.lat >= 37 && p.lat <= 38 && p.lon >= 126 && p.lon <= 128;

// Bearings are clockwise from north. A single local planar projection
// keeps the compass, diagram and distances consistent on short courses.
export function sight(a, b) {
  const east = (b.lon - a.lon) * 111320 * Math.cos((a.lat + b.lat) * Math.PI / 360);
  const north = (b.lat - a.lat) * 110540;
  const bearing = (Math.atan2(east, north) * 180 / Math.PI + 360) % 360;
  return { metres: Math.hypot(east, north), bearing, sector: Math.floor((bearing + 22.5) / 45) % 8 };
}

// The Seocho river rendezvous is valid for a paper appointment, but
// the Seoul terrain has no dry last approach from the surrounding bank.
// Keep the original cast intact and omit it from walking courses only.
const waterMeeting = '37.5121/126.9953';
export function fieldSites(graph, includeWater = false) {
  const distinct = new Map();
  for (const p of graph.people) {
    for (const w of p.windows.flat()) {
      if (!valid(w.place)) continue;
      const { lat, lon } = w.place;
      const key = [lat, lon].join('/');
      if (!includeWater && key === waterMeeting) continue;
      if (!distinct.has(key)) distinct.set(key, { place: { lat, lon }, districts: [], activities: [] });
      const site = distinct.get(key);
      if (!site.districts.includes(p.district)) site.districts.push(p.district);
      if (!site.activities.includes(w.activity)) site.activities.push(w.activity);
    }
  }
  return [...distinct.values()];
}

function candidates(sites, district) {
  // Use the most compact neighbourhood with at least six distinct stops.
  // No two check-in circles overlap, including the decoys.
  let best = null;
  for (const base of sites.filter(s => s.districts.includes(district))) {
    const sorted = sites.map(site => ({ site, d: sight(base.place, site.place).metres }))
      .sort((a, b) => a.d - b.d);
    const stops = [];
    for (const { site, d } of sorted) {
      if (stops.some(s => sight(s.place, site.place).metres < 3 * checkRadius)) continue;
      stops.push(site);
      if (stops.length < 6) continue;
      if (!best || d < best.radius) best = { stops, radius: d };
      break;
    }
  }
  return best?.stops;
}

function describe(stops, a, b, unit) {
  const { metres, sector } = sight(stops[a].place, stops[b].place);
  return { sector, band: Math.floor(metres / unit) };
}

function itineraries(stops, legs, unit) {
  const distances = stops.map(a => stops.map(b => sight(a.place, b.place).metres));
  const rows = [];
  function visit(path, clues, length) {
    if (clues.length === legs) {
      rows.push({ path, clues, length, key: clues.map(c => c.sector + '/' + c.band).join(',') });
      return;
    }
    const last = path.at(-1);
    for (let i = 1; i < stops.length; i++) {
      if (path.includes(i)) continue;
      visit([...path, i], [...clues, describe(stops, last, i, unit)], length + distances[last][i]);
    }
  }
  visit([0], [], 0);
  return rows;
}

export function fieldCourse(sites, district, level = 0) {
  if (![0, 1, 2].includes(level)) return null;
  const stops = candidates(sites, district);
  if (!stops) return null;
  for (const unit of [[250, 100], [750, 500, 250], [1500, 1000, 500, 250]][level]) {
    const rows = itineraries(stops, level + 2, unit);
    const count = new Map();
    for (const row of rows) count.set(row.key, (count.get(row.key) || 0) + 1);
    const unique = rows.filter(row => count.get(row.key) === 1);
    if (!unique.length) continue;
    const tricky = unique.filter(r => rows.some(other => other.path[1] !== r.path[1] &&
      other.clues[0].sector === r.clues[0].sector && other.clues[0].band === r.clues[0].band));
    const pool = level && tricky.length ? tricky : unique;
    pool.sort((a,b) => a.length - b.length);
    const selected = pool[fingerprint([district, level]) % Math.min(3, pool.length)];
    return { district, stops, unit, level, path: selected.path, clues: selected.clues,
      length: selected.length, lookAhead: !!level && !!tricky.length };
  }
  return null;
}

export function matchingTrails(course, prefix) {
  const { stops, clues, unit } = course;
  if (!Array.isArray(prefix) || prefix[0] !== 0 || new Set(prefix).size !== prefix.length ||
      prefix.some(i => !Number.isInteger(i) || !stops[i]) || prefix.length > clues.length + 1) return [];
  const results = [];
  function visit(path) {
    const index = path.length - 1;
    if (index === clues.length) {
      results.push(path);
      return;
    }
    const clue = clues[index];
    for (let i = 1; i < stops.length; i++) {
      if (path.includes(i) || (index + 1 < prefix.length && prefix[index + 1] !== i)) continue;
      const step = describe(stops, path[index], i, unit);
      if (clue.band === step.band && clue.sector === step.sector) visit([...path, i]);
    }
  }
  visit([0]);
  return results;
}

export function readAvatar(game) {
  const o = game?.manifest?.origin, p = game?.st?.pos;
  if (!o || !p || ![o.lat, o.lon, o.kx, o.kz, p.x, p.z].every(Number.isFinite) ||
      !(o.kx > 0 && o.kz > 0)) return null;
  const place = { lat: o.lat - p.z / o.kz, lon: o.lon + p.x / o.kx };
  if (!valid(place)) return null;
  let traffic;
  try {
    traffic = typeof game.traffic === 'function' ? game.traffic() : game.traffic;
  } catch {
    return null;
  }
  const st = game.st;
  // A player can retain walk mode inside a train or while seated.
  const mounted = traffic?.riding || st.seat || st.bike || st.swimP ||
    st.metro || st.busRide || st.airRide || st.boatRide;
  const inside = game.home?.room || st.room || st.indoor || st.underground ||
    st.stay || st.hallEye || st.airView?.inside ||
    globalThis.document?.body?.matches?.('.hm-in,.ci-inside,.metro-inside');
  const walking = ['walk', 'run'].includes(st.mode) && st.onGround !== false && !mounted && !inside;
  return { place, walking };
}

export function fieldBook(course, practice = false, snapshot = null) {
  let draft = [0], route = null, visits = 0, attempts = 0, hints = 0, error = null;
  function edit(n) {
    if (route || !Number.isInteger(n) || !course.stops[n] || draft.includes(n) ||
        draft.length >= course.path.length) return false;
    draft.push(n);
    error = null;
    return true;
  }
  function back() {
    if (route || draft.length <= 1) return false;
    draft.pop();
    error = null;
    return true;
  }
  function submit() {
    if (route || draft.length !== course.path.length || error) return false;
    attempts++;
    if (matchingTrails(course, draft).length !== 1) {
      error = draft.findIndex((n, i) => course.path[i] !== n);
      return false;
    }
    route = draft.slice();
    if (practice) visits = route.length;
    return true;
  }
  function help() {
    if (route) return null;
    hints++;
    const wrong = draft.findIndex((n, i) => course.path[i] !== n);
    if (wrong !== -1) return { back: wrong };
    return draft.length === course.path.length ? { ready: true } : { next: course.path[draft.length] };
  }
  function view() {
    return { practice, draft: draft.slice(), route: route?.slice(), visits, attempts, hints, error,
      target: route?.[visits] ?? null, done: !!route && visits === route.length };
  }
  function check(game) {
    const target = route?.[visits];
    if (target == null || practice) return false;
    const avatar = readAvatar(game);
    if (!avatar?.walking || sight(avatar.place, course.stops[target].place).metres > checkRadius) return false;
    visits++;
    return true;
  }
  // Only resume the tab's private notebook. A stamp is local puzzle
  // progress and never grants a reward or changes the game position.
  if (snapshot !== null) {
    const count = n => Number.isSafeInteger(n) && n >= 0 && n <= 1000000;
    const { picks, tried, helped, submitted, stamped } = snapshot;
    if (!Array.isArray(picks) || picks.length >= course.path.length ||
        !count(tried) || !count(helped) || !count(stamped) ||
        typeof submitted !== 'boolean' || !picks.every(edit)) return null;
    if (submitted) {
      if (!tried || draft.length !== course.path.length) return null;
      submit();
    }
    if (!route && stamped || stamped > draft.length || practice && stamped !== visits) return null;
    visits = stamped;
    attempts = tried;
    hints = helped;
  }
  function save() {
    return { picks: draft.slice(1), tried: attempts, helped: hints,
      submitted: !!route || error !== null, stamped: visits };
  }
  return { edit, back, submit, help, view, check, save };
}
