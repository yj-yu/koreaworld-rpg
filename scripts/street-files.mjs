#!/usr/bin/env node
// Writes public/app-ext/street-files.js: what the game asks for between the start button and the first minute in the street, wherever
// one starts. public/app-ext/first-files.js fetches these side by side. Without the list each module waited for the one before it.
// A file that is on no list still loads, only later. Run it again after larger changes of the street:
//   npm run build && npx vite preview --port 4173 & node scripts/street-files.mjs http://127.0.0.1:4173/
import fs from 'node:fs';
import { chromium } from 'playwright';

const base = process.argv[2] || 'http://127.0.0.1:4173/', out = new URL('../public/app-ext/street-files.js', import.meta.url);
const SPOTS = ['lat=37.4812&lon=126.9527', 'lat=37.5563&lon=126.9236', 'lat=37.4979&lon=127.0276', 'lat=35.1577&lon=129.0592'];
// Sounds wait for a calm moment, tiles and clothes depend on the place and the people, and the page itself is there already.
const SKIP = /^(?:sfx|chunks|people-packs|assets|i18n|population-v1|news|vendor)\/|^data\/(?:news|gov)\/|(?:^|\/)index\.html$|^$|[_/](?:-?\d+)_(?:-?\d+)\.\w+$|^models\/(?:traffic-near|fleet-light)\//, BIG = 5e5; // the big sheets depend on the quality and are asked for early anyway

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const count = new Map();
async function visit(spot) {
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 }, serviceWorkers: 'block', ignoreHTTPSErrors: true })).newPage(), seen = new Set();
  // Only the files matter here: without drawing it takes a minute instead of ten.
  await page.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer', 'generateMipmap']) WebGL2RenderingContext.prototype[k] = () => {}; });
  page.on('response', r => { const u = decodeURI(r.url().split('?')[0]); if (r.ok() && u.startsWith(base)) seen.add(u.slice(base.length)); });
  await page.goto(base + '?' + spot);
  await page.waitForFunction(() => { const b = document.getElementById('start'); return b && b.style.display === 'block'; }, null, { timeout: 12e4 });
  const before = new Set(seen);
  await page.evaluate(() => document.getElementById('start').click());
  await page.waitForFunction(() => document.getElementById('loading').style.display === 'none', null, { timeout: 24e4 });
  await page.waitForTimeout(8000);
  for (const f of seen) if (!before.has(f) && !SKIP.test(f)) count.set(f, (count.get(f) || 0) + 1);
  await page.context().close();
}
for (let i = 0; i < SPOTS.length; i += 2) await Promise.all(SPOTS.slice(i, i + 2).map(visit));
await browser.close();

const size = f => fs.statSync(new URL('../public/' + f, import.meta.url), { throwIfNoEntry: false })?.size ?? BIG;
const list = [...count].filter(([f, n]) => n > SPOTS.length / 2 && size(f) < BIG).map(([f]) => f).sort();
// Modules first: they ask for the tables themselves, should those not be there yet.
const text = [...list.filter(f => f.endsWith('.js')), ...list.filter(f => !f.endsWith('.js'))];
fs.writeFileSync(out, '// Made by scripts/street-files.mjs: the files of the street, for first-files.js.\nexport const files = `\n' + text.join('\n') + '\n`.trim().split(\'\\n\');\n');
console.log(text.length + ' files, ' + (text.reduce((n, f) => n + size(f), 0) / 1e6).toFixed(1) + ' MB before compression');
