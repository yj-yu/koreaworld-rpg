// Recreate the simultaneous controls used by the HUD and citizen checks.
export const views = { pc: [960, 540, false], mobile: [390, 664, true], landscape: [844, 340, true] };

export async function run({ page, device, url, side, capture }) {
  const target = new URL(url);
  target.searchParams.set('lang', device === 'pc' ? 'ko' : 'en');
  target.searchParams.set('lowspec', '1');
  if (device !== 'pc') target.searchParams.set('touch', '1');
  page.setDefaultTimeout(180000);
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.clock.setSystemTime(new Date('2026-11-23T08:59:00+09:00'));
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
    const g = window.__game;
    await g.ensureAll();
    const npc = await g.ensureNpc();
    await npc.readyPromise;
    const citizen = npc.citizens.find(n => n.uuid === '017238ac13e74e82b16a7a39c6439e29');
    if (!citizen) throw Error('Missing citizen for the profile comparison');
    // liveAs starts the citizen's daily needs in the background. The portrait
    // can appear first, before those values replace the default meters.
    const needsReady = new Promise((resolve, reject) => {
      function onNeeds({ detail }) {
        if (detail?.fx !== 'possess' || !detail.need || npc.life?.n?.uuid !== citizen.uuid) return;
        clearTimeout(timer);
        removeEventListener('koop:act', onNeeds);
        resolve();
      }
      const timer = setTimeout(() => {
        removeEventListener('koop:act', onNeeds);
        reject(Error('Missing initial needs for the selected citizen'));
      }, 45000);
      addEventListener('koop:act', onNeeds);
    });
    await Promise.all([needsReady, npc.liveAs(citizen, true, 8 + 59 / 60)]);
    if (npc.life?.n?.uuid !== citizen.uuid) throw Error('Citizen switch failed');
  });
  // The portrait arrives asynchronously. Capturing just one face changes the width of the name button.
  await page.waitForFunction(() => window.__game.avatar?.portraitImage &&
    document.querySelector('#life-pill canvas:not([hidden])')?.getBoundingClientRect().width > 0 &&
    document.querySelector('#life-pill .explore-name b') && document.querySelector('#hud-time #nw-pill'));
  // The HUD checks for a new portrait once a second and hides the canvas while it redraws.
  // Let two refreshes pass with the same portrait before measuring the name button.
  const portrait = await page.evaluateHandle(() => {
    const canvas = document.querySelector('#life-pill canvas');
    const state = { canvas, changed: performance.now() };
    state.observer = new MutationObserver(() => { state.changed = performance.now(); });
    state.observer.observe(canvas, { attributes: true, attributeFilter: ['hidden'] });
    return state;
  });
  await page.waitForFunction(state => {
    const image = window.__game.avatar.portraitImage;
    if (state.image !== image) {
      state.image = image;
      state.changed = performance.now();
    }
    return image && !state.canvas.hidden && state.canvas.getBoundingClientRect().width > 0 &&
      performance.now() - state.changed >= 2000;
  }, portrait, { timeout: 30000 });
  const stableSince = await portrait.evaluate(state => state.changed);
  // Keep the same label and indicators in both builds.
  await page.evaluate(() => {
    window.__loopHook = () => {};
    // Start the visible need meters at the game's default in both fresh profiles.
    const life = window.__game.life;
    // Consume the clock change from selecting a citizen before resetting
    // the meters. The one-second life timer can run during capture.
    life.needStep();
    life.act('possess', { need: Object.fromEntries(Object.keys(life.state.n).map(key => [key, 80])) });
    const name = document.querySelector('#life-pill .explore-name');
    // The clock refreshes and the meters replace their mood span, even during a screenshot.
    function fix(root, html, selector) {
      const sync = () => {
        const el = selector ? root.querySelector(selector) : root;
        if (el && el.innerHTML !== html) el.innerHTML = html;
      };
      sync();
      new MutationObserver(sync).observe(root, { childList: true, characterData: true, subtree: true });
    }
    fix(name.querySelector('[data-pn]'), 'Nam Gyeongmi');
    fix(name.querySelector('b'), 'Lv.1');
    fix(document.querySelector('#life-pill .life-meters'), '😆', '.lp-m');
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
  const valid = await portrait.evaluate((state, since) => {
    state.observer.disconnect();
    return state.changed === since && state.image === window.__game.avatar.portraitImage &&
      !state.canvas.hidden && state.canvas.getBoundingClientRect().width > 0;
  }, stableSince);
  await portrait.dispose();
  if (!valid) throw Error('Portrait changed during capture');
  if (await page.locator('#ui-clock i').textContent() !== '08:59') throw Error('Clock moved during capture');
  const levels = await page.locator('#life-pill .life-meters i').evaluateAll(bars =>
    bars.map(el => el.style.getPropertyValue('--v')));
  if (levels.length !== 5 || levels.some(value => value !== '80%')) throw Error('Meters changed during capture: ' + levels.join(', '));
  if (await page.locator('#life-pill .lp-m').textContent() !== '😆') throw Error('Mood changed during capture');
  if (await page.locator('#life-pill [data-pn]').textContent() !== 'Nam Gyeongmi' ||
      await page.locator('#life-pill .explore-name b').textContent() !== 'Lv.1' ||
      await page.locator('#nw-pill b').textContent() !== '1') throw Error('Profile or news label changed during capture');
}
