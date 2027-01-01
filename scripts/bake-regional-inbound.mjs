// Build an inbound station page with the same shape and limits as the
// outbound reader. Reversing time preserves monotonicity through midnight.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { makeLinks } from './bake-regional-links.mjs';

import { connectionShift } from '../public/app-ext/regional/access/rail-change.js';

// Index all first-leg service days once per origin. The directory only
// needs existence, so a destination served every day can stop immediately.
export function transferCalendar(origin) {
  const calls = origin.places.map(() => []);
  const index = new Map(origin.places.map(([name, x, z], i) => [x + '_' + z, { name, id: i, calls: calls[i] }]));
  for (const trip of origin.trips) {
    // Retain the call position. A train can be useful before a destination
    // but cannot take its passengers past that stop and back to it.
    for (let i = 4; i < trip.length; i += 2) calls[trip[i]].push(trip, i);
  }
  return target => {
    const destination = target.from && index.get(target.from[1] + '_' + target.from[2])?.id;
    let backToOrigin = -1;
    const shared = target.places.map(([name, x, z], i) => {
      if (origin.from && x === origin.from[1] && z === origin.from[2]) backToOrigin = i;
      const entry = index.get(x + '_' + z);
      return entry?.name === name ? entry.calls : null;
    });
    let days = 0;
    for (const next of target.trips) {
      const end = 2879 - next[3];
      for (let i = 4; i < next.length; i += 2) {
        // Calls on the inbound board are in reverse travel order.
        if (next[i] === backToOrigin) break;
        const list = shared[next[i]];
        if (!list) continue;
        const start = 2879 - next[i + 1];
        for (let j = 0; j < list.length; j += 2) {
          const trip = list[j];
          if (!(trip[0] & ~days)) continue;
          const position = list[j + 1];
          const shift = connectionShift(trip, trip[position + 1], next, start, end);
          if (shift === null) continue;
          if (destination !== undefined && alreadyServed(trip, position, destination)) continue;
          // Rotate the second train's mask back to the first service day.
          const offset = (shift + 7) % 7;
          days |= trip[0] & ((next[0] >>> offset) | (next[0] << (7 - offset)));
          if (days === 127) return days;
        }
      }
    }
    return days;
  };
}

function alreadyServed(trip, position, destination) {
  for (let i = 4; i < position; i += 2) if (trip[i] === destination) return true;
  return false;
}

// Compute reachability offline so the phone can skip impossible destinations
// without downloading each station's inbound timetable.
function addDirectories(pages, names, outbound) {
  const arrivals = names.map(([, x, z]) => JSON.parse(pages.get(x + '_' + z + '.json')));
  for (const [key, raw] of outbound) {
    const origin = JSON.parse(raw);
    const daysTo = transferCalendar(origin);
    const rows = [];
    for (const target of arrivals) {
      const [, x, z] = target.from;
      if (origin.from[1] === x && origin.from[2] === z) continue;
      const days = daysTo(target);
      if (days) rows.push(days === 127 ? target.from : [...target.from, days]);
    }
    const text = JSON.stringify(rows) + '\n';
    if (Buffer.byteLength(text) > 12288) throw Error('Transfer directory too large: ' + key);
    pages.set('to-' + key, text);
  }
}

export function inbound(schedule, stations, pins) {
  const trains = schedule.trains.map(([type, no, mask, route, stops]) => {
    const reversed = stops.slice().reverse().map(([id, arr, dep]) => [id, 2879 - dep, 2879 - arr]);
    return [type, no, mask, route, reversed];
  });
  const pages = makeLinks({ stations: schedule.stations, trains }, stations, pins);
  const names = pins.map(row => row.slice(0, 3)).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  const text = JSON.stringify(names) + '\n';
  if (Buffer.byteLength(text) > 12288) throw Error('Station directory exceeds 12 KiB');
  pages.set('stations.json', text);
  addDirectories(pages, names, makeLinks(schedule, stations, pins));
  return pages;
}

function bake(check) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const read = path => JSON.parse(readFileSync(resolve(root, path)));
  const catalog = read('public/app-ext/regional-index.json');
  const pins = catalog.nearby.rail.flatMap(box => read('public/korea/regional-pages/' + box.at(-1) + '.json'));
  const files = inbound(read('data/transit/regional-trains.json'), read('public/data/regional-trains.json').stations, pins);
  const dir = resolve(root, 'public/korea/rail-inbound');
  if (!check) mkdirSync(dir, { recursive: true });
  for (const [file, text] of files) {
    const target = resolve(dir, file);
    if (!check) writeFileSync(target, text);
    else if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale ' + file);
  }
  for (const file of readdirSync(dir)) {
    if (file.endsWith('.json') && !files.has(file)) throw Error('Remove obsolete inbound page ' + file);
  }
  console.log('Inbound stations', pins.length, 'max bytes', Math.max(...Array.from(files.values(), s => Buffer.byteLength(s))));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) bake(process.argv.includes('--check'));
