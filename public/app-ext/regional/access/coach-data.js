import { checkAbort } from '../abort.js';
import { read } from '../lookup.js';
import { appendStop, copyStop, MAX_STOPS } from './plan.js';

export const kinds = { 6: '공항버스', 8: '고속버스', 9: '시외버스' };
const integer = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const safe = name => typeof name === 'string' && name.length <= 100 && !/[<>\p{Cc}\p{Cf}]/u.test(name);
const validFile = name => typeof name === 'string' && /^[a-f0-9]{20}$/.test(name);

async function load(key, { signal, assetUrl }) {
  checkAbort(signal);
  const file = 'korea/coach-links/' + key + '.json';
  const url = assetUrl ? assetUrl(file) : new URL('../../../' + file, import.meta.url);
  const result = await read(url, signal, 32768);
  checkAbort(signal);
  return result;
}

function sameTerminal(a, b) {
  if (a[0] === b[0]) return a[1] === b[1] && a[2] === b[2];
  const town = label => label.replace(/(?:고속|시외)버스터미널$/, '');
  return a[3] && b[3] && town(a[0]) === town(b[0]) &&
    Math.hypot(a[1] - b[1], a[2] - b[2]) <= 30;
}

export function directory(data) {
  const { places, pages } = data;
  if (data.v !== 1 || !Array.isArray(places) || !places.length || places.length > 800 ||
      !Array.isArray(pages) || !pages.length || pages.length > 64) throw Error('Invalid coach directory');
  for (const row of places) {
    if (!Array.isArray(row) || (row.length !== 4 && !(row.length === 5 && integer(row[4], 0, 7))) ||
        !safe(row[0]) || !row[0].trim() ||
        !integer(row[1], -450000, 450000) || !integer(row[2], -510000, 510000) ||
        !integer(row[3], 0, 320)) throw Error('Invalid coach stop');
  }
  for (const [key, other] of Object.entries(data.twins ?? {})) {
    const id = Number(key), a = places[id], b = places[other];
    if (!integer(id, 0, places.length - 1) || !integer(other, 0, places.length - 1) ||
        id === other || data.twins[other] !== id ||
        !sameTerminal(a, b)) throw Error('Invalid shared terminal');
  }
  let last = -1;
  for (const entry of pages) {
    if (!Array.isArray(entry) || !integer(entry[0], last + 1, places.length - 1) || !validFile(entry[1])) {
      throw Error('Invalid coach page');
    }
    last = entry[0];
  }
  if (pages[0][0] !== 0) throw Error('Missing coach page');
  return data;
}

export const loadDirectory = async context => directory(await load('index', context));

export function loadLinks(data, context) {
  if (!validFile(data.direct)) throw Error('Missing coach links');
  return load(data.direct, context);
}

export function nearbyStops({ places }, anchor) {
  const [, , , x, z] = copyStop(anchor);
  const list = [];
  places.forEach(([, px, pz, count], id) => {
    if (!count) return;
    const d = Math.hypot(px - x, pz - z);
    if (d <= 30000) list.push({ id, d });
  });
  return list.sort((a, b) => a.d - b.d);
}

// The same terminal can use different kerbs in opposite directions.
function kerb(places, id, x, z) {
  const place = places[id];
  return integer(id, 0, places.length - 1) && Number.isSafeInteger(x) && Number.isSafeInteger(z) &&
    Math.hypot(x - place[1], z - place[2]) <= 50;
}

export function checkRoutes({ places }, id, rows) {
  if (!Array.isArray(rows) || rows.length !== places[id][3]) throw Error('Invalid coach board');
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 6) throw Error('Invalid route');
    const [type, no, x, z, stops, estimated] = row;
    if (!Number.isInteger(type) || !Object.hasOwn(kinds, type) || !safe(no) || !kerb(places, id, x, z) ||
        !integer(estimated, 0, 1) || !Array.isArray(stops) || !stops.length || stops.length > 24) {
      throw Error('Invalid coach service');
    }
    for (const point of stops) {
      if (!Array.isArray(point) || point.length !== 3 || point[0] === id || !kerb(places, ...point)) {
        throw Error('Invalid coach call');
      }
    }
  }
  return rows;
}

export function loadBoard(data, id, context) {
  return board(data, id, context);
}

