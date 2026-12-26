// Exercise the same offer the slow device guard makes when a touch race starts.
import assert from 'node:assert/strict';

export const views = { mobile: [390, 664, true], landscape: [844, 390, true] };

export async function run({ page, url, device, side, capture }) {
  const language = process.env.UI_LANG === 'ko' ? 'ko' : 'en';
  const target = new URL(url);
  target.searchParams.set('lang', language);
  target.searchParams.set('touch', '1');
  target.searchParams.set('lowspec', '1');
  page.setDefaultTimeout(240000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message.slice(0, 140)));
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
  await page.addInitScript(() => localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ guide: 1, tips: 1 })));
  await page.clock.setFixedTime(new Date('2026-12-20T03:15:00Z'));
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  // Use the same DOM-only view as ui:verify. WebGL is covered in the boot check.
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block');
  await page.evaluate(() => {
    const { renderer } = window.__game;
    renderer.render = (_scene, camera) => camera.updateMatrixWorld();
    renderer.compileAsync = async () => {};
    renderer.compile = () => new Set();
  });
  await page.locator('#start').tap();
  await page.waitForFunction(() => window.__game?.worldFrames >= 4 && document.getElementById('loading')?.style.display === 'none');
  await page.waitForFunction(() => document.body.classList.contains('explore'));
  await page.evaluate(() => document.querySelector('#uc-skip')?.click());
  await page.waitForFunction(() => !!window.__game.offerLite && !document.body.matches('.ui-modal,.ui-quiet,.map-open'));
  const id = await page.evaluate(async () => {
    const g = window.__game;
    const race = await g.startRace(undefined, { skipCountdown: true });
    if (!race) throw Error('race did not start');
    window.__loopHook = () => {}; // Hold both stopwatches at the starting line.
    return race.id;
  });
  const menu = page.locator('#rc-act summary'), prompt = page.locator('#ui-lite');
  await menu.waitFor({ state: 'visible' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    window.__game.offerLite();
  });
  await prompt.waitFor({ state: 'attached' });
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const hit = await menu.evaluate(el => {
    const r = el.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2);
    return { available: el.contains(t), blockedBy: t?.closest('[id]')?.id, target: [r.x,r.y,r.width,r.height].map(Math.round) };
  });
  console.log(device, side, id, hit, 'offer visible', await prompt.isVisible());
  // The matte forces a matched selector visible. Leave hidden offers hidden.
  await capture('race', await prompt.isVisible() ? '#rc-top,#ui-lite' : '#rc-top');
  if (side === 'after') {
    assert(hit.available);
    assert(await prompt.isHidden());
    await menu.tap({ timeout: 15000 });
    await page.locator('#rc-x').tap({ timeout: 15000 });
    await page.locator('#rc-hud').waitFor({ state: 'hidden' });
    assert.equal(await prompt.count(), 1);
    assert.equal(await prompt.locator('button').count(), 2);
    if (device === 'mobile') {
      await prompt.waitFor({ state: 'visible', timeout: 8000 });
      await prompt.locator('button').last().tap({ timeout: 15000 });
      await prompt.waitFor({ state: 'detached' });
    }
  }
  assert.deepEqual(errors, []);
}
