// The start screen once the game is ready (index.html #loading), before anyone presses start.
export const views = { pc: [1280, 720, false], mobile: [390, 844, true] };

export async function run({ page, url, capture }) {
  // The citizen picker stays away from automated browsers. Show it as a visitor sees it, with the same six people each time.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    let n = 7; Math.random = () => (n = n * 16807 % 2147483647) / 2147483647;
  });
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00+09:00'));
  for (const lang of ['ko', 'en']) {
    await page.goto(url + '?lang=' + lang, { waitUntil: 'commit' });
    await page.waitForSelector('#loading.ld-ready', { timeout: 60000 });
    await page.waitForSelector('#ld-who .wh-c', { timeout: 60000 });
    await page.waitForFunction(() => [...document.querySelectorAll('#loading img')].every(i => i.complete));
    await capture('start-' + lang, '#loading');
  }
}
