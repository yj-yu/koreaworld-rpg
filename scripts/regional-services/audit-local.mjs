// node scripts/regional-services/audit-local.mjs BEFORE_ROOT [AFTER_ROOT]
// Roots contain public/app-ext/regional-index.json and public/korea/regional-pages/.
// Both layouts use the same client lookup. No network, timings or HTTP cache.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lookup } from '../../public/app-ext/regional/lookup.js';
import { boxDistance, districtLeaves, MAX_PAGES, MAX_ROWS, PAGE_BYTES } from '../../public/app-ext/regional/indexing.js';

const kinds = ['bus', 'school', 'clinic', 'pharmacy', 'restroom'];
const args = process.argv.slice(2);
if (!args.length || args.length > 2) throw Error('Expected BEFORE_ROOT [AFTER_ROOT]');
const signal = new AbortController().signal;
const order = (a, b) => a[1] - b[1] || a[2] - b[2] || a[4] - b[4] ||
  (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
const point = ([, x, z]) => ({ x, z });
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

function open(root) {
  const text = read(resolve(root, 'public/app-ext/regional-index.json'));
  const catalog = JSON.parse(text);
  const catalogBytes = Buffer.byteLength(text);
  assert.equal(catalog.version, 1);
  assert.ok(catalogBytes <= 65536);
  const pages = new Map();
  function page(hash) {
    assert.match(hash, /^[a-f0-9]{20}$/);
    if (pages.has(hash)) return pages.get(hash);
    const content = read(resolve(root, 'public/korea/regional-pages', hash + '.json'));
    assert.equal(createHash('sha256').update(content).digest('hex').slice(0, 20), hash);
    const bytes = Buffer.byteLength(content), rows = JSON.parse(content);
    assert.ok(bytes <= PAGE_BYTES && rows.length <= MAX_ROWS);
    const item = { rows, bytes };
    pages.set(hash, item);
    return item;
  }

  const districts = new Map();
  let directoryBytes = 0;
  for (const [province, count, hash] of catalog.districts) {
    const directory = page(hash);
    directoryBytes += directory.bytes;
    let size = 0;
    for (const [id, n, entries] of directory.rows) {
      assert.equal(catalog.areas[id].split(' ')[0], province);
      assert.ok(id > 0 && !districts.has(id));
      assert.equal(entries.reduce((sum, e) => sum + e[1], 0), n);
      districts.set(id, new Map(entries.map(([kind, total, refs, bounds]) => {
        const table = districtLeaves(catalog.nearby[kind], refs, bounds);
        assert.equal(new Set(refs).size, refs.length);
        return [kind, { total, table }];
      })));
      size += n;
    }
    assert.equal(size, count);
  }
  assert.equal(districts.size, catalog.areas.length - 1);
  const all = {}, local = {};
  for (const [kind, leaves] of Object.entries(catalog.nearby)) {
    const rows = [], groups = catalog.areas.map(() => []);
    for (const leaf of leaves) {
      for (const row of page(leaf.at(-1)).rows) {
        assert.equal(row[3], kind);
        assert.equal(boxDistance(leaf, point(row)), 0);
        groups[row[4]].push(row);
        rows.push(row);
      }
    }
    for (const [id, categories] of districts) {
      const entry = categories.get(kind);
      assert.equal(entry?.total ?? 0, groups[id].length);
      if (!entry) continue;
      let n = 0;
      for (const leaf of entry.table) {
        for (const row of page(leaf.at(-1)).rows) if (row[4] === id) {
          assert.equal(boxDistance(leaf, point(row)), 0);
          n++;
        }
      }
      assert.equal(n, groups[id].length);
    }
    all[kind] = rows.sort(order);
    local[kind] = groups;
  }
  return { catalog, all, local, districts, pages, catalogBytes, directoryBytes };
}

const before = open(args[0]);
const after = open(args[1] ?? fileURLToPath(new URL('../../', import.meta.url)));
assert.deepEqual(before.catalog.areas, after.catalog.areas);
const unchanged = {};
for (const [kind, rows] of Object.entries(before.all)) {
  assert.equal(after.catalog.sources[kind], before.catalog.sources[kind]);
  assert.equal(after.all[kind].length, rows.length, kind);
  for (let i = 0; i < rows.length; i++) assert.deepEqual(after.all[kind][i], rows[i]);
  unchanged[kind] = rows.length;
}
const additions = Object.fromEntries(Object.entries(after.all)
  .filter(([kind]) => !Object.hasOwn(before.all, kind)).map(([kind, rows]) => [kind, rows.length]));

// Three stable local origins at the west edge, median longitude and east
// edge of each district's combined service records. Use five faraway world
// positions, chosen from fixed coastal and inland probes by distance.
const probes = [
  [0, 0], [-157557, 319651], [346308, 8914], [-62482, 487882],
  [67800, 189000], [179400, 44500], [80900, 302800], [-73355, 37694]
].map(([x, z]) => ({ x, z }));
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
function origins(id) {
  const rows = kinds.flatMap(k => before.local[k][id]).sort(order);
  if (!rows.length) return [];
  const home = [rows[0], rows[rows.length >> 1], rows.at(-1)].map(point);
  const far = probes.slice().sort((a, b) => d2(b, home[1]) - d2(a, home[1])).slice(0, 5);
  return [...home, ...far];
}

// Exhaustive oracle, independent of bounds and the client's page order.
// Compare distances so equally near points can trade places at the cutoff.
function oracle(rows, pos) {
  const best = [];
  for (const [, x, z] of rows) {
    const d = (x - pos.x) ** 2 + (z - pos.z) ** 2;
    if (best.length === 14 && d >= best[13]) continue;
    let i = Math.min(best.length, 13);
    while (i && best[i - 1] > d) {
      best[i] = best[i - 1];
      i--;
    }
    best[i] = d;
  }
  return best;
}

async function search(source, kind, id, pos) {
  const table = id ? source.districts.get(id).get(kind).table : source.catalog.nearby[kind];
  let bytes = 0, requests = 0;
  const result = await lookup({ sources: source.catalog.sources, nearby: { [kind]: table } },
    { kind, query: '', pos, area: id, signal }, hash => {
      const page = source.pages.get(hash);
      requests++;
      bytes += page.bytes;
      return page.rows;
    });
  assert.ok(requests === result.count && requests <= MAX_PAGES);
  const distances = result.rows.map(row => {
    if (id) assert.equal(row[4], id);
    return d2(point(row), pos);
  });
  return { requests, bytes, partial: result.partial, distances };
}

function metrics() {
  return { queries: 0, requests: 0, bytes: 0, maxBytes: 0, partial: 0, checked: 0, missingNearest: 0, incompleteTop14: 0 };
}
function record(stats, result, expected) {
  stats.queries++;
  stats.requests += result.requests;
  stats.bytes += result.bytes;
  stats.maxBytes = Math.max(stats.maxBytes, result.bytes);
  stats.partial += Number(result.partial);
  if (!expected) return;
  stats.checked++;
  const distances = result.distances;
  stats.missingNearest += Number(distances[0] !== expected[0]);
  const mismatch = distances.length !== expected.length || expected.some((d, i) => d !== distances[i]);
  if (mismatch) assert.ok(result.partial, 'Undeclared incomplete result');
  stats.incompleteTop14 += Number(mismatch);
}
const pair = () => ({ before: metrics(), after: metrics() });
const totals = { district: pair(), local: pair(), remote: pair(), nearby: pair(), entrances: pair() };
const byType = {}, newMisses = [];
const boards = before.all.board.map(point);
const entrances = (after.all.hamlet ?? []).map(point);
const districts = [...before.districts.keys()].sort((a, b) => a - b).map(id => [id, origins(id)]);
for (const kind of kinds) {
  const stats = { district: pair(), nearby: pair(), absentDistricts: 0 };
  byType[kind] = stats;
  async function compare(id, pos, group) {
    const a = await search(before, kind, id, pos), b = await search(after, kind, id, pos);
    // Check every district. If either ordinary lookup was partial, test
    // both against all national rows for this type, including unlabeled sites.
    const expected = id ? oracle(before.local[kind][id], pos) :
      a.partial || b.partial ? oracle(before.all[kind], pos) : null;
    if (expected && a.distances[0] === expected[0] && b.distances[0] !== expected[0]) {
      newMisses.push({ kind, area: before.catalog.areas[id], pos });
    }
    const mode = id ? 'district' : 'nearby';
    const targets = [totals[mode], stats[mode]];
    if (id || group === 'entrances') targets.push(totals[group]);
    for (const target of targets) {
      record(target.before, a, expected);
      record(target.after, b, expected);
    }
  }
  for (const [id, positions] of districts) {
    if (!before.local[kind][id].length) { stats.absentDistricts++; continue; }
    for (const [i, pos] of positions.entries()) await compare(id, pos, i < 3 ? 'local' : 'remote');
  }
  for (const pos of boards) await compare(0, pos, 'nearby');
  for (const pos of entrances) await compare(0, pos, 'entrances');
}
const metadata = ({ catalogBytes, directoryBytes }) => ({ catalogBytes, directoryBytes });
console.log(JSON.stringify({
  districts: districts.length, boards: boards.length, entrances: entrances.length, unchanged, additions,
  metadata: { before: metadata(before), after: metadata(after) },
  note: 'Requests and decoded bytes count place leaves. Catalog and province directory bytes are listed separately. Absent categories have no button.',
  totals, byType, newMisses
}, null, 2));
