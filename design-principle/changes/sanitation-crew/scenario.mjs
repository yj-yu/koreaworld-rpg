export async function run({ page, url, side, capture }) {
  page.setDefaultTimeout(360000);
  await page.goto(url + '?lowspec=1&lang=ko', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#start');
  await page.evaluate(() => __game.renderer.setPixelRatio(.22));
  await page.click('#start');
  await page.waitForFunction(() => __game.worldFrames >= 3 && getComputedStyle(document.querySelector('#loading')).display === 'none');
  const after = side === 'after';
  const view = async name => {
    if (after) await page.evaluate(() => {
      const hud = document.querySelector('#quest-hud');
      if (!hud.innerText.includes('퇴근')) hud.querySelector('.qh-top')?.click();
    });
    await page.waitForTimeout(400);
    await capture(name, '#quest-hud', { allowMissing: !after });
  };
  await page.evaluate(async after => {
    const g = __game;
    await g.ensureInteract();
    g.weekday = 3;
    for (let i = 0; i < 8 && g.env.tod !== 'night'; i++) g.env.applyTod(i);
    g.setClockH(22.1);
    const q = await g.ensureQuests();
    if (after) {
      q.state.career.sanitation = 1;
      await q.startJob('sanitation');
    }
  }, after);
  if (after) {
    await page.waitForFunction(() => __game.fleet.root.getObjectByName('sanitation-mate-2') &&
      __game.scene.userData.curbBags?.available.size);
    await page.evaluate(() => {
      const g = __game, car = g.st.car;
      const [bag] = [...g.scene.userData.curbBags.available.values()]
        .sort((a, b) => Math.hypot(a.x - car.pos.x, a.z - car.pos.z) - Math.hypot(b.x - car.pos.x, b.z - car.pos.z));
      car.speed = car.yaw = 0;
      car.pos.set(bag.x - 3, bag.y, bag.z - 1);
      g.st.pos.copy(car.pos);
    });
    await page.waitForFunction(() => __game.st.duty.m.line.includes('동료가 수거 중'));
  }
  await view('crew');
}
