// Capture the first indoor module fetch, before any room content can render.
export const views = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };

export async function prepareCitizen(page) {
  await page.route('**/data/npc/spawn-pool.json', async route => {
    const response = await route.fetch();
    const data = await response.json();
    data.c = data.c.filter(row => row[0].startsWith('06f517'));
    if (data.c.length !== 1) throw Error('Review citizen missing or ambiguous');
    data.c[0][1][0].splice(0, 2, 11.067, 11.08);
    await route.fulfill({ json: data });
  });
}

export async function run({ page, url, side, capture }) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await prepareCitizen(page);
  const target = new URL(url);
  target.searchParams.set('lang', 'ko');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start').click({ timeout: 90000 });
  console.log('Selecting citizen');
  await page.locator('#koop-me.on button.y').click({ timeout: 100000 });
  await page.locator('#koop-me.on').waitFor({ state: 'hidden' });
  await page.waitForFunction(() => window.__game?.worldFrames >= 4);
  await page.evaluate(async () => {
    document.querySelector('#uc-skip')?.click();
    const g = window.__game;
    await Promise.all([g.ensureInteract(), g.ensureQuests(), g.ensureNpc()]);
    g.quests.addWon(30000);
  });

  await page.waitForFunction(() => typeof window.__game.enterHome === 'function' && !!window.__game.interact);
  for (const home of [true, false]) {
    console.log('Entering', home ? 'home' : 'shop');
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    const pattern = home ? '**/home/home.js*' : '**/interact/interiors.js*';
    await page.route(pattern, async route => { await gate; await route.continue(); }, { times: 1 });
    try {
      await Promise.all([page.waitForRequest(pattern, { timeout: 25000 }), page.evaluate(home => {
        const g = window.__game, { x, z } = g.st.pos;
        window.reviewEntry = home ? g.enterHome() : g.interact.run({
          sk: 'pc', name: 'PC방', icon: '🖥️', kind: 'shop', cat: 0, x, z,
        });
      }, home)]);
      const legacy = side === 'before' && !await page.locator('#room-transition[open]').count();
      await capture(home ? 'home' : 'shop', legacy ? (home ? '#hm-fade.on' : '.ci-fade.on') : '#room-transition[open]',
        { allowMissing: legacy && home });
    } finally { release(); }
    await page.evaluate(async () => { await window.reviewEntry; });
    await page.locator(home ? 'body.hm-in' : 'body.ci-inside').waitFor();
    await page.locator('#room-transition').waitFor({ state: 'detached' });
    if (home) {
      await page.evaluate(() => window.__game.home.exit());
      await page.locator('body.hm-in, #hm-fade.on').waitFor({ state: 'detached' });
    }
  }
}
