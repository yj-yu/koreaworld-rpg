import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const origin = 'http://regional-pass.test';
export const market = '/data/regional-pass/market-circuits.json';
const fixed = '2027-01-30T15:01:00Z'; // 31 January in Korea, 30 January in the browser.

// Use the actual public assets without a server, service worker, or external network.
// Cache source bytes only in Node, never in the page or a Playwright storage fixture.
export function publicAssets(directory) {
  const cache = new Map();
  return path => {
    assert.match(path, /^\/[a-zA-Z0-9_./-]+\.(?:js|json|mjs)$/);
    assert.ok(!path.split('/').includes('..'));
    if (!cache.has(path)) cache.set(path, readFile(join(directory, path)));
    return cache.get(path);
  };
}

function network(read, language) {
  const requests = [], errors = [], faults = new Map();
  let totalBytes = 0;
  const route = async intercepted => {
    const url = new URL(intercepted.request().url());
    const path = url.pathname;
    requests.push(path);
    try {
      assert.equal(url.origin, origin);
      if (path === '/') {
        return await intercepted.fulfill({
          contentType: 'text/html; charset=utf-8',
          body: '<!DOCTYPE html><html lang="' + language + '"><meta name="viewport" content="width=device-width"><body></body></html>',
        });
      }
      if (path === '/favicon.ico') return await intercepted.fulfill({ status: 204 });
      const task = faults.get(path);
      if (task) {
        faults.delete(path);
        const custom = await task();
        if (custom) return await intercepted.fulfill(custom);
      }
      const body = await read(path);
      if (path.startsWith('/data/regional-pass/')) totalBytes += body.length;
      const contentType = path.endsWith('.json') ? 'application/json' : 'application/javascript';
      await intercepted.fulfill({ contentType, body });
    } catch (error) {
      errors.push(path + ': ' + error.message);
      await intercepted.abort().catch(() => {});
    }
  };
  return {
    route,
    requests,
    errors,
    bytes: () => totalBytes,
    count: path => requests.filter(item => item === path).length,
    once(path, task) {
      assert.equal(faults.has(path), false, 'unconsumed override for ' + path);
      faults.set(path, task);
    },
    pause(path) {
      let entered, release;
      const started = new Promise(resolve => { entered = resolve; });
      const gate = new Promise(resolve => { release = resolve; });
      this.once(path, () => {
        entered();
        return gate;
      });
      return { started, release };
    },
    verify() {
      assert.deepEqual([...faults.keys()], [], 'expected request was missing');
      assert.deepEqual(errors, [], 'page or resource errors');
    },
  };
}

