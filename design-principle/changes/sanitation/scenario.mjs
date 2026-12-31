export async function run({ page, url, side, capture }) {
  page.setDefaultTimeout(360000);
  await page.goto(url + '?lowspec=1&lang=ko', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#start');
  await page.evaluate(() => __game.renderer.setPixelRatio(.22));
  await page.click('#start');
  await page.waitForFunction(() => __game.worldFrames >= 3 && getComputedStyle(document.querySelector('#loading')).display === 'none');
  const after = side === 'after';
  const title = after ? '환경미화원' : '어부';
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
  await page.evaluate(async () => {
    const g = __game;
    g.quests.toggle(false);
    const { createPhone } = await import('/phone/phone.js');
    const phone = window.reviewPhone = await createPhone({ G: g, THREE: g.THREE, toast: g.toast });
    phone.toggle(true);
    phone.go('job');
  });
  await page.locator('#ph').getByText(title, {exact:false}).first().scrollIntoViewIfNeeded({timeout:90000});
  await page.waitForTimeout(4200);
  await capture('phone', '#ph');
  await page.evaluate(async after => {
    window.reviewPhone.close();
    if (after) {
      __game.quests.state.career.sanitation = 1;
      await __game.quests.startJob('sanitation');
    }
  }, after);
  await page.waitForTimeout(1800);
  if (after) await page.evaluate(() => {
    const hud = document.querySelector('#quest-hud');
    if (!hud.innerText.includes('퇴근')) hud.querySelector('.qh-top')?.click();
  });
  await capture('duty', '#quest-hud', {allowMissing: !after});
}
