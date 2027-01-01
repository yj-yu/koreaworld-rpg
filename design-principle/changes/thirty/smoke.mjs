// Browser regression checks against the real quest directory. The fixture
// uses a disposable origin. Storage is never read from an actual game tab.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {serve} from '../seoul-coop/fixture.mjs';
import {bookKey} from '../../../public/journey/thirty/book.js';
import {profiles,enter,fits} from './scenario.mjs';

const checkout = resolve(process.argv[2] || '.');
const errors = [];
const button = key=>'[data-thirty="'+key+'"]';
const plot = key=>'[data-platform="'+key+'"]';
const nav = (page,key)=>page.locator(button(key));
const click = (page,key)=>nav(page,key).click();
const build = (page,key)=>page.locator(plot(key)).click();
const storage = page=>page.evaluate(key=>localStorage.getItem(key),bookKey);
const saved = async page=>JSON.parse(await storage(page));

async function open(page,url,en=false) {
  const entry = await enter(page,url,en);
  await entry.focus();
  await entry.press('Enter');
  await nav(page,'schedule').waitFor();
  assert.equal(await page.locator('#thirty').count(),1);
  assert.equal(await page.locator('#thirty').getAttribute('lang'),en?'en':'ko');
  assert.equal(await page.locator('#thirty').evaluate(el=>el.matches(':modal')),true);
  return entry;
}

async function close(page) {
  await page.keyboard.press('Escape');
  await page.waitForSelector('#thirty',{state:'detached'});
  assert.ok(await page.locator('#quest-modal').isVisible());
}

async function launch(page,level,game,hold=false) {
  await click(page,'day-'+level);
  await click(page,hold?'wait':'now');
  await click(page,game);
}

async function platform(page) {
  await build(page,'site-0');
  await build(page,'link-1');
  await build(page,'site-1');
  await build(page,'link-2');
  await page.waitForSelector(plot('finish'));
}

async function navigation(context,url) {
  const page = await context.newPage();
  const requests = [];
  page.on('request',r=>requests.push(r.url()));
  const entry = await open(page,url);
  assert.equal(await storage(page),null);
  assert.ok(!requests.some(s=>s.includes('/platform/index.js')));
  await fits(page,'home');
  await nav(page,'day-0').press('Enter');
  await nav(page,'wait').press('Space');
  assert.equal(await nav(page,'wait').getAttribute('aria-pressed'),'true');
  await nav(page,'platform').press('Enter');
  await page.waitForSelector(plot('hint'));
  assert.ok(requests.some(s=>s.includes('/platform/index.js')));
  assert.ok(!requests.some(s=>s.includes('/dispatch/index.js')));
  await fits(page,'access');
  await click(page,'back');
  assert.ok(await nav(page,'platform').evaluate(el=>el===document.activeElement));
  await click(page,'back');
  assert.ok(await nav(page,'day-0').evaluate(el=>el===document.activeElement));
  await close(page);
  assert.ok(await entry.evaluate(el=>el===document.activeElement));
  await page.close();
}

async function recovery(context,url) {
  const page = await context.newPage();
  await open(page,url);
  await launch(page,0,'platform');
  await platform(page);
  await build(page,'undo');
  await close(page);
  const key = '0/platform/0';
  let log = await saved(page);
  assert.equal(log.drafts[key].position,1);
  assert.equal(log.records[key],undefined);
  await open(page,url,true);
  await click(page,'continue');
  assert.ok(await page.locator(plot('redo')).isEnabled());
  await build(page,'redo');
  await build(page,'compare');
  await build(page,'next');
  await fits(page,'platform step');
  await build(page,'finish');
  log = await saved(page);
  assert.equal(log.records[key].seconds,57);
  assert.equal(log.drafts[key],undefined);
  await click(page,'other');
  await page.waitForSelector(plot('hint'));
  assert.ok(await page.locator(plot('undo')).isDisabled());
  await build(page,'hint');
  await build(page,'apply');
  await build(page,'finish');
  assert.equal((await saved(page)).records['0/platform/30'].seconds,86);
  await click(page,'report');
  const filters = page.locator('.ts-filter select');
  await filters.nth(0).selectOption('platform');
  await filters.nth(1).selectOption('paired');
  assert.equal(await page.locator('.ts-table').count(),1);
  assert.match(await page.locator('.ts-table').innerText(),/\+29/);
  await filters.nth(1).selectOption('active');
  assert.equal(await page.locator('.ts-table').count(),0);
  await filters.nth(1).selectOption('open');
  await click(page,'pair-next');
  await page.waitForSelector(plot('hint'));
  await close(page);
  await page.close();
}

