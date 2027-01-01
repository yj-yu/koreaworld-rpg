import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = new URL('../../public/',import.meta.url);
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const lang of ['ko','en']) {
    const page = await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true});
    const files = [], errors = [];
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>errors.push(e.message));
    let tries = 0;
    await page.route('**/*',route=>{
      const url = new URL(route.request().url()), path = url.pathname;
      if (url.origin!=='https://local.test') return route.abort();
      if (path==='/') return route.fulfill({contentType:'text/html',body:
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body>'});
      if (!/^\/(?:journey|lib|i18n|data\/library-(?:local|buses))\/[a-z0-9/.-]+$/.test(path)) return route.abort();
      files.push(path);
      if (path.startsWith('/data/library-buses/') && ++tries===1) return route.fulfill({status:503});
      return route.fulfill({path:fileURLToPath(new URL('.'+path,root))});
    });
    await page.goto('https://local.test/');
    await page.addScriptTag({url:'/i18n/i18n.js'});
    if (lang==='en') await page.evaluate(()=>window.__i18n.enable());
    await page.evaluate(async()=>{
      const { openReadingDirectory } = await import('/journey/reading-directory.js');
      window.__game = {weekday:1};
      window.points = [];
      await openReadingDirectory({position:{x:44846,z:289458},
        cities:[{id:'전남광주 순천시',regions:[{x:44846,z:289458}]}],
        mark:(...point)=>window.points.push(point)});
    });
    const shelf = page.locator('#reading-directory');
    const route = page.locator('#reading-bus');
    const toggle = shelf.locator('button[aria-pressed]');
    const query = shelf.locator('input[type=search]');
    await toggle.waitFor();
    assert.ok(!files.some(path=>path.includes('reading-bus')));
    await query.fill('그림책도서관');
    await toggle.tap();
    const bus = shelf.locator('article > button').first();
    await bus.waitFor();
    assert(await bus.evaluate(el=>{
      const nav = el.parentElement.querySelector('.md-actions');
      const box = el.getBoundingClientRect();
      return nav && box.height >= 44 && box.top - nav.getBoundingClientRect().bottom >= 6;
    }), 'separate the library bus control from map and travel actions');
    assert.equal(tries,0);
    await bus.tap();
    await route.getByRole('button',{name:lang==='ko'?'다시 시도':'Retry'}).tap();
    await route.locator('article').first().waitFor();
    assert.equal(tries,2);
    assert.ok(await route.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await route.locator('.md-actions').first().evaluate(el=>el.scrollIntoView({block:'end'}));
    assert(await route.evaluate(el=>{
      const header = el.querySelector('.md-header');
      const layer = getComputedStyle(header);
      return layer.position === 'sticky' && Number(layer.zIndex) > 0 &&
        [...header.querySelectorAll('strong,button')].every(control=>{
          const rect = control.getBoundingClientRect();
          return control.contains(document.elementFromPoint(rect.left + rect.width/2, rect.top + rect.height/2));
        });
    }), 'keep the title and Close above translucent paging controls when scrolled');
    const old = await route.locator('.md-actions button').first().elementHandle();
    await route.locator('.md-header button').tap();
    await route.waitFor({state:'detached'});
    await old.evaluate(el=>el.click());
    await old.dispose();
    assert.equal(await query.inputValue(),'그림책도서관');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    assert.deepEqual(await page.evaluate(()=>window.points),[]);
    await bus.tap();
    await route.locator('.md-actions button').first().tap();
    assert.equal(tries,2,'reopen reuses the validated library links');
    await shelf.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>window.points.length),1);
    assert.deepEqual(errors,[]);
    console.log('[PASS]',lang,'reading filters, retry, return to library and navigation');
    await page.close();
  }
} finally {
  await browser.close();
}
