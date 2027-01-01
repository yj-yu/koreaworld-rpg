// From the central Seoul Station door, walk to the public hall and back.
// Use the game's map and walking controller. Only the 3D background is omitted.
import assert from 'node:assert/strict';

export async function run({ page, url, side, capture }) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(new URL('?lang=ko&spawn=default', url).href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game && document.querySelector('#start').style.display === 'block',
    null, { timeout: 90000 });
  await page.evaluate(() => {
    const r = window.__game.renderer;
    r.render = (_, camera) => camera.updateMatrixWorld();
    r.compile = () => new Set();
    r.compileAsync = async () => {};
  });
  await page.locator('#start').click();
  await page.waitForFunction(() => {
    const g = window.__game;
    return g.cj && g.subway?.rail?.stations && g.interact && document.querySelector('#loading').style.display === 'none';
  }, null, { timeout: 90000 });
  await page.evaluate(async () => {
    document.querySelector('#ui-coach.open #uc-skip')?.click();
    const g = window.__game, s = g.subway.rail.stations[0];
    await g.safeTeleport(s.exitX + 7, s.exitZ);
  });
  await page.waitForFunction(() => !document.body.classList.contains('ui-modal'));
  const { surface, rail } = await page.evaluate(() => {
    const g = window.__game, w = g.subway, s = w.rail.stations[0], p = g.st.pos;
    p.set(s.exitX + 2.48, g.surfaceAt(s.exitX + 2.48, s.exitZ), s.exitZ);
    g.st.onGround = true;
    g.velVec.set(-2, 0, 0);
    w.refreshHeights(p);
    w.update(.05, p);
    const t = g.st.metro;
    if (!t?.station.intercity) throw Error('Missed the intercity entrance');
    for (let i = 0; i < 200 && t.z < t.path.hall; i++) t.step(.05, [1, 0, true]);
    if (t.z < t.path.hall) throw Error('Missed the concourse');
    w.toggleModal(true);
    return { surface: w.stations.length, rail: w.rail.stations.length };
  });
  const rows = page.locator('#sm-list [data-station]');
  assert.equal(await rows.count(), rail);
  await page.locator('#sm-lines .sm-pill').filter({ hasText: 'KTX 경부선' }).click();
  const filtered = await rows.count();
  assert.ok(filtered > 0 && filtered < rail);
  await page.locator('#sm-close-btn').click();
  await page.waitForFunction(() => !document.body.classList.contains('ui-modal'));
  await page.evaluate(() => {
    const { st, subway } = window.__game;
    st.camYaw = st.metro.yaw;
    for (let i = 0; i < 230 && st.metro; i++) st.metro.step(.05, [1, 0, true]);
    if (st.metro) throw Error('Failed to leave the station');
    subway.update(.05, st.pos);
    subway.toggleModal(true);
  });
  console.log({ rail, filtered, outside: await rows.count(), surface });
  await capture('surface', '#seoul-metro-modal');
  if (side === 'after') {
    assert.equal(await rows.count(), surface);
    assert.equal(await page.locator('#sm-lines .on').innerText(), '전체 노선');
  }
  assert.deepEqual(errors, []);
}
