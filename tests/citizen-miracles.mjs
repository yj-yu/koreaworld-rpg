// Pure rules stay independent of NPC simulation and the browser. Actual click paths are
// exercised by the matching desktop/touch scenario in design-principle/citizen-miracles.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { letter, grant, needs, skills, followUp, activities, reflection, reusableCatalog } from '../public/god/prayer.js';
import { hydrateLifeState, rememberActivity } from '../public/life/life.js';

const data = JSON.parse(readFileSync('public/data/god/prayers.json'));
assert.equal(reusableCatalog(data), true);
assert.equal(reusableCatalog({}), false);
assert.equal(reusableCatalog({ ...data, rice:{ ...data.rice, answers:[null,null] } }), false);
assert.equal(reusableCatalog(Object.fromEntries(Object.entries(data).filter(([id]) => id !== 'post'))), false);
const life = JSON.parse(readFileSync('public/data/life.json'));
const en = JSON.parse(readFileSync('public/i18n/en.json'));
const day = '2026-12-31', tomorrow = '2027-01-01';
const person = { uuid:'kr:123', family_type:'혼자' };
const keys = life.needs.map(([id]) => id);
assert.deepEqual(Object.keys(needs).sort(), [...keys].sort());
const make = low => ({ room:{ w:0, f:0, it:[] }, owned:{ w:[0], f:[0] }, n:Object.fromEntries(keys.map(k => [k, k === low ? 13 : 80])) });
const seen = new Set();
for (const k of keys) {
  const state = make(k);
  for (const n of [person, { ...person, family_type:'3인 가구' }, { ...person, rel:[['other','f']] }]) {
    const a = letter(data,n,state,day);
    assert.deepEqual(letter(data,n,state,day),a);
    assert.equal(a.entry.need,k);
    assert.equal(state.miracle,undefined,'reading and cancelling leave no save');
    if (n === person) assert.ok(!['family','friend'].includes(a.id));
    seen.add(a.id);
    const b = letter(data,n,{ ...state, miracle:[day,a.id,0] },tomorrow);
    assert.notEqual(b.id,a.id);
    assert.equal(b.yesterday,a.entry.answers[0].tomorrow);
    seen.add(b.id);
  }
}
assert.deepEqual(seen,new Set(Object.keys(data)),'each story can be heard');
const wants = (info, key='soc') => letter(data,{ ...person,...info },make(key),day).id;
assert.equal(wants({ family_type:'부부 가구' }),'family');
assert.notEqual(letter(data,{...person,family_type:'부부 가구'},make('soc'),day,() => false).id,'family');
assert.equal(wants({ rel:[['friend','f']] }),'friend');
assert.ok(!['family','friend'].includes(wants({})));
assert.equal(wants({ hobbies_and_interests:'독서' },'fun'),'library');
assert.equal(wants({ hobbies_and_interests:'노래' },'fun'),'duet');

