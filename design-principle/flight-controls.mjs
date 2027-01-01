// Touch controls while flying and in a helicopter, portrait and landscape, Korean and English.
export const views = { mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, url, capture }) {
  for (const lang of ['ko', 'en']) {
    const target = new URL(url);
    for (const [k, v] of Object.entries({ touch: 1, lowspec: 1, npc: 0, lang })) target.searchParams.set(k, v);
    await page.goto(target.href, { waitUntil: 'domcontentloaded' });
    await page.locator('#start').click({ timeout: 120000 });
    await page.waitForFunction(() => window.__game?.cj && document.body.classList.contains('explore'), null, { timeout: 90000 });
    await page.evaluate(() => window.__game.setMode('fly'));
    await page.waitForFunction(() => document.getElementById('mb-root').dataset.mode === 'fly'
      // The view button hides a moment after takeoff.
      && document.getElementById('mb-btn-view').style.display === 'none');
    await capture('fly-' + lang, '#mb-root');
    await page.evaluate(() => { window.__game.setMode('walk'); window.__game.toggleCar(true); });
    await page.waitForFunction(() => window.__game.st.mode === 'drive' && window.__game.fleet, null, { timeout: 60000 });
    await page.evaluate(() => window.__game.fleet.selectVehicle('heli', false));
    await page.waitForFunction(() => window.__game.fleet.isAircraft && !document.body.classList.contains('road-drive')
      && !document.getElementById('mb-btn-descend').hidden && document.getElementById('mb-btn-view').style.display !== 'none');
    await capture('heli-' + lang, '#mb-root');
  }
}
