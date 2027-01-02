export async function enter(page, en) {
  await page.evaluate(async english => {
    localStorage.removeItem('koop.shadow.programme.v1');
    localStorage.removeItem('koop.shadow.circuit.v1');
    localStorage.removeItem('koop.shadow.reels.v1');
    localStorage.removeItem('koop.shadow.gala.v1');
    localStorage.removeItem('koop.shadow.rigging.v1');
    localStorage.removeItem('koop.shadow.beads.v1');
    localStorage.removeItem('koop.shadow.stencils.v1');
    localStorage.removeItem('koop.shadow.galleries.v1');
    localStorage.removeItem('koop.shadow.souvenirs.v1');
    localStorage.removeItem('koop.shadow.floorbook.v1');
    localStorage.removeItem('koop.shadow.textiles.v1');
    localStorage.removeItem('koop.shadow.looms.v1');
    localStorage.removeItem('koop.shadow.parades.v1');
    localStorage.removeItem('koop.shadow.festival-cuts.v1');
    if (english) await window.__i18n.enable();
    const { openCultureCalendar } = await import('/journey/culture-calendar.js');
    await openCultureCalendar({
      cities: [{ id: '대전 유성구', regions: [{ x: 0, z: 0 }] }],
      position: { x: 0, z: 0 },
    });
  }, en);
  await page.locator('#open-district-fair').waitFor();
}

