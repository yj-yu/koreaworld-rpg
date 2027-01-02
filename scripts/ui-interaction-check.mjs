// Exercise the same running world as the layout scanner. No reference images.
import assert from 'node:assert/strict';

export async function checkWalk(page, touch) {
  await page.waitForFunction(() => window.__game.st.mode === 'walk' &&
    !document.body.matches('.ui-modal,.ui-quiet,.map-open') && !document.querySelector('#ui-menu.open,#ph.on,#ph.stowing,#ph.pending'),
  null, { timeout: 15000 });
  await page.locator(touch ? '#mb-stick' : '#menu-btn').waitFor({ state: 'visible', timeout: 10000 });
  await page.evaluate(touch => {
    const controls = touch ? ['#mb-stick', '#mb-btn-jump'] : ['#menu-btn'];
    for (const sel of controls) {
      const el = window.__uo.shown(sel);
      const { x, y, width, height } = el.getBoundingClientRect();
      const cx = x + width / 2, cy = y + height / 2;
      if (x < 0 || y < 0 || x + width > innerWidth || y + height > innerHeight ||
          !el.contains(document.elementFromPoint(cx, cy))) {
        const over = document.elementFromPoint(cx, cy), box = over?.closest('[id]');
        throw Error('unreachable after close: ' + sel + ' at ' + [x, y].map(Math.round) + ', covered by ' + (box ? '#' + box.id : over?.tagName) + ' "' + (over?.textContent || '').slice(0, 40) + '"');
      }
      if (touch && (cy < innerHeight / 2 || (cx < innerWidth / 2) !== (sel === '#mb-stick')))
        throw Error('walking control in wrong corner: ' + sel);
    }
  }, touch);
}

