// 고를 것이 셋인 이야기 카드 (public/god/visit.js sideCard). A story card with three answers.
export const views = { mobile: [390, 664, true] };

export async function run({ page, url, capture }) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  for (const lang of ['ko', 'en']) {
    const target = new URL(url);
    target.searchParams.set('lang', lang); target.searchParams.set('lowspec', '1'); target.searchParams.set('touch', '1');
    await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 120000 });
    for (let i = 0; i < 60 && !await page.evaluate(() => !!(window.__game?.street && window.__koopDay && window.__game.npc?.life?.n)); i++) {
      await page.evaluate(() => { const b = document.getElementById('start'); if (b?.offsetParent) b.click(); document.querySelector('#koop-me .pri')?.click(); });
      await page.waitForTimeout(3000);
    }
    await page.evaluate(() => document.querySelector('#ui-coach button:last-child')?.click());
    // 같은 이야기, 같은 날, 같은 순서 / the same story, day and order of answers
    await page.evaluate(() => {
      const n = window.__game.npc.life.n, d = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
      const random = Math.random; document.getElementById('god-vg')?.remove(); window.__koopDay.html(null, {});
      window.__god.s.st = { [n.uuid]: { k: 'interview', i: 1, d, ok: 0, g: [1], p: { n: '김하나', f: '이두리', h: null, l: null, w: null } } };
      Math.random = () => .5; dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'talk' } })); Math.random = random;
    });
    // 다른 안내가 떠 있으면 카드가 기다린다 / the card waits while another notice is open
    await page.waitForFunction(() => {
      document.querySelector('#ui-coach.open button:last-child')?.click(); document.querySelector('#god-wake')?.remove();
      const c = document.querySelector('#god-vg'); if (c && !c.querySelector('.c')) c.remove();
      return document.querySelector('#god-vg.vs.on .c');
    }, null, { timeout: 90000, polling: 1000 });
    await page.evaluate(() => { const c = document.querySelector('#god-vg'); c.scrollTop = 0; c.querySelector('.tb')?.remove(); document.getElementById('toast')?.remove(); });
    await capture(`choice-${lang}`, '#god-vg');
  }
}
