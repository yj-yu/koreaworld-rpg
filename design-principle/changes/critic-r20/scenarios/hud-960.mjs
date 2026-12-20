// The perf-budget SENTINEL-07 HUD state at 960 x 540 (manual ui:visual only).
// Like tests/perf-budget.mjs: before the start button, lang=ko, a City Hall station prompt,
// the speed readout and the mission card forced on, then the fixed HUD boxes it compares
// (blue dashes, mission card in orange).
export const views = { pc: [960, 540, false] };

export async function run({ page, url, capture }) {
  await page.route('https://cdn.jsdelivr.net/**', route => route.fulfill({ status: 200, body: '', contentType: 'text/css' }));
  const target = new URL(url);
  target.searchParams.set('lang', 'ko');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game && document.getElementById('start').style.display === 'block', null, { timeout: 120000 });
  await page.evaluate(async () => {
    document.getElementById('loading').style.display = 'none';
    const g = window.__game;
    await g.ensureAll?.();
    await g.shot(37.5665, 126.9780, 0);
    g.endShot();
    const prompt = document.getElementById('seoul-metro-prompt');
    prompt.textContent = '🚇 시청역 (1호선,2호선), 클릭하거나 E로 지하 승강장 보기, [U] 노선도 환승';
    prompt.style.display = 'block';
    for (const id of ['speed', 'quest-hud']) document.getElementById(id).style.display = 'block';
  });
  // The empty mission card has no fill before the exploration HUD loads, so outline every box the test measures.
  await page.addStyleTag({ content: `
    :is(#topbar, #hud, #mini, #keys, #seoul-metro-prompt, #speed) { outline: 1px dashed #38bdf8 !important; }
    #quest-hud { outline: 2px dashed #f59e0b !important; }
  ` });
  await page.waitForTimeout(1500);
  await capture('hud-960', '#topbar, #hud, #mini, #keys, #seoul-metro-prompt, #speed, #quest-hud');
}
