// Run from the checkout root with node scripts/regional-services/bench-civic-infill.mjs
// Compare each archive with its own on-demand loader. Use real gate order,
// not a network timing model. The browser is mobile Chromium emulation.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import { decodeVillages } from '../../public/countryside/village-format.js';
import { RULES } from '../../public/npc/civic-work-core.js';

const base = process.argv[2] || '7096fe2687f0fe53932d2001485fa5b6d2731bbb';
const dir = 'public/data/civic-kr/';
function historicalTiles() {
  const listing = execFileSync('git', ['ls-tree', base + ':' + dir.slice(0, -1)], { encoding: 'utf8' });
  const files = listing.trim().split('\n').map(row => row.split(/[\t ]/));
  const input = files.map(row => row[2] + '\n').join('');
  const data = execFileSync('git', ['cat-file', '--batch'], { input, maxBuffer: 4 << 20 });
  const archive = {};
  let offset = 0;
  for (const [, , oid, file] of files) {
    const end = data.indexOf(10, offset);
    const [id, type, size] = data.toString('ascii', offset, end).split(' ');
    if (id !== oid || type !== 'blob') throw Error('Missing git blob ' + oid);
    archive[file] = data.subarray(end + 1, end + 1 + Number(size));
    offset = end + 2 + Number(size);
  }
  return file => archive[file];
}

function archive(label, get) {
  const mask = get('coverage.bin');
  const out = { 'coverage.bin': Array.from(mask) };
  const decoded = [], raw = [], compressed = [];
  const catalog = JSON.parse(get('index.json'));
  for (const [key, count] of Object.entries(catalog.tiles)) {
    const file = 't_' + key + '.json';
    const buffer = get(file);
    out[file] = buffer.toString('utf8');
    raw.push(buffer.length);
    compressed.push(gzipSync(buffer).length);
    decoded.push(count * 2 * Int32Array.BYTES_PER_ELEMENT);
  }
  const total = values => values.reduce((a, b) => a + b, 0);
  console.log(label, {
    tiles: raw.length, mask: mask.length, maskGzip: gzipSync(mask).length,
    largestRaw: Math.max(...raw), largestGzip: Math.max(...compressed),
    allTilesRaw: total(raw), allTilesGzip: total(compressed),
    largestNineUncappedBytes: total(decoded.sort((a, b) => b - a).slice(0, 9))
  });
  return out;
}

const snapshots = [archive(base, historicalTiles()), archive('working tree', f => readFileSync(dir + f))];
const country = 'public/data/country/';
const gates = [];
for (const key of JSON.parse(readFileSync(country + 'index.json')).tiles) {
  const [gx, gz] = key.split('_').map(Number);
  for (const { gate: { x, z } } of decodeVillages(gx, gz, readFileSync(country + 'v_' + key + '.bin'))) {
    gates.push([x, z]);
  }
}
const { max, kinds } = RULES.find(rule => rule.id === 'senior');
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  const oldLoader = execFileSync('git', ['show', base + ':public/lib/civic-kr.js']);
  await page.route('**/*', route => {
    const { pathname, search } = new URL(route.request().url());
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
    if (!/^\/civic-kr(-core)?\.js$/.test(pathname)) return route.abort();
    return route.fulfill({ contentType: 'application/javascript', body: search.endsWith('0') ? oldLoader : readFileSync('public/lib' + pathname) });
  });
  await page.goto('http://localhost/');
  const results = await page.evaluate(async ({ snapshots, gates, max, kinds }) => {
    const summary = [];
    for (const mode of ['school', 'library', 'senior']) {
      const runs = [];
      for (const [id, files] of snapshots.entries()) {
        const loader = await import('/civic-kr.js?' + mode + id);
        const run = async () => {
          let reads = 0, hits = 0;
          window.fetch = async url => {
            const file = url.pathname.split('/').pop();
            if (!files[file]) throw Error('Missing ' + file);
            reads++;
            return {
              ok: true,
              arrayBuffer: async () => new Uint8Array(files[file]).buffer,
              json: async () => JSON.parse(files[file])
            };
          };
          const start = performance.now();
          for (const [x, z] of gates) {
            const hit = mode === 'senior' ? await loader.nearestOfAny(kinds, x, z, max)
              : await loader.nearestOf(mode, x, z, 5000);
            if (hit) hits++;
          }
          const ns = Math.round((performance.now() - start) * 1e6 / gates.length);
          return { reads, hits, ns, held: loader.held().length };
        };
        await run(); // warm loader, including the one-time coverage read
        runs.push({ id, run, times: [] });
      }
      for (let i = 0; i < 10; i++) {
        for (const r of runs.reverse()) {
          r.result = await r.run();
          r.times.push(r.result.ns);
        }
      }
      for (const { id, result: { hits, reads, held }, times } of runs) {
        times.sort((a, b) => a - b);
        summary.push({ mode, id, gates: gates.length, hits, reads, held, medianNs: (times[4] + times[5]) / 2 });
      }
    }
    return summary;
  }, { snapshots, gates, max, kinds });
  console.table(results);
} finally {
  await browser.close();
}
