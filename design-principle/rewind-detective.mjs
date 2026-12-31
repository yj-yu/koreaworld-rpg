// Run ui:visual against two servers rooted at public/ after npm run shaders.
// Mount the real quest manager with a small, fixed cast. The WebGL renderer
// and world streaming are exercised separately by npm run ui:verify.
import assert from 'node:assert/strict';

export const views = {
  mobile: [390, 844, true],
  pc: [1280, 720, false],
  landscape: [844, 390, true],
  small: [320, 670, true],
};

export async function fixture(page, url, en) {
  const address = new URL('/rewind-review', url);
  for (const file of ['three.module.js', 'three.core.js']) {
    const path = new URL('../node_modules/three/build/' + file, import.meta.url).pathname;
    await page.route(new URL('/' + file, url).href, route => route.fulfill({
      path, contentType: 'text/javascript',
    }));
  }
  await page.route(address.href, route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <style>
      * { box-sizing: border-box }
      body {
        margin: 0; background: #142531; color: #eef7fa; font: 15px/1.5 system-ui,sans-serif;
        --ink: #fff; --ink-2: #cbdae2; --line: #445761; --line-hi: #627683; --subtle: #223845; --tap: 44px;
      }
      #quest-modal { display: flex !important; background: #10202bdd }
      .qpanel { background: #10202b !important; overflow: auto; max-height: 92vh; width: min(90vw,680px) }
      button { font: inherit; color: inherit; background: #193848; border: 1px solid #4d7675 }
      </style><body>`,
  }));
  await page.goto(address.href);
  await page.evaluate(async english => {
    const THREE = await import('/three.module.js');
    document.documentElement.lang = english ? 'en' : 'ko';
    const dict = await (await fetch('/i18n/en.json')).json();
    window.__i18nDict = Promise.resolve({ ok: true, json: async () => dict });
    await import('/i18n/i18n.js');
    if (english) await window.__i18n.enable();
    const shaders = await (await fetch('/data/streamer-shaders.json')).json();
    window.__koopLib = {
      THREE, mergeGeometries: () => new THREE.BufferGeometry(), colGeo: g => g,
      getSh: () => shaders,
      Dist: { SEOUL_DISTRICTS: [], TIME_MACHINE_RECONSTRUCTIONS: [], detectSeoulDistrictStrict: () => null },
      fmt: (s, obj) => s.replace(/\{(\w+)\}/g, (_, k) => obj[k] ?? ''),
      mkEl(tag, props, parent) {
        const element = Object.assign(document.createElement(tag), props);
        parent?.append(element);
        return element;
      },
      ldJ: () => null, svJ: () => {},
    };
    const { createQuestManager, loadQuestMeta } = await import('/quests/quests.js');
    await loadQuestMeta();
    const { createCityDiscovery } = await import('/journey/city-discovery.js');
    const jobs = ['work_focus', 'cafe_break', 'errand_shop', 'social_chat', 'home_rest'];
    const active = ['김민지', '이정훈', '오은서', '최유진', '박찬호'].map((displayName, i) => ({
      npc: { uuid: 'demo' + i, displayName, plan: [[7, 16, jobs[i]]] }, x: i, z: 0,
    }));
    const G = window.__game = {
      st: { pos: { x: 0, z: 0 }, mode: 'walk' }, npc: { active },
      clockH: () => 13, env: {}, place: () => ['궁동', '유성구'],
    };
    const cities = createCityDiscovery({
      G, toast: console.log, toXZ: (a, b) => [(b - 126.978) * 88237, (37.5665 - a) * 110950],
    });
    G.loadCities = async () => cities;
    const manager = createQuestManager({
      scene: new THREE.Scene(), st: G.st, heightAt: () => 0,
      manifest: {
        origin: { lat: 36, lon: 127, kx: 90000, kz: 111000 },
        grid: { x0: 0, z0: 0, nx: 2, nz: 2, cell: 1 },
      },
      getRoofProgress: () => ({ roofs: {}, titles: {}, hopBest: 0, tankN: 0 }),
      onToast: console.log,
    });
    manager.toggle(true);
    document.querySelector('[data-qtab=cities]').click();
  }, en);
  await page.locator('#q-city-section').selectOption('play');
  await page.evaluate(() => document.fonts.ready);
}

export async function run({ page, side, url, capture, device }) {
  const after = side === 'after';
  const en = device === 'pc' || device === 'small';
  const errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  await fixture(page, url, en);
  const book = page.locator('#rw-book');
  const press = async loc => device === 'pc' ? loc.click() : loc.tap();
  const frame = async name => {
    if (after) {
      const fits = await book.locator('.rw-sheet').evaluate(e => e.scrollWidth <= e.clientWidth + 1);
      assert.ok(fits, name + ' spills outside the notebook');
    }
    await capture(name, after ? '#rw-book' : '#quest-modal');
  };
  await capture('entry', '#quest-modal');
  if (!after) {
    for (const key of ['files', 'rewind', 'evidence', 'notes', 'conflict', 'theory',
      'report', 'solution', 'hearing', 'objection', 'ruling', 'review', 'clocks', 'discrepancy', 'aligned',
      'sweep', 'pickup', 'delivery', 'route', 'finish', 'debrief', 'export', 'import']) await frame(key);
    return;
  }
  const key = k => book.locator('[data-key="' + k + '"]');
  const button = text => book.getByRole('button', { name: text, exact: true });
  const start = page.locator('#q-body .qcard button').filter({ hasText: en ? 'Open casebook' : '수사 수첩 열기' });
  await press(start);
  await book.waitFor();
  await press(key('expert'));
  await frame('files');
  await press(key('thermos'));
  await frame('rewind');
  await press(key('notes'));
  for (let i = 0; i < 5; i++) await press(key('mark-' + i));
  // The outer notebook can fit even when tapping the last hour scrolls
  // the inner table sideways and hides the suspect's name.
  if (device === 'small') {
    const grid = await book.locator('.rw-board').evaluate(board => ({
      left: board.scrollLeft,
      widths: Array.from(board.querySelectorAll('button')).slice(0,5)
        .map(b => b.getBoundingClientRect().width)
    }));
    assert.equal(grid.left, 0, 'suspect column moved off the screen');
    assert.equal(grid.widths.length, 5);
    assert.ok(grid.widths.every(width => width >= 44), 'small touch targets');
  }
  await frame('notes');
  await press(button(en ? 'Check notes' : '모순 확인'));
  assert.equal(await book.locator('.rw-output p').count(), 5);
  await frame('conflict');
  for (let i = 0; i < 5; i++) await press(key('undo'));
  await press(key('reconstruct'));
  const fields = book.locator('.rw-pair select');
  await fields.nth(0).selectOption('0');
  await fields.nth(2).selectOption('0');
  assert.equal(await fields.first().inputValue(), '');
  await press(button(en ? 'Undo move' : '배치 취소'));
  assert.equal(await fields.first().inputValue(), '0');
  await press(button(en ? 'Pin theory' : '가설 보관'));
  await press(button(en ? 'Clear board' : '전체 비우기'));
  await press(button(en ? 'Recall theory' : '가설 불러오기'));
  assert.equal(await fields.first().inputValue(), '0');
  await press(button(en ? 'Check theory' : '가설 검증'));
  await frame('theory');
  await press(key('report'));
  const submit = button(en ? 'Check conclusion' : '결론 확인');
  await press(submit);
  assert.ok(await book.locator('.rw-report [role=status]').innerText());
  await press(key('replay'));
  await page.keyboard.press('Escape');
  await book.waitFor({ state: 'detached' });
  await press(start);
  await press(key('thermos'));
  let count = 0;
  while (!await book.locator('.rw-guide button').isDisabled()) {
    assert.ok(++count <= 25);
    await press(book.locator('.rw-guide button'));
    await press(book.locator('.rw-actor:has(.rw-tip) .rw-main'));
  }
  await press(key('evidence'));
  await frame('evidence');
  const raw = await book.locator('.rw-proof p').allTextContents();
  assert.ok(raw.every(s => !s.includes('{') && !s.includes('undefined') && (!en || !/[가-힣]/.test(s))));
  await press(key('report'));
  await frame('report');
  // Cross-check the guided solution against the result of interviewing everyone.
  const { answer, steps } = await page.evaluate(async () => {
    const { openCase } = await import('/god/rewind/investigation.js');
    const { neighbourhood } = await import('/god/rewind/cast.js');
    const { files } = await import('/god/rewind/cases.js');
    const { trace, shortest } = await import('/god/rewind/route.js');
    const { streets } = await import('/god/rewind/streets.js');
    const file = files.find(f => f.id === 'thermos');
    const g = openCase(file, neighbourhood(window.__game), 5);
    for (let t = 0; t < 5; t++) {
      g.seek(t);
      for (let w = 0; w < 5; w++) g.inspect(w);
    }
    const route = trace(streets.thermos, (file.start + g.state.slot) % 4);
    const path = shortest(route.map, route.current(), route.options);
    return { answer: g.options()[0], steps: path.steps };
  });
  await book.locator('select').first().selectOption(String(answer.person));
  await book.locator('select').last().selectOption(String(answer.place));
  await press(submit);
  await frame('solution');
  await press(key('hearing'));
  const hearing = book.locator('.rw-hearing');
  await hearing.waitFor();
  assert.ok(await key('support').isDisabled());
  await press(key('recall-hint'));
  assert.ok(await hearing.locator('.rw-ruling .rw-tip').count());
  await frame('hearing');
  // One citation is insufficient for the opening claim in this case.
  // Compare uncited records with the alternative day and add a conflict.
  await press(hearing.locator('[data-key^="cite-"]').first());
  const objections = hearing.locator('[data-key^="challenge-"]');
  await press(key('support'));
  if (!await objections.count()) await press(key('refute'));
  assert.ok(await objections.count());
  for (let i = 0; i < await objections.count(); i++) {
    await press(objections.nth(i));
    if (await key('add-objection').count()) break;
  }
  assert.ok(await key('add-objection').count());
  await frame('objection');
  await press(key('add-objection'));
  assert.equal(await hearing.locator('[aria-pressed="true"]').count(), 2);
  assert.equal(await objections.count(), 0);
  for (let round = 0; round < 4; round++) {
    const records = hearing.locator('[data-key^="cite-"]');
    const count = await records.count();
    assert.ok(count > 0);
    for (let i = 0; i < count; i++) {
      if (await records.nth(i).getAttribute('aria-pressed') === 'false') await press(records.nth(i));
    }
    assert.equal(await hearing.locator('[aria-pressed="true"]').count(), count);
    await press(key('support'));
    if (!await key('next-question').count()) await press(key('refute'));
    assert.ok(await key('support').isDisabled());
    if (!round) await frame('ruling');
    await press(key('next-question'));
  }
  await frame('review');
  await press(key('retry-hearing'));
  assert.ok(await key('refute').isDisabled());
  await press(key('leave-hearing'));
  await press(key('clocks'));
  const station = book.locator('.rw-clocks');
  const result = station.locator('.rw-clock-result');
  await station.waitFor();
  assert.equal(await station.locator('.rw-reading').count(), 10);
  assert.equal(await station.locator('[aria-pressed="true"]').count(), 3);
  assert.equal(await station.locator('.rw-clock-source button').count(), 15);
  if (en) assert.doesNotMatch(await station.innerText(), /[가-힣]/);
  await frame('clocks');
  await press(key('clock-0-4'));
  await press(key('leave-clocks'));
  await press(key('clocks'));
  await station.waitFor();
  assert.equal(await key('clock-0-4').getAttribute('aria-pressed'), 'true');
  await press(key('clock-reset'));
  assert.equal(await key('clock-0-2').getAttribute('aria-pressed'), 'true');
  await press(key('clock-check'));
  assert.match(await result.getAttribute('data-kind'), /^(range|duplicate|testimony)$/);
  await frame('discrepancy');
  const adjusted = new Set();
  for (let turn = 0; turn < 3; turn++) {
    await press(key('clock-hint'));
    assert.equal(await result.getAttribute('data-kind'), 'hint');
    const i = Number(await result.getAttribute('data-clock'));
    const value = Number(await result.getAttribute('data-correction'));
    assert.ok(!adjusted.has(i));
    adjusted.add(i);
    await press(key('clock-jump-' + i));
    const dial = key('clock-' + i + '-' + (value + 2));
    assert.equal(await dial.getAttribute('aria-pressed'), 'false');
    await press(dial);
  }
  await press(key('clock-check'));
  assert.equal(await result.getAttribute('data-kind'), 'accepted');
  assert.equal(await station.locator('.rw-clock-pair .rw-tip').count(), 0);
  assert.ok(await key('clock-hint').isDisabled());
  await frame('aligned');
  const first = await station.locator('.rw-reading').allInnerTexts();
  await press(key('clock-retry'));
  assert.notDeepEqual(await station.locator('.rw-reading').allInnerTexts(), first);
  assert.ok(await key('clock-reset').isDisabled());
  await press(key('leave-clocks'));
  await press(key('sweep'));
  const sweep = book.locator('.rw-sweep');
  await sweep.waitFor();
  const metric = name => sweep.getAttribute('data-' + name);
  if (en) assert.doesNotMatch(await sweep.innerText(), /[가-힣]/);
  await frame('sweep');
  const advance = async () => {
    await press(key('sweep-hint'));
    const dir = await metric('hint');
    assert.match(dir, /^[0-3]$/);
    await press(key('sweep-dir-' + dir));
  };
  await advance();
  const elapsed = await metric('elapsed');
  assert.ok(Number(elapsed) > 0);
  await press(key('sweep-phase-1'));
  assert.equal(await metric('elapsed'), '0');
  await press(key('sweep-phase-0'));
  assert.equal(await metric('elapsed'), elapsed);
  await press(key('sweep-undo'));
  assert.equal(await metric('elapsed'), '0');
  await press(key('sweep-step-free'));
  let collected = false;
  for (let i = 0; await metric('complete') !== 'true'; i++) {
    assert.ok(i < 80, 'hint did not reach the finish');
    await advance();
    if (!collected && Number(await metric('points')) > 0) {
      collected = true;
      await frame('pickup');
      const score = await metric('points');
      await press(key('leave-sweep'));
      await press(key('sweep'));
      await sweep.waitFor();
      assert.equal(await metric('points'), score);
    }
  }
  assert.ok(collected);
  assert.equal(await metric('points'), await metric('best'));
  if (en) assert.doesNotMatch(await sweep.innerText(), /[가-힣]/);
  await frame('delivery');
  await press(key('sweep-reset'));
  assert.equal(await metric('points'), '0');
  assert.equal(await metric('elapsed'), '0');
  await press(key('leave-sweep'));
  await press(book.locator('.rw-trace'));
  await frame('route');
  for (const d of steps) await press(book.locator('.rw-dir-' + d));
  await frame('finish');
  assert.ok(await book.locator('.rw-dir-1').isDisabled());
  await press(book.locator('.rw-review'));
  await frame('debrief');
  assert.equal(await book.locator('.rw-offsets tbody tr').count(), 4);
  await press(book.locator('.rw-panel .rw-main'));
  assert.ok(!await book.locator('.rw-dir-1').isDisabled());
  // Restore a partially rewound walk and verify a separate guest slot.
  await press(book.locator('.rw-route > button'));
  const transfer = book.locator('.rw-transfer');
  await press(transfer.locator('summary'));
  await press(transfer.locator('.rw-row button').first());
  const transferCode = await transfer.locator('textarea').inputValue();
  assert.ok(transferCode.startsWith('RW1.'));
  await frame('export');
  await press(key('back'));
  await press(transfer.locator('summary'));
  const paste = transfer.locator('textarea');
  await paste.fill('RW1.invalid');
  await press(transfer.locator('button').last());
  assert.equal(await transfer.locator('.rw-tip').count(), 1);
  await paste.fill(transferCode);
  await press(transfer.locator('button').last());
  await frame('import');
  await press(transfer.locator('.rw-main'));
  assert.equal(await book.locator('.rw-trace').count(), 1);
  await press(key('back'));
  assert.equal(await key('guest').count(), 1);
  await press(key('thermos'));
  assert.equal(await book.locator('.rw-trace').count(), 1);
  assert.deepEqual(errors, []);
}
