import { join } from 'node:path';

// Check the visible marker with actual mouse and touch actions on both builds.
export async function run({ page, url, device, side, capture }) {
  const touch = device === 'mobile';
  const press = selector => page.locator(selector)[touch ? 'tap' : 'click']();
  const tool = index => press('#bigmap .map-tools button:nth-child(' + index + ')');
  const settle = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  page.setDefaultTimeout(120000);
  await page.addInitScript(() => localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ guide: 1 })));
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: '', contentType: 'text/css' }));

  async function start(lang, width, height) {
    await page.setViewportSize({ width, height });
    const query = '?npc=0&lang=' + lang + (touch ? '&touch=1&lowspec=1' : '&touch=0');
    await page.goto(new URL(query, url).href, { waitUntil: 'domcontentloaded' });
    await press('#start');
    await page.waitForFunction(() => window.__game?.worldFrames > 45 && window.__game.screens &&
      document.getElementById('loading').style.display === 'none');
    await press('#mini');
    await page.locator('#bigmap .map-tools').waitFor();
    await page.evaluate(() => { window.__loopHook = () => {}; });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await settle();
  }

  async function check(name) {
    if (!touch) await page.mouse.move(4, 4);
    await settle();
    const result = await page.evaluate(() => {
      const { map, st } = window.__game;
      const canvas = document.getElementById('bigc'), r = canvas.getBoundingClientRect();
      const [px, py] = map.mapPoint(st.pos.x, st.pos.z);
      const x = r.left + px * r.width, y = r.top + py * r.height;
      const base = map.atlas(st.pos.x, st.pos.z);
      const radius = (8 * base.scale + 1.5) * r.width / base.w;
      const onMap = (u, v) => document.elementFromPoint(u, v) === canvas;
      for (let i = 0; i < 16; ++i) {
        const angle = Math.PI * i / 8;
        if (!onMap(x + radius * Math.cos(angle), y + radius * Math.sin(angle))) return { x, y, visible: false };
      }
      return { x, y, visible: onMap(x, y) };
    });
    console.log(name, result);
    if (side === 'after' && !result.visible) throw Error('Marker obscured in ' + name);
    if (process.env.MAP_ORIGINALS)
      await page.screenshot({ path: join(process.env.MAP_ORIGINALS, name, device + '-' + side + '.png'), scale: 'css' });
    await capture(name, '#bigmap');
  }

  await start('ko', 480, 300);
  await check('short');
  await page.setViewportSize(touch ? { width: 390, height: 844 } : { width: 768, height: 1024 });
  await settle();
  await tool(1);
  for (let i = 0; i < 4; ++i) await tool(2);
  await check('portrait');
  await start('en', 568, 320);
  for (let i = 0; i < 5; ++i) await tool(2);
  await check('landscape');
}
