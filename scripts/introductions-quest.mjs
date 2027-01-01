// Use the quest manager and its own menu, metadata, cards and loaders.
// Only the surrounding city, scene and storage are fixtures.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const base = 'https://quest.test';
const root = new URL('../public/', import.meta.url);
const build = new URL('.', new URL(import.meta.resolve('three')));
const { ui: { q } } = JSON.parse(await readFile(
  new URL('../data/shaders/streamer-shaders/index.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });

async function exercise(width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch });
  page.setDefaultTimeout(8000);
  const errors = [];
  const requests = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== base) return route.abort();
    if (url.pathname === '/') return route.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><button id="entry">J</button>',
    });
    requests.push(url.pathname);
    const source = url.pathname.startsWith('/three/') ? build : root;
    const file = new URL(url.pathname.replace(/^\/(three\/)?/, ''), source);
    if (!file.href.startsWith(source.href) || !/\.(css|js|json)$/.test(file.pathname)) return route.abort();
    const contentType = file.pathname.endsWith('.css') ? 'text/css' :
      file.pathname.endsWith('.json') ? 'application/json' : 'text/javascript';
    await route.fulfill({ contentType, body: await readFile(file) });
  });
  try {
    await page.goto(base);
    await page.evaluate(async q => {
      const THREE = await import('/three/three.module.js');
      const saves = new Map();
      window.__koopLib = {
        THREE, mergeGeometries: () => new THREE.BufferGeometry(), colGeo: g => g,
        getSh: () => ({ ui: { q } }),
        Dist: { SEOUL_DISTRICTS: [], TIME_MACHINE_RECONSTRUCTIONS: [], detectSeoulDistrictStrict: () => null },
        fmt: (s, fields) => s.replace(/\{(\w+)\}/g, (_, key) => fields[key] ?? ''),
        mkEl: (tag, options, parent) => parent.appendChild(Object.assign(document.createElement(tag), options)),
        ldJ: key => JSON.parse(saves.get(key) ?? 'null'),
        svJ: (key, value) => saves.set(key, JSON.stringify(value)),
      };
      window.__game = { loadCities: async () => ({ summary: () => ({ cities: 0, total: 0, complete: 0 }) }) };
      const { loadQuestMeta, createQuestManager } = await import('/quests/quests.js');
      await loadQuestMeta();
      window.manager = createQuestManager({
        scene: new THREE.Scene(), st: { pos: { x: 0, z: 0 }, mode: 'walk' },
        getRoofProgress: () => ({ roofs: {}, titles: [] }), heightAt: () => 0,
        manifest: { origin: { lat: 37.5, lon: 127, kx: 90000, kz: 111000 },
          grid: { x0: 0, z0: 0, nx: 2, nz: 2, cell: 1 } },
      });
      document.querySelector('#entry').onclick = () => window.manager.toggle(true);
      window.inputs = [];
      window.addEventListener('keydown', e => {
        if (e.key === 'j') window.manager.toggle();
        if (e.key === 'w' && !window.manager.open) window.inputs.push(e.key);
      });
    }, q);
    const find = key => page.locator('[data-key="' + key + '"]');
    const modal = page.locator('#quest-modal');
    const section = page.locator('#q-city-section');
    const launch = page.getByRole('button', { name: '소개 수첩 열기', exact: true });
    await page.locator('#entry').click();
    await page.locator('[data-qtab=cities]').click();
    await section.waitFor();
    if (!touch) {
      await modal.locator('[data-qtab]').last().focus();
      await page.keyboard.press('Tab');
      assert.ok(await section.evaluate(el => document.activeElement === el), 'City category must be keyboard reachable');
    }
    await section.selectOption('play');
    await launch.waitFor();
    assert.ok(!requests.some(url => url.includes('/introductions/')));
    const before = await page.evaluate(() => window.manager.stats());
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    const started = page.waitForRequest('**/introductions/open.js');
    await page.route('**/introductions/open.js', async route => {
      await gate;
      await route.fallback();
    }, { times: 1 });
    await launch.click();
    await started;
    await section.selectOption('overview');
    release();
    await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('dialog').count(), 0);
    await section.selectOption('play');
    if (touch) await launch.tap();
    else {
      await section.focus();
      await page.keyboard.press('Tab');
      assert.ok(await launch.evaluate(el => document.activeElement === el));
      await page.keyboard.press('Shift+Tab');
      assert.ok(await section.evaluate(el => document.activeElement === el));
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
    }
    await find('city').waitFor();
    assert.equal(await page.locator('dialog[open]').count(), 1);
    await page.keyboard.press('j');
    assert.ok(await modal.isVisible());
    await find('city').click();
    await find('cityTask').waitFor();
    await find('cityTip').click();
    const id = Number((await find('cityAdvice').textContent()).match(/#(\d+)/)[1]) - 1;
    await find('introduce' + id).click();
    assert.ok(await find('cityBack').isEnabled());
    if (touch) await find('exit').tap();
    else await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({ state: 'detached' });
    assert.ok(await modal.isVisible());
    if (!touch) assert.ok(await launch.evaluate(el => document.activeElement === el));
    await launch.click();
    await find('cityBack').waitFor();
    assert.ok(await find('cityBack').isEnabled());
    await find('exit').click();
    await page.locator('dialog').waitFor({ state: 'detached' });
    await page.locator('#q-close').click();
    await page.keyboard.press('w');
    assert.deepEqual(await page.evaluate(() => window.inputs), ['w']);
    assert.deepEqual(await page.evaluate(() => window.manager.stats()), before);
    await page.evaluate(() => window.manager.dispose());
    assert.equal(await modal.count(), 0);
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error(errors);
    throw error;
  } finally {
    await page.close();
  }
}

try {
  for (const [width, height, touch] of [[1280, 800, false], [390, 844, true], [844, 390, true]]) {
    await exercise(width, height, touch);
    console.log('Quest entry passed', width);
  }
} finally {
  await browser.close();
}
