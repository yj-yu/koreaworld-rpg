import assert from 'node:assert/strict';

export async function run({ page, device, url, side, capture }) {
  const phone = device === 'mobile';
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await page.goto(new URL('?lang=ko&npc=0&server=off&touch=' + Number(phone), url).href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, {timeout:120000});
  await page.evaluate(async () => {
    const g = window.__game;
    await g.ensureUi();
    await g.ensureAll();
    document.getElementById('loading').style.display = 'none';
    document.exitPointerLock();
    const { mount } = await import(new URL('ui/exploration.js', document.baseURI).href);
    mount(g, g.ensureLife);
    g.tick(2, 1/60);
    g.ui.open('set');
  });
  await page.locator('#ui-menu .settings-rail button').nth(1).click();
  // The preview otherwise reflects unpredictable world streaming.
  await page.addStyleTag({ content: '.scene-preview {opacity:0}' });
  await page.locator('#pref-1').evaluate(el => el.closest('.ui-row').scrollIntoView({block:'start',behavior:'instant'}));
  await capture('settings', '#ui-menu');
  if (side === 'before') return;
  const option = fps => page.locator('[data-s="fps"] [data-v="' + fps + '"]');
  const initial = phone ? 30 : 60;
  assert.equal(await page.evaluate(() => window.__game.st.fpsCap), initial);
  for (const fps of [90 - initial, initial]) {
    await option(fps).click();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('seoulworld.ui.v1')).fps), fps);
    assert.equal(await option(fps).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => window.__game.st.fpsCap), fps);
  }
}
