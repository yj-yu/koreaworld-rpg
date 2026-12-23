// The two Seoul stops are less than nine metres apart. Both stay in range.
export const views = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, device, url, side, capture }) {
  page.setDefaultTimeout(120000);
  const target = new URL(url);
  target.searchParams.set('lang', 'ko');
  target.searchParams.set('lowspec', '1');
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.clock.setSystemTime(new Date('2026-11-23T08:00:00+09:00'));
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block');
  await page.locator('#start').click();
  await page.waitForFunction(() => document.body.classList.contains('explore') && window.__game?.worldFrames >= 2);
  await page.evaluate(async () => {
    document.querySelector('#uc-skip')?.click();
    const g = window.__game;
    g.clockH = () => 8;
    if (Object.getOwnPropertyDescriptor(g, 'hour')?.set) g.hour = 8;
    await Promise.all([g.ensureTraffic(), g.ensureInteract(), g.ensureSubway()]);
  });
  await page.waitForFunction(() => window.__game.traffic?.graph?.busStops?.some(s => s.real));
  const result = await page.evaluate(async () => {
    window.__loopHook = () => {};
    const g = window.__game, ci = await g.ensureInteract();
    const stops = g.traffic.graph.busStops;
    const from = stops.find(s => s.name === '동아문구' && Math.hypot(s.x + 5357.1, s.z + 6494.6) < 1);
    const to = stops.find(s => s.name === '갈현노인복지센터' && Math.hypot(s.x + 5355.7, s.z + 6487.6) < 1);
    if (!from || !to) throw Error('Seoul bus stop pair missing');
    if (await g.teleport(from.x, from.z) === false) throw Error('Location change failed');
    for (const a of g.traffic.agents) if (a.isBus) a.active = false;
    // Advance the game interaction scan once per step, then let the HUD
    // display the selection. No player input is sent during the crossing.
    const prompts = [];
    for (let step = 0; step <= 20; step++) {
      const p = step / 20;
      g.st.pos.x = from.x + p * (to.x - from.x);
      g.st.pos.z = from.z + p * (to.z - from.z);
      ci.update(.2);
      const c = ci.current;
      if (c?.kind !== 'bus') throw Error('Expected stop at step ' + step + ', got ' + c?.kind);
      if (c.s.name !== prompts.at(-1)) prompts.push(c.s.name);
    }
    return prompts;
  });
  const expected = side === 'before' ? ['동아문구'] : ['동아문구', '갈현노인복지센터'];
  if (result.join('|') !== expected.join('|')) throw Error('Unexpected platform selection');
  await page.evaluate(() => { window.__loopHook = null; });
  const prompt = page.locator('#use-action[data-action="city"]');
  await page.waitForFunction(name => {
    const button = document.querySelector('#use-action[data-action="city"]');
    if (!button?.offsetWidth || !button.innerText.includes(name)) return false;
    window.__loopHook = () => {};
    return true;
  }, expected.at(-1), { timeout: 30000 });
  if (!(await prompt.innerText()).includes(expected.at(-1))) throw Error('Wrong stop prompt');
  await capture('crossing', '#use-action');
  if (device === 'pc') await prompt.click();
  else await prompt.tap();
  const panel = page.locator('.ci-panel .ci-card');
  await panel.waitFor({ state: 'visible', timeout: 16000 });
  if (!(await panel.locator('.ci-hd').innerText()).includes(expected.at(-1))) throw Error('Wrong stop panel');
  const close = panel.locator('.ci-x');
  if (device === 'pc') await close.click();
  else await close.tap();
  await panel.waitFor({ state: 'hidden' });
}
