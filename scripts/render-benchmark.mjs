// Local hardware only. npm run build && npm run bench:render -- --out /tmp/koop-render
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { trackStorage } from './lib/gl-storage.mjs';
import { summarize, gpuTimer } from './lib/render-samples.mjs';
import { locations, makePanel, measure, openScene } from './lib/render-probe.mjs';

const { values: args } = parseArgs({ options: {
  out: { type: 'string' }, suite: { type: 'string', default: 'all' }, rounds: { type: 'string', default: '2' },
  seconds: { type: 'string', default: '6' }, quality: { type: 'string', default: 'high' },
  smoke: { type: 'boolean' }, pictures: { type: 'boolean' }, stress: { type: 'boolean' }
} });
const { suite, quality, smoke } = args, seconds = smoke ? 1 : Number(args.seconds), rounds = smoke ? 1 : Number(args.rounds);
const out = args.out || join('out/render-benchmark', String(Date.now()));
if (!['all', 'live', 'triangles', 'effects'].includes(suite) || !['high', 'cinematic'].includes(quality) ||
    !Number.isInteger(rounds) || rounds < 1 || !(seconds >= 1 && seconds <= 600))
  throw Error('Expected --suite all|live|triangles|effects --quality high|cinematic --rounds N --seconds 1..600');
if (!existsSync('dist/index.html')) throw Error('Run npm run build first');
if (existsSync(join(out, 'runs.json'))) throw Error('Choose an empty output directory');
mkdirSync(out, { recursive: true });
const size = [1920, 1080];
// The original 0.5M to 8M sweep and a stress range for fast GPUs. Values are subdivisions per tile.
const grid = [
  [50, 50], [100, 50], [100, 100], [150, 100], [200, 100], [250, 100], [250, 120], [250, 160],
  [300, 200], [320, 250], [400, 250], [400, 300], [400, 400], [600, 400], [640, 500], [800, 600]
];
const basic = 'MeshBasicMaterial', standard = 'MeshStandardMaterial';
const cases = [];
const wants = name => suite === name || suite === 'all';
if (wants('triangles')) {
  const steps = smoke ? [grid[0], grid[7]] : args.stress ? grid : grid.slice(0, 8);
  for (const city of [false, true]) {
    if (city) cases.push({ name: 'city', city });
    for (const segments of steps)
      cases.push({ name: (city ? 'city+' : 'grid-') + segments[0] * segments[1] * 200, city, segments, material: standard });
  }
}
if (wants('effects')) {
  for (const height of [720, 1080, 1440]) cases.push({ name: 'city-' + height, height, city: true });
  for (const material of [basic, 'MeshLambertMaterial', standard])
    cases.push({ name: material, material, segments: grid[1], city: true });
  for (const flat of [['road'], ['wall'], ['road', 'wall']])
    cases.push({ name: 'flat-' + flat.join('-'), flat, city: true });
  // Forcing an update invalidates the kept maps. Do it last and re-settle before another pass.
  for (const shadow of ['off', 'cached', 'redraw']) cases.push({ name: 'shadow-' + shadow, shadow, city: true });
}
const report = { commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  date: new Date().toISOString(), size, quality, seconds, rounds, smoke: !!smoke, stress: !!args.stress, suite, locations, runs: [] };
function save() {
  writeFileSync(join(out, 'runs.json'), JSON.stringify(report));
  const rows = report.runs.map(run => run.summary);
  const csv = [Object.keys(rows[0]), ...rows.map(row => Object.values(row))].map(row => row.join(','));
  writeFileSync(join(out, 'summary.csv'), csv.join('\n') + '\n');
}
const server = await preview({ configFile: false, logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', args: process.platform === 'darwin' ? ['--use-angle=metal'] : [] });
  report.chrome = browser.version();
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (/Shader Error|INVALID_(OPERATION|ENUM|VALUE)|CONTEXT_LOST/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.route('https://**/*', route => route.abort());
  await page.addInitScript(trackStorage);
  await page.addInitScript({ content: 'window.createTimer = ' + gpuTimer + ';window.makePanel = ' + makePanel });
  await page.addInitScript(q => {
    localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ q }));
    Math.random = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(42);
  }, quality);
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/?server=off&lang=ko&season=summer&touch=0&lat=37.4985&lon=127.0274', { waitUntil: 'domcontentloaded' });
  await page.click('#start', { timeout: 120000 });
  await page.waitForFunction(() => window.__game?.worldFrames > 10 && getComputedStyle(document.querySelector('#loading')).display === 'none', null, { timeout: 120000 });
  if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
  async function prepare(name) {
    const info = await page.evaluate(openScene, { quality, location: locations[name], size });
    report.gpu = info.gpu;
    console.log(name, info.gpu, info.quality, 'timer', info.timer, 'shot', JSON.stringify(info.shot));
    return info.shot;
  }
  async function run(spec, shot, round) {
    const picture = args.pictures && spec.live && round === 1;
    const { preview, ...sample } = await page.evaluate(measure, { spec, quality, seconds, warm: smoke ? .6 : 1.5, size, picture });
    if (preview) writeFileSync(join(out, spec.name + '.jpg'), Buffer.from(preview, 'base64'));
    if (errors.length) throw Error(errors.slice(0, 3).join('\n'));
    const { frames, width, height, buffers, textures } = sample;
    const stats = summarize(frames);
    const summary = { name: spec.name, round, width, height, ...stats, storageMiB: (buffers + textures) / 1048576 };
    for (const k of Object.keys(summary)) if (typeof summary[k] === 'number') summary[k] = +summary[k].toFixed(3);
    report.runs.push({ spec, shot, summary, ...sample });
    save();
    console.log(round, spec.name, summary.triangles, 'tris', summary.fps, 'fps', summary.cpu50, 'CPU ms', summary.gpu50, 'GPU ms', stats.gpuSamples + '/' + stats.frames);
  }
  if (cases.length) {
    let shot;
    for (let n = 1; n <= rounds; n++) {
      if (!shot || wants('effects')) shot = await prepare('gangnam');
      const order = cases.filter(c => c.shadow !== 'redraw');
      if (n % 2 === 0) order.reverse();
      for (const spec of [...order, ...cases.filter(c => c.shadow === 'redraw')]) await run(spec, shot, n);
    }
  }
  if (wants('live')) for (let n = 1; n <= rounds; n++)
    for (const live of smoke ? ['gangnam', 'highway'] : Object.keys(locations))
      await run({ name: 'live-' + live, live }, await prepare(live), n);
  console.log('Saved', out);
} finally {
  await browser?.close();
  await server.close();
}
