// node scripts/journey/profile-day-trips.mjs [cycles]
// Isolated mobile Chromium, local files and the game's journey cores. No 3D or network.
// Timings run through data loading and layout, excluding GC and screen presentation.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { ORIGIN } from '../heritage-kr/ground.mjs';

const cycles = Number(process.argv[2] ?? 12);
assert.ok(Number.isSafeInteger(cycles) && cycles >= 2);
const root = new URL('../../public/', import.meta.url);
const dialogs = ['itinerary', 'album', 'connection', 'tree'];

async function setup(origin) {
  window.__koopLib = { THREE: { Color: class {} } };
  await import('/quests/quests.js');
  const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
  const load = file => import('/journey/' + file + '.js');
  async function create(name, ...extra) {
    const key = name[0].toUpperCase() + name.slice(1);
    const [module, data] = await Promise.all([load(name + '-core'), load(name + '-data')]);
    return module['create' + key + 'Core'](data[name.toUpperCase() + '_DATA'], toXZ, ...extra);
  }
  const core = await create('city', {}), photo = await create('photo', core.saved);
  const view = await create('view', core.saved, (await load('view-top')).VIEW_TOP);
  const market = await create('market');
  const scenic = (await load('scenic-core')).scenicSpots((await load('city-data')).CITY_DATA.cities, toXZ,
    { projected: core.cities, skipCities: (await load('photo-data')).PHOTO_DATA.cities.map(c => c.id),
      avoid: [...photo.spots, ...view.views] });
  const [x, z] = toXZ(36.56, 128.72);
  const options = { toXZ, cities: core.cities, position: { x, z }, mark() {}, travel() {} };
  const refs = [];
  window.liveDialogs = () => {
    const ids = refs.map(ref => ref.deref()?.id).filter(Boolean);
    if (!ids.length) refs.length = 0;
    return ids;
  };
  window.exercise = async (name, cycle) => {
    const start = performance.now();
    const module = await load(name + '-directory');
    const fn = name === 'itinerary' ? 'openItinerary' : 'open' + name[0].toUpperCase() + name.slice(1) + 'Directory';
    await module[fn](options, { core, photo, view, market, scenic });
    const dialog = document.getElementById(name + '-directory');
    refs.push(new WeakRef(dialog));
    let elements = 0;
    function check() {
      if (!dialog.querySelector('form') || dialog.querySelector('[role=status]:not([hidden])')?.textContent)
        throw Error(name + ': ' + dialog.innerText.slice(0, 200));
      dialog.getBoundingClientRect();
      elements = Math.max(elements, dialog.querySelectorAll('*').length);
    }
    check();
    const opened = performance.now() - start;
    const selector = dialog.querySelector('select');
    const changes = [];
    const initial = selector.selectedIndex;
    for (let k = 0; k < 3; k++) {
      const before = performance.now();
      selector.selectedIndex = (initial + 1 + 3 * cycle + k) % selector.length;
      selector.dispatchEvent(new Event('input', { bubbles: true }));
      await selector.onchange?.();
      check();
      changes.push(performance.now() - before);
    }
    const closed = new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));
    dialog.querySelector('button').click();
    await closed;
    await new Promise(resolve => requestAnimationFrame(resolve));
    if (document.querySelector('dialog')) throw Error('Dialog still mounted');
    performance.clearResourceTimings();
    return { opened, changes, elements };
  };
}

async function measure(browser, language) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true,
    hasTouch: true, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== 'https://local.test') return route.abort();
    requests.push(pathname);
    if (pathname === '/') return route.fulfill({ contentType: 'text/html',
      body: '<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body></html>' });
    return route.fulfill({ path: fileURLToPath(new URL('.' + pathname, root)) });
  });
  await page.goto('https://local.test/');
  await page.addScriptTag({ url: '/i18n/i18n.js' });
  if (language === 'en') await page.evaluate(() => window.__i18n.enable());
  await page.evaluate(setup, ORIGIN);
  const startup = requests.filter(s => /\/(?:itinerary-|album-directory|connection-|tree-|directory-controls)/.test(s));
  assert.deepEqual(startup, []);
  const cdp = await page.context().newCDPSession(page);
  async function collect(cycle, retry = false) {
    await cdp.send('HeapProfiler.collectGarbage');
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize, backingStorageSize } = await cdp.send('Runtime.getHeapUsage');
    const dom = await cdp.send('Memory.getDOMCounters');
    const live = await page.evaluate(() => window.liveDialogs());
    console.log(JSON.stringify({ language, cycle, usedSize, backingStorageSize, ...dom, live, retry }));
    // A pending stylesheet load or native focus event can outlive a close by one frame.
    if (live.length && !retry) {
      await page.waitForTimeout(250);
      return collect(cycle, true);
    }
    assert.deepEqual(live, []);
  }
  console.log(JSON.stringify({ language, startup }));
  await collect(0);
  const timings = Object.fromEntries(dialogs.map(name => [name, []]));
  for (let i = 0; i < cycles; i++) {
    for (const name of dialogs) {
      timings[name].push(await page.evaluate(([key, cycle]) => window.exercise(key, cycle), [name, i]));
    }
    assert.deepEqual(errors, []);
    await collect(i + 1);
  }
  function quantiles(ns) {
    ns.sort((a, b) => a - b);
    return [0.5, 0.95].map(p => +ns[Math.ceil(ns.length * p) - 1].toFixed(2));
  }
  for (const [name, [cold, ...warm]] of Object.entries(timings)) {
    console.log(JSON.stringify({ language, name, coldMs: +cold.opened.toFixed(2),
      warmMsP50P95: quantiles(warm.map(t => t.opened)), changeMsP50P95: quantiles(warm.flatMap(t => t.changes)),
      maxElements: Math.max(cold.elements, ...warm.map(t => t.elements)) }));
  }
  await page.close();
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const language of ['ko', 'en']) await measure(browser, language);
} finally {
  await browser.close();
}
