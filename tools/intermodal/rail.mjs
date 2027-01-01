// Offline use only. A tile pass can describe part of a journey, duplicate a
// boundary stop, or be absent where the track map has gaps. Only the timetable
// before tiling contains the complete sequence of passenger calls.
import { readFileSync } from 'node:fs';
import { toXZ } from '../../scripts/regional-trains/rail-graph.mjs';

const read = path => JSON.parse(readFileSync(new URL('../../' + path, import.meta.url), 'utf8'));

export function buildRail() {
  const timetable = read('data/transit/regional-trains.json');
  const index = read('public/data/regional-trains.json');
  const { from, to, types, stations, trains } = timetable;
  if (from !== index.from || to !== index.to || stations.length !== index.stations.length ||
      trains.length !== index.trains.length || JSON.stringify(types) !== JSON.stringify(index.types)) {
    throw new Error('Regional train index and timetable differ. Rebuild the regional train data first.');
  }

  const stops = stations.map(([name, lat, lon], id) => {
    const [label, x, z] = index.stations[id];
    const [expectedX, expectedZ] = toXZ(lon, lat).map(Math.round);
    if (!name || name !== label || x !== expectedX || z !== expectedZ) {
      throw new Error(`Regional station ${id} (${name}) does not match the game index`);
    }
    return [name, x, z];
  });

  const trips = trains.map(([type, number, mask, , calls], id) => {
    const row = index.trains[id];
    if (!types[type] || row[0] !== type || row[1] !== number || row[2] !== mask ||
        !Number.isInteger(mask) || mask < 1 || mask > 127 || calls.length < 2 ||
        row[6] !== calls[0][0] || row[7] !== calls.at(-1)[0]) {
      throw new Error(`Invalid or stale regional train ${id} (${number})`);
    }
    // Minutes are measured from the origin's service day. 24:06 remains
    // minute 1446 even for a passenger joining the train after midnight.
    let last = -1;
    for (const [station, arrival, departure] of calls) {
      if (!Number.isInteger(station) || !stops[station] || !Number.isInteger(arrival) ||
          !Number.isInteger(departure) || arrival <= last || departure < arrival) {
        throw new Error(`Invalid passenger call on train ${number} at station ${station}`);
      }
      last = departure;
    }
    // The importer uses Sunday bit 0. The intermodal planner starts on Monday.
    const days = (mask >> 1) | ((mask & 1) << 6);
    return { line: `${types[type]} ${number}`, days, calls, estimated: false };
  });
  const source = `Korail via Mikołaj Kuranowski / KorailGTFS and korean-train-stats (CC BY 4.0), ${from} to ${to}. ` +
    'Published station times, weekday service derived from observed runs. Station coordinates include OpenStreetMap contributors (ODbL).';
  return { stops, trips, source };
}
