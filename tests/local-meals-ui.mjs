import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { pageUrl } from '../public/journey/meals/menu.js';

const host = 'http://localhost:19347';
const folder = '/data/local-meals/';
const path = key => folder + pageUrl(key).pathname.split('/').at(-1);
const browser = await chromium.launch(process.env.CHROMIUM_PATH ?
  { executablePath:process.env.CHROMIUM_PATH } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  for (const english of [false,true]) {
    const page = await browser.newPage({ hasTouch:true, viewport:{ width:320, height:640 } });
    page.setDefaultTimeout(5000);
    const errors = [], calls = [];
    page.on('pageerror',err => errors.push(err.message));
    let release, closeRelease;
    const delayed = new Promise(done => { release=done; });
    const waiting = new Promise(done => { closeRelease=done; });
    let games = 0;
    await page.route('**/*',async route => {
      const { origin, pathname } = new URL(route.request().url());
      assert.equal(origin,host);
      if (pathname === '/') return route.fulfill({ contentType:'text/html', body:
        '<!doctype html><meta charset="utf-8"><script src="/i18n/i18n.js"></script><button id="open">Open</button>' });
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(pathname)) return route.abort();
      if (pathname.endsWith('/budget.js')) games++;
      if (pathname.startsWith(folder)) {
        const id = ['jg8','jg11','jg1','gb11'].find(key => path(key) === pathname);
        calls.push(id);
        if (id === 'jg8') await delayed;
        if (id === 'jg11') await waiting;
        if (id === 'jg1' && calls.length === 2) return route.fulfill({ status:503, body:'' });
      }
      const contentType = pathname.endsWith('.js') ? 'text/javascript' :
        pathname.endsWith('.css') ? 'text/css' : 'application/json';
      await route.fulfill({ contentType, body:readFileSync(new URL('../public'+pathname,import.meta.url)) });
    });
    await page.goto(host);
    await page.evaluate(async english => {
      if (english) await window.__i18n.enable();
      window.__game = { st:{ money:4321 } };
      document.querySelector('#open').onclick = async () => {
        const { openMeals } = await import('/journey/meals/view.js');
        openMeals();
      };
    },english);
    const open = page.locator('#open');
    const dialog = page.locator('#county-meals[open]');
    const close = dialog.locator('.md-header button');
    const province = dialog.locator('select').first();
    const district = dialog.locator('select').nth(1);
    const entries = dialog.locator('article');
    const choose = key => Promise.all([
      page.waitForRequest(host+path(key)+pageUrl(key).search),district.selectOption(key),
    ]);
    const label = (ko,en) => dialog.getByRole('button',{ name:english ? en : ko, exact:true });
    const play = label('이 지역 예산 맞추기','Match the local budget');
    const tiles = dialog.locator('.meal-pairs button');
    await open.tap();
    await province.waitFor();
    assert(await district.isDisabled());
    await province.selectOption('jg');
    assert.deepEqual(calls,[]);
    await choose('jg8');
    await choose('jg1');
    await label('다시 시도','Retry').tap();
    await entries.first().waitFor();
    release();
    for (const field of [province, district]) {
      assert(await field.evaluate(el => el.clientWidth >= el.parentElement.clientWidth - 2));
    }
    assert.deepEqual(calls,['jg8','jg1','jg1']);
    assert.equal(await entries.count(),5);
    assert.equal(await district.inputValue(),'jg1');
    await label('다음','Next').tap();
    await label('이전','Previous').tap();
    const search = dialog.locator('input');
    const cap = dialog.locator('select').last();
    await search.fill('팥 죽');
    assert.equal(await entries.count(),1);
    assert.match(await entries.innerText(),/강진칼국수/);
    await cap.selectOption('5000');
    assert.equal(await entries.count(),0);
    await cap.selectOption('7000');
    assert.equal(await entries.count(),1);
    assert.equal(games,0);
    await play.tap();
    await tiles.first().waitFor();
    assert.equal(games,1);
    assert.equal(await tiles.count(),6);
    await label('새 문제','New puzzle').tap();
    await label('한 장 힌트','Hint').tap();
    const selected = dialog.locator('.meal-pairs button[aria-pressed=true]');
    assert.equal(await selected.count(),1);
    const other = await dialog.evaluate(d => {
      const won = el => Number(el.textContent.split('₩').at(-1).replaceAll(',',''));
      const target = won(d.querySelector('.meal-total'));
      const current = won(d.querySelector('button[aria-pressed=true] b'));
      return [...d.querySelectorAll('.meal-pairs button')].findIndex(card =>
        card.getAttribute('aria-pressed') === 'false' && won(card.querySelector('b'))+current === target);
    });
    assert(other >= 0);
    await tiles.nth(other).tap();
    assert.equal(await selected.count(),2);
    assert(await tiles.first().isDisabled());
    assert((await dialog.innerText()).includes(english ? 'Exact match!' : '예산 일치!'));
    assert(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth+1));
    const lunch = label('점심 모임 12문제','Lunch club, 12 puzzles');
    await lunch.tap();
    const stage = dialog.locator('.meal-club');
    const cards = stage.locator('.meal-pairs button');
    await cards.first().waitFor();
    await stage.locator('.md-actions button').first().tap();
    await label('연습으로','To practice').tap();
    await lunch.tap();
    assert.equal(await stage.locator('[aria-pressed=true]').count(),1);
    // Exercise complete orders in-page. Keep the touch actions for
    // opening, leaving, resuming and reviewing so CI stays short.
    const solved = await stage.elementHandle();
    assert.equal(await solved.evaluate(first => {
      const root = first.parentElement;
      let complete = 0;
      for (let i=1; i<=12; ++i) {
        const current = root.firstElementChild;
        if (!current.querySelector('.meal-total').textContent.includes(i+'/12')) break;
        const hint = current.querySelector('.md-actions button');
        const count = i <= 8 ? 2 : 3;
        for (let j=1; j<count; ++j) hint.click();
        if (!hint.disabled || current.querySelectorAll('[aria-pressed=true]').length !== count-1) break;
        for (const card of current.querySelectorAll('.meal-pairs button')) {
          if (card.getAttribute('aria-pressed') === 'true') continue;
          card.click();
          if (card.disabled) break;
          card.click();
        }
        if (!current.querySelector('.meal-pairs button').disabled) break;
        if (current.querySelectorAll('[aria-pressed=true]').length !== count) break;
        if (root.scrollWidth > root.clientWidth+1) break;
        hint.click();
        // Another click queued on the retired tray must have no effect.
        hint.click();
        if (root.querySelector('[aria-pressed=true]')) break;
        complete++;
      }
      return complete;
    }),12);
    await solved.dispose();
    assert((await stage.innerText()).includes('0/12'));
    await stage.locator('button').first().tap();
    assert((await stage.locator('.meal-total').innerText()).includes('1/12'));
    await label('연습으로','To practice').tap();
    assert.equal(await stage.count(),0);
    assert(await tiles.first().isDisabled());
    assert.equal(await selected.count(),2);
    await label('목록으로','Back to list').tap();
    assert.equal(await search.inputValue(),'팥 죽');
    assert.equal(await cap.inputValue(),'7000');
    assert.equal(await tiles.count(),0);
    assert.equal(calls.length,3);
    await choose('jg11');
    await close.tap();
    closeRelease();
    await dialog.waitFor({state:'detached'});
    await open.tap();
    await province.selectOption('gb');
    await choose('gb11');
    await play.tap();
    await tiles.first().waitFor();
    assert.equal(await tiles.count(),4);
    await lunch.tap();
    await page.evaluate(() => { window.__game.st.tpFrom = {}; });
    await cards.first().tap();
    await stage.locator('.md-actions button').first().tap();
    assert.equal(await selected.count(),0);
    assert.equal(await page.evaluate(() => window.__game.st.money),4321);
    await close.tap();
    await dialog.waitFor({state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('District menu touch, retry, stale actions and budgets passed',english ? 'EN' : 'KO');
    await page.close();
  }
} finally {
  await browser.close();
}
