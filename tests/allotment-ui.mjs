import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync('public/data/country/yard-records.json'));
const [x,z] = data.rows[1];
const chrome = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(chrome ? { executablePath:chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  for (const en of [false,true]) for (const mobile of [false,true]) {
    const page = await browser.newPage({
      viewport:mobile ? {width:360,height:740} : {width:1280,height:800}, hasTouch:mobile,
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const path = new URL(route.request().url()).pathname;
      if (path === '/') return route.fulfill({contentType:'text/html',
        body:'<!doctype html><meta charset="utf-8"><script src="/i18n/i18n.js"></script>'});
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(path)) return route.abort();
      const contentType = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'application/json';
      return route.fulfill({contentType,body:readFileSync('public'+path)});
    });
    await page.goto('http://localhost:19306');
    await page.evaluate(async ({x,z,en})=>{
      if (en) await window.__i18n.enable();
      window.__god = { s:{},sv(){} };
      window.visit = new AbortController();
      const {openYard} = await import('/countryside/town/yard-guide.js');
      await openYard({active:()=>true,signal:window.visit.signal,place:{x,z},map:{},release:()=>{}});
    },{x,z,en});
    const dialog = page.locator('#allotment-year[open]');
    const press = (ko,english) => {
      const b = page.getByRole('button',{name:en?english:ko,exact:true}).last();
      return mobile ? b.tap() : b.click();
    };
    const fits = async locator => {
      await locator.waitFor();
      assert.ok(await locator.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
      if (en) assert.doesNotMatch(await locator.innerText(),/[가-힣]/);
    };
    await page.evaluate(()=>document.fonts.ready);
    await fits(page.locator('#yard-guide'));
    const enter = () => press('두 이랑 텃밭','Two garden beds');
    await enter();
    await fits(dialog);
    assert.equal(await dialog.locator('article').count(),12);
    await press('밭으로 가기 / 감자밭 물 당번','Go to the plot / Watering the potatoes');
    const fields = dialog.locator('select');
    await fields.nth(0).selectOption('drain');
    await fields.nth(1).selectOption('mulch');
    assert.ok(await dialog.locator('.md-actions button').first().isDisabled());
    await fields.nth(0).selectOption('wait');
    await fields.nth(1).selectOption('wait');
    const finish = () => press('작업 마치기','Finish work');
    await finish();
    await fits(dialog);
    await press('한 차례 되돌리기','Undo one turn');
    await finish();
    await press('닫기','Close');
    await dialog.waitFor({state:'hidden'});
    await enter();
    await press('이어서 가꾸기','Resume gardening');
    for (const i of [0,1]) await fields.nth(i).selectOption('water');
    await finish();
    await finish();
    await press('작업하고 수확','Work and harvest');
    await fits(dialog);
    assert.match(await dialog.innerText(),/약속한 수확|delivered the harvest/);
    assert.equal(await page.evaluate(()=>window.__god.s.visit.uses.allotment.best.first),1213);
    await press('다음 부탁','Next request');
    await press('부탁 목록','Requests');
    await press('밭으로 가기 / 수확 잔치','Go to the plot / Harvest feast');
    await press('새로 시작','Start over');
    await fits(dialog);
    await page.evaluate(()=>window.visit.abort());
    await page.locator('dialog').first().waitFor({ state:'detached' });
    assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log('Allotment guide: EN/KO, desktop/touch, stock limits, undo, resume, harvest, restart, departure');
} finally {
  await browser.close();
}
