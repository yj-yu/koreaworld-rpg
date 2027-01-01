// node scripts/coach-guide/build.mjs [--check]
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { orderedCalls, byOrigin } from './calls.mjs';
import { sharedTerminals } from './shared.mjs';

const root = new URL('../../public/', import.meta.url);
const input = key => JSON.parse(readFileSync(new URL('bus/coach/' + key + '.json', root)));
const folder = new URL('korea/coach-links/', root);
const check = process.argv.includes('--check');
if (!check) mkdirSync(folder, { recursive: true });
const old = new Set(readdirSync(folder).filter(name => name.endsWith('.json')));
const index = input('index');
const runs = orderedCalls(index, index.t.map(key => input('t_' + key)));
const boards = byOrigin(index, runs);
const encode = value => JSON.stringify(value) + '\n';
let largest = 0;

function save(key, text) {
  const path = new URL(key + '.json', folder);
  const size = Buffer.byteLength(text);
  if (size > 32768) throw Error('Coach page exceeds mobile limit ' + key);
  largest = Math.max(largest, size);
  if (check) {
    if (readFileSync(path, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale ' + key);
  } else writeFileSync(path, text);
  old.delete(key + '.json');
}

// Never split one boarding location. The directory stores each page's
// first station ID, so one selection needs exactly one additional read.
const pages = [];
let start = 0, size = 2;
function flush(end) {
  const text = encode(boards.slice(start, end));
  const hash = createHash('sha256').update(text).digest('hex').slice(0, 20);
  save(hash, text);
  pages.push([start, hash]);
  start = end;
  size = 2;
}
for (let id = 0; id < boards.length; id++) {
  const bytes = Buffer.byteLength(encode(boards[id]));
  if (size + bytes > 32768) flush(id);
  size += bytes;
}
flush(boards.length);
const places = index.s.map((row, id) => [...row, boards[id].length]);
// The same terminal can have separate timetable IDs. Keep direct calls
// separate. Exact names and coordinates cover split timetable IDs.
const twins = {};
const pins = new Map();
places.forEach(([name, x, z], id) => {
  const key = JSON.stringify([name, x, z]), other = pins.get(key);
  if (other !== undefined) {
    if (twins[other] !== undefined) throw Error('More than two boards at ' + key);
    twins[id] = other;
    twins[other] = id;
  }
  pins.set(key, id);
});
// Distinct express and intercity labels additionally require every
// passenger kerb to agree, in both directions, across the whole network.
for (const [a, b] of sharedTerminals(places, runs)) {
  if (a in twins || b in twins) continue;
  twins[a] = b;
  twins[b] = a;
}
// Disambiguate same-name pins once at build time. Positions describe
// sides of the map, independently of route direction or platform numbers.
for (const place of places) {
  const [label, x, z] = place;
  let nearest = Infinity, side;
  for (const [other, a, b] of places) {
    if (label !== other || (a === x && b === z)) continue;
    const d = Math.hypot(x - a, z - b);
    if (d >= nearest) continue;
    nearest = d;
    side = (Math.round(Math.atan2(x - a, b - z) * 4 / Math.PI) + 8) % 8;
  }
  if (side !== undefined) place.push(side);
}
// A direction-only lookup for a pair of arbitrary map pins. One row per
// boarding stop lets the client decode only the origins inside its radius.
// Sorted positive gaps below 128 need one byte, larger gaps need two.
const links = boards.map(rows => {
  const ids = new Set(rows.flatMap(row => row[4].map(call => call[0])));
  const bytes = [];
  let previous = -1;
  for (const id of [...ids].sort((a, b) => a - b)) {
    const gap = id - previous;
    if (gap >= 128) bytes.push(128 + (gap >> 7));
    bytes.push(gap & 127);
    previous = id;
  }
  return Buffer.from(bytes).toString('base64');
});
const graph = encode({ v: 1, pages, links });
const direct = createHash('sha256').update(graph).digest('hex').slice(0, 20);
save(direct, graph);
save('index', encode({ v: 1, places, pages, direct, twins }));
if (old.size) throw Error('Obsolete coach pages: ' + [...old].join(', '));
console.log({ directions: runs.length, places: places.length, pages: pages.length, largest });
