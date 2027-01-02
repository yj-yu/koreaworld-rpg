// The news pill beside the clock, with news on it, in play. Both builds start at the same place with the same count.
export const views = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, url, capture }) {
  const target = new URL(url);
  target.searchParams.set('lang', 'ko');
  target.searchParams.set('lat', '37.4985');
  target.searchParams.set('lon', '127.0274');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start').click({ timeout: 90000 });
  await page.waitForFunction(() => window.__game?.worldFrames >= 4 && getComputedStyle(document.querySelector('#loading')).display === 'none', null, { timeout: 120000 });
  await page.evaluate(() => document.querySelector('#uc-skip')?.click());
  await page.locator('#nw-pill').waitFor({ state: 'attached', timeout: 60000 });
  // News comes and goes with the game's day. The same three unread items on both sides.
  await page.evaluate(() => { const pill = document.querySelector('#nw-pill'); pill.hidden = false; pill.innerHTML = '📰<b>3</b>'; });
  await capture('news-pill', '#hud-time');
}
