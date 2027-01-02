// The real activity app, local site registration, E prompt and touch/F control.
// Calibration fixture for the river. The terrain and real land-cover cases
// are checked separately by visit-east2.mjs.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const views = { pc: [1280, 720, false], mobile: [390, 844, true] };

async function boot({ touch, lang }) {
  const THREE = await import('/three.module.js');
  const [{ createPhone }, { createCityInteract }, { createVisit }, { mountNearby }] = await Promise.all([
    import('/phone/phone.js'), import('/interact/city-interact.js'), import('/visit/index.js'), import('/ui/nearby.js')
  ]);
  if (touch) document.body.classList.add('mb-touch', 'mb-port');
  window.__god = { s: { gift: true }, sv() {} };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.6, .1, 5000);
  const pos = new THREE.Vector3(0, 0, 0), person = new THREE.Group(), velVec = new THREE.Vector3();
  const st = { pos, mode: 'walk', yaw: 0, camYaw: 0, camPitch: 0, onGround: true, walkPhase: 0 };
  const toLL = (x,z) => [37.5665 - z / 110950, 126.978 + x / 88237.38];
  const toXZ = (lat,lon) => [(lon - 126.978)*88237.38, (37.5665 - lat)*110950];
  const coverAt = (x,z) => Math.abs(x - 64670) < 36 && Math.abs(z + 59745) < 95 ? 3 : 0;
  const ground = (x,z) => coverAt(x,z) === 3 ? 0 : 3;
  const wallet = window.wallet = { state: { won: 100000 }, stats() { return this.state; },
    addWon(n) { if (this.state.won + n < 0) return false; this.state.won += n; return true; } };
  const teleport = async (x,z) => { st.tpFrom = [pos.x, pos.z]; pos.set(x, ground(x,z), z); return true; };
  const empty = () => null, toast = text => window.lastMessage = text;
  const coll = { extra: [], kindAt: () => 0, hits: () => false, warmAt: () => true, roofAt: empty, roadAt: empty };
  const streamer = { collider: coll, roadsOfChunk: () => [], nearestRoad: empty };
  const G = window.__game = { THREE, scene, camera, streamer, coll, st, velVec, toast, teleport, toLL, toXZ, keys: new Set(),
    map: {}, env: {}, heightAt: ground, surfaceAt: ground, coverAt, getPerson: () => person,
    manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 } },
    renderer: { domElement: document.createElement('canvas') }, landmarks: { entries: [] },
    clockH: () => 13, ensureQuests: async () => wallet, weather: { mode: 'clear' },
    ensureSearch: async () => ({ visit: async row => { await teleport(row[3], row[4]); return { ok: true }; } }) };
  G.interact = await createCityInteract({ ...G, traffic: empty, subway: empty, avatar: empty, npc: empty, weather: () => G.weather, quests: G.ensureQuests, guAt: empty });
  const near = mountNearby(G);
  window.useNearby = () => near.use();
  createVisit({ THREE }, scene);
  window.step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      st.seat?.(.05);
      scene.userData.nearby.step(.05, pos);
      G.interact.update(.05);
      near.update(.05);
    }
  };
  if (lang === 'en') { await import('/i18n/i18n.js'); await window.__i18n.enable(); }
  window.phone = await createPhone({ G, THREE, toast });
  phone.toggle(true);
}

