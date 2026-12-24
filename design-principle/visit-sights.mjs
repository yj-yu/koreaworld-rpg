// The list of things to do at a sight outside Seoul, the stamp card and the bow (public/journey/visit). Before has none of them.
export const views = { pc: [1280, 720, false], mobile: [390, 844, true] };

export async function run({ page, url, side, device, capture }) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  const target = new URL(url);
  target.searchParams.set('lang', process.env.VISIT_LANG || 'ko');
  target.searchParams.set('lat', '37.28855'); target.searchParams.set('lon', '127.0238');
  if (device !== 'pc') target.searchParams.set('touch', '1');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start').click({ timeout: 90000 });
  await page.waitForFunction(() => window.__game?.st?.pos && window.__game.renderer, null, { timeout: 90000 });
  // Only interface layers are compared, so skip drawing the 3D scene.
  await page.evaluate(async () => {
    const G = window.__game;
    G.renderer.render = (_scene, camera) => camera.updateMatrixWorld();
    document.querySelector('#koop-me .x, #koop-me button.n')?.click(); document.querySelector('#uc-skip')?.click();
    await G.ensureInteract?.();
  });
  const after = side === 'after', none = { allowMissing: !after };
  const visit = (fn, ...a) => page.evaluate(([fn, a]) => { const v = window.__game.cities.visit; return fn === 'open' ? v.open() : void v.act(fn).start(...a); }, [fn, a]);
  if (after) {
    await page.waitForFunction(() => window.__game.cities?.visit?.acts?.length, null, { timeout: 90000 });
    await visit('open'); await page.locator('.ci-card').waitFor({ timeout: 10000 });
  }
  await capture('list', '.ci-card', none);
  if (after) {
    await page.locator('.ci-card .ci-x').click();
    await visit('tour'); await page.locator('.visit-card').waitFor({ timeout: 10000 });
  }
  await capture('stamps', '.visit-card', none);
}
