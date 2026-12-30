// Run from the repository root. All inputs are local snapshots with credits
// in the directory. A station and a coach bay always have independent IDs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { buildCoach } from './coach.mjs';
import { buildRail } from './rail.mjs';
import { coachNames } from './terminal-names.mjs';
import { groupTrips, encodeServices, walkLinks } from './pack.mjs';

const dest = new URL('../../public/data/intermodal/', import.meta.url);
const check = process.argv.includes('--check');
if (!check) mkdirSync(dest, { recursive: true });
function put(name, bytes) {
  const file = new URL(name, dest);
  if (check) {
    if (!bytes.equals(readFileSync(file))) throw Error('Stale intermodal file: ' + name);
  } else writeFileSync(file, bytes);
  console.log(name, bytes.length, 'bytes, gzip', gzipSync(bytes).length);
}
const feeds = [buildCoach(), buildRail()];
const directory = { version: 1, stops: [], modes: [] };
for (const [i, feed] of feeds.entries()) {
  const mode = ['coach', 'rail'][i];
  const groups = groupTrips(feed);
  const { bytes, labels } = encodeServices(groups);
  const base = directory.stops.length;
  const size = feed.stops.length;
  const filename = mode + '.bin';
  const marker = bytes.readUInt32LE(4);
  directory.modes.push({ base, size, filename, marker, labels, source: feed.source });
  for (const [name, x, z] of feed.stops) {
    if (!name || !name.trim()) throw Error('Empty name in ' + mode);
    directory.stops.push([name, Math.round(x), Math.round(z)]);
  }
  console.log(mode, size, 'platforms', feed.trips.length, 'departures', groups.length, 'patterns');
  put(filename, bytes);
}
directory.walks = walkLinks(directory.stops);
directory.coachNames = coachNames(directory.stops.slice(0, directory.modes[0].size));
console.log('walk links', directory.walks.length);
put('directory.json', Buffer.from(JSON.stringify(directory) + '\n'));