export async function run({ page, device, side = 'after', url = 'http://localhost/', capture, lang = 'ko' }) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const touch = device === 'mobile', before = side === 'before';
  const index = readFileSync('index.html', 'utf8');
  const colors = index.match(/:root\s*\{[^}]*--ink-2:[^}]*\}/)?.[0] || '';
  const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>${colors}body{margin:0;background:#18202b}*{box-sizing:border-box}</style>
    <body class="explore"><div id="ph"></div>`;
  const three = new URL(import.meta.resolve('three'));
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== new URL(url).origin) return route.abort();
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: fixture });
    if (pathname === '/three.module.js' || pathname === '/three.core.js')
      return route.fulfill({ path: fileURLToPath(new URL(pathname.slice(1), three)) });
    const path = resolve('public', '.' + pathname);
    if (!path.startsWith(resolve('public') + sep) || !existsSync(path)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ path });
  });
  await page.goto(url);
  const styles = ['src/ui/ui.css', 'src/mobile-touch.css', 'src/ui/exploration.css'];
  for (const path of styles) await page.addStyleTag({ path });
  await page.clock.setFixedTime(new Date('2027-07-03T04:00:00Z'));
  await page.evaluate(boot, { touch, lang });
  if (!capture) await page.evaluate(async () => {
    const { createLife } = await import('/life/life.js');
    __game.npc = { simH: 13 }; // Hold game time still while tapping through the catch.
    await createLife();
  });
  const press = locator => touch ? locator.tap() : locator.click();
  await press(page.locator('[data-app="play"]'));
  const row = page.getByText(lang === 'en' ? /^Ice fishing$/i : '얼음낚시', { exact: true }).first();
  await row.waitFor();
  if (!before) {
    const buttons = page.locator('#ph [data-page=play] .ph-do .btn');
    assert.ok(await buttons.count() > 100);
    assert.deepEqual(await buttons.evaluateAll(all => all.filter(b =>
      b.offsetHeight < 44 || b.offsetWidth < 44 || b.scrollWidth > b.clientWidth + 1
    ).map(b => b.textContent)), [], 'destination tap targets');
    const help = await page.locator('#ph').innerText();
    assert.match(help, lang === 'ko' ? /동작과 요금/ : /action and any fee/);
    assert.match(help, touch ? lang === 'en' ? /hand on the right/ : /오른쪽 손 모양/ : /press F|F 키/);
  }
  await row.scrollIntoViewIfNeeded();
  const listY = () => row.evaluate(e => e.closest('.ph-c').scrollTop);
  const pickedAt = await listY();
  await capture?.('activity-list', '#ph');
  await press(row);
  await page.waitForFunction(() => __game.st.pos.x > 64000);
  await page.evaluate(() => step(25));
  await page.waitForFunction(() => !!__game.visit?.get('icefish'));
  await page.evaluate(() => step(80));
  const snapshot = () => page.evaluate(() => {
    const site = __game.visit.get('icefish');
    return [site?.on, __game.interact.current?.label, site?.hole?.state, wallet.state.won, !!__game.st.seat];
  });
  const entry = await snapshot();
  if (capture) console.log(device, lang, side, entry);
  await capture?.('ice-start', '#explore-use', { allowMissing: true });
  if (before) return;
  assert.equal(entry[0], true);
  assert.equal(entry[3], 100000);
  assert.match(entry[1], lang === 'ko' ? /얼음낚시 연습 시작 \(무료\)/ : /ice fishing \(free\)/i);
  const action = page.locator('#use-action');
  if (touch) await press(action);
  else assert.equal(await page.evaluate(() => useNearby()), true);
  await page.evaluate(() => step(8));
  assert.equal((await snapshot())[2], 'skim');
  for (let i = 0; i < 3; i++) { await press(action); await page.evaluate(() => step(6)); }
  await page.evaluate(() => step(45));
  const waiting = await snapshot();
  assert.deepEqual(waiting.slice(2), ['wait', 100000, true]);
  // Follow the visible cues through one whole fish. Step the regular game
  // loop between actual clicks/taps, without changing bite odds or timers.
  assert.match(waiting[1], lang === 'ko' ? /1초/ : /second/);
  for (let i = 0; i < 11 && (await snapshot())[2] === 'wait'; i++) {
    await press(action);
    await page.evaluate(() => step(20));
  }
  const bite = await snapshot();
  if (!capture) assert.equal(await page.evaluate(() => __game.life.state.n.fun), 80);
  assert.equal(bite[2], 'bite');
  assert.match(bite[1], lang === 'ko' ? /챔질/ : /Strike now/);
  await press(action);
  await page.evaluate(() => step(5));
  for (let n = 5; n > 0; n--) {
    const pull = await snapshot();
    assert.equal(pull[2], 'pull');
    assert.ok(pull[1].includes(String(n)));
    await press(action);
    await page.evaluate(() => step(5));
  }
  const lifting = await snapshot();
  assert.deepEqual(lifting.slice(2), ['done', 100000, true]);
  assert.match(lifting[1], lang === 'ko' ? /올리는 중/ : /Landing the trout/);
  await press(action); // queued last pull while the fish is still in the hole
  await page.evaluate(() => step(7));
  const ready = await snapshot();
  assert.deepEqual(ready.slice(2), ['done', 100000, true]);
  assert.match(ready[1], lang === 'ko' ? /다시 미끼/ : /lure down again/);
  await press(action);
  await page.evaluate(() => step(7));
  assert.deepEqual((await snapshot()).slice(2), ['sink', 100000, true]);
  if (!capture) assert.deepEqual(await page.evaluate(() => [
    __game.life.state.n.fun, JSON.parse(localStorage.getItem('seoulworld-rpg.life.v1')).n.fun,
  ]), [95, 95], 'one practice catch restores fun exactly once and saves it');
  await page.evaluate(() => { __game.keys.add('KeyW'); step(10); __game.keys.clear(); });
  assert.equal((await snapshot())[4], false);
  // A day ticket from the selected gate takes the same visitor all the
  // way into the room. They can leave and go back in on the same ticket.
  if (touch && !capture) {
    await page.evaluate(async () => {
      const { createCaves } = await import('/caves/index.js');
      const g = window.__game;
      createCaves(g, g.scene);
      phone.toggle(true);
    });
    // Return to the same part of the directory, even after the first
    // catch. The destination list is rebuilt when the phone opens.
    assert.ok(pickedAt > 0 && Math.abs(await listY() - pickedAt) <= 1, 'lost the selected activity on return');
    await press(page.getByText('환선굴', { exact: true }).first());
    await page.waitForFunction(() => __game.st.activityTrip?.name === '환선굴');
    await page.evaluate(() => step(24));
    await page.waitForFunction(() => !!__game.scene.userData.caves.get('hwanseon')?.it);
    await page.evaluate(() => step(18));
    assert.match((await snapshot())[1], /환선굴 바로 입장 .*4,500원/);
    assert.equal((await snapshot())[3], 100000);
    for (let i = 0; i < 2; i++) {
      if (i === 1) await page.evaluate(async () => {
        const { createMobileTouch } = await import('/mobile/mobile.js');
        const g = __game;
        g.mobile = createMobileTouch({ st: g.st, keys: g.keys });
      });
      await press(action);
      await page.waitForFunction(() => __game.st.home?.active && !!__game.st.seat);
      assert.equal((await snapshot())[3], 95500);
      await page.evaluate(() => step(12));
      assert.match((await snapshot())[1], /밖으로 나가기/);
      if (i === 1) {
        // Keep the stick against the barrier through a touch press and landing.
        await page.evaluate(() => {
          __game.mobile.setLeftStick(1, 0);
          step(16);
          document.querySelector('#mb-btn-jump').addEventListener('pointerdown', () => step(1), { once: true });
        });
        const jump = page.locator('#mb-btn-jump');
        assert.ok(await jump.isVisible());
        assert.equal(await page.locator('#mb-btn-car').isVisible(), false);
        const btn = await jump.boundingBox(), bar = await page.locator('#cv-ui').boundingBox();
        assert.ok(bar.y + bar.height <= btn.y, 'exit controls must leave the jump button clear');
        await press(jump);
        assert.deepEqual(await page.evaluate(() => {
          const g = __game, { walker: c, route: r } = g.scene.userData.caves.get('hwanseon').it.room;
          const height = () => Math.round((c.y - r.y(c.s)) * 100);
          const up = !g.st.onGround && g.st.vy > 0;
          g.mobile.setLeftStick(1, 0);
          step(16);
          const rail = height();
          g.mobile.setLeftStick(-1, 0);
          step(16);
          g.mobile.dispose();
          delete g.mobile;
          document.body.classList.add('mb-touch', 'mb-port');
          return [up, rail, height(), g.st.onGround, g.keys.has('Space')];
        }), [true, 105, 0, true, false]);
      }
      await press(page.locator('#cv-ui button').filter({ hasText: '밖으로 나가기' }));
      await page.waitForFunction(() => !__game.st.home && !__game.st.seat);
      await page.evaluate(() => step(8));
      assert.equal((await snapshot())[1], '환선굴에 들어가기');
    }
    // The first arrow must remain visible above the hand button on small phones.
    const viewport = page.viewportSize();
    await page.setViewportSize({ width: 320, height: 568 });
    await page.evaluate(async () => {
      const { LINE } = await import('/visit/namsangol.js');
      const g = __game;
      g.streamer.isChunkLoaded = g.coll.hasRoad = () => true;
      await g.teleport(LINE.x, LINE.z + .28);
      step(12);
    });
    await page.waitForFunction(() => !!__game.visit.get('namsangol'));
    await page.evaluate(() => {
      __game.visit.live.get('namsangol').kit.kst = () => new Date('2027-07-03T12:00:00Z');
      step(15);
    });
    assert.match(await action.textContent(), /투호 던지기/);
    await press(action);
    await page.waitForFunction(() => { step(8); return !!document.querySelector('.ng-m'); });
    await page.evaluate(() => step(6));
    const meter = await page.locator('.ng-m').boundingBox(), hand = await action.boundingBox();
    assert.match(await action.textContent(), /화살 놓기/);
    assert.ok(meter.y >= 0 && meter.y + meter.height + 6 <= hand.y, 'tuho aim and release must not overlap');
    await page.evaluate(() => { __game.visit.get('namsangol').stop(); step(4); });
    await page.setViewportSize(viewport);
  }
  if (!capture) {
    // A place may only be named on a destination button, not in the title.
    const markup = index.match(/<div id="topbar"[\s\S]*?(?=<div id="loading")/)[0];
    await page.evaluate(async html => {
      phone.toggle(false);
      const host = document.createElement('div');
      host.innerHTML = html;
      host.hidden = true;
      host.querySelector('#ph')?.remove();
      document.body.append(host, host.querySelector('#ui-menu'), host.querySelector('#ui-coach'));
      const { createUi } = await import('/ui/menu.js');
      const g = __game;
      g.ui = createUi({ ...g, P: g.st.pos, anyOpen: () => false });
      g.ui.open('help');
    }, markup);
    await page.locator('#ui-help [data-jump]').first().waitFor({ state: 'attached' });
    const find = page.locator('#ui-help-find');
    const choices = page.locator('#ui-help button.ui-go');
    const total = await choices.count();
    assert.ok(total > 100);
    await find.fill('no-such-destination-497');
    assert.equal(await choices.count(), 0);
    await find.fill('');
    assert.equal(await choices.count(), total);
    // The activity is also called 짚라인. A spaced or hyphenated spelling
    // should lead to the actual single launch site, including in English.
    for (const query of lang === 'ko' ? ['짚 라인', '집라인', '짚와이어'] : ['zip-line', 'ZIP LINE']) {
      await find.fill(query);
      assert.equal(await choices.count(), 1, query);
      assert.match(await choices.first().locator('xpath=../..').innerText(), /35,000/);
    }
    await find.fill(lang === 'ko' ? '죽도 해변' : 'Jukdo Beach');
    assert.equal(await choices.count(), 1);
    assert.match(await choices.first().locator('xpath=../..').innerText(), /30,000/);
    await find.fill(lang === 'ko' ? '국립 제주 박물관' : 'jeju national museum');
    assert.equal(await choices.count(), 1);
    await press(choices.first());
    await page.waitForFunction(() => __game.st.activityTrip?.name === '국립제주박물관');
    assert.equal(await page.evaluate(() => __game.ui.isOpen), false);
    // The beginner walkthrough should never ask someone on a surfboard
    // to walk. Travel and the follow camera must not complete its steps.
    await page.waitForFunction(() => !document.body.classList.contains('ui-modal') && __game.st.activityTrip.close());
    // The menu registers its capture listener first. Escape must still go
    // to the active game, including the scorecard inside the game.
    if (!touch) {
      await page.evaluate(async () => {
        const [{ panel }, { Match }] = await Promise.all([
          import('/grounds/kbo/panel.js'), import('/grounds/kbo/session.js')
        ]);
        const game = panel(new Match({ id: 'jamsil-baseball' }, 0, 1), {
          close() { game.toggle(false); game.dispose(); }
        });
        game.show(true);
        game.toggle(true);
      });
      const screen = page.locator('#kbo-view .kb-screen'), book = screen.locator('.kb-dialog');
      await page.keyboard.press('b');
      assert.ok(await book.isVisible());
      await page.keyboard.press('Escape');
      assert.ok(await screen.isVisible() && !await book.isVisible());
      await page.keyboard.press('Escape');
      assert.equal(await screen.count(), 0);
      assert.equal(await page.evaluate(() => __game.ui.isOpen), false);
    }
    await page.evaluate(() => __game.ui.startGuide());
    const coach = page.locator('#ui-coach.open');
    await coach.waitFor({ state: 'attached' });
    assert.equal(await coach.isVisible(), false, 'a ready activity takes the place of the first guide');
    if (touch) {
      // During an arrival the first lesson is paused but remains mounted.
      // Its missing CSS anchor used to drop the tour invite onto the fare.
      await page.evaluate(async () => {
        const g = __game;
        const [{ createPalaceGuide }, { palaceSites }] = await Promise.all([
          import('/palaces/guide.js'), import('/palaces/sites.js')
        ]);
        const { routes, tours, sideTours } = palaceSites(g.manifest.origin);
        const [x,z] = routes.gyeongbokgung[0];
        const P = new g.THREE.Vector3(x, 0, z);
        const guide = createPalaceGuide({ ...g, P, st: { mode: 'walk', camYaw: 0 }, blocked: () => false },
          routes, { ...tours, ...sideTours }, g.THREE.RingGeometry, {}, tours, sideTours);
        document.getElementById('explore-use').hidden = false;
        document.getElementById('use-more').hidden = true;
        document.querySelector('#use-action span').textContent = '입장권 사기 3,000원';
        guide.update(.5);
      });
      const invite = await page.locator('#palace-guide .invite').boundingBox();
      const hand = await page.locator('#use-action').boundingBox();
      assert.ok(invite && hand && invite.y + invite.height + 8 <= hand.y, 'the palace tour leaves the ticket action clear');
      await page.evaluate(() => document.getElementById('palace-guide').remove());
    }
    await page.evaluate(() => {
      const { st, keys } = __game;
      st.activityTrip = null; st.seat = Object.assign(() => true, { jump: true });
      st.pos.x += 10; st.camYaw += 1; keys.add('KeyW');
    });
    await page.waitForTimeout(540);
    assert.equal(await coach.isVisible(), false);
    // Steering a ride is not a fresh button press. Run the real message
    // queue with a delayed surf cue while the lesson is still mounted.
    const source = readFileSync('src/main.js', 'utf8');
    const notices = source.slice(source.indexOf('const toastQ ='), source.indexOf('const dock = '));
    const cue = touch ? '🌊 이제 스틱을 옆으로 밀어 해변 쪽으로 돌아서세요'
      : '🌊 이제 A나 D를 눌러 해변 쪽으로 돌아서세요';
    await page.evaluate(async () => {
      const { createMessages } = await import('/ui/messages.js');
      window.__koopMsg = createMessages({ store: null });
    });
    await page.addScriptTag({ content: `(() => {
      const D = document, $ = id => D.getElementById(id), HP = { 8: 'ride-cue' };
      const Mn = Math.min, Mx = Math.max, ldEl = { style: { display: 'none' } }, suitCine = {};
      const line = D.createElement('div'); line.id = HP[8]; D.body.append(line);
      ${notices}
      toastIn = performance.now() - 45000;
      toast(${JSON.stringify(cue)});
    })();` });
    const message = lang === 'en' ? await page.evaluate(s => __i18n.tr(s), cue) : cue;
    if (lang === 'en') assert.match(message, touch ? /Push sideways to face shore/ : /Hold A or D to face shore/);
    await page.waitForFunction(text => document.getElementById('ride-cue').textContent === text, message);
    await page.evaluate(() => { __game.keys.clear(); __game.st.seat = null; });
    await coach.waitFor({ state: 'visible' });
    assert.equal(await page.locator('#uc-n').textContent(), '1/3');
    await page.evaluate(() => { __game.st.pos.x += 4; });
    await page.waitForFunction(() => document.getElementById('uc-n').textContent === '2/3');
    if (touch) {
      // A folded bus wait used to intercept Skip during the first walk.
      await page.evaluate(async () => {
        const { installMessages } = await import('/ui/messages.js');
        installMessages();
        document.body.style.setProperty('--follow-y', 'calc(var(--hud-top) + 64px)');
        const follow = document.createElement('button');
        follow.id = 'npc-life-btn';
        const bar = document.createElement('div');
        bar.id = 'bus-bar';
        bar.dataset.fold = '1';
        bar.style.position = 'fixed';
        bar.innerHTML = '<span>서울역버스환승센터<small>7016번 버스 약 4분 뒤 도착</small></span><div><button class="go">버스가 오면 타기</button></div>';
        bar.querySelector('button').onclick = () => { bar.hidden = true; };
        document.body.append(follow, bar);
      });
      const wait = page.locator('#bus-bar');
      await page.waitForFunction(() => document.body.style.getPropertyValue('--line-h'));
      const line = await wait.boundingBox(), guide = await coach.boundingBox();
      assert.ok(line && guide && line.y + line.height + 9 <= guide.y, 'leave the bus button touch area above the guide');
      await coach.locator('#uc-skip').tap();
      assert.equal(await coach.isVisible(), false);
      const phone = page.viewportSize();
      await page.setViewportSize({ width: 320, height: 568 });
      const board = wait.locator('button');
      const left = await board.evaluate(el =>
        el.getBoundingClientRect().left + parseFloat(getComputedStyle(el, '::after').left));
      assert.ok(left >= 0, 'keep the entire wait button on the narrow screen');
      await board.tap();
      assert.equal(await wait.isVisible(), false);
      await page.setViewportSize(phone);
    }
    // On a quiet beach the folded heading is the only sign of the game.
    // Use a clean shoreline so that an earlier tour cannot supply any cards.
    await page.goto(url);
    for (const path of styles) await page.addStyleTag({ path });
    await page.evaluate(async ({ touch, lang }) => {
      if (touch) document.body.classList.add('mb-touch', 'mb-port');
      if (lang === 'en') { await import('/i18n/i18n.js'); await __i18n.enable(); }
      const { start } = await import('/ui/side-dock.js');
      start();
      const { createCityDiscovery } = await import('/journey/city-discovery.js');
      const toXZ = (lat, lon) => [(lon - 126.978)*88237.38, (37.5665 - lat)*110950];
      const [x, z] = toXZ(37.9754, 128.7596);
      // Drive checks explicitly. The half-second patrol would remove our
      // second card before the browser had a chance to read the new label.
      const G = { st: { mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' },
        heightAt: () => 0, traffic: { riding: null, agents: [] }, coverAt: (_, pz) => pz > z + 5 ? 3 : 1 };
      const cd = createCityDiscovery({ toast() {}, toXZ, G, reward() {}, teleport() {} });
      G.st.pos = { x, z };
      cd.checkSkip(x, z);
    }, { touch, lang });
    const tray = page.locator('#ui-nearby summary');
    const only = tray.filter({ hasText: lang === 'ko' ? '물수제비' : /Stone skipping/i });
    await press(only);
    const play = page.locator('#journey-skip [data-skip]');
    await play.waitFor();
    if (touch) assert.ok((await play.boundingBox()).height >= 44);
    await press(play);
    await page.locator('#journey-skip .bar').waitFor();
    // A second activity appearing during a throw must not cover the
    // character on a phone. It remains available in the reopened list.
    const fishVisible = () => page.evaluate(() => getComputedStyle(document.getElementById('journey-fish')).display !== 'none');
    await page.evaluate(() => document.getElementById('journey-fish').classList.add('on'));
    assert.equal(await fishVisible(), !touch, 'keep the throwing arm in view');
    assert.ok(await play.isVisible());
    await press(tray);
    await tray.filter({ hasText: lang === 'ko' ? '주변 활동' : /Nearby activities/i }).waitFor();
    assert.equal(await play.isVisible(), false);
    await press(tray);
    await page.locator('#ui-nearby[open] > div:not([inert])').waitFor();
    assert.equal(await fishVisible(), true, 'the player can browse again without waiting for a timeout');
    await press(tray);
  }
  assert.deepEqual(errors, []);
}
async function main() {
  // The hosted runner has system Chrome but no Playwright browser download.
  const executablePath = process.env.CHROME_PATH || process.env.CHROMIUM_PATH ||
    ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
  const browser = await chromium.launch({ executablePath });
  try {
    for (const [device,[width,height,touch]] of Object.entries(views)) {
      const page = await browser.newPage({ viewport:{ width, height }, isMobile:touch, hasTouch:touch });
      page.setDefaultTimeout(25000);
      await run({ page, device, lang: touch ? 'ko' : 'en' });
      await page.close();
    }
  } finally { await browser.close(); }
  console.log('[PASS] Activity app, first catch, two cave visits on one ticket and destination search, tour clearance and the shoreline tray');
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await main();
