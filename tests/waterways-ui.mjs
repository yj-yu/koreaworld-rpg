import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const host = 'http://localhost:19442';
const browser = await chromium.launch(process.env.CHROMIUM_PATH ?
  { executablePath:process.env.CHROMIUM_PATH } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
const folder = '/data/irrigation/';
try {
  for (const english of [false,true]) {
    const page = await browser.newPage({ hasTouch:true, viewport:{ width:320, height:640 } });
    page.setDefaultTimeout(5000);
    const errors = [], reads = [];
    page.on('pageerror',e => errors.push(e.message));
    let release, releaseClose;
    const wait = new Promise(resolve => { release=resolve; });
    const closing = new Promise(resolve => { releaseClose=resolve; });
    let puzzles = 0;
    await page.route('**/*',async route => {
      const { origin, pathname } = new URL(route.request().url());
      assert.equal(origin,host);
      if (pathname === '/') return route.fulfill({ contentType:'text/html', body:
        '<!doctype html><meta charset="utf-8"><script src="/i18n/i18n.js"></script><button id="show">Open</button>' });
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(pathname)) return route.abort();
      if (pathname.endsWith('/puzzle.js')) puzzles++;
      if (pathname.startsWith(folder)) {
        const key = pathname.slice(folder.length,-5);
        reads.push(key);
        if (key === 'gb') await wait;
        if (key === 'us') await closing;
        if (key === 'jn' && reads.length===2) return route.fulfill({ status:503, body:'' });
      }
      const contentType = pathname.endsWith('.js') ? 'text/javascript' :
        pathname.endsWith('.css') ? 'text/css' : 'application/json';
      await route.fulfill({ contentType, body:readFileSync(new URL('../public'+pathname,import.meta.url)) });
    });
    await page.goto(host);
    await page.evaluate(async english => {
      if (english) await window.__i18n.enable();
      window.__game = { st:{} };
      document.getElementById('show').onclick = async () => {
        const { openWaterways } = await import('/journey/waterways/view.js');
        openWaterways();
      };
    },english);
    const show = page.locator('#show');
    const dialog = page.locator('#county-waterways[open]');
    const close = dialog.locator('.md-header button');
    const region = dialog.locator('select').first();
    const cards = dialog.locator('article');
    const play = dialog.locator('.cw-open');
    const cells = dialog.locator('.cw-tile');
    const label = (ko,en) => dialog.getByRole('button',{name:english ? en : ko,exact:true});
    const choose = key => Promise.all([
      page.waitForRequest(host+folder+key+'.json'),
      region.selectOption(key),
    ]);
    await show.tap();
    await region.waitFor();
    assert.deepEqual(reads,[]);
    await choose('gb');
    await choose('jn');
    await label('다시 시도','Retry').tap();
    await cards.waitFor();
    release();
    assert.deepEqual(reads,['gb','jn','jn']);
    assert.equal(await region.inputValue(),'jn');
    assert((await cards.innerText()).includes('748,000'));
    assert.equal(await dialog.locator('select').nth(1).locator('option').count(),21);
    assert.equal(puzzles,0);
    await dialog.locator('select').nth(1).selectOption('1');
    const site = dialog.locator('select').last();
    await site.selectOption('1');
    await play.tap();
    await cells.first().waitFor();
    assert.equal(puzzles,1);
    assert.equal(await cells.count(),16);
    assert(await cells.first().isDisabled());
    const tile = dialog.locator('.cw-tile:enabled').first();
    const start = await tile.getAttribute('aria-label');
    await tile.tap();
    assert.notEqual(await tile.getAttribute('aria-label'),start);
    await label('처음부터','Restart').tap();
    assert.equal(await tile.getAttribute('aria-label'),start);
    const hint = label('한 칸 맞추기','Fix one tile');
    for (let i=0; i<15 && await hint.isEnabled(); i++) await hint.tap();
    assert(await hint.isDisabled());
    assert.equal(await dialog.locator('.cw-tile[data-wet=true]').count(),16);
    assert(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth+1));
    if (english) assert(!/[가-힣]/.test(await dialog.innerText()));
    await label('자료로 돌아가기','Back to records').tap();
    assert.equal(await cells.count(),0);
    assert.equal(await site.inputValue(),'1');
    assert.equal(reads.length,3);
    await choose('us');
    await close.tap();
    releaseClose();
    await dialog.waitFor({state:'detached'});
    await show.tap();
    await choose('sj');
    await cards.waitFor();
    assert.equal(await site.locator('option').count(),1);
    await page.evaluate(() => { window.__game.st.tpFrom = {}; });
    await play.tap();
    assert.equal(await cells.count(),0);
    await close.tap();
    await dialog.waitFor({state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('Waterways touch, abort, retry, stale actions, solve and reset passed',english ? 'EN':'KO');
    await page.close();
  }
} finally {
  await browser.close();
}
