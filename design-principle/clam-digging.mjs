// The fishing card in the list of nearby activities, on a bared tidal flat (Dongmak, Ganghwa): before digging, while digging, and what was in the hole.
export const views = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };
const SPOT = [37.5895, 126.4300];
const CARD = '#ui-nearby';

export async function run({ page, url, device, side, capture }) {
  await page.addInitScript(() => {
    // one day with a low tide around noon, and the same hole every time
    const now = Date.now.bind(Date);
    const shift = Date.parse('2026-12-26T11:00:00+09:00') - now();
    Date.now = () => now() + shift;
    let seed = 7;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  });
  const target = new URL(url);
  target.searchParams.set('lang', 'ko');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { window.__loopHook = () => {}; }); // drawn by hand below
  await page.locator('#start').click({ timeout: 90000 });
  await page.waitForFunction(() => window.__game?.streamer);
  await page.evaluate(async ([lat, lon]) => {
    const g = window.__game;
    const o = g.manifest.origin;
    const wait = ms => new Promise(done => setTimeout(done, ms));
    await g.ensureAll?.();
    await g.ensureQuests();
    await g.loadCities();
    document.querySelector('#uc-skip')?.click();
    window.reviewGo = async (n, ms = 60) => {
      for (let i = 0; i < n; i++) {
        g.hour = 12;
        g.streamer.flushCommits?.(4);
        g.tick(1, 1 / 30);
        await wait(ms);
      }
    };
    const [x, z] = [(lon - o.lon) * o.kx, -(lat - o.lat) * o.kz];
    await g.teleport(x, z);
    await Promise.race([g.streamer.ensureInitial(x, z), wait(60000)]);
    await window.reviewGo(140);
  }, SPOT);
  await page.evaluate(() => window.__koopPlay); // keys count only once the loading screen is gone
  await page.waitForFunction(() => document.querySelector('#journey-fish'));
  await page.evaluate(() => { const tray = document.querySelector('#ui-nearby'); if (tray) tray.open = true; });
  const ready = { allowMissing: side === 'before' };
  await capture('looking', CARD, ready);
  // with the key on a computer, with a finger on a phone
  const button = page.locator(CARD + ' [data-fish="dig"]');
  if (device === 'pc') await page.keyboard.press('Shift+KeyF');
  else if (side === 'after') await button.tap();
  await page.evaluate(() => window.reviewGo(8));
  await capture('digging', CARD, ready);
  await page.evaluate(() => window.reviewGo(70));
  await capture('found', CARD, ready);
}