let count = 0;
let bytes = 0;
const activitiesSeen = new Set();
for (const [id,entry] of Object.entries(data)) {
  const [a,b] = entry.answers;
  assert.ok(en[entry.wish]);
  assert.notEqual(a.power,b.power);
  assert.notEqual(a.extra,b.extra);
  assert.notEqual(a.reply,b.reply);
  assert.notEqual(a.tomorrow,b.tomorrow);
  for (const [i,answer] of entry.answers.entries()) {
    const entries = [1,2,3].map(count => reflection({answer,count}));
    assert.equal(new Set(entries).size,3);
    for (const line of entries) assert.ok(en[line],line);
    for (const line of [answer.power,answer.reply,answer.tomorrow,answer.memory,activities[answer.activity]]) assert.ok(en[line],line);
    activitiesSeen.add(answer.activity);
    assert.ok(life.moodlets[answer.mood]?.[2] > 0);
    assert.ok(life.skills.some(([k,,name]) => k === answer.skill && skills[k] === name));
    const state = make(entry.need);
    const offer = { day,id,entry };
    const calls = [], subject = { state, apply(effect, text) {
      calls.push([effect,text]);
      assert.deepEqual(state.miracle,[day,id,i,answer.activity],'save includes the receipt');
      state.n[entry.need] = 100;
      return false; // storage failure: retry must only save, never reapply
    } };
    assert.equal(grant(subject,offer,i,tomorrow),undefined);
    assert.equal(grant(subject,offer,2,day),undefined);
    assert.equal(calls.length,0);
    assert.equal(grant(subject,offer,i,day).saved,false);
    assert.equal(grant(subject,offer,1-i,day),undefined);
    assert.deepEqual(calls,[[[answer.power,{[entry.need]:100,[answer.extra]:20},answer.mood,answer.skill,8],answer.reply]]);
    const reloaded = hydrateLifeState(make(),JSON.parse(JSON.stringify(state)),keys);
    assert.equal(letter(data,person,reloaded,day).reply,answer);
    assert.equal(letter(data,person,reloaded,tomorrow).yesterday,answer.tomorrow);
    assert.equal(letter(data,person,reloaded,'2027-01-02').yesterday,'');
    assert.equal(letter(data,person,reloaded,'2026-12-30').later,day);
    const action = answer.activity, play = (day,key=action) => rememberActivity(reloaded,key,day,'21:08','rain');
    assert.equal(followUp(data,reloaded,tomorrow).pending,answer);
    assert.equal(play(day,'possess'),undefined);
    assert.equal(play('2026-12-30'),undefined);
    assert.equal(play(day),1);
    assert.equal(play(day),undefined);
    assert.equal(letter(data,person,reloaded,tomorrow).yesterday,answer.memory);
    assert.deepEqual(followUp(data,reloaded,tomorrow),{done:true,pending:undefined,
      memory:{answer,date:day,time:'21:08',sky:'rain',count:1}});
    assert.equal(play(tomorrow),2);
    assert.equal(play(day),undefined);
    assert.equal(followUp(data,reloaded,day).memory,undefined,'hide later memories online');
    assert.equal(play('2027-01-03'),3);
    assert.equal(play('2027-01-04'),3);
    const {miracle,afterWish} = reloaded;
    bytes = Math.max(bytes,Buffer.byteLength(JSON.stringify({miracle,afterWish})));
    const next = action === 'cook' ? 'linen' : 'rice';
    reloaded.miracle = ['2027-01-05',next,0,data[next].answers[0].activity];
    assert.equal(play('2027-01-05'),3,'the old routine remains familiar until the new one happens');
    assert.equal(followUp(data,reloaded,'2027-01-05').pending,data[next].answers[0]);
    assert.equal(play('2027-01-05',reloaded.miracle[3]),1);
    assert.equal(followUp(data,reloaded,'2027-01-05').memory.answer,data[next].answers[0]);
    ++count;
  }
}
assert.deepEqual(activitiesSeen,new Set(Object.keys(activities)));
assert.ok(bytes <= 145);
const former = { ...make(), miracle:[day,'rice',0] };
const extended = { ...make(), miracle:[day,'rice',0,'cook','new'] };
assert.deepEqual(letter(data,person,extended,tomorrow),{newer:true});
assert.equal(grant({state:extended},{id:'rice',entry:data.rice,day:tomorrow},1,tomorrow),undefined);
assert.equal(extended.miracle[4],'new');
const morning = { ...make(), miracle:[day,'rice',0,'cook'] };
assert.equal(rememberActivity(morning,'cook',tomorrow,'08:00',''),1);
morning.miracle = [tomorrow,'snack',0,'cook'];
assert.equal(followUp(data,morning,tomorrow).pending,data.snack.answers[0]);
assert.equal(rememberActivity(morning,'cook',tomorrow,'19:25','snow'),0);
assert.equal(followUp(data,morning,tomorrow).done,true);
assert.deepEqual(morning.afterWish,[...morning.miracle,tomorrow,'19:25','snow',1]);
assert.equal(rememberActivity(morning,'cook',tomorrow,'19:45','rain'),undefined);
assert.equal(letter(data,person,former,day).reply,data.rice.answers[0]);
assert.equal(rememberActivity(former,'cook',day,'10:00'),undefined,'old receipt is inert');
for (const afterWish of [true,{},'old',[day,'rice',0,'cook',day,'10:00','',1,'future']]) {
  const state = { ...make(), miracle:[day,'rice',0,'cook'], afterWish };
  assert.equal(followUp(data,state,day).memory,undefined);
  assert.equal(rememberActivity(state,'cook',day,'10:00'),undefined);
  assert.equal(state.afterWish,afterWish);
}
console.log('[PASS] '+activitiesSeen.size+' activities, one memory, at most '+bytes+' bytes per saved citizen');
const old = hydrateLifeState(make(),{ n:{soc:1} },keys);
assert.equal(letter(data,person,old,day).entry.need,'soc');
assert.throws(() => letter({},person,old,day));
console.log('[PASS] Citizen wishes, '+count+' answers, old saves, replay, failed save and day rollover');

