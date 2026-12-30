// Manual audit after building the regional catalog. Compare the browser's
// seek with a full scan of exactly the same pages, including stable ties.
// Run from the repository root with node scripts/regional-services/audit-name-seek.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { romanizeKo } from '../../src/road-name-roman.js';
import { compact, namePlan, MAX_PAGES } from '../../public/app-ext/regional/indexing.js';
import { lookup } from '../../public/app-ext/regional/lookup.js';

const index = JSON.parse(readFileSync('public/app-ext/regional-index.json'));
const page = hash => JSON.parse(readFileSync('public/korea/regional-pages/' + hash + '.json'));
const signal = new AbortController().signal;
// Each category contributes three examples from its spatial partition.
// Also cover common rural stop names and short prefixes shared across types.
const queries = [];
for (const table of Object.values(index.nearby)) {
  const rows = table.flatMap(t => page(t.at(-1)));
  queries.push(rows[0][0], rows.at(-1)[0], rows[rows.length >> 1][0]);
}
queries.push('죽도', '신촌', '신기', '송도', '우리약국', '홍도', '청산도', '영양군', '유치원', '삼척', '고성', '완도', '화순', '성산');
const positions = [[-120000, 275000], [145000, -60000], [130000, 220000], [-30000, 335000], [70000, 250000]];

for (const latin of [false, true]) {
  const ranges = latin ? index.en : index.ko;
  const report = { latin, comparisons: 0, pages: 0, fullScanConversions: 0, seekConversions: 0 };
  for (const raw of queries) {
    const query = latin ? romanizeKo(raw) : raw;
    const prefix = compact(query);
    if (!prefix || !latin && !/[가-힣]/.test(prefix)) continue;
    const plan = namePlan(ranges, prefix);
    const hashes = plan.slice(0, MAX_PAGES).map(p => ranges[p.page].at(-1));
    const pages = new Map(hashes.map(hash => [hash, page(hash)]));
    for (const [x, z] of positions) {
      const scanned = [];
      for (const hash of hashes) for (const row of pages.get(hash)) {
        if (latin) report.fullScanConversions++;
        const key = compact(latin ? romanizeKo(row[0]) : row[0]);
        if (!key.startsWith(prefix)) continue;
        const distance = Math.hypot(row[1] - x, row[2] - z);
        scanned.push({ row, distance, exact: key === prefix });
      }
      scanned.sort((a, b) => b.exact - a.exact || a.distance - b.distance);
      const reads = [];
      const result = await lookup(index, {
        query, signal, pos: { x, z },
        romanize(name) { report.seekConversions++; return romanizeKo(name); }
      }, async hash => { reads.push(hash); return pages.get(hash); });
      assert.deepEqual(reads, hashes, query);
      assert.deepEqual(result.rows, scanned.slice(0, 14).map(r => r.row), query);
      assert.equal(result.partial, plan.length > MAX_PAGES);
      report.comparisons++;
      report.pages += result.count;
    }
  }
  console.log(report);
}