// Waiting at a bus stop puts a line of up to three rows and three buttons under
// the place card. Start citizens are rarely at a stop, so lay one out here.
async function checkBusLine(page, portrait) {
  const line = await page.evaluateHandle(returning => {
    const real = document.getElementById('bus-bar'), next = real?.nextSibling;
    real?.remove();
    const bar = document.createElement('div'), text = document.createElement('span'), row = document.createElement('div');
    bar.id = 'bus-bar';
    bar.dataset.fold = 1;
    bar.translate = false;
    bar.style.position = 'fixed'; // as in traffic-ext/bus-boarding.js, whose styles load with the first stop
    const ko = document.documentElement.lang === 'ko';
    text.innerHTML = ko
      ? '선릉역 8번 출구<small style="display:block">146번 버스 약 3분 뒤 도착, 341번 6분, 360번 11분</small>'
      : 'Seolleung Station Exit 8<small style="display:block">Bus 146 in about 3 min, Bus 341 in 6 min, Bus 360 in 11 min</small>';
    row.style.display = 'flex';
    const labels = ko ? ['다음 버스까지 건너뛰기', '행선지: 강남', '버스가 오면 타기'] : ['Skip to the bus', 'To: Gangnam', 'Board when it comes'];
    for (const textContent of labels) row.append(Object.assign(document.createElement('button'), { textContent }));
    bar.append(text, row);
    document.body.append(bar);
    function measure() {
      const found = [];
      const port = document.body.classList.contains('mb-port');
      const at = bar.getBoundingClientRect();
      const parts = [text, ...row.children].map(e => {
        const r = e.getBoundingClientRect();
        if (e === text) return r;
        // A landscape label can clear Punch while its tap target covers it.
        // Check the expanded targets in both orientations.
        if (!e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
          found.push('unreachable bus button ' + e.textContent);
        const tap = getComputedStyle(e, '::after');
        return new DOMRect(r.left + parseFloat(tap.left), r.top + parseFloat(tap.top),
          r.width - parseFloat(tap.left) - parseFloat(tap.right), r.height - parseFloat(tap.top) - parseFloat(tap.bottom));
      });
      if (!at.width || at.top < 0 || at.bottom > innerHeight) found.push('bus line outside viewport');
      const taps = parts.slice(1);
      for (const [i, b] of taps.entries()) {
        if (!(b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight))
          found.push('bus tap target outside viewport');
        for (const a of taps.slice(0, i))
          if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
            found.push('bus tap targets overlap');
      }
      if (port) {
        const edge = document.querySelector('#mb-ctx').getBoundingClientRect().left;
        for (const b of parts) if (!(b.left >= 0 && b.right <= edge && b.bottom <= innerHeight)) found.push('bus line crosses context column ' + [b.left, b.right, edge]);
      }
      for (const el of document.querySelectorAll('#mb-stick, #npc-life-btn, #explore-plan, #mb-actions button, #mb-ctx button')) {
        const a = el.getBoundingClientRect();
        const b = a.width && parts.find(b => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom);
        if (b) found.push('#' + el.id + ' ' + [a.left, a.top, a.right, a.bottom].map(Math.round) + ' at ' + [b.left, b.top, b.right, b.bottom].map(Math.round));
      }
      return found;
    }
    let first = returning ? ['missing portrait resize'] : [];
    const onResize = () => { first = measure().map(hit => 'on resize: ' + hit); };
    if (returning) addEventListener('resize', onResize, { once: true });
    return {
      check: () => [...first, ...measure()],
      restore() {
        removeEventListener('resize', onResize);
        bar.remove();
        if (real) document.body.insertBefore(real, next?.isConnected ? next : null);
      },
    };
  }, !!portrait);
  try {
    if (portrait) {
      await page.setViewportSize(portrait);
      await page.locator('body.mb-port').waitFor({ timeout: 10000 });
      await checkWalk(page, true);
    }
    // The clearance measurement includes visible content extending past the place card.
    await page.waitForFunction(() => {
      let right = 0;
      for (const el of document.querySelectorAll('#hud, #npc-life-btn')) {
        if (!el.offsetHeight || !el.checkVisibility({ visibilityProperty: true })) continue;
        right = Math.max(right, el.getBoundingClientRect().right);
        if (getComputedStyle(el).overflowY === 'visible') {
          const content = document.createRange();
          content.selectNodeContents(el);
          const bounds = content.getBoundingClientRect();
          if (bounds.height) right = Math.max(right, bounds.right);
        }
      }
      const measured = parseFloat(document.body.style.getPropertyValue('--plan-r'));
      return right > 0 && Math.abs(measured - right) < 3;
    }, null, { timeout: 20000 });
    const hit = await line.evaluate(l => l.check());
    assert.deepEqual(hit, [], 'the bus line lies over ' + hit);
  } finally {
    await line.evaluate(l => l.restore());
    await line.dispose();
  }
}

// Tap the real toolbar entries in their shared PC / touch order, not a game API.
export async function checkScreens(page, touch, sample) {
  const tools = page.locator((touch ? '#mb-top' : '#topbar') + ' > .explore-tool:not(#car-btn)'); // 25차: 데스크톱만 있는 차 단추는 순서에서 뺀다
  const press = locator => touch ? locator.tap({ timeout: 45000 }) : locator.click({ timeout: 45000 });
  const screens = [
    ['life', '#life-win .lf-x'], ['people', '#npc-drawer #ni-close'],
    ['quests', '#quest-modal .qclose'], ['search', '#sw-srch #sw-x'],
  ];
  for (const [i, [name, close]] of screens.entries()) {
    await press(tools.nth(i));
    const button = page.locator(close);
    await button.waitFor({ timeout: 30000 });
    await sample(name);
    // The live stats view rebuilds its close button while updating. Use a
    // real pointer at the visible button centre, independent of DOM identity.
    const { x, y } = await page.waitForFunction(sel => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      return el.contains(document.elementFromPoint(x, y)) && { x, y };
    }, close, { timeout: 20000 }).then(handle => handle.jsonValue());
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await button.waitFor({ state: 'hidden', timeout: 15000 });
    await checkWalk(page, touch);
  }
}

// Run the real station update at a known station in both states. An empty
// street or CSS hiding the legacy prompt must not make this test pass.
export async function checkStation(page, driving) {
  await page.waitForFunction(() => window.__game.subway?.nearestStation, null, { timeout: 30000 });
  await page.evaluate(driving => {
    const { st, subway } = window.__game;
    const prompt = document.querySelector('#seoul-metro-prompt');
    if (!prompt || st.mode !== (driving ? 'drive' : 'walk')) throw Error('station setup failed');
    try {
      subway.update(0, subway.nearestStation);
      if (subway.nearestDist >= 45 || (prompt.style.display === 'block') !== !driving)
        throw Error('unexpected station action in ' + st.mode);
      if (driving && (prompt.getClientRects().length || document.querySelector('#explore-use:not([hidden])')))
        throw Error('station prompt or walking interaction while driving');
    } finally {
      subway.update(0, st.pos);
    }
  }, driving);
}

