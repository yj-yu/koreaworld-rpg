import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const host = 'http://localhost:19346';
const chrome = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(chrome ? { executablePath:chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  for (const english of [false,true]) {
    const page = await browser.newPage({ hasTouch:true, viewport:{ width:320, height:640 } });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror',e => errors.push(e.message));
    let count = 0, release;
    const delay = new Promise(r => { release = r; });
    const path = '/data/country/fishing-survey.json';
    await page.route('**/*',async route => {
      const { origin,pathname } = new URL(route.request().url());
      assert.equal(origin,host);
      if (pathname === '/') return route.fulfill({
        contentType:'text/html',
        body:'<!doctype html><meta charset="utf-8"><script src="/i18n/i18n.js"></script><button id="enter">E</button>',
      });
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(pathname)) return route.abort();
      if (pathname === path) {
        count++;
        if (count === 1) await delay;
        if (count === 2) return route.fulfill({ status:503, body:'' });
      }
      const type = pathname.endsWith('.js') ? 'text/javascript' : pathname.endsWith('.css') ? 'text/css' : 'application/json';
      return route.fulfill({ contentType:type, body:readFileSync(new URL('../public'+pathname,import.meta.url)) });
    });
    await page.goto(host);
    await page.evaluate(async english => {
      if (english) await window.__i18n.enable();
      window.__game = { st:{} };
      window.point = { county:'전남 완도군', active:() => true };
      document.getElementById('enter').onclick = async () => {
        const { openSurvey } = await import('/countryside/harbour/survey.js');
        return openSurvey(window.point);
      };
    },english);
    assert.equal(count,0);
    const start = page.locator('#enter');
    const dialog = page.locator('#fishery-notes[open]');
    const click = (ko,en) => dialog.getByRole('button',{ name:english ? en : ko, exact:true }).tap();
    await Promise.all([page.waitForRequest(host+path),start.tap()]);
    await page.evaluate(() => window.point.close());
    release();
    await dialog.waitFor({ state:'hidden' });
    await start.tap();
    await click('다시 시도','Retry');
    await dialog.locator('article').first().waitFor();
    assert.equal(count,3);
    assert((await dialog.innerText()).includes('1600'));
    assert((await dialog.innerText()).includes(english ? 'Abalone' : '전복'));
    assert.equal(await dialog.locator('a').getAttribute('href'),'https://www.data.go.kr/data/15130109/fileData.do');
    assert(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth + 1));
    await click('기록 비교 퀴즈','Compare the counts');
    const answers = dialog.locator('section button');
    for (let i=1; i<=4; i++) {
      await answers.first().evaluate(b => { window.previous = b; });
      await answers.first().tap();
      await page.evaluate(() => window.previous.click());
      assert((await dialog.locator('section p').last().innerText()).endsWith(' / '+i));
      if (i < 4) await answers.first().tap();
    }
    await answers.first().tap();
    await dialog.locator('article').first().waitFor();
    await click('해안 조사 실습','Coastal survey lab');
    await click('건수와 비율 구별하기','Compare proportions');
    for (let i=1; i<=6; i++) {
      assert.equal(await answers.count(),3);
      assert.ok(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth+1));
      if (english) assert.doesNotMatch(await dialog.locator('section').innerText(),/[가-힣]/);
      await answers.first().tap();
      assert.match(await dialog.locator('section').innerText(),/×/);
      if (i<6) await click('다음 문제','Next question');
    }
    await click('주제 목록','Topics');
    await click('도감으로 돌아가기','Back to notes');
    assert.equal(count,3);
    await page.evaluate(() => { window.__game.st.tpFrom = {}; });
    await answers.first().tap();
    assert(await dialog.locator('article').count() > 0);
    await dialog.locator('.md-header button').tap();
    await page.locator('#fishery-notes').waitFor({ state:'detached' });
    assert.equal(await page.evaluate(() => window.point.close),null);
    assert.deepEqual(errors,[]);
    console.log('Fishing guide touch, stale, retry, source and four questions',english ? 'EN' : 'KO');
    await page.close();
  }
} finally {
  await browser.close();
}
