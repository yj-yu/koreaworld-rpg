export async function run({ page, url, side, capture }) {
  page.setDefaultTimeout(210000);
  await page.goto(url + '?lowspec=1&lang=ko', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#start');
  await page.evaluate(() => __game.renderer.setPixelRatio(.22));
  await page.click('#start');
  await page.waitForFunction(() => __game.worldFrames >= 3 && getComputedStyle(document.querySelector('#loading')).display === 'none');
  await page.evaluate(async () => {
    const g = __game;
    await g.ensureInteract();
    const k = 'seoulworld-rpg.phone.v1', phone = JSON.parse(localStorage.getItem(k) || '{}');
    phone.home = { x: -2174, z: 9406.3, name: '아파트 3층', type: 'apt' };
    localStorage.setItem(k, JSON.stringify(phone));
    const home = await (await import('/home/home.js')).createHome(g);
    await home.enter({ loading: true });
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const out = []; __game.home.near(out); out[0].run(); });
  await capture('door', '#hm-menu');
  await page.locator('#hm-menu button[data-i="' + (side === 'before' ? 0 : 2) + '"]').click();
  await page.waitForFunction(() => !__game.home.active);
  await page.evaluate(() => {
    const g = __game, x = -2184.02, z = 9406.1;
    g.st.pos.set(x, g.streamer.collider.sidewalkAt(x, z), z);
    g.st.yaw = 0;
  });
  await page.waitForTimeout(1800);
  if (side === 'after') await page.waitForFunction(() => __game.interact.current?.label === '쓰레기봉투 내놓기');
  await capture('curb', '#explore-use', { allowMissing: true });
}
