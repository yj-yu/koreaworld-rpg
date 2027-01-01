#!/usr/bin/env node
// scripts/test-node-all.mjs: a failure whose error line names a time budget (ms) runs alone up to 3 more times while each rerun is again
// a timing failure; any pass makes it FLAKY. Other failures run once more, as before. The summary prints the load average (also in
// summary.json). Probe tests in a temporary folder (--dir), logs there too (--logs), so no repo file is written.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'tna-timing-'));
try {
  const dir = path.join(TMP, 't'), logs = path.join(TMP, 'logs'), cnt = path.join(TMP, 'cnt');
  fs.mkdirSync(dir); fs.mkdirSync(cnt);
  // each probe counts its runs in its own file and fails (with the given error) on runs listed in fail
  const probe = (name, fail, msg) => fs.writeFileSync(path.join(dir, name + '.mjs'), `import fs from 'node:fs';\nconst f = ${JSON.stringify(path.join(cnt, name))}, n = (fs.existsSync(f) ? +fs.readFileSync(f, 'utf8') : 0) + 1;\nfs.writeFileSync(f, String(n));\nconst m = ${JSON.stringify(msg)};\nif (${JSON.stringify(fail)}.includes(n) || ${JSON.stringify(fail)}[0] === 'all') throw new Error(typeof m === 'string' ? m : m[n - 1] ?? m.at(-1));\n`);
  probe('t1-timing-third', [1, 2, 3], 'route planning 41 ms over the 25 ms budget'); // passes on the 3rd rerun (4th run)
  probe('t2-timing-always', ['all'], 'longest 12.7 ms');
  probe('t3-other-always', ['all'], 'expected 3 stops');
  probe('t4-timing-then-other', ['all'], ['longest 9.2 ms', 'missing chunk']); // the rerun fails another way: no more tries
  probe('t5-timing-second', [1], 'route planning 30ms'); // passes on the first rerun
  const runs = n => +fs.readFileSync(path.join(cnt, n), 'utf8');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/test-node-all.mjs'), '--dir', dir, '--logs', logs, '--jobs', '2', '--timeout', '60'], { cwd: ROOT, encoding: 'utf8' });
  const S = JSON.parse(fs.readFileSync(path.join(logs, 'summary.json'), 'utf8')), R = n => S.results.find(x => x.name === n);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.deepEqual(['t1-timing-third', 't2-timing-always', 't3-other-always', 't4-timing-then-other', 't5-timing-second'].map(n => [R(n).status, runs(n)]),
    [['FLAKY', 4], ['FAIL', 4], ['FAIL', 2], ['FAIL', 2], ['FLAKY', 2]], 'statuses and runs (first run plus reruns)');
  assert.deepEqual(S.flaky, ['t1-timing-third', 't5-timing-second']);
  assert.deepEqual(S.newFailures.sort(), ['t2-timing-always', 't3-other-always', 't4-timing-then-other']);
  assert.match(R('t1-timing-third').error, /try 3 of 3\) after: Error: route planning 41 ms/);
  assert.match(R('t4-timing-then-other').error, /missing chunk/);
  assert.ok(fs.existsSync(path.join(logs, 't1-timing-third.first.log')), 'first log kept for the flaky test');
  assert.match(r.stdout, /timing budget failures up to 3 times; load average [\d.]+ [\d.]+ [\d.]+\)/);
  assert.match(r.stdout, /load average \(1, 5, 15 min\): [\d.]+ [\d.]+ [\d.]+ at the start, [\d.]+ [\d.]+ [\d.]+ at the end, \d+ cores/);
  assert.ok(S.loadAvg?.start?.length === 3 && S.loadAvg?.end?.length === 3 && S.loadAvg.cores > 0, 'load average in summary.json');
  console.log(`[PASS] test-node-all timing retry: timing failures rerun up to 3 times (flaky on a pass), other failures once, load average shown (${S.loadAvg.start.join(' ')})`);
} finally {
  fs.rmSync(TMP, { recursive: true, force: true });
}
