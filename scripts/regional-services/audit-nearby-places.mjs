// Run with node scripts/regional-services/audit-nearby-places.mjs.
// Scan every source page for the reference answer. Never use the new
// directory to select the comparison set or skip a town near a tile edge.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { civicSearch } from '../../public/app-ext/search-civic.js';

const root = new URL('../../public/', import.meta.url);
const read = file => readFileSync(new URL(file, root));
const { towns } = JSON.parse(read('data/country/towns.json'));
const { areas, nearby } = JSON.parse(read('app-ext/regional-index.json'));
const manifest = JSON.parse(read('chunks/manifest.json'));
const { chunks, chunkSize } = manifest;
const city = (x, z) => chunks[Math.floor(x / chunkSize) + ',' + Math.floor(z / chunkSize)];
const queries = {
  village: '근처 체험마을', museum: 'nearby museum', touristinfo: '근처 관광안내소',
  forest: '가까운 휴양림', attraction: 'tourist attractions nearby', temple: '사찰 주변'
};

const coverage = [], points = new Set(), rural = new Set(), districts = new Set();
const anchors = new Set(), communities = new Set();
let maxBytes = 0, maxReads = 0, searches = 0;
const original = globalThis.fetch;
try {
  for (const [kind, query] of Object.entries(queries)) {
    // The byte map is local to this offline audit only. Each lookup must
    // decode its own responses, without reusing an earlier result.
    const files = new Map([['nearby-index.json', read('app-ext/regional/nearby-index.json')]]);
    const pointsByKind = [];
    for (const box of nearby[kind]) {
      const file = box.at(-1) + '.json';
      const data = read('korea/regional-pages/' + file);
      files.set(file, data);
      pointsByKind.push(...JSON.parse(data));
    }
    let bytes = 0, hits = 0;
    const seen = new Set();
    globalThis.fetch = async url => {
      const file = new URL(url).pathname.split('/').at(-1);
      assert.ok(files.has(file) && !seen.has(file), file);
      const data = files.get(file);
      seen.add(file);
      bytes += data.length;
      return new Response(data);
    };
    for (const town of towns) {
      const [label, x, z] = town;
      if (city(x, z)) continue;
      const distance = ([, a, b]) => (a - x) ** 2 + (b - z) ** 2;
      const expected = pointsByKind.filter(row => distance(row) <= 5000 ** 2 && !city(row[1], row[2]))
        .sort((a, b) => distance(a) - distance(b));
      bytes = 0;
      seen.clear();
      // Each world starts cold, including its page selector.
      const rows = await civicSearch(query, { x, z }, { chunks, chunkSize });
      searches++;
      assert.equal(rows.length, Math.min(14, expected.length), label);
      assert.ok(bytes <= 65536 && seen.size <= 4, label);
      maxBytes = Math.max(maxBytes, bytes);
      maxReads = Math.max(maxReads, seen.size);
      if (!rows.length) continue;
      hits++;
      anchors.add(town);
      communities.add(label);
      for (const [rank, [name, , , a, b]] of rows.entries()) {
        const match = expected.find(row => row[0] === name && row[1] === a && row[2] === b);
        assert.ok(match, label + ' ' + name);
        // Different names can share the last distance at the cutoff.
        assert.equal(distance(match), distance(expected[rank]), label + ' ' + name);
        const id = JSON.stringify([name, a, b]);
        points.add(id);
        const area = areas[match[4]];
        if (area?.endsWith('군')) {
          districts.add(area);
          rural.add(id);
        }
      }
    }
    coverage.push({ kind, anchors: hits, catalogRows: pointsByKind.length });
  }
} finally {
  globalThis.fetch = original;
}
console.table(coverage);
console.log({ searches, anchors: anchors.size, communities: communities.size, namesAndLocations: points.size,
  counties: districts.size, countyLocations: rural.size, maxBytes, maxReads });
