// Standalone browser playback. No account, development server or public network required.
import assert from 'node:assert/strict';
import { journalPlay, watchPlay, nightPlay, alertPlay, gatePlay } from './introductions-gate.mjs';
import { duelPlay, inkPlay } from './introductions-ink.mjs';
import { cupPlay, radioPlay } from './introductions-radio.mjs';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { routes } from '../public/god/introductions/encounter.js';
import { requests } from '../public/god/introductions/neighbours.js';

import { duets } from '../public/god/introductions/duets.js';
import { solve } from '../public/god/introductions/rendezvous.js';

import { files } from '../public/god/introductions/casebook.js';
import { audit, journeys } from '../public/god/introductions/evidence.js';

import { readFileCode } from '../public/god/introductions/case-code.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
const base = 'https://introductions.test';
const root = new URL('../public/', import.meta.url);

async function visit(width, height, english, run) {
  const p = await browser.newPage({ viewport: { width, height } });
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on('pageerror', err => errors.push(err.message));
  const resources = [];
  await p.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== base) return route.abort();
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html',
      body: '<!doctype html><meta charset=utf-8><button id="launch">Open</button>' });
    const file = new URL(url.pathname.slice(1), root);
    if (!file.href.startsWith(root.href) || !/\.(js|json)$/.test(file.pathname)) return route.abort();
    resources.push(url.pathname);
    await route.fulfill({ contentType: file.pathname.endsWith('.js') ? 'text/javascript' : 'application/json',
      body: await readFile(file) });
  });
  try {
    await p.goto(base);
    const mount = () => p.evaluate(on => {
      window.__i18n = { on };
      document.querySelector('#launch').onclick = async () => {
        const { showNotebook } = await import('/god/introductions/open.js');
        showNotebook(window.streetShows);
      };
    }, english);
    await mount();
    assert.equal(resources.length, 0);
    const launch = () => p.locator('#launch').click();
    const find = key => p.locator('[data-key="' + key + '"]');
    const press = key => find(key).click();
    const check = async () => {
      const [w, inner, content] = await p.locator('dialog').evaluate(d => [d.scrollWidth, d.clientWidth, d.textContent]);
      assert.ok(w <= inner + 1, 'Horizontal scrolling at ' + width);
      if (english && [missingType, printShop, tracePlay].includes(run) && await find('typeTabpress').count()) {
        // The names are the spelling puzzle itself, including in English.
        const cast = JSON.parse(await readFile(new URL('data/npc/seoul-citizens.json', root)));
        const names = new Set(cast.citizens.map(c => c.displayName));
        const sample = await find('typeBack0').count() ?
          (await find('typeBack0').textContent()).match(/[가-힣]+/)[0] : '';
        for (const token of content.match(/[가-힣]+/g) ?? []) {
          assert.ok(names.has(token) || (token.length === 1 && sample.includes(token)), token);
        }
      } else if (english) assert.doesNotMatch(content, /[가-힣]/);
    };
    await launch();
    await check();
    assert.equal(resources.some(path => path.startsWith('/data/')), false);
    const reload = async () => {
      await p.reload();
      await mount();
      await launch();
    };
    await run({ p, launch, find, press, check, reload });
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}

async function lifecycle({ p, launch, press, check }) {
  await press('solo');
  await press('visit1.0.0');
  await press('visit4.0.0');
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let requested = false;
  await p.route('**/data/*.json', async route => {
    requested = true;
    await gate;
    await route.abort();
  });
  await press('visit7.0.0');
  await p.locator('dialog svg').waitFor();
  await press('exit');
  await p.locator('dialog').waitFor({ state: 'detached' });
  release();
  assert.ok(requested);
  await launch();
  await p.getByText(/Base map unavailable/).waitFor();
  await check();
  assert.equal(await p.locator('dialog svg circle').count(), 4);
  await p.unroute('**/data/*.json');
  await press('zoom');
  await p.locator('dialog svg path').first().waitFor();
  assert.equal(await p.locator('dialog').count(), 1);
  await p.keyboard.press('Escape');
  await p.locator('dialog').waitFor({ state: 'detached' });
}

async function campaign({ p, find, press, check, launch }) {
  await press('pin0');
  await press('pin1');
  await press('compare');
  await check();
  await press('apply');
  await press('undo');
  assert.ok(await find('route0').isDisabled());
  await press('redo');
  await press('reset');
  for (let i = 0; i < 6; i++) {
    await find('show').selectOption(String(i));
    await press('compare');
    await check();
    await press('apply');
    await press('confirm');
  }
  await press('solo');
  await find('request').selectOption('1');
  await press('visit1.0.0');
  await press('hint');
  await press('rewind');
  await press('forward');
  await press('previous');
  for (const [i, request] of requests.entries()) {
    await find('request').selectOption(String(i));
    await check();
    const play = async record => {
      for (const leg of record.path) {
        await press('talk' + leg.talk);
        await press('visit' + leg.key);
      }
      await p.locator('dialog svg').waitFor();
      await check();
    };
    const [first, second] = routes(request);
    await play(first);
    if (i === 1) {
      await press('restart');
      await play(second);
      await find('compareRun').selectOption('1');
      await check();
    }
    await press('zoom');
    await p.locator('dialog svg path').first().waitFor();
  }
  await press('exit');
  await p.locator('dialog').waitFor({ state: 'detached' });
  await launch();
  await p.getByText('12 / 12', { exact: true }).waitFor();
  await press('crew');
  await p.getByText('6 / 6', { exact: true }).waitFor();
}

async function pairs({ p, find, press, check, launch }) {
  await press('pair');
  await press('pairVisit1.0.0');
  await press('lockPair');
  await press('runner1');
  assert.equal(await find('pairVisit1.0.0').count(), 0);
  await press('timePair');
  await press('hintPair');
  await find('pairPriority').selectOption('2');
  await check();
  await press('resetPair');
  await press('undoPair');
  await press('redoPair');
  await press('runner0');
  for (const [i, stage] of duets.entries()) {
    await find('duet').selectOption(String(i));
    const { states } = solve(stage).repair;
    await check();
    // Use the real controls, without pointer travel for every step.
    await p.evaluate(paths => {
      function click(key) {
        const el = document.querySelector('[data-key="' + key + '"]');
        if (!el || el.disabled) throw Error('Unavailable control ' + key);
        el.click();
      }
      paths.forEach((path, side) => {
        click('runner' + side);
        for (const leg of path) {
          click('pairTalk' + leg.talk);
          click('pairVisit' + leg.key);
        }
      });
    }, states.map(s => s.path));
    await p.locator('dialog svg path').first().waitFor();
    if (!await find('clock').count()) await press('timePair');
    await find('clock').evaluate(el => {
      el.value = '7';
      el.dispatchEvent(new Event('input'));
    });
    assert.equal(await find('clock').getAttribute('aria-valuetext'), '16:07');
    await check();
    if (i === 0) {
      await press('pairMap');
      await press('runner0');
      await check();
    }
  }
  await press('exit');
  await p.locator('dialog').waitFor({ state: 'detached' });
  await launch();
  await p.getByText('12 / 12', { exact: true }).waitFor();
}

async function challenges({ p, find, press, check, launch }) {
  const input = async code => {
    await find('cardInput').fill(code);
    await press('receive');
  };
  await press('post');
  await input('SI1-22222223');
  assert.equal(await find('pickCard').count(), 0);
  await input(' si1-22222222 ');
  assert.equal(await find('cardLeg').count(), 0);
  await check();
  await press('records');
  assert.equal(await find('outCode').count(), 0);
  await press('inbox');
  await press('playCard');
  assert.equal(await find('request').inputValue(), '0');
  await press('visit1.0.0');
  await press('reviewCard');
  await press('playCard');
  await press('visit4.0.0');
  await press('visit7.0.0');
  assert.equal(await find('outCode').inputValue(), 'SI1-22222222');
  await find('exportGoal').selectOption('1');
  const walking = await find('outCode').inputValue();
  assert.notEqual(walking, 'SI1-22222222');
  await press('reviewCard');
  await press('revealCard');
  await find('cardLeg').selectOption('2');
  await check();
  await input(walking);
  await input(walking);
  assert.equal(await find('pickCard').locator('option').count(), 2);
  await find('filterCards').selectOption('3');
  assert.equal(await find('pickCard').locator('option').count(), 2);
  await press('forgetCard');
  await press('cancelRemove');
  await press('forgetCard');
  await press('removeCard');
  assert.equal(await find('pickCard').locator('option').count(), 1);
  await press('records');
  assert.equal(await find('personal').locator('option').count(), 3);
  await press('inbox');
  await input('SI1-3D2A6J6BCH66DC6HY');
  await press('revealCard');
  await find('cardRow').selectOption('1');
  await find('cardLeg').selectOption('5');
  await check();
  await press('playCard');
  assert.equal(await find('duet').inputValue(), '11');
  await press('crew');
  await press('compare');
  await press('apply');
  assert.equal(await find('outCode').count(), 0);
  await press('confirm');
  const dispatch = await find('outCode').inputValue();
  await press('post');
  await input(dispatch);
  await press('revealCard');
  await find('cardRow').selectOption('1');
  await check();
  await press('exit');
  await p.locator('dialog').waitFor({ state: 'detached' });
  await launch();
  await press('playCard');
  assert.equal(await find('outCode').inputValue(), dispatch);
}

async function cases({ p, press, find, check, launch }) {
  await press('cases');
  await find('candidateNumber').fill('20');
  await press('jumpTrip');
  assert.equal(await find('candidateNumber').inputValue(), '20');
  await press('caseHint');
  await press('compareTrip');
  await press('tripNext');
  await press('caseLegs');
  await find('legFilter0').selectOption('1');
  await check();
  await press('caseUndo');
  await press('caseRedo');
  await press('clearCase');
  for (const [i, file] of files.entries()) {
    await find('case').selectOption(String(i));
    const { candidates } = audit(journeys(requests[file.request]), file.claims);
    const [{ suspect }] = candidates;
    const mark = async (index, value) => {
      await find('mark' + index).evaluate((field, v) => {
        field.value = String(v);
        field.dispatchEvent(new Event('change'));
      }, value);
    };
    for (let j = 0; j < file.claims.length; j++) await mark(j, 1);
    if (!i) {
      await check();
      await press('fixCase');
      await press('caseUndo');
    }
    await mark(suspect, 2);
    await press('judge');
    await p.locator('dialog svg').waitFor();
    await find('omit').selectOption(String(file.claims.length - 1));
    await check();
  }
  await press('exit');
  await p.locator('dialog').waitFor({ state: 'detached' });
  await launch();
  await p.getByText('12 / 12', { exact: true }).first().waitFor();
  await find('case').selectOption('0');
  assert.ok(await find('judge').isDisabled());
  await press('solo');
  assert.equal(await find('outCode').count(), 0);
}

async function studio({ p, press, find, check, launch }) {
  await press('cases');
  await press('press');
  await press('writer');
  await press('firstRun');
  await press('visit1.0.0');
  await press('visit4.0.0');
  await press('visit7.0.0');
  await press('makeCase');
  await press('startCase');
  await check();
  const original = await find('outCode').inputValue();
  const file = readFileCode(original);
  assert.equal(file.request, 0);
  await press('laterReport');
  assert.notEqual(await find('outCode').inputValue(), original);
  await press('pressUndo');
  await press('newReport');
  await find('measure').selectOption('0');
  await press('commitReport');
  await press('pressUndo');
  assert.equal(await find('outCode').inputValue(), original);
  await press('exit');
  await p.locator('dialog').waitFor({ state: 'detached' });
  await launch();
  assert.equal(await find('outCode').inputValue(), original);
  await press('testCase');
  assert.equal(await find('openShared0').count(), 0);
  await find('caseInput').fill('FILE1-INVALID');
  assert.equal(await find('saveShared').count(), 0);
  await press('verifyCase');
  assert.equal(await find('saveShared').count(), 0);
  await find('caseInput').fill(original.toLowerCase());
  await press('verifyCase');
  await press('saveShared');
  await check();
  await find('caseInput').fill(original);
  await press('verifyCase');
  await press('resumeShared');
  const { candidates } = audit(journeys(requests[0]), file.claims);
  for (const [i] of file.claims.entries()) {
    await find('mark' + i).selectOption(i === candidates[0].suspect ? '2' : '1');
  }
  await press('judge');
  await p.locator('dialog svg').waitFor();
  await check();
  await press('builtIn');
  await p.getByText('0 / 12', { exact: true }).first().waitFor();
  await press('press');
  await press('openShared0');
  assert.ok(await find('judge').isDisabled());
  await press('press');
  await press('removeShared0');
  await press('keepShared');
  await press('removeShared0');
  await press('deleteShared0');
  assert.equal(await find('openShared0').count(), 0);
  await press('exitStudio');
  assert.equal(await find('case').inputValue(), '0');
}

async function transfer({ p, press, find, check }) {
  await press('pin0');
  await press('compare');
  await press('apply');
  await press('confirm');
  await press('undo');
  await press('pair');
  await press('pairVisit1.0.0');
  await press('lockPair');
  await press('runner1');
  await press('timePair');
  await press('cases');
  await find('mark1').selectOption('2');
  await press('solo');
  await press('visit1.0.0');
  await press('visit4.0.0');
  await press('visit7.0.0');
  const card = await find('outCode').inputValue();
  await press('previous');
  await press('transfer');
  await press('exportBook');
  await find('bookOutput').waitFor();
  const code = await find('bookOutput').inputValue();
  assert.match(code, /^BOOK1-/);
  await find('bookInput').fill(code);
  await press('checkBook');
  await find('applyBook').waitFor();
  assert.ok(await find('applyBook').isDisabled());
  await check();
  await press('cancelBook');
  const en = await p.evaluate(() => window.__i18n.on);
  await p.reload();
  await p.evaluate(async on => {
    window.__i18n = { on };
    const { showNotebook } = await import('/god/introductions/open.js');
    showNotebook();
  }, en);
  // A marker entered here must survive the incoming conflicting case.
  await press('cases');
  await find('mark0').selectOption('1');
  await press('transfer');
  await find('bookInput').fill(code);
  await press('checkBook');
  await find('applyBook').waitFor();
  assert.ok(await find('import-cases-0').isDisabled());
  assert.ok(await find('import-solo-0').isChecked());
  await find('import-pair-0').uncheck();
  await press('applyBook');
  await check();
  await press('continueTrip');
  assert.ok(await find('forward').isEnabled());
  await press('forward');
  assert.equal(await find('outCode').inputValue(), card);
  await press('crew');
  assert.ok(await find('route0').isDisabled());
  await press('redo');
  assert.ok(await find('outCode').isVisible());
  await press('cases');
  assert.equal(await find('mark0').inputValue(), '1');
  assert.equal(await find('mark1').inputValue(), '0');
  await press('transfer');
  await find('bookInput').fill(code);
  await press('checkBook');
  await find('applyBook').waitFor();
  assert.ok(await find('import-crew-0').isDisabled());
  await press('applyBook');
  await press('continueTrip');
  assert.equal(await find('runner1').getAttribute('aria-pressed'), 'true');
  await find('clock').waitFor();
  await press('runner0');
  assert.equal(await find('lockPair').getAttribute('aria-pressed'), 'true');
  await check();
}

