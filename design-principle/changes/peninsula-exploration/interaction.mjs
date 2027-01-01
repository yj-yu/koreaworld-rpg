// Optional browser checks, pass the deployed project directory with a trailing slash.
// node interaction.mjs http://localhost:5173/project/ [chromium firefox webkit]
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';

const [url, ...engines] = process.argv.slice(2);
const base = new URL(url);
const data = await fetch(new URL('peninsula.json',base)).then(r => r.json());
for (const engine of engines.length ? engines : ['chromium']) {
  const channel = engine === 'chromium' ? process.env.UI_BROWSER_CHANNEL : undefined;
  const browser = await ({chromium,firefox,webkit})[engine].launch({channel});
  try {
    for (const [width,height,lang] of [[1440,900,'en'],[320,640,'ko']]) {
      const small = width < 500;
      const page = await browser.newPage({
        viewport:{width,height}, hasTouch:small, reducedMotion:'reduce',
        isMobile:engine !== 'firefox' && small, locale:lang
      });
      page.setDefaultTimeout(12000);
      const errors = [], tiles = new Set();
      page.on('pageerror', e => errors.push(e.message));
      page.on('request', req => {
        if (req.url().includes('/img/density/')) tiles.add(req.url());
      });
      const el = id => page.locator('#kr-'+id);
      const open = async (query='') => {
        await page.goto(base+'?lang='+lang+query+'#peninsula');
        await el('types button').last().waitFor();
        await el('curve circle').last().waitFor();
      };
      const name = () => el('name').textContent();
      const canonical = async () => {
        const title = await name();
        const row = data.sites.find(s=>s[0]===title || s[1]===title);
        assert(row,title);
        return row[1];
      };
      const param = key => new URL(page.url()).searchParams.get(key);
      const ready = () => page.waitForFunction(() => document.querySelector('#kr-grid').value === (document.documentElement.lang==='ko' ? '100 m 격자' : '100 m grid'));
      const step = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      const noPin = async () => {
        assert.equal(await name(),'');
        assert(await el('go').isHidden());
        assert.equal(await el('go').getAttribute('href'),null);
        assert(await el('thumb').isHidden());
        assert.equal(param('mark'),null);
      };
      const fit = async () => {
        const clipped = await page.evaluate(() => [...document.querySelectorAll('#kr button,#kr a,#kr output,.kr-pick,.kr-side,.kr-values,.kr-stage')]
          .filter(b => b.clientWidth && ((b.scrollWidth > b.clientWidth+1 && getComputedStyle(b).overflowX !== 'visible') ||
            b.getBoundingClientRect().left < -1 || b.getBoundingClientRect().right > innerWidth+1))
          .map(b => [b.id || b.className || b.textContent.trim().slice(0,28),b.clientWidth,b.scrollWidth]));
        assert.deepEqual(clipped,[]);
      };
      const dataset = '**/peninsula.json';
      let requests = 0, resume;
      const waiting = new Promise(done => { resume = done; });
      await page.route(dataset, async route => {
        requests++;
        await waiting;
        await route.continue();
      });
      await page.goto(base+'?lang='+lang, {waitUntil:'networkidle'});
      assert.equal(requests,0,'opening view should skip map data');
      assert(await page.locator('#kr').isVisible(),'the map must reserve its space');
      try {
        if (small) await el('find').focus();
        else await page.locator('a[href="#peninsula"]').first().click();
        await page.waitForSelector('#kr[aria-busy="true"]');
        await el('find').fill('류경호텔');
      } finally { resume(); }
      await page.waitForFunction(label=>document.querySelector('#kr-name').textContent===label,lang==='ko'?'류경호텔':'Ryugyong Hotel');
      await el('curve circle').last().waitFor();
      assert.equal(requests,1);
      assert.equal(param('mark'),null);
      await page.unroute(dataset);
      await page.goto(base+'?lang='+lang, {waitUntil:'networkidle'});
      const gets = [];
      await page.route(dataset, r => { gets.push(r.request().url());return r.continue(); });
      await el('canvas').scrollIntoViewIfNeeded();
      await el('types button').last().waitFor();
      assert.equal(gets.length,1);
      await page.unroute(dataset);
      tiles.clear();
      await open();
      assert.equal(tiles.size,0);
      assert(await el('scale button').last().isDisabled());
      await fit();
      assert.equal(await el('canvas').getAttribute('aria-label'),lang==='ko'?'한반도 랜드마크와 건물 분포도':'Map of landmarks and buildings across the Korean peninsula');
      assert.equal(await el('types button span').first().textContent(),lang==='ko'?'문화유산과 종교':'Heritage and worship');
      await open('&mark='+encodeURIComponent('광화문, 경복궁'));
      await ready();
      assert.equal(await name(),lang==='ko'?'광화문, 경복궁':'Gwanghwamun Gate, Gyeongbokgung');
      await open();
      const field = el('find');
      for (const [i,ko] of ['류경호텔','개성 남대문','해주 부용당'].entries()) {
        await field.fill(ko);
        await ready();
        assert.equal(await name(),data.sites.find(s=>s[0]===ko)[lang==='ko'?0:1]);
        await el('thumb').waitFor();
        const hero = page.locator('.north-scenes figure').nth(i).locator('a[lang="'+lang+'"]');
        assert.equal(await el('go').evaluate(a=>a.href),await hero.evaluate(a=>a.href));
        assert.equal(param('mark'),null);
        await field.press('Enter');
        assert.equal(param('mark'),await canonical());
        await fit();
      }
      await field.fill('류경호텔');
      await field.press('Enter');
      const language = page.locator('.switch[lang="'+lang+'"]');
      const alternate = new URL(await language.getAttribute('href'));
      assert.equal(alternate.searchParams.get('mark'),'Ryugyong Hotel');
      assert.equal(alternate.hash,'#peninsula');
      const otherHotel=lang==='ko'?'Ryugyong Hotel':'류경호텔', otherCity=lang==='ko'?'Seoul':'서울';
      await page.goto(alternate.href);
      await ready();
      assert.equal(await name(),otherHotel);
      await el('views').getByText(otherCity,{exact:true}).click();
      await ready();
      assert.equal(await field.inputValue(),'');
      assert.equal(param('area'),'seoul');
      await field.press('Enter');
      await noPin();
      await page.reload();
      await ready();
      assert.equal(await el('views button[aria-pressed=true]').textContent(),otherCity);
      await field.fill('서울역(문화역284+KTX)');
      await el('thumb').waitFor();
      assert.equal(await el('thumb').getAttribute('width'),'60');
      await fit();
      await field.fill('봉은사 전각');
      const temple = await name();
      assert.match(temple,lang==='ko' ? /^Bongeunsa Temple halls \(.+-gu\)$/ : /^봉은사 전각 \(.+구\)$/);
      await el('pages button').last().click();
      assert.notEqual(await name(),temple);
      assert.equal(param('mark'),await canonical());
      await el('thumb').waitFor();
      await field.fill('Station');
      const first = await name();
      await field.press('Enter');
      assert.notEqual(await name(),first);
      assert.equal(param('mark'),await canonical());
      await field.press('Shift+Enter');
      assert.equal(await name(),first);
      await el('pages button').last().click();
      assert.notEqual(await name(),first);
      await el('pages button').first().click();
      assert.equal(await name(),first);
      await field.fill('PRIVATE-UNFINISHED-SEARCH');
      await noPin();
      assert(!page.url().includes('PRIVATE'));
      assert(!(await language.evaluate(a=>a.href)).includes('PRIVATE'));
      await field.fill('류경호텔');
      await el('types button').first().click();
      await noPin();
      await el('clear').click();
      assert.equal(await name(),otherHotel);
      await field.press('Enter');
      for (let i=0;i<3;i++) await el('scale button').first().click();
      assert(await el('scale button').first().isDisabled());
      await step();
      await ready();
      await fit();
      if (!small) {
        const r = await el('canvas').boundingBox();
        // Move across more than half the map. A pan must not click another pin.
        await page.mouse.move(r.x+r.width*.2,r.y+r.height*.5);
        await page.mouse.down();
        await page.mouse.move(r.x+r.width*.85,r.y+r.height*.5,{steps:6});
        await page.mouse.up();
        await noPin();
      }
      await el('sky').focus();
      await el('sky').press('Home');
      assert.equal(await el('sky').getAttribute('aria-valuenow'),'1');
      await el('sky').press('ArrowRight');
      assert.equal(await el('sky').getAttribute('aria-valuenow'),'2');
      const selected = await el('sky-name').textContent();
      await el('sky').press('Enter');
      assert.ok((await name()) && selected.startsWith(await name()+','));
      assert.equal(await page.evaluate(()=>document.activeElement.id),'kr-go');
      for (const [i,d] of data.reach.km.entries()) if (d<=20) {
        await el('radius').selectOption(String(d));
        for (const [n,id] of ['south','north'].entries()) {
          assert.equal(await el(id).textContent(),(100*data.reach.share[n][i]).toFixed(1)+'%');
        }
      }
      assert.deepEqual(errors,[]);
      assert(tiles.size>0 && tiles.size<data.detail.tiles.length);
      console.log(engine,width,lang,tiles.size,'local density tiles, selection and distances OK');
      await page.close();
    }
    const page = await browser.newPage({reducedMotion:'reduce'});
    for (const lang of ['ko','en']) {
      await page.route('**/peninsula.json',r=>r.fulfill({status:503,body:''}),{times:1});
      await page.goto(base+'?lang='+lang+'&mark='+encodeURIComponent('광화문, 경복궁')+'#peninsula');
      const button=page.locator('#kr-error button');
      await button.waitFor();
      assert.equal(await button.textContent(),lang==='ko'?'다시 시도':'Try again');
      await button.click();
      await page.locator('#kr-go').waitFor();
      assert.equal(await page.locator('#kr-name').textContent(),lang==='ko'?'광화문, 경복궁':'Gwanghwamun Gate, Gyeongbokgung');
      assert.equal(await page.locator('#kr-error').count(),0);
      assert.equal(await page.locator('#kr-types button').count(),6);
    }
    const blocked = [];
    await page.route('**/img/density/**', r => {blocked.push(r.request().url());return r.abort();});
    await page.goto(base+'?lang=en&mark=Ryugyong+Hotel#peninsula');
    await page.waitForFunction(()=>document.querySelector('#kr-name').textContent==='Ryugyong Hotel');
    await page.waitForLoadState('networkidle');
    assert(blocked.length>0);
    assert.equal(await page.locator('#kr-grid').textContent(),'2 km grid');
    assert(await page.locator('#kr-go').isVisible());
    console.log(engine,'coarse grid fallback OK');
  } finally {
    await browser.close();
  }
}
