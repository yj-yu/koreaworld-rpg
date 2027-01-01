import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [baseline, bundle] = process.argv.slice(2);
if (!baseline) throw new Error('Usage: node scripts/compare-worker-buffers.mjs <baseline-git-ref> [dist-worker-bundle]');

const checker = fileURLToPath(new URL('../tests/worker-geometry-check.mjs', import.meta.url));
const chunks = ['c_0_0', 'c_-1_-3', 'c_7_-1', 'c_-17_17', 'c_15_-8',
  'c_-12_-10', 'c_14_5', 'c_-12_7', 'c_9_5', 'c_12_-28'];
const readHashes = (...args) => JSON.parse(execFileSync(process.execPath,
  [checker, '--hash-buffers', '--chunks', chunks.join(','), ...args], { encoding: 'utf8' }));
const before = readHashes('--ref', baseline);
const after = readHashes(...(bundle ? ['--bundle', bundle] : []));
assert.deepEqual(after, before);
console.table(after);
console.log(`${chunks.length} chunks, ${after.length} Near/Mid hashes, ${after.reduce((n, row) => n + row.buffers, 0)} matching buffers`);
