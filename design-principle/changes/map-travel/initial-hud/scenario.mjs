// The performance check measures all three controls before the exploration HUD mounts.
// The empty mission box is transparent. The outlines only annotate its hit area.
import { join } from 'node:path';

export const views = { pc: [960, 540, false] };

export async function run({ page, url, side, device, capture }) {
  page.setDefaultTimeout(180000);
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await page.goto(new URL('?lang=ko', url).href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game && document.getElementById('start').style.display === 'block');
  await page.evaluate(async () => {
    const g = window.__game;
    const byId = id => document.getElementById(id);
    byId('loading').style.display = 'none';
    await g.ensureAll();
    g.tick(5, 1 / 60);
    await g.teleport(0, 0);
    await g.shot(37.5665, 126.978, 0);
    g.endShot();
    await g.shot(37.5007, 127.0365, 0);
    g.endShot();
    g.map.toggleBig(g.st);
    g.map.toggleBig(g.st);
    window.__loopHook = () => {};
    byId('seoul-metro-prompt').textContent = '🚇 시청역 (1호선,2호선), 클릭하거나 E로 지하 승강장 보기, [U] 노선도 환승';
    for (const id of ['seoul-metro-prompt', 'quest-hud', 'speed', 'perf']) byId(id).style.display = 'block';
    if (document.body.classList.contains('explore')) throw Error('Expected the initial HUD');
    await document.fonts.ready;
  });
  await page.addStyleTag({ content: `
    #topbar, #seoul-metro-prompt, #quest-hud { outline: 2px dashed #38bdf8 !important; outline-offset: -2px !important; }
    #quest-hud { outline-color: #f97316 !important; background: #ff800020 !important; }
  ` });
  const name = 'initial-hud';
  if (process.env.MAP_ORIGINALS) {
    const path = join(process.env.MAP_ORIGINALS, name, device + '-' + side + '.png');
    await page.screenshot({ path, scale: 'css', timeout: 60000 });
  }
  await capture(name, '#topbar, #seoul-metro-prompt, #quest-hud');
}
