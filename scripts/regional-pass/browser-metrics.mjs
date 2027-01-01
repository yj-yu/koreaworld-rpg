import assert from 'node:assert/strict';

const round = x => Number(x.toFixed(4));
const mib = bytes => round(bytes / 1048576);
function percentiles(values) {
  const sorted = values.toSorted((a,b) => a-b);
  const at = p => round(sorted[Math.ceil(sorted.length * p) - 1]);
  return { n: sorted.length, median: at(0.5), p95: at(0.95), max: at(1) };
}

async function measureTour(page) {
  const times = await page.evaluate(() => {
    const city = passTest.city;
    const samples = [];
    for (let i=0;i<70;i++) {
      const start = performance.now();
      for (let j=0;j<10000;j++) city.checkTour(88000+j,-46000+i,1770000000000+j*500);
      if (i>=10) samples.push((performance.now()-start)*1000/10000);
    }
    return samples;
  });
  return percentiles(times);
}

// This times synchronous handlers including a layout read. Excludes Playwright,
// networking and display compositor time. Use as a trend, never as device latency.
async function measureSearch(page) {
  const data = await page.evaluate(async () => {
    const d = document.querySelector('dialog[open]');
    const field = d.querySelector('input[type=search]');
    const queries = ['옥과','okgwa','ㄱㅅㄱ','전남','market','no such route','','jeju','gangwon',''];
    const times = [];
    let peak = 0, maxCards = 0, maxNodes = 0;
    for (let i=0;i<70;i++) {
      if (i%5===0) await new Promise(resolve => requestAnimationFrame(resolve));
      field.value = queries[i%queries.length];
      const event = new Event('input', {bubbles:true});
      const t = performance.now();
      field.dispatchEvent(event);
      void d.scrollHeight;
      if (i>=10) times.push(performance.now()-t);
      peak = Math.max(peak, performance.memory.usedJSHeapSize);
      maxCards = Math.max(maxCards, d.querySelectorAll('[data-route]').length);
      maxNodes = Math.max(maxNodes, d.querySelectorAll('*').length);
    }
    return { times, peak, maxCards, maxNodes };
  });
  assert.equal(data.maxCards, 6, 'search rendered too many cards');
  assert.ok(Number.isFinite(data.peak) && data.peak > 0, 'Chromium heap sampling unavailable');
  return data;
}

export function measurements(ui) {
  const { page, heap, initial, blank, initMs, language, width } = ui;
  const values = {
    language, width, initMs:round(initMs),
    discoveryRetainedMiB:mib(initial-blank),
  };
  return {
    async idle() {
      values.idleBatchUs = await measureTour(page);
      assert.equal(ui.net.bytes(), 0);
    },
    async expanded() {
      values.marketBytes = ui.net.bytes();
      values.openDeltaMiB = mib(await heap(true)-initial);
      const result = await measureSearch(page);
      values.searchLayoutMs = percentiles(result.times);
      values.sampledSearchPeakDeltaMiB = mib(result.peak-initial);
      values.maxCards = result.maxCards;
      values.maxDialogElements = result.maxNodes;
    },
    async active() {
      const before = (await ui.saved()).passTrip;
      assert.equal(before.index, 1);
      values.activeBatchUs = await measureTour(page);
      assert.deepEqual((await ui.saved()).passTrip,before);
      values.activeDeltaMiB = mib(await heap(true)-initial);
    },
    async closed() {
      await ui.closed();
      assert.equal(await page.locator('[data-route]').count(),0);
      values.closedDeltaMiB = mib(await heap(true)-initial);
      return values;
    },
  };
}
