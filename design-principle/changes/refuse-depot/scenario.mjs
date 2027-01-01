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
  if (!after) {
    for (const name of ['capacity', 'full', 'bay']) await view(name);
    return;
  }
  const waitFor = action => page.waitForFunction(a => __game.st.duty.m.acts.some(x => x[0] === a), action, { timeout: 45000 });
  await page.waitForFunction(() => Number.isFinite(__game.st.duty.m.x));
  for (let i = 0; i < 3; i++) {
    await page.evaluate(i => {
      const g = __game, s = g.st, m = s.duty.m;
      s.car.speed = s.car.yaw = 0;
      s.car.pos.set(m.x + 3, g.heightAt(m.x, m.z), m.z - 2.65);
      if (!i) g.toggleCar();
    }, i);
    await page.waitForFunction(() => __game.st.mode === 'walk' && !__game.cj?.busy);
    await page.evaluate(() => {
      const g = __game, s = g.st, m = s.duty.m;
      s.pos.set(m.x, g.streamer.collider.sidewalkAt(m.x, m.z), m.z);
    });
    await waitFor('pick');
    await page.evaluate(() => __game.st.duty.m.on('pick'));
    await page.waitForFunction(() => __game.loose.load && !__game.loose.busy);
    await page.evaluate(() => {
      const s = __game.st;
      s.pos.set(s.car.pos.x - 1, s.car.pos.y, s.car.pos.z + 2.65);
    });
    await waitFor('load');
    if (i === 1) await view('capacity');
    await page.evaluate(() => __game.st.duty.m.on('load'));
    await page.waitForFunction(i => __game.st.duty.count === i + 1 && Number.isFinite(__game.st.duty.m.x), i);
  }
  await page.evaluate(() => __game.toggleCar());
  await page.waitForFunction(() => __game.st.mode === 'drive' && __game.st.duty.m.line.includes('처리장'), null, {timeout: 45000});
  await view('full');
  await page.evaluate(() => {
    const g = __game, s = g.st, { x, z } = s.duty.m;
    s.car.speed = 0;
    s.car.pos.set(x, g.heightAt(x, z), z);
  });
  await waitFor('empty');
  await view('bay');
}
