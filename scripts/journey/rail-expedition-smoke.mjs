// Exercise the real dictionary and saved checkpoints without booting the world.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const root = new URL('../../public/', import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://local.test') return route.abort();
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body:
      '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body></html>' });
    return route.fulfill({ path: fileURLToPath(new URL('.' + url.pathname, root)) });
  });
  await page.goto('https://local.test/');
  await page.addScriptTag({ url: '/i18n/i18n.js' });
  const result = await page.evaluate(async () => {
    const { createRailCore } = await import('/journey/rail-core.js');
    const { RAIL_DATA } = await import('/journey/rail-data.js');
    const { openRailLedger } = await import('/journey/rail-ledger.js');
    const { unpackLedger } = await import('/journey/rail-ledger-core.js');
    const { expeditions } = await import('/journey/rail-expedition-routes.js');
    const { question } = await import('/journey/rail-expedition-quiz.js');
    const { progress } = await import('/journey/rail-expedition-state.js');
    const rail = createRailCore(RAIL_DATA, (a, b) => [(b - 126.978) * 88237.38, (37.5665 - a) * 110950], {});
    const profiles = unpackLedger(await (await fetch('/journey/rail-ledger.json')).json(), rail);
    const routes = expeditions(rail, profiles);
    const position = {};
    const lang = window.__i18n;
    const save = () => JSON.stringify(localStorage);
    let solved = 0;
    for (const [r, route] of routes.entries()) {
      for (const [i, station] of route.stops.entries()) {
        const check = (ok, message) => { if (!ok) throw Error(route.id + '/' + i + ' ' + message); };
        Object.assign(position, { x: station.x, z: station.z });
        await openRailLedger({ position }, { rail });
        const dialog = document.querySelector('#rail-ledger');
        await Promise.all([...dialog.querySelectorAll('link')].map(link => link.sheet || new Promise(resolve => {
          link.onload = resolve;
        })));
        await dialog.querySelector('.expedition-open').onclick();
        if (!i) {
          if (r) dialog.querySelector('.expedition-header button').click();
          dialog.querySelectorAll('article button')[r].click();
        }
        const panel = dialog.querySelector('article');
        const answers = [...panel.querySelectorAll('button')].slice(1, 4);
        const ko = question(route, i, profiles, false), en = question(route, i, profiles, true);
        const wrong = answers[(ko.answer + 1) % 3];
        wrong.click();
        const saved = save(), original = panel.innerText;
        await lang.enable();
        const button = dialog.querySelector('.expedition-header button');
        check(button.scrollWidth <= button.clientWidth && button.offsetHeight >= 44, 'Journeys overflow');
        check(lang.tr('하차') === 'Stop', 'shared translation');
        check(ko.answer === en.answer && wrong.disabled && save() === saved, 'attempt changed');
        check(answers.every((el, j) => el.isConnected && el.textContent.replace(/ people$/, '') === en.choices[j]),
          answers.map(el => el.textContent).join(', '));
        if (en.prompt.startsWith('How many')) check(panel.querySelector('strong').textContent === en.prompt, panel.innerText);
        check(panel.querySelector('[role=status]').textContent.length > 0, 'missing feedback');
        lang.disable();
        check(panel.innerText === original && wrong.disabled && save() === saved, 'round trip');
        await lang.enable();
        answers[en.answer].click();
        await Promise.resolve();
        const completed = save();
        check(progress(localStorage, route).completed === i + 1, 'answer lost');
        lang.disable();
        check(panel.textContent.includes(ko.explanation) && save() === completed, 'result changed');
        dialog.close();
        solved++;
      }
    }
    return [solved, routes.filter(route => progress(localStorage, route).badge).length];
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(result, [51, 9]);
  console.log('KO/EN round trips, attempts, answers, checkpoints and badges', result);
} finally { await browser.close(); }