const extras = ['#mb-ctx .mb-cap:not(#mb-btn-view)', '#mb-btn-view', '#mb-btn-veh-cycle', '#mb-btn-auto'];
export async function checkDriving(page, touch, racing) {
  // Mobile driving controls sync every 0.5 game seconds. Advance simulation,
  // then wait for a real HUD frame even on software WebGL.
  const frame = await page.evaluate(() => {
    const g = window.__game;
    if (document.body.classList.contains('mb-touch')) g.tick(12, .05);
    return g.worldFrames;
  });
  await page.waitForFunction(f => window.__game.worldFrames > f, frame, { timeout: 60000 });
  const check = (sel, visible) => page.locator(sel).waitFor({
    state: visible ? 'visible' : 'hidden', timeout: 30000,
  });
  await check('#speed', true);
  await check('#speed .nitro', true);
  if (touch) {
    for (const control of extras) {
      assert.equal(await page.locator(control).count(), 1, 'missing driving control ' + control);
      await check(control, !racing);
    }
    await check('#mb-gas', true);
    await check('#mb-brake', true);
    await page.evaluate(() => {
      // A visible pedal can still cut a translated label or squeeze it into tiny type.
      for (const id of ['mb-brake', 'mb-gas', 'mb-drive-mode']) {
        const button = document.getElementById(id), text = document.createRange();
        text.selectNodeContents(button);
        const box = button.getBoundingClientRect(), lines = [...text.getClientRects()];
        if (!button.textContent.trim() || !lines.length || parseFloat(getComputedStyle(button).fontSize) < 14 ||
            lines.some(r => r.x < box.x - 1 || r.right > box.right + 1 || r.y < box.y - 1 || r.bottom > box.bottom + 1))
          throw Error(id + ' label does not fit: ' + button.textContent);
      }
    });
    await check('#mb-btn-jump', true);
  }
  assert.equal(await page.evaluate(() => window.__game.st.mode), 'drive');
}

export async function checkRace(page, touch, sample) {
  const race = await page.evaluate(() => window.__game.startRace(undefined, { skipCountdown: true }));
  assert.ok(race?.id, 'race failed to start');
  await checkDriving(page, touch, true);
  const menu = page.locator('#rc-act summary');
  const press = async locator => touch ? locator.tap({ timeout: 15000 }) : locator.click({ timeout: 15000 });
  await menu.waitFor({ timeout: 15000 });
  // The slow-device prompt used to take the tap meant for the race menu.
  const offer = page.locator('#ui-lite');
  if (touch) {
    await page.evaluate(() => window.__game.offerLite());
    assert.equal(await offer.count(), 1);
    assert.ok(await offer.isHidden(), 'quality offer covers the race');
  }
  await sample('race');
  await press(menu);
  await page.locator('#rc-r').waitFor({ timeout: 10000 });
  await sample('race-options');
  await page.evaluate(() => { window.__uo.tag = 'race-ended'; });
  await press(page.locator('#rc-x'));
  await page.locator('#rc-hud').waitFor({ state: 'hidden', timeout: 15000 });
  await checkDriving(page, touch, false);
  if (touch) assert.equal(await offer.locator('button').count(), 2, 'keep both quality choices after racing');
  await sample('race-ended');
}

