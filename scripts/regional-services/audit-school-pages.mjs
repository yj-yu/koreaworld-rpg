// Manual comparison of the two partition strategies on the same input.
// Run with --all for every school, or use the deterministic sample.
import { schools } from './schools.mjs';
import { spatialLeaves } from './partition.mjs';
import { lookup } from '../../public/app-ext/regional/lookup.js';

function strategy(points, radius) {
  const pages = [];
  const table = spatialLeaves(points, (i, rows) => { pages[i] = rows; }, radius)
    .map((box, i) => [...box, i]);
  const bytes = pages.map(page => Buffer.byteLength(JSON.stringify(page)) + 1);
  const catalog = { nearby: { school: table }, sources: { school: 'koies' } };
  const stats = { pages: table.length, reads: 0, bytes: 0, partial: 0, misses: 0 };
  async function visit(pos, signal) {
    const result = await lookup(catalog, { pos, signal, query: '', kind: 'school' }, async i => {
      stats.reads++;
      stats.bytes += bytes[i];
      return pages[i];
    });
    if (result.partial) stats.partial++;
    return result;
  }
  return { stats, visit };
}

const distance = (row, p) => (row[1] - p.x) ** 2 + (row[2] - p.z) ** 2;

export async function compareSchoolPages(step) {
  if (!Number.isSafeInteger(step) || step < 1) throw Error('Expected positive sample interval');
  const points = [];
  for await (const { name, x, z } of schools()) {
    points.push([name, Math.round(x), Math.round(z), 'school']);
  }
  const baseline = strategy(points, 0);
  const candidate = strategy(points, 30000);
  const signal = new AbortController().signal;
  let queries = 0, improved = 0, regressed = 0;
  for (let i = 0; i < points.length; i += step) {
    const [, x, z] = points[i], pos = { x, z };
    const before = await baseline.visit(pos, signal);
    const after = await candidate.visit(pos, signal);
    queries++;
    if (before.count > after.count) improved++;
    if (before.count < after.count) regressed++;
    // Complete searches pruned every remaining page by a lower bound.
    // Only partial searches need the expensive exhaustive comparison.
    if (!before.partial && !after.partial) continue;
    const expected = points.map(point => distance(point, pos)).sort((a, b) => a - b).slice(0, 14);
    const misses = result => expected.some((d, j) =>
      !result.rows[j] || distance(result.rows[j], pos) !== d);
    if (misses(before)) baseline.stats.misses++;
    if (misses(after)) candidate.stats.misses++;
  }
  return { queries, improved, regressed, baseline: baseline.stats, candidate: candidate.stats };
}

if (import.meta.main) console.log(await compareSchoolPages(process.argv.includes('--all') ? 1 : 10));
