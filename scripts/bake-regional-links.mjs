// Forward journeys from the same Korail snapshot as the world timetable.
import { readFileSync, mkdirSync, readdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { directRail } from './regional-trains/direct.mjs';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => JSON.parse(readFileSync(resolve(root, path)));
const dir = resolve(root, 'public/korea/rail-links');

export function makeLinks(schedule, stations, pins) {
  const byXY = new Map(pins.map(([name, x, z]) => [x + '_' + z, name]));
  if (byXY.size !== pins.length || schedule.stations.length !== stations.length) throw Error('Station key collision');
  const table = stations.map(([label, x, z], id) => {
    if (schedule.stations[id][0] !== label) throw Error('Station order changed');
    const name = byXY.get(x + '_' + z);
    if (!name) return null;
    if (name !== label.replace(/역?$/, '역')) throw Error('Station label mismatch ' + label);
    return { name, x, z, trips: [], targets: new Set() };
  });
  if (table.filter(Boolean).length !== pins.length) throw Error('Missing timetable station');

  for (const [type, no, mask, , stops] of schedule.trains) {
    for (let i = 0; i < stops.length - 1; i++) {
      const [from, , dep] = stops[i], origin = table[from];
      if (!origin) continue;
      const trip = [mask, type, no, dep];
      for (let j = i + 1; j < stops.length; j++) {
        const [to, arr] = stops[j];
        if (to === from || !table[to]) continue;
        if (arr < dep) throw Error('Negative journey time');
        origin.targets.add(to);
        trip.push(to, arr);
      }
      if (trip.length > 4) origin.trips.push(trip);
    }
  }

  const files = new Map();
  for (const origin of table) {
    if (!origin) continue;
    const { name, x, z, targets, trips } = origin;
    const ids = [...targets].sort((a, b) => {
      const A = table[a].name, B = table[b].name;
      return A < B ? -1 : A > B ? 1 : a - b;
    });
    const local = new Map(ids.map((id, i) => [id, i]));
    const places = ids.map(id => {
      const { name, x, z } = table[id];
      return [name, x, z];
    });
    for (const trip of trips) for (let i = 4; i < trip.length; i += 2) trip[i] = local.get(trip[i]);
    trips.sort((a, b) => a[3] - b[3] || a[2] - b[2]);
    const text = JSON.stringify({ v: 1, from: [name, x, z], places, trips }) + '\n';
    if (Buffer.byteLength(text) > 32768) throw Error('Station page exceeds 32 KiB ' + name);
    files.set(x + '_' + z + '.json', text);
  }
  return files;
}

function bake(check) {
  const catalog = read('public/app-ext/regional-index.json');
  const pins = catalog.nearby.rail.flatMap(box => read('public/korea/regional-pages/' + box.at(-1) + '.json'));
  const files = makeLinks(read('data/transit/regional-trains.json'), read('public/data/regional-trains.json').stations, pins);
  files.set('direct.json', directRail(files));
  if (!check) mkdirSync(dir, { recursive: true });
  for (const [file, text] of files) {
    const target = resolve(dir, file);
    if (check) {
      if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale ' + file);
    } else writeFileSync(target, text);
  }
  for (const file of readdirSync(dir)) {
    if (!/^-?\d+_-?\d+\.json$/.test(file) || files.has(file)) continue;
    if (check) throw Error('Unexpected station ' + file);
    unlinkSync(resolve(dir, file));
  }
  console.log('Rail origins', files.size - 1, 'largest bytes', Math.max(...Array.from(files.values(), v => Buffer.byteLength(v))));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) bake(process.argv.includes('--check'));