async function board(data, id, context, pages) {
  if (!integer(id, 0, data.places.length - 1)) throw Error('Invalid coach stop');
  let index = data.pages.length - 1;
  while (index > 0 && data.pages[index][0] > id) index--;
  const [first, hash] = data.pages[index];
  const request = pages?.get(hash) ?? load(hash, context);
  pages?.set(hash, request);
  const page = await request;
  if (!Array.isArray(page) || page.length > data.places.length) throw Error('Invalid coach payload');
  return checkRoutes(data, id, page[id - first]);
}

// Keep the shortest service to each distinct transfer kerb. A different
// service at the same terminal can avoid a walk between the two buses.
function callsAt(rows, target, incoming, endpoint) {
  const byKerb = new Map();
  for (const row of rows) for (let at = 0; at < row[4].length; at++) {
    const call = row[4][at];
    if (call[0] !== target) continue;
    const x = incoming ? call[1] : row[2], z = incoming ? call[2] : row[3];
    const key = x + ':' + z, old = byKerb.get(key);
    const wins = !old || at < old.at || (at === old.at && row[5] < old.row[5]);
    if (wins) byKerb.set(key, { row, at, x, z });
    if (!old || !endpoint) continue;
    // Preserve the original winner's place in the map, even if a later
    // service takes it. Retain alternatives only if they can save a pin.
    const other = wins ? old : { row, at, x, z };
    const point = incoming ? other.row : other.row[4][other.at];
    const offset = incoming ? 2 : 1;
    if (point[offset] !== endpoint[3] || point[offset + 1] !== endpoint[4]) continue;
    // Express and intercity buses can share both kerbs.
    const extra = key + (endpoint[1] === kinds[other.row[0]] + ', 추정 위치' ? '**' : '*');
    const prev = byKerb.get(extra);
    if (!prev || other.at < prev.at || (other.at === prev.at && other.row[5] < prev.row[5])) {
      byKerb.set(extra, other);
    }
  }
  return byKerb;
}

export async function changeDetails(data, { from, via, to, boardAt = via }, context, stops, leg) {
  const pages = new Map();
  if (boardAt !== via && data.twins?.[via] !== boardAt) throw Error('Invalid shared terminal');
  const [a, b] = await Promise.all([from, boardAt].map(id => board(data, id, context, pages)));
  checkAbort(context.signal);
  // Retain both sides of a shared transfer kerb until we know which
  // pair can reuse the itinerary endpoints without a longer walk.
  const start = stops?.[leg], end = stops?.[leg + 1];
  const incoming = callsAt(a, via, true, start);
  const onward = [...callsAt(b, to, false, end).values()];
  // The list groups arrivals at a shared terminal. For two records
  // with the same label and location, the already loaded onward board
  // can offer a better kerb. Keep the advertised call mandatory and do
  // not change the boarding terminal or substitute a different label.
  const peer = data.twins?.[to];
  if (onward.length && peer !== undefined && data.places[to][0] === data.places[peer][0] &&
      data.places[to][1] === data.places[peer][1] && data.places[to][2] === data.places[peer][2]) {
    onward.push(...callsAt(b, peer, false, end).values());
  }
  function reuse(first, second) {
    // A nearby stop for another service is not the chosen boarding point.
    // Only prefer a complete pair of matching itinerary pins on a tie.
    if (!start || !end || stops.length >= MAX_STOPS) return false;
    const arrival = second.row[4][second.at];
    return start[0] === data.places[from][0] && end[0] === data.places[to][0] &&
      start[1] === kinds[first.row[0]] + ', 추정 위치' && end[1] === kinds[second.row[0]] + ', 추정 위치' &&
      first.row[2] === start[3] && first.row[3] === start[4] && arrival[1] === end[3] && arrival[2] === end[4];
  }
  function better(first, second, hops, estimates, prior) {
    if (hops !== prior.hops) return hops < prior.hops;
    if (estimates !== prior.estimates) return estimates < prior.estimates;
    return reuse(first, second) && !reuse(prior.first, prior.second);
  }
  let best;
  for (const first of incoming.values()) for (const second of onward) {
    const gap = Math.hypot(first.x - second.x, first.z - second.z);
    const hops = first.at + second.at + 2;
    const estimates = first.row[5] + second.row[5];
    if (!best || gap < best.gap || (gap === best.gap && better(first, second, hops, estimates, best))) {
      best = { first, second, gap, hops, estimates };
    }
  }
  if (!best) throw Error('Interchange no longer served');
  if (!stops || stops.length >= MAX_STOPS) return best;

  // A longer service can use an existing endpoint, saving a slot.
  // Only reconsider an unsavable pair. Never increase the transfer walk.
  const slots = MAX_STOPS - stops.length;
  const needed = best.gap ? 2 : 1;
  if (slots < needed || slots >= needed + 2) return best;
  function fits(pair) {
    const pins = transferPins(data, { from, via, boardAt }, pair, stops, leg).all;
    if (pins.length > slots) return false;
    try {
      insertTransfer(stops, leg, pins);
      return true;
    } catch { return false; }
  }
  if (fits(best)) return best;
  let saved;
  for (const first of incoming.values()) for (const second of onward) {
    if (Math.hypot(first.x - second.x, first.z - second.z) !== best.gap) continue;
    const hops = first.at + second.at + 2;
    const estimates = first.row[5] + second.row[5];
    if (saved && !better(first, second, hops, estimates, saved)) continue;
    const candidate = { first, second, gap: best.gap, hops, estimates };
    if (fits(candidate)) saved = candidate;
  }
  return saved ?? best;
}

