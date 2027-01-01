import { stopPages } from './stop-pages.js';

const validPin = (lat, lon) => Number.isInteger(lat) && lat > 33e6 && lat < 39e6 &&
  Number.isInteger(lon) && lon > 124e6 && lon < 132e6;
const safe = word => typeof word === 'string' && word.length <= 44 &&
  /[가-힣]/.test(word) && !/[<>|\p{Cc}\p{Cf}]/u.test(word);

export function linkStops(data, label, halls) {
  if (data?.version !== 1 || data.label !== label || !Array.isArray(data.matches) ||
      !data.matches.length || data.matches.length > halls.length) throw Error('Wrong hall stops page');
  const pins = new Map(halls.map(h => [h.lat + '/' + h.lon, h]));
  const links = new Map();
  for (const record of data.matches) {
    if (!Array.isArray(record) || record.length < 3 || record.length > 4) throw Error('Bad hall link');
    const [lat, lon, ...stops] = record;
    const hall = pins.get(lat + '/' + lon);
    if (!validPin(lat, lon) || !hall || links.has(hall)) throw Error('Stale hall coordinate');
    const choices = [];
    let previous = -1;
    for (const stop of stops) {
      if (!Array.isArray(stop) || stop.length !== 3 || !safe(stop[0]) || !validPin(stop[1], stop[2])) {
        throw Error('Bad platform');
      }
      // Compare in the same world metres as the offline regional map.
      const metres = Math.hypot((stop[1] - lat) * .11095, (stop[2] - lon) * .08823738064104556);
      if (metres > 300.000001 || metres < previous - .000001) throw Error('Bad platform range');
      previous = metres;
      choices.push({ name:stop[0], lat:stop[1], lon:stop[2], distance:Math.round(metres) });
    }
    if (stops.length > 1 && stops[0][1] === stops[1][1] && stops[0][2] === stops[1][2]) {
      throw Error('Repeated platform');
    }
    links.set(hall, choices);
  }
  return links;
}

// The two sides of a street can share a name and a rounded distance.
// Distinguish the pins without implying a route direction or boarding code.
export function platformLabel(stops, index, translate) {
  const stop = stops[index];
  const name = translate(stop.name) || stop.name;
  const other = stops[1 - index];
  const twin = other && other.distance === stop.distance &&
    (translate(other.name) || other.name) === name;
  return name + (twin ? ' (' + (index + 1) + '/2)' : '') + ' / ' + stop.distance + ' m';
}

export async function loadStops(label, halls, signal, read = fetch) {
  const file = stopPages.get(label);
  if (!file) return new Map();
  signal.throwIfAborted();
  const response = await read(file, { signal });
  if (!response.ok) throw Error('Cannot load hall stops');
  const data = await response.json();
  signal.throwIfAborted();
  return linkStops(data, label, halls);
}
