// Run from the game checkout: node tests/regional/regional-mobile-bench.mjs
// Chromium, 360 x 740, optional CPU slowdown. Network timings are loopback,
// compressed bytes exclude headers and no whole-game performance is inferred.
import { launchRegionalBrowser } from './browser.mjs';
import assert from 'node:assert/strict';
import { fixture, install } from './mobile-fixture.mjs';
const rate = Number(process.env.CPU_RATE || 1);
const rounds = 15;
const cancellations = 10;
const source = await fixture();
const browser = await launchRegionalBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  async function heap() {
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    return usedSize;
  }
  await page.goto(source.url);
  await page.evaluate(install, source.srch);
  await page.waitForTimeout(350);
  assert.equal(source.assets.length, 0);
  const before = await heap();
  const cold = await page.evaluate(() => window.bench.run());
  const coldAssets = source.assets.slice();
  const ready = await heap();
  assert.ok(cold.leaves > 0 && cold.leaves <= 3);
  const warm = [];
  for (let i = 0; i < rounds; i++) {
    const result = await page.evaluate(() => window.bench.run());
    assert.equal(result.leaves, cold.leaves);
    assert.equal(result.decoded, cold.decoded);
    warm.push(result.school);
  }
  warm.sort((a, b) => a - b);
  const afterWarm = await heap();
  const warmRequests = source.assets.length - coldAssets.length;
  for (let i = 0; i < cancellations; i++) await page.evaluate(() => window.bench.cancel());
  const afterCancel = await heap();
  const again = await page.evaluate(() => window.bench.run());
  assert.equal(again.leaves, cold.leaves);
  const state = () => page.evaluate(() => ({ ...window.bench.metrics }));
  const closed = await state();
  assert.equal(closed.aborted, cancellations);
  assert.equal(closed.visits, 0);
  const http = source.assets.length;
  await page.waitForTimeout(600);
  assert.deepEqual(await state(), closed);
  assert.equal(source.assets.length, http);
  const final = await heap();
  assert.deepEqual(errors, []);
  const size = key => coldAssets.reduce((sum, item) => sum + item[key], 0);
  console.log(JSON.stringify({
    chromium: browser.version(), viewport: '360x740', cpuRate: rate,
    cold, coldHTTP: { requests: coldAssets.length, gzip: size('gzip'), decoded: size('decoded') },
    warm: { rounds, httpRequests: warmRequests, medianMs: warm[7], p90Ms: warm[13] },
    cancellations: closed.aborted, idleRequests: 0,
    heapBytesAfterGC: { before, ready, afterWarm, afterCancel, final, firstLoad: ready - before, retainedSinceReady: final - ready }
  }, null, 2));
} finally {
  await browser.close();
  source.close();
}
