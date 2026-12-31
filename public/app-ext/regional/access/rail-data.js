import { checkAbort } from '../abort.js';
import { read } from '../lookup.js';
import { checkStopText, copyStop } from './plan.js';

export const railDays = ['일', '월', '화', '수', '목', '금', '토'];

// A translated station name is wrapped in its own element. Translate
// the weekday before adding parentheses to the separate text node.
export function weekdayLabel(day) {
  const label = railDays[day];
  return globalThis.__i18n?.tr?.(label) ?? label;
}

export const types = ['KTX', '무궁화호', 'ITX-마음', 'ITX-청춘', 'ITX-새마을', '관광열차'];
const valid = (n, limit) => Number.isInteger(n) && n >= 0 && n < limit;

// Reading a whole board should not build an itinerary pin per station.
// The stride exceeds the entire z range and the key fits in a safe integer.
export function stationKey([name, x, z]) {
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(z) || Math.abs(x) > 450000 || Math.abs(z) > 510000) {
    throw Error('Invalid station coordinate');
  }
  checkStopText(name, '기차역');
  return x * 1048576 + z;
}

export function trainStop(place) {
  stationKey(place);
  return [place[0], '기차역', 'p', place[1], place[2]];
}

// Never trust labels, service masks or offsets delivered by the asset host.
export function validate(page, anchor) {
  const { from, places, trips } = page;
  if (page.v !== 1 || !Array.isArray(from) || from.length !== 3 || from[0] !== anchor[0] ||
      from[1] !== anchor[3] || from[2] !== anchor[4] ||
      !Array.isArray(places) || places.length > 300 || !Array.isArray(trips) || trips.length > 640) {
    throw Error('Station mismatch');
  }
  const seen = new Set([stationKey(from)]);
  for (const place of places) {
    if (!Array.isArray(place) || place.length !== 3) throw Error('Bad station');
    const key = stationKey(place);
    if (seen.has(key)) throw Error('Repeated station');
    seen.add(key);
  }
  const calls = new Uint16Array(places.length);
  let index = 0;
  let last = -1;
  for (const trip of trips) {
    if (!Array.isArray(trip) || trip.length < 6 || trip.length % 2) throw Error('Bad itinerary');
    const [mask, type, number, departure] = trip;
    if (!mask || !valid(mask, 128) || !valid(type, types.length) || !valid(number, 100000) ||
        !valid(departure, 2880) || departure < last) throw Error('Bad service');
    last = departure;
    index++;
    let time = departure;
    for (let i = 4; i < trip.length; i += 2) {
      if (!valid(trip[i], places.length) || !valid(trip[i + 1], 2880) || trip[i + 1] < time) throw Error('Bad call');
      if (calls[trip[i]] === index) throw Error('Repeated call');
      calls[trip[i]] = index;
      time = trip[i + 1];
    }
  }
  return page;
}

export async function timetable(anchor, { signal, assetUrl }) {
  checkAbort(signal);
  const [, , , x, z] = copyStop(anchor);
  const path = 'korea/rail-links/' + x + '_' + z + '.json';
  const url = assetUrl ? assetUrl(path) : new URL('../../../' + path, import.meta.url);
  const page = await read(url, signal, 32768);
  checkAbort(signal);
  return validate(page, anchor);
}

export function departures(page, day, to) {
  const result = [];
  for (const trip of page.trips) {
    if (!(trip[0] & 1 << day)) continue;
    for (let i = 4; i < trip.length; i += 2) {
      if (trip[i] === to) {
        result.push([trip[1], trip[2], trip[3], trip[i + 1]]);
        break;
      }
    }
  }
  return result;
}

export function destinations(page, day) {
  const counts = new Uint16Array(page.places.length);
  for (const trip of page.trips) {
    if (!(trip[0] & 1 << day)) continue;
    for (let i = 4; i < trip.length; i += 2) counts[trip[i]]++;
  }
  const result = [];
  counts.forEach((n, id) => { if (n) result.push([id, n]); });
  return result;
}

export function clock(minutes) {
  const pad = n => String(n).padStart(2, '0');
  return pad(Math.floor(minutes / 60) % 24) + ':' + pad(minutes % 60) + (minutes >= 1440 ? ' (+1)' : '');
}
