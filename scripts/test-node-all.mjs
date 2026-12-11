#!/usr/bin/env node
// Runs every node test in tests/*.mjs that does not need a browser, a few at a time, and compares the failures with a saved list.
//   Browser tests (they import playwright, puppeteer or chromium) are skipped by reading their source, so a new one is skipped too.
//   Each test runs as `node tests/<name>.mjs` from the repo root in its own process group, with a time limit; its output goes to a log file.
//   After each test the git status is read again: a test (or anything it runs) that leaves the tree changed is reported, with the tests
//   that were running at the time, because the gate runs must not write repo files.
// Usage: node scripts/test-node-all.mjs [--jobs 4] [--timeout 900] [--only <substring>[,<substring>]] [--logs <dir>]
//                                       [--strict] [--update-known] [--list]
//   --jobs:         tests at a time (default 4)
//   --timeout:      seconds before a test is killed and counted as TIMEOUT (default 900)
//   --only:         run only tests whose name contains one of the substrings
//   --logs:         log folder (default .cache/test-node-all, git ignored); one <name>.log per test and summary.json
//   --strict:       exit 1 on any failure, known or not
//   --update-known: write the current failures to the known list (scripts/test-node-known.txt) and exit 0
//   --list:         print the tests that would run and the skipped browser tests, then exit
// Exit code: 1 when a test fails that is not in the known list, or the tree changed; 0 otherwise.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KNOWN = path.join(ROOT, 'scripts/test-node-known.txt');
const BROWSER = /\b(playwright|puppeteer|chromium)\b/;

const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf(name); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : def; };
const flag = name => argv.includes(name);
const JOBS = Math.max(1, Math.min(os.cpus().length, +opt('--jobs', 4) || 4));
const TIMEOUT = Math.max(1, +opt('--timeout', 900) || 900) * 1000;
const ONLY = (opt('--only', '') || '').split(',').map(s => s.trim()).filter(Boolean);
const LOGS = path.resolve(ROOT, opt('--logs', '.cache/test-node-all'));

// ── which tests ──
const all = fs.readdirSync(path.join(ROOT, 'tests')).filter(f => f.endsWith('.mjs')).sort();
const browser = all.filter(f => BROWSER.test(fs.readFileSync(path.join(ROOT, 'tests', f), 'utf8')));
const run = all.filter(f => !browser.includes(f)).map(f => f.replace(/\.mjs$/, '')).filter(n => !ONLY.length || ONLY.some(s => n.includes(s)));

// Known list: one test name per line; text after # is a note (why it fails, who knows about it).
const readKnown = () => {
  if (!fs.existsSync(KNOWN)) return new Map();
  const m = new Map();
  for (const line of fs.readFileSync(KNOWN, 'utf8').split('\n')) {
    const [name, ...note] = line.split('#'), n = name.trim();
    if (n) m.set(n.replace(/\.mjs$/, ''), note.join('#').trim());
  }
  return m;
};

if (flag('--list')) {
  console.log(`${run.length} node tests:\n  ${run.join('\n  ')}\nskipped (browser): ${browser.join(', ') || 'none'}`);
  process.exit(0);
}

if (!run.length) { console.error(`no node test matches --only ${ONLY.join(',')}`); process.exit(1); }

// ── git status, to catch a test that writes repo files ──
const gitStatus = () => {
  try { return new Set(execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(Boolean)); }
  catch { return null; } // not a git checkout: no tree check
};
const base = gitStatus();
const changed = []; // { paths, suspects }
let seen = new Set(base || []);
const checkTree = suspects => {
  if (!base) return;
  const now = gitStatus(), fresh = [...now].filter(l => !seen.has(l) && !(l.startsWith('?? ') && l.slice(3).startsWith(path.relative(ROOT, LOGS))));
  if (fresh.length) changed.push({ paths: fresh, suspects: [...suspects] });
  seen = now;
};

