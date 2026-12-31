export async function run({ page, url, side, capture }) {
  page.setDefaultTimeout(360000);
  await page.goto(url + '?lowspec=1&lang=ko', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#start');
  await page.evaluate(() => __game.renderer.setPixelRatio(.22));
  await page.click('#start');
  await page.waitForFunction(() => __game.worldFrames >= 3 && getComputedStyle(document.querySelector('#loading')).display === 'none');
  const after = side === 'after';
  const title = '환경미화원';
  await page.evaluate(async () => {
    const g = __game, q = await g.ensureQuests();
    g.weekday = 3;
    g.setClockH(22.1);
    q.state.jobsDone.taxi = 6;
    q.toggle(true);
  });
  await page.locator('.job-list button').filter({ hasText: title }).first().click({ timeout: 90000 });
  await page.waitForTimeout(600);
  if (after) await page.waitForFunction(() => document.querySelector('#quest-modal img[src*=sanitation]')?.naturalWidth > 0);
  await capture('jobs', '#quest-modal');
}