export function transferPins(data, { from, via, boardAt = via }, { first, second }, stops, leg) {
  const [boarding, arrival] = ridePoints(data, from, first);
  const [onward, finish] = ridePoints(data, boardAt, second);
  const same = (a, b) => a[3] === b[3] && a[4] === b[4];
  const middle = same(arrival, onward) ? [arrival] : [arrival, onward];
  const all = middle.slice();
  if (!same(stops[leg], boarding)) all.unshift(boarding);
  if (!same(stops[leg + 1], finish)) all.push(finish);
  return { arrival, middle, all };
}

export function insertTransfer(stops, leg, pins) {
  return [...stops.slice(0, leg + 1), ...pins, ...stops.slice(leg + 1)].reduce(appendStop, []);
}

// Select the shortest sequence of calls for each destination and type.
// Keep the actual service so the rider can inspect intermediate stops.
export function choices(data, rows, lastKerb, destination, a, b) {
  return boardChoices(data, rows, lastKerb, undefined, destination, a, b);
}

export function boardChoices(data, rows, lastKerb, fits, destination, a, b) {
  const byDestination = new Map();
  for (const row of rows) for (let at = 0; at < row[4].length; at++) {
    const call = row[4][at], id = call[0];
    if (destination !== undefined && id !== destination) continue;
    const key = id * 10 + row[0];
    const old = byDestination.get(key);
    if (!old) {
      byDestination.set(key, { row, id, at });
      continue;
    }
    let better = at < old.at || (at === old.at && row[5] < old.row[5]);
    if (lastKerb) {
      // With one slot left, boarding at the last pin takes priority.
      const same = row[2] === lastKerb[3] && row[3] === lastKerb[4];
      const prior = old.row[2] === lastKerb[3] && old.row[3] === lastKerb[4];
      if (same !== prior) better = same;
    } else if (a && b && at === old.at && row[5] === old.row[5]) {
      // Equal services can board across the road. Keep the one already
      // pinned at both ends, with no extra itinerary slot required.
      better = row[2] === a[3] && row[3] === a[4] && call[1] === b[3] && call[2] === b[4] &&
        (old.row[2] !== a[3] || old.row[3] !== a[4] || old.row[4][at][1] !== b[3] || old.row[4][at][2] !== b[4]);
    }
    if (fits) {
      const prior = old.row[4][old.at];
      if (row[2] !== old.row[2] || row[3] !== old.row[3] || call[1] !== prior[1] || call[2] !== prior[2]) {
        const usable = fits(row, at);
        if (usable !== fits(old.row, old.at)) better = usable;
      }
    }
    if (better) { old.row = row; old.at = at; }
  }
  return [...byDestination.values()].sort((a, b) => {
    const x = data.places[a.id][0], y = data.places[b.id][0];
    return x < y ? -1 : x > y ? 1 : a.id - b.id || a.row[0] - b.row[0];
  });
}

export function ridePoints(data, from, { row, at }) {
  const [type, , x, z, calls] = row;
  const point = (id, x, z) => [data.places[id][0], kinds[type] + ', 추정 위치', 'p', x, z];
  return [point(from, x, z), point(...calls[at])];
}

export function ride(stops, data, from, option) {
  const [boarding, arrival] = ridePoints(data, from, option);
  const last = stops.at(-1);
  const start = last[3] === boarding[3] && last[4] === boarding[4] ? stops : appendStop(stops, boarding);
  return appendStop(start, arrival);
}
