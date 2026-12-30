import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = new URL('../../public/',import.meta.url);
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const locale of ['ko','en']) {
    const page = await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    const fetched = [], failures = [];
    let offline = false, pause;
    page.on('pageerror',e=>failures.push(e.message));
    await page.route('**/*',async route=>{
      const url = new URL(route.request().url());
      const path = url.pathname;
      if (url.origin!=='https://local.test') return route.abort();
      if (path==='/') return route.fulfill({contentType:'text/html',body:
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body>'});
      if (/^\/lib\/(?:game-day|kr-holidays|sun-times)\.js$/.test(path))
        return route.fulfill({path:fileURLToPath(new URL('.'+path,root))});
      if (!/^\/(journey|data\/connection-local|data\/library-buses|i18n)\/[a-z0-9/.-]+$/.test(path)) return route.abort();
      if (path.includes('library-bus')) fetched.push(path);
      if (path.startsWith('/data/library-buses/')) {
        if (offline) return route.fulfill({status:503,body:'offline'});
        if (pause) await pause;
      }
      return route.fulfill({path:fileURLToPath(new URL('.'+path,root))});
    });
    await page.goto('https://local.test/');
    await page.addScriptTag({url:'/i18n/i18n.js'});
    if (locale==='en') await page.evaluate(()=>window.__i18n.enable());
    await page.evaluate(async()=>{
      const {openConnectionDirectory} = await import('/journey/connection-directory.js');
      Date.now = ()=>Date.parse('2026-12-24T03:00:00Z');
      const {setGameDay} = await import('/lib/game-day.js');
      setGameDay('2026-12-25');
      window.picks = [];
      window.peakDialogs = 0;
      new MutationObserver(()=>{
        window.peakDialogs = Math.max(window.peakDialogs,document.querySelectorAll('dialog').length);
      }).observe(document.body,{childList:true});
      window.openLinks = ()=>openConnectionDirectory({
        position:{x:124983,z:21844},mark:(...p)=>window.picks.push(p),
      });
      await openLinks();
    });
    assert.deepEqual(fetched,[]);
    const service = page.locator('.md-filters select').last();
    assert.equal(await service.inputValue(),'4');
    const trigger = page.locator('[data-libraries]');
    assert.equal(await trigger.innerText(),locale==='en'?'Buses to public libraries':'공공도서관 가는 버스');
    await trigger.click();
    const dialog = page.locator('#library-bus-directory');
    const area = dialog.locator('.md-bar select').first();
    const result = dialog.locator('article').first();
    await result.waitFor();
    assert.equal(await area.inputValue(),'강원 평창군');
    const day = dialog.locator('.md-filters select').last();
    const reset = dialog.locator('.md-filters button');
    assert.equal(await day.inputValue(),'4');
    await day.selectOption('1');
    await page.evaluate(async()=>{ (await import('/lib/game-day.js')).setGameDay('2026-12-26'); });
    assert.equal(await day.inputValue(),'1');
    await reset.click();
    assert.equal(await day.inputValue(),'2');
    await page.evaluate(()=>{ window.__game = {weekday:3}; });
    await reset.click();
    assert.equal(await day.inputValue(),'1');
    assert.deepEqual(fetched.filter(p=>p.startsWith('/data/')),['/data/library-buses/209.json']);
    assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    await dialog.locator('input[type=search]').fill('평창교육도서관');
    await result.waitFor();
    await dialog.locator('input[type=search]').fill('none-expected');
    assert.equal(await dialog.locator('article').count(),0);
    offline = true;
    await area.selectOption({value:'경기 양평군'});
    const retry = dialog.getByRole('button',{name:locale==='en'?'Retry':'다시 시도'});
    await retry.waitFor();
    offline = false;
    await retry.click();
    await result.waitFor();
    let resume;
    pause = new Promise(done=>{resume=done;});
    const sent = page.waitForRequest(r=>r.url().endsWith('/library-buses/119.json'));
    await area.selectOption({value:'경기 연천군'});
    await sent;
    pause = null;
    await area.selectOption({value:'강원 평창군'});
    await result.waitFor();
    resume();
    await dialog.locator('.md-bar button').nth(1).click();
    await trigger.waitFor();
    await trigger.click();
    await result.waitFor();
    await result.locator('.md-actions button').first().click();
    await dialog.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>window.picks.length),1);
    assert.equal(await page.evaluate(()=>window.peakDialogs),1);
    assert.deepEqual(failures,[]);
    console.log('[PASS]',locale,'library district requests',fetched.filter(p=>p.startsWith('/data/')).length);
    await page.close();
  }
} finally {
  await browser.close();
}
