// Fix just the inputs consumed by the controls. Do not depend on a randomly
// chosen citizen, a moving car, or the order nearby chunks finish streaming.
export const views = { pc: [1280, 720, false] };

export async function run({ page, url, side, capture }) {
  await page.addInitScript(() => localStorage.setItem('seoulworld.ui.v1', JSON.stringify({guide:1,tips:1})));
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({status:200,body:'',contentType:'text/css'}));
  await page.goto(new URL('?lang=ko&npc=0', url).href, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, {timeout:120000});
  await page.evaluate(async () => {
    await window.__game.ensureUi();
    await window.__game.ensureAll();
    document.getElementById('loading').style.display = 'none';
    document.exitPointerLock();
    // Mount the same shared controls and menu styles as the live HUD.
    const { mount } = await import(new URL('ui/exploration.js', document.baseURI).href);
    mount(window.__game, window.__game.ensureLife);
    window.__game.tick(2,1/60);
  });
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#keys-toggle')).minHeight === '36px');
  const setMode = async (mode, station, key) => {
    await page.evaluate(([mode,station]) => {
      document.getElementById('keys').dataset.mode = mode;
      const prompt = document.getElementById('seoul-metro-prompt');
      if (prompt) prompt.style.display = station ? 'block' : 'none';
      if (!prompt && station) throw Error('Missing station prompt');
    }, [mode,station]);
    await page.waitForTimeout(850);
    if (side === 'after') {
      await page.waitForFunction(k => document.querySelector('#key-suggestion b')?.textContent === k, key, {timeout:10000});
      if (!await page.locator('#key-suggestion').isVisible()) throw Error('Missing collapsed suggestion');
    }
  };
  await setMode('walk', false, '/');
  await capture('walk', '#keys');
  await setMode('walk', true, 'U');
  await capture('station', '#keys');
  await page.locator('#keys-toggle').click();
  await page.locator('#ui-tips').waitFor();
  if (await page.locator('#key-suggestion').isVisible()) throw Error('Duplicate shortcut');
  await capture('expanded', '#keys');
  await page.keyboard.press('Escape');
  await setMode('drive', false, 'Z');
  await capture('drive', '#keys');
  await setMode('walk', false, '/');
  await page.evaluate(() => window.__game.ui.open('set'));
  await page.locator('#ui-menu .settings-rail button').nth(2).click({ timeout: 5000 });
  const toggle = page.locator('[data-g="tips"]');
  await toggle.scrollIntoViewIfNeeded({ timeout: 5000 });
  await capture('settings', '#ui-menu');
  if (side === 'after') {
    for (const enabled of [false, true]) {
      await toggle.click();
      await page.locator('#ui-menu .ui-x').click();
      await page.waitForTimeout(500);
      if (await page.locator('#key-suggestion').isVisible() !== enabled)
        throw Error('Suggestion setting did not take effect');
      if (!enabled) await page.evaluate(() => window.__game.ui.open('set'));
    }
    await page.locator('#key-suggestion').click();
    await page.locator('#sw-srch.open input').first().waitFor({ timeout: 5000 });
  }
}
