// Shared setup for the round 21 review scenarios (manual ui:visual only).
// The same citizen (06f517..., Guro-gu, 65) starts at about 11:04 on both revisions.
export const UUID = '06f517b7e8054ebabd627a83f8dbd045';

export async function boot(page, url, { cont = false } = {}) {
  await page.addInitScript(({ uuid, cont }) => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    if (cont && !sessionStorage.getItem('r21seed')) {
      sessionStorage.setItem('r21seed', '1');
      localStorage.setItem('seoulworld-rpg.body.v1', JSON.stringify({ cur: uuid }));
      localStorage.setItem('seoulworld-rpg.cont.v1', JSON.stringify({ u: uuid, nm: '정상국', pl: '구로구', h: 11.067,
        t: Date.now() - 6e5, lat: 37.483936, lon: 126.887173 }));
    }
  }, { uuid: UUID, cont });
  await page.route('**/data/npc/spawn-pool.json', async route => {
    const response = await route.fetch();
    const data = await response.json();
    data.c = data.c.filter(row => row[0] === UUID);
    if (data.c.length !== 1) throw Error('Review citizen missing or ambiguous');
    data.c[0][1] = [data.c[0][1][0]];
    data.c[0][1][0].splice(0, 2, 11.067, 11.08);
    await route.fulfill({ json: data });
  });
  const target = new URL(url);
  target.searchParams.set('lang', 'en');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
}

export async function possess(page) {
  await page.locator('#start').click({ timeout: 120000 });
  await page.locator('#koop-me.on button.y').click({ timeout: 120000 });
  await page.locator('#koop-me.on').waitFor({ state: 'hidden' });
  await page.waitForFunction(() => window.__game?.worldFrames >= 4, null, { timeout: 120000 });
  await page.evaluate(() => document.querySelector('#uc-skip')?.click());
  await page.locator('#hud-me .hm-a').waitFor({ state: 'visible', timeout: 60000 });
}
