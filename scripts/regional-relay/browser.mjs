#!/usr/bin/env node
// node scripts/regional-relay/browser.mjs [--public public] [--lang ko|en]
// Chromium emulation, offline assets, disposable localStorage. Timings are
// diagnostics rather than a proxy for a particular handset or cell network.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { mobile, publicAssets } from '../regional-pass/browser-harness.mjs';
import { pathToFileURL } from 'node:url';
import { browse, resume, replay, provinces } from './browser-journey.mjs';

const {values} = parseArgs({ options:{
  public:{type:'string',default:'public'},
  lang:{type:'string'},
}});
if (values.lang && !['ko','en'].includes(values.lang)) throw Error('Expected --lang ko or --lang en');
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE || 'playwright');
const assets = publicAssets(resolve(values.public));
const read = path => assets(path).catch(error=>{
  console.error('Missing browser asset',path);
  throw error;
});
const browser = await chromium.launch({args:['--enable-precise-memory-info']});
const prefix = '/journey/regional-pass/relay/';
const pack = prefix+'packs/';
const directory = pathToFileURL(resolve(values.public,'.'+prefix+'directory.js'));
const {REGIONS} = await import(directory.href);

async function test(lang,width) {
  const ui = await mobile(browser,read,lang,width);
  const {net,page,btn,tr,heap} = ui;
  const packs = () => net.requests.filter(path=>path.startsWith(pack));
  const bytes = async paths => (await Promise.all(paths.map(read))).reduce((n,b)=>n+b.length,0);
  const desk = btn(tr('마을 우편 배달','Village mail'));
  const gangwon = btn(tr(/^강원\s*-\s*\d+/,/^Gangwon\s*-\s*\d+/));
  const rows = ui.dialog.locator('[data-mail]');
  try {
    await ui.open();
    await desk.waitFor();
    assert.deepEqual(net.requests.filter(p=>p.startsWith(prefix)),[], 'idle or ordinary pass request');
    const ordinary = await heap(true);
    // Track from the touch click through the first animation frame with the
    // requested controls. Excludes Playwright actionability and auto-scroll.
    async function openTime(trigger,selector) {
      await page.evaluate(selector=>{
        window.mailFrame = new Promise(resolve=>{
          document.addEventListener('click',()=>{
            const start = performance.now();
            const observer = new MutationObserver(()=>{
              if (!document.querySelector(selector)) return;
              observer.disconnect();
              requestAnimationFrame(()=>resolve(Math.round(performance.now()-start)));
            });
            observer.observe(document.querySelector('dialog[open]'),{childList:true,subtree:true});
          },{once:true,capture:true});
        });
      },selector);
      await trigger.tap();
      await page.locator(selector).first().waitFor();
      return page.evaluate(()=>window.mailFrame);
    }
    const deskMs = await openTime(desk,'input[type=search]');
    const deskBytes = await bytes(net.requests.filter(p=>p.startsWith(prefix)));
    assert.ok(deskBytes>0);
    assert.deepEqual(packs(),[]);
    await ui.layout();
    const provinceMs = await openTime(gangwon,'[data-mail]');
    assert.equal(await rows.count(),6);
    const gw = pack+'gw.json';
    assert.deepEqual(packs(),[gw]);
    const packBytes = await bytes(packs());
    const openHeap = await heap(true);
    const back = btn(tr('‹ 마을 우편 배달','‹ Village mail'));
    await back.tap();
    const jeju = btn(tr(/^제주\s*-\s*\d+/,/^Jeju\s*-\s*\d+/));
    const gate = net.pause(pack+'jj.json');
    await page.evaluate(()=>{
      window.mailAborted = false;
      const fetch = window.fetch;
      window.fetch = function(input,init) {
        if (String(input).includes('jj.json')) {
          init?.signal?.addEventListener('abort',()=>{window.mailAborted=true;},{once:true});
          window.fetch = fetch;
        }
        return fetch.call(this,input,init);
      };
    });
    try {
      await Promise.all([page.waitForRequest(req=>new URL(req.url()).pathname===pack+'jj.json'),jeju.tap()]);
      await gate.started;
      await back.tap();
      assert.ok(await page.evaluate(()=>window.mailAborted),'return should abort in-flight fetch');
    } finally {
      gate.release();
    }
    const delivery = await browse(ui,gw);
    await resume(ui,delivery,gw);
    await replay(ui,delivery);
    assert.deepEqual([...new Set(packs())],[gw,pack+'jj.json']);
    const afterReplayHeapDelta = (await heap(true))-ui.initial;
    await provinces(ui,REGIONS,pack);
    assert.ok(!net.requests.some(path=>path.startsWith('/data/regional-pass/')));
    net.verify();
    console.log(JSON.stringify({lang,width,deskMs,provinceMs,deskBytes,packBytes,
      openHeapDelta:openHeap-ordinary,afterReplayHeapDelta,regions:REGIONS.length,
      idleRelayRequests:0,stops:delivery.stops}));
  } catch (error) {
    console.error(net.errors,await ui.dialog.allInnerTexts());
    throw error;
  } finally {
    await ui.context.close();
  }
}

try {
  console.log('Playwright Chromium',browser.version());
  for (const [lang,width] of [['ko',320],['en',390]]) {
    if (!values.lang || values.lang===lang) await test(lang,width);
  }
} finally {
  await browser.close();
}
