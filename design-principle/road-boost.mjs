// The boost gauge on an ordinary road: partly used while boosting, then run out.
export const views = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, url, device, capture }) {
  const target = new URL(url);
  target.searchParams.set('lang', 'ko');
  target.searchParams.set('touch', device === 'pc' ? '0' : '1');
  target.searchParams.set('lowspec', '1');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start').click({ timeout: 90000 });
  await page.waitForFunction(() => window.__game?.worldFrames >= 4, null, { timeout: 90000 });
  await page.evaluate(() => { document.querySelector('#uc-skip')?.click(); window.__game.toggleCar(true); });
  await page.waitForFunction(() => window.__game.st.mode === 'drive' && document.body.classList.contains('road-drive'), null, { timeout: 60000 });
  for (const [name, nitro, speed, boosting] of [['boosting', .62, 34, true], ['empty', .04, 40, false]]) {
    await page.evaluate(async state => {
      const g = window.__game, { fleet } = g;
      fleet.update = () => {};
      Object.assign(g.st.car, state, { hp: 100 });
      const frame = g.worldFrames;
      while (g.worldFrames < frame + 3) await new Promise(requestAnimationFrame);
    }, { nitro, speed, boosting });
    await capture(name, '#speed');
  }
}
