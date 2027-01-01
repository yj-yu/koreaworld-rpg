// Compare failed writes, changing a confirmed code and dismissing from a button.
// Use the live dialog and a fresh storage context for each side.
import assert from 'node:assert/strict';
import { encode } from '../public/journey/save-code.js';

export const views = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, url, device, side, capture }) {
  const target = new URL(url);
  const en = process.env.JOURNEY_LANG === 'en';
  const touch = views[device][2];
  const activate = control => touch ? control.tap({ timeout: 60000 }) : control.click({ timeout: 60000 });
  await page.addInitScript(() => localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ guide: 1 })));
  target.searchParams.set('npc', '0');
  target.searchParams.set('lowspec', '1');
  target.searchParams.set('lang', en ? 'en' : 'ko');
  if (touch) target.searchParams.set('touch', '1');
  await page.route('https://cdn.jsdelivr.net/**', route => route.fulfill({ body: '', contentType: 'text/css' }));
  await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 150000 });
  await page.locator('#start').waitFor({ state: 'visible', timeout: 90000 });
  await page.evaluate(() => window.__game.renderer.setPixelRatio(.25));
  await activate(page.locator('#start'));
  await page.waitForFunction(() => window.__game.worldFrames >= 3 && getComputedStyle(document.getElementById('loading')).display === 'none', null, { timeout: 60000 });
  await page.waitForFunction(() => document.body.classList.contains('explore') && !document.querySelector('#ui-coach.open'));
  await page.locator('#god-wake').waitFor({ state: 'detached', timeout: 60000 });
  // Hold the 3D scene after startup. The actual dialog, timers and notices stay live.
  await page.evaluate(() => { document.exitPointerLock?.(); window.__loopHook = () => {}; });
  await page.waitForFunction(() => !document.pointerLockElement);
  const code = city => encode({ cities: { [city]: 1700000000000 } }, { compress: false });
  const one = await code('부산'), two = await code('광주');
  const modal = page.locator('#journey-code');
  const press = action => activate(modal.locator('[data-m="' + action + '"]'));
  const result = async name => {
    if (side === 'after') {
      const expected = name === 'quota'
        ? (en ? 'Could not save' : '저장 실패')
        : (en ? 'Press Replace again' : '한 번 더');
      await modal.locator('.jc-msg').filter({ hasText: expected }).waitFor({ state: 'visible' });
      assert.equal(await modal.locator('textarea').inputValue(), name === 'quota' ? one : two);
    } else await modal.waitFor({ state: 'detached' });
    assert.equal(await modal.isVisible(), side === 'after');
    const selector = side === 'before' ? '#toast' : '#journey-code';
    const text = name === 'quota'
      ? (en ? 'Journey merged' : '여정을 합쳤어요')
      : (en ? 'Journey replaced' : '여정을 덮어썼어요');
    if (side === 'before') await page.locator(selector).filter({ hasText: text }).waitFor({ state: 'visible' });
    await capture(name, selector);
    if (side === 'before') assert.ok((await page.locator(selector).textContent()).includes(text));
  };

  await page.evaluate(async code => {
    const city = await window.__game.loadCities();
    document.getElementById('mini').focus();
    city.openImport(code);
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'koreaCityStamps') throw new DOMException('Full', 'QuotaExceededError');
      return write.call(this, key, value);
    };
    window.restoreJourneyStore = () => { Storage.prototype.setItem = write; };
  }, one);
  await press('merge');
  await result('quota');
  await page.evaluate(async code => {
    window.restoreJourneyStore();
    (await window.__game.loadCities()).openImport(code);
  }, one);
  await press('replace');
  await modal.locator('textarea').fill(two);
  assert.equal((await modal.locator('.jc-msg').textContent()).length > 0, side === 'before');
  await capture('edited', '#journey-code');
  await press('replace');
  await result('changed');

  // Use a fresh first press on both sides to focus the same control.
  await page.evaluate(async code => {
    const city = await window.__game.loadCities();
    document.getElementById('mini').focus();
    city.openImport(code);
  }, one);
  await press('replace');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.m), 'replace');
  await page.keyboard.press('Escape');
  if (side === 'before') {
    await page.locator('#ui-menu.open').waitFor({ state: 'visible' });
    assert.ok(await modal.isVisible());
  } else {
    await modal.waitFor({ state: 'detached', timeout: 5000 });
    assert.equal(await page.locator('#ui-menu.open').count(), 0);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'mini');
  }
  await capture('escape', '#mini, #journey-code, #ui-menu.open');
}
