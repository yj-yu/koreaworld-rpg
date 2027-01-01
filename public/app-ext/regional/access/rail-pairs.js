import { checkAbort } from '../abort.js';
import { read } from '../lookup.js';
import { departures, stationKey, timetable, trainStop } from './rail-data.js';
import { rankStationPairs } from './link-pairs.js';
import { bongyangDepartures, isBongyang } from './bongyang-guide.js';
import { MAX_STOPS, sameStation } from './plan.js';

function checkDay(day) {
  if (!Number.isInteger(day) || day < 0 || day > 6) throw Error('Invalid service day');
}

export function stations({ v, places, links }) {
  if (v !== 1 || !Array.isArray(places) || !places.length || places.length > 300 ||
      !Array.isArray(links) || links.length !== places.length) throw Error('Invalid station graph');
  const seen = new Set();
  const rows = places.map((place, from) => {
    if (!Array.isArray(place) || place.length !== 3) throw Error('Malformed station');
    const key = stationKey(place);
    if (seen.has(key)) throw Error('Repeated coordinates');
    seen.add(key);
    const row = links[from];
    if (!Array.isArray(row) || row.length % 2 !== 1 || row.length > places.length * 2 ||
        typeof row[0] !== 'string' || row[0].length > 52) throw Error('Invalid rail connections');
    const daily = atob(row[0]);
    if (daily.length !== Math.ceil(places.length / 8)) throw Error('Invalid daily stations');
    const bit = id => daily.charCodeAt(id >> 3) & (1 << (id & 7));
    if (bit(from)) throw Error('Station loops to itself');
    for (let i = places.length; i < daily.length * 8; i++) if (bit(i)) throw Error('Unknown station');
    let last = -1;
    for (let i = 1; i < row.length; i += 2) {
      const id = row[i], mask = row[i + 1];
      if (!Number.isInteger(id) || id <= last || id >= places.length || id === from || bit(id) ||
          !Number.isInteger(mask) || mask < 1 || mask > 126) throw Error('Invalid service exception');
      last = id;
    }
    return [daily, ...row.slice(1)];
  });
  return { places, rows };
}

export async function loadStations({ assetUrl, signal }) {
  checkAbort(signal);
  const path = 'korea/rail-links/direct.json';
  const url = assetUrl ? assetUrl(path) : new URL('../../../' + path, import.meta.url);
  const data = await read(url, signal, 32768);
  checkAbort(signal);
  return stations(data);
}

export function visitDay(row, day, visit) {
  checkDay(day);
  const daily = row[0];
  for (let i = 0; i < daily.length; i++) {
    let byte = daily.charCodeAt(i);
    while (byte) {
      const bit = byte & -byte;
      visit(i * 8 + 31 - Math.clz32(bit));
      byte -= bit;
    }
  }
  for (let i = 1; i < row.length; i += 2) if (row[i + 1] & (1 << day)) visit(row[i]);
}

const stationPin = row => typeof row?.[1] === 'string' && (row[1] === '기차역' || row[1].startsWith('기차역,'));
const REACH = 30000; // metres per endpoint, as in rankStationPairs and the train guide

// insertRide reuses an endpoint at the right end of a ride. Elsewhere
// inserting the same station would repeat an itinerary stop. Check before
// ranking so an unusable service cannot displace a usable ninth choice.
function repeats(place, endpoint, stops) {
  const x = place[1], z = place[2];
  if ((x === endpoint[3] && z === endpoint[4]) || sameStation(place, endpoint)) return false;
  for (let i = 0; i < stops.length; i++) {
    if (sameStation(place, stops[i])) return true;
  }
  return false;
}

export function trainsBetween(data, day, a, b, stops = [a, b]) {
  checkDay(day);
  const { places, rows } = data;
  const check = stops.some(stationPin);
  return rankStationPairs(places, a, b, (id, visit) => {
    if (check && repeats(places[id], a, stops)) return;
    visitDay(rows[id], day, to => {
      // Reject distant calls before comparing itinerary pins. Leave the
      // precise circular cutoff and ordering to the shared ranking code.
      const p = places[to];
      if (Math.abs(p[1] - b[3]) > REACH || Math.abs(p[2] - b[4]) > REACH) return;
      if (!check || !repeats(p, b, stops)) visit(to);
    });
  }, MAX_STOPS - stops.length, sameStation);
}

// Verify both labels and coordinates against the actual departure page.
// Retain only the matching calls, so no large board survives the action.
export async function services(places, pair, day, context) {
  checkDay(day);
  const board = await timetable(trainStop(places[pair.from]), context);
  const [name, x, z] = places[pair.to];
  const id = board.places.findIndex(p => p[0] === name && p[1] === x && p[2] === z);
  // 봉양역의 전용 안내도 실제 timetable 진입점에서 동일한 보드를 사용한다.
  const origin = places[pair.from];
  const departuresFromBongyang = isBongyang(origin) ? bongyangDepartures(board, day) : null;
  const calls = departuresFromBongyang
    ? departuresFromBongyang.flatMap(row => {
      const stop = row.stops.find(p => p.name === name && p.x === x && p.z === z);
      return stop ? [[row.type, row.number, row.departure, stop.arrival]] : [];
    })
    : departures(board, day, id);
  if (!calls.length) throw Error('Timetable no longer agrees with lookup');
  return calls;
}

// A later express can arrive before an earlier local service. List the
// earliest arrival first and break ties in favour of less time aboard.
export function arrivals(calls, hour) {
  if (![0, 6, 9, 12, 15, 18, 21, 24].includes(hour)) throw Error('Unknown departure window');
  return calls.filter(call => call[2] >= hour * 60)
    .sort((a, b) => a[3] - b[3] || b[2] - a[2] || a[1] - b[1]);
}