export async function checkHome(page, touch, sample) {
  await page.evaluate(async () => {
    if (document.querySelector('#hud.xp')) document.querySelector('#where').click();
    const ready = window.__game.enterHome();
    const loading = document.querySelector('#room-transition[open]');
    if (!loading?.querySelector('[role=status]')?.textContent || !loading.querySelector('strong')?.textContent)
      throw Error('missing home loading screen');
    await ready;
    if (loading.isConnected) throw Error('home loading screen did not close');
  });
  const exit = page.locator('body.hm-in #hm-ui [data-u="0"]');
  await exit.waitFor({ timeout: 30000 });
  await page.locator('#mini').waitFor({ timeout: 10000 });
  await sample('home');
  // A button can fit while a single letter of "Clothes" wraps underneath.
  const split = await page.locator('#hm-ui button[data-u] small').evaluateAll(labels => {
    const range = document.createRange();
    return labels.filter(label => {
      if (/\s/.test(label.textContent.trim())) return false;
      range.selectNodeContents(label);
      const lines = range.getClientRects();
      return lines.length > 1 && lines[lines.length - 1].top >= lines[0].bottom - 1;
    }).map(label => label.textContent);
  });
  assert.deepEqual(split, [], 'home control splits a single word across lines');
  // A forced single line still has to fit the tap target with fallback fonts.
  const clipped = await page.locator('#hm-ui button[data-u] small').evaluateAll(labels =>
    labels.filter(el => el.offsetWidth && el.scrollWidth > el.clientWidth + 1).map(el => el.textContent));
  assert.deepEqual(clipped, [], 'home label spills out of its control');
  // Indoors the radar opens an enlarged local map, never the travel map that teleports.
  if (touch) await page.locator('#mini').tap({ timeout: 45000 });
  else await page.locator('#mini').click({ timeout: 45000 });
  await page.locator('#near-map[open] canvas').waitFor({ timeout: 15000 });
  assert.ok(await page.evaluate(() => {
    const c = document.querySelector('#near-map canvas'), r = c.getBoundingClientRect();
    return !window.__game.map.bigOpen && document.getElementById('nm-title').textContent.trim() &&
      r.width > document.getElementById('mini').getBoundingClientRect().width * 2 &&
      r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight &&
      new Set(c.getContext('2d').getImageData(0, 0, c.width, c.height).data).size > 8;
  }), 'indoor map is not enlarged, named and drawn');
  // A long home name must be cut, not widen the map past the screen and take the close button with it.
  assert.ok(await page.evaluate(() => {
    const t = document.getElementById('nm-title'), was = t.textContent;
    t.textContent = 'Long home name '.repeat(12);
    const r = document.querySelector('#near-map .nm-x').getBoundingClientRect();
    t.textContent = was;
    return r.left >= 0 && r.right <= innerWidth;
  }), 'a long name pushes the close button off the indoor map');
  await sample('home-map');
  if (touch) await page.locator('#near-map .nm-x').tap({ timeout: 15000 });
  else await page.keyboard.press('Escape');
  await page.locator('#near-map').waitFor({ state: 'hidden', timeout: 10000 });
  assert.ok(await page.evaluate(() => window.__game.st.home?.active && !document.querySelector('#ui-menu.open')), 'closing the map left the room or opened the menu');
  if (touch) await exit.tap({ timeout: 45000 });
  else await exit.click({ timeout: 45000 });
  await page.locator('body.hm-in').waitFor({ state: 'detached', timeout: 15000 });
  await checkWalk(page, touch);
}

// A car left within 9 m is boarded on foot: walk round it, open the door, sit down (public/carjack/carjack.js board). That is up to
// 5.8 s of game time and a frame moves at most 0.05 s, so at the 8 fps of this check it takes up to 16 s. Count the frames instead
// of the seconds: 200 are enough on any machine. A press that starts nothing still fails after 15 s.
async function checkBoarding(page) {
  const result = await page.waitForFunction(() => {
    const g = window.__game, t = window.__boarding ||= { at: performance.now(), frame: g.worldFrames };
    if (g.st.mode === 'drive') return 'drive';
    if (g.cj?.busy) return g.worldFrames - t.frame > 200 && 'still getting in after 200 frames';
    return performance.now() - t.at > 15000 && 'nothing happened in 15 s';
  }, null, { timeout: 90000 }).then(h => h.jsonValue());
  await page.evaluate(() => { delete window.__boarding; });
  if (result !== 'drive') throw Error('the vehicle button did not start a drive: ' + result);
}

