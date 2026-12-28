// Run from the checkout with node tests/regional/regional-interactions.mjs.
// The loopback fixture uses real regional pages and the production search manager.
import assert from 'node:assert/strict';
import { launchRegionalBrowser } from './browser.mjs';
import { fixture, install } from './mobile-fixture.mjs';
import { MAX_STOPS } from '../../public/app-ext/regional/access/plan.js';
import { MAX_PAGES } from '../../public/app-ext/regional/indexing.js';

const browser = await launchRegionalBrowser();
let source;
try {
  source = await fixture();
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(source.url);
  await page.evaluate(install, source.srch);

  // Open the museum through the directory while the player is on a different
  // island. Match labels instead of baking province and district IDs into tests.
  const directory = await page.evaluate(async () => {
    const { manager, click } = window.bench;
    manager.openModal('');
    for (const key of ['menu', 'district:open']) await click(key);
    const pick = async text => {
      const button = [...document.querySelectorAll('#sw-list [data-region]')].find(b => b.textContent.includes(text));
      if (!button) throw Error('Missing directory entry ' + text);
      await click(button.dataset.region);
    };
    for (const text of ['경북', '울릉군', '박물관']) await pick(text);
    const items = [...document.querySelectorAll('#sw-list [data-i]')];
    const museum = items.find(b => b.textContent.includes('독도박물관'));
    if (!museum) throw Error('Missing island museum');
    const back = document.querySelector('#sw-list [data-region^="district:"]').dataset.region;
    return { back, anchor: museum.dataset.i, rows: items.map(b => b.textContent) };
  });

  // Grow to the stop limit twice and unwind every addition. A repeated
  // radius edit or undo must operate on the bounded in-memory selection.
  const result = await page.evaluate(async ({ anchor, maxStops, maxPages }) => {
    const { click, metrics } = window.bench;
    const rows = () => Array.from(document.querySelectorAll('#sw-list [data-i]'), b => b.textContent);
    const control = key => document.querySelector('#sw-list [data-region="access:' + key + '"]');
    const act = key => click('access:' + key);
    const local = async key => {
      const n = metrics.fetches;
      await act(key);
      if (metrics.fetches !== n) throw Error('Unexpected fetch during ' + key);
    };
    await local('choose');
    await local('start:' + anchor);
    const start = rows();
    let additions = 0;
    for (let round = 0; round < 2; round++) {
      const history = [];
      for (let i = 1; i < maxStops; i++) {
        history.push(rows());
        await local('types');
        const before = metrics.leaves;
        await act('find:bus');
        if (metrics.leaves - before > maxPages) throw Error('Page budget exceeded');
        for (const radius of [10000, 2000, 30000]) {
          const key = 'radius:' + radius;
          await local(key);
          if (control(key)?.getAttribute('aria-pressed') !== 'true') throw Error('Wrong radius');
        }
        await local('add:0');
        if (rows().length !== i + 1) throw Error('Wrong stop count after add');
        if (!rows().at(-1).includes('울릉군')) throw Error('Candidate came from the player location');
        additions++;
      }
      if (control('types')) throw Error('Stop limit was not enforced');
      while (history.length) {
        await local('undo');
        if (JSON.stringify(rows()) !== JSON.stringify(history.pop())) throw Error('Undo changed a retained stop');
      }
      if (control('undo')) throw Error('Undo offered for a single stop');
    }
    await local('results');
    return { start, restored: rows(), additions };
  }, { anchor: directory.anchor, maxStops: MAX_STOPS, maxPages: MAX_PAGES });
  assert.match(result.start[0], /독도박물관/);
  assert.equal(result.additions, 2 * (MAX_STOPS - 1));
  assert.deepEqual(result.restored, directory.rows);

  // Go up one directory level after leaving the planner. Delay a real
  // response body past a close/reopen. Fetch may already have completed
  // when the user changes screens, so cancelling transport alone is insufficient.
  const stale = await page.evaluate(async back => {
    const { manager, click } = window.bench;
    await click(back);
    const list = document.querySelector('#sw-list');
    const key = list.querySelector('[data-region$=":museum"]').dataset.region;
    const fetch = window.fetch;
    let release, started, requestSignal;
    const ready = new Promise(resolve => { started = resolve; });
    const gate = new Promise(resolve => { release = resolve; });
    window.fetch = async (url, options) => {
      const response = await fetch(url, options);
      if (!requestSignal && String(url).includes('regional-pages')) {
        requestSignal = options.signal;
        // The bounded decoder consumes the body one chunk at a time.
        const reader = response.body.getReader();
        const read = reader.read.bind(reader);
        response.body.getReader = () => reader;
        reader.read = async () => {
          const chunk = await read();
          started();
          await gate;
          return chunk;
        };
      }
      return response;
    };
    const pending = click(key);
    try {
      await Promise.race([ready, pending.then(() => { throw Error('No delayed response'); })]);
      manager.close();
      const cleared = !list.childElementCount;
      manager.openModal('');
      await click('menu');
      await click('school');
      const current = list.innerHTML;
      release();
      await pending;
      return { cleared, aborted: requestSignal.aborted, unchanged: current === list.innerHTML,
        first: list.querySelector('[data-i="0"]')?.textContent };
    } finally {
      release();
      window.fetch = fetch;
    }
  }, directory.back);
  assert.ok(stale.cleared && stale.aborted && stale.unchanged);
  assert.match(stale.first, /홍도분교장/);

  // Exercise the actual touch controls, including the return from nearby.
  await page.evaluate(async () => {
    const { manager, click } = window.bench;
    manager.close();
    manager.openModal('');
    document.querySelector('#sw-inp').value = '신안군 섬';
    await click('menu');
    await click('names');
  });
  const results = page.locator('#sw-list [data-i]');
  const firstPage = await results.allTextContents();
  assert.equal(firstPage.length, 14);
  await page.locator('[data-region="scope:0:next"]').tap();
  await page.locator('[data-region="scope:0:prev"]').waitFor();
  assert.notDeepEqual(await results.allTextContents(), firstPage);
  await page.evaluate(async () => {
    await window.bench.click('access:choose');
    await window.bench.click('access:back');
  });
  const prev = page.locator('[data-region="scope:0:prev"]');
  await prev.tap();
  await page.locator('#sw-list nav').getByText('1-14/').waitFor();
  assert.deepEqual(await results.allTextContents(), firstPage);

  // A picker must receive only the confirmed row. No click during planning,
  // keyboard navigation or stale response may commit a teleport.
  await page.evaluate(async () => {
    const { manager, click } = window.bench;
    manager.close();
    window.selection = [];
    manager.openModal('', entry => window.selection.push(entry));
    for (const key of ['menu', 'school', 'access:choose', 'access:start:0']) await click(key);
  });
  const input = page.locator('#sw-inp');
  await input.press('ArrowUp');
  await input.press('ArrowDown');
  assert.equal(await page.evaluate(() => window.selection.length), 0);
  await input.press('Enter');
  const selected = await page.evaluate(() => ({
    selection: window.selection, open: window.bench.manager.open, visits: window.bench.metrics.visits
  }));
  assert.equal(selected.selection.length, 1);
  assert.match(selected.selection[0].label, /홍도분교장/);
  assert.equal(selected.open, false);
  assert.equal(selected.visits, 0);
  assert.deepEqual(errors, []);
  console.log('Regional directory, ' + result.additions + ' additions and undos, late reply and keyboard picker passed');
} finally {
  await browser.close();
  source?.close();
}
