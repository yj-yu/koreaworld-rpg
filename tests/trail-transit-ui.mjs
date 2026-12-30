// Real section overlay with a local trail survey. Do not start recording.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const executablePath = process.env.RURAL_CHROME || process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
const origin = 'http://localhost:19251';

async function run(en, legacy = false) {
  const page = await browser.newPage({ viewport:{width:320,height:640},hasTouch:true });
  const errors = [], requests = [];
  let reads = 0, release;
  const gate = new Promise(resolve=>{release=resolve;});
  page.setDefaultTimeout(6500);
  page.on('pageerror', e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const url = new URL(route.request().url());
    const p = url.pathname;
    if (url.origin !== origin) return route.abort();
    requests.push(p);
    if (p === '/') return route.fulfill({ contentType:'text/html',
      body:'<!doctype html><meta charset="utf-8"><main style="width:270px"></main><script src="/i18n/i18n.js"></script>' });
    if (!/^\/[\w/-]+\.(?:js|json)$/.test(p)) return route.abort();
    if (p === '/data/trail-transit/0.json') {
      reads++;
      if (reads === 1) return route.fulfill({status:503,body:''});
      if (reads === 3) await gate;
    }
    const body = await readFile(new URL('../public'+p,import.meta.url));
    return route.fulfill({contentType:p.endsWith('json')?'application/json':'text/javascript',body});
  });
  await page.goto(origin);
  await page.evaluate(async ({english, legacy})=>{
    if (legacy) {
      delete AbortSignal.prototype.throwIfAborted;
      delete AbortSignal.prototype.reason;
    }
    if (english) await window.__i18n.enable();
    const { catalog,survey } = await import('/journey/trails/fetch.js');
    const { detail } = await import('/journey/trails/detail.js');
    const row = (await catalog()).find(r=>r.key==='3793206-1-1');
    const line = await survey(row);
    const ctx = {
      game:{}, current:()=>true, active:()=>'walk', position:()=>null,
      t:key=>window.__i18n.tr(key),
      navigate(lat,lon,name) { window.destination = {lat,lon,name}; return true; }
    };
    const root = document.querySelector('main');
    window.list = async () => {
      const { mount } = await import('/journey/trails/index.js');
      window.releaseList = mount(root,ctx);
    };
    window.releaseView = detail(root,ctx,line,()=>{},[row]);
  },{english:en, legacy});
  const btn = (ko,eng) => page.getByRole('button',{name:en?eng:ko,exact:true});
  const open = btn('구간 양끝 버스 찾기','Find buses at the trail ends');
  const close = btn('버스 안내 접기','Hide bus details');
  const fields = page.locator('select');
  assert.ok(!requests.some(p=>p.includes('/trail-transit/')));
  await open.tap();
  await btn('다시 시도','Retry').tap();
  await fields.first().waitFor();
  assert.equal(await fields.count(),2);
  const direction = page.getByRole('button',{name:en?/^Directions to stop/:/^정류장 길 안내/});
  assert.equal(await direction.count(),3);
  await fields.first().selectOption('1');
  assert.equal(await direction.count(),0);
  await fields.first().selectOption('0');
  await fields.last().selectOption('4');
  assert.equal(reads,2);
  await direction.first().tap();
  const dest = await page.evaluate(()=>window.destination);
  assert.ok(Math.abs((dest.lon-126.978)*88237.38064104556+41534.7)<0.01);
  assert.ok(Math.abs((37.5665-dest.lat)*110950-479097.2)<0.01);
  if (en) assert.doesNotMatch(dest.name,/[가-힣]/);
  assert.ok(await fields.first().evaluate(el=>el.parentElement.scrollWidth<=el.parentElement.clientWidth+1));
  await close.tap();
  assert.equal(await fields.count(),0);
  await Promise.all([page.waitForRequest(origin+'/data/trail-transit/0.json'),open.tap()]);
  await page.evaluate(()=>window.releaseView());
  release();
  await page.waitForLoadState('networkidle');
  assert.equal(await fields.count(),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('seoulworld-rpg.journey.trails.v1.walk')),null);
  // Filter the catalogue with the tiny key list alone, even when the
  // previous detail view was closed with an outstanding request.
  await page.evaluate(()=>window.list());
  await fields.first().selectOption('transit');
  await page.locator('main [aria-live="polite"]').filter({hasText:/79/}).first().waitFor();
  assert.equal(reads,3);
  await fields.first().selectOption('all');
  await page.locator('main [aria-live="polite"]').filter({hasText:/308/}).first().waitFor();
  await page.evaluate(()=>window.releaseList());
  assert.deepEqual(errors,[]);
  await page.close();
}

try {
  for (const en of [false,true]) await run(en);
  await run(false, true);
} finally { await browser.close(); }
