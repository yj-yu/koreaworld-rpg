// A standalone browser benchmark for the village query, independent of scene FPS.
// node tests/countryside/packed-browser.mjs
import { chromium } from 'playwright';
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const chrome = '/usr/bin/google-chrome';
const browser = await chromium.launch({ executablePath: existsSync(chrome) ? chrome : undefined });
const keys = ['-1_11', '-1_12', '0_11', '0_12'];
const fixtures = keys.map(k => {
  const bytes = readFileSync('public/data/country/v_' + k + '.bin');
  return [...k.split('_').map(Number), bytes.toString('base64')];
});

async function measure(packed) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const memory = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize, backingStorageSize } = await cdp.send('Runtime.getHeapUsage');
    return { js: usedSize, buffers: backingStorageSize };
  };
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<title>Village queries</title>' });
    if (!['/village-tile.js', '/village-format.js'].includes(path)) return route.abort();
    return route.fulfill({ path: 'public/countryside' + path });
  });
  await page.goto('https://countryside.test/');
  await page.evaluate(async ({ fixtures, packed }) => {
    const { villageTile } = await import('/village-tile.js');
    const { decodeVillages } = await import('/village-format.js');
    function setup() {
      const files = fixtures.map(([gx, gz, data]) =>
        [gx, gz, Uint8Array.from(atob(data), c => c.charCodeAt(0))]);
      const start = performance.now();
      window.tiles = files.map(args => packed ? villageTile(...args) : decodeVillages(...args));
      return performance.now() - start;
    }
    function query(i) {
      const x = 900 * Math.cos(i / 80), z = 192000 + 800 * Math.sin(i / 80);
      const radius = [120, 300, 1500][i % 3];
      const hits = [];
      for (const tile of window.tiles) {
        if (packed) tile.collect(x, z, radius, hits);
        else for (const v of tile) if (Math.hypot(v.x - x, v.z - z) < radius + v.r) hits.push(v);
      }
      return hits.length;
    }
    window.exercise = () => {
      let hits = 0;
      const build = setup();
      const start = performance.now();
      for (let i = 0; i < 900; i++) hits += query(i);
      const ms = performance.now() - start;
      const resident = window.tiles.reduce((n, t) => n + (packed ? t.resident : t.length), 0);
      return { hits, build, ms, resident };
    };
    window.exercise();
    window.tiles = null;
  }, { fixtures, packed });
  const base = await memory();
  const trials = [];
  for (let i = 0; i < 7; i++) trials.push(await page.evaluate(() => window.exercise()));
  const after = await memory();
  await page.evaluate(() => { window.tiles = null; });
  const released = await memory();
  await page.close();
  const median = field => trials.map(t => t[field]).sort((a, b) => a - b)[3];
  const delta = sample => sample.js + sample.buffers - base.js - base.buffers;
  return {
    hits: median('hits'), resident: median('resident'),
    decodeMs: median('build'), queryMs: median('ms'),
    retainedBytes: delta(after), releasedDelta: delta(released)
  };
}

try {
  const eager = await measure(false);
  const packed = await measure(true);
  assert.equal(eager.hits, packed.hits);
  assert.ok(eager.hits > 0 && packed.resident <= 4 * 48);
  console.log(JSON.stringify({ version: browser.version(), keys, eager, packed }, null, 2));
} finally {
  await browser.close();
}
