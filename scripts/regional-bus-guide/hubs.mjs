// Build search hints, never routes. A hint merely selects the neighbourhood
// in which the ordinary two-leg search checks stops, directions and days.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { joinTiles } from '../../public/traffic-ext/bus-net.js';
import { REGIONS, WALK } from '../../public/app-ext/regional/access/local-cells.js';
import { cell, pageFor, PAGES, LIMIT, CENTRES } from '../../public/app-ext/regional/access/local-hubs.js';

const root = new URL('../../public/', import.meta.url);
const hubs = new Map();

function hub(stop) {
  const x = Math.round(stop.x), z = Math.round(stop.z);
  const id = x + '_' + z;
  if (!hubs.has(id)) hubs.set(id, { x, z, incoming: new Map(), outgoing: new Map() });
  return hubs.get(id);
}

// Each stop can connect only to cells on the appropriate side of that
// call. Count line numbers once, even if there are many short variants.
function visit(sequence, field, no) {
  const seen = new Set();
  for (const point of sequence) {
    const calls = point[field];
    for (const tile of seen) {
      if (!calls.has(tile)) calls.set(tile, new Set());
      calls.get(tile).add(no);
    }
    seen.add(cell(point.x, point.z));
  }
}

for (const region of REGIONS) {
  const read = key => JSON.parse(readFileSync(new URL('bus/' + region + '/' + key + '.json', root)));
  const routes = joinTiles(read('index').map(key => read('t_' + key)));
  for (const { stops, turn, no } of routes.values()) {
    const parts = turn > 0 ? [stops.slice(0, turn + 1), stops.slice(turn)] : [stops];
    for (const part of parts) {
      const path = part.map(hub);
      visit(path, 'incoming', no);
      visit(path.reverse(), 'outgoing', no);
    }
  }
}

const hints = new Map();
for (const point of hubs.values()) {
  for (const [start, incoming] of point.incoming) {
    for (const [end, outgoing] of point.outgoing) {
      const score = incoming.size * outgoing.size;
      if (score === 1 && incoming.has(outgoing.values().next().value)) continue;
      if (!hints.has(start)) hints.set(start, new Map());
      const choices = hints.get(start);
      if (!choices.has(end)) choices.set(end, []);
      choices.get(end).push({ score, point, incoming, outgoing });
    }
  }
}

function covered(lines, seen) {
  for (const no of lines) if (!seen.has(no)) return false;
  return true;
}

// Preserve the highest-scoring stop first. Adjacent bays tend to
// reproduce the same empty search, so reserve retries for distinct areas.
const pages = Array.from({ length: PAGES }, () => ({ v: 2, cells: {} }));
let count = 0, bytes = 0;
for (const [start, choices] of hints) {
  const groups = new Map(), points = new Map();
  for (const [end, candidates] of choices) {
    // Prefer stops adding a different incoming or outgoing line before
    // retrying the same line numbers at another point along the corridor.
    const centres = [], first = new Set(), second = new Set();
    const ranked = candidates.sort((a, b) => b.score - a.score);
    for (const distinct of [true, false]) {
      for (const { point, incoming, outgoing } of ranked) {
        if (centres.length === CENTRES) break;
        if (centres.some(p => Math.hypot(p.x - point.x, p.z - point.z) < WALK)) continue;
        if (distinct && covered(incoming, first) && covered(outgoing, second)) continue;
        centres.push(point);
        for (const no of incoming) first.add(no);
        for (const no of outgoing) second.add(no);
      }
    }
    const ids = centres.map(p => {
      if (!points.has(p)) points.set(p, points.size);
      return points.get(p);
    });
    const key = ids.join(',');
    if (!groups.has(key)) groups.set(key, [[], ids]);
    groups.get(key)[0].push(end);
    count++;
  }
  const coordinates = [...points.keys()].flatMap(p => [p.x, p.z]);
  pages[pageFor(start)].cells[start] = [coordinates, [...groups.values()]];
}

const dir = new URL('korea/bus-hubs/', root);
const check = process.argv.includes('--check');
if (!check) mkdirSync(dir, { recursive: true });
for (const [id, page] of pages.entries()) {
  const file = new URL(id + '.json', dir);
  const text = JSON.stringify(page) + '\n';
  if (Buffer.byteLength(text) > LIMIT) throw Error('Oversize hub page ' + id);
  if (check) {
    if (readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale hub page ' + id);
  } else writeFileSync(file, text);
  bytes += Buffer.byteLength(text);
}
console.log('Regional bus hub hints', hints.size, 'origins', count, 'pairs', bytes, 'bytes');