export async function tour(page, after, shot) {
  await shot('calendar', '#open-district-fair');
  const dialog = page.locator('#shadow-troupe');
  if (after) {
    await page.locator('#open-shadow-troupe').click();
    await dialog.locator('.st-rehearsal canvas').waitFor();
  }
  await shot('first', '.st-rehearsal canvas');
  if (after) {
    const controls = dialog.locator('.st-strip');
    const x = controls.first().locator('button').last();
    const y = controls.nth(1).locator('button').first();
    for (let i = 0; i < 3; i++) await x.click();
    for (let i = 0; i < 2; i++) await y.click();
    const tools = dialog.locator('.st-rehearsal > .st-tools').first().locator('button');
    await tools.first().click();
    await tools.nth(1).click();
    const output = dialog.locator('.st-rehearsal > output');
    if (!(await output.textContent()).includes('100%')) throw Error('First pose failed');
    await tools.last().click();
    await dialog.locator('.st-rehearsal > select').selectOption('7');
    await tools.nth(2).click();
    await dialog.locator('.st-note').waitFor();
  }
  await shot('leap', '.st-rehearsal canvas');
  if (after) {
    await dialog.locator('.st-replay summary').click();
    const field = dialog.locator('.st-replay textarea').last();
    await field.fill('STP1/0/09/14');
    await dialog.locator('.st-replay button').click();
    if (!(await dialog.locator('.st-replay output').innerText())) throw Error('No guest feedback');
    await dialog.locator('.st-nav button').nth(1).click();
    await dialog.locator('.st-playhouse > select').selectOption('0');
  }
  await shot('stage', '.st-cues');
  if (after) {
    const play = dialog.locator('.st-playhouse');
    const arrow = play.locator('.st-arrows button');
    for (const key of 'EENEEEES') await arrow.nth('NESW'.indexOf(key)).click();
    const commit = play.locator('.st-curtain');
    await commit.waitFor();
    const code = play.locator('.st-scripts textarea').first();
    if (await code.inputValue() !== 'STC1/ferry/-/EENEEEES') throw Error('Route mismatch');
    await commit.click();
    await play.locator('.st-forks button').first().waitFor();
  }
  await shot('fork', '.st-forks');
  if (after) {
    const play = dialog.locator('.st-playhouse');
    await play.locator('.st-forks button').first().click();
    await play.locator('.st-previous button').first().click();
    await play.locator('.st-projection input').evaluate(el => {
      el.value = String(Number(el.max) * .5);
      el.dispatchEvent(new Event('input'));
    });
  }
  await shot('screen', '.st-projection canvas');
  if (after) {
    await dialog.locator('.st-playhouse > select').selectOption('4');
    await dialog.locator('.st-projection canvas').waitFor();
  }
  await shot('wharf', '.st-projection canvas');
  if (after) {
    await dialog.locator('.st-playhouse > select').selectOption('5');
    await dialog.locator('.st-arrows button').nth(1).click();
  }
  await shot('loom', '.st-projection canvas');
  if (after) await dialog.locator('.st-playhouse > select').selectOption('0');
  if (after) {
    await dialog.locator('.st-nav button').nth(2).click();
    await dialog.locator('.st-daily button').first().click();
    await dialog.locator('.st-atlas summary').click();
    await dialog.locator('.st-atlas select').first().selectOption('bridge');
    await dialog.locator('.st-atlas select').last().selectOption('show');
  }
  await shot('map', '.st-atlas canvas');
  if (after) {
    await dialog.locator('.st-atlas button').click();
    await dialog.locator('.st-ledger summary').click();
    if (await dialog.locator('.st-ledger li').count() < 2) throw Error('Missing trip');
  }
  await shot('ledger', '.st-ledger .st-deck');
  const editor = dialog.locator('.st-director');
  if (after) {
    await dialog.locator('.st-nav button').nth(3).click();
    await editor.locator('.st-edits button').first().click();
    await editor.locator('.st-deck select').nth(1).selectOption('moon');
    await editor.locator('.st-deck select').nth(3).selectOption('kite');
    await editor.locator('.st-order summary').click();
    await editor.locator('.st-cue-list button').nth(1).waitFor();
  }
  await shot('duet', '.st-director canvas');
  if (after) {
    await editor.locator('.st-film summary').click();
    const code = editor.locator('.st-film textarea').first();
    const take = await code.inputValue();
    if (!take.startsWith('STD1/') || take.split('/').length !== 5) throw Error('Missing second cue');
    await editor.locator('.st-edits button').nth(1).click();
    if (take === await code.inputValue()) throw Error('Undo failed');
    await editor.locator('.st-film textarea').last().fill(take);
    await editor.locator('.st-film button').click();
    if (take !== await code.inputValue()) throw Error('Direction import failed');
    const slider = editor.locator(':scope > input');
    await slider.press('End');
    await slider.press('Home');
    await editor.locator('.st-transport button').first().click();
    await page.waitForFunction(() => Number(document.querySelector('.st-director > input').value) > 100);
    await editor.locator('.st-transport button').nth(1).click();
  }
  await shot('cues', '.st-cue-list');
  const calls = editor.locator('.st-calls');
  if (after) {
    await calls.locator(':scope > summary').click();
    await calls.locator(':scope > .st-tools button').first().click();
    const anchor = editor.locator('.st-motion input').nth(1);
    await anchor.press('ArrowRight');
    await anchor.press('ArrowRight');
    await calls.locator('.st-record').nth(1).locator('button').first().click();
    await anchor.press('ArrowLeft');
    await anchor.press('ArrowLeft');
    await editor.locator('details').filter({ has: page.locator('.st-motion') }).locator('summary').click();
    const wing = editor.locator('.st-motion input').nth(8);
    await wing.press('ArrowLeft');
    await wing.press('ArrowLeft');
    const submit = calls.locator(':scope > button');
    if (await submit.isDisabled()) throw Error('Unmet river call ' + await calls.innerText());
    await submit.click();
    await editor.locator('.st-reels summary').click();
    // Reel cards arrive on toggle. The shelf undo button exists even before that event.
    await editor.locator('.st-reels .st-record button').first().click();
    if (!await editor.locator('.st-reels > button').isEnabled()) throw Error('Reel save failed');
  }
  await shot('commission', '.st-calls > output:first-of-type');
  if (after) {
    await dialog.locator('.st-nav button').nth(2).click();
    await dialog.locator('.st-guests summary').click();
    await dialog.locator('.st-guests button').click();
    if (!(await dialog.locator('.st-company > output').innerText()).includes('★3')) throw Error('Missing premiere');
  }
  await shot('guest', '.st-guests');
  const lights = dialog.locator('.st-light');
  if (after) {
    await dialog.locator('.st-nav button').nth(4).click();
    await lights.locator(':scope > .st-beams button:enabled').click();
    if (!(await lights.locator('[role=status]').innerText()).includes('★★★')) throw Error('No light clear');
    await lights.locator('.st-light-nav button').first().click();
    await lights.locator('.st-light-nav button').nth(1).click();
    await lights.locator(':scope > select').selectOption('7');
  }
  await shot('prism', '.st-light > .st-beams');
  if (after) {
    await lights.locator('.st-light-nav button').nth(2).click();
    await lights.locator('.st-inspector summary').click();
    await lights.locator('.st-inspector input').press('End');
  }
  await shot('trace', '.st-inspector');
  const maker = lights.locator('.st-design');
  if (after) {
    await maker.locator('summary').click();
    const tool = maker.locator('select').first();
    const grid = maker.locator('.st-beam-keys button');
    await maker.locator('select').nth(2).selectOption('1');
    await grid.nth(28).click();
    await tool.selectOption('window');
    await grid.nth(4).click();
    await tool.selectOption('mirror');
    await maker.locator('input').first().check();
    await grid.nth(32).click();
    await maker.locator('.st-tools').last().locator('button').last().click();
    const puzzle = await maker.locator('textarea').inputValue();
    if (puzzle !== 'STL1/E1TR A5L1R E5M1/') throw Error('Invalid custom plot ' + puzzle);
  }
  await shot('maker', '.st-design canvas');
  if (after) {
    await maker.locator(':scope > button').click();
    await lights.locator(':scope > .st-beams button:enabled').click();
    if (!(await lights.locator('[role=status]').innerText()).includes('★★★')) throw Error('Custom plot failed');
  }
  await shot('custom', '.st-light > .st-beams');
  const festival = lights.locator('.st-festival');
  if (after) {
    await festival.locator(':scope > summary').click();
    const keys = festival.locator('.st-beam-keys button');
    for (const stage of [[32], [30, 9, 12, 33]]) {
      for (const i of stage) await keys.nth(i).click();
      await festival.locator('.st-record > button').click();
    }
  }
  await shot('festival', '.st-festival canvas');
  if (after) {
    for (const i of [22, 26, 36]) await festival.locator('.st-beam-keys button').nth(i).click();
    await festival.locator('.st-record > button').click();
    if (!(await festival.locator(':scope > strong').innerText()).includes('★★★')) throw Error('Festival result');
    await festival.locator('details summary').click();
    if (await festival.locator('textarea').first().inputValue() !== 'STG1/roof/E5/C5C2F2F5/B4F4B6/-') {
      throw Error('Missing festival record');
    }
  }
  await shot('encore', '.st-festival textarea[readonly]');
  const mobile = dialog.locator('.st-mobile');
  if (after) {
    await dialog.locator('.st-nav button').nth(5).click();
    await mobile.locator('.st-pins button').first().click();
    await mobile.locator(':scope > button').first().waitFor();
    await mobile.locator('select').selectOption('11');
  }
  await shot('balance', '.st-mobile canvas');
  if (after) {
    for (const i of [2, 7, 3, 2, 2, 1, 4, 0, 7]) {
      await mobile.locator('.st-rig-tools button').last().click();
      const peg = mobile.locator('.st-pins button').nth(i);
      if (!await peg.evaluate(el => el === document.activeElement)) throw Error('Incorrect pin hint');
      await peg.click();
    }
    await mobile.locator('.st-rig-tools button').first().click();
    await mobile.locator('.st-rig-tools button').nth(1).click();
    await mobile.locator('.st-ties summary').click();
    const text = await mobile.locator('.st-ties textarea').first().inputValue();
    if (!text.startsWith('STB1.b.')) throw Error('Missing mobile replay');
  }
  await shot('knots', '.st-mobile canvas');
  if (after) {
    await mobile.locator(':scope > button').first().click();
    const film = editor.locator('.st-film textarea').first();
    const mounted = await film.inputValue();
    if (!mounted.startsWith('STD2/STB1.b.')) throw Error('Missing mobile');
    await editor.locator('.st-hanger button').click();
    if (!(await film.inputValue()).startsWith('STD1/')) throw Error('Remove mobile');
    await editor.locator('.st-film textarea').last().fill(mounted);
    await editor.locator('.st-film button').click();
    if (mounted !== await film.inputValue()) throw Error('Restore mobile');
  }
  await shot('hang', '.st-director canvas');
  const letters = dialog.locator('.st-mailbag');
  if (after) {
    await dialog.locator('.st-nav button').nth(2).click();
    await letters.locator(':scope > summary').click();
    await letters.locator(':scope > select').selectOption('ribbon');
    await letters.locator('.st-letter-guide summary').click();
    await letters.locator('.st-letter-guide button').waitFor();
  }
  await shot('letter', '.st-mailbag > .st-record');
  if (after) {
    const ticket = dialog.locator('.st-ticket textarea').first();
    const old = await ticket.inputValue();
    await letters.locator('.st-letter-guide button').click();
    if ((await ticket.inputValue()) !== old + '|letter:ribbon.0.0') throw Error('Unexpected itinerary step');
    await letters.locator('.st-letter-guide summary').click();
    await letters.locator('.st-letter-guide button').waitFor();
  }
  await shot('promise', '.st-letter-guide');
  if (after) {
    await dialog.locator('.st-ledger button').click();
    if ((await dialog.locator('.st-ticket textarea').first().inputValue()).includes('letter:')) throw Error('Letter undo');
    await dialog.locator('.st-nav button').nth(6).click();
    const beads = dialog.locator('.st-bead');
    await beads.locator('.st-levels button').last().click();
    await beads.locator('[data-at="4"]').click();
    await beads.locator('[data-at="7"]').click();
    if (!(await beads.locator('small').first().textContent()).includes('1/15')) throw Error('Bead exhibit');
    await beads.locator(':scope > select').selectOption('13');
    await beads.locator('.st-projections button').first().click();
    await beads.locator('.st-cabinet canvas + div button').click();
  }
  await shot('beads', '.st-bead canvas');
  await shot('rays', '.st-projections');
  if (after) {
    const beads = dialog.locator('.st-bead');
    await beads.locator(':scope > .st-tools button').last().click();
    await beads.locator('[data-at="0"]').click();
    await beads.locator('.st-levels button').last().click();
    await beads.locator('[data-at="7"]').click();
    const design = await beads.locator('textarea').first().inputValue();
    if (!design.startsWith('STQ1/2/2/') || design.includes(':')) throw Error('Spoiled design');
    await beads.locator('summary').click();
    await beads.locator('textarea').last().fill(design);
    await beads.locator('details button').click();
    if (!(await beads.locator('textarea').first().inputValue()).endsWith(':........')) throw Error('Guest board');
    await dialog.locator('.st-nav button').nth(7).click();
    const paper = dialog.locator('.st-paper');
    await paper.locator(':scope > select').selectOption('14');
    await paper.locator('.st-folding button').first().click();
    await paper.locator('.st-punch select').nth(1).selectOption('b');
  }
  await shot('fold', '.st-paper canvas');
  if (after) {
    const paper = dialog.locator('.st-paper');
    for (let i = 0; i < 5; i++) {
      await paper.locator('.st-print-help button').first().click();
      await paper.locator('.st-print-help button').nth(1).click();
    }
    await paper.locator('.st-tools button').first().click();
  }
  await shot('cut', '.st-paper canvas');
  if (after) {
    await dialog.locator('.st-print-help button').nth(2).click();
    await dialog.locator('.st-panels button').waitFor();
    await dialog.locator('.st-hanger button').waitFor();
  }
  await shot('lantern', '.st-director canvas');
  if (after) {
    await dialog.locator('.st-nav button').nth(8).click();
    const cloth = dialog.locator('.st-cloth');
    await cloth.locator(':scope > select').selectOption('15');
    for (let i = 0; i < 6; i++) {
      await cloth.locator('.st-tailor button').first().click();
      await cloth.locator('.st-tailor button').last().click();
    }
  }
  await shot('needle', '.st-cloth > .st-cabinet canvas');
  if (after) {
    const cloth = dialog.locator('.st-cloth');
    for (let i = 0; i < 6; i++) {
      await cloth.locator('.st-tailor button').first().click();
      await cloth.locator('.st-tailor button').last().click();
    }
    await cloth.locator('.st-curtain button').click();
    await dialog.locator('.st-rail button').waitFor();
  }
  await shot('curtain', '.st-director canvas');
  if (after) {
    await dialog.locator('.st-nav button').nth(8).click();
    const loom = dialog.locator('.st-loom');
    await loom.locator('summary').first().click();
    for (let i = 0; i < 2; i++) {
      await loom.locator('.st-shuttle button').first().click();
      await loom.locator('.st-shuttle button').last().click();
    }
  }
  await shot('shuttle', '.st-loom canvas');
  if (after) {
    const loom = dialog.locator('.st-loom');
    for (let i = 0; i < 2; i++) {
      await loom.locator('.st-shuttle button').first().click();
      await loom.locator('.st-shuttle button').last().click();
    }
    await loom.locator('.st-loom-finish button').click();
    const counter = dialog.locator('.st-fabrics');
    await counter.locator('.st-deck button').first().click();
    const proof = await dialog.locator('.st-ticket textarea').first().inputValue();
    if (!proof.includes('textile:lesson~STW1.0.')) throw Error('Missing textile entry');
  }
  await shot('textiles', '.st-fabrics > .st-record > canvas');
  if (after) {
    const march = dialog.locator('.st-march');
    await march.locator('summary').first().click();
    await march.locator(':scope > select').selectOption('15');
    for (let i = 0; i < 3; i++) {
      await march.locator('.st-march-help button').first().click();
      await march.locator('.st-march-help button').last().click();
    }
  }
  await shot('banners', '.st-march canvas');
  if (after) {
    const march = dialog.locator('.st-march');
    for (let i = 0; i < 4; i++) {
      await march.locator('.st-march-help button').first().click();
      await march.locator('.st-march-help button').last().click();
    }
    await march.locator('.st-march-result').waitFor();
    await march.locator('.st-parade-strip summary').click();
    await march.locator('.st-parade-strip button').nth(2).click();
    await march.locator('.st-parade-strip select').selectOption('insert');
    await march.locator('.st-parade-strip button').last().click();
  }
  await shot('march', '.st-march-result');
  if (after) await dialog.locator('.st-ledger button').click();
  if (after) {
    await dialog.locator('.st-nav button').nth(2).click();
    const gallery = dialog.locator('.st-exhibit');
    await gallery.locator('summary').first().click();
    // The canvas exists before the details toggle loads the current city's floor.
    const floor = gallery.locator(':scope > canvas[aria-label]');
    await floor.waitFor();
    for (const key of ['Down', 'Down', 'Right']) await floor.press('Arrow' + key);
    await gallery.locator(':scope > output').filter({ hasText: /^4\/9/ }).waitFor();
  }
  await shot('gallery', '.st-exhibit > canvas');
  if (after) {
    const gallery = dialog.locator('.st-exhibit');
    const floor = gallery.locator(':scope > canvas[aria-label]');
    for (const key of ['Up', 'Up', 'Right', 'Down', 'Down']) await floor.press('Arrow' + key);
    await gallery.locator('.st-admission button').click();
    const saved = await dialog.locator('.st-ticket textarea').first().inputValue();
    if (!saved.includes('exhibit:bridge~SSENNESS~o')) throw Error('Gallery admission');
    await dialog.locator('.st-ledger button').click();
    await gallery.locator(':scope > select').selectOption('mill');
  }
  await shot('docent', '.st-exhibit > canvas');
  if (after) {
    const draft = dialog.locator('.st-drafter');
    await draft.locator('summary').first().click();
    await draft.locator('.st-tiles button').nth(4).click();
    if (!(await draft.locator(':scope > output').first().textContent())) throw Error('Missing parity notice');
    await draft.locator('.st-tools').nth(1).locator('button').first().click();
    await draft.locator('.st-tools').nth(2).locator('button').first().click();
    await draft.locator('.st-tiles .st-cross').first().waitFor();
  }
  await shot('designer', '.st-tiles');
  if (after) {
    const draft = dialog.locator('.st-drafter');
    await draft.locator('.st-tools').nth(2).locator('button').last().click();
    await draft.locator('canvas').focus();
    for (const key of ['Down','Down','Right','Up','Up','Right','Down','Down']) {
      await page.keyboard.press('Arrow' + key);
    }
    const code = await draft.locator(':scope > textarea').inputValue();
    if (code !== 'STG1:@../.../..!:' + 'SSENNESS') throw Error('Trial code ' + code);
    await draft.locator('.st-floorbook > summary').click();
    await draft.locator('.st-floorbook button').first().click();
    await draft.locator('.st-trial .st-tools').nth(1).locator('button').last().click();
    await draft.locator('input[type=range]').press('End');
  }
  await shot('retrace', '.st-trial canvas');
  if (after) {
    await dialog.locator('.st-green > summary').click();
    await dialog.locator('.st-sign > summary').click();
  }
  await shot('cast', '.st-sign .st-portrait:first-child');
  if (after) {
    const green = dialog.locator('.st-green');
    for (let i = 0; i < 2; i++) await green.locator('.st-sign button').first().click();
    await green.locator('.st-sign > summary').click();
    await green.locator('.st-lesson button').first().click();
    await green.locator('.st-revue > select').selectOption('alley');
    await green.locator('.st-revue .st-tools button').first().click();
  }
  await shot('audition', '.st-audition');
  if (after) {
    const onStage = dialog.locator('.st-audition button');
    let additional = 0;
    while (await onStage.isDisabled() && additional < 3) {
      await dialog.locator('.st-daily button').last().click();
      additional++;
    }
    await dialog.locator('.st-conduct > summary').click();
    for (let i = 0; i < 7; i++) {
      await dialog.locator('.st-coach button').first().click();
      await dialog.locator('.st-current-beat > button').click();
    }
  }
  await shot('baton', '.st-conduct canvas');
  if (after) {
    await dialog.locator('.st-conductor button').first().click();
    await dialog.locator('.st-conductor button').nth(1).click();
    await dialog.locator('.st-concert-end button').click();
    await dialog.locator('.st-members .st-portrait').first().locator(':scope > button').first().click();
    await dialog.locator('.st-stage-diary summary').click();
    if (!(await dialog.locator('.st-ticket textarea').first().inputValue()).endsWith('|crew:talk.sol.0')) throw Error('Missing cast story');
  }
  await shot('memory', '.st-stage-diary');
  if (after) {
    const saved = dialog.locator('.st-ticket textarea').first();
    for (let i = 0; i < 8 && (await saved.inputValue()).includes('|crew:'); i++) {
      await dialog.locator('.st-ledger button').click();
    }
    if ((await saved.inputValue()).includes('|crew:')) throw Error('Crew undo');
    await dialog.locator('.st-residence > summary').click();
    await dialog.locator('.st-itinerary-guide > summary').click();
    await dialog.locator('.st-itinerary-guide button').waitFor();
  }
  await shot('residence', '.st-itinerary');
  if (after) {
    const ticket = dialog.locator('.st-ticket');
    if (!(await ticket.evaluate(el => el.open))) await ticket.locator('summary').click();
    const original = await ticket.locator('textarea').first().inputValue();
    const replace = async text => {
      await ticket.locator('textarea').last().fill(text);
      await ticket.locator(':scope > button').first().click();
      await ticket.locator('.st-record button').first().click();
      if ((await ticket.locator('textarea').first().inputValue()) !== text) throw Error('Ticket exchange');
    };
    await replace('STT1|arch|5|crew:join.sol|crew:join.byeol|mend|mend|revue:alley.sol.byeol|stamp:glass.4|go:willow|' +
      'revue:soda.byeol.sol|stamp:glass.7|go:pine|crew:join.dam|crew:join.ru|mend|revue:dawn.sol.dam.ru.byeol|stamp:glass.13');
    await replace(original);
    await dialog.locator('.st-album summary').click();
    await dialog.locator('.st-album canvas').waitFor();
  }
  await shot('postcard', '.st-album canvas');
  if (after) {
    const fest = dialog.locator('.st-screenings');
    await fest.locator('summary').first().click();
    const exchange = fest.locator('.st-festival-import');
    await exchange.locator('summary').click();
    const input = exchange.locator('textarea');
    await input.fill('STP1:ford:012:STT1|bridge|5|street|go:mill|street');
    await exchange.locator('button').click();
    await fest.locator('.st-shot-list button').nth(2).click();
  }
  await shot('journey', '.st-viewing > canvas');
  if (after) {
    const fest = dialog.locator('.st-screenings');
    await fest.locator('.st-viewing summary').click();
    await fest.locator('.st-viewing a').waitFor();
  }
  await shot('programme', '.st-viewing details canvas');
  if (after) {
    await dialog.locator('.md-header button').click();
    await dialog.waitFor({ state: 'detached' });
  }
}

export async function run({ page, side, url, capture }) {
  const origin = new URL(url).origin;
  await page.route(origin + '/theatre', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<script src="/i18n/i18n.js"></script><body></body>',
  }));
  for (const lang of ['ko', 'en']) {
    await page.goto(origin + '/theatre');
    await enter(page, lang === 'en');
    await tour(page, side === 'after', async (id, anchor) => {
      const inside = side === 'after' && id !== 'calendar';
      const root = inside ? '#shadow-troupe' : '#culture-calendar';
      const focus = inside ? anchor : '#open-district-fair';
      await page.locator(focus).filter({ visible: true }).evaluate(el => el.scrollIntoView({ block: 'center' }));
      if (await page.locator(root).evaluate(el => el.scrollWidth > el.clientWidth + 1)) throw Error('Overflow at ' + id);
      await capture(id + '-' + lang, root);
    });
  }
}