async function collection({ p, press, find, check }) {
  await press('post');
  await find('cardInput').fill('SI1-232G2K22');
  await press('receive');
  await press('playCard');
  await find('request').selectOption('0');
  await press('visit1.0.0');
  await press('visit4.0.0');
  await press('visit7.0.0');
  await press('makeCase');
  await press('startCase');
  const first = await find('outCode').inputValue();
  await press('laterReport');
  const second = await find('outCode').inputValue();
  assert.notEqual(second, first);
  await press('pressUndo');
  await find('measure').selectOption('1');
  const original = await find('quantity').inputValue();
  await find('quantity').selectOption(original === '0' ? '1' : '0');
  const edited = await find('quantity').inputValue();
  await press('library');
  await find('caseInput').fill(first);
  await press('verifyCase');
  await press('saveShared');
  await press('openShared0');
  await find('mark1').selectOption('2');
  await find('mark2').selectOption('1');
  await press('caseUndo');
  await press('transfer');
  await press('exportBook');
  await find('bookOutput').waitFor();
  const archive = await find('bookOutput').inputValue();
  assert.match(archive, /^BOOK2-/);
  const en = await p.evaluate(() => window.__i18n.on);
  await p.reload();
  await p.evaluate(async on => {
    window.__i18n = { on };
    const { showNotebook } = await import('/god/introductions/open.js');
    showNotebook();
  }, en);
  await press('cases');
  await press('press');
  await find('caseInput').fill(second);
  await press('verifyCase');
  await press('saveShared');
  await press('transfer');
  await find('bookInput').fill(archive);
  await press('checkBook');
  await find('applyBook').waitFor();
  await check();
  for (const kind of ['solo', 'inbox', 'guest', 'draft']) {
    assert.ok(await find('import-' + kind + '-0').isChecked());
  }
  await press('applyBook');
  await find('restored').selectOption('2');
  await press('continueTrip');
  assert.equal(await find('mark1').inputValue(), '2');
  await press('caseRedo');
  assert.equal(await find('mark2').inputValue(), '1');
  await press('press');
  await press('openShared0');
  assert.equal(await find('mark1').inputValue(), '0');
  await press('press');
  await press('openShared1');
  assert.equal(await find('mark1').inputValue(), '2');
  await press('press');
  await press('writer');
  assert.equal(await find('quantity').inputValue(), edited);
  assert.equal(await find('outCode').inputValue(), first);
  await press('pressRedo');
  assert.equal(await find('outCode').inputValue(), second);
  await press('post');
  assert.equal(await find('unpinCard').count(), 1);
  await press('transfer');
  await find('bookInput').fill(archive);
  await press('checkBook');
  await find('applyBook').waitFor();
  assert.ok(await find('applyBook').isDisabled());
  await check();
}

import { bulletins } from '../public/god/introductions/bulletins.js';
import { forecast } from '../public/god/introductions/contingency.js';

async function alerts({ p, press, find, check }) {
  await press('alerts');
  for (const i of [0, 9]) {
    const solution = forecast(bulletins[i]).optimum();
    await find('bulletin').selectOption(String(i));
    await press('deskTip');
    await check();
    for (const key of solution.trunk) await press('deskMove' + key);
    await press('switch0');
    for (const key of solution.tails[0]) await press('deskMove' + key);
    await press('otherDesk');
    for (const key of solution.tails[1]) await press('deskMove' + key);
    await find('bothReady').waitFor();
    await check();
    await press('reviseTrunk');
    assert.equal(await find('bothReady').count(), 0);
    await press('undoDesk');
    await find('bothReady').waitFor();
    await press('redoDesk');
    await press('recallDesk');
    await find('bothReady').waitFor();
    await check();
  }
  await find('exportGoal').selectOption('1');
  const challenge = await find('outCode').inputValue();
  await press('post');
  await find('cardInput').fill(challenge);
  await press('receive');
  await press('revealCard');
  await find('cardRow').selectOption('1');
  await check();
  await press('playCard');
  assert.equal(await find('bulletin').inputValue(), '9');
  await press('undoDesk');
  await press('transfer');
  await press('exportBook');
  await find('bookOutput').waitFor();
  const code = await find('bookOutput').inputValue();
  assert.match(code, /^BOOK3-/);
  const en = await p.evaluate(() => window.__i18n.on);
  await p.reload();
  await p.evaluate(async on => {
    window.__i18n = { on };
    const { showNotebook } = await import('/god/introductions/open.js');
    showNotebook();
  }, en);
  await press('transfer');
  await find('bookInput').fill(code);
  await press('checkBook');
  await find('applyBook').waitFor();
  await find('import-alerts-0').uncheck();
  await press('applyBook');
  await press('continueTrip');
  assert.equal(await find('bulletin').inputValue(), '9');
  assert.equal(await find('bothReady').count(), 0);
  await press('redoDesk');
  await find('bothReady').waitFor();
  assert.equal(await find('switch1').getAttribute('aria-pressed'), 'true');
  assert.equal(await find('outCode').inputValue(), challenge);
  await press('reviewCard');
  assert.ok(await find('unpinCard').isVisible());
  await check();
  await press('transfer');
  await find('bookInput').fill(code);
  await press('checkBook');
  await find('applyBook').waitFor();
  assert.ok(await find('import-alerts-9').isDisabled());
  assert.ok(await find('import-alerts-0').isChecked());
}

import { recordRelay } from '../public/god/introductions/relay-film.js';

async function weekPlans({ p, press, find, check }) {
  await press('city');
  await press('cityDay');
  await press('weekToggle');
  await find('weekPair').waitFor();
  assert.equal(await find('weekPair').locator('option').count(), 22);
  for (let day = 0; day <= 1; day++) {
    await press('weekStart' + day);
    assert.equal(await find('dayKind').inputValue(), String(day));
    for (let i = 0; i < 4; i++) {
      await press('dayHint');
      await press('dayFollow');
    }
    await find('dayDone').waitFor();
    await press('dayBack');
    await press('toWeek');
    await check();
  }
  await find('weekDone').waitFor();
  const first = await find('weekClock').textContent();
  await press('weekNext');
  assert.notEqual(await find('weekClock').textContent(), first);
  await press('weekPrev');
  assert.equal(await find('weekClock').textContent(), first);
  const contacts = await p.locator('[data-key^="common"][data-key$="-0"]').count();
  assert.ok(contacts >= 2);
  for (let i = 0; i < contacts; i++) {
    for (const d of [1, 0]) {
      const key = 'common' + i + '-' + d;
      await press(key);
      assert.ok((await find(key).textContent()).endsWith(await find('weekClock').textContent()));
    }
  }
  await find('weekSlider').press('End');
  assert.ok(await find('weekNext').isDisabled());
  await find('weekPair').selectOption('1');
  assert.equal(await find('weekDone').count(), 0);
  assert.equal(await p.locator('dialog svg').count(), 0);
  await find('weekPair').selectOption('0');
  await find('weekDone').waitFor();
  await press('weekStart0');
  assert.ok(await find('dayRedo').isEnabled());
  await press('releaseBudget');
  assert.equal(await find('toWeek').count(), 0);
  await check();
}

async function dayPlans({ p, press, find, check }) {
  await press('city');
  await press('cityDay');
  await find('dayTarget').waitFor();
  await find('dayKind').selectOption('1');
  await press('citySimple');
  await find('cityTask').waitFor();
  await press('cityDay');
  await find('dayTarget').waitFor();
  for (const day of [1, 0]) {
    await find('dayKind').selectOption(String(day));
    await find('dayLength').waitFor();
    const n = await find('dayLength').locator('option').count();
    assert.equal(n, day ? 4 : 3);
    await find('dayLength').selectOption(String(n - 1));
    await check();
    for (let i = 0; i < n + 3; i++) {
      assert.equal(await p.locator('dialog svg').count(), 0);
      await press('dayHint');
      if (!i) await find('dayGoal').selectOption(String(day + 1));
      await press('dayFollow');
    }
    await find('dayDone').waitFor();
    await check();
    await press('dayBack');
    assert.ok(await find('dayRedo').isEnabled());
    await press('dayRecordwalk');
    await find('dayDone').waitFor();
    await press('dayNext');
    assert.equal(await find('dayDone').count(), 0);
  }
  await press('citySimple');
  await find('cityTask').waitFor();
}

async function fieldPlay({ p, press, find, launch, check, reload }) {
  const spawn = () => p.evaluate(() => {
    window.__game = { st: { mode: 'walk', pos: { x: 0, z: 0 } },
      manifest: { origin: { lat: 37.5, lon: 127, kx: 88100, kz: 110540 } } };
    window.__mapLayers = [() => {}];
  });
  await spawn();
  await press('city');
  await press('cityField');
  await press('fieldKeep');
  await find('fieldSaved').waitFor();
  await find('fieldLevel').selectOption('2');
  await find('fieldArea').selectOption('24');
  async function plot() {
    for (let i = 0; i < 4; i++) {
      await press('fieldHint');
      const next = (await find('fieldTip').textContent()).slice(-1);
      await press('fieldPick' + 'ABCDEF'.indexOf(next));
    }
    await press('fieldSubmit');
  }
  await plot();
  await find('fieldDone').waitFor();
  await check();
  await press('fieldTry');
  assert.equal(await find('fieldDone').count(), 0);
  await plot();
  assert.equal(await find('railReady').count(), 0);
  await p.route('**/data/subway-stations.json', route => route.abort(), { times: 1 });
  await find('fieldRail').locator('summary').click();
  await p.waitForFunction(() => /Stations unavailable|역 자료를/.test(document.querySelector('[data-key="fieldRail"]').textContent));
  await find('fieldRail').locator('summary').click();
  await find('fieldRail').locator('summary').click();
  await find('railPin0').waitFor();
  await check();
  await press('railAvoid0_0');
  await find('railReopen0').waitFor();
  await press('railReopen0');
  await find('railPin0').waitFor();
  await find('railChanges').selectOption('0');
  await find('railResults').waitFor();
  await find('railChanges').selectOption('2');
  await press('trailStart');
  await find('trailReady').waitFor();
  await find('trailStep4').waitFor();
  await find('trail_entries').selectOption('0');
  await find('trailMode0').selectOption('rail');
  await find('trailFailed').waitFor();
  await press('trailFix0');
  await find('trailReady').waitFor();
  await find('trailStep0').locator('summary').first().click();
  await find('railPinStep0').waitFor();
  await check();
  await find('trailGoal').selectOption('walk');
  await press('trailReset');
  await find('trailReady').waitFor();
  await press('railPin0');
  for (let n = 0; n < 5; n++) {
    const size = await p.evaluate(() => {
      const ctx = document.createElement('canvas').getContext('2d');
      let point;
      ctx.arc = (x, z) => { point = { x, z }; };
      window.__mapLayers[1](ctx, x => x, z => z);
      window.__game.st.pos = point;
      return window.__mapLayers.length;
    });
    assert.equal(size, 2);
    await launch();
    await find('fieldTarget').waitFor();
    if (n === 0) {
      await p.evaluate(() => {
        const game = window.__game;
        game.st.pos.x += 100;
        game.heightAt = () => 0;
        game.coverAt = () => 0;
        game.coll = { hits: () => false };
      });
      await press('fieldRefresh');
      await press('fieldApproach');
      await find('fieldFollow').waitFor();
      await check();
      await p.evaluate(() => {
        window.__game.st.pos.x -= 100;
        window.__game.st.mode = 'drive';
      });
      await press('fieldRefresh');
      assert.ok(await find('fieldCheck').isDisabled());
      await p.evaluate(() => { window.__game.st.mode = 'run'; });
      await press('fieldRefresh');
    }
    await press('fieldCheck');
    if (n === 0) {
      const expected = await find('fieldTarget').textContent();
      await reload();
      await spawn();
      await press('city');
      await press('cityField');
      await find('fieldRestored').waitFor();
      assert.equal(await find('fieldTarget').textContent(),expected);
      await find('fieldIndex').locator('summary').click();
      await find('fieldFilter').selectOption('3');
      await press('fieldJump24_2_true');
      await find('fieldDone').waitFor();
      await press('fieldTry');
      assert.equal(await find('fieldTarget').textContent(),expected);
      await check();
      await press('fieldPin');
      continue;
    }
    if (n < 4) {
      assert.ok(await find('fieldCheck').isDisabled());
      await press('exit');
    }
  }
  await find('fieldDone').waitFor();
  assert.equal(await p.evaluate(() => window.__mapLayers.length), 1);
  await press('fieldForget');
  await press('fieldCancel');
  await find('fieldSaved').waitFor();
  await press('fieldForget');
  await press('fieldErase');
  await find('fieldUnsaved').waitFor();
  await find('fieldDone').waitFor();
  await reload();
  await press('city');
  await press('cityField');
  assert.equal(await find('fieldIndex').count(), 0);
  await check();
}

async function darkPlay({ press, find, check, reload }) {
  async function enter() {
    await press('city');
    await press('cityPhoto');
    await press('lensPair');
  }
  await enter();
  await press('darkReveal');
  await press('darkCard9');
  const code = await find('darkOutput').inputValue();
  assert.match(code, /^DARK1\//);
  await press('darkPass');
  assert.equal(await find('darkOutput').count(), 0);
  assert.equal(await find('darkCard9').count(), 0);
  await check();
  await reload();
  await enter();
  await find('darkArea').selectOption('5');
  await find('darkExchange').locator('summary').click();
  await find('darkInput').fill(code);
  await press('darkRead');
  await find('darkInput').fill(code + '0');
  await press('darkAccept');
  assert.equal(await find('darkArea').inputValue(), '5');
  await find('darkInput').fill(code);
  await press('darkRead');
  await press('darkAccept');
  assert.equal(await find('darkArea').inputValue(), '0');
  await press('darkReveal');
  assert.equal(await find('darkCard9').count(), 0);
  await press('darkCard1');
  await check();
  await press('darkJoint');
  const clocks = (await find('darkClocks').getAttribute('aria-label')).match(/\d\d:\d\d/g);
  const minutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(-2));
  const offset = 4 + (minutes(clocks[0]) - minutes(clocks[1])) / 15;
  await press('darkOffset' + ((offset + 1) % 9));
  await press('darkOffset' + offset);
  await find('darkDone').waitFor();
  assert.equal(await find('darkReturn0').inputValue(), code);
  await check();
  await press('lensSolo');
  assert.equal(await find('lensDone').count(), 0);
  await press('lensPair');
  await find('darkDone').waitFor();
}

async function lensPlay({ press, find, check }) {
  await press('city');
  await press('cityPhoto');
  await find('lensLength').selectOption('2');
  await find('lensArea').selectOption('24');
  await find('lensEdition').selectOption('2');
  await find('lensRoute').selectOption('1');
  await check();
  for (let i = 0; i < 40 && await find('lensOpen').count(); i++) await press('lensOpen');
  const clocks = (await find('lensClocks').getAttribute('aria-label')).match(/\d\d:\d\d/g);
  const minutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(-2));
  const offset = 4 + (minutes(clocks[0]) - minutes(clocks[1])) / 15;
  const wrong = 'lensOffset' + ((offset + 1) % 9);
  await press(wrong);
  assert.ok(await find(wrong).isDisabled());
  await press('lensOffset' + offset);
  await find('lensDone').waitFor();
  await find('lensShare').locator('summary').click();
  const proof = await find('lensOutput').inputValue();
  await find('lensInput').fill(proof + '0');
  await press('lensCompare');
  assert.equal(await find('lensCompared').count(), 0);
  await find('lensInput').fill(proof);
  await press('lensCompare');
  await find('lensCompared').waitFor();
  await check();
  await press('lensNext');
  assert.equal(await find('lensArea').inputValue(), '0');
  await find('lensArea').selectOption('24');
  await find('lensDone').waitFor();
}

