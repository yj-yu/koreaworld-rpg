// The nightly check keeps one issue: opened by a failed night, commented by the next, closed by a green one.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decide, marker, openIssue, readLog, report } from '../scripts/nightly-issue.mjs';

const at = '2026-12-23T22:28:37.1234567Z ';
const log = (...lines) => lines.map(l => at + l).join('\n');
const named = log('Failed tests/a.mjs', 'Failed tests: tests/a.mjs, tests/b-c.mjs --plaza', '##[error]Process completed with exit code 1.');
const unnamed = log('\x1b[31mAssertionError: Geometry growth 315 -> 319 @someone ``` #1\x1b[0m', '', '}', '##[error]Process completed with exit code 1.');
const run = { id: 7, html_url: 'https://example.test/run', head_sha: '0123456789abcdef' };
const job = (name, conclusion, log, steps = []) => ({ id: name, name, conclusion, status: conclusion ? 'completed' : 'in_progress', html_url: 'https://example.test/' + name, steps, log });

assert.deepEqual(readLog(named).tests, ['tests/a.mjs', 'tests/b-c.mjs --plaza']);
assert.deepEqual(readLog(log('Failed tests: $(evil), @someone')).tests, [], 'only test files are named');

const body = report(run, [job('verify', 'failure', named, [{ name: 'Simulations', conclusion: 'failure' }, { name: 'Setup', conclusion: 'success' }]), job('browser', 'cancelled', unnamed)]);
assert.ok(body.startsWith(marker) && body.includes('012345678') && body.includes('Simulations') && !body.includes('Setup'));
assert.ok(body.includes('`node tests/a.mjs`') && body.includes('Geometry growth 315 -> 319'), 'a failure without a named test shows its last lines');
assert.ok(!body.includes('@') && !body.includes('\x1b') && body.match(/```/g).length === 2, 'a log cannot notify anyone or leave its block');
assert.ok(report(run, [job('verify', 'timed_out', '')]).includes('timed_out'), 'a job without a log is still reported');
assert.equal(report(run, [job('verify', 'success'), job('browser', 'skipped')]), null);

const issue = { number: 5, user: { login: 'github-actions[bot]' }, body };
assert.equal(openIssue([{ ...issue, user: { login: 'someone' } }, { ...issue, pull_request: {} }, { ...issue, body: null }]), undefined);
assert.equal(openIssue([issue]), issue);
assert.deepEqual(decide(body, undefined, run).map(d => d[0]), ['open']);
assert.deepEqual(decide(body, issue, run).map(d => d.slice(0, 2)), [['comment', 5]]);
assert.deepEqual(decide(null, issue, run).map(d => d.slice(0, 2)), [['comment', 5], ['close', 5]]);
assert.deepEqual(decide(null, undefined, run), []);

// The whole script against a stand-in for gh, which records what would be written.
if (process.platform !== 'win32') {
  const dir = mkdtempSync(join(tmpdir(), 'nightly-issue-')), script = fileURLToPath(new URL('../scripts/nightly-issue.mjs', import.meta.url));
  try {
    writeFileSync(join(dir, 'gh'), `#!${process.execPath}
const fs = require('fs'), [, path, ...rest] = process.argv.slice(2), { jobs, issues, run } = JSON.parse(fs.readFileSync(${JSON.stringify(join(dir, 'state.json'))}));
if (rest.includes('--allow-escape-sequences')) process.exit(1);
if (rest.includes('-X')) fs.appendFileSync(${JSON.stringify(join(dir, 'sent'))}, JSON.stringify([path.replace('repos/a/b/', ''), ...rest]) + '\\n');
const log = /jobs\\/(\\w+)\\/logs/.exec(path);
process.stdout.write(log ? jobs.find(j => j.id === log[1]).log : JSON.stringify(rest.includes('-X') ? { html_url: 'u' } : path.includes('/jobs?') ? { jobs } : path.includes('issues?') ? issues : run));
`);
    chmodSync(join(dir, 'gh'), 0o755);
    const sent = (jobs, issues, ...args) => {
      writeFileSync(join(dir, 'state.json'), JSON.stringify({ jobs, issues, run }));
      writeFileSync(join(dir, 'sent'), '');
      execFileSync(process.execPath, [script, ...args], { env: { ...process.env, PATH: dir + delimiter + process.env.PATH, GITHUB_REPOSITORY: 'a/b', GITHUB_RUN_ID: '7' }, stdio: 'pipe' });
      return readFileSync(join(dir, 'sent'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
    };
    const bad = [job('verify', 'failure', named), job('report', null)], good = [job('verify', 'success'), job('report', null)];
    assert.deepEqual(sent(bad, []), [], 'without --post nothing is written');
    const [opened, ...more] = sent(bad, [], '--post');
    assert.equal(opened[0], 'issues');
    assert.ok(opened.some(a => a.startsWith('body=' + marker)) && opened.includes('labels[]=bug') && !more.length);
    assert.deepEqual(sent(bad, [issue], '--post').map(a => a[0]), ['issues/5/comments']);
    assert.deepEqual(sent(good, [issue], '--post').map(a => a[0]), ['issues/5/comments', 'issues/5']);
    assert.deepEqual(sent(good, [], '--post'), []);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
console.log('[PASS] nightly issue: opened once, commented, closed by a green night');
