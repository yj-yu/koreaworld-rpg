// node scripts/regional-services/audit-education-search.mjs
// Compare the direct map category path against every named point, not
// against the intersecting pages selected by the runtime. Raw body sizes
// exclude JS modules, compression, caching and network latency.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { civicSearch } from '../../public/app-ext/search-civic.js';

const root = new URL('../../public/', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const { nearby } = read('app-ext/regional-index.json');
const { chunks, chunkSize } = read('chunks/manifest.json');
const { towns } = read('data/country/towns.json');
const city = (x, z) => chunks[Math.floor(x / chunkSize) + ',' + Math.floor(z / chunkSize)];
const inner = name => /[읍면]$/.test(name);
const buffers = new Map();
const saved = globalThis.fetch;
let reads = 0, bytes = 0;
globalThis.fetch = async url => {
  assert.ok(url.href.startsWith(root.href));
  if (!buffers.has(url.href)) buffers.set(url.href, readFileSync(url));
  const body = buffers.get(url.href);
  reads++;
  bytes += body.length;
  return new Response(body);
};

try {
  const anchors = towns.filter(([name]) => inner(name));
  console.log({ anchors: towns.length, townships: anchors.length });
  for (const [query, kind] of [['학교', 'school'], ['도서관', 'library']]) {
    const points = nearby[kind].flatMap(box => read('korea/regional-pages/' + box[4] + '.json'))
      .filter(([name, x, z]) => !city(x, z) && !/폐교|휴교|폐관|폐쇄|운영준비중|개관예정/.test(name));
    const reach = [], costs = [];
    let maxPages = 0;
    for (const [name, x, z] of towns) {
      const distance = ([, a, b]) => (x - a) ** 2 + (z - b) ** 2;
      const wanted = [];
      if (!city(x, z)) for (const row of points.filter(r => distance(r) <= 5000 ** 2)
        .sort((a, b) => distance(a) - distance(b))) {
        if (wanted.some(([title, a, b]) => title === row[0] && (a - row[1]) ** 2 + (b - row[2]) ** 2 < 400 ** 2)) continue;
        wanted.push(row.slice(0, 3));
        if (wanted.length === 14) break;
      }
      reads = bytes = 0;
      const result = await civicSearch(query, { x, z }, { chunks, chunkSize });
      assert.deepEqual(result.map(r => [r[0], r[3], r[4]]), wanted, query + ' ' + name);
      if (result.length) reach.push(name);
      maxPages = Math.max(maxPages, reads - 1);
      costs.push(bytes);
    }
    costs.sort((a, b) => a - b);
    const districts = rows => new Set(rows.map(n => n.split('|').slice(0, 2).join('|')));
    const townships = reach.filter(inner);
    console.log({ query, points: points.length, reached: reach.length, districts: districts(reach).size,
      townships: townships.length, townshipDistricts: districts(townships).size,
      counties: [...districts(townships)].filter(n => n.endsWith('군')).length,
      maxPages, medianBytes: costs[Math.floor(costs.length / 2)],
      p95Bytes: costs[Math.floor(costs.length * .95)], maxBytes: costs.at(-1) });
  }
} finally {
  globalThis.fetch = saved;
}
