// Run from the repository root after npm ci:
// node design-principle/changes/seoul-coop/smoke.mjs
// Chrome is launched in temporary, independent contexts. No real save
// data or player credentials are read. The fixture fixes the district
// for reproducible tests and does not start the 3D renderer.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { serve } from './fixture.mjs';
import { run, pages } from './scenario.mjs';

const site = await serve(process.cwd());
const browser = await chromium.launch({channel:process.env.UI_BROWSER_CHANNEL});
const key = 'koop.moving-day.v1';
const dialog = '#moving-day';
const byId = id => dialog+' [data-move-id="'+id+'"]';
const lift = action => dialog+' .md-lift [data-action="'+action+'"]';

async function context(width,height,touch=false) {
  const instance = await browser.newContext({
    viewport:{width,height},
    reducedMotion:'reduce',
    deviceScaleFactor:1,
    isMobile:touch,
    hasTouch:touch,
    locale:'ko-KR',
    timezoneId:'Asia/Seoul'
  });
  instance.setDefaultTimeout(12000);
  return instance;
}

async function check(label,fn) {
  const instance = await context(960,720);
  try {
    const page = await instance.newPage();
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await fn(page,instance);
    assert.deepEqual(errors,[],label);
    console.log('ok',label);
  } finally {
    await instance.close();
  }
}

async function enter(page) {
  await page.goto(site.url);
  await page.locator('#q-city-section').selectOption('travel');
  await page.getByRole('button',{name:'조합 수첩 열기'}).waitFor();
}

async function open(page) {
  await page.getByRole('button',{name:'조합 수첩 열기'}).click();
  await page.locator(byId('house0')).waitFor();
  assert.equal(await page.locator(dialog).count(),1);
  assert.equal(await page.locator(dialog).evaluate(d=>d.open),true);
}

async function start(page,level=0) {
  await page.locator(byId('house'+level)).click();
  await page.locator(byId('lift')).click();
  await page.locator(lift('hint')).waitFor();
}

async function saved(page) {
  return page.evaluate(k=>localStorage.getItem(k),key);
}

async function move(page) {
  await page.locator(lift('hint')).click();
  await page.locator(lift('go')).click();
}

async function close(page) {
  await page.keyboard.press('Escape');
  await page.locator(dialog).waitFor({state:'detached'});
}

async function allScreens(width,height,touch,lang) {
  const session = await context(width,height,touch);
  try {
    const page = await session.newPage();
    const seen = new Set();
    process.env.MOVING_LANG = lang;
    await run({
      page,
      side:'after',
      url:site.url,
      capture:async(name,selector)=>{
        assert.ok(!seen.has(name),name);
        seen.add(name);
        assert.ok(await page.locator(selector).first().isVisible(),name);
        if (selector!==dialog) return;
        const reach = await page.locator(dialog).evaluate(d=>{
          const body = d.querySelector('.md-sheet');
          const last = body.querySelector('button:last-of-type');
          return {
            nativeModal:d.matches(':modal'),
            fits:d.scrollWidth<=d.clientWidth+1,
            focused:d.contains(document.activeElement) || document.activeElement===document.body,
            scrollable:body.scrollHeight<=body.clientHeight || getComputedStyle(body).overflowY==='auto',
            hasButtons:Boolean(last)
          };
        });
        assert.ok(reach.nativeModal && reach.fits && reach.scrollable,name);
      }
    });
    assert.deepEqual(seen,new Set(pages.map(name=>name+'-'+lang)));
    const journal = JSON.parse(await saved(page));
    assert.equal(journal.byId.flour.visited,true);
    assert.deepEqual(Object.keys(journal.byId.flour.results),
      ['lift','truck','route','repair','home','meal']);
    assert.equal(Object.keys(journal.byId.table.results).length,0);
    console.log('ok',width,height,lang,seen.size,'views');
  } finally {
    await session.close();
  }
}

