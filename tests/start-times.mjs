// Step times of the start (public/app-ext/start-times.js, ?times=1). No browser. node tests/start-times.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { steps, watch } from '../public/app-ext/start-times.js';

let t = 0; const on = new Set();
const w = watch([['a', () => on.has('a')], ['b', () => on.has('b')], ['c', () => { throw Error('not there yet'); }]], () => t);
t = 100; w.frame(); assert.equal(w.look(), false);
t = 900; w.frame(); on.add('b'); w.look(); // steps may end in another order
t = 950; w.frame(); on.add('a'); w.look();
assert.deepEqual(w.rows.map(r => [r.at, r.gap]), [[950, 50], [900, 800], [0, 0]]);
assert.ok(steps.length > 5 && steps.every(([, done]) => { try { return !done(); } catch { return true; } }), 'a step counts as done on an empty page');

const main = readFileSync('src/main.js', 'utf8'), page = readFileSync('index.html', 'utf8');
assert.match(main, /made: k => !!R\[k\]/);
assert.match(page, /\[\?&\]times=1\\b\/\.test\(location\.search\)\) import\(new URL\('app-ext\/start-times\.js'/, 'players without ?times=1 must not download it');
console.log('[PASS] the start shows how long each step takes, only when asked');
