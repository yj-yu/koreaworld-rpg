// node scripts/bench-country-plans.mjs [baseline-git-ref]
// Isolate the two rural planners in Chromium. No terrain, renderer or network.
// Hold four decoded tiles during travel. Measure again once no tile is live.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root));
const base = process.argv[2];
const originals = new Map();
if (base) {
  if (!/^[\w/.~-]+$/.test(base) || base.startsWith('-')) throw Error('Expected a Git revision');
  for (const theme of ['village', 'yard']) {
    const path = 'public/countryside/' + theme + '/index.js';
    originals.set(path, execFileSync('git', ['show', base + ':' + path], { cwd: root }));
  }
}

async function sample(browser, before) {
  const page = await browser.newPage({ isMobile: true, viewport: { width: 390, height: 844 } });
  await page.route('**/*', route => {
    const url = new URL(route.request().url()), file = url.pathname.slice(1);
    if (url.origin !== 'http://offline.test') return route.abort();
    if (!file) return route.fulfill({ contentType: 'text/html', body: '<title>Rural plans</title>' });
    if (!file.startsWith('public/')) return route.abort();
    const body = (before && originals.get(file)) || read(file);
    return route.fulfill({ body, contentType: file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
  });
  const cdp = await page.context().newCDPSession(page);
  const bytes = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const usage = await cdp.send('Runtime.getHeapUsage');
    return usage.usedSize + usage.backingStorageSize;
  };
  try {
    await page.goto('http://offline.test/');
    await page.evaluate(async () => {
      const folder = '/public/data/country/';
      const index = await (await fetch(folder + 'index.json')).json();
      const towns = index.towns.map(s => {
        const [sido, county, town] = s.split('|');
        return { sido, county, town };
      });
      const [village, yard, { decodeVillages }] = await Promise.all([
        import('/public/countryside/village/index.js'),
        import('/public/countryside/yard/index.js'),
        import('/public/countryside/village-format.js'),
      ]);
      const inputs = await Promise.all(index.tiles.filter((_, i) => i % 10 === 0).map(async key => {
        const data = await (await fetch(folder + 'v_' + key + '.bin')).arrayBuffer();
        return [...key.split('_').map(Number), new Uint8Array(data)];
      }));
      const live = [];
      globalThis.travel = () => {
        let count = 0, sites = 0, things = 0, current;
        const env = { day: 257, hour: 12, villages: { near: () => [current], town: v => towns[v.town] } };
        const start = performance.now();
        for (const args of inputs) {
          const batch = decodeVillages(...args);
          live.push(batch);
          if (live.length > 4) live.shift();
          for (const v of batch.slice(0, 16)) {
            current = v;
            count++;
            for (const { x, z } of [v.gate, v]) {
              sites += village.sites(null, x, z, village.R + 40, env).length;
              const list = yard.sites(null, x, z, yard.R + 40, env);
              sites += list.length;
              for (const site of list) things += site.things.length;
            }
          }
        }
        return { count, sites, things, ms: performance.now() - start };
      };
      globalThis.leave = () => {
        live.length = 0;
        village.away?.();
        yard.away?.();
      };
    });
    const start = await bytes();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const stats = await page.evaluate(() => globalThis.travel());
    const travelling = (await bytes()) - start;
    await page.evaluate(() => globalThis.leave());
    const returned = (await bytes()) - start;
    return { ...stats, travelling, returned };
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch({ headless: true });
try {
  let expected;
  for (const before of base ? [true, false, false, true] : [false]) {
    const result = await sample(browser, before);
    const { count, sites, things } = result;
    expected ||= { count, sites, things };
    assert.deepEqual({ count, sites, things }, expected);
    console.log(before ? 'base' : 'working', JSON.stringify(result));
  }
} finally {
  await browser.close();
}
