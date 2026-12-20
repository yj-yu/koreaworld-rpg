// Verify the checks themselves with controlled browser regressions.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { measureDesign } from './ui-design-check.mjs';
import { checkStation, checkWalk } from './ui-interaction-check.mjs';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.setContent(`<!doctype html><body class="mb-touch">
    <div id="ui-menu"><div class="ui-acts"><button class="ui-b pri">Open</button></div></div>
    <div id="mb-stick"></div><div id="mb-btn-jump"></div>
    <div id="seoul-metro-prompt" hidden></div>
    <style>
      button { font: 14px system-ui; width: 64px; height: 44px; }
      #mb-stick,#mb-btn-jump { position: fixed; bottom: 20px; width: 64px; height: 64px; }
      #mb-btn-jump { right: 12px; }
    </style>`);
  await page.addStyleTag({ path: 'public/ui/controls.css' });
  const audit = () => page.evaluate(measureDesign, true);
  assert.deepEqual(await audit(), { count: 1, warnings: [] });
  const desktop = await browser.newPage({ viewport: { width: 641, height: 729 } });
  await desktop.setContent('<button style="width:35px;height:36px">X</button>');
  await desktop.addStyleTag({ path: 'public/ui/controls.css' });
  assert.ok((await desktop.evaluate(measureDesign, false)).warnings.some(w => w.includes('minimum 36x36')));
  await desktop.locator('button').evaluate(b => b.style.width = '36px');
  assert.deepEqual(await desktop.evaluate(measureDesign, false), { count: 1, warnings: [] });
  await desktop.addStyleTag({ content: 'button {position:relative; height:6px!important} button::before { content:""; position:absolute; inset:0 0 -32px }' });
  assert.deepEqual(await desktop.evaluate(measureDesign, false), { count: 1, warnings: [] });
  await desktop.close();
  await page.addStyleTag({ content: '#ui-menu button { height: 40px; font-size: 11px } body { --task-sky: red }' });
  await page.locator('button').evaluate(b => b.className = '');
  const { warnings } = await audit();
  for (const issue of ['44x44', 'font 11px', '--task-sky', 'shared menu control'])
    assert.ok(warnings.some(w => w.includes(issue)), issue + JSON.stringify(warnings));

  await page.evaluate(() => {
    const task = document.createElement('div');
    task.id = 'god-q';
    task.style.cssText = 'padding:8px; border-radius:4px';
    task.textContent = 'Task';
    document.body.append(task);
  });
  const task = await audit();
  for (const rule of ['padding below 12px', 'radius should be 14px'])
    assert.ok(task.warnings.some(w => w.includes(rule)), rule);
  await page.evaluate(() => {
    window.__uo = { shown: sel => document.querySelector(sel) };
    window.__game = { st: { mode: 'walk' }, subway: {
      nearestStation: {}, nearestDist: 0,
      update() { document.querySelector('#seoul-metro-prompt').style.display = 'block'; },
    } };
  });
  await checkWalk(page, true);
  await page.addStyleTag({ content: 'body::after { content:""; position:fixed; inset:0 }' });
  await assert.rejects(checkWalk(page, true), /unreachable/);
  await checkStation(page, false);
  await page.evaluate(() => { window.__game.st.mode = 'drive'; });
  await assert.rejects(checkStation(page, true), /unexpected station action/);
  const transition = 'data:text/javascript;base64,' + readFileSync('public/ui/room-transition.js').toString('base64');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(async src => {
    const { loadRoom } = await import(src);
    let starts = 0, release;
    const prepare = () => new Promise(resolve => { starts++; release = resolve; });
    const first = loadRoom('shop', '<store>', prepare);
    const next = loadRoom('shop', '<store>', prepare);
    const overlay = document.querySelector('#room-transition[open]');
    if (first !== next || starts !== 1 || overlay?.querySelector('strong').textContent !== '<store>')
      throw Error('duplicate entry or unsafe room name');
    if (getComputedStyle(overlay.querySelector('.track'), '::before').animationName !== 'none')
      throw Error('room transition ignored reduced motion');
    release(true);
    if (!await first || overlay.isConnected) throw Error('loading overlay remained after arrival');
    const failed = await loadRoom('home', 'Home', () => { throw Error('offline'); }).catch(e => e.message);
    if (failed !== 'offline' || document.querySelector('#room-transition'))
      throw Error('room transition did not recover from a loading error');
    if (!await loadRoom('home', 'Home', () => true)) throw Error('retry after loading error failed');
  }, transition);
  for (const [width, height] of [[390, 844], [844, 390], [1280, 720], [2560, 720]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(async src => {
      const { loadRoom } = await import(src);
      await loadRoom('home', 'Home', () => {
        const sky = document.querySelector('#room-transition .skyline');
        const box = sky.getBoundingClientRect(), matrix = sky.getScreenCTM();
        if (Math.abs(box.width / box.height - 5) > .01 || Math.abs(matrix.a - matrix.d) > .001)
          throw Error('distorted loading skyline at ' + innerWidth);
      });
    }, transition);
  }
  console.log('UI quality self-test passed');
} finally {
  await browser.close();
}