// PR path. Keep one world per device and language, sampling on state changes.
export async function checkJourney(page, touch, sample) {
  const press = (sel, timeout = 15000) => touch ? page.locator(sel).tap({ timeout }) : page.locator(sel).click({ timeout });
  const areas = (process.env.UI_AREAS || 'all').split(',');
  const all = areas.includes('all');
  const wants = area => all || areas.includes(area);
  for (const area of areas) assert.ok(['all', 'home', 'phone', 'screens', 'map', 'drive'].includes(area), 'Unknown UI area ' + area);
  const menu = touch ? '#mb-menu' : '#menu-btn';
  // An arrival banner hides the guide while it is up. It must come back.
  await page.locator('#ui-coach.open #uc-skip').waitFor({ state: 'visible', timeout: 60000 });
  await press('#ui-coach.open #uc-skip');
  await checkWalk(page, touch);
  await page.locator('#life-pill .explore-name [data-pn]').waitFor({ timeout: 20000 });
  await page.locator('#hud-time #nw-pill').waitFor({ state: 'attached', timeout: 15000 });
  // Force one unread item even when the live feed happens to be empty.
  const news = page.locator('#nw-pill');
  const original = await news.evaluate(el => {
    const state = { hidden: el.hidden, html: el.innerHTML };
    el.hidden = false;
    el.innerHTML = '📰<b>1</b>';
    return state;
  });
  try {
    await page.locator('#ui-clock').waitFor({ timeout: 10000 });
    await news.waitFor({ timeout: 10000 });
    await sample('walk');
  } finally {
    await news.evaluate((el, state) => {
      el.hidden = state.hidden;
      el.innerHTML = state.html;
    }, original);
  }
  if (touch) {
    const portrait = page.viewportSize();
    await page.setViewportSize({ width: 844, height: 390 });
    await page.locator('body.mb-land').waitFor({ timeout: 10000 });
    await checkWalk(page, true);
    await checkBusLine(page);
    await page.setViewportSize({ width: 667, height: 375 });
    await checkBusLine(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await sample('landscape');
    await checkBusLine(page, portrait);
  }
  if (wants('drive')) await checkStation(page, false);
  if (wants('home')) {
    await page.waitForFunction(() => typeof window.__game.enterHome === 'function', null, { timeout: 20000 });
    await checkHome(page, touch, sample);
  }
  if (wants('phone')) {
    await press(touch ? '#mb-phone' : '#phone-btn');
    const messages = page.locator('#ph.on .ph-dk [data-app=msg]');
    await messages.click({ trial: true, timeout: 15000 });
    await sample('phone');
    await press('#ph.on .ph-dk [data-app=msg]');
    await page.locator('#ph.on [data-page=msg]').waitFor({ timeout: 10000 });
    await sample('messages');
    await press('#ph.on .ph-hb');
    await messages.waitFor({ timeout: 10000 });
    await press('#ph.on .ph-hb');
    await checkWalk(page, touch);
  }
  if (all) {
    await press(menu);
    for (const tab of ['quick', 'places', 'set', 'help']) {
      await press('#ui-menu [data-t="' + tab + '"]');
      await page.locator('#ui-menu.open [data-p="' + tab + '"]:not([hidden])').waitFor({ timeout: 10000 });
      await sample('menu-' + tab);
    }
    await press('#ui-menu .ui-x');
    await checkWalk(page, touch);
    if (touch) {
      // While a modal is open the walking controls are hidden. Bring Powers
      // back in time for Escape to return focus, without spending the wish.
      const receipt = () => page.evaluate(() => window.__game.life.state.miracle);
      const before = await receipt();
      await press('#mb-btn-power');
      await press('#mb-powers [data-power=miracle]');
      const dialog = page.locator('#god-miracle');
      await dialog.locator('label').first().tap({ timeout: 15000 });
      await sample('miracle');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'detached', timeout: 5000 });
      assert.equal(await page.evaluate(() => document.activeElement.id), 'mb-btn-power');
      assert.deepEqual(await receipt(), before);
      await checkWalk(page, true);
    }
  }
  if (wants('map')) {
    await press('#mini');
    await page.locator('#bigmap').waitFor({ timeout: 15000 });
    await sample('map');
    // A newly opened map may still be drawing its first tiles. Use the same
    // real click/tap and stability checks as the other full-screen panels.
    await press('#bigmap .map-x', 45000);
    await checkWalk(page, touch);
  }
  if (wants('screens')) await checkScreens(page, touch, sample);
  if (wants('drive')) {
    await press(menu);
    await press('#ui-menu [data-t=quick]');
    if (!await page.locator('#ui-travel').evaluate(e => e.open)) await press('#ui-travel summary');
    await press('#ui-travel [data-a=vehicle]');
    await checkBoarding(page);
    await checkDriving(page, touch, false);
    await checkStation(page, true);
    await sample('drive');
    await checkRace(page, touch, sample);
    if (touch) await press('#mb-btn-car');
    else await page.keyboard.press('KeyF');
    await checkWalk(page, touch);
  }
  if (!touch) {
    await page.keyboard.down('KeyW');
    try {
      await page.waitForFunction(() => window.__game.keys.has('KeyW'), null, { timeout: 5000 });
    } finally { await page.keyboard.up('KeyW'); }
  }
  await sample('walk-restored');
}