async function tracePlay({ press, find, check, reload }) {
  await press('city');
  await press('cityType');
  const steps = [];
  for (let i = 0; i < 3; i++) {
    await press('typeTip');
    const id = Number((await find('typeAdvice').textContent()).match(/#(\d+)/)[1]) - 1;
    steps.push(id);
    await press('typePick' + id);
  }
  await press('typeSubmit');
  await find('typeSolved').waitFor();
  await find('traceDetails').locator('summary').click();
  const received = await find('traceCode').inputValue();
  await press('traceWatch');
  await press('traceLater');
  await press('traceLast');
  assert.match(await find('traceFrame').textContent(), /^7 \/ 7/);
  await press('traceFirst');
  await press('traceFork');
  for (const id of steps) await press('typePick' + id);
  await press('typeSubmit');
  await find('traceDetails').locator('summary').click();
  const clean = await find('traceCode').inputValue();
  assert.notEqual(clean, received);
  await press('tracePracticeSwitch');
  await find('traceInput').fill(clean);
  await press('traceRead');
  await find('traceComparison').waitFor();
  await press('traceSplit');
  assert.match(await find('traceFrame').textContent(), /^1 \/ 4/);
  await press('traceSide1');
  assert.match(await find('traceFrame').textContent(), /^1 \/ 7/);
  await check();
  await reload();
  await press('city');
  await press('cityType');
  await press('typeTabreview');
  await find('traceInput').fill(received);
  await press('traceRead');
  await press('traceForward');
  await press('traceFork');
  assert.ok(await find('typeTip').isDisabled());
  await find('typeAdvice').waitFor();
  await press('typeTabissues');
  assert.equal(await find('typeSolved').count(), 0);
  assert.equal(await find('typeAdvice').count(), 0);
  await check();
}

async function printShop({ press, find, check, reload }) {
  await press('city');
  await press('cityType');
  await press('typeTabpress');
  await check();
  await find('typeValue').selectOption('1');
  await press('typeFill');
  const code = await find('typeOutput').inputValue();
  assert.match(code, /^TYPE1-/);
  await press('typeUndo');
  assert.equal(await find('typeOutput').count(), 0);
  await press('typeRedo');
  assert.equal(await find('typeOutput').inputValue(), code);
  await press('typePreview');
  assert.equal(await find('typeInput').inputValue(), code);
  await reload();
  await press('city');
  await press('cityType');
  await press('typeTabshelf');
  await find('typeInput').fill(code + '0');
  await press('typeRead');
  assert.equal(await find('typeGuestCode').count(), 0);
  await find('typeInput').fill(code);
  await press('typeRead');
  await check();
  for (let i = 0; i < 4; i++) {
    await press('typeTip');
    const id = Number((await find('typeAdvice').textContent()).match(/#(\d+)/)[1]) - 1;
    await press('typePick' + id);
    if (!i) {
      await press('typeTabshelf');
      await press('typeGuest0');
    }
  }
  await press('typeTip');
  const mark = Number((await find('typeAdvice').textContent()).match(/(\d+)$/)[1]) - 1;
  await press('typeMark' + mark);
  await press('typeSubmit');
  await find('typeSolved').waitFor();
  assert.equal(await find('typeNext').count(), 0);
  await press('typeTabshelf');
  await press('typeRemove0');
  await press('typeCancel');
  await press('typeRemove0');
  await press('typeRemove0');
  assert.equal(await find('typeGuest0').count(), 0);
  await press('typeTabissues');
  await check();
}

async function missingType({ press, find, check }) {
  await press('city');
  await press('cityType');
  await find('typeLevel').selectOption('2');
  await find('typeIssue').selectOption('3');
  await find('typeArea').selectOption('24');
  await check();
  for (let step = 0; step < 6; step++) {
    await press('typeTip');
    const id = Number((await find('typeAdvice').textContent()).match(/#(\d+)/)[1]) - 1;
    await press('typePick' + id);
    if (!step) {
      await press('typeBack0');
      await press('typePick' + id);
    }
  }
  assert.ok(await find('typeSubmit').isDisabled());
  await press('typeTip');
  const flag = Number((await find('typeAdvice').textContent()).match(/(\d+)$/)[1]) - 1;
  await press('typeMark' + flag);
  await press('typeSubmit');
  await find('typeSolved').waitFor();
  await check();
  await press('typeNext');
  assert.equal(await find('typeArea').inputValue(), '0');
  await press('citySimple');
  await press('cityType');
  await find('typeArea').selectOption('24');
  await find('typeSolved').waitFor();
}

async function city({ p, press, find, check }) {
  await p.route('**/data/npc/routines.json', route => route.abort(), { times: 1 });
  await press('city');
  await press('retryCity');
  await find('cityLevel').waitFor();
  assert.equal(await find('cityTask').locator('option').count(), 13);
  for (const level of [0, 3]) {
    await find('cityLevel').selectOption(String(level));
    if (level) {
      await press('cityMore');
      assert.ok(await find('cityPrev').isEnabled());
    }
    for (let i = 0; i < 3 + level; i++) {
      assert.equal(await p.locator('dialog svg').count(), 0);
      await press('cityTip');
      const text = await find('cityAdvice').textContent();
      await press('introduce' + (Number(text.match(/#(\d+)/)[1]) - 1));
    }
    await find('cityDone').waitFor();
    await press('cityZoom');
    await press('showLine');
    assert.equal(await p.evaluate(() => window.__mapLayers.length), 1);
    await check();
    await press('cityBack');
    assert.equal(await find('cityDone').count(), 0);
    await press('cityRecall');
    await find('cityDone').waitFor();
    await press('removeLine');
    assert.equal(await p.evaluate(() => window.__mapLayers.length), 0);
    await press('cityNext');
    assert.equal(await find('cityDone').count(), 0);
    await check();
  }
}

async function workshopTransfer({ p, press, find, check }) {
  await press('relay');
  await press('openWorkshop');
  await press('tryShift');
  for (let i = 0; i < 2; i++) {
    await press('shiftHint');
    await press('applyShiftHint');
    await press('advanceShift');
  }
  const code = await find('teamOutput').inputValue();
  await press('returnWorkshop');
  await press('addGood');
  await press('resizeShift');
  await press('designUndo');
  await find('teamInput').fill(code);
  await press('teamReceive');
  await press('guestShift0');
  await press('shiftHint');
  await press('applyShiftHint');
  await press('advanceShift');
  await press('transfer');
  await press('exportBook');
  await find('bookOutput').waitFor();
  const saved = await find('bookOutput').inputValue();
  assert.match(saved, /^BOOK3-/);
  const en = await p.evaluate(() => window.__i18n.on);
  await p.reload();
  await p.evaluate(async on => {
    window.__i18n = { on };
    const { showNotebook } = await import('/god/introductions/open.js');
    showNotebook();
  }, en);
  const preview = async () => {
    await press('transfer');
    await find('bookInput').fill(saved);
    await press('checkBook');
    await find('applyBook').waitFor();
  };
  await preview();
  await find('import-team-0').uncheck();
  await press('applyBook');
  await press('continueTrip');
  assert.ok(await find('designRedo').isEnabled());
  await press('designRedo');
  await find('station3').waitFor();
  await press('previousTest');
  assert.equal(await find('teamOutput').inputValue(), code);
  await check();
  await preview();
  assert.ok(await find('import-design-0').isDisabled());
  await press('applyBook');
  await press('continueTrip');
  assert.ok(await find('prevShift').isEnabled());
  assert.equal(await find('teamOutput').count(), 0);
  await press('shiftHint');
  await press('applyShiftHint');
  await press('advanceShift');
  assert.equal(await find('teamOutput').inputValue(), code);
  await preview();
  assert.ok(await find('import-team-0').isDisabled());
  assert.ok(await find('applyBook').isDisabled());
  await check();
}

async function workshop({ press, find, check }) {
  await press('relay');
  await press('openWorkshop');
  await press('checkDesign');
  assert.match(await find('designResult').textContent(), /16:06/);
  await press('stairs0');
  await press('checkDesign');
  assert.match(await find('designResult').textContent(), /16:09/);
  await press('designUndo');
  await press('resizeShift');
  await press('addGood');
  await press('addBike');
  await find('ready1').selectOption('5');
  await find('station0').selectOption('4');
  assert.equal(await find('station1').inputValue(), '0');
  await check();
  await press('usePreset');
  await press('tryShift');
  for (let i = 0; i < 2; i++) {
    await press('shiftHint');
    await press('applyShiftHint');
    await press('advanceShift');
  }
  await find('shiftDone').waitFor();
  const code = await find('teamOutput').inputValue();
  assert.match(code, /^TEAM1-/);
  await check();
  await press('returnWorkshop');
  await find('teamInput').fill(code + '2');
  await press('teamReceive');
  assert.equal(await find('guestShift0').count(), 0);
  await find('teamInput').fill(code);
  await press('teamReceive');
  await press('guestShift0');
  assert.equal(await find('shiftDone').count(), 0);
  assert.equal(await find('teamOutput').count(), 0);
  await press('shiftHint');
  await press('applyShiftHint');
  await press('advanceShift');
  await press('returnWorkshop');
  await find('teamInput').fill(code);
  await press('teamReceive');
  assert.equal(await find('guestShift1').count(), 0);
  await press('guestShift0');
  assert.ok(await find('prevShift').isEnabled());
  await press('returnWorkshop');
  await press('forgetShift0');
  await press('cancelDelete');
  await press('forgetShift0');
  await press('deleteShift0');
  assert.equal(await find('guestShift0').count(), 0);
  await press('standardRelay');
  assert.equal(await find('shiftDone').count(), 0);
  await press('journal');
  assert.match(await find('journeyTotal').textContent(), /0 \/ 62/);
  await check();
}

async function journal({ p, press, find, check }) {
  await press('journal');
  assert.match(await find('journeyTotal').textContent(), /0 \/ 62/);
  await press('moreResults');
  assert.equal(await p.locator('[data-key^=match]:not([data-key=matchTotal])').count(), 16);
  await find('festivalSearch').fill('the missing refrain');
  assert.match(await find('matchTotal').textContent(), / 1$/);
  await press('matchsolo0');
  await press('visit1.0.0');
  await press('journal');
  await find('festivalState').selectOption('2');
  await check();
  await press('suggestMission');
  await press('visit4.0.0');
  await press('visit7.0.0');
  await press('journal');
  assert.match(await find('journeyTotal').textContent(), /1 \/ 62/);
  assert.match(await find('matchTotal').textContent(), / 0$/);
  await press('clearFilters');
  await find('festivalSearch').fill('폐막식종소리');
  await press('matchrelay9');
  assert.equal(await find('shift').inputValue(), '9');
  await press('journal');
  assert.equal(await find('episode').inputValue(), '11');
  assert.ok(await find('nextChapter').isDisabled());
  await press('prevChapter');
  assert.equal(await find('episode').inputValue(), '10');
  await press('clearFilters');
  await check();
  await press('transfer');
  await press('exportBook');
  await find('bookOutput').waitFor();
  const code = await find('bookOutput').inputValue();
  const en = await p.evaluate(() => window.__i18n.on);
  await p.reload();
  await p.evaluate(async on => {
    window.__i18n = { on };
    const { showNotebook } = await import('/god/introductions/open.js');
    showNotebook();
  }, en);
  await press('transfer');
  await find('bookInput').fill(code);
  await press('checkBook');
  await press('applyBook');
  await press('journal');
  assert.match(await find('journeyTotal').textContent(), /1 \/ 62/);
  await find('festivalState').selectOption('3');
  assert.match(await find('matchTotal').textContent(), / 1$/);
  await check();
}

async function film({ p, press, find, check }) {
  const run = recordRelay(3, [[4, 0], [0, 3], [0, 0], [2, 1], [6, 0], [0, 6]]);
  await press('relay');
  await press('exchangeRun');
  await find('runInput').fill(run + '0');
  await press('checkRun');
  assert.equal(await find('shift').inputValue(), '0');
  await find('runInput').fill(run);
  await find('runInput').press('Enter');
  await find('filmClock').waitFor();
  assert.ok(await find('editFilm').isDisabled());
  await find('trackParcel').selectOption('1');
  await press('filmNext');
  assert.equal(await find('filmClock').textContent(), '16:03');
  await find('filmTime').press('End');
  assert.equal(await find('filmClock').textContent(), '16:18');
  await check();
  await press('filmPlay');
  await p.waitForFunction(() => document.querySelector('[data-key=filmTime]').value === '1');
  await press('filmPlay');
  await press('leaveFilm');
  assert.equal(await find('shift').inputValue(), '3');
  assert.equal(await find('runOutput').count(), 0);
  await press('advanceShift');
  await press('film');
  await press('filmNext');
  assert.ok(await find('editFilm').isDisabled());
  await press('filmPrev');
  await press('editFilm');
  assert.ok(await find('redoShift').isEnabled());
  await press('redoShift');
  await press('film');
  await press('filmPlay');
  await press('solo');
  await press('relay');
  assert.equal(await find('filmClock').count(), 0);
  await press('dropGuest');
  await find('shift').selectOption('0');
  for (let i = 0; i < 2; i++) {
    await press('shiftHint');
    await press('applyShiftHint');
    await press('advanceShift');
  }
  await press('exchangeRun');
  assert.equal(await find('runOutput').inputValue(), recordRelay(0, [[4, 0], [0, 4]]));
  await press('film');
  await check();
}

async function relay({ p, press, find, check }) {
  await press('relay');
  await check();
  await press('advanceShift');
  await press('shiftHint');
  await press('applyShiftHint');
  for (let i = 0; i < 2; i++) {
    await press('shiftHint');
    await press('applyShiftHint');
    await press('advanceShift');
  }
  await find('shiftDone').waitFor();
  await check();
  await press('nextShift');
  await find('order0').selectOption('2');
  await find('order1').selectOption('2');
  assert.ok(await find('advanceShift').isDisabled());
  await find('bikeConflict').waitFor();
  await check();
  await press('transfer');
  await press('exportBook');
  await find('bookOutput').waitFor();
  const code = await find('bookOutput').inputValue();
  assert.match(code, /^BOOK3-/);
  const en = await p.evaluate(() => window.__i18n.on);
  await p.reload();
  await p.evaluate(async on => {
    window.__i18n = { on };
    const { showNotebook } = await import('/god/introductions/open.js');
    showNotebook();
  }, en);
  await press('transfer');
  await find('bookInput').fill(code);
  await press('checkBook');
  await press('applyBook');
  await press('continueTrip');
  await find('shiftDone').waitFor();
  await press('prevShift');
  await press('redoShift');
  await find('shiftDone').waitFor();
  await press('nextShift');
  await find('bikeConflict').waitFor();
  await press('clearShift');
  await find('shift').selectOption('9');
  await press('shiftHint');
  await press('solo');
  await press('relay');
  await check();
  assert.equal(await find('applyShiftHint').count(), 0);
}

async function cityTransfer({ p, press, find, check }) {
  await press('city');
  for (let i = 0; i < 3; i++) {
    await press('cityTip');
    const tip = await find('cityAdvice').textContent();
    await press('introduce' + (Number(tip.match(/#(\d+)/)[1]) - 1));
  }
  await press('cityBack');
  await press('cityDay');
  for (let i = 0; i < 4; i++) {
    await press('dayHint');
    await press('dayFollow');
  }
  await find('dayDone').waitFor();
  await press('dayBack');
  await press('transfer');
  await press('openArchive');
  await press('cityExport0');
  await find('cityOutput0').waitFor();
  const code = await find('cityOutput0').inputValue();
  assert.match(code, /^CITY1-/);
  await check();
  const en = await p.evaluate(() => window.__i18n.on);
  await p.reload();
  await p.evaluate(async on => {
    window.__i18n = { on };
    const { showNotebook } = await import('/god/introductions/open.js');
    showNotebook();
  }, en);
  await press('city');
  await press('cityArchive');
  const preview = async () => {
    await find('cityInput').fill(code);
    await press('checkCity');
    await find('applyCity').waitFor();
  };
  await preview();
  await check();
  await press('applyCity');
  await press('cityResume4-0');
  await press('dayRedo');
  await find('dayDone').waitFor();
  await press('citySimple');
  await press('cityForward');
  await find('cityDone').waitFor();
  await press('cityArchive');
  await preview();
  assert.ok(await find('applyCity').isDisabled());
  await check();
}

async function teamMeet({ p, press, find, check }) {
  await press('city');
  await press('cityTeam');
  await find('meetSelect').waitFor();
  await find('meetDay').selectOption('1');
  await press('citySimple');
  await find('cityTask').waitFor();
  await press('cityTeam');
  await find('meetDay').selectOption('0');
  await find('meetGoal').selectOption('1');
  await press('meetTeam1');
  for (let i = 0; i < 8; i++) {
    await press('meetHint');
    await press('meetFollow');
    if (i === 2) await check();
  }
  await find('meetDone').waitFor();
  await press('meetLayer');
  assert.equal(await p.locator('dialog svg').count(), 1);
  await check();
  await press('meetBack');
  await press('meetRedo');
  await press('meetReset');
  await press('meetRecordtogether');
  await find('meetDone').waitFor();
  await press('cityArchive');
  await press('cityExport0');
  await find('cityOutput0').waitFor();
  const code = await find('cityOutput0').inputValue();
  await find('cityInput').fill(code);
  await press('checkCity');
  await find('applyCity').waitFor();
  assert.ok(await find('applyCity').isDisabled());
  await press('cityTeam');
  await press('meetNext');
  assert.equal(await find('meetDone').count(), 0);
  await find('meetDay').selectOption('1');
  await find('meetSelect').waitFor({ timeout: 45000 });
  await press('meetHint');
  await press('meetFollow');
  await check();
}

async function contracts({ p, press, find, check }) {
  await press('city');
  await press('cityTeam');
  await press('meetBoard');
  await find('contractCount').waitFor();
  await check();
  await press('contractMore');
  await press('contractPrev');
  await find('contract-gap').selectOption('1');
  assert.equal(await find('pickContract0').count(), 0);
  await press('relax-gap');
  await find('pickContract0').waitFor();
  await check();
  await find('contract-sort').selectOption('3');
  await press('pickContract0');
  await press('meetHint');
  await press('meetFollow');
  await press('returnBoard');
  await find('contract-status').selectOption('2');
  await press('pickContract0');
  for (let i = 0; i < 13 && !await find('meetDone').count(); i++) {
    await press('meetHint');
    await press('meetFollow');
  }
  await find('meetDone').waitFor();
  await check();
  await press('meetReset');
  await press('meetContractRecord');
  await find('meetDone').waitFor();
  await press('returnBoard');
  await find('contract-status').selectOption('3');
  await find('pickContract0').waitFor();
  await press('resetBoard');
  await find('contract-used').selectOption('1');
  await find('contract-walk').selectOption('1');
  await check();
  await press('meetBoard');
  await press('clearContract');
  await find('meetNext').waitFor();
  assert.equal(await p.locator('dialog svg').count(), 1);
}

async function invitations({ p, press, find, check }) {
  await press('city');
  await press('cityTeam');
  await press('meetBoard');
  await press('pickContract2');
  for (let i = 0; i < 8; i++) {
    await press('meetHint');
    await press('meetFollow');
  }
  await press('inviteStart');
  await find('inviteHint').waitFor();
  await check();
  for (let i = 0; i < 6; i++) {
    await press('inviteHint');
    await press('inviteFollow');
    if (i === 1) {
      await press('inviteUndo');
      await press('inviteExit');
      await press('inviteResume');
      await press('inviteRedo');
    }
  }
  await find('inviteDone').waitFor();
  await press('inviteSide1');
  await check();
  assert.equal(await p.locator('dialog svg').count(), 1);
  await press('inviteReset');
  await press('inviteRecall');
  await find('inviteDone').waitFor();
  await press('inviteExit');
  await press('meetBack');
  await press('inviteOrigin');
  await find('meetDone').waitFor();
  await press('cityArchive');
  await press('cityExport0');
  await find('cityOutput0').waitFor();
  const code = await find('cityOutput0').inputValue();
  const en = await p.evaluate(() => window.__i18n.on);
  await p.reload();
  await p.evaluate(async on => {
    window.__i18n = { on };
    const { showNotebook } = await import('/god/introductions/open.js');
    showNotebook();
  }, en);
  await press('city');
  await press('cityArchive');
  await find('cityInput').fill(code);
  await press('checkCity');
  await press('applyCity');
  await press('cityResume6-2');
  await press('inviteResume');
  await find('inviteDone').waitFor();
  await check();
}

async function outing({ p, press, find, check }) {
  await press('city');
  await press('cityTeam');
  await press('outingSearch');
  await find('outingCount').waitFor();
  await check();
  await press('outingMore');
  await press('outingPrev');
  await find('outingGoal').selectOption('2');
  await find('outingGuests').selectOption('2');
  await find('outingPick2').waitFor();
  await press('outingPick2');
  for (let i = 0; i < 8; i++) await press('outingStep');
  await find('outingReady').waitFor();
  await press('inviteStart');
  for (let i = 0; i < 6; i++) {
    await press('outingStep');
    if (i === 1) {
      await press('inviteUndo');
      await press('outingStep');
    }
  }
  await find('outingDone').waitFor();
  await check();
  await press('inviteExit');
  await press('outingRelease');
  await press('outingSearch');
  await press('citySimple');
  await find('cityTask').waitFor();
  assert.equal(await find('outingCount').count(), 0);
  assert.equal(await p.locator('dialog svg').count(), 0);
}

async function wedding({ p, press, find, check }) {
  await press('wedding');
  await find('wedGift50').waitFor();
  await check();
  await press('wedGift50');
  assert.ok(await find('wedDispatch').isDisabled());
  await press('wedRide2van');
  await press('wedUndo');
  await press('wedRedo');
  await press('wedCancel2');
  for (let i = 0; i < 3; i++) {
    await press('wedHint');
    await press('wedFollow');
  }
  await check();
  await press('wedDispatch');
  await press('wedGuest0');
  await press('wedSeat0');
  await press('wedLock0');
  await press('wedArrange');
  assert.ok(await find('wedGuest0').isDisabled());
  await check();
  await press('wedCeremony');
  await press('wedToastthanks');
  await find('wedAlbum').waitFor();
  await press('crew');
  await press('wedding');
  await find('wedAlbum').waitFor();
  await press('wedRefresh');
  await press('wedKeep');
  await check();
  await p.evaluate(async () => {
    const { citizens } = await (await fetch('/data/npc/seoul-citizens.json')).json();
    window.__god = { s: { b: { [citizens[2].uuid]: [4, 'day'] } } };
  });
  await press('wedRefresh');
  await press('wedReplace');
  await find('wedGift30').waitFor();
  const text = await p.locator('dialog').textContent();
  assert.match(text, /Renewing vows|다시 쓰는 서약/);
  assert.match(text, /Days you helped 4|소원을 들어준 날 4/);
  await check();
}

async function hall({ p, press, find, check }) {
  const build = new URL('.', import.meta.resolve('three'));
  await p.route('**/three/*.js', async route => {
    const file = new URL(route.request().url()).pathname.split('/').at(-1);
    assert.ok(['three.module.js', 'three.core.js'].includes(file));
    await route.fulfill({ contentType: 'text/javascript', body: await readFile(new URL(file, build)) });
  });
  await press('wedding');
  await press('wedGift50');
  for (let i = 0; i < 3; i++) {
    await press('wedHint');
    await press('wedFollow');
  }
  await press('wedDispatch');
  await press('wedArrange');
  p.setDefaultTimeout(30000);
  await press('wedHall');
  await find('wedCanvas').waitFor();
  assert.equal(await find('wedCanvas').getAttribute('data-mode'), 'plan');
  await press('hallSeat3');
  await check();
  await press('wedHall');
  await p.evaluate(async () => { window.__koopLib = { THREE: await import('/three/three.module.js') }; });
  await press('wedCeremony');
  await press('wedToastmemory');
  await press('wedHall');
  await find('wedCanvas').waitFor({ timeout: 20000 });
  assert.equal(await find('wedCanvas').getAttribute('data-mode'), '3d');
  await check();
  await press('hallStage');
  await press('hallAbove');
  await press('hallSeat2');
  await p.locator('[data-key="hallSeat2"][aria-pressed="true"]').waitFor();
  await press('hallLeft');
  await press('hallRight');
  await press('hallReset');
  await find('wedCanvas').evaluate(c => c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await p.locator('canvas[data-mode=plan]').waitFor();
  await press('wedHall');
  assert.equal(await find('wedCanvas').count(), 0);
  await press('wedHall');
  await find('wedCanvas').waitFor();
  await press('crew');
  assert.equal(await find('wedCanvas').count(), 0);
  await press('wedding');
  await find('wedAlbum').waitFor();
  await check();
}

async function swap({ press, check, find, launch, p }) {
  await press('swap');
  await find('swapRole0').waitFor();
  assert.ok(await find('swapRole2').isDisabled());
  await press('swapRole0');
  await press('swapHint');
  await check();
  await press('swapPick0');
  await press('swapPick0');
  assert.ok(await find('swapPick0').isDisabled());
  await press('swapUndo');
  await press('swapPick1');
  await press('exit');
  await p.locator('dialog').waitFor({ state: 'detached' });
  await launch();
  await press('swapPick2');
  await press('swapPick1');
  await press('swapStreet');
  await press('swapGreetbow');
  assert.equal(await find('swapGreetbow').getAttribute('aria-pressed'), 'true');
  await press('swapGreetwave');
  await check();
  await press('swapBack2');
  await press('swapPick2');
  await press('swapPick1');
  await press('swapOther');
  for (const move of [1, 0, 2, 1]) await press('swapPick' + move);
  await press('swapHome');
  await press('swapRole2');
  await press('swapHint');
  await press('swapPick0');
  await press('swapCancel');
  for (const move of [1, 0, 2, 1]) {
    await press('swapPick' + move);
    await press('swapPick' + move);
  }
  await check();
  await press('swapHome');
  await press('swapRecordtogether');
  assert.equal(await find('swapBack0').count(), 0);
  await press('swapStreet');
  await press('swapGreetbow');
  assert.equal(await find('swapGreetbow').getAttribute('aria-pressed'), 'true');
  await press('swapGreetwave');
  await check();
  await press('swapHome');
  await press('swapRole2');
  await press('swapRestart');
  await press('crew');
  await check();
}

async function street({ press, check, find, launch, p }) {
  await press('street');
  await find('streetGo0').waitFor();
  assert.ok(await find('streetWorks').isDisabled());
  await check();
  await find('streetStart').selectOption('2');
  await press('streetGo0');
  await press('checkLane');
  await press('postLane');
  await press('laneForecast');
  await check();
  await press('exit');
  await p.locator('dialog').waitFor({ state: 'detached' });
  await launch();
  await find('lanePreview').waitFor();
  await press('laneForecast');
  await press('streetMove');
  await press('checkLane');
  assert.equal(await find('streetMove').count(), 0);
  await press('postLane');
  await press('lane1');
  await press('streetMove');
  await press('checkLane');
  await press('postLane');
  assert.equal(await find('streetMove').count(), 0);
  await press('lane1');
  await press('streetMove');
  await press('checkLane');
  await press('postLane');
  await press('lane1');
  await press('checkLane');
  await press('postLane');
  await press('streetMove');
  await press('checkLane');
  await press('postLane');
  await press('lane1');
  await press('checkLane');
  await press('postLane');
  await press('streetMove');
  await check();
  await press('streetHome');
  for (const side of [1, 2]) {
    await press('streetGo' + side);
    assert.equal(await find('checkLane').count(), 0);
    assert.equal(await find('streetMove').count(), 0);
    for (const i of [1, 0, 1, 2, 2]) {
      await press('lane' + i);
      await press('streetMove');
    }
    await press('streetHome');
  }
  await press('streetWorks');
  await press('workssteps');
  await press('workslight');
  assert.ok(await find('worksboxes').isDisabled());
  await press('worksSuggest');
  await press('worksView0');
  await check();
  await press('streetApply');
  await press('streetGo2');
  await press('laneForecast');
  await press('lanePick');
  await press('streetMove');
  await press('streetHome');
  await press('crew');
  await check();
}

async function block({ press, check, find, p }) {
  await press('block');
  await find('blockPractice').waitFor();
  assert.equal(await find('blockHost').count(), 0);
  await press('blockPractice');
  await check();
  assert.equal(await find('blockPoint').isDisabled(), true);
  await press('blockPerson0');
  await press('blockPoint');
  assert.equal(await find('blockPoint').isDisabled(), true);
  await press('blockSkip30');
  await press('blockSkip300');
  await find('blockReplay').fill('15');
  await check();
  await press('blockReturn');
  await p.evaluate(async () => {
    const { connectBlock } = await import('/online/block-room.js');
    const { broadcast } = await import('/god/introductions/block-match.js');
    const { fresh } = await import('/god/introductions/block-game.js');
    const frame = fresh(17);
    frame.time = 5;
    connectBlock({ id: 'guest', token: '', read: () => [{ id: 'host', token: broadcast(frame) }] });
  });
  await press('crew');
  await press('block');
  await press('blockJoin0');
  await press('blockOrder2');
  assert.equal(await find('blockOrder2').getAttribute('aria-pressed'), 'true');
  await check();
  const token = () => p.evaluate(async () => (await import('/online/block-room.js')).blockLink().token);
  assert.match(await token(), /^j[0-9a-z]{15}$/);
  await press('blockLeave');
  assert.equal(await token(), '');
  await press('blockHost');
  assert.match(await token(), /^h[0-9a-z]{15}$/);
  await press('crew');
  assert.equal(await token(), '');
  await check();
}

async function snow({ press, check, find, p }) {
  await press('snow');
  await find('snowLane1').waitFor();
  await press('snowLane1');
  await press('snowPlay');
  await press('snowPack');
  await press('snowArc');
  await press('findActivity');
  await p.keyboard.press('Escape');
  await p.locator('dialog.si-chooser').waitFor({ state: 'detached' });
  assert.match(await find('snowPause').textContent(), /계속|Resume/);
  await check();
  await press('snowPause');
  await find('snowBoard').focus();
  await p.keyboard.press('ArrowUp');
  await p.keyboard.press('h');
  await p.waitForFunction(() => Array.from(document.querySelectorAll('[data-key^="snowThrow"]')).some(b => !b.disabled));
  const key = await p.locator('[data-key^="snowThrow"]:enabled').first().getAttribute('data-key');
  await p.keyboard.press(String(Number(key.slice(-1)) + 1));
  await p.waitForFunction(() => document.querySelector('[data-key="snowPack"]')?.disabled === false);
  await press('snowFinish');
  await press('snowKid1');
  await press('snowSpot2');
  await press('snowReplay');
  await find('snowTime').fill('0');
  await press('snowSlow');
  await press('snowBack');
  assert.ok(await find('snowSpot2').isDisabled());
  await press('snowUndo');
  await press('snowSpot1');
  await press('snowSuggest');
  await check();
  await press('snowSweep');
  await find('snowAgain').waitFor({timeout: 20000});
  await check();
  await press('snowAgain');
  assert.equal(await find('snowSweep').isDisabled(), true);
  await press('snowSuggest');
  await press('snowSweep');
  await find('snowHome').waitFor({timeout: 20000});
  await press('snowHome');
  await press('snowClean');
  await press('crew');
  assert.equal(await find('snowBoard').count(), 0);
  await press('snow');
  await press('snowShort');
  await press('exit');
  await p.locator('dialog').waitFor({state: 'detached'});
}

async function dawn({ press, check, find, p, launch }) {
  await press('dawn');
  await find('dawnFriend0').waitFor();
  await check();
  await press('dawnFriend0');
  await press('dawnAudio');
  await press('dawnRing');
  await p.waitForFunction(() => parseInt(document.querySelector('[data-key="dawnCount"]').textContent) > 0);
  await press('dawnRing');
  await press('dawnSkip');
  await press('dawnHint');
  await press('dawnTea');
  await check();
  await press('dawnMove0');
  await press('dawnUndo');
  await press('dawnMove1');
  await press('exit');
  await p.locator('dialog').waitFor({state: 'detached'});
  await launch();
  await press('dawnResume');
  for (const i of [0, 1, 2, 2, 0, 0]) await press('dawnMove' + i);
  await find('dawnSky').fill('70');
  await check();
  await find('dawnWish').fill('See the skyline again');
  await press('dawnSeal');
  const code = await find('dawnCode').inputValue();
  assert.match(code, /^DAWN1-/);
  await press('dawnArchive');
  await press('dawnUnlock');
  assert.equal(await find('dawnOpened').count(), 0);
  assert.ok(!(await p.locator('dialog').innerText()).includes('See the skyline again'));
  await find('dawnRead').fill('DAWN1-bad');
  await press('dawnUnlock');
  await check();
  await press('dawnReturn');
  await press('dawnResume');
  await press('dawnBack4');
  await press('dawnLobby');
  await press('dawnFriend2');
  await press('dawnSkip');
  for (const i of [2, 0, 2, 2, 2, 1, 0]) await press('dawnMove' + i);
  await find('dawnEarned').waitFor();
  await check();
  await press('dawnLobby');
  await press('dawnFriend1');
  await press('dawnRing');
  await press('crew');
  assert.equal(await find('dawnCount').count(), 0);
}

async function contents({ p, press, find, check, launch }) {
  const rail = p.locator('nav.si-rail');
  const strip = await rail.boundingBox();
  assert.ok(strip.height <= 68);
  await find('crew').focus();
  await p.keyboard.press('Home');
  assert.equal(await find('journal').evaluate(b => b === document.activeElement), true);
  await p.keyboard.press('ArrowLeft');
  assert.equal(await find('transfer').evaluate(b => b === document.activeElement), true);
  await p.keyboard.press('Control+k');
  const chooser = p.locator('dialog.si-chooser[open]');
  await chooser.waitFor();
  assert.equal(await find('find-query').evaluate(b => b === document.activeElement), true);
  await find('find-query').fill('ㄴㅆㅇ');
  assert.equal(await find('find-open-snow').count(), 1);
  await press('find-star-snow');
  await press('find-starred');
  assert.equal(await find('find-open-snow').count(), 1);
  await press('find-missions');
  await find('find-query').fill('#1');
  await press('find-pick-solo-0');
  await press('find-pick-crew-0');
  await press('find-route');
  await press('find-up-crew-0');
  const details = chooser.locator('details');
  await details.locator('summary').click();
  assert.equal(await find('find-code').inputValue(), 'WALK1-crew.0-solo.0');
  await find('find-code').fill('WALK1-solo.0-solo.0');
  await press('find-preview');
  assert.equal(await find('find-apply').count(), 0);
  await find('find-code').fill('WALK1-pair.0-solo.0');
  await press('find-preview');
  await press('find-apply');
  await press('find-undo');
  await press('find-fill');
  const [w, inner] = await chooser.evaluate(b => [b.scrollWidth, b.clientWidth]);
  assert.ok(w <= inner + 1);
  await press('find-open-solo-0');
  await chooser.waitFor({state: 'detached'});
  await press('visit1.0.0');
  await press('findActivity');
  await press('find-active');
  assert.ok(await find('find-open-solo-0').isVisible());
  await p.keyboard.press('Escape');
  await chooser.waitFor({state: 'detached'});
  assert.ok(await find('findActivity').evaluate(b => b === document.activeElement));
  await press('visit4.0.0');
  await press('findActivity');
  await find('find-query').fill('wedding');
  await p.keyboard.press('Enter');
  await find('wedRefresh').waitFor();
  assert.equal(await find('wedding').getAttribute('aria-pressed'), 'true');
  await press('findActivity');
  await press('find-active');
  await press('find-open-solo-0');
  await find('visit7.0.0').waitFor();
  await check();
  await press('exit');
  await p.locator('dialog').waitFor({state: 'detached'});
  await launch();
  await press('findActivity');
  await press('find-starred');
  await press('find-open-snow');
  await find('snowPlay').waitFor();
  await check();
}

async function compareTrips({ press, find, check, p }) {
  await press('south');
  const panel = find('southCompare');
  await panel.locator('summary').first().click();
  await press('southSearch');
  await find('southUse-friends').waitFor();
  assert.equal(await panel.locator('article strong').count(), 4);
  await check();
  await find('southCutoff').selectOption('2280');
  assert.equal(await find('southUse-friends').count(), 0);
  await press('southSkip-coach');
  await press('southSkip-rail');
  await press('southSearch');
  await p.waitForFunction(() => /No route|없습니다/.test(document.querySelector('[data-key="southCompare"] [role="status"]').textContent));
  await press('southSkip-coach');
  await press('southSkip-rail');
  await find('southCutoff').selectOption('3960');
  await press('southSearch');
  await press('southUse-work');
  await find('southHint').waitFor();
  for (let n = 0; n < 30 && await find('southHint').count(); n++) await press('southHint');
  await find('southCard').waitFor();
  assert.match(await find('southStatus').textContent(), /₩480/);
  await check();
}

async function yard({ press, find, check, p }) {
  await press('south');
  await press('southYard');
  await check();
  await press('yardGuide');
  await press('yardCell12');
  await press('yardLift');
  await press('yardUndo');
  await press('yardRedo');
  await press('yardCell2');
  await press('yardLift');
  await press('yardCell17');
  assert.ok(await find('yardLift').isDisabled());
  await press('yardUndo');
  await press('yardCell5');
  await press('yardLift');
  await find('yardGrid').focus();
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Space');
  assert.match(await find('southSettle').textContent(), /1200/);
  await press('southSettle');
  assert.match(await find('southStatus').textContent(), /15,400/);
  await p.locator('details').last().locator('summary').click();
  await press('southReplay0');
  await press('yardPlay');
  await find('yardScrub').fill('15');
  assert.match(await find('yardStatus').textContent(), /2\/2/);
  assert.equal(await find('southSettle').count(), 0);
  await press('southLeaveYard');
  await press('southUndo');
  assert.match(await find('southStatus').textContent(), /10,000/);
  await press('southRedo');
  await press('southYard');
  await press('yardCell2');
  await press('crew');
  await press('south');
  assert.match(await find('yardStatus').textContent(), /2 \/ /);
  await press('southLeaveYard');
  assert.match(await find('southStatus').textContent(), /15,400/);
  await check();
}

async function south({ press, find, check, p }) {
  await press('south');
  await find('southStatus').waitFor();
  await check();
  assert.ok(await find('southGo-coach-gwangju').isDisabled());
  await press('southGo-work');
  await press('southUndo');
  await press('southRedo');
  await press('southRestart');
  await press('southAccept');
  await find('southVia').selectOption('7');
  await press('southGuide');
  await find('southHint').waitFor();
  for (let n = 0; n < 40 && await find('southHint').count(); n++) await press('southHint');
  await find('southCard').waitFor();
  assert.ok((await find('southCard').getAttribute('aria-label')).match(/Mokpo|목포/));
  assert.ok((await p.locator('a[download]').getAttribute('href')).startsWith('data:image/png;base64,'));
  await check();
  await press('southUndo');
  assert.equal(await find('southCard').count(), 0);
  await press('southRedo');
  await find('southCard').waitFor();
  await press('crew');
  await press('south');
  await find('southCard').waitFor();
}

async function resumeTrip({ press, find, check, reload }) {
  const open = () => find('southTickets').locator('summary').first().click();
  const code = find('southCode');
  await press('south');
  await press('southGo-work');
  await press('southGo-rail-daejeon');
  await press('southUndo');
  await open();
  await press('southExport');
  const saved = await code.inputValue();
  await reload();
  await press('south');
  assert.match(await find('southStatus').textContent(), /10,000/);
  await open();
  await code.fill(saved);
  await press('southInspect');
  await press('southImport');
  assert.match(await find('southStatus').textContent(), /14,200/);
  await press('southRedo');
  assert.match(await find('southStatus').textContent(), /1,500/);
  await open();
  await press('southSwapTrip');
  assert.match(await find('southStatus').textContent(), /10,000/);
  await check();
}

async function tripRace({ press, find, check, p }) {
  const open = () => find('southTickets').locator('summary').first().click();
  const code = find('southCode');
  await press('south');
  await press('southGo-work');
  await press('southUndo');
  await open();
  await press('southExport');
  const backup = await code.inputValue();
  assert.equal(backup, 'TRIP1.0.work');
  await check();
  await code.fill(backup + '.jump.work');
  await press('southInspect');
  assert.equal(await find('southImport').count(), 0);
  await press('southGuide');
  await find('southHint').waitFor();
  for (let n = 0; n < 40 && await find('southHint').count(); n++) await press('southHint');
  await find('southCard').waitFor();
  await open();
  await find('southPriority').selectOption('friends');
  await press('southRace');
  const race = await code.inputValue();
  assert.match(race, /^RACE1\.friends\./);
  await press('southBest');
  assert.equal(await code.inputValue(), race);
  await press('southInspect');
  await code.fill(backup);
  assert.equal(await find('southImport').count(), 0);
  await press('southInspect');
  await press('southImport');
  await press('southRedo');
  assert.match(await find('southStatus').textContent(), /14,200/);
  await open();
  await press('southSwapTrip');
  await find('southCard').waitFor();
  await open();
  await code.fill(race);
  await press('southInspect');
  await check();
  await press('southImport');
  await find('southPace').waitFor();
  assert.match(await find('southStatus').textContent(), /10,000/);
  await press('southGo-coach-sejong');
  assert.match(await find('southPace').textContent(), /근무 중|Working/);
  await open();
  await press('southExport');
  assert.ok((await code.inputValue()).endsWith('~' + race));
  await check();
  await press('southGuide');
  await find('southHint').waitFor();
  for (let n = 0; n < 40 && await find('southHint').count(); n++) await press('southHint');
  await find('southCard').waitFor();
  assert.match(await find('southPace').textContent(), /Tie|무승부/);
  await find('southPace').locator('summary').click();
  await press('southRaceStop');
  assert.equal(await find('southPace').count(), 0);
  await check();
}

async function southMap({ p, press, find, check }) {
  await press('south');
  const open = async () => {
    await find('southNetwork').locator('summary').click();
    await find('southDiagram').waitFor();
  };
  assert.equal(await find('southDiagram').count(), 0);
  await open();
  assert.equal(await find('southDiagram').locator('button').count(), 10);
  assert.equal(await find('southBoard-coach-jeonju').count(), 0);
  await check();
  await press('southStation-sejong');
  await press('southGuide');
  await find('southHint').waitFor();
  assert.match(await find('southBoard').textContent(), /계획한 도착|Planned arrival/);
  await press('southStation-mokpo');
  await press('southPlanStop');
  await press('southTakePlan');
  assert.equal(await find('southVia').inputValue(), '7');
  await open();
  await press('southStation-mokpo');
  assert.match(await find('southBoard').textContent(), /계획한 도착|Planned arrival/);
  await press('southStation-seoul');
  await press('southBoard-coach-sejong');
  await open();
  assert.match(await find('southBoard').textContent(), /세종|Sejong/);
  await press('southStation-jeonju');
  await press('southPlanStop');
  await press('southStation-cape');
  assert.equal(await find('southTakePlan').count(), 0);
  await check();
  await find('southNetwork').locator('summary').click();
  await find('southDiagram').waitFor({ state: 'detached' });
  await press('southUndo');
  assert.match(await find('southStatus').textContent(), /10,000/);
}

async function cape({ press, find, p, check }) {
  await press('south');
  const options = find('southPractice').locator('summary');
  await options.click();
  await press('southTryWalk');
  await press('southPath-B');
  await check();
  await press('southPhoto-p');
  await press('southWalkBack');
  await press('southWalkNext');
  await press('southPath-E');
  await press('crew');
  await press('south');
  assert.match(await find('capeStatus').textContent(), /Old landing|나룻배 터/);
  for (let n = 0; n < 12 && await find('southWalkHint').count(); n++) await press('southWalkHint');
  await find('capeDone').waitFor();
  assert.equal(await find('southWalkFinish').count(), 0);
  await check();
  await press('southLeaveCape');
  assert.match(await find('southStatus').textContent(), /10,000/);
  await options.click();
  await press('southPlanHike');
  await find('southHint').waitFor();
  for (let n = 0; n < 35 && !await find('southStartWalk').count(); n++) await press('southHint');
  await press('southStartWalk');
  for (let n = 0; n < 12 && await find('southWalkHint').count(); n++) await press('southWalkHint');
  await find('southWalkFinish').waitFor();
  const image = find('capeAlbum').locator('canvas');
  const data = await image.evaluate(c => c.toDataURL());
  assert.ok(data.length > 10000);
  await press('southWalkFinish');
  await find('southCard').waitFor();
  await press('southViewCape');
  assert.equal(await image.evaluate(c => c.toDataURL()), data);
  assert.equal(await find('southWalkFinish').count(), 0);
  await press('southWalkBack');
  await press('southWalkNext');
  await press('southLeaveCape');
  await find('southTickets').locator('summary').first().click();
  await press('southExport');
  assert.match(await find('southCode').inputValue(), /\.walk-/);
  await press('southInspect');
  await press('southImport');
  await find('southViewCape').waitFor();
  await press('southViewCape');
  assert.equal(await image.evaluate(c => c.toDataURL()), data);
  await press('southLeaveCape');
  await check();
}

async function dispatch({ p, press, find, check }) {
  await press('south');
  await press('southGo-work');
  let requests = 0;
  await p.route('**/data/coach-real/index.json', async route => {
    if (!requests++) await route.abort();
    else await route.fallback();
  });
  await press('southDesk');
  await press('southDeskRetry');
  await find('deskSummary').waitFor();
  assert.equal(requests, 2);
  await check();
  await find('deskTo').selectOption('gwangju');
  await find('deskOrder').selectOption('money');
  await press('deskMore');
  assert.match(await find('deskPage').textContent(), /^2 /);
  await press('deskPrev');
  await press('deskBoard0');
  await press('deskUndo');
  await press('deskRedo');
  await press('deskRestart');
  const solve = async key => {
    for (let n = 0; n < 5 && !await find('deskResult').count(); n++) {
      const guidance = find('deskGuidance');
      if (!await guidance.evaluate(el => el.open)) await guidance.locator('summary').click();
      await press(key);
      await press('deskHint');
    }
    await find('deskResult').waitFor();
  };
  await find('deskGuidance').locator('summary').click();
  await press('deskSafe');
  await find('deskBackups').locator('summary').click();
  assert.ok(await find('deskBackups').locator('p').count() >= 2);
  await check();
  await solve('deskQuick');
  assert.match(await find('deskResult').textContent(), /13:25/);
  await press('deskMiss0');
  await solve('deskCheap');
  await check();
  await press('deskReturn');
  assert.match(await find('deskResult').textContent(), /13:25/);
  await find('deskStamps').locator('summary').click();
  assert.match(await find('deskStamp0').textContent(), /◆/);
  await press('deskStamp15');
  await find('deskGuidance').locator('summary').click();
  await press('deskSafe');
  assert.equal(await find('deskHint').count(), 0);
  await check();
  await solve('deskQuick');
  assert.ok(await find('deskMiss0').isDisabled());
  await press('crew');
  await press('south');
  await find('deskResult').waitFor();
  await press('southLeaveDesk');
  assert.match(await find('southStatus').textContent(), /14,200/);
  await check();
}

async function multiDrop({ press, find, check }) {
  await press('south');
  await press('southDesk');
  await press('deskBag');
  await check();
  await press('deskBagPick0');
  await press('deskBagPick1');
  assert.match(await find('deskBagStatus').textContent(), /■■/);
  await press('deskBagUndo');
  await press('deskBagRedo');
  await find('deskBagTo').selectOption('gwangju');
  await press('deskBagMore');
  await press('deskBagPrev');
  await press('deskBagRide0');
  assert.match(await find('deskParcel0').textContent(), /Delivered|전달 완료/);
  await press('deskBagPick2');
  await press('crew');
  await press('south');
  await find('deskBagStatus').waitFor();
  assert.match(await find('deskBagStatus').textContent(), /■■/);
  await press('deskBagPlan');
  await press('deskBagHint0');
  await find('deskBagResult').waitFor();
  await check();
  await press('deskBagNext');
  await find('deskBagJob').selectOption('15');
  await press('deskBagPick0');
  assert.ok(await find('deskBagPick1').isDisabled());
  await press('deskBagRestart');
  await press('deskBagPlan');
  await press('deskBagExit');
  await find('deskSummary').waitFor();
  assert.equal(await find('deskBagHint0').count(), 0);
  await press('deskBag');
  await find('deskBagJob').selectOption('0');
  await find('deskBagResult').waitFor();
  await press('southLeaveDesk');
  assert.match(await find('southStatus').textContent(), /10,000/);
  await check();
}

async function repairTrip({ press, find, check }) {
  await press('south');
  await press('southDesk');
  await press('deskBag');
  await press('deskBagPick0');
  await press('deskBagPick1');
  await find('deskBagTo').selectOption('jeonju');
  await press('deskBagRide0');
  await press('deskBagPlan');
  await find('deskBagRepair').waitFor();
  await check();
  await press('deskBagPin0');
  assert.ok(await find('deskBagRedo').isEnabled());
  await press('deskBagRedo');
  assert.equal(await find('deskBagFollow').count(), 0);
  await press('deskBagUndo');
  await find('deskStripPinned').locator('summary').first().click();
  await press('deskStripPinneddrop0');
  assert.match(await find('deskStripPinnedReadout').textContent(), /전달|Deliver/);
  await press('deskStripPinnedNext');
  await check();
  await press('deskBagFollow');
  await press('crew');
  await press('south');
  await press('deskBagFollow');
  await press('deskBagFollow');
  await find('deskBagResult').waitFor();
  await find('deskStripHistory').locator('summary').first().click();
  await find('deskStripHistoryTime').fill('400');
  assert.match(await find('deskStripHistoryReadout').textContent(), /이동|Ride/);
  await check();
  await press('deskStripHistoryRewind');
  assert.match(await find('deskBagStatus').textContent(), /■■/);
  assert.ok(await find('deskBagRedo').isEnabled());
  await press('deskBagClear');
  assert.equal(await find('deskBagFollow').count(), 0);
}

async function bagRace({ press, find, check }) {
  await press('south');
  await press('southDesk');
  await press('deskBag');
  const expand = () => find('deskDuel').locator('summary').first().click();
  const follow = async () => {
    await press('deskBagPlan');
    await press('deskBagPin0');
    for (let i = 0; i < 5; i++) await press('deskBagFollow');
    await find('deskBagResult').waitFor();
  };
  await follow();
  await expand();
  await find('deskDuelRule').selectOption('all');
  await find('deskDuelMargin').selectOption('10');
  const code = await find('deskDuelOut').inputValue();
  assert.ok(code.startsWith('BAG1'));
  await press('deskDuelSelect');
  await find('deskDuelIn').fill(code.slice(0, -1));
  await press('deskDuelLoad');
  await find('deskBagResult').waitFor();
  await check();
  await find('deskDuelIn').fill(code);
  await press('deskDuelLoad');
  await find('deskDuelBoard').waitFor();
  assert.equal(await find('deskBagJob').count(), 0);
  await follow();
  await find('deskDuelResult').waitFor();
  await check();
  await press('deskDuelRetry');
  await press('deskBagPick0');
  await press('deskDuelBack');
  await find('deskBagResult').waitFor();
  await expand();
  await press('deskResumeRace');
  assert.match(await find('deskBagStatus').textContent(), /■□/);
  await check();
}

async function customShift({ press, find, check }) {
  await press('south');
  await press('southDesk');
  await press('deskBag');
  await press('deskMake');
  await find('deskMakeBudget').fill('1');
  await press('deskMakeTest');
  await find('deskMakeFixbudget').waitFor();
  await check();
  await press('deskMakeFixbudget');
  assert.equal(await find('deskMakeBudget').inputValue(), '37700');
  await press('deskMakeUndo');
  assert.equal(await find('deskMakeBudget').inputValue(), '1');
  await press('deskMakeRedo');
  await press('deskMakeMore');
  await find('deskMakeParcel3').waitFor();
  await press('deskMakeRemove3');
  await find('deskMakeTo0').selectOption('central');
  await press('deskMakeTest');
  await find('deskMakeIssue').waitFor();
  await find('deskMakeTo0').selectOption('gwangju');
  await find('deskMakeDue0').fill('13:10');
  await press('deskMakeTest');
  const code = await find('deskMakeCode0').inputValue();
  assert.ok(code.startsWith('BAG2'));
  await press('deskMakeSelect0');
  await check();
  await press('deskMakeBack');
  await find('deskDuel').locator('summary').first().click();
  await find('deskDuelIn').fill(code);
  await press('deskDuelLoad');
  await find('deskDuelBoard').waitFor();
  await press('deskBagPlan');
  await press('deskBagPin0');
  for (let i = 0; i < 5; i++) await press('deskBagFollow');
  await find('deskDuelResult').waitFor();
  await find('deskDuel').locator('summary').first().click();
  assert.equal(await find('deskDuelOut').inputValue(), code);
  await press('deskDuelBack');
  await press('deskMake');
  assert.equal(await find('deskMakeDue0').inputValue(), '13:10');
  await find('deskMakeDue0').fill('13:25');
  await press('deskMakeTest');
  await press('deskMakePlay0');
  await find('deskMakeCode0').waitFor();
  await press('deskMakePlay0');
  await find('deskDuelBoard').waitFor();
  assert.equal(await find('deskDuelResult').count(), 0);
  await press('deskDuelBack');
  await find('deskBagJob').waitFor();
}

async function band({ p, press, find, check }) {
  await press('band');
  await find('bandStatus').waitFor();
  await press('bandWalk1');
  await press('bandInvite');
  await press('bandPreview');
  await press('bandWalk4');
  await press('bandPractice');
  await press('bandWalk7');
  await press('bandWalk5');
  await press('bandInvite');
  await press('bandWalk7');
  await find('bandStage').waitFor();
  await check();
  await press('bandUndo');
  await press('bandRedo');
  await press('bandStage');
  await press('bandPlay');
  await press('bandMix1');
  assert.equal(await find('bandMix1').getAttribute('aria-pressed'), 'false');
  await press('bandPlay');
  assert.ok(await find('bandClap').isDisabled());
  await press('bandSound');
  await press('bandPlay');
  await press('bandClap');
  await check();
  await p.evaluate(() => {
    const start = performance.now();
    performance.now = () => start + 90000;
  });
  await find('bandResult').waitFor();
  await p.evaluate(() => { delete performance.now; });
  await press('bandLeave');
  await press('bandNight3');
  await press('bandFull');
  for (let i = 0; i < 15 && !await find('bandStage').count(); i++) await press('bandFollow');
  await find('bandStage').waitFor();
  await press('bandStage');
  await press('bandPlay');
  await check();
  await press('crew');
  await press('band');
  await find('bandStage').waitFor();
  await press('bandNight0');
  await press('bandReset');
  await press('bandWalk4');
  await press('bandWalk7');
  await press('bandWalk5');
  await press('bandInvite');
  await press('bandPlan');
  await press('bandRecover');
  await press('bandPlan');
  await find('bandFollow').waitFor();
}

async function launchGuide({ p, launch, press, check }) {
  await p.locator('dialog[open]').waitFor();
  await p.evaluate(async () => {
    const { buskGuide } = await import('/journey/busk-guide.js');
    const { buskerOn } = await import('/journey/busk-core.js');
    const { kstDay } = await import('/journey/market-core.js');
    const { key } = kstDay();
    const city = { name: 'Harbour', id: 'bay' };
    const sites = Array.from({ length: 64 }, (_, i) => ({
      name: 'Pier ' + i, x: i * 101, z: i % 7 * -144,
    })).filter(s => buskerOn(s, key));
    const core = { cities: [city], cityAt: () => city };
    window.streetGame = { st: { pos: { x: 11, z: 21 } }, map: {} };
    window.streetShows = buskGuide(core, () => sites, streetGame, { saved: { cities: {} } }, () => 19, () => false, () => false);
    window.__i18n.tr = s => /[가-힣]/.test(s) ? 'Song ' + s.codePointAt(0) : s;
    document.querySelector('dialog').close();
  });
  await p.locator('dialog').waitFor({ state: 'detached' });
  await launch();
  await press('band');
  await press('bandGuide');
  await check();
}

async function tapeExchange(ctx) {
  const { p, find, press, check, reload } = ctx;
  await launchGuide(ctx);
  await p.evaluate(() => {
    const { day, shows } = streetShows.read();
    for (const site of shows.slice(0, 2)) streetShows.poll(day, { site, city: site.city });
  });
  await press('guideStudio');
  await press('tapePut');
  await find('tapeVenue').selectOption({ index: 1 });
  await find('tapeLength').selectOption('4');
  await press('tapePut');
  await press('tapeExchange');
  const code = await find('mailOut').inputValue();
  assert.ok(code.startsWith('TAPE1'));
  await press('mailOutSelect');
  await check();
  await press('mailTry');
  await press('mailPuzzle');
  const solve = async () => {
    for (let k = 0; k < 7 && await find('repairHint').isEnabled(); k++) await press('repairHint');
    for (let k = 0; k < 8; k++) {
      const key = 'repairPick' + k;
      if (await find(key).count() && await find(key).isEnabled()) await press(key);
    }
    await press('repairCheck');
    return find('mailReply').inputValue();
  };
  const reply = await solve();
  assert.ok(reply.startsWith('CUT1'));
  await check();
  await press('mailInspectReply');
  await press('mailBox');
  await press('mailHome');
  await press('tapeClear');
  await press('tapeExchange');
  await press('mailRecent0');
  await press('mailApply');
  assert.equal(await find('deckBar').getAttribute('max'), '20');
  await press('tapeUndo');
  assert.ok(await find('tapeListen').isDisabled());
  await reload();
  await launchGuide(ctx);
  await press('guideStudio');
  await press('tapeExchange');
  assert.equal(await find('mailRecent0').count(), 0);
  await find('mailIn').fill(reply.slice(0, -1));
  await press('mailRead');
  assert.equal(await find('mailPuzzle').count(), 0);
  await find('mailIn').fill(reply);
  await press('mailRead');
  assert.equal(await find('mailOriginal').inputValue(), code);
  assert.equal(await find('mailRun').inputValue(), reply);
  assert.equal(await find('mailApply').count(), 0);
  await press('mailPuzzle');
  assert.equal(await solve(), reply);
  await check();
  await press('repairBack');
  await press('mailBox');
  await press('mailForget');
  await press('mailHome');
  assert.equal(await find('tapePut').count(), 0);
  assert.equal(await p.evaluate(() => streetShows.read().shows.some(s => s.heard)), false);
}

async function bandTape(ctx) {
  const { p, press, check, find } = ctx;
  await launchGuide(ctx);
  await p.evaluate(() => {
    const AC = window.AudioContext;
    window.decks = [];
    window.AudioContext = class extends AC {
      constructor() { super(); window.decks.push(this); }
    };
  });
  await press('guideStudio');
  await find('tapeBack').waitFor();
  assert.equal(await find('tapePut').count(), 0);
  await press('tapeBack');
  await press('guidePick0');
  await p.evaluate(() => {
    const { day, shows } = streetShows.read();
    for (const site of shows.slice(0, 2)) streetShows.poll(day, { site, city: site.city });
  });
  await press('guideStudio');
  await check();
  await find('tapeLength').selectOption('2');
  await find('tapeFrom').selectOption('14');
  await find('tapeShift').selectOption('-3');
  await press('tapePart2');
  await press('tapePreview');
  await press('deckSound');
  await press('tapePut');
  await find('tapeVenue').selectOption({ index: 1 });
  await press('tapePut');
  await press('tapeUp1');
  await press('tapeEdit0');
  await find('tapeLength').selectOption('4');
  await press('tapePut');
  await find('tapeBpm').selectOption('120');
  await press('tapeListen');
  assert.equal(await find('deckBar').getAttribute('max'), '6');
  await find('deckBar').fill('5');
  await check();
  await press('tapeDrop0');
  await press('tapeUndo');
  await press('tapeRedo');
  await press('tapeUndo');
  await press('tapeListen');
  await press('tapeAll');
  await p.waitForFunction(() => window.decks.length >= 2 && window.decks.every(d => d.state === 'closed'));
  await press('repairSize4');
  await press('repairTarget');
  await press('repairHear0');
  await press('repairPick0');
  await press('repairUndo');
  await check();
  for (let i = 0; i < 3; i++) await press('repairHint');
  for (let i = 0; i < 4; i++) if (await find('repairPick' + i).isEnabled()) await press('repairPick' + i);
  await press('repairCompare');
  await press('repairCheck');
  assert.match(await find('repairStatus').textContent(), /복원 성공|Restored/);
  await press('repairNext');
  await press('repairBack');
  await press('tapeBack');
  assert.ok(await find('guideStart').isEnabled());
  await press('guideStudio');
  assert.equal(await find('deckBar').getAttribute('max'), '6');
  await press('tapeClear');
  assert.ok(await find('tapeListen').isDisabled());
  await press('tapePuzzle');
  await press('repairTarget');
  await press('deckSound');
  await check();
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !document.querySelector('dialog') && window.decks.every(d => d.state === 'closed'));
}

async function bandGuide(ctx) {
  const { p, launch, press, find, check } = ctx;
  await launchGuide(ctx);
  await press('guideNext');
  await press('guidePrev');
  await press('guidePick0');
  await press('guidePick1');
  await press('guideUp1');
  await press('guideSort');
  await check();
  await press('guideDrop1');
  await press('guideUndo');
  await press('guideClear');
  await find('guideSearch').fill('no such venue');
  assert.ok(await find('guideHunt').isDisabled());
  await find('guideSearch').fill('har bour');
  await find('guideScope').selectOption('visits');
  assert.ok(await find('guideHunt').isDisabled());
  await find('guideScope').selectOption('titles');
  await press('guideHunt');
  await check();
  await press('guideStart');
  await p.locator('dialog').waitFor({ state: 'detached' });
  assert.match(await p.evaluate(() => streetGame.map.dest.label), /Pier/);
  await launch();
  await press('bandGuide');
  await press('guideRefresh');
  await press('guideStop');
  assert.equal(await p.evaluate(() => streetGame.map.dest), null);
  await press('guideBack');
  await check();
}

async function bandArchive({ p, press, find, check, reload }) {
  await press('band');
  await press('bandPlan');
  for (let i = 0; i < 7; i++) await press('bandFollow');
  await press('bandStage');
  await press('bandSound');
  await p.evaluate(() => {
    window.beatClock = performance.now();
    performance.now = () => window.beatClock;
  });
  const advance = ms => p.evaluate(n => { window.beatClock += n; }, ms);
  await press('bandPlay');
  const bpm = Number.parseInt(await find('bandCount').textContent(), 10);
  await advance(120000 / bpm);
  await press('bandClap');
  await advance(90000);
  await find('bandResult').waitFor();
  const code = await find('bandOut').inputValue();
  assert.ok(code.startsWith('BAND1'));
  await press('bandTour');
  assert.match(await find('bandTour').textContent(), /원정 취소|Cancel tour/);
  await check();
  await press('bandReview');
  await press('bandBar0');
  assert.match(await find('bandSplit').textContent(), /정박|On beat/);
  await find('bandScrub').fill('6');
  await check();
  await press('bandPracticeBars');
  await find('bandLoopLength').selectOption('1');
  await find('bandLoopFrom').selectOption('0');
  await find('bandLoopSpeed').selectOption('0.5');
  await press('bandLoopSound');
  await press('bandLoopStart');
  await advance(240000 / bpm);
  await press('bandLoopTap');
  await advance(9000);
  await find('bandLoopResult').waitFor();
  assert.match(await find('bandLoopResult').textContent(), /정박|On beat/);
  await check();
  await press('bandLoopBack');
  await press('bandList');
  await press('bandTour');
  assert.ok(await find('bandTour').isHidden());
  await press('bandBest0');
  assert.equal(await find('bandOut').inputValue(), code);
  await p.evaluate(() => { delete performance.now; });
  await reload();
  await press('band');
  await press('bandArchive');
  assert.equal(await find('bandTour').count(), 0);
  assert.equal(await find('bandBest0').count(), 0);
  await find('bandIn').fill(code.slice(0, -1));
  await press('bandLoad');
  assert.equal(await find('bandDuel').count(), 0);
  await find('bandIn').fill(code);
  await press('bandLoad');
  await press('bandDuel');
  await find('bandRival').waitFor();
  await press('bandSound');
  await press('bandPlay');
  await p.evaluate(() => {
    const time = performance.now();
    performance.now = () => time + 90000;
  });
  await find('bandResult').waitFor();
  await p.evaluate(() => { delete performance.now; });
  assert.match(await find('bandResult').textContent(), /-2/);
  await check();
  await press('bandLeave');
  await press('bandList');
  await press('bandHome');
  assert.equal(await find('bandStage').count(), 0);
  assert.ok(await find('bandUndo').isDisabled());
}

async function deskFile({ press, find, check, reload }) {
  const open = async () => {
    await press('south');
    await press('southDesk');
    await find('deskBag').waitFor();
  };
  await open();
  await press('deskBag');
  await press('deskBagPick0');
  await press('deskBagPick1');
  await press('deskBagPlan');
  await press('deskBagPin0');
  await press('deskBagFollow');
  await press('deskBagUndo');
  await press('deskBackup');
  await press('deskFileSave');
  await press('deskFileCopy');
  const code = await find('deskFileOut').inputValue();
  assert.ok(code.startsWith('DESK1-'));
  await check();
  await reload();
  await open();
  await press('deskBag');
  await press('deskBagPick1');
  await press('deskBackup');
  await find('deskFileIn').fill(code.slice(0, -3));
  await press('deskFileRead');
  await find('deskFileNotice').filter({ hasText: /기존 기록|unchanged/ }).waitFor();
  await find('deskFileIn').fill(code);
  await press('deskFileRead');
  await find('deskFile-bag0').waitFor();
  assert.equal(await find('deskFile-bag0').inputValue(), 'keep');
  await check();
  await press('deskFileApply');
  assert.match(await find('deskBagStatus').textContent(), /■□/);
  await press('deskBackup');
  await find('deskFileIn').fill(code);
  await press('deskFileRead');
  await find('deskFile-bag0').selectOption('use');
  await press('deskFileApply');
  await find('deskFileApply').waitFor();
  await press('deskFileApply');
  assert.match(await find('deskBagStatus').textContent(), /■■/);
  assert.ok(await find('deskBagRedo').isEnabled());
  await press('deskBagRedo');
  await press('deskBagFollow');
  await press('deskBagFollow');
  await find('deskBagResult').waitFor();
  await check();
}

async function coachInvite({ press, find, check, reload }) {
  async function open() {
    await press('south');
    await press('southDesk');
    await press('deskTour');
    await press('deskTourFan');
    await press('deskFanPair');
  }
  await open();
  await press('deskPairDesign');
  await find('deskInviteHome1').selectOption('suncheon');
  await press('deskInviteSearch');
  await find('inviteResult').filter({ hasText: /출발지|different/ }).waitFor();
  await press('deskInviteReset');
  await find('invitebudget').fill('1000');
  await press('deskInviteSearch');
  await press('deskInviteTrybudget');
  assert.equal(await find('invitebudget').inputValue(), '21600');
  await press('deskInviteUndo');
  assert.equal(await find('invitebudget').inputValue(), '1000');
  await press('deskInviteReset');
  await find('deskInvitefirst').selectOption('26');
  await find('deskInvitesecond').selectOption('32');
  await find('invitePart4').check();
  await find('inviteend').fill('21:00');
  await press('deskInviteSearch');
  await find('deskInviteOpen').waitFor();
  await check();
  await press('deskInviteOpen');
  await press('deskPairSelectInvite');
  const code = await find('inviteOut').inputValue();
  assert.ok(code.startsWith('MEET1'));
  await check();
  await press('deskPairOpen0');
  await press('deskPairAccept');
  const ticket = await find('duetOut').inputValue();
  assert.ok(ticket.startsWith('DUO2'));
  await reload();
  await open();
  await press('deskPairArchive');
  await find('duetIn').fill(code);
  await press('deskPairRead');
  assert.equal(await find('inviteOut').inputValue(), code);
  await press('deskPairArchive');
  await find('duetIn').fill(ticket);
  await press('deskPairRead');
  assert.equal(await find('duetOut').inputValue(), ticket);
  await check();
  await press('deskPairHome');
  await find('deskPairJob').selectOption('0');
  assert.equal(await find('inviteOut').count(), 0);
}

async function coachPair({ p, press, find, check, reload }) {
  async function open() {
    await press('south');
    await press('southDesk');
    await press('deskTour');
    await press('deskTourFan');
    await press('deskFanPair');
  }
  async function perform(key, sides) {
    await press(key);
    await press('deskDuetMute');
    await p.evaluate(() => {
      window.clock = performance.now();
      window.anchor = window.clock;
      performance.now = () => window.clock;
    });
    await press('deskDuetPlay');
    const bpm = await p.evaluate(async () => {
      const { arrange } = await import('/god/introductions/band-score.js');
      const { fanSong } = await import('/god/introductions/fan-pass.js');
      return arrange(fanSong(window.stageId), { mask: 63 }).bpm;
    });
    for (const side of sides) {
      await p.evaluate(t => { window.clock = window.anchor + t; }, (side ? 3 : 1) * 60000 / bpm);
      if (side) await press('deskDuetPad1');
      else await p.keyboard.press('d');
    }
    await p.evaluate(() => { window.clock += 90000; });
    await find('duetFinished').waitFor();
    await p.evaluate(() => { delete performance.now; });
    await press('deskDuetLeave');
  }
  await open();
  await find('deskPairGoal').selectOption('margin');
  await press('deskPairOpen0');
  await press('deskPairEdit2');
  await press('deskPairPin0');
  await press('deskPairUndo');
  await check();
  await press('deskPairAccept');
  const blank = await find('duetOut').inputValue();
  const data = JSON.parse(blank.slice(4));
  await p.evaluate(id => { window.stageId = id; }, data[3]);
  await perform('deskPairSolo00', [0]);
  const left = await find('duetOut').inputValue();
  await reload();
  await open();
  await press('deskPairArchive');
  await find('duetIn').fill(blank);
  await press('deskPairRead');
  await p.evaluate(id => { window.stageId = id; }, data[3]);
  await perform('deskPairSolo01', [1]);
  await find('duetMerge').fill(left);
  await press('deskPairMerge');
  assert.match(await find('pairTotal').textContent(), /^5\/160/);
  await check();
  await p.evaluate(id => { window.stageId = id; }, data[4]);
  await perform('deskPairBoth1', [0, 1]);
  assert.match(await find('pairTotal').textContent(), /^10\/160/);
  await check();
  await press('deskPairAgain');
  await press('deskPairHome');
  await find('deskPairJob').selectOption('8');
  await press('deskPairNext');
  await press('deskPairPrev');
  await check();
}

async function coachFan({ p, press, find, check, reload }) {
  async function open() {
    await press('south');
    await press('southDesk');
    await press('deskTour');
    await press('deskTourFan');
  }
  async function watch() {
    await press('deskFanPlay');
    await press('bandSound');
    await p.evaluate(() => {
      window.showTime = performance.now();
      performance.now = () => window.showTime;
    });
    await press('bandPlay');
    await p.evaluate(() => { window.showTime += 90000; });
    await find('fanStamp').waitFor();
    await p.evaluate(() => { delete performance.now; });
    await press('bandLeave');
  }
  await open();
  await find('deskFanFilter').selectOption('all');
  await press('deskFanNext');
  await press('deskFanPrev');
  await find('deskFanFilter').selectOption('available');
  await press('deskFanShow12');
  await press('deskFanPick0');
  await check();
  await press('deskFanFill');
  await press('deskFanApply0');
  await press('deskFanUndo');
  assert.match(await find('fanState').textContent(), /1\/2/);
  await press('deskFanRedo');
  await press('deskFanStart');
  await watch();
  const code = await find('fanOut').inputValue();
  assert.ok(code.startsWith('FAN1'));
  await check();
  await press('deskFanBoard');
  await press('deskFanArchive');
  await press('deskFanSave');
  await press('deskPassExport');
  await press('deskPassCopy');
  const passport = await find('passOut').inputValue();
  assert.ok(passport.startsWith('PASS1-'));
  await reload();
  await open();
  await press('deskFanArchive');
  await press('deskFanCollect');
  assert.match(await find('passSummary').textContent(), /21/);
  await find('deskPassGoal').selectOption('fare');
  assert.match(await find('passSummary').textContent(), /22/);
  await press('deskPassItinerary');
  await check();
  await press('deskPassPlan');
  await press('deskPassNone');
  await find('passTarget0').check();
  await find('deskPassOrigin').selectOption('gwangju');
  assert.ok(await find('deskPassItinerary').isDisabled());
  await find('deskPassOrigin').selectOption('');
  await press('deskPassRoutes0');
  await press('deskPassUse0');
  await press('deskFanBoard');
  await press('deskFanArchive');
  await press('deskFanSave');
  await find('passIn').fill(passport.slice(0, -4));
  await press('deskPassRead');
  await find('passStatus').filter({ hasText: /기존 여권|unchanged/ }).waitFor();
  await find('passFile').setInputFiles({ name: 'pass.txt', mimeType: 'text/plain', buffer: Buffer.from(passport) });
  await press('deskPassApply');
  await press('deskPassUndo');
  assert.ok(await find('deskPassExport').isDisabled());
  await find('passIn').fill(passport);
  await press('deskPassRead');
  await press('deskPassApply');
  await press('deskPassBack');
  await check();
  await find('fanIn').fill(code);
  await press('deskFanRead');
  assert.match(await find('fanProgress').textContent(), /1\/2/);
  await watch();
  assert.match(await find('fanProgress').textContent(), /2\/2/);
  await press('deskFanBoard');
  assert.match(await find('deskFanArchive').textContent(), /2\/36/);
  await find('deskFanJob').selectOption('17');
  await find('deskFanGoal').selectOption('home');
  await press('deskFanPlan');
  await press('deskFanApply0');
  assert.match(await find('fanState').textContent(), /4\/4/);
  await check();
}

async function coachDiversion({ find, press, check, reload }) {
  async function open() {
    await press('south');
    await press('southDesk');
    await press('deskTour');
    await press('deskTourSeries');
  }
  await open();
  await press('deskSeriesSolve');
  await press('deskSeriesView0');
  await press('deskSeriesFix');
  await press('deskFixNext');
  await press('deskFixPrev');
  await press('deskFixPick0');
  await press('deskFixUse0');
  const code = await find('seriesOut').inputValue();
  assert.ok(code.startsWith('FIX1'));
  await check();
  await reload();
  await open();
  await press('deskSeriesRecords');
  await find('seriesIn').fill(code);
  await press('deskSeriesRead');
  assert.equal(await find('seriesOut').inputValue(), code);
  assert.equal(await find('deskSeriesFix').count(), 0);
  await press('deskSeriesHome');
  await find('deskSeriesCase').selectOption('3');
  await press('deskSeriesSolve');
  await press('deskSeriesView0');
  await press('deskSeriesFix');
  await press('deskFixAudit');
  await find('fixCoverage').waitFor();
  await find('deskFixFilter').selectOption('changed');
  await check();
  await press('deskFixInspect1');
  await find('deskFixEvent').selectOption('1');
  await find('fixEmpty').waitFor();
  await check();
  await press('deskFixSame');
  await find('fixFailed').waitFor();
  await press('deskFixRetry');
  await check();
  await press('deskFixUse0');
  assert.ok((await find('seriesOut').inputValue()).startsWith('FIX1'));
  await check();
}

async function coachSeries({ p, press, find, check, reload }) {
  async function open() {
    await press('south');
    await press('southDesk');
    await press('deskTour');
    await press('deskTourSeries');
  }
  async function play() {
    await press('deskSeriesPlay');
    await press('bandSound');
    await p.evaluate(() => {
      window.showTime = performance.now();
      performance.now = () => window.showTime;
    });
    await press('bandPlay');
    await p.evaluate(() => { window.showTime += 90000; });
    await p.getByText(/다음 공연 준비 완료|전곡 녹음 완료|Ready for next show|Album complete/).first().waitFor();
    await p.evaluate(() => { delete performance.now; });
    await press('bandLeave');
  }
  await open();
  await press('deskSeriesAdd0');
  await press('deskSeriesAdd5');
  assert.match(await find('seriesStatus').textContent(), /필수|required/);
  await press('deskSeriesUndo');
  await press('deskSeriesRedo');
  await press('deskSeriesDrop1');
  await press('deskSeriesFill');
  await press('deskSeriesOrder0');
  await press('deskSeriesDown0');
  await press('deskSeriesUndo');
  await press('deskSeriesReview');
  await press('deskSeriesView0');
  await check();
  await play();
  assert.match(await find('seriesProgress').textContent(), /1\/2/);
  const code = await find('seriesOut').inputValue();
  assert.ok(code.startsWith('SET1'));
  await reload();
  await open();
  await press('deskSeriesRecords');
  await find('seriesIn').fill(code);
  await press('deskSeriesRead');
  assert.match(await find('seriesProgress').textContent(), /1\/2/);
  await play();
  assert.match(await find('seriesProgress').textContent(), /2\/2/);
  await check();
  const album = await find('seriesOut').inputValue();
  await press('deskSeriesListen');
  await press('deskAlbumPlay');
  await press('deskListenSound');
  await press('deskListenPart0');
  await find('deskListenSpeed').selectOption('0.75');
  await find('deskListenOrder').selectOption('listeners');
  await find('deskListenRepeat').selectOption('one');
  await press('deskListenPlay');
  await find('listenSeek').press('End');
  await press('deskListenPlay');
  await check();
  await find('deskListenOrder').selectOption('day');
  await find('deskListenTrack').selectOption('1');
  await press('deskListenPrev');
  await press('deskListenNext');
  assert.equal(await find('deskListenPart0').getAttribute('aria-pressed'), 'false');
  await press('deskListenDetail');
  await press('deskAlbumBar15');
  assert.equal(await find('bandLoopFrom').inputValue(), '15');
  await press('bandLoopBack');
  await press('deskAlbumHome');
  await press('deskAlbumStudy');
  await find('deskAlbumWidth').selectOption('1');
  await press('deskAlbumNext');
  await press('deskAlbumTrain0');
  assert.equal(await find('bandLoopFrom').inputValue(), '6');
  await press('bandLoopBack');
  await press('deskAlbumPrev');
  await press('deskAlbumHome');
  await press('deskAlbumCompare');
  await find('albumIn').fill('FIX1[]');
  await press('deskAlbumRead');
  assert.ok(await find('albumNotice').textContent());
  await find('albumIn').fill(code);
  await press('deskAlbumRead');
  await find('albumDelta').waitFor();
  await check();
  await press('deskAlbumRight0');
  await press('deskListenBack');
  await press('deskAlbumHome');
  await press('deskAlbumExit');
  assert.equal(await find('seriesOut').inputValue(), album);
  await press('deskSeriesRepeat');
  await press('deskSeriesHome');
  await find('deskSeriesCase').selectOption('8');
  await press('deskSeriesSolve');
  await press('deskSeriesCancel');
  await find('deskSeriesCase').selectOption('1');
  await press('deskSeriesSolve');
  await find('deskSeriesView1').waitFor();
  await check();
}

async function coachSeason({ press, find, check, reload }) {
  async function open() {
    await press('south');
    await press('southDesk');
    await press('deskTour');
  }
  await open();
  await press('deskTourPlan');
  await press('deskTourApply');
  await press('deskTourSave');
  await press('deskSeasonExport');
  await press('deskSeasonSelect');
  const code = await find('seasonCode').inputValue();
  assert.ok(code.startsWith('TOUR1-'));
  await check();
  await reload();
  await open();
  await press('deskTourPick0');
  await press('deskTourSave');
  await find('seasonInput').fill(code.slice(0, -5));
  await press('deskSeasonRead');
  await find('seasonNotice').filter({ hasText: /기존 기록|unchanged/ }).waitFor();
  await find('seasonFile').setInputFiles({ name: 'test.txt', mimeType: 'text/plain', buffer: Buffer.from(code) });
  await find('seasonReplace0').check();
  await check();
  await press('deskSeasonApply');
  await press('deskSeasonUndo');
  await press('deskSeasonBack');
  assert.match(await find('tourTotal').textContent(), /1\/3/);
  await press('deskTourSave');
  await find('seasonInput').fill(code);
  await press('deskSeasonRead');
  await find('seasonReplace0').check();
  await press('deskSeasonApply');
  await press('deskSeasonResume');
  assert.ok(await find('deskTourPlay').isEnabled());
  await press('deskTourUndo');
  await press('deskTourRedo');
  await check();
}

async function coachCover({ p, press, find, check }) {
  await press('south');
  await press('southDesk');
  await press('deskTour');
  await press('deskTourCover');
  await find('deskCoverGoal').selectOption('back');
  await find('deskCoverGoal').selectOption('full');
  assert.match(await find('coverTotal').textContent(), /3\/3/);
  await check();
  await press('deskCoverNext');
  await press('deskCoverPrev');
  await press('deskCoverTest');
  await find('coverPaid').waitFor();
  await find('deskCoverService').selectOption({ index: 1 });
  await check();
  await press('deskCoverResume');
  await press('deskCoverPractice');
  for (let n = 0; n < 60 && !await find('coverFinished').count(); n++) {
    const candidate = p.locator('[data-key^="deskCoverAnswer"]:enabled').first();
    await candidate.click();
  }
  await find('coverFinished').waitFor();
  await check();
  await press('deskCoverQuit');
  await press('deskCoverApply');
  assert.ok(await find('deskTourPlay').isEnabled());
  await press('deskTourCover');
  const details = find('deskCoverHold').locator('xpath=ancestor::details');
  await details.locator('summary').first().click();
  await press('deskCoverHold');
  assert.equal(await find('deskCoverLock0').getAttribute('aria-pressed'), 'true');
  await find('deskCoverNeed0').selectOption('3');
  await check();
  await press('deskCoverBack');
  await find('deskTourDate').selectOption('5');
  await press('deskTourCover');
  await details.locator('summary').first().click();
  await find('deskCoverNeed0').selectOption('3');
  await find('coverProblem').waitFor();
  await press('deskCoverClear');
  await find('coverTotal').waitFor();
  await press('deskCoverBack');
}

async function coachRescue({ p, press, find, check }) {
  await press('south');
  await press('southDesk');
  await press('deskTour');
  await press('deskTourRescue');
  await check();
  await press('deskRescueExit');
  await find('deskTourDate').selectOption('2');
  await press('deskTourPlan');
  await press('deskTourApply');
  const original = await find('tourTotal').textContent();
  await press('deskTourRescue');
  await find('deskRescueDelay').selectOption('0');
  await find('deskRescueFilter').selectOption('money');
  await press('deskRescueOpen0');
  assert.match(await find('rescueProgress').textContent(), /예산 부족|Over budget/);
  await press('deskRescueBack');
  await find('deskRescueDelay').selectOption('30');
  await find('deskRescueFilter').selectOption('repair');
  await press('deskRescueOpen0');
  await press('deskRescuePick0');
  await press('deskRescueUndo');
  await press('deskRescueRedo');
  await press('deskRescueClear');
  await find('deskRescueOrder').selectOption('margin');
  await press('deskRescueSuggest');
  await press('deskRescueApply');
  assert.match(await find('rescueFare').textContent(), /₩.*=.*₩/);
  await check();
  await press('deskRescueStage');
  await press('bandSound');
  await p.evaluate(() => {
    const start = performance.now();
    window.showTime = start;
    performance.now = () => window.showTime;
  });
  await press('bandPlay');
  await p.evaluate(() => { window.showTime += 90000; });
  const code = await find('rescueOut').inputValue();
  assert.ok(code.startsWith('SOS1'));
  await p.evaluate(() => { delete performance.now; });
  await press('bandLeave');
  await press('deskRescueBack');
  await press('deskRescueArchive');
  await find('rescueIn').fill(code.slice(0, -1));
  await press('deskRescueRead');
  assert.equal(await find('deskRescueChallenge').count(), 0);
  await find('rescueIn').fill(code);
  await press('deskRescueRead');
  await check();
  await press('deskRescueChallenge');
  await press('deskRescueSuggest');
  await press('deskRescueApply');
  await press('deskRescueStage');
  await find('bandRival').waitFor();
  await press('bandLeave');
  await press('deskRescueBack');
  await press('deskRescueExit');
  assert.equal(await find('tourTotal').textContent(), original);
}

async function coachBand({ p, press, find, check }) {
  await press('south');
  await press('southDesk');
  await press('deskTour');
  await find('deskTourMember').waitFor();
  await check();
  await press('deskTourLater');
  await press('deskTourEarlier');
  await find('deskTourRole').selectOption('1');
  await press('deskTourPick0');
  assert.match(await find('tourTotal').textContent(), /1\/3/);
  await press('deskTourFill');
  await press('deskTourApply');
  await check();
  await press('deskTourUndo');
  await press('deskTourRedo');
  await find('deskTourDate').selectOption('7');
  await find('deskTourDelay').selectOption('10');
  await press('deskTourPlan');
  await find('tourProblem').waitFor();
  await find('deskTourDelay').selectOption('5');
  await find('deskTourPriority').selectOption('margin');
  await press('deskTourPlan');
  await press('deskTourApply');
  await check();
  await press('deskTourPlay');
  await press('bandSound');
  await p.evaluate(() => {
    window.beatClock = performance.now();
    performance.now = () => window.beatClock;
  });
  await press('bandPlay');
  const bpm = Number.parseInt(await find('bandCount').textContent(), 10);
  await p.evaluate(n => { window.beatClock += n; }, 120000 / bpm);
  await press('bandClap');
  await p.evaluate(() => { window.beatClock += 90000; });
  await find('bandResult').waitFor();
  const code = await find('tourOut').inputValue();
  assert.ok(code.startsWith('GIG1'));
  await p.evaluate(() => { delete performance.now; });
  await press('bandLeave');
  await press('deskTourArchive');
  await find('tourIn').fill(code.slice(0, -1));
  await press('deskTourImport');
  assert.equal(await find('deskTourChallenge').count(), 0);
  await find('tourIn').fill(code);
  await press('deskTourImport');
  await check();
  await press('deskTourChallenge');
  await find('bandRival').waitFor();
  await press('bandLeave');
  await press('deskTourExit');
  await find('deskTour').waitFor();
}

async function reporter({ press, find, check }) {
  await press('south');
  await press('southDesk');
  await press('deskNews');
  await find('deskNewsJob').selectOption('4');
  await press('deskNewsMore');
  await press('deskNewsPrev');
  await press('deskNewsPlan');
  await press('deskNewsFollow0');
  await check();
  await press('deskNewsStory0-0');
  await press('deskNewsAnswer1');
  await press('deskNewsBack');
  await press('deskNews');
  await find('deskNewsContinue').waitFor();
  assert.ok(await find('deskNewsAnswer0').isDisabled());
  await press('deskNewsContinue');
  const file = async () => {
    for (let i = 0; i < 5 && !await find('deskNewsFile').count(); i++) {
      await press('deskNewsAnswer0');
      await press('deskNewsContinue');
    }
    await press('deskNewsFile');
  };
  await file();
  await press('deskNewsPlan');
  await press('deskNewsFollow0');
  await check();
  await file();
  await press('deskNewsPlan');
  await press('deskNewsFollow0');
  await find('deskNewsResult').waitFor();
  await find('deskNewsResult').locator('summary').first().click();
  await check();
  await press('deskNewsUndo');
  await press('deskNewsRedo');
  await find('deskNewsResult').waitFor();
  await press('deskNewsNext');
  assert.equal(await find('deskNewsJob').inputValue(), '5');
  await press('deskNewsBack');
  await find('deskSummary').waitFor();
}

async function pressBook({ press, find, check, reload }) {
  const open = async () => {
    await press('south');
    await press('southDesk');
    await press('deskNews');
    await find('deskNewsJob').waitFor();
  };
  await open();
  await find('deskNewsJob').selectOption('4');
  await press('deskNewsPlan');
  await press('deskNewsFollow0');
  await press('deskNewsStory0-0');
  await press('deskNewsAnswer2');
  await press('deskNewsArchive');
  await press('deskPressSave');
  await press('deskPressCopy');
  const code = await find('deskPressOut').inputValue();
  assert.ok(code.startsWith('PRESS1-'));
  await check();
  await reload();
  await open();
  await press('deskNewsArchive');
  await find('deskPressIn').fill(code.slice(0, -4));
  await press('deskPressLoad');
  await find('deskPressNotice').filter({ hasText: /맞지|mismatch/ }).waitFor();
  await find('deskPressIn').fill(code);
  await press('deskPressLoad');
  await find('deskPressChoice4').waitFor();
  await check();
  await press('deskPressApply');
  await find('deskNewsContinue').waitFor();
  assert.ok(await find('deskNewsAnswer2').isDisabled());
  await press('deskNewsContinue');
  const file = async () => {
    for (let i = 0; i < 5 && !await find('deskNewsFile').count(); i++) {
      await press('deskNewsAnswer0');
      await press('deskNewsContinue');
    }
    await press('deskNewsFile');
  };
  await file();
  await press('deskNewsStory1-0');
  await file();
  await press('deskNewsPlan');
  await press('deskNewsFollow0');
  await find('deskNewsResult').waitFor();
  await press('deskNewsReset');
  await press('deskNewsArchive');
  await press('deskNewsErrors');
  await press('deskNewsBest4');
  await find('deskNewsResult').waitFor();
  assert.ok(await find('deskNewsResult').locator('details[open]').count());
  await check();
  await press('deskNewsList');
  await find('deskPressIn').fill(code);
  await press('deskPressLoad');
  await find('deskPressChoice4').waitFor();
  assert.equal(await find('deskPressChoice4').inputValue(), 'skip');
  await find('deskPressChoice4').selectOption('resume');
  await press('deskPressApply');
  await press('deskPressApply');
  await find('deskNewsContinue').waitFor();
  await press('deskNewsArchive');
  await find('deskNewsBest4').waitFor();
  await press('deskNewsReturn');
  await find('deskNewsContinue').waitFor();
}

const flows = {
  journalPlay, watchPlay, nightPlay, alertPlay, gatePlay, duelPlay, inkPlay, cupPlay, radioPlay, fieldPlay, darkPlay, lensPlay, tracePlay, printShop, missingType,
  pressBook,
  coachInvite, coachPair, coachFan, coachDiversion, coachSeries, coachSeason, coachCover, coachRescue, coachBand, reporter,
  deskFile,
  tapeExchange, bandTape, bandGuide, bandArchive,
  band,
  customShift,
  bagRace,
  repairTrip,
  multiDrop,
  dispatch,
  cape,
  southMap,
  resumeTrip, tripRace,
  compareTrips, yard,
  south,
  contents,
  dawn,
  snow,
  block,
  street,
  swap,
  hall,
  wedding,
  outing,
  invitations,
  contracts,
  'team-meet': teamMeet,
  'city-transfer': cityTransfer, week: weekPlans, appointments: dayPlans, city,
  'workshop-transfer': workshopTransfer, workshop, journal, film, relay, alerts,
  collection, transfer, studio, cases, post: challenges, pairs,
};
try {
  const flow = Object.keys(flows).find(key => process.argv.includes('--' + key));
  if (flow) {
    for (const [width, height, en] of [[320, 670, true], [390, 844, false], [844, 390, false], [1280, 800, true]]) {
      await visit(width, height, en, flows[flow]);
      console.log(flow, 'passed', width);
    }
  } else {
    await visit(320, 670, true, lifecycle);
    console.log('Map cancellation, offline playback and retry passed');
    if (!process.argv.includes('--lifecycle')) {
      await visit(390, 844, false, pressBook);
      await visit(390, 844, false, reporter);
      await visit(390, 844, false, coachBand);
      await visit(390, 844, false, coachRescue);
      await visit(390, 844, false, coachInvite);
      await visit(390, 844, false, coachPair);
      await visit(390, 844, false, coachFan);
      await visit(390, 844, false, coachDiversion);
      await visit(390, 844, false, coachSeries);
      await visit(390, 844, false, coachSeason);
      await visit(390, 844, false, coachCover);
      await visit(390, 844, false, deskFile);
      await visit(390, 844, false, bandArchive);
      await visit(390, 844, false, bandGuide);
      await visit(390, 844, false, bandTape);
      await visit(390, 844, false, tapeExchange);
      await visit(390, 844, false, band);
      await visit(390, 844, false, customShift);
      await visit(390, 844, false, bagRace);
      await visit(390, 844, false, repairTrip);
      await visit(390, 844, false, multiDrop);
      await visit(390, 844, false, dispatch);
      await visit(390, 844, false, cape);
      await visit(390, 844, false, southMap);
      await visit(390, 844, false, resumeTrip);
      await visit(390, 844, false, tripRace);
      await visit(390, 844, false, compareTrips);
      await visit(390, 844, false, yard);
      await visit(390, 844, false, south);
      await visit(390, 844, false, contents);
      await visit(390, 844, false, dawn);
      await visit(390, 844, false, snow);
      await visit(390, 844, false, block);
      await visit(390, 844, false, street);
      await visit(390, 844, false, swap);
      await visit(390, 844, false, campaign);
      await visit(1280, 800, true, campaign);
      await visit(320, 670, true, pairs);
      await visit(390, 844, false, challenges);
      await visit(320, 670, true, cases);
      await visit(390, 844, false, studio);
      await visit(320, 670, true, transfer);
      await visit(390, 844, false, collection);
      await visit(320, 670, true, alerts);
      await visit(390, 844, false, relay);
      await visit(320, 670, true, film);
      await visit(390, 844, false, journal);
      await visit(320, 670, true, workshop);
      await visit(390, 844, false, workshopTransfer);
      await visit(320, 670, true, city);
      await visit(390, 844, false, dayPlans);
      await visit(320, 670, true, weekPlans);
      await visit(390, 844, false, cityTransfer);
      await visit(320, 670, true, teamMeet);
      await visit(390, 844, false, contracts);
      await visit(320, 670, true, invitations);
      await visit(390, 844, false, outing);
      await visit(390, 844, false, wedding);
      console.log('All introduction campaigns passed');
    }
  }
} finally {
  await browser.close();
}
