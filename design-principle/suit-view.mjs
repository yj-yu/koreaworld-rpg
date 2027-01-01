// The key line on foot, and flight in first person with the AI assist view.
export const views = { pc: [1280, 720, false], mobile: [430, 739, true], landscape: [932, 380, true] };

export async function run({ page, url, side, device, capture }) {
  const target = new URL(url), pc = device === 'pc';
  for (const [k, v] of Object.entries({ lang: 'ko', lat: 37.5636, lon: 126.98, npc: 0, gl: 1, ...(pc ? {} : { touch: 1, lowspec: 1 }) })) target.searchParams.set(k, v);
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start').waitFor({ timeout: 120000 });
  // Only the interface is compared, so the world is not drawn: a software GPU is far too slow for it.
  await page.waitForFunction(() => window.__game?.renderer, null, { timeout: 120000 });
  await page.evaluate(() => { window.__game.renderer.render = () => {}; document.getElementById('start').click(); });
  await page.waitForFunction(() => window.__game?.cj && document.body.classList.contains('explore'), null, { timeout: 90000 });
  if (pc) await capture('walk', '#keys');
  await page.evaluate(() => { const g = window.__game; g.setMode('fly'); g.st.pos.y += 75; g.st.camYaw = .55; g.st.camPitch = .1; });
  await page.waitForFunction(() => window.__game.st.mode === 'fly' && window.__game.flightFx?.feel);
  if (side === 'after') {
    await page.evaluate(() => window.__game.cj.setFp(true));
    await page.waitForFunction(() => window.__game.flightFx.feel.visor?.text, null, { timeout: 60000 });
  }
  await capture('fly', pc ? '#keys, #suit-view, #speed, #cross' : '#mb-root, #suit-view, #speed', { allowMissing: true });
}
