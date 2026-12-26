#!/usr/bin/env node
// scripts/test-node-all.mjs reruns failures once on their own: a test that then passes is FLAKY (counted apart, not a new failure),
// one that fails again is a failure as before. Probe tests in a temporary folder (--dir), logs there too (--logs), so no repo file is written.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'tna-retry-'));
try {
  const dir = path.join(TMP, 't'), logs = path.join(TMP, 'logs'), mark = path.join(TMP, 'mark');
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'probe-a-pass.mjs'), "console.log('ok');\n");
  // fails the first time (as a timing budget under load), passes the second
  fs.writeFileSync(path.join(dir, 'probe-b-flaky.mjs'), `import fs from 'node:fs';\nif (!fs.existsSync(${JSON.stringify(mark)})) { fs.writeFileSync(${JSON.stringify(mark)}, '1'); throw new Error('longest 11.9 ms'); }\n`);
  fs.writeFileSync(path.join(dir, 'probe-c-fail.mjs'), "throw new Error('always');\n");
  const runner = (...a) => spawnSync(process.execPath, [path.join(ROOT, 'scripts/test-node-all.mjs'), '--dir', dir, '--logs', logs, '--jobs', '2', '--timeout', '60', ...a], { cwd: ROOT, encoding: 'utf8' });
  const sum = () => JSON.parse(fs.readFileSync(path.join(logs, 'summary.json'), 'utf8'));
  const st = (S, n) => S.results.find(r => r.name === n)?.status;

  // A test that uses the shared browser launcher still needs a browser.
  fs.writeFileSync(path.join(dir, 'probe-flight.mjs'), "import { launch } from './helpers/webgpu-browser.mjs';\n");
  const list = runner('--list');
  assert.equal(list.status, 0, list.stderr);
  assert.match(list.stdout, /^3 node tests:/);
  assert.match(list.stdout, /skipped \(browser\): probe-flight\.mjs/);

  // 1) all three: the always-failing one is new (exit 1), the flaky one is FLAKY with its first log kept
  let r = runner(), S = sum();
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.deepEqual([st(S, 'probe-a-pass'), st(S, 'probe-b-flaky'), st(S, 'probe-c-fail')], ['PASS', 'FLAKY', 'FAIL']);
  assert.deepEqual(S.flaky, ['probe-b-flaky']);
  assert.deepEqual(S.newFailures, ['probe-c-fail']);
  assert.ok(fs.existsSync(path.join(logs, 'probe-b-flaky.first.log')) && /11\.9 ms/.test(fs.readFileSync(path.join(logs, 'probe-b-flaky.first.log'), 'utf8')), 'first log kept');
  assert.ok(!fs.existsSync(path.join(logs, 'probe-c-fail.first.log')), 'no first log for a real failure');
  assert.match(r.stdout, /1 passed, 1 failed \(0 known, 1 new\), 1 flaky of 3/);

  // 2) without the always-failing one, a flaky test alone does not fail the run; --strict does
  fs.rmSync(path.join(dir, 'probe-c-fail.mjs')); fs.rmSync(mark);
  r = runner(); S = sum();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(S.flaky, ['probe-b-flaky']);
  assert.ok(!fs.existsSync(path.join(logs, 'probe-c-fail.first.log')), 'old first logs cleared');
  fs.rmSync(mark);
  assert.equal(runner('--strict').status, 1, '--strict fails on a flaky test');

  // 3) --no-retry: the first failure stands
  fs.rmSync(mark);
  r = runner('--no-retry'); S = sum();
  assert.equal(r.status, 1);
  assert.equal(st(S, 'probe-b-flaky'), 'FAIL');
  assert.deepEqual(S.flaky, []);
  console.log('[PASS] test-node-all retry: flaky test marked FLAKY and not new, real failure still new, --strict and --no-retry');
} finally {
  fs.rmSync(TMP, { recursive: true, force: true });
}
