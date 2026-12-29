// Exercise the real cities tab in the regional comparison fixture. The game
// hands movement and the map pin off at the boundary of this test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { fixture } from '../../design-principle/changes/regional-market/compare.mjs';

const read = file => readFileSync(new URL('../../'+file,import.meta.url),'utf8').replaceAll('\r\n','\n');
const quests = read('public/quests/quests.js');
const base = fixture(read,true,true);
const begin = 'const directoryOptions =';
const end = quests.indexOf('      }).catch(() => {});',quests.indexOf('appendCities(0);'));
assert.ok(base.script.includes(begin) && quests.indexOf(begin)>0 && end>quests.indexOf(begin));
const script = [
  base.script.split(begin)[0].replace('teleport=()=>{}',
    'teleport=(x,z,name)=>{window.arrivals.push({x,z,name});Object.assign(P,{x,z});}'),
  `window.arrivals=[];
  window.cd=cd;
  G.st={pos:P, mode:"walk"};
  const station=cd.rail.stations.find(s=>s.name==='문경');
  Object.assign(P,{x:station.x,z:station.z});
  const calls=window.calls={};
  for(const key of ['todayCard','railCards','photoCards','foodCards','cityPages','albumCard','reviewCard']) {
    const original=cd[key];
    if(!original)throw Error('Missing city card provider '+key);
    calls[key]=0;
    cd[key]=(...args)=>{calls[key]++;return original.apply(cd,args);};
  }
  window.mount=()=>{
    bodyEl.replaceChildren();
    const sm=cd.summary();`,
  quests.slice(quests.indexOf(begin),end),
  '};',
].join('\n');
const labels = JSON.parse(read('public/i18n/en.json'));
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
const lazy = /\/journey\/(?:district-tour-|rail-transfer-|connection-|heritage-directory\.js|market-directory\.js|tree-directory\.js|itinerary-directory\.js)|\/data\/(?:connection-local|heritage-local|market-directory)/;

