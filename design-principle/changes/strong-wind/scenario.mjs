// The common review tool keeps a single DOM element and hides the game.
import assert from 'node:assert/strict';

const all = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };
const screens = process.env.SCREEN?.split(',');
export const views = Object.fromEntries(Object.entries(all).filter(([k]) => !screens || screens.includes(k)));
const lang = process.env.EN ? 'en' : 'ko';

export async function run({ page, url, device, side, capture }) {
  const site = new URL(url);
  for (const [key, value] of Object.entries({ lang, sw: '0', season: 'winter', nationsim: '0', spawn: 'default' }))
    site.searchParams.set(key, value);
  if (lang === 'en') site.searchParams.set('npc', '0');
  const errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0, 120)));
  await page.routeWebSocket('**/*', ws => ws.close().catch(() => {}));
  await page.route('**/*', r => new URL(r.request().url()).origin === site.origin ? r.continue() : r.abort());
  await page.addInitScript(() => {
    localStorage.setItem('seoulworld-rpg:hi25', '1');
    localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ fx: 0, snd: 0, guide: 1, tips: 0 }));
  });
  await page.clock.install();
  await page.goto(site.href, { waitUntil: 'domcontentloaded', timeout: 145000 });
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, { timeout: 225000 });
  // Same DOM isolation as in the clock and news review.
  await page.evaluate(() => {
    const { renderer } = window.__game;
    renderer.render = (_, camera) => camera.updateMatrixWorld();
    renderer.compileAsync = async () => {};
    renderer.compile = () => new Set();
  });
  await page.locator('#start').click({ timeout: 145000 });
  await page.waitForFunction(() => window.__game?.worldFrames > 3 &&
    document.querySelector('#loading').style.display === 'none' && !window.__skipQuiet, null, { timeout: 225000 });
  console.log('City ready', lang, device, side);
  const messages = await page.evaluate(async () => {
    const g = window.__game;
    window.__loopHook = () => {};
    g.env.pinTod('noon');
    await g.ensureWeather();
    const t = await fetch('data/streamer-shaders.json').then(r => r.json());
    if (document.documentElement.lang.startsWith('en') || window.__i18n?.on) window.__koopMsg.setLevel('all');
    g.weather.setWeather('snow', true, true);
    return [g.weather.labels.wind, t.ui.t[8]];
  });
  await page.waitForFunction(() => !document.getElementById('toast').textContent);

  // Freeze notification timers while the review tool captures each frame.
  // English splits the welcome text into several successive notifications.
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(new Date(now + 5000));
  for (const idx of device === 'pc' ? [0, 1] : [0]) {
    const label = idx ? 'welcome' : 'wind';
    const msg = messages[idx];
    const before = side === 'before';
    const drop = lang === 'ko' ? '바람길' : idx ? 'weather, wind' : 'wind corridors';
    const keep = idx ? (lang === 'ko' ? 'N 날씨' : 'N weather') : (lang === 'ko' ? '강한 바람' : 'Strong wind');
    const display = lang === 'ko' ? msg : await page.evaluate(k => window.__i18n.tr(k), msg);
    assert.equal(msg.includes('바람길'), before);
    assert.equal(display.includes(drop), before);
    if (idx) await page.evaluate(msg => window.__game.toast(msg, true), msg);
    else if (device === 'pc') await page.keyboard.press('n');
    else await page.evaluate(() => window.__game.weather.cycleWeather());
    const active = () => page.evaluate(() => {
      const el = document.getElementById('toast');
      return el.style.opacity === '1' ? el.textContent : '';
    });
    let text;
    for (let n = 0; n < 56; n++) {
      text = await active();
      if (text.includes(keep)) break;
      await page.clock.fastForward(250);
    }
    console.log('On screen', device, side, label, text);
    assert.ok(text.includes(keep));
    assert.equal(text.includes(drop), before);
    await capture(label + '-' + lang, '#toast');
    assert.equal(await active(), text);
  }
  assert.deepEqual(errors, []);
}
