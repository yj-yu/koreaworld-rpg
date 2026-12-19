// Recreate the simultaneous controls used by the HUD and citizen checks.
export const views = { pc: [960, 540, false], mobile: [390, 664, true], landscape: [844, 340, true] };

export async function run({ page, device, url, side, capture }) {
  const target = new URL(url);
  target.searchParams.set('lang', device === 'pc' ? 'ko' : 'en');
  target.searchParams.set('lowspec', '1');
  if (device !== 'pc') target.searchParams.set('touch', '1');
  page.setDefaultTimeout(180000);
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block');
  if (device === 'pc') {
    // Like the 960x540 performance probe, exercise the fallback before .explore sets --edge-y.
    await page.evaluate(async () => {
      document.getElementById('loading').style.display = 'none';
      await window.__game.ensureAll();
      const prompt = document.getElementById('seoul-metro-prompt');
      const task = document.getElementById('quest-hud');
      prompt.textContent = '🚇 시청역 (1호선,2호선), 클릭하거나 E로 지하 승강장 보기, [U] 노선도 환승';
      task.textContent = '서울역으로 이동';
      for (const el of [prompt, task, document.getElementById('speed')]) el.style.display = 'block';
    });
    await page.waitForFunction(() => getComputedStyle(document.getElementById('quest-hud')).position === 'fixed');
    const gap = await page.evaluate(() => {
      const box = id => document.getElementById(id).getBoundingClientRect();
      return box('quest-hud').top - Math.max(box('topbar').bottom, box('seoul-metro-prompt').bottom);
    });
    if (side === 'after' && gap < 0) throw Error('Task covers the station prompt or top bar');
    await capture('station-hud', '#topbar, #seoul-metro-prompt, #quest-hud, #speed');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block');
    await page.locator('#start').click();
  } else await page.locator('#start').tap();
  await page.waitForFunction(() => document.body.classList.contains('explore') && window.__game.worldFrames >= 2);
  await page.evaluate(async () => {
    document.querySelector('#uc-skip')?.click();
    await window.__game.ensureAll();
  });
  await page.waitForFunction(() => document.querySelector('#life-pill .explore-name b') &&
    document.querySelector('#hud-time #nw-pill'));
  // Freeze the same name and news count on both builds, independent of the selected citizen.
  await page.evaluate(() => {
    window.__loopHook = () => {};
    const name = document.querySelector('#life-pill .explore-name');
    // The clock can refresh even between measuring the layout and taking the screenshot.
    function fix(el, html) {
      const sync = () => { if (el.innerHTML !== html) el.innerHTML = html; };
      sync();
      new MutationObserver(sync).observe(el, { childList: true, characterData: true, subtree: true });
    }
    fix(name.querySelector('[data-pn]'), 'Nam Gyeongmi');
    fix(name.querySelector('b'), 'Lv.1');
    fix(document.querySelector('#life-pill .lp-m'), '😆');
    const clock = document.getElementById('ui-clock'), news = document.getElementById('nw-pill');
    clock.hidden = news.hidden = false;
    fix(clock, '🌅 <i>08:59</i>');
    fix(news, '📰<b>1</b>');
  });
  await page.evaluate(() => document.fonts.ready);
  const controls = await page.evaluate(() => {
    const box = id => document.getElementById(id).getBoundingClientRect();
    const left = box('hud-time'), right = box('life-pill');
    if (!left.width || !right.width) throw Error('Missing clock or citizen');
    const name = document.querySelector('#life-pill .explore-name');
    return { gap: right.left - left.right, height: right.height, font: parseFloat(getComputedStyle(name).fontSize),
      level: parseFloat(getComputedStyle(name.querySelector('b')).fontSize),
      newsGap: box('nw-pill').left - box('ui-clock').right };
  });
  if (side === 'after') {
    if (controls.gap < 6 || controls.font < 14 || controls.level < 12) throw Error('Citizen name spacing or type');
    if (device !== 'pc' && (controls.height < 44 || controls.newsGap < 6)) throw Error('Touch target size or spacing');
  }
  await capture('citizen-hud', '#hud-time, #life-pill');
  if (await page.locator('#ui-clock i').textContent() !== '08:59') throw Error('Clock moved during capture');
}