// ── run ──
fs.mkdirSync(LOGS, { recursive: true });
const firstError = text => {
  const lines = text.split('\n').filter(l => !/^\s+at /.test(l));
  return (lines.find(l => /AssertionError|Error:|\[FAIL\]|FAIL\b/.test(l)) || lines.filter(Boolean).pop() || '').trim().slice(0, 160);
};
const shown = p => { const r = path.relative(ROOT, p); return r.startsWith('..') ? p : r; }; // logs outside the repo: absolute path
const results = [];
const running = new Set();
const t0 = Date.now();
const one = name => new Promise(resolve => {
  const logPath = path.join(LOGS, name + '.log'), out = fs.openSync(logPath, 'w'), start = Date.now();
  const child = spawn(process.execPath, [path.join('tests', name + '.mjs')], { cwd: ROOT, stdio: ['ignore', out, out], detached: true, env: { ...process.env, CI: process.env.CI || '1' } });
  running.add(name);
  let timedOut = false;
  const kill = sig => { try { process.kill(-child.pid, sig); } catch {} };
  const timer = setTimeout(() => { timedOut = true; kill('SIGTERM'); setTimeout(() => kill('SIGKILL'), 5000).unref(); }, TIMEOUT);
  const done = code => {
    clearTimeout(timer); fs.closeSync(out); kill('SIGKILL'); // children left behind by a test (servers, workers) go with its group
    const sec = (Date.now() - start) / 1000, status = timedOut ? 'TIMEOUT' : code === 0 ? 'PASS' : 'FAIL';
    const r = { name, status, code, sec: +sec.toFixed(1), log: logPath, error: status === 'PASS' ? '' : timedOut ? `killed after ${TIMEOUT / 1000} s` : firstError(fs.readFileSync(logPath, 'utf8')) };
    results.push(r);
    checkTree(running); running.delete(name);
    process.stdout.write(`${String(results.length).padStart(3)}/${run.length} ${status.padEnd(7)} ${r.sec.toFixed(1).padStart(6)} s  ${name}\n`);
    resolve(r);
  };
  child.on('exit', code => done(code));
  child.on('error', () => done(-1));
});
const queue = [...run];
await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => { while (queue.length) await one(queue.shift()); }));

// ── table and diff against the known list ──
const known = readKnown(), failed = results.filter(r => r.status !== 'PASS');
const fresh = failed.filter(r => !known.has(r.name)), still = failed.filter(r => known.has(r.name));
const fixed = [...known.keys()].filter(n => results.some(r => r.name === n && r.status === 'PASS'));
const unknownKnown = [...known.keys()].filter(n => !results.some(r => r.name === n) && (!ONLY.length || ONLY.some(s => n.includes(s))) && !browser.includes(n + '.mjs'));
const w = Math.max(4, ...results.map(r => r.name.length));
results.sort((a, b) => a.name.localeCompare(b.name));
console.log(`\n${'test'.padEnd(w)}  result   time s  known  first error line`);
console.log(`${'-'.repeat(w)}  -------  ------  -----  ----------------`);
for (const r of results) console.log(`${r.name.padEnd(w)}  ${r.status.padEnd(7)}  ${r.sec.toFixed(1).padStart(6)}  ${known.has(r.name) ? 'yes  ' : '     '}  ${r.error}`);
const pass = results.length - failed.length;
console.log(`\n${pass} passed, ${failed.length} failed (${still.length} known, ${fresh.length} new) of ${results.length} in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${JOBS} at a time; skipped (browser): ${browser.join(', ') || 'none'}`);
if (fresh.length) console.log(`NEW failures (not in scripts/test-node-known.txt):\n  ${fresh.map(r => `${r.name}: ${r.error}  (log ${shown(r.log)})`).join('\n  ')}`);
if (fixed.length) console.log(`Now passing, can leave the known list: ${fixed.join(', ')}`);
if (unknownKnown.length) console.log(`In the known list but not a node test here: ${unknownKnown.join(', ')}`);
if (changed.length) {
  console.log('TREE CHANGED while testing (tests must not write repo files):');
  for (const c of changed) console.log(`  ${c.paths.length} path(s), e.g. ${c.paths.slice(0, 3).join(', ')}; tests running then: ${c.suspects.join(', ')}`);
}
fs.writeFileSync(path.join(LOGS, 'summary.json'), JSON.stringify({ when: new Date().toISOString(), jobs: JOBS, timeoutS: TIMEOUT / 1000, skipped: browser, results, newFailures: fresh.map(r => r.name), fixed, treeChanged: changed }, null, 1));

if (flag('--update-known')) {
  const keep = new Map(known); // keep notes for tests that still fail; drop the ones that pass; add the new ones with an empty note
  for (const n of fixed) keep.delete(n);
  for (const r of fresh) keep.set(r.name, '');
  const head = '# Known failing node tests for scripts/test-node-all.mjs: one name per line, text after # is a note (why, since when).\n# Rewritten by `node scripts/test-node-all.mjs --update-known`; notes of tests that still fail are kept.\n';
  fs.writeFileSync(KNOWN, head + [...keep.keys()].sort().map(n => keep.get(n) ? `${n}  # ${keep.get(n)}` : n).join('\n') + (keep.size ? '\n' : ''));
  console.log(`wrote ${path.relative(ROOT, KNOWN)} (${keep.size} known failures)`);
  process.exit(0);
}
process.exit(fresh.length || changed.length || (flag('--strict') && failed.length) ? 1 : 0);
