import { readFileSync, readdirSync } from 'node:fs';
import { callGaps } from './call-gaps.mjs';
import { joinTiles } from '../../public/traffic-ext/bus-net.js';

const root = new URL('../../public/', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path + '.json', root)));
const normalize = name => name.normalize('NFC').toLowerCase().replace(/\s+/g, '');
const safe = text => typeof text === 'string' && text.trim() && text.length <= 100 && !/[<>\p{Cc}\p{Cf}]/u.test(text);

export function shelters(rows, tie) {
  const names = new Map();
  for (const row of rows) {
    const key = normalize(row[0]);
    if (!names.has(key)) names.set(key, []);
    names.get(key).push(row);
  }
  return ({ name, x, z }) => {
    let found, tied = false, best = 60 ** 2;
    for (const row of names.get(normalize(name)) || []) {
      const d = (row[1] - x) ** 2 + (row[2] - z) ** 2;
      if (d > best) continue;
      tied = d === best && !!found;
      found = row;
      best = d;
    }
    return tied ? tie : found;
  };
}

export function collect() {
  const boxes = read('app-ext/regional-index').nearby.bus;
  const rows = boxes.flatMap(box => read('korea/regional-pages/' + box.at(-1)));
  const match = shelters(rows, null), gaps = callGaps();
  const boards = new Map();
  for (const region of readdirSync(new URL('bus/', root)).sort()) {
    if (region === 'coach' || region === 'seoul') continue;
    const base = 'bus/' + region + '/';
    const tiles = read(base + 'index').map(key => read(base + 't_' + key));
    const routes = joinTiles(tiles);
    for (const route of routes.values()) {
      if (!safe(route.no)) continue;
      const calls = route.stops.map(match);
      gaps.observe(region, route, calls);
      for (let i = 0; i < calls.length - 1; i++) {
        const here = calls[i], next = calls[i + 1];
        if (!here || !next || (here[1] === next[1] && here[2] === next[2]) || route.stops[i + 1].i !== route.stops[i].i + 1) continue;
        if (!boards.has(here)) boards.set(here, new Map());
        const number = route.no;
        const lines = boards.get(here);
        const estimated = route.est & 1;
        if (!lines.has(next)) lines.set(next, new Map());
        const numbers = lines.get(next);
        numbers.set(number, Math.min(numbers.get(number) ?? 1, estimated));
      }
    }
  }
  const packed = new Map();
  for (const [row, entries] of boards) packed.set(row, [...row.slice(0, 3),
    Array.from(entries, ([next, numbers]) => {
      const links = [next[0], next[1] - row[1], next[2] - row[2], [], []];
      for (const [number, estimate] of numbers) links[3 + estimate].push(number);
      return links;
    })]);
  const result = Array.from(packed.values());
  gaps.append(result, packed);
  return result;
}
