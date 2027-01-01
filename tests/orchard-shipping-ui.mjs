import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const chrome = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(chrome ? { executablePath:chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  for (const en of [false,true]) for (const mobile of [false,true]) {
    const page = await browser.newPage({
      viewport:mobile?{width:360,height:740}:{width:1280,height:800},hasTouch:mobile,
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    let orchardLoads = 0;
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      const path = new URL(route.request().url()).pathname;
      if (path === '/') return route.fulfill({contentType:'text/html',
        body:'<!doctype html><meta charset="utf-8"><script src="/i18n/i18n.js"></script>'});
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(path)) return route.abort();
      if (path.includes('/orchard/')) orchardLoads++;
      const contentType = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'application/json';
      return route.fulfill({contentType,body:readFileSync('public'+path)});
    });
    await page.goto('http://localhost:19306');
    await page.evaluate(async en=>{
      Date.now=()=>Date.UTC(2027,0,1,3);
      if (en) await window.__i18n.enable();
      window.__god = { s:{},sv(){} };
      window.__game = { npc:{ life:{ n:{ uuid:'one' } } } };
      const {openMarketDirectory} = await import('/journey/market-directory.js');
      await openMarketDirectory({position:{x:0,z:0},toXZ:(lat,lon)=>[(lon-126.978)*88237,(37.5665-lat)*110950]});
    },en);
    assert.equal(orchardLoads,0);
    const dialog = page.locator('#fruit-market[open]');
    const press = field=>mobile ? field.tap() : field.click();
    const select = (ko,english)=>press(dialog.getByRole('button',{name:en?english:ko,exact:true}));
    const enter = ()=>press(page.locator('#market-directory article .md-switch').first());
    const fits = async()=>{
      await dialog.waitFor();
      assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
      if (en) assert.doesNotMatch(await dialog.innerText(),/[가-힣]/);
    };
    await enter();
    await fits();
    assert.ok(orchardLoads>0);
    assert.equal(await dialog.locator('article').count(),6);
    await press(dialog.locator('article button').first());
    await press(dialog.locator('article button').first());
    await select('직전 선택 취소','Undo last choice');
    await select('닫기','Close');
    await dialog.waitFor({state:'hidden'});
    await enter();
    await select('출하 연습 이어서 하기','Resume shipping');
    for (let year=0;year<3;year++) {
      for (let stage=0;stage<4;stage++) {
        await fits();
        await press(dialog.locator('article button').first());
      }
      await fits();
      const fields = dialog.locator('select');
      const days = await fields.first().locator('option').evaluateAll(list=>list.map(o=>Number(o.value)));
      const first = await fields.nth(1).locator('option').first().getAttribute('value');
      await fields.first().selectOption(String(days.find(day=>day>=Number(first)+6)));
      await select('포장대로 이동','Go to packing');
      if (!year) {
        await select('이대로 출하','Ship fruit');
        await fits();
        await select('다시 포장하기','Repack');
      }
      await select('배분 제안','Suggest split');
      await fits();
      await select('이대로 출하','Ship fruit');
      await fits();
      if (year===0) await select('공동 작업반','Shared crew');
      if (year===1) await select('완충 포장재','Cushioned liners');
    }
    assert.match(await dialog.innerText(),/Three successful harvests|세 해 연속 출하 성공/);
    assert.ok(await page.evaluate(()=>window.__god.s.visit.fruitMarket.ranks.apple>0));
    await select('과수원 목록','Orchards');
    await page.evaluate(()=>{window.__game.npc.life.n.uuid='two';});
    await press(dialog.locator('article button').first());
    await dialog.waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>Object.keys(window.__god.s.visit.fruitMarket.runs).length),0);
    await enter();
    await fits();
    await page.evaluate(()=>document.getElementById('market-directory').close());
    await dialog.waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log('Orchard practice: EN/KO, touch, desktop, replay, three years, actor and parent close');
} finally {
  await browser.close();
}