// Optional manual stress run. Supply the same checkout root URL used by the visual comparison.
// Collect after closing. Browser code caches can grow, so gate on retained UI and listeners,
// and show post-GC heap size as a measurement rather than a fixed limit across Chromium builds.
if (process.argv.includes('--browser')) {
  const url = process.argv[process.argv.indexOf('--browser')+1];
  if (!url?.startsWith('http')) throw Error('Use --browser <checkout root URL>');
  const { chromium } = await import('playwright');
  const { setup, views, kitchen } = await import('../design-principle/citizen-miracles.mjs');
  const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH || undefined });
  try {
    for (const lang of ['ko','en']) {
      const page = await browser.newPage({ viewport:{width:390,height:844}, hasTouch:true, isMobile:true, reducedMotion:'reduce' });
      const requests = [], errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('request', r => {
        const path = new URL(r.url()).pathname;
        if (/\/god\/(?:miracle(?:-view)?\.js|prayer\.js|after-wish\.js|prayers\.json)$/.test(path)) requests.push(path);
      });
      await setup(page,url,true);
      if (lang === 'en') {
        await page.addScriptTag({url:'i18n/i18n.js'});
        await page.evaluate(() => window.__i18n.enable());
      }
      await page.evaluate(() => window.__game.ui.close());
      // Install Playwright's selector helpers before measuring the first page.
      await page.locator('#mb-btn-power').waitFor();
      const cdp = await page.context().newCDPSession(page);
      async function sample(round) {
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        await cdp.send('HeapProfiler.collectGarbage');
        const { nodes, jsEventListeners } = await cdp.send('Memory.getDOMCounters');
        const { usedSize } = await cdp.send('Runtime.getHeapUsage');
        console.log(lang, { round, nodes, jsEventListeners, usedSize });
        return { nodes, jsEventListeners };
      }
      await sample(0);
      assert.deepEqual(requests,[]);
      let warm;
      for (let i = 1; i <= 120; ++i) {
        await page.evaluate(() => window.__god.miracle(document.getElementById('mb-btn-power')));
        await page.locator('#god-miracle fieldset').waitFor({ timeout:10000 });
        await page.evaluate(async i => {
          const dialog = document.getElementById('god-miracle'), state = window.__game.life.state;
          const before = state.miracle, ok = dialog.querySelector('button.primary');
          const confirm = i % 2 === 0;
          if (i > 2 && !dialog.querySelector('.yesterday')) throw Error('Missing follow-up');
          dialog.querySelectorAll('input')[Math.floor(i / 2) % 2].click();
          if (confirm) {
            ok.click();
            ok.click();
            if (before === state.miracle || !dialog.classList.contains('answered')) throw Error('Grant failed');
          }
          dialog.querySelector('header button').click();
          if (!confirm && before !== state.miracle) throw Error('Cancelling spent the wish');
          if (dialog.isConnected) throw Error('Dialog still mounted');
          if (confirm) (await import('./lib/game-day.js')).nextGameDay();
        },i);
        if (i === 20) warm = await sample(i);
      }
      const end = await sample(120);
      assert.ok(end.nodes <= warm.nodes && end.jsEventListeners <= warm.jsEventListeners);
      assert.equal(requests.filter(p => p.endsWith('.js')).length,4);
      // Keep a live reference like the reply does. The diary can borrow that
      // exact object. Once closed, a cancelled reader must not receive it.
      assert.equal(await page.evaluate(async () => {
        const { letters } = await import('./god/after-wish.js');
        const reader = new AbortController();
        const a = await letters(reader.signal), b = await letters(reader.signal);
        reader.abort();
        try { await letters(reader.signal); }
        catch (err) { return err.name === 'AbortError' && a === b; }
        return false;
      }), true);
      // Adding a fifth power must leave the other four tappable on short and narrow screens.
      const power = page.locator('#mb-btn-power');
      for (const [width,height] of [views.compact, [320,480], views.landscape, views.fold]) {
        await page.setViewportSize({ width,height });
        await page.evaluate(() => window.__game.mobile.update(0));
        await power.tap();
        const visible = await page.locator('#mb-powers button').evaluateAll(buttons => buttons.filter(b => {
          const r = b.getBoundingClientRect();
          return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight &&
            r.height >= 44 && b.scrollWidth <= b.clientWidth &&
            b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
        }).map(b => b.dataset.power));
        assert.deepEqual(visible, ['suit','warp','time','sky','miracle'], lang+' '+width+'x'+height);
        await page.locator('#mb-powers [data-power=miracle]').tap();
        const dialog = page.locator('#god-miracle');
        await dialog.locator('label').first().tap();
        assert.ok(await dialog.locator('button.primary').evaluate(b => {
          const r = b.getBoundingClientRect();
          return [r.top + 1, r.bottom - 1].every(y => b.contains(document.elementFromPoint(r.left + r.width / 2, y)));
        }), 'Confirm is clipped at '+width+'x'+height);
        await dialog.locator('footer button').first().tap();
      }
      // A phone may dispatch its compatibility click much later than pointerup.
      // The same tap must not toggle twice, nor swallow the next keyboard press.
      await page.clock.install();
      const point = { pointerType:'touch', pointerId:2 };
      await power.dispatchEvent('pointerdown', point);
      await power.dispatchEvent('pointerup', point);
      await page.clock.fastForward(900);
      await power.dispatchEvent('click', { ...point, detail:1 });
      assert.equal(await power.getAttribute('aria-expanded'), 'true', 'a delayed click closed Powers');
      await power.tap();
      assert.equal(await power.getAttribute('aria-expanded'), 'false');
      await power.press('Enter');
      assert.equal(await power.getAttribute('aria-expanded'), 'true', 'Enter after a touch was ignored');
      await power.press('Space');
      assert.equal(await power.getAttribute('aria-expanded'), 'false');
      await page.setViewportSize({width:390,height:844});
      // Real life listeners, fixture citizens. Exercise a clock change, automatic
      // activities, a different body and restoration through the usual owner.
      await page.evaluate(async () => {
        const {switchTo} = await import('./god/body.js');
        const {gameDay,nextGameDay} = await import('./lib/game-day.js');
        const g = window.__game, life = g.life, s = life.state;
        const move = uuid => {
          const n = {uuid,displayName:'김지윤',age:31};
          g.npc.life = {n}; switchTo(uuid,n);
        };
        move('testA');
        g.clockH = () => 21.25;
        g.weather = {mode:'snow'};
        s.miracle = [gameDay(),'post',0,'talk'];
        for (const d of [{u:'testB'},{spoken:true,u:'testA'},{spoken:true,u:'testB',slot:1}]) life.act('talk',d);
        if (s.afterWish) throw Error('Automatic greeting or self-talk counted');
        life.act('talk',{spoken:true,u:'testB'});
        if (s.afterWish?.[3] !== 'talk') throw Error('Conversation did not count');
        nextGameDay();
        s.miracle = [gameDay(),'library',0,'read'];
        life.act('read',{slot:1}); life.act('read',{routine:true}); life.act('read',{work:true});
        if (s.afterWish?.[3] !== 'talk') throw Error('An automatic action replaced the memory');
        life.act('read');
        const first = JSON.stringify(s.afterWish);
        life.act('read');
        if (JSON.stringify(s.afterWish) !== first) throw Error('Two readings on one day');
        move('testB');
        if (s.miracle || s.afterWish) throw Error('Memory crossed bodies');
        move('testA');
        if (JSON.stringify(s.afterWish) !== first) throw Error('Did not find the first person again');
        nextGameDay(); life.act('read');
        if (s.afterWish?.[7] !== 2 || !s.ml.cozy) throw Error('Second day was not recognized');
        await life.open('diary');
      });
      const diary = page.locator('#life-win .lf-keepsake');
      await diary.waitFor();
      const text = await diary.innerText();
      assert.ok(text.includes('21:15') && text.includes(lang === 'ko' ? '눈' : 'Snow'),text);
      if (lang === 'en') assert.doesNotMatch(text,/[가-힣]/);
      const later = reflection({answer:data.library.answers[0],count:2});
      assert.ok(text.includes(lang === 'ko' ? later : en[later]));
      assert.equal(await diary.locator('svg').count(),1);
      await page.evaluate(async () => {
        const g = window.__game;
        g.life.close();
        if (document.querySelector('.lf-wish')) throw Error('Diary retained a closed invitation');
        const {nextGameDay} = await import('./lib/game-day.js');
        nextGameDay();
        g.clockH = () => 10;
        g.weather.mode = 'clear';
        g.life.act('read');
        await g.life.open('diary');
      });
      await page.locator('#life-win .lf-keepsake.day').waitFor();
      const third = reflection({answer:data.library.answers[0],count:3});
      assert.ok((await diary.innerText()).includes(lang === 'ko' ? third : en[third]));
      // The production screen wrapper keeps the clock current while open.
      // A mounted but hidden shell must not keep a timer or the old pages.
      const clocks = await page.evaluate(async () => {
        const start = window.setInterval, stop = window.clearInterval, active = new Set();
        const life = window.__game.life;
        life.close();
        window.setInterval = (...args) => { const id = start(...args); active.add(id); return id; };
        window.clearInterval = id => { active.delete(id); stop(id); };
        try {
          for (let i = 0; i < 20; ++i) await life.open('diary');
          const shown = active.size;
          const wrapped = !!document.querySelector('#life-win.world .world-foot');
          life.close();
          return {wrapped,shown,closed:active.size};
        } finally { window.setInterval = start; window.clearInterval = stop; }
      });
      assert.ok(clocks.wrapped && clocks.shown <= 1 && clocks.closed === 0, JSON.stringify(clocks));
      // The translation layer keeps sources for switching languages. Only a
      // connected view can still need them. Exercise the illustrated page too.
      let firstDiary;
      for (let i = 1; i <= 55; ++i) {
        await page.evaluate(() => window.__game.life.open('diary'));
        await diary.waitFor();
        await page.evaluate(() => window.__game.life.close());
        if (i === 5) firstDiary = await sample('diary 5');
      }
      const lastDiary = await sample('diary 55');
      assert.ok(lastDiary.nodes <= firstDiary.nodes && lastDiary.jsEventListeners <= firstDiary.jsEventListeners,
        'Retained diary elements or handlers in ' + lang);
      // Resuming from the diary must not pay, speak, open a stale destination
      // or replace an active route. Actual play is what earns a memory.
      await page.evaluate(async () => {
        const g = window.__game, {gameDay} = await import('./lib/game-day.js');
        g.life.close();
        g.life.state.miracle = [gameDay(),'post',0,'talk'];
        g.npc.life.n.rel = [['testA','f'],['testB','f']];
        g.npc.who = id => id === 'testB';
        g.openNpc = id => { g.met = id; return true; };
        await g.life.open('diary');
      });
      await page.locator('.lf-next button.follow').waitFor();
      await page.evaluate(async () => {
        const stale = document.querySelector('.lf-next button.follow');
        (await import('./lib/game-day.js')).nextGameDay();
        if (stale.isConnected) throw Error('Invitation stayed on the old date');
        stale.click();
        if (window.__game.met) throw Error('A closed invitation started a conversation');
      });
      await page.locator('.lf-next button.follow').tap();
      assert.deepEqual(await page.evaluate(() => {
        const g = window.__game;
        return [g.met, g.life.isOpen, g.life.state.afterWish[3], g.life.state.afterWish[7]];
      }),['testB',false,'read',3]);
      await page.evaluate(async () => {
        const { gameDay } = await import('./lib/game-day.js');
        const g = window.__game;
        g.life.state.miracle = [gameDay(),'shoes',1,'fit'];
        g.ensureInteract = async () => ({findOpenShop:kind => ({kind,x:1,z:5,name:'Gym'})});
        g.phone = async () => ({nav:g.inUse,setNav:d => { g.dest = d; }});
        g.inUse = true;
        await g.life.open('diary');
      });
      await page.locator('.lf-next button.follow').tap();
      await page.evaluate(async () => {
        const g = window.__game;
        if (g.dest || g.life.isOpen) throw Error('Interrupted a route');
        g.inUse = false;
        await g.life.open('diary');
      });
      await page.locator('.lf-next button.follow').tap();
      assert.deepEqual(await page.evaluate(() => {
        const g = window.__game;
        return [g.dest.kind,g.life.state.afterWish[3]];
      }),['gym','read']);
      await page.evaluate(async () => {
        const g = window.__game;
        g.dest = null;
        g.ensureInteract = () => new Promise(resolve => { g.finishShop = resolve; });
        await g.life.open('diary');
      });
      await page.locator('.lf-next button.follow').tap();
      await page.evaluate(() => {
        const g = window.__game;
        g.npc.life = {n:{uuid:'other'}};
        g.finishShop({findOpenShop:() => ({kind:'gym'})});
      });
      assert.equal(await page.evaluate(() => window.__game.dest),null,'late route crossed citizens');
      await page.evaluate(() => window.__game.life.close());
      await kitchen(page);
      for (const [width,height] of [views.mobile,views.compact,views.fold,views.landscape]) {
        await page.setViewportSize({width,height});
        await page.waitForFunction(() => [...document.querySelectorAll('#hm-menu.on button')].every(b => {
          const r = b.getBoundingClientRect();
          return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth &&
            b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }),null,{timeout:4000});
      }
      assert.match(await page.locator('#hm-menu').innerText(),/3,000/);
      await page.evaluate(() => window.__game.ui.open());
      assert.equal(await page.locator('#hm-menu').isVisible(),false,'indoor menu must yield to other panels');
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('[PASS] On-demand loading, 120 letter and 55 diary cycles per language, no growth in UI or handlers, five reachable powers, delayed taps and keyboard input');
  } finally { await browser.close(); }
}

