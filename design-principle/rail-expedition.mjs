import assert from 'node:assert/strict';

export const views = { pc: [1280, 720, false], mobile: [320, 740, true] };

export async function run({ page, url, capture, side }) {
  // Isolate the actual station book and its assets from unrelated HUD and WebGL changes.
  const entry = new URL('/rail-review', url).href;
  await page.route(entry, route => route.fulfill({ contentType: 'text/html', body:
    '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body></html>' }));
  for (const [index, station] of ['살미', '홍성'].entries()) {
    await page.goto(entry);
    await page.addScriptTag({ url: '/i18n/i18n.js' });
    await page.evaluate(async name => {
      localStorage.clear();
      const { createRailCore } = await import('/journey/rail-core.js');
      const { RAIL_DATA } = await import('/journey/rail-data.js');
      const { openRailLedger } = await import('/journey/rail-ledger.js');
      const rail = createRailCore(RAIL_DATA, (a, b) => [(b - 126.978) * 88237.38, (37.5665 - a) * 110950], {});
      const position = rail.stations.find(s => s.name === name);
      await openRailLedger({ position }, { rail });
    }, station);
    const dialog = page.locator('#rail-ledger');
    const launch = dialog.locator('.expedition-open');
    const quiz = await launch.count();
    if (side === 'after') assert.equal(quiz, 1);
    if (quiz) {
      await launch.click();
      await dialog.getByText('탐방 배지함', { exact: true }).waitFor();
      await dialog.locator('article button').nth(index).click();
      await dialog.locator('.expedition-log').waitFor();
    }
    for (const locale of ['ko', 'en']) {
      if (locale === 'en') await page.evaluate(() => window.__i18n.enable());
      await page.evaluate(() => document.fonts.ready);
      const name = (index ? 'count-' : 'flow-') + locale;
      if (quiz) {
        const bar = dialog.locator('.md-bar:not(.md-header) button').first();
        const size = await bar.evaluate(b => [b.clientWidth, b.scrollWidth, b.offsetHeight]);
        const panel = dialog.locator('article').first();
        console.log(name, size, await panel.innerText());
        if (side === 'after') {
          assert.ok(size[0] >= size[1] && size[2] >= 44);
          if (locale === 'en') assert.match(await panel.innerText(), index ? /How many mainline (boardings|alightings)/ : /Alightings/);
        }
      }
      await capture(name, '#rail-ledger');
    }
  }
}
