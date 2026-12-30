#!/usr/bin/env node
// node scripts/regional-access/browser.mjs [--public public] [--lang ko|en]
// Offline mobile Chromium. No real game saves or network services are used.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { mobile, publicAssets } from '../regional-pass/browser-harness.mjs';
import { preview, active, empty, gangwon } from './browser-route.mjs';

const {values} = parseArgs({options:{
  public:{type:'string',default:'public'},
  lang:{type:'string'},
}});
if (values.lang && !['ko','en'].includes(values.lang)) throw Error('Expected --lang ko or --lang en');
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE || 'playwright');
const browser = await chromium.launch({args:['--enable-precise-memory-info']});
const read = publicAssets(resolve(values.public));
const prefix = '/journey/regional-pass/access/';


// A four-stop heritage trip uses the district map only on demand.
async function heritage(ui) {
  const {open, section, saved, dialog, access, net, select, cards, layout, back, btn, tr} = ui;
  const index = prefix + 'journeys/index.json';
  const before = await saved();
  await open();
  await section('tourism');
  await dialog.locator('[data-route="tourism-buyeo"]').tap();
  await access.waitFor();
  assert.equal(net.count(index),0);
  net.once(index,()=>({status:503,body:'offline'}));
  await access.tap();
  await btn(tr('다시 시도','Retry')).tap();
  await select.waitFor();
  assert.equal(await select.locator('option').count(),5);
  await select.selectOption('3');
  await cards.first().waitFor();
  await layout();
  await back.tap();
  await access.waitFor();
  assert.deepEqual(await saved(),before);
  await btn(tr('지도에 표시하고 출발','Start on map')).tap();
  await ui.closed();
  await ui.page.evaluate(()=>passTest.visit());
  const checkpoint = await saved();
  assert.equal(checkpoint.passTrip.index,1);
  await open();
  await access.tap();
  await select.waitFor();
  assert.equal(await select.inputValue(),'1');
  await select.selectOption('-1');
  await cards.first().tap();
  await btn(tr('시설 위치 표시','Mark facility')).tap();
  await ui.closed();
  assert.deepEqual(await saved(),checkpoint);
}

async function test(language,width) {
  const ui = await mobile(browser,read,language,width);
  const {net,heap,dialog,tr,btn,page} = ui;
  const requests = ()=>net.requests.filter(path=>path.startsWith(prefix));
  const pack = JSON.parse(await read(gangwon));
  const access = btn(tr('코스 주변 시설','Facilities along route'));
  const select = dialog.getByRole('combobox',{name:tr('경유지 선택','Choose stop')});
  const cards = dialog.locator('[data-facility]');
  const back = btn(tr('‹ 돌아가기','‹ Back'));
  // Official names in the source language are expected in both locales.
  // Verify translated controls by accessible name, and measure the layout
  // including long official names instead of suppressing the English case.
  async function layout() {
    const sizes = await dialog.evaluate(d=>({
      width:d.scrollWidth-d.clientWidth,
      outer:document.documentElement.scrollWidth-innerWidth,
      shortest:Math.min(...Array.from(d.querySelectorAll('button,select'),el=>el.getBoundingClientRect().height)),
    }));
    assert.ok(sizes.shortest>=44,'short tap target');
    assert.ok(sizes.width<=1 && sizes.outer<=1,'horizontal scrolling');
  }
  const helpers = {...ui,access,select,cards,back,layout,pack};
  try {
    await preview(helpers);
    const idleRequests = requests().length;
    assert.equal(idleRequests,0,'facility module requested before tapping Facilities');
    const before = await heap(true);
    await page.evaluate(()=>{
      document.addEventListener('click',()=>{
        const start = performance.now();
        const observer = new MutationObserver(()=>{
          if (!document.querySelector('[data-facility]')) return;
          observer.disconnect();
          requestAnimationFrame(()=>{window.firstResultsMs = performance.now()-start;});
        });
        observer.observe(document.querySelector('dialog'),{childList:true,subtree:true});
      },{once:true,capture:true});
    });
    await access.tap();
    await cards.first().waitFor();
    await page.waitForFunction(()=>Number.isFinite(window.firstResultsMs));
    const firstResultsMs = Math.round(await page.evaluate(()=>window.firstResultsMs));
    const openHeapDelta = (await heap(true))-before;
    const loadedBytes = (await Promise.all(requests().map(read))).reduce((sum,b)=>sum+b.length,0);
    assert.equal(net.count(gangwon),1);
    assert.equal(await select.inputValue(),'0');
    await layout();
    await select.selectOption('-1');
    const kinds = await cards.evaluateAll(nodes=>nodes.map(el=>el.dataset.facility));
    assert.ok(kinds.length<=4);
    assert.equal(kinds.length,new Set(kinds).size,'route summary should keep only one entry per type');
    for (const label of await cards.allTextContents()) {
      assert.match(label,/\d\u00a0k?m$/,'distance and unit should wrap together');
    }
    await layout();
    await dialog.locator('[data-facility="info"]').tap();
    assert.match(await dialog.innerText(),tr(/공공데이터 기준일/,/Public data dates/));
    assert.match(await dialog.textContent(),/\d\u00a0k?m/);
    await layout();
    await btn(tr('‹ 시설 목록','‹ Facilities')).tap();
    assert.equal(await select.inputValue(),'-1');
    assert.equal(net.count(gangwon),1,'changing checkpoint or returning to list should not refetch');
    await back.tap();
    await access.waitFor();
    assert.equal((await ui.saved()).passTrip,undefined);
    await active(helpers);
    await empty(helpers);
    assert.deepEqual([...new Set(requests().filter(p=>p.endsWith('.json')))], [gangwon]);
    await heritage(helpers);
    net.verify();
    console.log(JSON.stringify({language,width,idleRequests,loadedBytes,firstResultsMs,openHeapDelta}));
  } catch (error) {
    console.error(net.errors,await dialog.allInnerTexts());
    throw error;
  } finally {
    await ui.context.close();
  }
}

// A cold sheet must not serialize loading the district pack. Use a separate
// context so this artificial network pause cannot skew the timings above.
async function parallelLoad() {
  const ui = await mobile(browser,read,'ko',320);
  const gate = ui.net.pause(prefix+'sheet.js');
  try {
    const access = ui.btn('코스 주변 시설');
    await preview({...ui,access});
    await Promise.all([
      ui.page.waitForRequest('**'+gangwon,{timeout:5000}),
      access.tap()
    ]);
    assert.equal(await ui.dialog.locator('[data-facility]').count(),0);
    gate.release();
    await ui.dialog.locator('[data-facility]').first().waitFor();
    assert.equal(ui.net.count(gangwon),1);
    ui.net.verify();
  } finally {
    gate.release();
    await ui.context.close();
  }
}

try {
  console.log('Playwright Chromium',browser.version());
  for (const [language,width] of [['ko',320],['en',390]]) {
    if (!values.lang || values.lang===language) await test(language,width);
  }
  if (values.lang!=='en') await parallelLoad();
} finally {
  await browser.close();
}
