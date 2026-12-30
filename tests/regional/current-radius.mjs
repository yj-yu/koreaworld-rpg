import assert from 'node:assert/strict';

export async function checkCurrentRadius(page, click, requests) {
  const results = page.locator('#sw-list [data-i]');
  // A village without a place record can start a search at the game
  // position. Browsing alone must not create a saved place or a trip.
  const savedBefore = await page.evaluate(() => {
    Object.assign(window.state.pos, { x: 169530, z: -21957 });
    window.search.openModal('');
    return window.saved;
  });
  await click('menu');
  const dataReads = () => requests.filter(p => p.endsWith('.json')).length;
  const initialReads = dataReads();
  await click('access:current');
  await page.locator('[data-region="access:currentfind:bus"]').waitFor();
  assert.equal(dataReads(), initialReads);
  await click('access:currentfind:bus');
  await page.locator('[data-region="access:currentpage:next"]').waitFor();
  const startingRows = await results.allTextContents();
  assert.equal(startingRows.length, 14);
  // Movement while the panel is open must not change the distance origin.
  await page.evaluate(() => { window.state.pos.x += 40000; });
  const firstReads = dataReads();
  assert.ok(firstReads - initialReads <= 4);
  await click('access:currentradius:10000');
  await page.locator('[data-region="access:currentradius:10000"][aria-pressed=true]').waitFor();
  assert.equal(dataReads(), firstReads);
  await click('access:currentpage:next');
  await page.locator('[data-region="access:currentpage:prev"]').waitFor();
  assert.notDeepEqual(await results.allTextContents(), startingRows);
  assert.ok(dataReads() - firstReads <= 3);
  await click('access:currentpage:prev');
  await page.locator('[data-region="access:currentpage:prev"]').waitFor({ state: 'detached' });
  await results.first().waitFor();
  assert.deepEqual(await results.allTextContents(), startingRows);
  assert.deepEqual(await page.evaluate(() => window.saved), savedBefore);
  assert.ok(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
}
