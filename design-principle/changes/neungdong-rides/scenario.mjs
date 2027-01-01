// Compare the help search on two Vite servers. Keep the game world out of the UI diff.
export const views = { pc: [1100, 680, false], mobile: [390, 844, true] };

export async function run({ page, device, side, url, capture }) {
  page.setDefaultTimeout(120000);
  const touch = views[device][2];
  const target = new URL('park-menu.html', url);
  const index = await (await page.request.get(url)).text();
  const body = index
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(
      '</head>',
      ['ui', 'exploration', 'panels', 'map'].map((file) => '<link rel="stylesheet" href="/src/ui/' + file + '.css">').join('') +
        '</head>',
    );
  await page.route(target.href, (route) => route.fulfill({ body, contentType: 'text/html; charset=utf-8' }));
  await page.route('https://cdn.jsdelivr.net/**', (route) => route.fulfill({ body: '', contentType: 'text/css' }));
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.evaluate(async (touch) => {
    document.getElementById('loading').remove();
    document.body.classList.add('explore');
    if (touch) document.body.classList.add('mb-touch', 'mb-port');
    const { createUi } = await import('/ui/menu.js');
    const g = (window.__game = { st: { pos: { x: 0, z: 0 }, mode: 'walk' }, keys: new Set(), map: {}, env: { quality: 'low' } });
    g.ui = createUi({ ...g, P: g.st.pos, anyOpen: () => false, toLL: () => [37.549032, 127.08268] });
    g.ui.open('help');
  }, touch);
  await page.locator('#ui-help [data-jump]').first().waitFor({ state: 'attached' });
  for (const lang of ['ko', 'en']) {
    if (lang === 'en') {
      await page.addScriptTag({ url: new URL('i18n/i18n.js', url).href });
      await page.evaluate(() => window.__i18n.enable());
    }
    await page.locator('#ui-help-find').fill(lang === 'ko' ? '어린이대공원' : 'Grand Park');
    await page.locator('#ui-help-find').blur();
    await page.waitForTimeout(500);
    const buttons = page.locator('#ui-help .ui-go');
    if ((await buttons.count()) !== (side === 'before' ? 8 : 12)) throw Error(await page.locator('#ui-help').innerText());
    await capture(lang, '#ui-menu');
  }
}
