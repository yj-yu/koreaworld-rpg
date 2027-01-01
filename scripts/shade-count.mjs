// Which materials shade pixels that end up covered, at one place: how much of the picture each material shades in the
// game's own draw order, and how much of that stays visible. Any GPU gives the same count (scripts/lib/shade-count.mjs
// says what the count leaves out), so this finds the draw order worth timing; the timing itself needs a real GPU.
//
//   npm run build && node scripts/shade-count.mjs
//   node scripts/shade-count.mjs --place myeongdong --rows 12
//   node scripts/shade-count.mjs --order "gangnam-blocks=0"      (try a draw order by object name, the game untouched)
// Options: --place gangnam|myeongdong|station|yeouido|hangang|gwanak|highway, --quality high, --size 1920x1080,
//          --rows 20, --order "name=order,...", --json file
import { existsSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { locations, openScene } from './lib/render-probe.mjs';
import { applyOrder, parseOrder, report, shadeCount, summarize } from './lib/shade-count.mjs';

const text = { type: 'string' };
const { values: args } = parseArgs({ options: { place: text, quality: text, size: text, rows: text, order: text, json: text } });
const place = args.place || 'gangnam', quality = args.quality || 'high', rows = Number(args.rows || 20);
const size = (args.size || '1920x1080').split('x').map(Number), orders = parseOrder(args.order);
if (!locations[place] || size.length !== 2 || !size.every(n => n > 0) || !(rows > 0))
  throw Error('Expected --place ' + Object.keys(locations).join('|') + ' --size WIDTHxHEIGHT --rows N');
if (!existsSync('dist/index.html')) throw Error('Run npm run build first');

const server = await preview({ configFile: false, logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://**/*', route => route.abort());
  await page.addInitScript(q => { localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ q })); }, quality);
  const [lat, lon] = locations[place];
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + `/?server=off&lang=ko&season=summer&touch=0&lat=${lat}&lon=${lon}`, { waitUntil: 'domcontentloaded' });
  await page.click('#start', { timeout: 120000 });
  await page.waitForFunction(() => window.__game?.worldFrames > 10 && getComputedStyle(document.querySelector('#loading')).display === 'none', null, { timeout: 120000 });
  if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
  // The count is the same on a software GPU, so that one is let through.
  const info = await page.evaluate(openScene, { quality, location: locations[place], size, emulator: true });
  await page.waitForTimeout(8000); // models and street detail that arrive after the first picture
  if (orders.length) await page.evaluate(`(${applyOrder})(window.__game.scene, ${JSON.stringify(orders)})`);
  const count = await page.evaluate(shadeCount);
  if (errors.length) throw Error(errors.slice(0, 3).join('\n'));
  const summary = summarize(count);
  console.log(`${place} ${count.size.join('x')} ${quality}, ${info.gpu}${orders.length ? ', order ' + args.order : ''}`);
  for (const line of report(summary, rows)) console.log(line);
  if (args.json) writeFileSync(args.json, JSON.stringify({ place, quality, size: count.size, gpu: info.gpu, order: args.order || '', ...summary }));
} finally {
  await browser?.close();
  await server.close();
}
