export async function run({ page, url, side, capture }) {
  page.setDefaultTimeout(360000);
  await page.goto(url + '?lowspec=1&lang=ko', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#start');
  await page.evaluate(() => __game.renderer.setPixelRatio(.22));
  await page.click('#start');
  await page.waitForFunction(() => __game.worldFrames >= 3 && getComputedStyle(document.querySelector('#loading')).display === 'none');
  const after = side === 'after';
  const title = after ? '제설 작업자' : '환경미화원';
  await page.evaluate(async () => {
    const g = __game, q = await g.ensureQuests();
    g.weekday = 3;
    g.setClockH(13);
    g.weather.setWeather('snow', true, true);
    q.state.jobsDone.taxi = 6;
    q.toggle(true);
  });
  await page.locator('.job-list button').filter({ hasText: title }).first().click({ timeout: 90000 });
  await page.waitForTimeout(600);
  if (after) await page.waitForFunction(() => document.querySelector('#quest-modal img[src*=job-snow]')?.naturalWidth > 0);
  await capture('jobs', '#quest-modal');
  await page.evaluate(async after => {
    const g = __game;
    g.quests.toggle(false);
    if (after) g.quests.state.career.snow = 1;
    else g.quests.state.career.sanitation = 1;
    const { createPhone } = await import('/phone/phone.js');
    const phone = window.reviewPhone = await createPhone({ G: g, THREE: g.THREE, toast: g.toast });
    phone.toggle(true);
    phone.go('job');
  }, after);
  await page.locator('#ph').getByText(title, {exact:false}).first().scrollIntoViewIfNeeded({timeout:90000});
  await page.waitForTimeout(4200);
  await capture('phone', '#ph');
  await page.evaluate(async after => {
    window.reviewPhone.close();
    if (after) await __game.quests.startJob('snow');
  }, after);
  for (const [name, action] of [['plow', 'blade'], ['shovel', 'shovel']]) {
    if (after) {
      if (name === 'shovel') await page.evaluate(() => __game.st.duty.m.on('walk'));
      await page.waitForFunction(id => __game.st.duty?.m?.acts.some(a => a[0] === id), action);
      await page.evaluate(() => {
        const hud = document.querySelector('#quest-hud');
        if (!hud.innerText.includes('퇴근')) hud.querySelector('.qh-top')?.click();
      });
      await page.waitForFunction(id => document.querySelector('[data-qact="' + id + '"]')?.offsetWidth, action);
      await page.waitForTimeout(700);
      await page.evaluate(() => {
        const buttons = document.querySelectorAll('#quest-hud .qh-acts button');
        for (const b of buttons) {
          if (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) throw Error(b.textContent);
        }
      });
    }
    await capture(name, '#quest-hud', { allowMissing: !after });
    if (after && name === 'plow') {
      const blade = page.locator('[data-qact=blade]');
      await blade.click();
      await page.waitForFunction(() => document.querySelector('[data-qact=blade]')?.textContent.includes('내리기'));
      await blade.click();
      await page.waitForFunction(() => document.querySelector('[data-qact=blade]')?.textContent.includes('올리기'));
    }
  }
}
