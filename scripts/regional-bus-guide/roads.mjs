// A route call can be a few metres from its shelter label, or have no
// shelter in the scenery. Match only the precise pin saved by local-rides.
import { REGIONS } from '../../public/app-ext/regional/access/local-cells.js';
import { readFileSync } from 'node:fs';

const safe = s => typeof s === 'string' && s.trim() && s.length <= 100 && !/[<>\p{Cc}\p{Cf}]/u.test(s);
const id = (name, x, z) => JSON.stringify([name, x, z]);

function point(row, tile) {
  const [u, v, , , name] = row;
  if (!Number.isSafeInteger(u) || !Number.isSafeInteger(v)) throw Error('Invalid road coordinates');
  const x = Math.round(u / 10), z = Math.round(v / 10);
  return safe(name) ? { name, x, z, tile, key: id(name, x, z) } : null;
}

// One region at a time. Preserve the input tile even when rounding to a
// metre puts the displayed location on the neighbouring side of a boundary.
export function* roadRows(region, files, known = new Set()) {
  const starts = new Map(), pieces = [];
  for (const [tile, { s, r }] of files) {
    if (s.length > 1500 || r.length > 640) throw Error('Invalid bus tile');
    const pins = new Map();
    const points = s.map(row => {
      const p = point(row, tile);
      if (!p) return null;
      if (!pins.has(p.key)) pins.set(p.key, p);
      return pins.get(p.key);
    });
    let remaining = 10000;
    for (const row of r) {
      if (row.length !== 11 || !Number.isInteger(row[6]) || row[6] < 0 || row[6] > 7) throw Error('Invalid service');
      const [route, no] = row;
      if (!safe(no)) continue;
      if (!starts.has(route)) starts.set(route, new Map());
      const indices = starts.get(route);
      for (const part of row[10]) {
        const first = part[0], size = part.length - 2;
        if (size < 1 || !Number.isInteger(first) || first < 0 || first + size > 1000 ||
            (remaining -= size) < 0 || indices.has(first)) throw Error('Invalid bus fragment');
        const calls = part.slice(2).map(i => {
          if (!Number.isInteger(i) || i < 0 || i >= points.length) throw Error('Unknown stop');
          return points[i];
        });
        indices.set(first, calls[0]);
        pieces.push({ indices, calls, follow: first + size, no, estimated: row[6] & 1 });
      }
    }
  }
  const boards = new Map();
  function add(a, b, { no, estimated }) {
    if (!a || !b || known.has(a.key) || a.x === b.x && a.z === b.z) return;
    if (!boards.has(a)) boards.set(a, new Map());
    const links = boards.get(a);
    if (!links.has(b)) links.set(b, new Map());
    const lines = links.get(b);
    lines.set(no, Math.min(estimated, lines.get(no) ?? 1));
  }
  // Keep same-fragment choices first. Never bridge a missing route index.
  for (const p of pieces) for (let i = 1; i < p.calls.length; i++) add(p.calls[i - 1], p.calls[i], p);
  for (const p of pieces) add(p.calls.at(-1), p.indices.get(p.follow), p);
  for (const [a, links] of boards) {
    const exits = Array.from(links, ([b, lines]) => {
      // A destination with another road board is absent from the shelter
      // index by construction. Use one digit instead of the tile string
      // only when its rounded coordinates identify an unambiguous tile.
      const roadOnly = boards.has(b) && b.x % 8000 !== 0 && b.z % 8000 !== 0;
      const target = roadOnly ? 1 : a.tile === b.tile ? 0 : b.tile;
      const link = [b.name, b.x - a.x, b.z - a.z, [], [], target];
      for (const [no, estimated] of lines) link[3 + estimated].push(no);
      return link;
    });
    if (exits.length > 40 || exits.reduce((n, r) => n + r[3].length + r[4].length, 0) > 512)
      throw Error('Oversized road board ' + a.key);
    yield [a.name, a.x, a.z, exits, region + '/' + a.tile];
  }
}

export function* roads(shelters) {
  const known = new Set(shelters.map(([name, x, z]) => id(name, x, z)));
  for (const region of REGIONS) {
    const base = new URL('../../public/bus/' + region + '/', import.meta.url);
    const read = key => JSON.parse(readFileSync(new URL(key + '.json', base)));
    yield* roadRows(region, read('index').map(k => [k, read('t_' + k)]), known);
  }
}
