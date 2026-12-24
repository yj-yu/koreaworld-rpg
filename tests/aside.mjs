// public/lib/aside.js in a real browser: a job runs in the worker, buffers move both ways, errors come back,
// and a browser whose worker cannot start gets the same answers on the page.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { aside } from '../public/lib/aside.js';

const job = `export const where = () => typeof document;
export const twice = a => ({ __give: true, value: a.map(x => x * 2), move: [] });
export const back = a => { const b = a.slice(); b[0]++; return { __give: true, value: { b, was: a.byteLength }, move: [b.buffer] }; };
export const bad = () => { throw new Error('no such roof'); };`;
// Node has no Worker of this kind: the function runs in place.
const url = 'data:text/javascript,' + encodeURIComponent(job);
assert.deepEqual([...await aside(url, 'twice', [new Float32Array([1, 2])])], [2, 4]);
await assert.rejects(aside(url, 'bad'), /no such roof/);

const chrome = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(p => p && existsSync(p));
let chromium; try { ({ chromium } = await import('playwright')); } catch {}
if (!chrome || !chromium) { console.log('[PASS] aside in node, [SKIP] aside in a browser: none here'); process.exit(0); }
const server = createServer((q, r) => {
  if (q.url === '/' || q.url === '/broken/') return r.end('<!doctype html>');
  r.setHeader('content-type', 'text/javascript');
  if (q.url === '/job.js') return r.end(job);
  if (!q.url.endsWith('.js')) return r.writeHead(404).end();
  if (q.url === '/broken/aside-worker.js') return r.end('this is not a script');
  r.end(readFileSync('public/lib/' + q.url.split('/').pop()));
}).listen(0);
const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage(), home = `http://127.0.0.1:${server.address().port}/`;
  await page.goto(home);
  const run = dir => page.evaluate(async dir => {
    const { aside } = await import(dir + 'aside.js'), a = new Float32Array([4, 5]), job = new URL('/job.js', location.href);
    const where = await aside(job, 'where'), r = await aside(job, 'back', [a], [a.buffer]).catch(e => ({ lost: e.message }));
    const bad = await aside(job, 'bad').catch(e => e.message), after = await aside(job, 'where');
    const clone = await aside(job, 'where', [() => 1]).catch(e => e.name);
    return { where, b: r.b && [...r.b], left: a.byteLength, bad, after, clone };
  }, dir);
  assert.deepEqual(await run('/'), { where: 'undefined', b: [5, 5], left: 0, bad: 'no such roof', after: 'undefined', clone: 'DataCloneError' });
  await page.goto(home + 'broken/');
  const b = await run('/broken/');
  assert.equal(b.where, 'object', 'a worker that cannot start: the page does the job');
  assert.deepEqual([b.b, b.bad, b.after], [[5, 5], 'no such roof', 'object']);
} finally { await browser.close(); server.close(); }
console.log('[PASS] aside: worker, moved buffers, errors, fallback on the page');
