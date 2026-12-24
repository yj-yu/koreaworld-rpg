// Compare the same transport screens in the full game on two local builds.
// npm run ui:visual -- --scenario design-principle/transit.mjs --before ... --after ... --out ...
export const views = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, device, url, side, capture }) {
  page.setDefaultTimeout(120000);
  const before = side === 'before';
  const target = new URL(url);
  target.searchParams.set('lang', 'ko');
  target.searchParams.set('lowspec', '1');
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
  const ready = fn => page.waitForFunction(fn, null, { timeout: 180000 });
  async function start() {
    await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await ready(() => window.__game && document.getElementById('start')?.style.display === 'block');
    await page.locator('#start').click({ timeout: 120000 });
    await ready(() => document.body.classList.contains('explore') && window.__game?.worldFrames >= 2);
  }
  // Set the weekday before boot. Switching the performance clock after
  // boot can give the HUD a negative frame interval and a stale address.
  await page.clock.setSystemTime(new Date('2026-11-23T08:00:00+09:00'));
  await start();
  await page.evaluate(async () => {
    document.querySelector('#uc-skip')?.click();
    const g = window.__game;
    g.clockH = () => 8;
    if (Object.getOwnPropertyDescriptor(g, 'hour')?.set) g.hour = 8;
    await Promise.all([g.ensureSubway(), g.ensureTraffic(), g.ensureInteract(), g.phone()]);
    // Keep both builds in the same stopped, no-passing-bus state.
    // Only stop the world loop. The phone and schedule loaders still run.
    window.__loopHook = () => {};
    // Regional labels load lazily on the first trip outside Seoul.
    await g.streamer.enableKorea();
  });
  async function locate(x, z) {
    await page.evaluate(async ([x, z]) => {
      const g = window.__game;
      // The paused world won't refresh the phone's location line on its
      // own. Use normal travel to update the HUD, then sample the exact
      // platform point even if collision handling nudged the player.
      if (await g.teleport(x, z) === false) throw Error('Location change failed');
      for (const a of g.traffic?.agents || []) if (a.isBus) a.active = false;
      Object.assign(g.st.pos, { x, z });
      g.subway.update(.05, g.st.pos, 0);
    }, [x, z]);
  }
  async function shot(name, selector) {
    await page.waitForTimeout(450);
    await capture(name, selector);
  }
  await locate(-644.13, 1309.21);
  await page.evaluate(() => window.__game.subway.toggleModal(true));
  await ready(() => document.querySelector('#sm-list .sm-row'));
  await shot('metro', '#seoul-metro-modal');
  if (!before) {
    await page.locator('#sm-plan').click({ timeout: 30000 });
    await ready(() => document.querySelector('.tp-stops select'));
    await page.evaluate(() => {
      const fields = document.querySelectorAll('.tp-stops select');
      fields[1].value = 'seoul-stn';
      fields[3].value = 'gangnam';
      document.querySelector('.tp-times select').value = '1';
      document.querySelector('.tp-times input').value = '08:00';
      document.querySelector('.tp-modes button:last-child').click();
    });
    await ready(() => document.querySelector('.tp-summary')?.textContent.includes('08:34'));
    await page.evaluate(() => {
      const content = document.querySelector('.tp-content'), bar = document.querySelector('.tp-actions');
      if (innerWidth > 850 || (innerWidth >= 700 && innerHeight <= 580)) {
        const actions = [...bar.querySelectorAll('button')];
        const visible = el => {
          const r = el.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth &&
            r.height >= (innerWidth > 850 ? 40 : 44) && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        };
        if (actions.length !== 2 || !actions.every(visible) ||
            document.querySelector('.tp-summary').getBoundingClientRect().bottom > innerHeight)
          throw Error('Navigation buttons or arrival hidden');
        const legs = [...content.querySelectorAll('details')];
        for (const step of legs) step.open = true;
        content.scrollTop = content.scrollHeight;
        if (!actions.every(visible) || document.querySelector('.tp-steps').getBoundingClientRect().bottom >
            content.getBoundingClientRect().bottom + 1) throw Error('Expanded itinerary clipped');
        for (const step of legs) step.open = false;
        content.scrollTop = 0;
        return;
      }
      if (innerHeight < 640) return;
      const bottom = bar.getBoundingClientRect();
      if (bottom.bottom > innerHeight || !bottom.height) throw Error('Navigation controls below the screen');
      const route = document.querySelector('.tp-map svg');
      if (innerHeight >= 840 && route.getBoundingClientRect().bottom > bottom.top + 1) throw Error('Transfer map hidden below navigation controls');
      if (innerWidth >= 390 && innerHeight >= 840 && document.querySelector('.tp-info').getBoundingClientRect().bottom > bottom.top + 1)
        throw Error('Route notes clipped before scrolling');
      if (innerWidth <= 540 && [...document.querySelectorAll('.tp-panel :is(button,input,select)')].some(el => el.getBoundingClientRect().height < 44))
        throw Error('Transit control below 44px on a narrow screen');
      if (!route.textContent.includes('사당')) throw Error('Missing transfer station');
      if (document.querySelector('.tp-times input').getBoundingClientRect().width < 116) throw Error('Departure time clipped');
      if ([...bar.querySelectorAll('button')].some(btn => parseFloat(getComputedStyle(btn).fontSize) < 14)) throw Error('Navigation button text too small');
      content.scrollTop = content.scrollHeight;
      const end = document.querySelector('.tp-info').getBoundingClientRect().bottom;
      if (end > bottom.top + 1) throw Error('Route notes below navigation controls');
      content.scrollTop = 0;
    });
  }
  // The stock map is the last available step before adding directions.
  await shot('directions', '#seoul-metro-modal');
  await page.evaluate(() => window.__game.subway.toggleModal(false));

  async function phone(app, name) {
    await page.evaluate(async id => (await window.__game.phone()).go(id), app);
    await ready(() => {
      const root = document.querySelector('#ph.on');
      return root && root.innerText.length > 22 && !/불러오는 중|Loading/.test(root.innerText);
    });
    const city = name === 'busan' ? /부산/ : name === 'ulsan' ? /울산/ : /(중구|용산구).*서울/;
    const label = await page.locator('#ph .ph-pl').textContent();
    if (!city.test(label)) throw Error(`Unexpected place for ${name}: ${label}`);
    if (!before) {
      const board = await page.locator('#ph').innerText();
      if (name === 'rail' && (!board.includes('서울역') || board.includes('서울역역'))) throw Error('Station label');
      if (name === 'bus' && (!board.includes('02006') || !board.includes('103'))) throw Error('Bus platform');
      if (name === 'busan' && (!board.includes('서면') || board.includes('복정역'))) throw Error('Busan board');
      if (name === 'ulsan' && !board.includes('5001')) throw Error('Ulsan bus');
      if (name === 'busan') {
        // A bus-style row in the subway app used to put green text on green.
        // The phone replaces rows on refresh. Query and measure in one browser task.
        await ready(() => document.querySelector('#ph.on .bus-time b')?.offsetWidth > 0);
        const readable = await page.evaluate(() => {
          const eta = document.querySelector('#ph.on .bus-time b');
          const lum = rgb => rgb.match(/\d+/g).slice(0, 3).reduce((sum, byte, i) => {
            const v = +byte / 255;
            return sum + [.2126, .7152, .0722][i] * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
          }, .05);
          const ink = getComputedStyle(eta).color, card = getComputedStyle(eta.closest('.card'));
          const colors = card.backgroundImage.match(/rgb\([^)]+\)/g) || [card.backgroundColor];
          if (![ink, ...colors].every(c => /^rgb\(/.test(c)))
            throw Error('Unexpected colors for regional times ' + [ink, ...colors].join(' / '));
          const text = lum(ink);
          return colors.every(c => Math.max(text, lum(c)) / Math.min(text, lum(c)) >= 4.5);
        });
        if (!readable) throw Error('Low contrast on regional arrival times');
      }
    }
    await shot(name, '#ph');
    if (!before && name === 'busan') {
      // The phone search must open directions with both local endpoints.
      await page.locator('#ph-q').fill('해운대');
      await page.locator('#ph-l button').filter({ hasText: '해운대역' }).first().click();
      await ready(() => {
        const fields = document.querySelectorAll('.tp-stops select');
        return fields[1]?.value === 'kr-s2601-119' && fields[3]?.value === 'kr-s2602-203'
          && document.querySelector('.tp-summary')?.textContent.includes('도착');
      });
      await page.evaluate(() => window.__game.subway.toggleModal(false));
    }
    await page.evaluate(async () => (await window.__game.phone()).close());
    await page.waitForTimeout(500);
  }
  await phone('sub', 'rail');
  await locate(-454, 1222.7);
  await phone('bus', 'bus');
  await page.evaluate(async () => {
    const ci = await window.__game.ensureInteract();
    await ci.run({ kind: 'bus', s: { name: '서울역버스환승센터' }, x: -454, z: 1222.7 });
  });
  await ready(() => document.querySelector('.ci-panel .ci-row')?.offsetHeight);
  if (!before) {
    const panel = await page.locator('.ci-panel').innerText();
    if (!panel.includes('02006 예상 도착') || !panel.includes('103 → 숭례문') ||
        !panel.includes('배차 기준으로만') || panel.includes('다니는 버스가 없어요'))
      throw Error('Distinguish scheduled arrivals from vehicles in view');
    // The action and close button should fit before scrolling, even when
    // a short landscape screen can only show part of the timetable.
    const problem = await page.locator('.ci-panel .ci-card').evaluate((card, touch) => {
      const box = card.getBoundingClientRect();
      const wait = card.querySelector('.ci-row').getBoundingClientRect();
      const close = card.querySelector('.ci-x').getBoundingClientRect();
      // Shared control sizes in design-principle/README.en.md.
      if (wait.height < (touch ? 44 : 40) || Math.min(close.width, close.height) < (touch ? 44 : 36))
        return 'Bus stop action size';
      if (close.top - wait.bottom < 6) return 'Bus stop action spacing';
      for (const r of [wait, close]) {
        if (r.top < Math.max(box.top, 0) || r.bottom > Math.min(box.bottom, innerHeight)
          || r.left < Math.max(box.left, 0) || r.right > Math.min(box.right, innerWidth))
          return 'Bus stop actions clipped';
      }
    }, views[device][2]);
    if (problem) throw Error(problem);
    const quit = page.locator('.ci-panel .ci-x');
    if (device === 'pc') await quit.click();
    else await quit.tap();
    await ready(() => !document.querySelector('.ci-panel .ci-card'));
  } else await page.evaluate(async () => (await window.__game.ensureInteract()).close());
  // Reopen the same stop with an unnumbered local bus five metres away.
  // Only this paused comparison uses a fixed vehicle, so the two builds agree.
  await page.evaluate(async () => {
    const g = window.__game, ci = await g.ensureInteract();
    const bus = g.traffic.agents.find(a => a.isBus && !a.off);
    if (!bus) throw Error('Missing bus for the arrival board');
    const { active, respawn, showNo, showName, motion } = bus;
    const x = motion[4], z = motion[6];
    try {
      Object.assign(bus, { active: true, respawn: 0, showNo: '', showName: '시내버스 (노선 추정)' });
      motion[4] = -459;
      motion[6] = 1222.7;
      await ci.run({ kind: 'bus', s: { name: '서울역버스환승센터' }, x: -454, z: 1222.7 });
    } finally {
      motion[4] = x;
      motion[6] = z;
      Object.assign(bus, { active, respawn, showNo, showName });
    }
  });
  const nearby = page.locator('.ci-panel .ci-sub').filter({ hasText: '시내버스 (노선 추정)' });
  await nearby.scrollIntoViewIfNeeded();
  if (!before && (await nearby.innerText()) !== '시내버스 (노선 추정), 약 1분 뒤 도착 (5m)')
    throw Error('Missing bus number should not leave a suffix');
  await shot('stop', '.ci-panel');
  await page.evaluate(async () => (await window.__game.ensureInteract()).close());
  await locate((129.05917 - 126.978) * 88237.38064, (37.5665 - 35.15778) * 110950);
  await phone('sub', 'busan');
  await locate((129.138875 - 126.978) * 88237.38064, (37.5665 - 35.551145) * 110950);
  await phone('bus', 'ulsan');

  // Reload to restore the normal game clock. Choose the same citizen
  // at one tenth of the morning commute in that day's routine.
  await start();
  const frame = await page.evaluate(async () => {
    const g = window.__game;
    document.querySelector('#uc-skip')?.click();
    const npc = await g.ensureNpc();
    await npc.readyPromise;
    const citizen = npc.citizens.find(n => n.uuid === '13b27fa18d494da8a8d55e48028ca849');
    const slot = citizen?.plan?.find(b => b[2] === 'commute_transit' && b[0] < 12);
    if (!slot) throw Error('Missing morning commute');
    await npc.liveAs(citizen, true, slot[0] + (slot[1] - slot[0]) * .1);
    return g.worldFrames;
  });
  await page.waitForFunction(f => window.__game.worldFrames >= f + 20 &&
    document.querySelector('#hud-me[data-activity="commute_transit"] .hm-a'), frame, { timeout: 120000 });
  await ready(() => window.__game.place()[1] === '중구');
  if (!before) await ready(() => document.querySelector('#hud-me .hm-n')?.textContent.includes('환승'));
  // Use the location button itself so the changing text can move freely.
  if (!await page.locator('#hud.xp').count()) {
    const hud = page.locator('#hud');
    if (device === 'pc') await hud.press('Enter');
    else await hud.tap();
  }
  await ready(() => document.querySelector('#hud.xp #hud-me')?.innerText.includes('출퇴근길'));
  if (!before && !(await page.locator('#hud-me').innerText()).includes('가산디지털단지')) throw Error('Commute destination');
  await page.evaluate(() => { window.__loopHook = () => {}; });
  await shot('commute', '#hud');
}
