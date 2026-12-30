import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { pins } from '../public/journey/reading-bus-pins.js';
import { routesByLibrary } from '../public/journey/reading-routes.js';

let served = 0;
for (const [region,,url] of libraryAreas) {
  const { rows } = JSON.parse(readFileSync(url));
  const points = pins(region);
  const route = routesByLibrary(points);
  for (const [,,x,z] of rows) {
    const stop = points.find(([a,b])=>a===x && b===z);
    assert.equal(route({x,z}),stop?.[2]);
    if (stop) served++;
  }
  assert.equal(route({yearbook:true}),undefined);
}
assert(served > 0);
console.log('Matched library bus pins:',served);

const browser = await chromium.launch(process.env.CHROMIUM_PATH ?
  { executablePath:process.env.CHROMIUM_PATH } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  const page = await browser.newPage({ hasTouch:true, viewport:{ width:320,height:640 } });
  page.setDefaultTimeout(6000);
  const origin = 'http://localhost:19648';
  let release;
  const delayed = new Promise(resolve=>{ release = resolve; });
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
    const {origin:host,pathname} = new URL(route.request().url());
    assert.equal(host,origin);
    if (pathname==='/') return route.fulfill({contentType:'text/html',body:'<!doctype html><body>'});
    if (!/^\/[\w/-]+\.(?:js|json|css)$/.test(pathname)) return route.abort();
    const contentType = pathname.endsWith('.js') ? 'text/javascript' :
      pathname.endsWith('.css') ? 'text/css' : 'application/json';
    const respond = ()=>route.fulfill({ contentType,body:readFileSync(new URL('../public'+pathname,import.meta.url)) });
    return pathname.endsWith('/reading-bus-pins.js') ? delayed.then(respond) : respond();
  });
  await page.goto(origin);
  await page.evaluate(async()=>{
    const { openReadingDirectory } = await import('/journey/reading-directory.js');
    await openReadingDirectory({position:{x:0,z:0},cities:[]},{core:{cityAt:()=>({id:'강원'})}});
  });
  const dialog = page.locator('#reading-directory');
  const cards = dialog.locator('article');
  await cards.first().waitFor();
  const query = dialog.locator('input');
  const stable = await query.evaluate(input=>{
    const first = document.querySelector('article');
    input.value = '도서';
    input.dispatchEvent(new InputEvent('input',{isComposing:true}));
    const kept = first.isConnected;
    input.value = '도서관';
    input.dispatchEvent(new CompositionEvent('compositionend'));
    const committed = document.querySelector('article');
    input.dispatchEvent(new InputEvent('input'));
    return [kept,!first.isConnected,committed?.isConnected];
  });
  assert.deepEqual(stable,[true,true,true]);
  const buses = dialog.locator('button[aria-pressed]');
  const reset = dialog.getByRole('button',{name:'검색 초기화'});
  await Promise.all([page.waitForRequest('**/reading-bus-pins.js'),buses.tap()]);
  await reset.tap();
  assert(await buses.isEnabled());
  assert.equal(await query.inputValue(),'');
  await buses.tap();
  release();
  await dialog.locator('button[aria-pressed=true]').waitFor();
  assert.equal(await dialog.getByRole('button',{name:'공공도서관 가는 버스'}).count(),await cards.count());
  assert(await cards.count()>0);
  await reset.tap();
  assert.equal(await buses.getAttribute('aria-pressed'),'false');
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
