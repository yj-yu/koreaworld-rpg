import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const host = 'http://localhost:19455';
const browser = await chromium.launch(process.env.CHROMIUM_PATH ?
  { executablePath:process.env.CHROMIUM_PATH } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  for (const english of [false,true]) {
    const page = await browser.newPage({ hasTouch:true, viewport:{ width:320, height:640 } });
    page.setDefaultTimeout(5000);
    const errors = [], entries = [];
    let unlock;
    const delay = new Promise(done => { unlock=done; });
    page.on('pageerror',e => errors.push(e.message));
    await page.route('**/*',async route => {
      const { origin, pathname } = new URL(route.request().url());
      assert.equal(origin,host);
      if (pathname === '/') return route.fulfill({ contentType:'text/html', body:
        '<!doctype html><meta charset="utf-8"><script src="/i18n/i18n.js"></script><button id="sort">Sort</button>' });
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(pathname)) return route.abort();
      if (pathname.includes('/parcel-codes/')) {
        entries.push(pathname);
        if (entries.length === 1) return route.fulfill({ status:503, body:'' });
        if (entries.length === 3) await delay;
      }
      const contentType = pathname.endsWith('.js') ? 'text/javascript' :
        pathname.endsWith('.css') ? 'text/css' : 'application/json';
      await route.fulfill({ contentType, body:readFileSync(new URL('../public'+pathname,import.meta.url)) });
    });
    await page.goto(host);
    await page.evaluate(async english => {
      const { sculpt } = await import('/nature/kit.js');
      const { createPlaces, encodeTowns } = await import('/countryside/town/places.js');
      const { interruptVisitors } = await import('/lib/visitor.js');
      const town = await import('/countryside/town/index.js');
      if (english) await window.__i18n.enable();
      const env = { markers:new Map(), day:180, hour:11, weekday:1, H:() => 0, free:() => true };
      const pos = { x:0, y:0, z:0 };
      const rows = encodeTowns([{name:'경북|울릉군|북면',places:[{x:0,z:0,yaw:0,role:'notice'}]}]);
      const providers = [];
      const actor = { life:{ n:{ uuid:'a' } } };
      const action = document.getElementById('sort');
      const g = window.__game = {
        npc:() => actor, st:{ pos, mode:'walk', money:999 },
        interact:{
          register:listener => providers.push(listener),
          show(title,lines,buttons) {
            const [label,price,run] = buttons[0];
            if (buttons.length !== 1 || price !== null) throw Error('Expected one free action');
            action.textContent = label;
            action.onclick = run;
          },
        },
      };
      let places;
      function scan() { return town.sites(places,pos.x,pos.z,210,env); }
      function visit() {
        if (places) town.away(places);
        pos.x = 0;
        env.markers.clear();
        places = createPlaces(rows,32);
        for (const site of scan()) {
          const out = { far:sculpt(),near:sculpt(),solid(){},text(){} };
          for (const _ of town.build(site,env,out)) { /* Finish terrain and mesh generation. */ }
          env.markers.set('town:'+site.k,out.marker);
        }
        scan();
        const choices = [];
        providers[0].near(0,0,choices);
        choices[0].run();
      }
      window.fixture = {
        visit,
        leave() { pos.x = 30; scan(); },
        switchBody() { actor.life.n.uuid = 'b'; },
        interrupt() { interruptVisitors(g.st); scan(); },
        replace() { env.markers.clear(); scan(); },
        release() { town.away(places); return [providers.length,places.retained(),g.st.money]; },
      };
      visit();
    },english);
    const open = page.locator('#sort');
    const dialog = page.locator('#postal-sort[open]');
    const cards = dialog.locator('.post-sort button');
    const press = (ko,en) => dialog.getByRole('button',{ name:english ? en : ko, exact:true }).tap();
    const dismiss = () => dialog.waitFor({ state:'detached' });
    assert.equal(await open.innerText(),english ? 'Sort postcodes':'택배함 우편번호 분류');
    await page.evaluate(() => window.fixture.switchBody());
    await open.tap();
    assert.equal(await dialog.count(),0);
    assert.deepEqual(entries,[]);
    await page.evaluate(() => window.fixture.visit());
    await open.tap();
    await press('다시 시도','Retry');
    await cards.first().waitFor();
    assert.equal(entries.length,2);
    assert(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth+1));
    const codes = await cards.locator('b').allTextContents();
    assert(codes.length >= 2);
    const sorted = [...codes].sort();
    await cards.nth(codes.indexOf(sorted.at(-1))).tap();
    assert.equal(await dialog.locator('.post-sort :disabled').count(),0);
    await press('다음 번호 힌트','Hint');
    for (const code of sorted) await cards.nth(codes.indexOf(code)).tap();
    assert.equal(await dialog.locator('.post-sort :disabled').count(),codes.length);
    assert(await cards.evaluateAll(buttons => buttons.every(button => {
      const code = button.querySelector('b').getBoundingClientRect();
      const name = button.querySelector('span').getBoundingClientRect();
      return name.left - code.right >= 8;
    })));
    assert((await dialog.innerText()).includes(english ? 'Sorted!' : '분류 완료!'));
    await press('분류 훈련 시작','Start drills');
    const hand = () => cards.locator('b').allTextContents();
    const prompt = dialog.locator('section [role=status]');
    const begin = await hand();
    await cards.nth(begin.indexOf([...begin].sort()[0])).tap();
    assert.equal(await dialog.locator('.post-sort :disabled').count(),0);
    for (let i=0; i<8; i++) {
      if (i) await press('다음 훈련','Next drill');
      const labels = await hand();
      if (i===7) {
        assert.equal(await dialog.locator('.post-sort :disabled').count(),labels.length);
        await press('번호 가리기','Hide codes');
        assert((await hand()).every(code=>code==='?????'));
      }
      for (let j=0; j<labels.length; j++) {
        await press('다음 번호 힌트','Hint');
        const target = (await prompt.textContent()).match(/[0-9]{5}/)[0];
        assert(labels.includes(target));
        await cards.nth(labels.indexOf(target)).tap();
      }
      assert.equal(await dialog.locator('.post-sort :disabled').count(),labels.length);
      assert(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth+1));
    }
    assert((await prompt.textContent()).includes('0/8'));
    await press('놓친 유형 복습','Review missed drills');
    assert((await prompt.textContent()).includes('1/8'));
    assert.equal(entries.length,2);
    await press('다시 분류하기','New round');
    assert.equal(await dialog.locator('.post-sort :disabled').count(),0);
    await page.evaluate(() => window.fixture.interrupt());
    await dismiss();
    await page.evaluate(() => window.fixture.visit());
    await Promise.all([page.waitForRequest(host+'/data/parcel-codes/gb.json'),open.tap()]);
    await page.evaluate(() => window.fixture.leave());
    unlock();
    await dismiss();
    await open.tap();
    assert.equal(entries.length,3);
    await page.evaluate(() => window.fixture.visit());
    await open.tap();
    await cards.first().waitFor();
    await page.evaluate(() => window.fixture.replace());
    await dismiss();
    assert.deepEqual(entries,Array(4).fill('/data/parcel-codes/gb.json'));
    assert.deepEqual(await page.evaluate(() => window.fixture.release()),[1,0,999]);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Rendered locker sorting, touch, retries, travel and departure passed', english ? 'EN':'KO');
  }
} finally {
  await browser.close();
}