export async function mobile(browser, read, language, width) {
  const context = await browser.newContext({
    isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    viewport: { width, height: 640 },
    locale: language === 'en' ? 'en-US' : 'ko-KR',
    timezoneId: 'America/Los_Angeles',
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  const networkLog = network(read, language);
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => networkLog.errors.push(e.stack ?? e.message));
  await page.route('**/*', networkLog.route);
  // Keep native performance.now(), performance.memory and frame scheduling.
  // The game calculates regular market dates from Date.now().
  await page.addInitScript(ms => { Date.now = () => ms; }, Date.parse(fixed));
  const devtools = await context.newCDPSession(page);
  const heap = async gc => {
    if (gc) await devtools.send('HeapProfiler.collectGarbage');
    return (await devtools.send('Runtime.getHeapUsage')).usedSize;
  };

  await page.goto(origin);
  // Resolve a selector on the empty shell before measuring. This puts the
  // Playwright selector engine in the baseline rather than billing it to the UI.
  assert.equal(await page.getByRole('button').count(), 0);
  const blank = await heap(true);
  async function boot() {
    return page.evaluate(async () => {
      const { createCityDiscovery, STORE_KEY } = await import('/journey/city-discovery.js');
      const G = { map: {} };
      const toXZ = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
      const notices = [];
      const start = performance.now();
      const city = createCityDiscovery({ G, toXZ, toast: text => notices.push(text) });
      const elapsed = performance.now() - start;
      if (!city.tour.tours.length) throw Error('No city tours');
      // Supply a player after construction so the global 500 ms gameplay loop
      // cannot mutate the active trip while a test is reading its save.
      const [x,z] = toXZ(35.2756, 127.13816);
      G.st = { pos: { x, z } };
      window.passTest = {
        city, G, notices, STORE_KEY,
        open: () => city.tourCard(0,0).btns[0][1](),
        saved: () => JSON.parse(localStorage.getItem(STORE_KEY) || '{}'),
        visit(dx = 0) {
          const target = G.map.dest;
          if (!target) throw Error('Missing map marker');
          city.checkTour(target.x + dx, target.z);
        },
      };
      return elapsed;
    });
  }
  const initMs = await boot();
  assert.deepEqual(networkLog.requests.filter(p => p.includes('/regional-pass/')), []);
  const initial = await heap(true);
  const dialog = page.locator('dialog[open]');
  const btn = name => dialog.getByRole('button', {name, exact: typeof name === 'string'});
  const tr = (ko, en) => language === 'ko' ? ko : en;
  const cards = dialog.locator('[data-route]');
  const search = dialog.getByRole('searchbox');
  const filter = dialog.getByLabel(tr('여행 필터', 'Filter'), {exact:true});
  const sort = dialog.getByLabel(tr('정렬', 'Sort'), {exact:true});
  const load = btn(tr('더 많은 지역 보기', 'Load more areas'));
  const saved = () => page.evaluate(() => passTest.saved());
  // Read the fixture in Node, outside the browser's request log. The
  // delivery screen has nine built-in journeys before the pack loads.
  async function deliveryCount(completed = 0) {
    const {routes} = JSON.parse(await read(market));
    assert.ok(routes.length >= 133);
    return new RegExp('\\b' + (9 + routes.length - completed) + '$');
  }
  const ids = () => cards.evaluateAll(nodes => nodes.map(n => n.dataset.route));
  const open = async () => {
    await page.evaluate(() => passTest.open());
    await dialog.waitFor();
    assert.equal(await dialog.count(), 1);
  };
  async function section(key) {
    const names = {
      tourism: tr('문화유산', 'Heritage'),
      trails: tr('자연 탐방', 'Scenic walks'),
      bus: tr('버스와 환승', 'Bus connections'),
      ferry: tr('섬과 항구', 'Island ferries'),
      delivery: tr('오일장 배송', 'Market deliveries'),
    };
    await btn(names[key] + ' ›').tap();
    await cards.first().waitFor();
    assert.equal(await search.count(),0);
    assert.equal(await dialog.locator('select').count(),0);
    assert.ok(await cards.count() <= 12);
  }
  async function closed() {
    await page.locator('dialog').waitFor({state:'detached'});
  }
  async function close() {
    await btn(tr('닫기', 'Close')).tap();
    await closed();
  }
  async function layout() {
    const box = await dialog.evaluate(d => {
      const targets = Array.from(d.querySelectorAll('button,input,select'));
      return {
        overflow: d.scrollWidth - d.clientWidth,
        outer: document.documentElement.scrollWidth - innerWidth,
        smallest: Math.min(...targets.map(b => b.getBoundingClientRect().height)),
        text: d.innerText,
      };
    });
    assert.ok(box.overflow <= 1 && box.outer <= 1, 'horizontal overflow at ' + width);
    assert.ok(box.smallest >= 44, 'small tap target at ' + width);
    if (language === 'en') assert.doesNotMatch(box.text, /[가-힣]/);
    else assert.match(box.text, /[가-힣]/);
    const expanded = await search.count() > 0;
    assert.ok(await cards.count() <= (expanded ? 6 : 12));
  }
  return {
    context, page, dialog, btn, tr, cards, search, filter, sort, load, saved,
    ids, deliveryCount, open, section, close, closed, layout, boot, heap, blank, initial, initMs,
    net: networkLog, language, width,
  };
}