// Optional production playback, separate from the fast rule test and isolated
// screen fixture. Use the citizen picker, actual home, kitchen, wallet and diary.
// node tests/citizen-miracles.mjs --play http://127.0.0.1:4173/ [--family] [--shots DIR]
if (process.argv.includes('--play')) {
  const { chromium } = await import('playwright');
  const family = process.argv.includes('--family'), shots = process.argv.indexOf('--shots');
  const root = new URL(process.argv[process.argv.indexOf('--play') + 1]);
  assert.equal(root.hostname,'127.0.0.1','the game enables its test citizen picker on loopback');
  root.search = '?spawn=life&touch=1&lite=1&server=off&lang=ko';
  const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  try {
    const p = await browser.newPage({viewport:{width:430,height:932},hasTouch:true,isMobile:true,
      locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
    const errors = [], photos = shots > 0 && process.argv[shots+1];
    const see = async name => {
      if (!photos) return;
      await p.screenshot({path:photos + '/' + name + '.png'});
      console.log('Captured',name);
    };
    let dishes = 0;
    p.on('request',r => { if (new URL(r.url()).pathname.endsWith('/home/meal.js')) dishes++; });
    p.on('pageerror',err => errors.push(err.message));
    p.on('console',m => { if (m.text().startsWith('[npc-ui] off')) errors.push(m.text()); });
    p.setDefaultTimeout(390000);
    // Check the touch target against other overlays, including the menu's own modal class.
    const point = async selector => {
      const handle = await p.waitForFunction(selector => {
        const b = document.querySelector(selector);
        if (!b || b.disabled) return false;
        const r = b.getBoundingClientRect(), x = r.x+r.width/2, y = r.y+r.height/2;
        return b.contains(document.elementFromPoint(x,y)) && [x,y];
      },selector,{polling:360});
      try { return await handle.jsonValue(); } finally { await handle.dispose(); }
    };
    const tap = async selector => p.touchscreen.tap(...await point(selector));
    const notes = async () => {
      await tap('#life-pill');
      await tap('#life-win.on nav button:nth-child(5)');
    };
    const wallet = () => p.evaluate(() => window.__game.quests.state.won);
    await p.goto(root.href,{waitUntil:'domcontentloaded'});
    await tap('#start');
    await tap('#koop-me.on button.y');
    await tap('#ui-coach.open #uc-skip');
    await p.waitForFunction(() => document.querySelector('#god-wish.min .chip') && !!window.__game.life?.state?.n);
    if (family) {
      // Select a real schedule with an empty lunch hour and a shared evening.
      // The test never inserts relatives, changes a plan or teleports anyone home.
      const owner = await p.evaluate(async () => {
        const N = window.__game.npc, F = await import(new URL('god/family.js',document.baseURI));
        const picked = N.citizens.find(n => {
          if (n.fam || !n.anchors?.home || n.uuid === N.life.n.uuid || n.age < 24 || n.age > 68) return false;
          const people = F.famCitizens(n,N.citizens,{rest:N.rest});
          return !people.some(c => F.famHomeAt(c,13.4)) &&
            people.some(c => F.famHomeAt(c,19.9) && F.famHomeAt(c,20.5));
        });
        if (!picked) throw Error('No household with a shared evening in this sample');
        await N.liveAs(picked,1,13.25);
        return picked.uuid;
      });
      await p.waitForFunction(id => window.__game.npc.life?.n.uuid === id && window.__game.life.hasFamily(),owner);
    }
    await p.evaluate(together => {
      const {life} = window.__game;
      Object.assign(life.state.n,{hun:together ? 75 : 1,ene:75,fun:75,soc:together ? 1 : 75,hyg:75});
      life.save();
    },family);
    await tap('#mb-btn-power');
    await tap('#mb-powers [data-power=miracle]');
    await tap('#god-miracle label');
    await see('choice');
    await tap('#god-miracle button.primary');
    await point('#god-miracle.answered .follow');
    assert.equal(await p.evaluate(() => window.__game.life.state.miracle[3]),family ? 'family' : 'cook');
    await see('reply');
    await tap('#god-miracle.answered .follow');
    if (family) {
      await p.waitForFunction(() => window.__game.home?.active && !document.querySelector('#room-transition'));
      assert.equal(await p.evaluate(() => window.__game.home.fam().length),0);
      await see('day');
      await p.evaluate(() => window.__game.npc.skipBand(20));
      await p.waitForFunction(() => {
        const g = window.__game;
        return g.clockH() >= 19.8 && !g.npc.life.ffHold && g.home.fam().length > 0;
      });
      assert.ok(await p.evaluate(() => {
        const g = window.__game;
        return g.home.room.fam.every(f => g.npc.guests.includes(f.q) && g.npc.hide.has(f.q.id));
      }));
      await see('return');
      await notes();
      await tap('#life-win .lf-next button.follow');
    }
    await point('#hm-menu.on [data-i]');
    await see('kitchen');
    const before = await wallet();
    await tap('#hm-menu.on [data-cancel]');
    await p.waitForFunction(() => !document.querySelector('#hm-menu.on'));
    assert.equal(await wallet(),before);
    assert.equal(await p.evaluate(() => !!(window.__game.life.state.afterWish || window.__game.home.room.meal)),false);
    assert.equal(dishes,0,'the table is not loaded on arrival or cancellation');
    await notes();
    await point('#life-win .lf-next button.follow');
    await see('plan');
    await tap('#life-win .lf-next button.follow');
    await tap('#hm-menu.on [data-i]');
    await p.waitForFunction(() => window.__game.home.room?.meal);
    assert.equal(dishes,1);
    assert.ok(await p.evaluate(() => !!window.__game.home.room.scene.getObjectByName('home-meal')?.isInstancedMesh));
    const {cookCost} = JSON.parse(readFileSync('public/data/life-ui.json'));
    assert.equal(before - await wallet(),cookCost);
    if (family) {
      assert.ok(await p.evaluate(() => !window.__game.life.state.afterWish),'cooking alone is not a shared dinner');
      await point('#hm-menu.on [data-i]');
      await p.waitForFunction(() => window.__game.home.room.fam.some(f => f.mode === 'sit' && /^chair/.test(f.seat?.id)));
      await see('table');
      await tap('#hm-menu.on [data-i]');
      if (photos) {
        // Check the submitted instance matrices, not just the animation request.
        await p.waitForFunction(() => {
          const g = window.__game, room = g.home.room;
          if (room.act?.fx !== 'eat' || room.act.t < 1.5) return false;
          const pose = g.st.seat?.doing, other = room.fam.find(f => f.q.spoon && f.mode === 'sit');
          const mesh = room.scene.getObjectByName('home-meal');
          const up = s => s && mesh?.instanceMatrix.array[16*(s.index+1)+13] > .12;
          return pose?.do === 'spoon' && other && other.q.tableYaw === other.seat.seat.yaw &&
            pose.arg.index !== other.q.spoon.index && up(pose.arg) && up(other.q.spoon);
        }, null, {polling:120,timeout:90000});
        await see('eating');
      }
      await p.waitForFunction(() => window.__game.life.state.afterWish?.[3] === 'family');
      assert.ok(await p.evaluate(() => !window.__game.home.room.scene.getObjectByName('home-meal')));
      assert.equal(before - await wallet(),cookCost);
    } else assert.equal(await p.evaluate(() => window.__game.life.state.afterWish?.[3]),'cook');
    await see('home');
    await notes();
    await p.locator('#life-win .lf-keepsake').waitFor();
    assert.equal(await p.locator('#life-win .lf-next').count(),0);
    await see('diary');
    if (family) {
      const reaction = await p.evaluate(() => {
        const g = window.__game;
        g.life.close();
        const index = g.home.room.fam.filter(f => !f.leaving).findIndex(f => /^chair/.test(f.seat?.id));
        const original = g.toast;
        let words;
        g.toast = text => { words = text; original(text); };
        try { g.home.talk(index); } finally { g.toast = original; }
        return [words,g.life.state.afterWish[7]];
      });
      assert.match(reaction[0],/맛있어요|얼굴도 보고|밥 한 그릇/);
      assert.equal(reaction[1],1);
    } else {
      await p.evaluate(() => window.__game.life.close());
      await tap('#hm-ui button[data-u="0"]');
      await p.waitForFunction(() => !window.__game.home.active);
      assert(await p.evaluate(() => window.__game.enterHome()));
      assert(await p.evaluate(() => {
        const c = window.__game.home.room;
        return c.meal && c.scene.getObjectByName('home-meal')?.isInstancedMesh && !c.steam.at;
      }), 'the paid meal is waiting on the table after re-entry');
      assert.equal(before - await wallet(),cookCost);
      assert.equal(dishes,1);
    }
    assert.deepEqual(errors,[]);
    console.log('[PASS] Touch controls, cancellation, diary, one payment, meal and memory',family ? 'with a returning relative' : '');
  } catch (error) {
    if (shots > 0) await browser.contexts()[0]?.pages()[0]?.screenshot({path:process.argv[shots+1]+'/failure.png'}).catch(() => {});
    throw error;
  } finally { await browser.close(); }
}
