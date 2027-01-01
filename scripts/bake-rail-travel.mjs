// 지방 철도 여행 카드와 철도 여행자 도장. node scripts/bake-rail-travel.mjs [--check]
import { throughLines } from './lib/rail-through.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { packForecourts } from './regional-trains/pack-forecourts.mjs';
import { hubPlan, intercityPins } from '../public/metro/rail-hubs.js';
import { extraStops, services, stationUpdates } from './lib/rail-services.mjs';
import { regionalServices } from './lib/rail-services-regional.mjs';
import { regionalStops } from './lib/rail-stations-regional.mjs';

const root = new URL('../', import.meta.url);
const read = p => JSON.parse(readFileSync(new URL(p, root)));
const rail = read('research/nationsim/data/regional_rail.json');
const O = read('public/chunks/manifest.json').origin;
const OUT = new URL('public/journey/rail-data.js', root);

// Keep the original station indices stable. KTX names can overlap metro names.
const ids = new Set(rail.lines.filter(l => l.kind === 'ktx').flatMap(l => l.stations));
const r5 = v => Math.round(v * 1e5) / 1e5;
const stations = Array.from(ids, i => {
  const s = rail.stations[i];
  return [s.name, r5(s.lat), r5(s.lon)];
});
for (const [name, lat, lon] of stationUpdates) {
  const i = stations.findIndex(row => row[0] === name);
  if (i < 0) throw Error('Unknown station update ' + name);
  stations[i] = [name, lat, lon];
}
for (const [name, lat, lon] of [...extraStops, ...regionalStops]) stations.push([name, lat, lon]);
const index = new Map(stations.map(([name], i) => [name, i]));
if (index.size !== stations.length) throw Error('Duplicate rail stamp key');

// Keep track distances on the original graph. The walking targets are
// independent of the rail simulation: exit fronts even on infill services.
// Physical pins and journey stops share only the original KTX prefix.
const transfers = new Map(intercityPins.map(([name], i) => [name, i]));
if (transfers.size !== intercityPins.length) throw Error('Ambiguous intercity station name');
const exits = [];
for (const [i, [key, la, lo]] of stations.entries()) {
  const name = key === '신경주' ? '경주' : key.replace(/역$/, '');
  const pin = transfers.get(name);
  if (i < ids.size && pin !== i) throw Error('Check original intercity ID for ' + key);
  if (pin === undefined) continue;
  const [, , lat, lon] = intercityPins[pin];
  const { front } = hubPlan(pin, (lon - O.lon) * O.kx, (O.lat - lat) * O.kz, name);
  const dx = front.x - (lo - O.lon) * O.kx;
  const dz = front.z - (O.lat - la) * O.kz;
  const gap = Math.hypot(dx, dz);
  if (!(gap < (i < ids.size ? 6000 : 500))) throw Error('Check station match for ' + key);
  if (['서울', '용산', '청량리', '수서'].includes(name)) continue;
  exits.push(i, Math.round(-dz / O.kz * 1e6), Math.round(dx / O.kx * 1e6));
}

// Match NationSim's assumed track detour, dwell and
// access model. One cumulative seconds array per service replaces the full
// transfer matrix, which included many pairs the trip card cannot display.
const { speed_kmh, dwell_s, wait_s, vertical_s } = rail.params.kinds.ktx;
const access = wait_s + 2 * vertical_s;
// Keep graph anchors and entrance offsets stable for bus connections and
// stamps. The legacy Jije approximation is 3.4 km south of the SRT stop.
const timing = stations.slice();
for (const id of ids) {
  const station = rail.stations[id];
  if (station.name !== '평택지제' || station.src !== 'approx') continue;
  const i = index.get(station.name);
  const [name, , lat, lon] = intercityPins[i];
  timing[i] = [name, lat, lon];
}
const lines = [...services, ...regionalServices].map(([id, label, names, speed = speed_kmh]) => {
  const stops = names.map(name => {
    if (!index.has(name)) throw Error(id + ': unknown station ' + name);
    return index.get(name);
  });
  if (new Set(stops).size !== stops.length) throw Error(id + ': repeated station');
  const seconds = [0];
  let elapsed = 0;
  for (let i = 1; i < stops.length; i++) {
    const [, la, lo] = timing[stops[i - 1]];
    const [, lat, lon] = timing[stops[i]];
    const meters = Math.hypot((lon - lo) * O.kx, (lat - la) * O.kz);
    if (!(meters > 500 && meters < 150000)) throw Error(id + ': unexpected gap at ' + names[i]);
    elapsed += meters * rail.params.track_detour * 3.6 / speed + dwell_s;
    seconds.push(Math.round(elapsed));
  }
  return [id, label, stops, seconds];
});
lines.push(...throughLines(read('data/transit/regional-trains.json'), index));
const fronts = packForecourts(read('data/transit/rail-fronts.json'), stations, exits);
const data = { version: 3, estimated: true, access, transfer: rail.params.kinds.ktx.transfer_s, lines, stations, exits, fronts };
// Three base-36 digits per segment. The first time is always zero.
// Leave the public cumulative seconds array unchanged for every consumer.
const packed = lines.map(([id, label, stops, seconds]) => {
  const gaps = seconds.slice(1).map((time, i) => {
    const gap = time - seconds[i];
    if (!Number.isInteger(gap) || gap <= 0 || gap >= 36 ** 3) throw Error('Invalid duration on ' + id);
    return gap.toString(36).padStart(3, '0');
  });
  return [id, label, stops, gaps.join('')];
});
// Store exact five-decimal coordinates as integer offsets. Decode before
// consumers see the array, preserving station IDs and the original doubles.
const points = stations.map(([name, lat, lon]) => {
  const a = Math.round(lat * 1e5), b = Math.round(lon * 1e5);
  if (a / 1e5 !== lat || b / 1e5 !== lon) throw Error('Coordinate precision: ' + name);
  return [name, a - 3600000, b - 12800000];
});
const body = `// Generated by scripts/bake-rail-travel.mjs. OSM contributors ODbL, Wikidata CC0,
// Korail via korean-train-stats CC BY 4.0, SR. Sources in scripts/lib/rail-*.mjs.
export const RAIL_DATA = ${JSON.stringify({ ...data, stations: points, lines: packed })};
for (const s of RAIL_DATA.stations) {
  s[1] = (s[1] + 3600000) / 1e5;
  s[2] = (s[2] + 12800000) / 1e5;
}
for (const line of RAIL_DATA.lines) {
  const gaps = line[3], times = [0];
  for (let i = 0; i < gaps.length; i += 3) times.push(times[times.length - 1] + parseInt(gaps.slice(i, i + 3), 36));
  line[3] = times;
}
`;
if (process.argv.includes('--check')) {
  if (readFileSync(OUT, 'utf8').replaceAll('\r\n', '\n') !== body) {
    throw Error('rail-data.js differs, run node scripts/bake-rail-travel.mjs');
  }
} else {
  writeFileSync(OUT, body);
}
console.log('rail-data.js', stations.length, 'stations', lines.length, 'services', Buffer.byteLength(body), 'bytes');