async function multiTab(context,url) {
  const a = await context.newPage();
  const b = await context.newPage();
  await open(a,url);
  await open(b,url);
  await launch(a,0,'platform');
  await launch(b,0,'platform',true);
  await build(a,'link-1');
  const newer = await storage(a);
  await b.locator('.ts-notice:not(:empty)').waitFor();
  await build(b,'link-2');
  assert.equal(await storage(b),newer);
  await close(b);
  await b.getByText('운행 수첩 열기',{exact:true}).first().click();
  await click(b,'continue');
  await b.waitForSelector(plot('undo')+':enabled');
  assert.equal(await storage(a),newer);
  await a.close();
  await b.close();
}

async function restricted(context,url) {
  const page = await context.newPage();
  await page.addInitScript(key=>{
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function(name,value) {
      if (name===key) throw new DOMException('Test quota','QuotaExceededError');
      return set.call(this,name,value);
    };
  },bookKey);
  const entry = await open(page,url);
  await launch(page,0,'platform');
  await platform(page);
  await build(page,'finish');
  assert.ok(await page.locator('.ts-notice').innerText());
  await close(page);
  await entry.click();
  await click(page,'report');
  assert.match(await nav(page,'cell-0-platform-0').innerText(),/57/);
  assert.equal(await storage(page),null);
  await page.close();
}

async function future(context,url) {
  const page = await context.newPage();
  const value = JSON.stringify({version:8,recent:[],drafts:{},records:{},stories:{}});
  await page.addInitScript(([key,raw])=>localStorage.setItem(key,raw),[bookKey,value]);
  await open(page,url,true);
  assert.match(await page.locator('.ts-notice').innerText(),/intact/);
  await launch(page,0,'platform');
  await platform(page);
  await build(page,'finish');
  await close(page);
  assert.equal(await storage(page),value);
  await page.close();
}

async function delayed(context,url) {
  const page = await context.newPage();
  let unblock;
  const gate = new Promise(resolve=>{unblock=resolve;});
  const path = '**/thirty/platform/index.js';
  await page.route(path,async route=>{
    await gate;
    await route.continue();
  });
  await open(page,url,true);
  const request = page.waitForRequest(path);
  await launch(page,0,'platform');
  await request;
  await click(page,'back');
  await click(page,'people');
  const loaded = page.waitForResponse(path);
  unblock();
  await loaded;
  await page.waitForSelector('.ts-people-ask');
  await page.click('.ts-people-ask');
  await page.click('.ts-people-now');
  await page.click('.ts-people-finish');
  assert.equal(await page.locator('.ts-platform').count(),0);
  assert.equal((await saved(page)).stories[0].hold,false);
  await close(page);
  await page.close();
}

async function itinerary(context,url) {
  const page = await context.newPage();
  await open(page,url,true);
  await click(page,'schedule');
  await page.locator('.ts-hub details summary').last().click();
  const field = page.locator('input[placeholder="BUS1-T1A-T1B"]');
  await field.fill('BUS1-T9Z');
  await click(page,'list-read');
  assert.equal(await field.getAttribute('aria-invalid'),'true');
  assert.equal(await storage(page),null);
  await field.fill('BUS1-P1B-P1A');
  await click(page,'list-read');
  await click(page,'list-accept');
  await click(page,'list-down-0');
  await click(page,'list-save');
  assert.equal((await saved(page)).itinerary,'BUS1-P1A-P1B');
  await click(page,'list-share');
  await click(page,'list-select');
  assert.equal(await page.locator('input[readonly]').inputValue(),'BUS1-P1A-P1B');
  await click(page,'list-run');
  await platform(page);
  await build(page,'finish');
  await nav(page,'list-run').waitFor();
  assert.match(await nav(page,'list-run').innerText(),/Wait 30 s/);
  await close(page);
  await open(page,url);
  await click(page,'schedule');
  await click(page,'list-edit');
  await click(page,'list-remove-1');
  await click(page,'list-remove-0');
  await click(page,'list-ask-clear');
  await click(page,'list-clear');
  const data = await saved(page);
  assert.equal(data.itinerary,'');
  assert.equal(data.records['0/platform/0'].seconds,57);
  await page.close();
}

const server = await serve(checkout);
const browser = await chromium.launch();
try {
  const checks = [navigation,recovery,multiTab,restricted,future,delayed,itinerary];
  for (const [index,check] of checks.entries()) {
    if (process.env.THIRTY_CHECK && !process.env.THIRTY_CHECK.split(',').includes(check.name)) continue;
    const [width,height,touch] = Object.values(profiles)[index%3];
    const context = await browser.newContext({
      viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'
    });
    context.on('page',page=>page.on('pageerror',error=>errors.push(error.message)));
    try {
      await check(context,server.url);
      assert.deepEqual(errors,[]);
      console.log('Passed',check.name);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
