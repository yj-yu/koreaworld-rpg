#!/usr/bin/env node
// Pictures of the heritage kinds and old trees without starting the game: builds sites on sloping test ground and renders them on one sheet.
//   node scripts/heritage-kr/preview.mjs <kind|trees> [out.png] [--seeds 1,2,3] [--n 5] [--name text] [--close] [--night] [--slope .1]
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const bare = args.filter((a, i) => !a.startsWith('--') && !['--seeds', '--n', '--name', '--slope'].includes(args[i - 1])), [kind, out = `/tmp/preview/kr-${bare[0]}.png`] = bare;
if (!kind) throw new Error('which kind?');
const job = { kind, seeds: opt('seeds', '11,222,3333,44444,55,666').split(',').map(Number), n: +opt('n', 0), name: opt('name', '시험 유산'), close: args.includes('--close'), night: args.includes('--night'), slope: +opt('slope', .06) };

const LOCK = '/tmp/preview.lock';
for (let i = 0; ; i++) {
  try { fs.mkdirSync(LOCK); break; } catch { if (Date.now() - fs.statSync(LOCK, { throwIfNoEntry: false })?.mtimeMs > 9e4) fs.rmSync(LOCK, { recursive: true, force: true }); }
  if (i > 600) throw new Error('no turn'); await new Promise(r => setTimeout(r, 500));
}
const html = `<!doctype html><body style="margin:0"><canvas id=c width=1680 height=1050></canvas>
<script type=importmap>{"imports":{"three":"/three/build/three.module.js"}}</script><script type=module>
import * as T from 'three'; import { studio } from '/scripts/heritage-kr/studio.js';
document.title = JSON.stringify(await studio(T, c, ${JSON.stringify(job)}));
</script>`;
let browser;
try {
  browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const page = await browser.newPage({ viewport: { width: 1680, height: 1050 } });
  page.on('pageerror', x => console.error('page: ' + (x.stack || x.message))); page.on('console', m => m.type() === 'error' && console.error('page: ' + m.text()));
  await page.route('**/*', r => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname);
    if (p === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    const f = path.join(ROOT, p.startsWith('/three/') ? 'node_modules' + p : path.normalize(p));
    return f.startsWith(ROOT) && fs.existsSync(f) ? r.fulfill({ contentType: /\.m?js$/.test(f) ? 'text/javascript' : 'application/json', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://preview.local/');
  await page.waitForFunction(() => document.title.startsWith('['), null, { timeout: 60000 });
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  await page.locator('canvas').screenshot({ path: out, type: out.endsWith('.jpg') ? 'jpeg' : 'png' });
  console.log(out, 'triangles far+near:', await page.title());
} finally { await browser?.close(); fs.rmSync(LOCK, { recursive: true, force: true }); }
