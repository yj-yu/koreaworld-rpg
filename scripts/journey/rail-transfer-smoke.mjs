// Chromium dialog in a narrow viewport. Uses no game server, local save or
// external requests. Report desktop timings separately from handset latency.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const root = new URL('../../public/',import.meta.url);
let bytes=0;
for (const n of ['core','pin','directory','picker']) {
  bytes+=gzipSync(readFileSync(new URL('journey/rail-transfer-'+n+'.js',root))).length;
}
assert.ok(bytes<9000,bytes+' gzip');
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const locale of ['ko','en']) {
    const page = await browser.newPage({viewport:{width:locale==='ko'?320:390,height:740},isMobile:true,hasTouch:true});
    const failures = [], requests = [];
    page.on('pageerror',e=>failures.push(e.message));
    await page.route('**/*',route=>{
      const u = new URL(route.request().url());
      requests.push(u.pathname);
      if (u.origin!=='https://local.test') return route.abort();
      if (u.pathname==='/') return route.fulfill({contentType:'text/html',body:
        '<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body></html>'});
      if (!/^\/(journey|i18n)\//.test(u.pathname)) return route.abort();
      return route.fulfill({path:fileURLToPath(new URL('.'+u.pathname,root))});
    });
    async function boot() {
      await page.goto('https://local.test/');
      await page.addScriptTag({url:'/i18n/i18n.js'});
      if (locale==='en') await page.evaluate(()=>window.__i18n.enable());
      await page.evaluate(async()=>{
        const {createRailCore} = await import('/journey/rail-core.js');
        const {RAIL_DATA} = await import('/journey/rail-data.js');
        const rail = createRailCore(RAIL_DATA,(a,b)=>[(b-126.978)*88237.38,(37.5665-a)*110950],{});
        const start = rail.stations.find(s=>s.name==='문경');
        window.calls = [];
        window.here = {x:start.x,z:start.z};
        window.rail = rail;
        window.planner = async()=>{
          const {openRailPlanner} = await import('/journey/rail-transfer-directory.js');
          openRailPlanner({
            position:window.here,
            mark:(x,z,n)=>window.calls.push(['mark',x,z,n]),
            travel:(x,z,n)=>window.calls.push(['travel',x,z,n]),
          },{rail});
        };
      });
    }
    await boot();
    assert.ok(!requests.some(p=>p.includes('rail-transfer')),'not requested at boot');
    const dialog = page.locator('#rail-transfer-directory');
    const open = ()=>page.evaluate(()=>window.planner());
    await page.evaluate(()=>{
      window.here={x:(126.83038-126.978)*88237.38,z:(37.5665-33.32272)*110950};
    });
    await open();
    const access = dialog.locator('.rail-access');
    const km = (await access.locator('strong').innerText()).match(/([\d.]+) km$/);
    assert.ok(km && Number(km[1])>100,'a station on the mainland is far from Jeju');
    assert.match(await access.innerText(),locale==='ko'?/도보와 배편/:/walks and ferries/);
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await page.evaluate(()=>{
      const distance=s=>Math.hypot(s.x-window.here.x,s.z-window.here.z);
      const home=window.rail.stations.slice().sort((a,b)=>distance(a)-distance(b))[0];
      Object.assign(window.here,{x:home.x,z:home.z});
    });
    await dialog.locator('.rail-access strong').filter({hasText:/ 0 m$/}).waitFor();
    await dialog.locator('.md-header button').click();
    await dialog.waitFor({state:'detached'});
    await page.evaluate(()=>{
      const station=window.rail.stations.find(s=>s.name==='문경');
      window.here={x:station.x,z:station.z};
    });
    await open();
    await open();
    assert.match(await access.innerText(),/ 0 m/);
    assert.equal(await dialog.count(),1);
    const search = dialog.locator('input[type=search]');
    await search.fill(locale==='ko'?'벌교역':'Beolgyo');
    await search.press('Enter');
    const n = (await dialog.locator('article').count())-1;
    assert.ok(n>=3);
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if (locale==='en') assert.doesNotMatch(await dialog.innerText(),/[가-힣]/);
    const controls = dialog.locator('.md-actions button');
    await controls.first().click();
    await dialog.waitFor({state:'detached'});
    const initial = await page.evaluate(()=>window.calls[0]);
    assert.equal(initial[0],'mark');
    // A reload leaves the route in this tab, not the citizen's save.
    await boot();
    for (let i=0;i<n;i++) {
      await open();
      if (i===1) {
        // At the first interchange the next stop must remain the same after
        // confirming either endpoint, even when the origin is now far away.
        const target = await controls.last().getAttribute('aria-label');
        const stations = dialog.locator('.md-filters button');
        for (const [index,query] of [[0,'문경역'],[1,'벌교역']]) {
          await stations.nth(index).click();
          await search.fill(query);
          await search.press('Enter');
          assert.equal(await controls.last().getAttribute('aria-label'),target);
        }
      }
      await controls.last().click();
      await dialog.waitFor({state:'detached'});
      const [kind,x,z,name] = await page.evaluate(()=>window.calls.at(-1));
      assert.equal(kind,'travel');
      if (i===0) assert.deepEqual([x,z,name],initial.slice(1));
      if (i===n-1) {
        assert.equal(name,'벌교');
        // Reopen just outside the station, then move inside. The first
        // request did not complete a journey until the position changed.
        await page.evaluate(pos=>{window.here=pos;},{x:x+251,z});
        await open();
        assert.equal(await controls.count(),2);
        await dialog.locator('.md-header button').click();
        await dialog.waitFor({state:'detached'});
      }
      await page.evaluate(pos=>{window.here=pos;},{x,z});
    }
    await open();
    assert.equal(await controls.count(),0);
    const buttons = dialog.locator('.md-filters button');
    await buttons.nth(2).click();
    await dialog.locator('select').selectOption('1');
    assert.equal(await controls.count(),2);
    await buttons.last().click();
    await search.waitFor();
    assert.deepEqual(await page.evaluate(()=>window.rail.saved),{});
    await dialog.locator('.md-header button').click();
    await dialog.waitFor({state:'detached'});
    const loads = requests.length;
    const stats = await page.evaluate(async()=>{
      const times=[];
      for (let i=0;i<16;i++) {
        const t = performance.now();
        await window.planner();
        const dialog = document.querySelector('dialog');
        if (!dialog.querySelector('input')) dialog.querySelectorAll('.md-filters button')[1].click();
        const search = dialog.querySelector('input');
        search.value = i%2?'Seoul':'부산역';
        search.dispatchEvent(new Event('input'));
        search.form.requestSubmit();
        dialog.getBoundingClientRect();
        times.push(performance.now()-t);
        const closed = new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));
        dialog.close();
        await closed;
      }
      times.sort((a,b)=>a-b);
      return {medianMs:times[8],dialogs:document.querySelectorAll('dialog').length};
    });
    assert.equal(stats.dialogs,0);
    assert.ok(!requests.slice(loads).some(p=>p.endsWith('.js') || p.endsWith('.json')));
    assert.deepEqual(failures,[]);
    console.log('[PASS]',locale,{bytes,n,...stats});
    await page.close();
  }
} finally {
  await browser.close();
}
