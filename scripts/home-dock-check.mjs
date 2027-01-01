// node scripts/home-dock-check.mjs (Playwright Chromium). Real home HUD, real touch, no world streaming.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => {
    const p = new URL(r.request().url()).pathname;
    if (p === '/') return r.fulfill({ contentType: 'text/html', body: `<!doctype html>
      <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <link rel="stylesheet" href="/touch.css"><link rel="stylesheet" href="/interact/city-interact.css">
      <body class="mb-touch mb-port"><div id="mb-root" class="active"><div id="mb-stick"></div></div>
        <button class="ci-prompt"></button>` });
    const path = p === '/touch.css' ? 'src/mobile-touch.css' : p.startsWith('/three.') ? 'node_modules/three/build' + p : 'public' + p;
    return r.fulfill({ path });
  });
  await page.goto('http://home.test/');
  await page.addStyleTag({ path: 'src/ui/exploration.css' });
  await page.evaluate(() => {
    document.body.classList.add('explore');
    document.body.insertAdjacentHTML('beforeend', '<canvas id="mini" width="68" height="68"></canvas>');
  });
  const markup = readFileSync('index.html', 'utf8').match(/<div id="topbar"[\s\S]*?(?=<div id="loading")/)[0];
  await page.evaluate(async markup => {
    const host = document.createElement('div');
    host.hidden = true; host.innerHTML = markup;
    host.querySelector('#mini')?.remove();
    document.body.append(host);
    const { createUi } = await import('/ui/menu.js');
    const THREE = await import('/three.module.js'), { createHome } = await import('/home/home.js');
    const st = { pos: new THREE.Vector3(), mode: 'walk', camDist: 3 };
    const G = { THREE, st, keys: new Set(), scene: new THREE.Scene(), renderer: { render() {}, clearDepth() {} }, heightAt: () => 0 };
    localStorage.setItem('seoulworld-rpg.phone.v1', JSON.stringify({ home: { name: 'studio', x: 0, z: 0 } }));
    localStorage.setItem('seoulworld-rpg.life.v1', JSON.stringify({ room: { it: [['console']] } }));
    const player = new THREE.Group();
    player.name = 'player'; G.scene.add(player);
    G.ui = createUi({ P: st.pos, st, keys: G.keys, map: {}, env: {}, toast() {}, anyOpen: () => !!window.cover, toLL: () => [37, 127] });
    // Keep the mobile axis held across the DOM event that picks an action.
    window.stick = z => {
      G.mobile = { axes: () => [0, z] };
      st.seat(1 / 60);
      return h.room.act?.k ?? null;
    };
    window.drift = () => {
      const { lx, lz } = h.room;
      G.keys.add('KeyW'); st.seat(.2); G.keys.clear();
      return [h.room.lx - lx, h.room.lz - lz];
    };
    const h = window.h = await createHome(G);
    await h.enter({ type: 'studio' });
    window.sight = () => {
      const cam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 500);
      G.renderer.render(G.scene, cam);
      const head = new THREE.Vector3(0, 1.76, 0).add(st.pos).project(cam);
      return { top: head.y, y: cam.position.y - h.room.O.y, distance: cam.position.distanceTo(st.pos) };
    };
    const prompt = document.querySelector('.ci-prompt');
    window.scan = () => {
      const out = []; h.near(out);
      const a = out[0];
      prompt.style.display = a ? 'block' : 'none';
      if (a) {
        prompt.textContent = a.icon + ' ' + a.label;
        prompt.onclick = () => { a.run(); window.scan(); };
      }
    };
    window.wall = () => {
      h.moveTo(0, -1.02);
      for (let i = 0; i < 6; ++i) st.seat(0.05);
      return window.sight();
    };
    window.move = id => {
      const t = h.room.built.spots.find(s => s.id === id);
      h.moveTo(t.x, t.z); window.scan();
    };
    window.progress = () => {
      h.room.act.t0 -= 200; st.seat(0.02);
      return document.querySelector('#hm-bar i').getBoundingClientRect().width;
    };
    st.seat(1 / 60);
  }, markup);
  assert.ok(await page.locator('#mini').isVisible(), 'show the surrounding area at home');
  const entry = await page.evaluate(() => sight());
  assert.ok(entry.top < -0.4 && entry.y <= 2.0001, 'see over the player at the entrance ' + JSON.stringify(entry));
  assert.ok(await page.evaluate(() => wall().y < 2.01), 'clear the interior door frame');
  const tap = selector => page.locator(selector).tap({ timeout: 2500 });
  const check = async label => {
    const problems = await page.evaluate(async () => {
      scan();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const bad = h.critic();
      for (const el of document.querySelectorAll('#hm-ui button,#hm-up,.ci-prompt')) {
        const r = el.getBoundingClientRect();
        if (!r.height || getComputedStyle(el).visibility === 'hidden') continue;
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || r.width < 44 || r.height < 44
          || !el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2))) bad.push(el.outerHTML + ' ' + JSON.stringify(r));
      }
      return bad;
    });
    assert.deepEqual(problems, [], label + ' ' + problems.join('\n'));
  };
  // The real menu samples busy panels every 300 ms. The old test ran with
  // no game UI, so it could tap a choice that disappears on the next poll.
  await page.evaluate(() => move('bed'));
  await tap('.ci-prompt');
  await page.waitForFunction(() => document.body.classList.contains('ui-modal'));
  await page.waitForTimeout(350);
  const sleep = page.locator('#hm-menu [data-i="0"]');
  assert(await sleep.isVisible(), 'sleep stays available after two menu polls');
  assert.deepEqual(await page.evaluate(() => drift()), [0, 0], 'held key while choosing');
  await page.evaluate(() => { window.cover = true; });
  await sleep.waitFor({ state: 'hidden' });
  await page.keyboard.press('1');
  assert.equal(await page.evaluate(() => h.room.act), null, 'no shortcuts under another window');
  await page.evaluate(() => { window.cover = false; });
  await sleep.waitFor({ state: 'visible' });
  // Chat receives keys at the input. A capturing shortcut must not pick
  // the bed action before the chat can consume a number or Escape.
  await page.evaluate(() => {
    const chat = document.body.appendChild(document.createElement('input'));
    chat.id = 'test-chat';
    chat.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') chat.blur(); };
    chat.focus();
  });
  await page.keyboard.press('1');
  assert.equal(await page.locator('#test-chat').inputValue(), '1', 'the number goes to chat');
  await page.keyboard.press('Escape');
  assert.ok(await sleep.isVisible(), 'closing chat leaves the bed menu open');
  await page.locator('#test-chat').evaluate(el => el.remove());
  await page.evaluate(() => {
    for (const flag of ['repeat', 'isComposing', 'ctrlKey', 'altKey', 'metaKey', 'shiftKey'])
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', code: 'Digit1', [flag]: true }));
  });
  assert.equal(await page.evaluate(() => h.room.act), null, 'held, composing and modified keys cannot start sleep');
  await tap('#hm-menu [data-i="0"]');
  assert.equal(await page.evaluate(() => h.room.act?.k), 'sleep');
  await page.waitForFunction(() => !document.body.classList.contains('ui-modal'));
  await tap('#hm-up');
  assert.equal(await page.evaluate(() => h.room.act), null);
  await page.evaluate(() => move('bed'));
  await tap('.ci-prompt');
  await page.evaluate(() => stick(-1));
  await tap('#hm-menu [data-i="1"]');
  assert.equal(await page.evaluate(() => stick(-1)), 'nap', 'carrying the stick into a nap must not cancel it');
  assert.equal(await page.evaluate(() => stick(0)), 'nap');
  assert.equal(await page.evaluate(() => stick(-1)), null, 'a fresh movement still stands up');
  await page.evaluate(() => stick(0));
  // A studio sink has only one action and bypasses the furniture menu.
  await page.evaluate(() => { move('sink'); stick(-1); });
  await tap('.ci-prompt');
  assert.equal(await page.evaluate(() => stick(-1)), 'dishes', 'the approach cannot cancel a direct action');
  assert.equal(await page.evaluate(() => stick(0)), 'dishes');
  assert.equal(await page.evaluate(() => stick(-1)), null, 'new movement still interrupts a chore');
  await page.evaluate(() => stick(0));
  // A visitor sat down after we opened the bed menu. Reject the
  // selection without a page error. The next tap after they leave works.
  await page.evaluate(() => move('bed'));
  await tap('.ci-prompt');
  await page.evaluate(async () => {
    const { lend } = await import('/online/place.js');
    const seat = h.room.built.spots.find(s => s.id === 'bed').seat;
    lend(() => [{ x: seat.x, z: seat.z, sit: seat.h }]);
  });
  await tap('#hm-menu [data-i="4"]');
  assert.equal(await page.evaluate(() => h.room.act), null, 'reading seat occupied');
  assert.deepEqual(errors, []);
  await page.evaluate(async () => (await import('/online/place.js')).lend(null));
  await page.waitForFunction(() => !document.body.classList.contains('ui-modal'));
  for (const [w, h, b, side] of [[320,568,0,0], [568,320,0,0], [390,700,34,0], [812,375,21,44]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(({ w, h, b, side }) => {
      document.body.classList.toggle('mb-port', w < h);
      document.body.classList.toggle('mb-land', w >= h);
      document.body.style.cssText = `--mb-l:${side}px;--mb-r:${side}px;--mb-b:${b}px`;
      dispatchEvent(new Event('resize'));
    }, { w, h, b, side });
    await page.evaluate(() => move('bed'));
    await check('bed ' + w);
    await tap('.ci-prompt');
    assert.equal(await page.locator('#hm-menu [data-i]:visible').count(), 5);
    await check('menu ' + w);
    await tap('#hm-menu [data-i="4"]');
    await check('read ' + w);
    assert.equal(await page.evaluate(() => h.room.act.k), 'read');
    assert.equal(await page.locator('#hm-up:visible,.ci-prompt:visible').count(), 1);
    // The avatar now owns the book (the real rig is covered by
    // tests/home-reading.mjs). A room sends a fresh reading request
    // on each tap and must clear it when the player stands up.
    assert(await page.evaluate(() => {
      const a = h.room.act;
      if (a === window.previousRead || a.book !== true || a.pose !== 'sit') return false;
      window.previousRead = a;
      return true;
    }));
    const [p, q] = await page.evaluate(() => [progress(), progress()]);
    assert.ok(p > 0 && q > p, 'visible progress on successive ticks');
    assert.ok(await page.evaluate(() => sight().distance > 1.7), 'reader visible from inside the room');
    await tap('#hm-up');
    assert.equal(await page.evaluate(() => h.room.act), null, 'stop reading on touch');
    await page.evaluate(() => move('fridge'));
    await check('fridge ' + w);
    await tap('.ci-prompt');
    await check('two options ' + w);
    await tap('#hm-menu [data-cancel]');
    assert.equal(await page.evaluate(() => h.room.act), null);
  }
  await tap('[data-tool=fold]');
  await page.evaluate(() => move('bed'));
  await tap('.ci-prompt'); await check('folded');
  await page.keyboard.press('Escape'); await check('restore');
  assert.equal(await page.locator('#hm-ui button:visible').count(), 1);
  await tap('[data-tool=fold]'); await tap('[data-u="1"]');
  assert.equal(await page.getAttribute('[data-u="1"]','aria-pressed'), 'true');
  await page.evaluate(async () => { await import('/i18n/i18n.js'); await window.__i18n.enable(); });
  assert.deepEqual(await page.locator('#hm-ui button[data-u] small').allTextContents(), ['Leave', 'Lights', 'Clothes', 'Phone']);
  await tap('.ci-prompt'); await check('English');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(() => {
    document.body.classList.replace('mb-land', 'mb-port');
    document.body.style.cssText = '';
    dispatchEvent(new Event('resize'));
  });
  await check('English on rotation');
  await page.keyboard.press('5'); await check('shortcut');
  assert.equal(await page.evaluate(() => h.room.act.k), 'read');
  assert.equal(await page.textContent('#hm-up'), 'Stop reading');
  await tap('#hm-up');
  await page.evaluate(() => move('sink'));
  await tap('.ci-prompt');
  assert.equal(await page.textContent('#hm-up'), 'Stop washing dishes');
  assert.match(await page.textContent('.ci-prompt'), /Stop washing dishes$/);
  await tap('#hm-up'); await tap('[data-u="0"]');
  assert.equal(await page.evaluate(() => h.active), false);
  assert.equal(await page.evaluate(() => h.room), null, 'release the room on exit');
  // Outdoors-only prompts pause in both interiors. Simulate 30 seconds of
  // reading plus a room/camera change without counting them as a walk or turn.
  await page.goto('http://home.test/');
  await page.addStyleTag({ path: 'src/ui/ui.css' });
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.evaluate(async markup => {
    document.body.innerHTML = markup;
    const { createUi } = await import('/ui/menu.js');
    const { indoorUi } = await import('/interact/indoor-ui.js');
    localStorage.setItem('seoulworld.ui.v1', '{"guide":1}');
    const P = { x: 0, z: 0 }, st = { mode: 'walk', camYaw: 0, camPitch: 0 };
    st.pos = P;
    window.walk = () => { P.x += 4; };
    window.guide = createUi({ P, st, keys: new Set(), map: {}, env: {}, toast() {}, anyOpen: () => false, toLL: () => [37, 127] });
    indoorUi({ cls: 'hm-in', id: 'hm-ui', active: () => false });
    window.changeRoom = cls => { document.body.classList.toggle(cls); P.x += 50; st.camYaw += 1.3; };
    window.guideState = () => [document.getElementById('uc-n').textContent, !!document.getElementById('ui-coach').getClientRects().length];
  }, markup);
  for (const cls of ['hm-in', 'ci-inside']) {
    await page.evaluate(() => guide.startGuide());
    await page.clock.fastForward(5000);
    await page.evaluate(c => changeRoom(c), cls);
    await page.clock.fastForward(30000);
    assert.deepEqual(await page.evaluate(() => guideState()), ['1/3', false]);
    await page.evaluate(c => changeRoom(c), cls);
    await page.clock.runFor(500);
    await page.clock.fastForward(18000);
    assert.deepEqual(await page.evaluate(() => guideState()), ['1/3', true]);
    await page.evaluate(() => walk());
    await page.clock.runFor(300);
    assert.deepEqual(await page.evaluate(() => guideState()), ['2/3', true]);
  }
  // The citizen introduction can stay open while the player reads. Neither
  // its own camera nor a delayed answer counts towards the walking tutorial.
  await page.evaluate(() => {
    guide.startGuide();
    document.body.insertAdjacentHTML('beforeend', '<div id="god-dn"></div>');
  });
  await page.clock.fastForward(30000);
  assert.equal(await page.evaluate(() => guideState()[0]), '1/3');
  await page.evaluate(() => { document.getElementById('god-dn').id = 'koop-me'; });
  await page.clock.fastForward(30000);
  assert.equal(await page.evaluate(() => guideState()[0]), '1/3');
  await page.evaluate(() => document.getElementById('koop-me').remove());
  await page.clock.runFor(500);
  await page.clock.fastForward(23000);
  assert.equal(await page.evaluate(() => guideState()[0]), '1/3');
  await page.evaluate(() => walk());
  await page.clock.runFor(300);
  assert.equal(await page.evaluate(() => guideState()[0]), '2/3');
  assert.deepEqual(errors, []);
  console.log('[PASS] Home HUD, touch targets, menus, rotations, cancel, progress and shortcuts');
} finally { await browser.close(); }
