// Hold the museum destination and camera constant to compare the feet with the stair.
import { join } from 'node:path';

export async function run({ page, device, side, url, capture }) {
  page.setDefaultTimeout(120000);
  await page.addInitScript(() => localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ guide: 1 })));
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  const touch = device === 'mobile';
  const query = '?lang=ko&npc=0' + (touch ? '&touch=1&lowspec=1' : '&touch=0');
  await page.goto(new URL(query, url).href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start')[touch ? 'tap' : 'click']();
  await page.waitForFunction(() => window.__game?.worldFrames > 75 && window.__game.screens);
  await page.evaluate(() => document.exitPointerLock?.());
  await page.waitForFunction(() => !document.pointerLockElement);
  const frame = await page.evaluate(async () => {
    const game = window.__game;
    const museum = game.map.pool.find(p => p.n === '국립중앙박물관');
    Object.assign(game.st, { camYaw: -.8, camPitch: .1, camDist: 8 });
    await game.safeTeleport(museum.x, museum.z, museum.n);
    return game.worldFrames;
  });
  await page.waitForFunction(f => window.__game.worldFrames > f + 60, frame);
  const offset = await page.evaluate(() => {
    const { st, heightAt } = window.__game;
    const { x, y, z } = st.pos;
    window.__loopHook = () => {};
    return y - heightAt(x, z);
  });
  console.log('Museum landing above terrain (m)', offset);
  if (side === 'after' && Math.abs(offset - 1.36) > .03) throw Error('Museum landing height');
  if (process.env.MAP_ORIGINALS)
    await page.screenshot({ path: join(process.env.MAP_ORIGINALS, 'museum', device + '-' + side + '.png'), scale: 'css' });
  await capture('museum', '#c');
}