async function check(en) {
  const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:en?{width:390,height:844}:{width:320,height:568}});
  const errors=[], requests=[];
  let release;
  const delayed = new Promise(resolve=>{release=resolve;});
  const label = k=>en?labels[k]:k;
  const body = page.locator('#q-body');
  const section = body.locator('#q-city-section');
  // The translation key includes the glyph. The production card renders
  // that glyph as a decorative line icon outside the accessible name.
  const button = text=>body.getByRole('button',{name:label(text).replace(/^(?:🧭|⏸) /u,''),exact:true}).first();
  const rail = page.locator('#rail-transfer-directory');
  const counts = ()=>page.evaluate(()=>({...window.calls}));
  const mount = ()=>page.evaluate(()=>window.mount());
  async function mountLocalized() {
    await page.addScriptTag({url:'/i18n/i18n.js'});
    if (en) await page.evaluate(()=>window.__i18n.enable());
    await mount();
  }
  async function circuit() {
    const dialog = page.locator('#district-tour-directory');
    const modules = ()=>requests.filter(p=>p.includes('/district-tour-'));
    const first = '암태도 기동삼거리 정류장', id = 'district:전남 신안군';
    const destination = ()=>page.evaluate(()=>window.__game.map.dest);
    async function choose(action) {
      await button('시군 순환 코스').click();
      const filters = dialog.locator('select');
      await filters.first().selectOption('강원');
      await dialog.getByRole('searchbox').fill(label(first));
      assert.equal(await dialog.locator('article').count(),0,'wrong province');
      await filters.first().selectOption('전남');
      await filters.last().selectOption('done');
      assert.equal(await dialog.locator('article').count(),0);
      await filters.last().selectOption('todo');
      assert.equal(await dialog.locator('article').count(),1);
      assert.equal(await dialog.locator('article strong').innerText(),label('전남 신안군'));
      if (en) assert.doesNotMatch(await dialog.innerText(),/[가-힣]/);
      assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await dialog.getByText(label(action),{exact:true}).click();
      await dialog.waitFor({state:'detached'});
    }
    assert.deepEqual(modules(),[]);
    await choose('첫 지점 표시');
    const pin = await destination();
    assert.equal(pin.label,first);
    assert.equal(await page.evaluate(()=>window.cd.tour.active),null);
    await page.evaluate(()=>{ window.__game.map.dest=null; });
    await mount();
    await choose('코스 시작');
    assert.deepEqual(await destination(),pin);
    assert.equal(await page.evaluate(()=>window.cd.tour.active.id),id);
    assert.equal(await page.evaluate(({x,z})=>window.cd.checkTour(x,z).n,pin),1);
    const next = await destination();
    assert.equal(next.label,'암태도 송곡 정류장');
    assert.equal(modules().filter(p=>p.endsWith('-data.js')).length,1);

    // Restore through real localStorage. Only route resolution needs to load.
    requests.length=0;
    await page.reload({timeout:90000});
    await page.waitForFunction(id=>window.cd?.tour.active?.id===id,id);
    await mountLocalized();
    assert.deepEqual(await page.evaluate(()=>window.cd.tour.got),[0]);
    assert.equal(await button('시군 순환 코스').count(),0);
    await page.evaluate(()=>{ window.__game.map.dest=null; });
    await button('🧭 다음 정류장 표시').click();
    assert.deepEqual(await destination(),next);
    await button('⏸ 저장하고 멈추기').click();
    assert.equal(await page.evaluate(()=>window.cd.tour.saved.active),null);
    assert.deepEqual(await page.evaluate(id=>window.cd.tour.saved.paused[id],id),[first]);
    await mount();
    await button('시군 순환 코스').waitFor();
    assert.deepEqual(modules().sort(),['/journey/district-tour-core.js','/journey/district-tour-data.js']);
  }
  async function layout() {
    assert.equal(await section.count(),1);
    const metrics = await body.evaluate(el=>({
      overflow:el.scrollWidth-el.clientWidth,
      cards:el.querySelectorAll('.qcard').length,
      outside:[...el.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().right>el.getBoundingClientRect().right+1).length,
    }));
    assert.ok(metrics.cards>0 && metrics.overflow<=1 && !metrics.outside,JSON.stringify(metrics));
    return metrics.cards;
  }
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const {origin,pathname:p}=new URL(route.request().url());
    if (origin!=='https://local.test') return route.abort();
    requests.push(p);
    if (p==='/') return route.fulfill({contentType:'text/html',body:base.html});
    if (p==='/quests/fixture.js') return route.fulfill({contentType:'text/javascript',body:script});
    if (p==='/journey/rail-transfer-directory.js') await delayed;
    if (!/^\/[a-z0-9-]+\/[a-z\d_./-]+\.(js|json|css)$/i.test(p) || p.includes('..')) return route.abort();
    const type = p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'application/json';
    return route.fulfill({contentType:type,body:read('public'+p)});
  });
  try {
    await page.clock.setFixedTime(new Date('2026-12-12T10:00:00+09:00'));
    await page.goto('https://local.test/',{timeout:90000});
    assert.deepEqual(errors,[]);
    await mountLocalized();
    assert.deepEqual(errors,[]);
    assert.equal(await section.count(),1,'cities section picker');
    assert.equal(await section.inputValue(),'overview');
    const keys = await section.locator('option').evaluateAll(a=>a.map(el=>el.value));
    assert.deepEqual(keys,['overview','stamps','routes','travel','play','records','all']);
    const sizes = {overview:await layout()};
    const initial = await counts();
    assert.equal(initial.todayCard,1);
    for (const key of ['railCards','photoCards','cityPages']) assert.equal(initial[key],0,key);
    await button('철도 환승 길찾기').waitFor();
    assert.deepEqual(requests.filter(p=>lazy.test(p)),[]);
    for (const key of keys.slice(1)) {
      const beforeCounts = await counts();
      await section.selectOption(key);
      sizes[key]=await layout();
      const afterCounts = await counts();
      for (const [provider,value] of [['railCards','routes'],['photoCards','travel'],['cityPages','stamps'],['reviewCard','records']]) {
        assert.equal(afterCounts[provider]-beforeCounts[provider],Number(value===key || key==='all'),key+' / '+provider);
      }
      if (key==='stamps') {
        const more = button('도시 더 보기');
        const before = sizes[key];
        await more.click();
        assert.equal(await layout(),before+18,'only one additional stamp page');
      }
    }
    const built = await counts();
    for (const key of ['railCards','photoCards','cityPages','albumCard','foodCards']) {
      assert.ok(built[key]>=2,'section and all should both invoke '+key);
    }
    assert.ok(sizes.all>sizes.overview);
    await section.selectOption('overview');
    assert.equal(await layout(),sizes.overview,'remove old groups');
    assert.deepEqual(requests.filter(p=>lazy.test(p)),[]);

    // Keep the request open, move to records, then allow the module to
    // resolve. Switching groups must invalidate the previous button click.
    const requested = page.waitForRequest('**/journey/rail-transfer-directory.js');
    await button('철도 환승 길찾기').click();
    const request = await requested;
    await section.selectOption('records');
    release();
    await page.evaluate(async url=>{
      await import(url);
      await new Promise(resolve=>requestAnimationFrame(resolve));
    },request.url());
    assert.equal(await rail.count(),0,'late import should not open a dialog');
    assert.equal(await section.inputValue(),'records');
    await section.selectOption('overview');

    // The first map pin must be an interchange. Reopening without moving
    // must offer the very same point, then advance only on arrival.
    const open = async()=>{
      await button('철도 환승 길찾기').click();
      await rail.waitFor();
      assert.equal(await rail.count(),1);
    };
    await open();
    const search=rail.locator('input[type=search]');
    await search.fill(en?'Beolgyo':'벌교역');
    await search.press('Enter');
    const rides = await rail.locator('article').count()-1;
    assert.equal(rides,4);
    if (en) assert.doesNotMatch(await rail.innerText(),/[가-힣]/);
    const actions = rail.locator('.md-actions button');
    await actions.first().click();
    await rail.waitFor({state:'detached'});
    const dest = await page.evaluate(()=>window.__game.map.dest);
    assert.ok(dest && dest.label!=='벌교' && dest.label!=='문경');
    for (let i=0;i<rides;i++) {
      await mount();
      await open();
      await actions.last().click();
      await rail.waitFor({state:'detached'});
      const arrivals = await page.evaluate(()=>window.arrivals);
      assert.equal(arrivals.length,i+1);
      if (i===0) assert.deepEqual(arrivals[0],{x:dest.x,z:dest.z,name:dest.label});
      if (i===rides-1) assert.equal(arrivals[i].name,'벌교');
    }
    await mount();
    await open();
    assert.equal(await actions.count(),0);
    await page.keyboard.press('Escape');
    await rail.waitFor({state:'detached'});
    assert.equal(requests.filter(p=>p.endsWith('/rail-transfer-directory.js')).length,1);
    assert.ok(!requests.some(p=>p.includes('/connection-local/')));
    await circuit();
    assert.deepEqual(errors,[]);
    console.log('[PASS]',en?'en':'ko',sizes,{rides});
  } finally { release(); await page.close(); }
}

try { await check(false); await check(true); }
finally { await browser.close(); }