try {
  await check('lazy imports and single modal',async page=>{
    const paths = [];
    page.on('request',r=>{
      const path = new URL(r.url()).pathname;
      if (path.includes('/moving-day/')) paths.push(path);
    });
    await enter(page);
    assert.deepEqual(paths,[]);
    await open(page);
    assert.ok(paths.some(p=>p.endsWith('/moving-day/index.js')));
    assert.ok(!paths.some(p=>p.endsWith('/lift/index.js')));
    await start(page);
    assert.ok(paths.some(p=>p.endsWith('/lift/index.js')));
    assert.ok(!paths.some(p=>p.endsWith('/garden/index.js')));
    await close(page);
    assert.equal(await page.locator(dialog).count(),0);
    await open(page);
    const sheets = await page.locator('link[href*="/moving-day/"]').evaluateAll(
      links=>links.map(link=>link.href));
    assert.equal(new Set(sheets).size,sheets.length);
    await close(page);
  });

  await check('close while a chapter is loading',async page=>{
    let release;
    const gate = new Promise(resolve=>{release=resolve;});
    let started;
    const loading = new Promise(resolve=>{started=resolve;});
    await page.route('**/moving-day/lift/index.js',async route=>{
      started();
      await gate;
      await route.continue();
    });
    await enter(page);
    await open(page);
    await page.locator(byId('house0')).click();
    await page.locator(byId('lift')).click();
    await loading;
    await close(page);
    const downloaded = page.waitForResponse(r=>r.url().endsWith('/lift/index.js'));
    release();
    await downloaded;
    await open(page);
    assert.equal(await page.locator('.md-lift').count(),0);
    assert.equal(await saved(page),null);
    await start(page);
    await close(page);
  });

  await check('failed stylesheet can retry in place',async page=>{
    await page.route('**/moving-day/lift/style.css',route=>route.abort(),{times:1});
    await enter(page);
    await open(page);
    await page.locator(byId('house0')).click();
    await page.locator(byId('lift')).click();
    await page.locator(byId('retry')).click();
    await page.locator(lift('hint')).waitFor();
    await move(page);
    assert.ok(await saved(page));
  });

  await check('reload then resume with the original move history',async page=>{
    await enter(page);
    await open(page);
    await start(page);
    await move(page);
    const first = await saved(page);
    assert.ok(JSON.parse(first).byId.flour.drafts.lift);
    await enter(page);
    await open(page);
    await page.locator(byId('records')).click();
    await page.locator(byId('ongoing')).click();
    await page.locator(byId('draft-0-lift')).click();
    await page.locator(lift('hint')).waitFor();
    assert.equal(await saved(page),first);
    await move(page);
    assert.notEqual(await saved(page),first);
  });

  await check('future version remains untouched',async page=>{
    const future = JSON.stringify({version:999,notes:['keep me']});
    await enter(page);
    await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,future]);
    await open(page);
    await page.locator('.md-warning').waitFor();
    await start(page);
    await move(page);
    assert.equal(await saved(page),future);
    await close(page);
    await open(page);
    await page.locator('.md-warning').waitFor();
    assert.equal(await saved(page),future);
  });

  await check('stale tab reports conflict without replacing the newer save',async(page,instance)=>{
    const other = await instance.newPage();
    await Promise.all([enter(page),enter(other)]);
    await Promise.all([open(page),open(other)]);
    await start(page);
    await start(other,1);
    await move(page);
    const newest = await saved(page);
    await move(other);
    await other.locator('.md-warning').waitFor();
    assert.equal(await saved(other),newest);
    assert.equal(await saved(page),newest);
  });

  await check('keyboard exit restores a usable quest panel',async page=>{
    await enter(page);
    const trigger = page.getByRole('button',{name:'조합 수첩 열기'});
    await trigger.focus();
    await page.keyboard.press('Enter');
    await page.locator(byId('house0')).waitFor();
    await page.keyboard.press('Tab');
    assert.ok(await page.locator(dialog).evaluate(d=>d.contains(document.activeElement)));
    await close(page);
    assert.ok(await trigger.evaluate(node=>document.activeElement===node));
  });

  await check('return a stranded pickup and reopen the locked route',async page=>{
    const postKey = 'koop.moving-day.post.v1';
    await enter(page);
    await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({
      version:1,log:[{kind:'take',id:'flour',code:'11440'}]
    })),postKey);
    await open(page);
    await page.locator(byId('house0')).click();
    await page.locator(byId('mail')).click();
    assert.equal(await page.locator(byId('handover')).count(),0);
    await page.locator(byId('leave')).click();
    await page.locator(byId('move')).waitFor();
    await enter(page);
    await open(page);
    await page.locator(byId('house0')).click();
    await page.locator(byId('mail')).click();
    await page.locator(byId('move')).waitFor();
    assert.equal(await page.locator(byId('leave')).count(),0);
    assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).log,postKey),[]);
  });

  await check('a first workshop opens mail independently after reload',async page=>{
    const press = id=>page.locator(byId(id)).click();
    await enter(page);
    await open(page);
    await press('house0');
    await press('visit');
    await press('crane');
    await page.locator('[data-crane=plan]').click();
    const finish = page.locator('[data-crane=finish]');
    for (let i=0;i<80 && !await finish.isVisible();i++) {
      await page.locator('[data-crane=step]').click();
    }
    await finish.click();
    await close(page);
    await enter(page);
    await open(page);
    await press('house0');
    await press('visit');
    await press('letter');
    await press('handover');
    await press('bag');
    await press('itinerary');
    await page.locator(byId('trip-flour')).waitFor();
    assert.deepEqual(Object.keys(JSON.parse(await saved(page)).byId.flour.results),['crane']);
  });

  for (const [width,height,touch,lang] of [
    [1280,720,false,'ko'],
    [320,700,true,'en'],
    [844,390,true,'ko']
  ]) await allScreens(width,height,touch,lang);
} finally {
  await browser.close();
  site.close();
}
