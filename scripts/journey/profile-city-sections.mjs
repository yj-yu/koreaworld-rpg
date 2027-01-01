// node scripts/journey/profile-city-sections.mjs [baseline] [current]
// Compare the initial City stamps tab in two committed revisions. Set CHROMIUM_PATH
// to use a local Chromium executable instead of Playwright's installed browser.
// This fixture omits the world and renderer. Timings are DOM work on this host.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixture, revisionReader } from '../../design-principle/changes/regional-market/compare.mjs';

process.chdir(fileURLToPath(new URL('../../', import.meta.url)));
const [baseline = '80b320f14a', current = 'HEAD'] = process.argv.slice(2);
const viewport = { width: 390, height: 844 };
const clock = '2026-12-12T10:00:00+09:00';
const origin = 'https://fixture.invalid';
const runs = 5;

function resolveCommit(ref) {
  return execFileSync('git', ['rev-parse', '--verify', '--end-of-options', ref + '^{commit}'],
    { encoding: 'utf8' }).trim();
}

// Keep the mobile fixture's real style sheets, coordinates, city discovery and
// addCard(). Replace its screenshot-only subset with the complete tab callback.
function cityFixture(commit) {
  const fromGit = revisionReader(commit);
  const read = path => fromGit(path).replace(/\r\n/g, '\n');
  const { html, script } = fixture(read, true);
  const js = read('public/quests/quests.js');
  const marker = 'const directoryOptions =';
  const prefix = script.indexOf(marker);
  const start = js.indexOf(marker);
  const last = js.indexOf('appendCities(0);', start);
  const end = js.indexOf('}).catch(() => {});', last);
  assert.ok(prefix > 0 && start > 0 && last > start && end > last,
    'Review the City stamps fixture boundaries for ' + commit);
  const mount = [
    script.slice(0, prefix),
    "G.st = { pos: P, mode: 'walk' };",
    'window.mount = () => { bodyEl.replaceChildren(); const sm = cd.summary();',
    js.slice(start, end),
    '};',
  ].join('\n');
  return { html, mount, read };
}

// Every request is either served from Git or aborted. No game server, fetch
// credentials, service workers or downloads are needed.
async function serve(route, source) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) throw Error('External request: ' + url.origin);
  const path = url.pathname;
  if (path === '/') return route.fulfill({ contentType: 'text/html', body: source.html });
  if (path === '/quests/fixture.js') return route.fulfill({ contentType: 'text/javascript', body: source.mount });
  if (!/^\/[a-z0-9-]+\/[a-z0-9_./-]+\.(js|json|css)$/i.test(path) || path.includes('..')) {
    return route.abort();
  }
  const type = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'application/json';
  return route.fulfill({ contentType: type, body: source.read('public' + path) });
}

async function retained(page, session) {
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  await session.send('HeapProfiler.collectGarbage');
  await session.send('HeapProfiler.collectGarbage');
  const { usedSize } = await session.send('Runtime.getHeapUsage');
  const { nodes, jsEventListeners } = await session.send('Memory.getDOMCounters');
  return { jsHeapBytes: usedSize, nodes, jsEventListeners };
}

function render(page) {
  return page.evaluate(async () => {
    const el = document.getElementById('q-body');
    const start = performance.now();
    window.mount();
    await Promise.resolve(); // include the English mutation observer
    const height = el.scrollHeight; // force layout before stopping the clock
    const ms = performance.now() - start;
    return {
      ms, height, section: el.querySelector('#q-city-section')?.value || 'all',
      cards: el.querySelectorAll('.qcard').length,
      buttons: el.querySelectorAll('button').length,
      elements: el.querySelectorAll('*').length,
      labels: Array.from(el.querySelectorAll('button'), b => b.textContent.trim()).slice(0, 10),
    };
  });
}

const delta = (start, end) => Object.fromEntries(Object.keys(start).map(k => [k, end[k] - start[k]]));

async function measure(browser, source, lang) {
  const page = await browser.newPage({
    viewport, isMobile: true, hasTouch: true, serviceWorkers: 'block',
    locale: lang === 'ko' ? 'ko-KR' : 'en-US',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    const session = await page.context().newCDPSession(page);
    await page.route('**/*', async route => {
      try { await serve(route, source); }
      catch (e) { errors.push(e.message); await route.abort(); }
    });
    await page.clock.setFixedTime(new Date(clock));
    await page.goto(origin + '/', { timeout: 120000 });
    await page.addScriptTag({ url: '/i18n/i18n.js' });
    if (lang === 'en') await page.evaluate(() => window.__i18n.enable());
    const empty = await retained(page, session);
    const firstRender = await render(page);
    assert.ok(firstRender.cards && firstRender.buttons, 'Empty tab');
    if (lang === 'en') assert.doesNotMatch(firstRender.labels.join(' '), /[가-힣]/);
    const first = await retained(page, session);
    const warmMs = [];
    for (let i = 0; i < runs; i++) {
      await page.evaluate(() => {
        document.getElementById('q-body').replaceChildren();
        window.__i18n?.releaseDetached?.();
      });
      const sample = await render(page);
      assert.equal(sample.cards, firstRender.cards);
      warmMs.push(sample.ms);
    }
    const last = await retained(page, session);
    const medianMs = [...warmMs].sort((a, b) => a - b)[Math.floor(runs / 2)];
    assert.deepEqual(errors, []);
    return { firstRender, empty, first, added: delta(empty, first), last, warmMs, medianMs };
  } catch (e) {
    throw new Error([lang, ...errors, e.message].join(' / '), { cause: e });
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const report = { chromium: browser.version(), viewport, clock, runs };
  for (const [label, ref] of Object.entries({ baseline, current })) {
    const commit = resolveCommit(ref);
    const source = cityFixture(commit);
    report[label] = { ref, commit };
    for (const lang of ['ko', 'en']) report[label][lang] = await measure(browser, source, lang);
  }
  report.changeInAddedCost = {};
  for (const lang of ['ko', 'en']) {
    report.changeInAddedCost[lang] = delta(report.baseline[lang].added, report.current[lang].added);
  }
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
