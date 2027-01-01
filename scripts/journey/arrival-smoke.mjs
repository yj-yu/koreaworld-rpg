// Exercise real directory modules and the checked-in district packs.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = new URL('../../public/',import.meta.url);
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const locale of ['ko','en']) {
    const page = await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true});
    const errors = [], requests = [], routes = [];
    page.on('pageerror',e=>errors.push(e.message));
    let fail = true, release, started;
    const held = new Promise(ok=>{release=ok;});
    const pending = new Promise(ok=>{started=ok;});
    await page.route('**/*',async route=>{
      const url = new URL(route.request().url());
      const path = url.pathname;
      if (url.origin!=='https://local.test') return route.abort();
      if (path==='/') return route.fulfill({contentType:'text/html',body:
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body>'});
      if (!/^\/(journey|lib|i18n|data\/(connection-local|township-arrivals|township-buses|village-buses))\//.test(path)) return route.abort();
      requests.push(path);
      if (/^\/data\/(township|village)-buses\//.test(path)) {
        routes.push(path);
        if (fail) {
          fail = false;
          return route.fulfill({status:503});
        }
        if (routes.length===3) {
          started();
          await held;
        }
      }
      await route.fulfill({path:fileURLToPath(new URL('.'+path,root))});
    });
    await page.goto('https://local.test/');
    await page.addScriptTag({url:'/i18n/i18n.js'});
    if (locale==='en') await page.evaluate(()=>window.__i18n.enable());
    await page.evaluate(async()=>{
      const {openConnectionDirectory} = await import('/journey/connection-directory.js');
      window.__game = {weekday:1};
      window.picks = [];
      openConnectionDirectory({position:{x:-39140,z:282190},mark:(...point)=>window.picks.push(point)});
    });
    page.setDefaultTimeout(8000);
    const entry = page.locator('#connection-directory');
    const dialog = page.locator('#township-arrivals');
    const launch = entry.getByRole('button',{name:locale==='en'?'Find hubs by township destination':'읍면 목적지로 환승 지점 찾기'});
    await launch.waitFor();
    assert(!requests.some(p=>p.includes('township-arrivals')));
    await launch.tap();
    const filters = dialog.locator('.md-filters select');
    const input = dialog.locator('input[type=search]');
    const cards = dialog.locator('article');
    const choices = dialog.locator('article > select');
    await filters.first().selectOption('전남광주 함평군');
    assert(await filters.first().evaluate(el=>el.offsetWidth===el.parentElement.clientWidth));
    assert(await dialog.locator('.md-header button').evaluate(el=>el.offsetWidth>=44));
    await input.fill('호암떡방앗간');
    await cards.first().waitFor();
    assert.equal(await cards.count(),1);
    assert.equal(routes.length,0);
    assert.equal(await filters.nth(2).inputValue(),'1');
    assert.equal(await choices.first().locator('option').count(),3);
    await choices.first().selectOption({index:1});
    const retry = await dialog.getByRole('button',{name:locale==='en'?'Retry':'다시 시도'}).elementHandle();
    await retry.tap();
    const actions = dialog.locator('.md-actions');
    await actions.waitFor();
    assert.equal(routes[0],routes[1]);
    await retry.evaluate(b=>b.click());
    await retry.dispose();
    assert.equal(await actions.count(),1);
    const old = await actions.locator('button').first().elementHandle();
    await choices.first().selectOption({index:2});
    let deadline;
    try {
      await Promise.race([pending,new Promise((_,reject)=>{
        deadline = setTimeout(()=>reject(Error('Second hub request did not start')),8000);
      })]);
    } finally {
      clearTimeout(deadline);
    }
    await input.fill('');
    await old.evaluate(b=>b.click());
    await old.dispose();
    assert.deepEqual(await page.evaluate(()=>window.picks),[]);
    release();
    assert.equal(await actions.count(),0);
    assert.equal(await cards.count(),4);
    await choices.nth(0).selectOption({index:1});
    await actions.waitFor();
    await choices.nth(1).selectOption({index:1});
    await actions.waitFor();
    assert.equal(await choices.nth(0).inputValue(),'');
    assert.equal(await actions.count(),1);
    await input.fill('ㅎㅇㄸㅂㅇㄱ');
    await dialog.locator('input[type=checkbox]').check();
    await choices.first().selectOption({index:1});
    await actions.waitFor();
    // Disabled pagination buttons use opacity, which creates a stacking
    // context. Scrolling them under the sticky header must leave Close usable.
    assert(await dialog.evaluate(el => {
      const close = el.querySelector('.md-header button');
      const next = el.querySelector(':scope > .md-bar:not(.md-header) button:last-child');
      const rect = close.getBoundingClientRect();
      const y = rect.top + rect.height / 2;
      el.scrollTop += next.getBoundingClientRect().top + next.offsetHeight / 2 - y;
      const overlap = next.getBoundingClientRect();
      const x = (Math.max(rect.left, overlap.left) + Math.min(rect.right, overlap.right)) / 2;
      return next.disabled && overlap.top <= y && y < overlap.bottom &&
        x >= rect.left && x < rect.right && document.elementFromPoint(x, y) === close;
    }));
    await cards.first().locator('.md-bar button').tap();
    assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await actions.locator('button').first().tap();
    await dialog.waitFor({state:'detached'});
    const picks = await page.evaluate(()=>window.picks);
    assert.equal(picks.length,1);
    assert(picks[0].slice(0,2).every(Number.isFinite));
    assert.deepEqual(errors,[]);
    console.log('Destination-first township travel passed',locale,routes.length);
    await page.close();
  }
} finally {
  await browser.close();
}
