// node tests/citizen-drawer.mjs with Playwright. Render the actual drawer without loading the 3D world.
import { python } from '../scripts/lib/python.mjs';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

// CI installs Python Playwright for boot-smoke. Use its matching bundled
// Node driver and browser when there is no standalone Playwright install.
const require = createRequire(import.meta.url);
function driver() {
  try { return require.resolve('playwright'); } catch {
    return execFileSync(python, ['-c',
      "import pathlib, playwright; print(pathlib.Path(playwright.__file__).parent / 'driver' / 'package')"
    ], { encoding:'utf8' }).trim();
  }
}
const { chromium } = require(driver());
const chrome = '/usr/bin/google-chrome';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined) });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const styles = readFileSync('index.html', 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1] +
    '\n' + readFileSync('src/ui/map.css', 'utf8');
  const base = 'http://localhost/';
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(base).origin) return route.abort();
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body:
      `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>${styles}</style><body class="mb-touch"><div id="npc-drawer"></div>` });
    const asset = path.resolve('public', '.' + url.pathname);
    return asset.startsWith(path.resolve('public') + path.sep) ? route.fulfill({ path: asset }) : route.abort();
  });
  await page.goto(base);
  for (const file of ['src/ui/ui.css', 'src/npc/npc.css', 'src/mobile-touch.css', 'src/ui/panels.css']) await page.addStyleTag({ path: file });
  // Fast-forward at work can ease a need. It has no conversation partner.
  const company = await page.evaluate(async()=>{
    const W = await import('./god/wish.js'), n = {uuid:'work-break',displayName:'하윤',age:35,anchors:{}};
    const npc = {life:{n}}, s = {};
    window.__god = {s,sv(){}};
    let world = 'a'.repeat(32);
    const G = window.__game = {npc,clockH:()=>12,st:{mode:'walk',pos:{x:0,z:0}},nationsim:{communityId:()=>world}};
    const life = await (await import('./life/life.js')).createLife({G});
    life.state.n.soc = 15;
    const dates = await import('./lib/game-day.js');
    const day = dates.addDays(dates.realKey(), 1);
    dates.setGameDay(day, true);
    try {
      const title = await W.start({n,npc,hr:12,sit:'lonely',fill:x=>x,v:{}});
      const chip = () => [...document.querySelectorAll('#god-wish .sw')].find(x=>x.textContent.includes('수다'));
      if (!chip() || !title?.includes('얘기')) throw Error('expected two wishes for conversation');
      const send = d => {
        dispatchEvent(new CustomEvent('koop:act',{detail:{fx:'talk',...d}}));
        return [s.wn||0,chip().classList.contains('ok')];
      };
      // Loading the wishes can take long enough for the ordinary needs tick.
      const beforeBreak = life.state.n.soc;
      const pause = send({work:1,slot:1,w:.5});
      if (life.state.n.soc !== beforeBreak + 6) throw Error('keep the rest break during work');
      const wishes = [pause,send({u:n.uuid}),send({u:'neighbour'}),send({u:'another neighbour'})];
      const people = life.state.cnt.talkU, start = people.length;
      const counts = [];
      for (const key of ['a','a','b','a']) {
        world = key.repeat(32);
        send({u:'nsim:41:0'});
        send({u:'neighbour'});
        counts.push(people.length - start);
      }
      const first = [s.w[n.uuid],s.wd[day],s.b[n.uuid]];
      // A second neighbour already received a visit today. Fulfil their
      // wish too, keeping the count of people and days spent together.
      const other = {...n,uuid:'work-break-visited'};
      npc.life = {n:other};
      s.vt = {[other.uuid]:[day,'open']};
      s.b[other.uuid] = [2,day];
      s.wd[day]++;
      await W.start({n:other,npc,hr:12,sit:'lonely',fill:x=>x,v:{}});
      dispatchEvent(new CustomEvent('koop:act',{detail:{fx:'talk',u:'neighbour'}}));
      return {wishes,counts,day,first,at:s.w[other.uuid],people:s.wd[day],bond:s.b[other.uuid],story:s.t[other.uuid][0]};
    } finally { W.stop(); }
  });
  assert.deepEqual(company.first,[company.day,1,[1,company.day]],'first wish counts on the game calendar');
  assert.deepEqual([company.at,company.story,company.people,company.bond],
    [company.day,company.day,2,[2,company.day]],'one day of friendship on the game calendar');
  assert.deepEqual(company.counts,[1,1,2,2],'two worlds with resident 41, one regular neighbour');
  assert.deepEqual(company.wishes,[[0,false],[0,false],[1,true],[1,true]],'only a conversation with somebody else fulfils either wish');
  await page.goto(base);
  const dinner = await page.evaluate(async () => {
    const W = await import('./god/wish.js');
    const n = { uuid:'', displayName:'하윤', age:35, family_type:'3인 가구', anchors:{home:{lat:0,lon:0}} };
    const npc = { life:{ n } }, s = {}, pos = {x:0,z:0};
    const G = window.__game = { npc, clockH:()=>14, st:{pos, mode:'walk', onGround:true},
      manifest:{origin:{lat:0,lon:0,kx:1,kz:1}} };
    window.__god = {s, sv(){}};
    const phone = 'seoulworld-rpg.phone.v1';
    const move = (x, fam = ['sp']) => localStorage.setItem(phone, JSON.stringify({home:{x,z:0},fam}));
    move(0);
    const life = await (await import('./life/life.js')).createLife({G});
    Object.assign(life.state.n, {hun:10, soc:90, hyg:90, fun:90});
    const args = { n, npc, hr:14, sit:'st_family', v:{}, fill:x=>x };
    // Choose the same wish on every calendar date without a test override in the picker.
    for (const key of ['a','b']) {
      n.uuid = 'hm' + key;
      if ((await W.preview(args))?.includes('가족이랑')) break;
    }
    const real = window.setInterval, realSet = Storage.prototype.setItem;
    let tick;
    try {
      window.setInterval = (fn,ms) => ms === 1000 ? (tick = fn, 0) : real(fn,ms);
      const title = await W.start(args);
      if (!title?.includes('가족이랑')) throw Error('missing family meal');
      const wantsFood = () => [...document.querySelectorAll('#god-wish .sw')].find(x => x.textContent.includes('뭐라도'))?.classList.contains('ok');
      const states = [], record = () => states.push([s.wn || 0, wantsFood()]);
      for (let i=0; i<30; i++) tick();
      record();
      const use = k => life.apply([k, {}, null, null, 0], k, k);
      const room = {visit:true};
      G.home = {active:true,room,fam:()=>[{}]};
      use('family'); record();
      room.visit = false;
      const guide = [];
      document.querySelector('#god-wish.min .chip')?.click();
      G.home.approach = async (k, valid, together) => { guide.push([k,valid(),together]); return false; };
      const ask = async () => { tick(); document.querySelector('#god-wish .au').click(); await Promise.resolve(); };
      await ask();
      room.meal = true;
      await ask();
      Storage.prototype.setItem = () => { throw Error('storage full'); };
      use('family'); record();
      Storage.prototype.setItem = realSet;
      use('cook'); record();
      use('eat'); record();
      const owner = npc.life;
      npc.life = {n};
      use('family'); record();
      npc.life = owner;
      use('family'); use('family'); record();
      W.stop();
      G.clockH = () => 23;
      pos.x = 90;
      await W.start(args); // the big wish is done, the small ones remain
      const rest = () => [...document.querySelectorAll('#god-wish .sw')].find(x => x.textContent.includes('눕고'))?.classList.contains('ok');
      pos.x = 0;
      for (let i=0; i<25; i++) tick();
      const sleep = [rest()];
      use('nap'); sleep.push(rest());
      W.stop();
      move(88, []);
      delete s.w[n.uuid];
      const alone = await W.preview(args);
      move(88);
      await W.start(args);
      const door = G.wishAt?.x;
      move(99);
      dispatchEvent(new CustomEvent('koop:own-home',{detail:life.home()}));
      return {states, alone, door, moved:G.wishAt?.x, guide, sleep};
    } finally {
      W.stop();
      window.setInterval = real;
      Storage.prototype.setItem = realSet;
      localStorage.removeItem(phone);
    }
  });
  assert.deepEqual(dinner.states,[[0,false],[0,false],[0,false],[0,false],[0,true],[0,true],[1,true]],
    'standing outside, visiting, failed save, cooking, eating alone, another life, then one shared table');
  assert.ok(!dinner.alone?.includes('가족이랑'));
  assert.deepEqual(dinner.sleep,[false,true],'a nap, even when only small wishes remain');
  assert.deepEqual(dinner.guide,[['cook',true,true],['eatHome',true,true]],'offer the stove or the set table');
  assert.equal(dinner.moved,99,'the active wish follows a move');
  assert.equal(dinner.door,88,'guide to the current home after moving');
  await page.goto(base);
  for (const file of ['src/ui/ui.css', 'src/npc/npc.css', 'src/mobile-touch.css', 'src/ui/panels.css']) await page.addStyleTag({ path: file });
  await page.evaluate(()=>localStorage.removeItem('seoulworld-rpg.life.v1'));
  const setupDrawer = async ({id,at,bonds,conversation,wishes,regional,neighbours,reunions} = {}) => {
    const core = await import('./npc/core.js'), { create } = await import('./npc/npc-ui.js');
    const { citizenMemory, leaveMeeting } = await import('./npc/citizen-memory.js');
    const load = file => fetch('data/' + file + '.json').then(r => r.json());
    window.__koopLib = { Dist: { SEOUL_HERO_LANDMARKS: (await load('world-static')).heroLandmarks } };
    const { destinations } = await import('./npc/outing.js');
    const T = await load('npc/templates'), { ui } = T;
    core.setNpcTemplates(T);
    const { k: NK, id: NID, t: NT } = (await load('streamer-shaders')).ui.npc;
    const {citizens} = await load('npc/seoul-citizens'), {plans,rel} = await load('npc/routines');
    const friends = ['신혜란','이준엽'].map(name => citizens.find(n => n.displayName === name && n.districtShort === '마포구'));
    const [npc,friend] = id ? [citizens.find(n => n.uuid === id),friends[1]] : friends;
    if (!friends.includes(npc)) friends.push(npc);
    for (const n of friends) Object.assign(n,{plan:plans[n.uuid],rel:rel[n.uuid]});
    const here = npc.anchors.home, actor = { npc, x: 1, y: 0, z: 0, activity: 'lunch_local', target: here };
    const toX = lon => (lon - here.lon)*88100, toZ = lat => (here.lat - lat)*111000;
    const pos = { x:0, y:0, z:0 };
    const S = { active: [actor], crowd: [], citizens: friends, curGu: npc.districtShort, lastPX: 0, lastPZ: 0, speedMult: 1 };
    const drawerEl = document.getElementById('npc-drawer'), el = id => document.getElementById('ni-' + id);
    const { memoryStorage } = await import('./npc/memory-storage.js');
    const store = memoryStorage(neighbours ? 'drawer-visit' : reunions ? 'drawer-reunions' : 'drawer-test',k => JSON.parse(localStorage.getItem(k)),
      (k,v) => localStorage.setItem(k,JSON.stringify(v)));
    const memory = new core.MemoryStream(), social = new core.SocialEngine({ journal: store.reload() });
    const bondBook = {}, noop = () => {}, chatMap = new Map(), packets = [];
    if (conversation?.c) {
      chatMap.set(npc.uuid,conversation.c.map(m => ({...m,o:1})));
      bondBook[npc.uuid] = {bond:conversation.bond};
    }
    const Bridge = !conversation ? core.NemotronBridge : class extends core.NemotronBridge {
      generateDialogue(p) {
        packets.push(JSON.stringify(p));
        return super.generateDialogue(p);
      }
    };
    if (bonds) {
      window.__game = { map:{} };
      window.helped = 0;
      addEventListener('koop:act',e => { if (e.detail?.fx === 'jeong' && e.detail.received) window.helped++; });
      actor.activity = 'park_leisure';
      S.active.push({...actor,npc:friend,x:2});
    }
    window.at = at || Date.parse('2026-10-15T12:00:00+09:00');
    Date.now = () => window.at;
    const subjects = [], pAff = new Map();
    let hold, community = 'a'.repeat(32);
    const drawer = create({
      visitingId: n => n.uuid + '@' + community,
      setNav: neighbours ? n => { if (!n) S.ride = null; } : undefined,
      neighborFacts: (n,topic) => {
        if (n !== npc || !neighbours) return;
        if (hold) return hold();
        subjects.push(topic);
        return {circle:'together',apart:true,career:{field:'판매',reason:'commute',stage:'seek'}};
      },
      ...core, NemotronBridge:Bridge, S, T, ui, NK, NID, NT, social, bondBook, drawerEl, el, KEY: NID[0], hvr: [0, 0], chatMap, pAff,
      tickerEl:document.createElement('div'), H: (k, html) => { el(k).innerHTML = html; }, f: (i, v) => core.fmtTpl(ui.f[i], v), esc: String,
      cls: (e, k, v) => e.classList.toggle(k, !!v), setOpen: v => drawerEl.classList.toggle('open', S.open = v),
      getMem: () => memory, getKey: () => '', actIds: () => [npc.uuid],
      findAg: id => S.active.find(a => a.npc.uuid === id), findNpc: id => friends.find(n => n.uuid === id),
      swFor: n => ({target:n.anchors.leisure,activity:'lunch_local'}),
      st: { pos }, toX, toZ, poolFor: () => [null, S.citizens], toLL: () => [here.lat, here.lon],
      effH: () => window.testHour ?? 12, effW: () => window.raining ? NK[26] : NK[25], todOf: () => NK[24], destFor: () => ({ l: here.label }),
      noOcc: () => !npc.occupation, occOf: () => npc.occupation, ldJ: (key, d) => JSON.parse(localStorage.getItem(key)) ?? d,
      svJ: (key, value) => { localStorage.setItem(key, JSON.stringify(value)); return true; },
      saveMem: noop, track: noop, bump: noop, show: noop,
      closeDrawer: () => drawerEl.classList.toggle('open', S.open = false),
    });
    if (reunions) {
      const samples = [], id = npc.uuid;
      const psyche = await (await import('./npc/psyche.js')).load(document.baseURI);
      if (!psyche.prof(npc).lonely) throw Error('the neighbour should benefit from a chat');
      const mark = () => {
        const relief = psyche.rel(npc);
        samples.push([social.journal.recall(id)?.visits, pAff.get(id), relief.visits, relief.friend]);
      };
      const hello = new Promise(done => addEventListener('koop:act',done,{once:true}));
      if (!drawer.openDrawer(id)) throw Error('cannot meet the neighbour');
      await hello;
      mark();
      for (let i = 0; i < 3; i++) {
        window.at += 4000;
        await drawer.sendUtterance(ui.st[0]);
      }
      mark();
      store.flush();
      social.journal = store.reload();
      window.at += 4000;
      await drawer.sendUtterance(ui.st[1]);
      mark();
      window.at += 86400000;
      await drawer.chat(id,ui.st[0]);
      mark();
      window.at += 86400000;
      const plan = social.journal.snapshot();
      plan.people.find(p => p.id === id).promise = {phase:'agreed',place:S.curGu,at:window.at-86400000,wave:0};
      social.journal = citizenMemory(plan);
      S.active.push({...actor,npc:friend,x:2});
      const cheer = async kept => {
        await drawer.sendUtterance(ui.st[0]); // a normal exchange checks relief independently of the greeting
        if (el('st').textContent.includes('파이팅!') !== kept) throw Error('offered a greeting in the wrong place');
        await drawer.sendUtterance('파이팅!');
        const phase = social.journal.recall(id).promise.phase;
        const witness = !!social.journal.recall(friend.uuid)?.cheer;
        if (phase !== (kept ? 'kept' : 'agreed') || witness !== kept)
          throw Error('greeting at '+actor.x+' m, boarded '+!!S.ride?.boarded+': '+phase+' witness '+witness);
      };
      actor.x = 30; // the directory stays open as the speaker walks away
      const lines = chatMap.get(id).length;
      drawer.openDrawer(id);
      if (chatMap.get(id).length !== lines) throw Error('the directory repeated a greeting');
      await cheer(false);
      mark();
      actor.x = 1;
      const driver = {...friend,uuid:'driver'};
      S.ride = {m:0,n:driver,ag:{npc:driver,ab:true},boarded:true};
      const before = chatMap.get(id).length;
      drawer.openDrawer(id);
      await cheer(false);
      if (chatMap.get(id).length !== before+4) throw Error('selecting a pedestrian greeted them through the car');
      mark();
      // A driver may offer a lift and speak before anyone gets in.
      S.ride.ag.ab = S.ride.boarded = false;
      await cheer(true);
      mark();
      S.ride.m = 1; // directions for a walk are not a passenger trip
      // A minute of silence while still next to the same person does not
      // start a new encounter. Walk just past the street's 9 m boundary.
      const step = x => {
        actor.x = x;
        leaveMeeting(actor, pos);
      };
      window.at += 61000;
      step(9); step(1);
      await drawer.sendUtterance(ui.st[0]);
      mark();
      step(9.1); step(1);
      window.at += 61000;
      await Promise.all([drawer.sendUtterance(ui.st[0]),drawer.sendUtterance(ui.st[1])]);
      mark();
      return samples;
    }
    if (neighbours) {
      npc.sim = {agent:41,replica:0,nsim:true};
      npc.uuid = 'nsim:41:0';
      const open = async () => {
        const greeted = new Promise(resolve => addEventListener('koop:act',resolve,{ once:true }));
        if (!drawer.openDrawer(npc.uuid)) throw Error('cannot select the visiting speaker');
        await greeted;
      };
      await open();
      await drawer.sendUtterance('제 별명은 단비예요');
      const log = [];
      for (const [question,on] of [['동네 친구가 있어요?',false],['Did you have a fight?',true],['직장을 옮기려고요?',false]]) {
        window.__i18n = {on,tr:s=>s};
        await drawer.sendUtterance(question);
        const reply = chatMap.get(npc.uuid).at(-1);
        log.push([reply.t,!!reply.visiting,drawerEl.textContent.includes(reply.t)]);
      }
      const affinity = pAff.get(npc.uuid);
      const first = chatMap.get(npc.uuid);
      const introduced = first.some(m => m.t.includes('단비') && !m.r);
      // Disconnect while an answer is on its way. A different server
      // assigns the same numeric ID to a new neighbour.
      let start, finish;
      const began = new Promise(resolve => { start = resolve; });
      hold = () => new Promise(resolve => { finish = resolve; start(); });
      const waiting = drawer.sendUtterance('동네 친구가 있어요?');
      await began;
      chatMap.set(friend.uuid,[{t:'local'}]);
      const neighbor = chatMap.get(friend.uuid);
      S.ride = {n:npc,m:1};
      S.outingHost = npc;
      drawer.leaveCommunity();
      if (S.ride || S.outingHost) throw Error('the old world kept giving directions');
      const closed = !S.open && !S.sel && !pAff.has(npc.uuid) && chatMap.get(friend.uuid) === neighbor;
      window.at += 61000;
      await open();
      finish({circle:'together'});
      await waiting;
      const second = chatMap.get(npc.uuid);
      store.flush();
      S.ride = {n:friend,m:1};
      drawer.leaveCommunity();
      if (S.ride?.n !== friend) throw Error('local directions were cancelled on disconnect');
      S.ride = null;
      // The same visitor number can also be selected as a playable body.
      // A local witness must remember the right player on a return visit.
      window.__game = { map:{} };
      const key = NID[0]+'.deed', slots = [];
      for (const c of ['a','b','a']) {
        community = c.repeat(32);
        await drawer.liveAs(npc,true,12.5);
        const incident = JSON.parse(localStorage.getItem(key) || '{}')[friend.uuid];
        slots.push([drawer.life?.n?.uuid,incident?.[0] || null]);
        if (slots.length === 1) localStorage.setItem(key, JSON.stringify({[friend.uuid]:['w','',window.at]}));
        await drawer.liveAs(null,true);
        drawer.leaveCommunity();
      }
      return {log,subjects,slots,closed,introduced,affinity,separate:first !== second,again:second.map(m => m.t),permanent:!!social.journal.recall(npc.uuid) || !!localStorage.getItem('drawer-visit'),
        privateLog:JSON.stringify(memory.entries)};
    }
    if (regional) {
      // The same template in a different region remains a valid contact.
      const base = npc.uuid;
      npc.uuid = 'kr:부산:해운대구 우동:' + base;
      const me = {...npc,uuid:'national:1edhcdl:' + base,streetId:npc.uuid};
      const peer = {...npc,uuid:'kr:부산:수영구 광안리:' + base};
      friends.push(peer);
      await drawer.liveAs(me,true,12.5);
      const explicit = drawer.openDrawer(npc.uuid);
      await drawer.chat(npc.uuid,'안녕');
      const fallback = drawer.openDrawer();
      const list = Array.from(el(NK[7]).options,o => o.value);
      return {
        explicit, canContact:drawer.canContact(npc.uuid), greeted:chatMap.has(npc.uuid),
        fallback:fallback && S.sel === friend, listed:list.includes(npc.uuid),
        otherArea:list.includes(peer.uuid) && drawer.canContact(peer.uuid)
      };
    }
    if (wishes) {
      // DDP at 15:00. Hwang's friend is working in another district.
      const me = citizens.find(c => c.displayName === '황희건');
      Object.assign(me,{plan:plans[me.uuid],rel:rel[me.uuid]});
      const peer = me.rel.find(r => r[1] === 'f')[0];
      if (peer !== npc.uuid) throw Error('changed DDP friendship');
      const mark = npc.anchors.leisure;
      Object.assign(pos,{x:toX(mark.lon),z:toZ(mark.lat)-28.36});
      const manager = {active:[],who:u=>friends.find(n=>n.uuid===u),canContact:drawer.canContact,
        canMeet:drawer.canMeet,openDrawer:drawer.openDrawer,chat:drawer.chat,chatLog:u=>chatMap.get(u)||[],
        get life(){return drawer.life;},get open(){return S.open;},aff:()=>0,readyPromise:Promise.resolve()};
      const { createPhone } = await import('./phone/phone.js'), W = await import('./god/wish.js');
      const awards = [], S0 = {gift:true};
      window.__god = {s:S0,sv:noop};
      const g = window.__game = {npc:manager,st:{pos,onGround:true,mode:'walk'},
        renderer:{domElement:document.createElement('canvas')},manifest:{origin:{...here,kx:88100,kz:111000}},
        ensureNpc:async()=>manager,ensureQuests:async()=>({state:{won:0},stats:()=>({won:0}),addXp:x=>awards.push(x)})};
      window.testHour = 15;
      await drawer.liveAs(me,true,15);
      const phone = await createPhone({G:g,toast:noop});
      g.phone = async()=>phone;
      const opt = {n:me,npc:manager,sit:'lonely',hr:15,v:{f:npc.displayName,n:me.displayName},
        fill:(s,v)=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k])};
      S.active.length=0;
      let face=0;
      addEventListener('koop:face-talk',e=>{if(e.detail===peer) face++;});
      window.encounter = {
        start:()=>Promise.all([W.start(opt),W.start(opt)]),
        stats:()=>[S0.wn||0,S0.b?.[me.uuid]?.[0]||0,face,awards.filter(x=>x===80).length],
        chat:()=>manager.chatLog(peer).length,
        register:()=>manager.chatLog(peer).at(-1)?.g,
        post:()=>S0.fp?.[me.uuid]?.[1],
        switch:()=>drawer.liveAs(friend,true,15),
        arrive() {
          phone.close();
          window.at += 60001;
          window.testHour = 19.625;
          Object.assign(actor,{x:toX(mark.lon)-24,z:toZ(mark.lat)+77,activity:'social_chat'});
          Object.assign(pos,{x:actor.x+2,z:actor.z});
          if (!S.active.includes(actor)) S.active.push(actor);
          manager.active=S.active;
          drawer.openDrawer(peer);
        },
      };
      return;
    }
    if (conversation) window.audit = () => {
      store.flush();
      return {
        conversation:{c:chatMap.get(npc.uuid).slice(-8).map(({r,t,g}) => ({r,t,g})),bond:bondBook[npc.uuid]?.bond},
        elsewhere:JSON.stringify([packets,memory.entries,social.journal.snapshot(),chatMap.get(friend.uuid)]),
      };
    };
    if (bonds) window.bonds = {actor,S,pos,render:drawer.render,
      async messages(sameBody=false) {
        const { friendIds } = await import('./npc/bond-greeting.js');
        const me = citizens.find(n => n.age >= 19 && !friends.includes(n) && plans[n.uuid]);
        const G = window.__game;
        const manager = { active:S.active, get open(){return S.open;}, who:id=>friends.find(n=>n.uuid===id),
          friendIds:()=>friendIds(bondBook,Date.now()), meetingSpot:drawer.meetingSpot, canMeet:drawer.canMeet,
          readyPromise:Promise.resolve(), chat:drawer.chat, chatLog:id=>chatMap.get(id)||[], aff:()=>0 };
        Object.assign(G,{st:{pos},renderer:{domElement:document.createElement('canvas')},manifest:{origin:{...here,kx:88100,kz:111000}},npc:manager,
          ensureNpc:async()=>manager,ensureQuests:async()=>({state:{won:0},stats:()=>({won:0}),addWon:()=>true})});
        if (!sameBody) await drawer.liveAs({...me,plan:plans[me.uuid],rel:rel[me.uuid]},true,13.5);
        let claims = 0;
        if (!sameBody) drawer.life.manual = kind => { if (kind === 'conversation') claims++; };
        window.channelState = () => ({claims, selected:S.sel.uuid, pick:el('pick').value,
          visits:social.journal.recall(friend.uuid)?.visits||0, affinity:pAff.get(friend.uuid)||0,
          last:chatMap.get(npc.uuid)?.findLast(r=>r.r)?.t, reply:chatMap.get(friend.uuid)?.at(-1)?.t});
        const { createPhone } = await import('./phone/phone.js');
        const phone = await createPhone({G,toast:noop});
        phone.go('msg');
        window.phoneHome = () => phone.go(null);
        window.closePhone = phone.close;
        window.dateTest = {
          call(h,d,offset) {
            phone.close();
            G.clockH = () => window.testHour;
            window.testHour = h;
            const x = toX(friend.anchors.leisure.lon), z = toZ(friend.anchors.leisure.lat);
            Object.assign(pos,{x:x+d,z});
            Object.assign(S.active.find(a=>a.npc===friend),{x:x+offset,z,activity:'social_chat'});
            return phone.call(friend.uuid);
          },
          ring() {
            phone.close();
            window.testHour = 19.625;
            bondBook[friend.uuid] = {bond:{at:window.at,friends:true,trust:6}};
            const random = Math.random;
            try { Math.random = () => .1; phone.contact(); }
            finally { Math.random = random; }
          },
          offered:()=>S.active.find(a=>a.npc===friend)?.afterMeet?.id===friend.uuid,
          destination:()=>S.active.find(a=>a.npc===friend)?.afterMeet?.request?.name,
          // Model the same pair and the exact shape of a paid, served
          // café receipt. The earlier visits had no shared order.
          table() {
            const a=S.active.find(q=>q.npc===friend),p=friend.anchors.leisure;
            const x=toX(p.lon), z=toZ(p.lat);
            delete a.afterMeet;
            Object.assign(a,{x,z,_tx:x+18,_tz:z,spd:1.2,wt:0,activity:'social_chat'});
            Object.assign(pos,{x:x-11,z});
            const shop={name:'동네카페',sk:'cafe',x:x+10,z,d:10};
            const key=JSON.stringify(['seoul',drawer.life.n.uuid,'cafe',Math.round(shop.x*10),Math.round(z*10),shop.name]);
            G.manifest.worldId='seoul';
            G.life={state:{dining:[[key,1,2,0,'카페라테',friend.uuid,2,3]]}};
            G.interact={mealStops:()=>[{...shop,x:x+9.9},shop]};
            window.testHour=19.625;
            bondBook[friend.uuid]={bond:{at:window.at-8*864e5,friends:true,trust:6}};
            core.addMem(memory,'홍대입구에서 약속을 지켰다.',window.at-7*864e5,.8,p.lat,p.lon,['p','meet',p.label]);
          },

          returnWalk(){
            window.at+=86400000;
            const a=S.active.find(p=>p.npc===friend),record=bondBook[friend.uuid];
            a.walkBack={at:window.at,place:'홍대입구',revision:record.bond.revision};
            record.walkHello=window.at;
            window.raining=false;
            Object.assign(pos,{x:a.x-2,z:a.z});
          },
          subjects:()=>chatMap.get(friend.uuid).filter(m=>m.r===1).map(m=>m.t),
          wait:()=>S.active.find(a=>a.npc===friend).wt||0,
          kept:()=>memory.entries.filter(e=>e.tags[1]==='meet').map(e=>e.tags[2]),
          later() {
            window.at+=86400000;
            Object.assign(S.active.find(a=>a.npc===friend),{wt:0});
            window.testHour = 19.625;
          },
          nav:()=>phone.nav, remote:()=>manager.chat(friend.uuid,'저 도착했어요.'),
          arrive:d=>Object.assign(pos,{x:phone.nav.x+d,z:phone.nav.z}),
          meets:()=>JSON.parse(localStorage.getItem('seoulworld-rpg.phone.v1')).cnt.meet||0,
        };
        window.listFriends = () => { phone.go(null); phone.go('msg'); };
        window.friendState = () => ({
          saved:JSON.parse(localStorage.getItem('seoulworld-rpg.phone.v1')).ct.map(c=>c.u),
          friends:manager.friendIds(), visits:social.journal.recall(npc.uuid)?.visits,
          lines:manager.chatLog(npc.uuid).length,
        });
        window.phoneRace = {
          async rejoin(quiet) {
            const { swap, current } = await import('./god/body.js');
            const { walletHolder } = await import('./god/body-selection.js');
            const old = drawer.life, id = old.n.uuid, now = Date.now();
            const wage = 'seoulworld-rpg.wage.v1', file = 'seoulworld-rpg.phone.v1';
            const load = k => JSON.parse(localStorage.getItem(k));
            old.wk = { hrs: 1, iv: [[9, 10]], k: 'late' };
            swap(localStorage, 'other', () => ({}), now);
            swap(localStorage, id, null, now);
            const pay = localStorage.getItem(wage);
            const latest = { ...load(file), msgs: [{ t: 'Station' }], wall: 4 };
            localStorage.setItem(file, JSON.stringify(latest));
            const stale = walletHolder() === null;
            await drawer.liveAs(old.n, quiet, 13.5);
            phone.inbox('Cafe', 'Ready', 'test');
            return [stale, current() === id, drawer.life?.n.uuid === id && drawer.life !== old,
              walletHolder() === id, pay === localStorage.getItem(wage), load(file).msgs.map(m => m.t)];
          },
          // Tab A plays as "me". Tab B possesses someone, returns and is
          // closed. A must recover in place, without a page reload.
          async closed() {
            const { swap, current } = await import('./god/body.js');
            const { walletHolder } = await import('./god/body-selection.js');
            const file = 'seoulworld-rpg.phone.v1', now = Date.now();
            const texts = () => JSON.parse(localStorage.getItem(file)).msgs.map(m => m.t);
            const away = () => { swap(localStorage, 'other', () => ({}), now); swap(localStorage, 'me', null, now); };
            const said = [];
            const toast = G.toast;
            G.toast = text => said.push(text);
            try {
              await drawer.liveAs(null, true);
              away();
              phone.inbox('Cafe', 'Lost', 'test');
              const blocked = walletHolder() === null && !texts().includes('Lost');
              document.dispatchEvent(new Event('visibilitychange'));
              await new Promise(done => setTimeout(done, 50));
              phone.inbox('Cafe', 'Kept', 'test');
              const seen = walletHolder() === 'me' && texts().includes('Kept') && !texts().includes('Lost');
              away();
              await drawer.liveAs(friend, true, 13.5);
              return [blocked, seen, current() === friend.uuid, walletHolder() === friend.uuid,
                drawer.life?.n.uuid === friend.uuid, said.filter(t => /저장|다른 탭/.test(t))];
            } finally { G.toast = toast; }
          },
          async failedSave() {
            const owner = drawer.life, original = Storage.prototype.setItem;
            let failed = false;
            Storage.prototype.setItem = function (key,value) {
              if (!failed && key === 'seoulworld-rpg.phone.v1') {
                failed = true;
                throw new DOMException('Storage full','QuotaExceededError');
              }
              original.call(this,key,value);
            };
            try {
              await drawer.liveAs(friend,true,13.5);
              return failed && drawer.life === owner && localStorage.getItem(NID[0]+'.life') === owner.n.uuid;
            } finally { Storage.prototype.setItem = original; }
          },
          async unpaid() {
            const old = G.interact, owner = drawer.life;
            let asked = 0;
            G.interact = { beforeBody: async () => { asked++; return false; } };
            try { await drawer.liveAs(friend, true, 13.5); return asked === 1 && drawer.life === owner; }
            finally { G.interact = old; }
          },
          start() {
            phone.go(null);
            phone.go('msg');
            const chat = manager.chat;
            manager.chat = async (u,text) => {
              await chat(u,text);
              if (text) await new Promise(ok => { this.release = ok; });
            };
          },
          async switch() {
            const next = citizens.find(n => n !== me && n.age >= 19 && !friends.includes(n) && plans[n.uuid]);
            await drawer.liveAs({...next,plan:plans[next.uuid],rel:rel[next.uuid]},true,13.5);
            window.bonds.changeBody();
            return drawer.life.n.uuid === next.uuid;
          },
          saved: () => JSON.parse(localStorage.getItem('seoulworld-rpg.phone.v1')).ct.filter(c => c.u === friend.uuid),
        };
        return {recipient:friend.displayName, original:npc.uuid, name:npc.displayName};
      },
      changeBody() {
        social.journal = citizenMemory();
        chatMap.clear();
        for (const id of Object.keys(bondBook)) delete bondBook[id];
        drawer.render();
      },
      trust: () => bondBook[friend.uuid]?.bond?.trust};
    window.meet = dt => { window.at += dt; drawer.openDrawer(npc.uuid); };
    window.moreNeighbours = () => {
      for (const c of citizens.slice(0, 30)) if (!friends.includes(c)) friends.push(c);
      drawer.openDrawer(npc.uuid);
      return friends.length;
    };
    window.meetFriend = (dt = 0) => { window.at += dt; drawer.openDrawer(friend.uuid); };
    window.followFriend = () => {
      const r = destinations(friend), p = r.later.walk;
      social.journal = citizenMemory(JSON.parse(JSON.stringify(social.journal.snapshot())));
      Object.assign(pos,{x:toX(p.lon),z:toZ(p.lat)});
      const event = social.journal.apply({type:'outing',id:friend.uuid,action:'arrive',at:++window.at,
        origin:r.first.key,kind:p.kind,pin:p.key,place:p.label});
      drawer.openDrawer();
      return event;
    };
    window.shareNews = () => {
      const friend = {...npc,uuid:'neighbour',rel:[[npc.uuid,'f',.8]]};
      social.injectTopic(friend,'주말 장터',{now:++window.at});
      social.stepSocialTick({agents:[{...actor,npc:friend,x:actor.x+1},actor],now:1,wallNow:++window.at,rng:()=>0});
      drawer.openDrawer(npc.uuid);
    };
    window.arrive = (kind,atPin = false) => {
      const route = destinations(npc);
      if (atPin) Object.assign(pos,{x:toX(route[kind].lon),z:toZ(route[kind].lat)});
      social.journal.apply({type:'outing', id:npc.uuid, action:'arrive', at:++window.at,
        origin:route.first.key, kind, place:route[kind].label,pin:route[kind].key});
      S.outingHost = npc;
      drawer.openDrawer();
    };
    window.reopenTaxi = () => {
      S.ride = {m:0,n:npc,l:here.label};
      drawer.openDrawer(npc.uuid);
    };
    window.dueToday = () => {
      S.ride = null;
      Object.assign(actor,{x:pos.x+1,z:pos.z});
      const state = social.journal.snapshot();
      state.people[0].promise = {phase:'agreed',at:window.at,place:S.curGu,wave:0};
      social.journal = citizenMemory(state);
      window.at += 86400000;
      window.arrive('street');
    };
    const favorite = social.journal.recall(npc.uuid)?.outing?.favorite;
    window.meet(0);
    return {id:npc.uuid,favorite,neighbour:citizens.find(n => n !== npc && n !== friend &&
      n.anchors.leisure.label === '홍대입구').uuid};
  };
  // A trial tap silently scrolls obscured controls into view. Check the
  // original position, including the phone's invisible home gesture area.
  const mobileSize = async (width,height) => {
    await page.setViewportSize({width,height});
    await page.evaluate(() => document.body.classList.toggle('mb-land',innerWidth>innerHeight));
  };
  const touchRow = async selector => {
    const ok = await page.locator(selector).evaluateAll(items => items.length === 2 && items.every(el => {
      const b = el.getBoundingClientRect();
      return b.height >= 40 && [.15,.5,.85].every(t =>
        el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height*t)));
    }));
    assert.ok(ok,selector+' covered at '+JSON.stringify(page.viewportSize()));
  };
  const meetings = await page.evaluate(setupDrawer,{reunions:true,id:'009f15a42537445ab7fad126081390f1'});
  assert.deepEqual(meetings,[
    [1,.04,0,false], [1,.04,1,false], [1,.04,1,false], // meeting, real talk, reload
    [1,.04,2,false], [1,.04,2,false], [1,.04,2,false], // phone, directory, taxi
    [2,.08,3,true], // waiting on foot and the third day of relief
    [2,.08,3,true], // one more question after 61 seconds together
    [3,.12,3,true], // two simultaneous replies after parting on a guided walk
  ],'A phone call helps. Only the return on foot makes this the third day we spoke.');
  await page.goto(base);
  for (const file of ['src/ui/ui.css', 'src/npc/npc.css', 'src/mobile-touch.css', 'src/ui/panels.css']) await page.addStyleTag({ path: file });
  const experiences = await page.evaluate(setupDrawer,{neighbours:true});
  assert.deepEqual(experiences.slots,[['nsim:41:0@'+'a'.repeat(32),null],
    ['nsim:41:0@'+'b'.repeat(32),null],['nsim:41:0@'+'a'.repeat(32),'w']]);
  assert.deepEqual(experiences.subjects,['company','strain','career']);
  assert.match(experiences.log[0][0],/지금 셋이서/);
  assert.match(experiences.log[1][0],/little space/);
  assert.match(experiences.log[2][0],/판매직.*출퇴근/);
  assert.ok(experiences.log.every(([,temporary,shown]) => temporary && shown));
  assert.ok(experiences.introduced && experiences.affinity > 0,'the visiting neighbour heard our introduction');
  assert.ok(!experiences.permanent,'no personal journal entry for a visiting speaker');
  assert.ok(experiences.closed && experiences.separate,'switching communities releases the visiting conversation');
  assert.ok(experiences.again.length >= 1,'a fresh greeting from the next community');
  assert.doesNotMatch(experiences.again.join(' '),/단비|세 명|지금 셋이서|little space|판매직/);
  assert.doesNotMatch(experiences.privateLog,/지금 셋이서|little space|판매직/);
  console.log('[PASS] A visiting speaker answers from recent experience without writing it into other memories');
  await page.goto(base);
  for (const file of ['src/ui/ui.css', 'src/npc/npc.css', 'src/mobile-touch.css', 'src/ui/panels.css']) await page.addStyleTag({ path: file });
  await page.evaluate(() => localStorage.clear());
  const guide = await page.evaluate(setupDrawer);
  const replies = page.locator('#ni-chat .npc-msg:not(.user)');
  await replies.first().waitFor();
  const rosterSize = await page.evaluate(() => window.moreNeighbours());
  const contact = page.locator('#ni-pick');
  const who = await contact.inputValue(), beforeExpand = await replies.count();
  assert.equal(await contact.locator('option').count(), 25);
  await page.locator('#ni-in').fill('한 번 더');
  await contact.selectOption('@all');
  assert.equal(await contact.locator('option').count(), rosterSize);
  assert.equal(await contact.inputValue(), who);
  assert.equal(await page.locator('#ni-in').inputValue(), '한 번 더');
  assert.equal(await replies.count(), beforeExpand);
  await page.locator('#ni-in').fill('');
  assert.match(await page.locator('#ni-st button').first().innerText(), /산책길/);
  await page.evaluate(() => window.meet(61000));
  await replies.nth(1).waitFor();
  assert.match(await replies.last().innerText(), /좋아요/);
  for (const [width, height] of [[320, 568], [390, 664], [844, 340], [390, 844]]) {
    await page.setViewportSize({ width, height });
    const chat = await page.locator('#ni-chat').boundingBox();
    assert.ok(chat.height >= 100, `${width}x${height}: chat collapsed to ${chat.height}px`);
    await page.locator('#ni-form button').tap({ trial: true, timeout: 3000 });
  }
  async function send(text, answer, register) {
    const count = await replies.count();
    await page.locator('#ni-in').fill(text);
    await page.locator('#ni-form button').tap();
    await replies.nth(count).waitFor();
    assert.match(await replies.last().innerText(), answer);
    // Register is displayed above the conversation, outside the message.
    if (register) assert.match(await page.locator('#ni-reg').innerText(), register);
  }
  await send('좋아요', /내일부터/);
  for (const [w,h] of [[320,568],[568,320],[390,844]]) {
    await mobileSize(w,h);
    await touchRow('#ni-in,#ni-form button');
    const end = await replies.last().evaluate(el => {
      const box = el.getBoundingClientRect(), pane = el.closest('.npc-chat').getBoundingClientRect();
      return box.bottom <= pane.bottom+1 && box.bottom > pane.top;
    });
    assert.ok(end,'last reply lost at '+w+'x'+h);
  }
  await page.evaluate(() => window.meet(86400000));
  await replies.nth(3).waitFor();
  assert.match(await replies.last().innerText(), /점심.*오늘도/);
  await send('파이팅!', /손인사/);
  await send('오늘도?', /파이팅/);
  await page.evaluate(() => window.meet(86400000));
  await replies.nth(6).waitFor();
  assert.match(await replies.last().innerText(), /받을 차례/);
  // The initial hello and three player replies. No automatic small talk
  // inserted on the three returns where the neighbour speaks first.
  assert.equal(await page.locator('#ni-chat .npc-msg.user').count(), 4);
  const quick = page.locator('#ni-st button');
  await quick.filter({ hasText: '손인사' }).tap();
  await replies.nth(7).waitFor();
  assert.match(await replies.last().innerText(), /손만 흔들/);
  await page.evaluate(() => window.meet(86400000));
  await replies.nth(8).waitFor();
  assert.match(await replies.last().innerText(), /손을 흔든다/);
  assert.equal(await page.locator('#ni-chat .npc-msg.user').count(), 5);
  assert.equal(await quick.first().innerText(), '파이팅!');
  await quick.first().tap();
  await replies.nth(9).waitFor();
  assert.match(await replies.last().innerText(), /먼저 응원/);
  // Ask this same neighbour for a place. A quick return within a minute
  // must still open the new conversation without erasing our greeting.
  const spot = page.locator('#ni-spot');
  await quick.filter({hasText:'산책길'}).tap();
  await replies.nth(10).waitFor();
  assert.match(await replies.last().innerText(), /홍대입구/);
  assert.match(await spot.innerText(), /홍대입구/);
  await page.evaluate(() => window.arrive('first'));
  await replies.nth(11).waitFor();
  assert.match(await replies.last().innerText(), /연남동 경의선숲길.*홍대 걷고싶은거리/);
  await quick.filter({hasText:'산책할래요'}).tap();
  await replies.nth(12).waitFor();
  assert.match(await spot.innerText(), /연남동 경의선숲길/);
  await page.evaluate(() => window.arrive('walk'));
  await replies.nth(13).waitFor();
  assert.match(await replies.last().innerText(), /기차/);
  await send('다녀왔어요', /오늘 대화/);
  await page.setViewportSize({ width:320, height:568 });
  await quick.filter({hasText:'거리 구경할래요'}).tap();
  await replies.nth(15).waitFor();
  assert.match(await spot.innerText(), /홍대 걷고싶은거리/);
  await page.evaluate(() => window.arrive('street'));
  await replies.nth(16).waitFor();
  assert.match(await replies.last().innerText(), /기타/);
  await quick.filter({hasText:'산책이 좋았어요'}).tap();
  await replies.nth(17).waitFor();
  assert.match(await replies.last().innerText(), /이준엽 씨/);
  assert.equal(await quick.first().innerText(),'이준엽 씨에게 묻기');
  assert.match(await spot.innerText(), /연남동 경의선숲길/);
  await quick.filter({hasText:'처음 추천한 곳으로'}).tap();
  await replies.nth(18).waitFor();
  assert.match(await spot.innerText(), /홍대입구/);
  await page.evaluate(() => window.arrive('first'));
  await replies.nth(19).waitFor();
  assert.match(await replies.last().innerText(), /전에 좋다고 하신 연남동 경의선숲길/);
  assert.match(await spot.innerText(), /연남동 경의선숲길/);
  await page.evaluate(() => window.arrive('walk',true));
  await replies.nth(20).waitFor();
  assert.ok(await spot.isDisabled());
  assert.match(await spot.innerText(),/숲길 도착/);
  await quick.filter({hasText:'산책길'}).tap();
  await replies.nth(21).waitFor();
  assert.match(await replies.last().innerText(),/바로 여기.*홍대 걷고싶은거리/);
  await page.evaluate(() => window.reopenTaxi());
  assert.match(await page.locator('#ni-ride').innerText(), /동행 그만하기/);
  // Save before the synthetic next-day journal replaces this one.
  const savedAt = await page.evaluate(() => {
    dispatchEvent(new Event('koop:body-save'));
    return window.at;
  });
  await page.evaluate(() => window.dueToday());
  await replies.nth(22).waitFor();
  assert.match(await replies.last().innerText(),/기타.*오늘도\?/);
  assert.equal(await quick.first().innerText(),'파이팅!');
  await quick.first().tap();
  await replies.nth(23).waitFor();
  assert.match(await replies.last().innerText(),/손인사/);
  assert.equal(await quick.first().innerText(),'오늘도?');
  await page.evaluate(() => window.shareNews());
  await quick.filter({hasText:'이 소문, 믿으세요?'}).tap({timeout:3000});
  await replies.nth(24).waitFor();
  assert.match(await replies.last().innerText(), /친구.*확인/);
  const hold = quick.filter({hasText:'옮기지 말아 주세요'});
  await hold.tap();
  await replies.nth(25).waitFor();
  assert.match(await replies.last().innerText(), /주말 장터.*옮기지/);
  assert.equal(await hold.count(),0);
  await page.evaluate(() => window.meet(61000));
  await replies.nth(26).waitFor();
  assert.match(await replies.last().innerText(), /주말 장터.*안 옮겼어요/);
  const grant = quick.filter({hasText:'주말 장터” 한 분에게만'});
  await grant.tap({timeout:3000});
  await replies.nth(27).waitFor();
  assert.match(await replies.last().innerText(),/믿는 사람.*한 분/);
  await page.evaluate(() => { window.at++; });
  await quick.filter({hasText:'주말 장터” 전달 취소'}).tap({timeout:3000});
  await replies.nth(28).waitFor();
  assert.match(await replies.last().innerText(),/아직 전하지/);
  await page.evaluate(() => { window.at++; });
  await grant.tap();
  await replies.nth(29).waitFor();
  await page.evaluate(() => { window.at++; });
  await send('아직은 옮기지 말아 주세요', /아직 전하지/);
  assert.equal(await grant.count(),1);
  await page.evaluate(() => window.meet(61000));
  await replies.nth(31).waitFor();
  assert.match(await replies.last().innerText(), /파이팅/);
  const originalPin = await spot.innerText();
  assert.match(originalPin,/홍대 걷고싶은거리/); // the outing on the day of the promise
  await quick.filter({hasText:'이준엽 씨에게 묻기'}).tap();
  await replies.filter({hasText:'연남동 카페 골목'}).waitFor();
  assert.match(await page.locator('#ni-pick option:checked').innerText(),/이준엽/);
  assert.match(await page.locator('#ni-chat .npc-msg.user').last().innerText(),/숲길.*그다음엔/);
  assert.match(await spot.innerText(),/연남동 카페 골목.*길안내/);
  await quick.filter({hasText:'홍대입구 쪽으로'}).tap();
  await replies.filter({hasText:'홍대입구 쪽으로 다시'}).waitFor();
  assert.match(await spot.innerText(),/홍대입구 길안내/);
  await quick.filter({hasText:'카페 골목 쪽으로'}).tap();
  await replies.filter({hasText:'카페 골목 쪽으로 다시'}).waitFor();
  assert.deepEqual(await page.evaluate(() => window.followFriend()),{first:false});
  await replies.filter({hasText:'카페 골목까지'}).waitFor();
  assert.match(await spot.innerText(),/카페 골목 도착/);
  assert.ok(await spot.isDisabled());
  const tell = quick.filter({hasText:'신혜란 씨에게 전하기'});
  assert.equal(await tell.count(),1);
  await page.evaluate(() => window.meet(61000));
  assert.equal(await spot.innerText(),originalPin);
  assert.equal(await quick.filter({hasText:'카페 골목 얘기하기'}).count(),1);
  await page.evaluate(() => window.arrive('first'));
  await replies.filter({hasText:'전에 좋다고 하신 연남동 경의선숲길'}).last().waitFor();
  await page.locator('#ni-spot').filter({hasText:'연남동 경의선숲길'}).waitFor();
  const reverse = quick.filter({hasText:'카페 골목부터 걸을래요'});
  assert.equal(await reverse.count(),0);
  await page.evaluate(() => window.meetFriend());
  await tell.tap({timeout:3000});
  await replies.filter({hasText:'창가에서 숲길'}).waitFor({timeout:3000});
  assert.match(await page.locator('#ni-pick option:checked').innerText(),/신혜란/);
  assert.equal(await quick.filter({hasText:'카페 골목 얘기하기'}).count(),0);
  // The player is still at the cafe. Start toward the path immediately.
  await reverse.tap({timeout:3000});
  await replies.filter({hasText:'창밖으로 보이던 길'}).waitFor({timeout:3000});
  assert.match(await spot.innerText(),/연남동 경의선숲길.*길안내/);
  assert.equal(await reverse.count(),0);
  await page.evaluate(() => window.arrive('walk',true));
  await replies.filter({hasText:'누군가의 창밖'}).waitFor({timeout:3000});
  assert.equal(await reverse.count(),1);
  assert.deepEqual(errors, []);
  // Start two fresh documents with the same storage and different real citizen IDs.
  for (const id of [guide.id,guide.neighbour]) {
    await page.reload();
    const restored = await page.evaluate(setupDrawer,{id,at:savedAt+61000});
    await replies.first().waitFor({timeout:3000});
    assert.equal(restored.favorite,id === guide.id ? 'walk' : undefined);
    assert.match(await spot.innerText(),id === guide.id ? /연남동 경의선숲길/ : /홍대입구/);
  }
  assert.deepEqual(errors, []);
  console.log('[PASS] citizen drawer: touch, remembered greeting, both Mapo walks, passenger and rumour follow-up');

  // The optional choices load only on first tap, even with the drawer open.
  const bondButton = action => page.locator(`#ni-st [data-bond="${action}"]`);
  const tapBond = async (action,text,hint) => {
    const item = text ? bondButton(action).filter({hasText:text}) : bondButton(action);
    await item.scrollIntoViewIfNeeded({timeout:9000});
    const {x,y,width,height,hit} = await item.evaluate(button => {
      const {x,y,width,height} = button.getBoundingClientRect();
      return {x,y,width,height,hit:button.contains(document.elementFromPoint(x+width/2,y+height/2))};
    });
    const size = page.viewportSize();
    assert.ok(width > 0 && height > 0 && x >= -1 && y >= -1 && x+width <= size.width+1 && y+height <= size.height+1,
      JSON.stringify({action,size,x,y,width,height}));
    assert.ok(hit,`covered touch target ${action} at ${size.width}x${size.height}`);
    await item.tap({timeout:9000});
    // Asking for a different response keeps the same three choices.
    if (hint) await replies.last().filter({hasText:hint}).waitFor({timeout:9000});
    else await item.waitFor({state:'hidden',timeout:9000});
  };
  let loads = 0;
  page.on('request', req => { if (req.url().endsWith('/npc/social-life.js')) loads++; });
  await page.goto(base);
  for (const file of ['src/ui/ui.css','src/npc/npc.css','src/mobile-touch.css','src/ui/panels.css']) await page.addStyleTag({path:file});
  await page.evaluate(() => localStorage.clear());
  await page.evaluate(setupDrawer,{bonds:true});
  await replies.first().waitFor();
  assert.equal(loads,0);
  // The outdoor cast remains active while the interior is on screen.
  // A cafe table spans 1.70 m. Only its actual occupant can hear us.
  await page.addStyleTag({path:'public/interact/city-interact.css'});
  const joinTable = () => {
    const {actor,S,pos} = window.bonds;
    const bar = document.createElement('div');
    bar.id='ci-ui'; document.body.appendChild(bar); document.body.classList.add('ci-inside');
    pos.y=20;
    S.room=[{npc:actor.npc,guestScene:{},target:{label:'카페돌담콩'},activity:'cafe_break',
      x:pos.x+1.7,y:pos.y,z:pos.z,table:{again:true,last:'카페라테'}}];
    window.meet(0);
  };
  await page.evaluate(joinTable);
  assert.match(await replies.last().innerText(),/지난번에도 우리 이 자리/);
  assert.match(await page.locator('#ni-act').innerText(),/카페/);
  assert.ok(!(await page.locator('#ni-ride').isVisible()));
  assert.equal(await page.locator('#ci-ui').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  // Only a reachable dining partner leaves part of the room unobscured.
  await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend',
    '<canvas id="c"></canvas><div id="mb-top"><button id="mb-phone"></button></div>'));
  const tableDrawer = page.locator('#npc-drawer.at-table .npc-shell');
  const initialSize = page.viewportSize();
  for (const [w,h] of [[320,568],[390,780],[568,320],[844,390]]) {
    await mobileSize(w,h);
    const shell = await tableDrawer.boundingBox();
    assert.ok(w < h ? shell.y > h*.34 : shell.x > w*.37, 'no room left for diners at ' + w + 'x' + h);
    const canvas = await page.locator('#c').boundingBox();
    assert.ok(w < h ? canvas.y < -100 : canvas.x < -100, 'recenter the room in the available area');
    assert.ok((await page.locator('#ni-chat').boundingBox()).height >= 72);
    assert.ok(!await page.locator('#mb-phone').isVisible());
    await touchRow('#ni-close,#ni-pick');
    await touchRow('#ni-in,#ni-form button');
    const tableActions = page.locator('#ni-spot,#ni-live,#ni-rel');
    // The previous scrolling row hid actions before a tap, and focusing
    // the native picker pushed the citizen button off the left edge.
    const inBounds = () => tableActions.evaluateAll(items => {
      const bar = items[0].parentElement.getBoundingClientRect();
      return items.length === 3 && items.every(el => {
        const b = el.getBoundingClientRect();
        return b.width >= 44 && b.left >= bar.left - 1 && b.right <= bar.right + 1 &&
          el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
      });
    });
    assert.ok(await inBounds(), 'table actions visible without a swipe ' + w + 'x' + h);
    await page.locator('#ni-live').focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'ni-rel');
    await touchRow('#ni-live,#ni-rel');
    await tableActions.evaluateAll(items => items.forEach(el => el.style.fontSize = '16px'));
    await page.locator('#ni-live').focus();
    await page.keyboard.press('Tab');
    assert.ok(await inBounds(), 'larger table actions stay visible together ' + w + 'x' + h);
    await touchRow('#ni-live,#ni-rel');
    await tableActions.evaluateAll(items => items.forEach(el => el.style.removeProperty('font-size')));
  }
  await mobileSize(390,430);
  await touchRow('#ni-in,#ni-form button');
  await mobileSize(initialSize.width,initialSize.height);
  const seated = await contact.inputValue();
  await contact.selectOption({index:1});
  await tableDrawer.waitFor({state:'detached',timeout:3000});
  await contact.selectOption(seated);
  await tableDrawer.waitFor({timeout:3000});
  assert.equal(await bondButton('open').count(),1);
  const beforeReopening=await replies.count();
  await page.evaluate(()=>window.meet(0));
  assert.equal(await replies.count(),beforeReopening);
  await page.locator('#ni-in').fill('오늘 뭐 하고 있어요?');
  await page.locator('#ni-in').press('Enter');
  await replies.nth(beforeReopening).waitFor();
  assert.match(await replies.last().innerText(),/같이 걸/);
  await send('메뉴 골랐어요?', /지난번.*카페라테/);
  await send('뭐 드셨어요?', /저는 따로 안 시켰어요.*지난번에 카페라테 주문하신 건 기억나요/);
  // A table remembers the last order with this guest, even after today's
  // drink becomes the latest receipt. A solo or stranger's order is private.
  await send('지난번에 뭐 먹었죠?', /지난번엔 카페라테 주문/);
  await send('What did I order today?', /아직 나온 건 없어요/);
  await page.evaluate(()=>{window.bonds.S.room[0].table.served='아이스티'});
  await send('지난번에 뭐 마셨죠?', /지난번엔 카페라테 주문/);
  await send('What did we have last time?', /지난번엔 카페라테 주문/);
  await send('오늘 뭐 시켰죠?', /아이스티.*방금/);
  await send("How's the menu?", /방금.*아이스티/);
  await send('메뉴 어때요?', /방금.*아이스티/);
  await page.locator('#ni-rel').selectOption({index:3});
  await send('What did you order?', /난 따로 안 시켰어.*네가 시킨 아이스티/s, /편한 반말/);
  await send('저번 메뉴 뭐였지?', /네가 카페라테 시켰어/s, /편한 반말/);
  await page.evaluate(()=>{window.bonds.S.room[0].table={again:false,last:false,served:'주스'}});
  await send('What did we drink last time?', /잘 기억이 안 나/s, /편한 반말/);
  await send('What did we order?', /네가 시킨 주스.*방금/);
  await page.locator('#ni-rel').selectOption({index:0});
  await page.evaluate(()=>{window.bonds.pos.y=0;window.bonds.render()});
  assert.equal(await tableDrawer.count(),0,'no table view on a different floor');
  assert.ok(await page.locator('#mb-phone').isVisible());
  await page.evaluate(()=>{document.querySelector('#mb-top').remove();document.querySelector('#c').remove()});
  assert.equal(await bondButton('open').count(),0,'not the actor downstairs');
  await page.evaluate(()=>{window.bonds.S.room=[];window.bonds.render()});
  assert.equal(await bondButton('open').count(),0,'not the actor outside');
  await page.evaluate(()=>{
    document.querySelector('#ci-ui').remove();document.body.classList.remove('ci-inside');
    window.bonds.S.room=null;window.bonds.render();
  });
  assert.equal(await bondButton('open').count(),1);
  assert.ok(await page.locator('#ni-ride').isVisible());
  await page.evaluate(()=>{window.bonds.S.canBoard=()=>false;window.bonds.render()});
  assert.ok(!(await page.locator('#ni-ride').isVisible()));
  await page.evaluate(()=>{delete window.bonds.S.canBoard;window.bonds.render()});
  for (const [width,height] of [[320,568],[844,390],[1280,720],[390,844]]) {
    await page.setViewportSize({width,height});
    await tapBond('open');
    await bondButton('listen').waitFor();
    await page.evaluate(() => window.bonds.render());
    assert.equal(await bondButton('listen').count(),1);
    await tapBond('back');
    assert.equal(await bondButton('listen').count(),0);
    assert.match(await quick.first().innerText(),/산책길/);
  }
  assert.equal(loads,1);
  await tapBond('open');
  await tapBond('tease');
  assert.match(await replies.last().innerText(),/그만해 주세요/);
  const lift = page.locator('#ni-ride');
  assert.ok(await lift.isHidden(),'a passenger who wants space is not asking for a ride');
  await page.evaluate(() => window.meetFriend());
  await tapBond('open');
  assert.equal(await bondButton('apology').count(),0);
  await page.evaluate(() => window.meet(10));
  await tapBond('open');
  await tapBond('apology');
  assert.ok(await lift.isVisible(),'after making up, a new ride can be offered');
  await tapBond('listen');
  const enBonds = JSON.parse(readFileSync('public/i18n/en.json','utf8'));
  const checkReplies = async () => {
    const bar = page.locator('#ni-st');
    const original = await bar.locator('button').allTextContents();
    assert.equal(original.length,4);
    const translations = original.map(label => enBonds[label]);
    assert.ok(translations.every(Boolean),'translated choices');
    // A Playwright tap would automatically scroll the last option into view.
    const result = await bar.evaluate((row,english) => {
      const keys = [...row.querySelectorAll('button')], ko = keys.map(k=>k.textContent);
      return [ko,english,ko].map(labels=>{
        keys.forEach((key,i)=>{key.textContent=labels[i]});
        const bounds = row.getBoundingClientRect(), lines = new Set();
        const clear = keys.every(key=>{
          const box = key.getBoundingClientRect();
          lines.add(Math.round(box.top));
          return box.width >= 44 && box.height >= 44 &&
            box.left >= bounds.left-1 && box.right <= bounds.right+1 &&
            key.scrollWidth <= key.clientWidth+1 && key.scrollHeight <= key.clientHeight+1 &&
            [.1,.5,.9].every(t=>key.contains(document.elementFromPoint(box.x+t*box.width,box.y+box.height/2)));
        });
        return {clear,rows:lines.size,overflow:row.scrollWidth-row.clientWidth};
      });
    },translations);
    assert.ok(result.every(v=>v.clear && v.rows<=2 && v.overflow<=1),JSON.stringify(result));
    await touchRow('#ni-in,#ni-form button');
  };
  for (const [width,height] of [[320,724],[390,667],[390,844]]) {
    await mobileSize(width,height);
    await checkReplies();
  }
  await page.evaluate(()=>document.body.classList.add('kb-open'));
  const rowsNow = () => page.locator('#ni-st button').evaluateAll(bs=>new Set(bs.map(b=>Math.round(b.getBoundingClientRect().top))).size);
  assert.equal(await rowsNow(),1,'keyboard leaves a single line');
  await page.evaluate(()=>document.body.classList.remove('kb-open'));
  await mobileSize(844,390);
  assert.equal(await rowsNow(),1,'short landscape leaves a single line');
  await checkReplies();
  assert.ok((await page.locator('#ni-chat').boundingBox()).height>=100);
  await touchRow('#ni-in,#ni-form button');
  await mobileSize(390,844);
  await tapBond('quiet',null,/할 수 있다고/);
  const clarification = await replies.last().innerText();
  assert.match(clarification,/할 수 있다고/);
  await tapBond('back');
  await tapBond('open');
  assert.equal(await replies.last().innerText(),clarification,'the last hint survives ordinary chat');
  await tapBond('cheer');
  await tapBond('invite');
  assert.equal(await page.evaluate(() => window.bonds.actor.wt),75);
  await page.evaluate(() => window.meetFriend());
  await tapBond('open');
  await tapBond('pass');
  assert.match(await replies.last().innerText(),/신혜란/);
  await tapBond('find');
  assert.deepEqual(await page.evaluate(() => window.__game.map.dest),{x:1,z:0,label:'신혜란'});
  assert.ok(await page.locator('#npc-drawer').isHidden());
  await page.evaluate(() => window.meet(10));
  await tapBond('open');
  await page.evaluate(() => Object.assign(window.bonds.actor,{bondUntil:42,gm:42,wv:1,strollUntil:44}));
  await tapBond('keep');
  assert.equal(await page.evaluate(() => window.bonds.actor.gm),0);
  assert.equal(await page.locator('#ni-arch').innerText(),'마음을 터놓는 사이');
  assert.match(await replies.last().innerText(),/마음을 터놓는 사이/);
  assert.equal(await bondButton('keep').count(),0);
  await page.evaluate(() => window.meet(86400000));
  await tapBond('open');
  await tapBond('listen');
  await tapBond('cheer');
  assert.match(await replies.last().innerText(),/친구라고/);
  await page.evaluate(() => { window.bonds.actor.gm = 48; });
  await tapBond('accept');
  assert.equal(await page.evaluate(() => window.bonds.actor.gm),48,'do not clear an unrelated message');
  assert.equal(await page.locator('#ni-arch').innerText(),'서로 아끼는 친구');
  const helped = await page.evaluate(() => window.helped);
  await tapBond('support');
  await checkReplies();
  await tapBond('askCheer');
  assert.match(await replies.last().innerText(),/제가 응원/);
  assert.equal(await page.evaluate(() => window.helped),helped+1);
  assert.equal(await bondButton('support').count(),0);
  await tapBond('invite');
  await page.evaluate(() => window.meetFriend());
  await tapBond('open');
  await tapBond('pass');
  // The sender leaves the active roster before the map tap. The stale choice
  // must not send a note. Only a second, explicit tap can do that.
  await page.evaluate(() => { window.bonds.S.active.shift(); });
  await tapBond('find');
  assert.equal(await bondButton('note').count(),1);
  await tapBond('note');
  assert.match(await replies.last().innerText(),/쪽지/);
  assert.equal(await bondButton('note').count(),0);
  // Make the opposite decision with the second neighbour. They won't ask
  // again, but tomorrow the player can bring it up without hurting them first.
  for (let i=0;i<3;i++) {
    await tapBond('listen');
    await tapBond('cheer');
    if (i<2) {
      await page.evaluate(() => window.meetFriend(86400000));
      await tapBond('open');
    }
  }
  await tapBond('later');
  assert.equal(await bondButton('befriend').count(),0);
  // One off-roster friend, one nearby neighbour who postponed friendship.
  const linked = await page.evaluate(() => window.bonds.messages(true));
  const peerRow = page.locator('#ph .row').filter({hasText:linked.name});
  await peerRow.waitFor();
  assert.equal(await peerRow.count(),1);
  const beforeRead = await page.evaluate(() => window.friendState());
  assert.deepEqual(beforeRead.friends,[linked.original]);
  assert.deepEqual(beforeRead.saved,[]);
  await peerRow.tap();
  await page.locator('#ph .chd').tap();
  assert.equal(await page.locator('#ph-pf .aff span').innerText(),'친구');
  await page.locator('#ph-pf .pb.b').tap();
  assert.deepEqual(await page.evaluate(() => window.friendState()),beforeRead,'preview is not a message or visit');
  await page.locator('#ph-say').fill('우리는 무슨 사이예요?');
  await page.locator('#ph .cin button').tap();
  await page.locator('#ph-chat .cb:not(.me)').filter({hasText:'친구 하기로'}).last().waitFor();
  const sent = await page.evaluate(() => window.friendState());
  assert.deepEqual(sent.saved,[linked.original]);
  assert.equal(sent.visits,beforeRead.visits);
  await page.evaluate(() => window.listFriends());
  assert.equal(await peerRow.count(),1,'one row even after messaging');
  await peerRow.tap();
  await page.locator('#ph .chd').tap();
  await page.locator('#ph-pf .pb').filter({hasText:'자주 가는 곳으로'}).tap();
  await page.locator('#ph-nav span').filter({hasText:'홍대입구'}).waitFor();
  assert.equal(await page.locator('#ph-nav time').textContent(),'');
  assert.equal(await page.locator('#ph.on,#ph-pf.on').count(),0,'directions should leave the street visible');
  assert.deepEqual(await page.evaluate(() => window.friendState()),sent);
  await page.evaluate(() => window.meetFriend(86400000));
  await tapBond('open');
  assert.equal(await bondButton('accept').count(),0);
  assert.equal(await page.locator('#ni-arch').innerText(),'마음을 터놓는 사이');
  await tapBond('befriend');
  assert.equal(await page.locator('#ni-arch').innerText(),'서로 아끼는 친구');
  assert.match(await replies.last().innerText(),/같이 걸어요/);
  await tapBond('listen');
  await tapBond('back');
  await page.evaluate(() => window.meetFriend(86400000));
  await tapBond('open');
  assert.equal(await page.locator('#ni-st [data-bond]').first().innerText(),'이야기 마저 듣기');
  const changeActivity = activity => page.evaluate(next => {
    const { S } = window.bonds;
    const friend = S.active.find(a => a.npc.uuid === S.sel.uuid);
    const previous = friend.activity;
    friend.activity = next;
    return previous;
  }, activity);
  const prior = await changeActivity('work_focus');
  await tapBond('listen','이야기 마저 듣기');
  assert.equal(await bondButton('listen').innerText(),'오늘 어땠어요?');
  assert.equal(await bondButton('quiet').count(),0,'a tap on the old question did not start another');
  assert.match(await replies.last().innerText(),/그 얘기는 다음에/);
  await changeActivity(prior);
  await tapBond('back');
  await tapBond('open');
  assert.equal(await bondButton('listen').innerText(),'이야기 마저 듣기');
  await tapBond('listen');
  assert.equal(await bondButton('quiet').count(),1);
  await page.evaluate(() => window.bonds.changeBody());
  assert.deepEqual((await page.evaluate(() => window.friendState())).friends,[]);
  assert.equal(await bondButton('quiet').count(),0);
  await tapBond('open');
  await tapBond('listen');
  await page.evaluate(() => { window.bonds.pos.x = 30; });
  await tapBond('cheer');
  assert.equal(await bondButton('open').count(),0);
  assert.equal(await page.evaluate(() => window.bonds.trust()),0);
  assert.deepEqual(errors,[]);
  console.log('[PASS] Social drawer: four sizes, ordinary chat, reconciliation, map, notes, body switch and distance');

  // The phone shell moves the play-as button into its footer on the
  // street and puts it back at the table. Its CSS caption must still
  // identify the tone picker, never the adjacent citizen action.
  await page.goto(base);
  for (const file of ['src/ui/ui.css','src/npc/npc.css','src/mobile-touch.css','src/ui/panels.css',
    'public/interact/city-interact.css','public/ui/controls.css','public/ui/screens.css']) await page.addStyleTag({path:file});
  await page.evaluate(() => localStorage.clear());
  await page.evaluate(setupDrawer,{bonds:true});
  await page.evaluate(async () => {
    const {screens} = await import('./ui/screens.js');
    const game = window.__game ||= {};
    game.place = () => [];
    game.screens = screens(game, () => '');
    window.meet(0);
  });
  await page.waitForSelector('.world-foot #ni-live',{state:'attached'});
  await page.evaluate(joinTable);
  await page.waitForSelector('.npc-bar #ni-live',{state:'visible'});
  for (const [w,h] of [[390,844],[320,568],[568,320]]) {
    await mobileSize(w,h);
    await touchRow('#ni-live,#ni-rel');
    assert.ok(await page.evaluate(() => {
      const rect = id => document.getElementById('ni-'+id).getBoundingClientRect();
      const caption = rect('reg'), picker = rect('rel'), play = rect('live');
      return caption.width > 0 && caption.left >= picker.left-1 && caption.right <= picker.right+1 &&
        caption.top >= picker.top && caption.bottom <= picker.bottom-12 && play.right <= picker.left;
    }), 'speech style over its own control at '+w);
  }
  await mobileSize(initialSize.width,initialSize.height);
  assert.deepEqual(errors,[]);

  // An explicit introduction belongs only to this pair's short local chat.
  // Reload with exactly the eight saved messages, never a separate name field.
  const at = Date.parse('2026-10-15T12:00:00+09:00');
  const introduce = async (conversation,time) => {
    await page.goto(base);
    for (const file of ['src/ui/ui.css','src/npc/npc.css','src/mobile-touch.css','src/ui/panels.css']) await page.addStyleTag({path:file});
    await page.evaluate(setupDrawer,{bonds:true,conversation,at:time});
    await page.locator('#ni-chat .npc-msg:not(.user):not(.old)').first().waitFor({timeout:5000});
  };
  await page.evaluate(() => localStorage.clear());
  await introduce({},at);
  await send('저는 학생이에요.',/./);
  await send('저는 서울이에요.',/./);
  await send('저는 강사예요.',/./);
  await send('제 이름 기억하세요?',/이름은 잘 모르겠어요/);
  await send('저는 한새봄이에요.',/한새봄 씨, 반가워요/);
  await tapBond('open');
  await tapBond('listen');
  await tapBond('cheer');
  const first = await page.evaluate(() => window.audit());
  assert.equal(first.conversation.c.findLast(m => m.r)?.r,2);
  assert.doesNotMatch(first.elsewhere,/한새봄/);
  await introduce(first.conversation,at+90000);
  assert.match(await replies.last().innerText(),/한새봄 씨/);
  assert.equal(await page.locator('#ni-arch').innerText(),'반가운 이웃');
  await send('제 이름 기억하세요?',/한새봄 씨라고 하셨죠/);
  assert.match((await replies.allInnerTexts()).slice(-2).join(' '),/응원해 주신/);
  await send('저 기억하세요?',/한새봄 씨, 기억하죠! 지난번에 마포구/);
  await send('우리 무슨 사이였죠?',/이웃/);
  await send('Call me Rowan.',/Rowan 씨/);
  await send('별샘이라고 불러 줘요.',/별샘 씨/);
  const fakeNumber = Array(3).fill('0000').join('-');
  await send('제 번호는 ' + fakeNumber,/개인 연락처/);
  await send("What's my name?",/별샘 씨라고 하셨죠/);
  await send('오늘 날씨는 어때요?',/./);
  await send('뭐 하고 계세요?',/./);
  await page.evaluate(() => window.meetFriend());
  await replies.first().waitFor();
  await send('제 이름 기억하세요?',/이름은 잘 모르겠어요/);
  const next = await page.evaluate(() => window.audit());
  assert.doesNotMatch(next.elsewhere,/한새봄|별샘|Rowan/);
  assert.ok(!JSON.stringify(next).includes(fakeNumber));
  await page.evaluate(() => window.meet(90000));
  await replies.last().waitFor();
  await send('제 이름 기억하세요?',/이름은 잘 모르겠어요/);
  await send('Call me Rowan.',/Rowan 씨/);
  await page.evaluate(() => window.bonds.changeBody());
  await send('Do you remember my name?',/이름은 잘 모르겠어요/);
  assert.deepEqual(errors, []);
  console.log('[PASS] Private names: return visit, support, new alias, expiry, citizen and body isolation');

  // A route or a remote reply isn't a rendezvous. Only an accepted call
  // and a subsequent street conversation with that person count once.
  await page.goto(base);
  for (const file of ['src/ui/ui.css','src/npc/npc.css','src/mobile-touch.css','src/ui/panels.css']) await page.addStyleTag({path:file});
  await page.evaluate(() => localStorage.clear());
  await page.evaluate(setupDrawer,{bonds:true});
  await replies.first().waitFor();
  await page.locator('#ni-close').tap();
  await page.evaluate(async () => {
    // Each visit jumps a full day while the real phone timer keeps ticking.
    // Schedule unsolicited messages outside the scenario. dateTest.ring()
    // still initiates the incoming call through the normal contact handler.
    const key = 'seoulworld-rpg.phone.v1';
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    const afterVisits = window.at + 30 * 86400000;
    localStorage.setItem(key, JSON.stringify({ ...saved, nextC: afterVisits, nextF: afterVisits }));
    await window.bonds.messages(true);
    window.dateTest.signals = [];
    window.__game.nationsim = { observe: (...args) => window.dateTest.signals.push(args) };
  });
  const offer = (h,d=40,offset=12) => page.evaluate(([h,d,offset]) => window.dateTest.call(h,d,offset),[h,d,offset]);
  const attended = () => page.evaluate(() => window.dateTest.meets());
  assert.equal(await offer(12.125),false,'workplace lunch');
  assert.equal(await offer(19.625,40,80),false,'caller is away');
  assert.equal(await offer(19.625,600),false,'no time to walk');
  assert.equal(await offer(20.95,1),false,'leaving in 4.5 seconds');
  const answer = page.locator('#ph .call .yes'), agree = page.locator('#ph .call .btn.g');
  async function takeCall() {
    // The handset slides in from offscreen. Tap when the actual answer
    // control is stable, in the viewport and receiving touch events.
    await answer.tap();
    await agree.waitFor();
  }
  assert.ok(await offer(19.625));
  await takeCall();
  assert.match(await agree.innerText(),/홍대입구.*20:27/s);
  await page.evaluate(() => { window.testHour = 20.95; });
  await agree.tap();
  assert.equal(await page.evaluate(() => window.dateTest.nav()),null,'recheck before accepting');
  await page.evaluate(() => window.dateTest.ring());
  await takeCall();
  assert.equal(await page.evaluate(() => window.dateTest.wait()),0,'preview does not hold the actor');
  await agree.tap();
  assert.ok(await page.evaluate(() => window.dateTest.wait() > 0 && window.dateTest.wait() <= 75.001));
  assert.deepEqual((await page.evaluate(() => window.friendState())).saved,[]);
  assert.equal(await page.evaluate(() => window.dateTest.nav()?.name),'홍대입구');
  assert.equal(await offer(19.625),false,'no overlapping invitations');
  await page.evaluate(() => window.dateTest.arrive(-12));
  await page.locator('#ph-nav span').filter({hasText:'홍대입구'}).waitFor();
  assert.equal(await page.locator('#ph-nav time').innerText(),'~20:27');
  // Accepting the first invitation can also unlock the first-chat toast.
  const prevSize = page.viewportSize();
  await page.evaluate(() => {
    document.body.classList.add('mb-port');
    document.body.insertAdjacentHTML('beforeend','<div id="visit-hud"><div id="mini"></div>' +
      '<div id="toast" class="glass" style="opacity:1">💬 업적 달성: 첫 인사</div>' +
      '<div id="speed"></div><div id="wanted" style="position:fixed;height:24px" hidden></div></div>');
  });
  for (const [width,driving] of [[390,false],[320,false],[320,true]]) {
    await page.setViewportSize({width,height:width === 320 ? 640 : 844});
    assert.ok(await page.evaluate(drive => {
      const el = id => document.getElementById(id), box = id => el(id).getBoundingClientRect();
      el('speed').style.display = drive ? 'block' : 'none';
      el('wanted').hidden = !drive;
      const nav = box('ph-nav');
      return nav.right <= box('mini').left && nav.bottom <= box('toast').top &&
        (!drive || box('wanted').bottom <= nav.top) &&
        [...el('ph-nav').querySelectorAll('span,time')].every(e => e.clientWidth && e.scrollWidth <= e.clientWidth);
    },driving), 'the place and deadline fit between the phone HUD and notification');
  }
  await page.setViewportSize(prevSize);
  await page.evaluate(() => {
    document.getElementById('visit-hud').remove();
    document.body.classList.remove('mb-port');
  });
  assert.equal(await attended(),0,'the public marker is still 12 m from the caller');
  async function messagesWithCaller(nextDay=false,table=false) {
    // Jump the game clock and open Messages in the same turn. A real-time
    // tick between them can otherwise ring the phone after a simulated day.
    await page.evaluate(([nextDay,table]) => {
      if (nextDay) window.dateTest.later();
      if (table) window.dateTest.table();
      window.listFriends();
    },[nextDay,table]);
    await page.locator('#ph .row').filter({hasText:'이준엽'}).first().tap();
  }
  async function followCaller() {
    await messagesWithCaller();
    await page.locator('#ph .chd').tap();
    await page.locator('#ph-pf .pb').filter({hasText:'만나러 가기'}).tap();
  }
  await followCaller();
  assert.ok(await page.evaluate(() => window.dateTest.wait() > 1),'the same profile keeps the date');
  await page.evaluate(() => window.dateTest.arrive(-1));
  await page.waitForFunction(() => !window.dateTest.nav());
  assert.equal(await page.locator('#ph.on,#npc-drawer.open').count(),0);
  assert.equal(await attended(),0);
  await page.evaluate(() => window.dateTest.remote());
  assert.doesNotMatch(await page.evaluate(() => window.channelState().reply),/여기예요|알아봤어요/);
  const beforeWelcome = await page.evaluate(() => window.channelState());
  await page.evaluate(() => window.meetFriend(61000));
  await replies.filter({hasText:'오는 길은 괜찮았어요?'}).waitFor();
  const welcomed = await page.evaluate(() => window.channelState());
  assert.equal(welcomed.visits,beforeWelcome.visits);
  assert.equal(welcomed.affinity,beforeWelcome.affinity);
  assert.match(await page.locator('#ni-chat .npc-msg.user').last().innerText(),/저 도착했어요/);
  assert.equal(await attended(),0,'neither texting nor opening the drawer counts');
  assert.deepEqual(await page.evaluate(() => window.dateTest.signals), []);
  assert.deepEqual(await page.evaluate(() => window.dateTest.kept()),[]);
  const hello = page.locator('#ni-st [data-meet]');
  assert.deepEqual(await hello.allTextContents(),['잘 찾아왔어요!', '오래 기다렸어요?']);
  assert.equal(await page.locator('#ni-ride').isVisible(),false);
  await send('잘 지냈어요?',/바람 쐬러/);
  const met = await page.evaluate(() => window.channelState());
  assert.equal(met.visits,beforeWelcome.visits+1);
  assert.equal(met.affinity,beforeWelcome.affinity+.04);
  assert.equal(await hello.count(),0);
  assert.ok(await page.locator('#ni-ride').isVisible());
  assert.ok(await page.evaluate(() => window.dateTest.wait() < 1));
  await send('오늘은 뭐 하세요?',/./);
  assert.equal(await attended(),1);
  assert.deepEqual(await page.evaluate(() => window.dateTest.kept()),['홍대입구']);
  await page.locator('#ni-close').tap();
  await page.evaluate(() => { window.bonds.pos.x -= 11; });
  await followCaller();
  await page.locator('#ph-nav span').filter({hasText:'이준엽'}).waitFor();
  await page.evaluate(() => { window.dateTest.arrive(-1); window.bonds.pos.y = 5; });
  await page.locator('#ph-nav small').filter({hasText:/^1m$/}).waitFor();
  await page.evaluate(() => { window.bonds.pos.y = 0; });
  await page.waitForFunction(() => !window.dateTest.nav());
  await page.evaluate(() => { window.bonds.pos.x -= 11; });
  // A later visit to the same place. Initiate it ourselves, with no
  // random phone call, route replacing another one, or credit on preview.
  await messagesWithCaller(true);
  const askAgain = page.locator('#ph .chips button').filter({hasText:'지난번처럼 홍대입구에서 볼까요?'});
  await askAgain.waitFor();
  assert.equal(await page.evaluate(() => window.dateTest.wait()),0);
  await askAgain.tap();
  assert.ok(await page.evaluate(() => window.dateTest.wait() > 1));
  assert.equal(await page.evaluate(() => window.dateTest.nav()?.name),'홍대입구');
  assert.match(await page.evaluate(() => window.channelState().reply), /20:27/);
  assert.equal(await attended(),1);
  await page.evaluate(() => dispatchEvent(new CustomEvent('koop:body')));
  assert.equal(await page.evaluate(() => window.dateTest.nav()),null);
  assert.ok(await page.evaluate(() => window.dateTest.wait() < 1));
  await messagesWithCaller(true);
  await askAgain.tap();
  await page.evaluate(() => window.dateTest.arrive(-1));
  await page.waitForFunction(() => !window.dateTest.nav());
  await page.evaluate(() => window.meetFriend());
  await replies.filter({hasText:'또 여기서 만나네요'}).waitFor();
  assert.equal(await attended(),1);
  assert.equal(await page.locator('#ni-chat .npc-msg.user').last().innerText(),'지난번처럼 홍대입구에서 볼까요?');
  await page.locator('#ni-close').tap();
  await page.evaluate(() => window.meetFriend());
  assert.equal(await replies.filter({hasText:'또 여기서 만나네요'}).count(),1);
  assert.equal(await hello.first().innerText(),'또 왔어요!');
  assert.ok(!await page.evaluate(() => window.dateTest.offered()),'a call and two openers still leave the decision to the player');
  await hello.first().tap();
  await replies.filter({hasText:'단골 약속 장소'}).waitFor();
  assert.equal(await hello.count(),0);
  assert.equal(await attended(),2);
  assert.deepEqual(await page.evaluate(() => window.dateTest.kept()),['홍대입구','홍대입구']);
  assert.ok(await page.evaluate(() => window.dateTest.offered()),'only the repeat face-to-face answer can lead to a stroll');
  assert.ok(!await page.evaluate(() => window.dateTest.subjects().some(t=>t==='또 왔어요!' || t==='잘 찾아왔어요!')),
    'do not quote a short arrival reply as a conversation topic at the next meeting');
  await page.locator('#ni-close').tap();
  // On a third visit, respond to the actual question instead of replaying
  // the first reunion. Conditions can change while we walk there.
  await page.evaluate(() => { window.bonds.pos.x -= 11; });
  await messagesWithCaller(true);
  await askAgain.tap();
  await page.evaluate(() => { window.raining = true; window.dateTest.arrive(-1); });
  await page.waitForFunction(() => !window.dateTest.nav());
  await page.evaluate(() => window.meetFriend());
  await replies.filter({hasText:'비가 와서 잘 안 보이던데'}).waitFor();
  assert.equal(await attended(),2);
  assert.equal(await hello.first().innerText(),'금방 찾았어요!');
  await hello.first().tap();
  await replies.filter({hasText:'여기만 오면 저절로'}).waitFor();
  assert.equal(await attended(),3);
  assert.deepEqual(await page.evaluate(() => window.dateTest.kept()),Array(3).fill('홍대입구'));
  await page.locator('#ni-close').tap();
  await page.evaluate(()=>{window.dateTest.returnWalk();window.meetFriend();});
  const stroll=replies.filter({hasText:'홍대입구에서 같이 걸었잖아요'});
  await stroll.last().waitFor();
  await page.locator('#ni-close').tap();
  await page.evaluate(()=>window.meetFriend());
  assert.equal(await stroll.count(),1,'reopening the drawer must not repeat the memory');
  assert.equal(await attended(),3,'a return to this pavement is not an appointment');
  await page.locator('#ni-close').tap();
  await page.evaluate(() => { window.raining = false; window.bonds.pos.x -= 11; });
  await followCaller();
  await page.locator('#ph-nav span').filter({hasText:'이준엽'}).waitFor();
  await page.evaluate(() => window.bonds.S.active.pop() && true);
  await page.waitForFunction(() => !window.dateTest.nav());
  assert.equal(await attended(),3,'directions alone do not count, even if the actor despawns');
  assert.deepEqual(await page.evaluate(() => window.dateTest.signals), [['meet'],['meet'],['meet']]);
  assert.deepEqual(errors,[]);
  console.log('[PASS] Phone rendezvous: public slot, ETA, late recheck, arrival, SMS and face-to-face credit');

  // A week after an order, explicitly asking to go back can lead
  // to a walk. The opening line is still just an opening line.
  await page.goto(base);
  for (const file of ['src/ui/ui.css','src/npc/npc.css','src/mobile-touch.css','src/ui/panels.css']) await page.addStyleTag({path:file});
  await page.evaluate(() => localStorage.clear());
  await page.evaluate(setupDrawer,{bonds:true});
  await replies.first().waitFor();
  await page.locator('#ni-close').tap();
  await page.evaluate(async () => { await window.bonds.messages(); window.dateTest.table(); });
  await messagesWithCaller();
  await askAgain.tap();
  await page.evaluate(() => window.dateTest.arrive(-1));
  await page.waitForFunction(() => !window.dateTest.nav());
  await page.evaluate(() => window.meetFriend());
  const backToTable=hello.filter({hasText:'동네카페 다시 갈까요?'});
  await backToTable.waitFor();
  assert.equal(await hello.count(),2);
  assert.equal(await page.evaluate(() => window.dateTest.offered()),false);
  await backToTable.tap();
  await replies.filter({hasText:'지난번엔 카페라테 드셨죠?'}).waitFor();
  assert.equal(await attended(),1);
  assert.equal(await page.evaluate(() => window.dateTest.offered()),true);
  assert.deepEqual(errors,[]);


  // Greeting first must leave room to suggest the shop by name. A
  // follow-up can change the walk, never the meeting count.
  const nextTable = async () => {
    await page.locator('#ni-close').tap();
    await messagesWithCaller(true,true);
    await askAgain.tap();
    await page.evaluate(() => window.dateTest.arrive(-1));
    await page.waitForFunction(() => !window.dateTest.nav());
    await page.evaluate(() => window.meetFriend());
    await backToTable.waitFor();
  };
  const destination = () => page.evaluate(() => window.dateTest.destination());
  await send('다음에요.', /오늘은 여기서 얘기해요/);
  assert.equal(await destination(),undefined);
  await nextTable();
  await hello.first().tap();
  await replies.filter({hasText:'같이 갔던 동네카페'}).last().waitFor();
  assert.equal(await destination(),undefined);
  await send('동네카페 다시 갈까요', /카페라테 드셨죠/);
  assert.equal(await destination(),'동네카페');
  assert.equal(await attended(),2);
  await nextTable();
  await send('What did we have last time?', /동네카페에서 카페라테/);
  assert.equal(await destination(),undefined);
  await send('Shall we go there again?', /나란히 걸어가요/);
  assert.equal(await destination(),'동네카페');
  assert.equal(await attended(),3);
  await nextTable();
  await send('지난번에 뭐 먹었죠?', /동네카페에서 카페라테/);
  await send('동네카페 말고 다른 데 갈래요?', /오늘은 여기서 얘기해요/);
  assert.equal(await destination(),undefined);
  await send('거기 다시 갈까요?', /.+/);
  assert.equal(await destination(),undefined);
  assert.equal(await attended(),4);
  assert.deepEqual(errors,[]);


  // Texting someone nearby with a different face-to-face chat underneath
  // must leave the visible speaker, the day's activity and visits alone.
  await page.goto(base);
  await page.setViewportSize({width:390,height:844});
  for (const file of ['src/ui/ui.css','src/npc/npc.css','src/mobile-touch.css','src/ui/panels.css']) await page.addStyleTag({path:file});
  await page.evaluate(() => localStorage.clear());
  await page.evaluate(setupDrawer,{bonds:true});
  await replies.first().waitFor();
  const pair = await page.evaluate(() => window.bonds.messages());
  await page.locator('#ph .row').filter({hasText:pair.recipient}).first().tap();
  await page.locator('#ph-chat .cb:not(.me):not(.dots)').first().waitFor();
  const messages = page.locator('#ph-chat .cb:not(.me):not(.dots)');
  const count = await messages.count();
  await page.locator('#ph-say').fill('내일도 이야기해요.');
  await page.locator('#ph .cin button').tap();
  await messages.nth(count).waitFor();
  const remote = await page.evaluate(() => window.channelState());
  assert.equal(remote.reply,await messages.last().innerText());
  assert.equal(remote.visits,0);
  assert.equal(remote.claims,0);
  assert.equal(remote.selected,pair.original);
  assert.equal(remote.pick,pair.original);
  const checkPhoneShape = async () => {
    const box = await page.locator('#ph.on').boundingBox();
    const {width, height} = page.viewportSize();
    const rotated = width > height && height <= 500 && width >= 450;
    assert.ok(box && Math.abs(box.width * (rotated ? 15 / 31 : 31 / 15) - box.height) < 1,
      'phone must keep its 300 by 620 proportions in either orientation at ' + JSON.stringify(page.viewportSize()));
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height);
  };
  for (const [w,h] of [[320,568],[568,320],[844,390],[390,844]]) {
    await mobileSize(w,h);
    await checkPhoneShape();
    await touchRow('#ph-say,#ph-chat ~ .cin button');
    assert.ok((await page.locator('#ph-chat').boundingBox()).height >= 90);
  }
  await page.evaluate(() => window.phoneHome());
  await mobileSize(320,568);
  await checkPhoneShape();
  const icons = await page.locator('#ph .ph-v > .ph-g .ph-a,#ph .ph-dk .ph-a').evaluateAll(apps =>
    apps.length > 4 && apps.every(a => {
      a.scrollIntoView({block:'nearest'});
      const i = a.querySelector('i').getBoundingClientRect(), label = a.querySelector('span');
      return (!label || label.scrollWidth <= label.clientWidth+1 && label.scrollHeight <= label.clientHeight+1)
        && a.contains(document.elementFromPoint(i.x+i.width/2,i.y+i.height/2));
    }));
  assert.ok(icons,'app label clipped or icon tap intercepted');
  await mobileSize(390,844);
  await page.evaluate(() => window.closePhone());
  assert.ok((await page.locator('#ni-name').innerText()).includes(pair.name));
  await page.locator('#ni-close').tap();
  await page.evaluate(() => window.meet(0));
  await send('오늘은 뭐 하세요?', /./);
  const resumed = await page.evaluate(() => window.channelState());
  assert.equal(resumed.last,'오늘은 뭐 하세요?');
  assert.equal(resumed.reply,remote.reply);
  assert.equal(resumed.claims,1);
  assert.deepEqual(errors,[]);
  console.log('[PASS] A phone message leaves the in-person conversation and schedule intact');

  // The previous owner can still have both a focused draft and a delayed reply.
  assert.equal(await page.evaluate(() => window.phoneRace.unpaid()), true, 'failed checkout keeps the current body');
  assert.equal(await page.evaluate(() => window.phoneRace.failedSave()),true,'failed phone save keeps the current body');
  await page.evaluate(() => window.phoneRace.start());
  await page.locator('#ph .row').filter({hasText:pair.recipient}).first().tap();
  await messages.first().waitFor();
  await page.locator('#ph-say').fill('별샘이라고 불러 줘요.');
  await page.locator('#ph .cin button').tap();
  await page.waitForFunction(() => !!window.phoneRace.release);
  await page.locator('#ph-say').fill('답장 계속 쓰는 중');
  assert.equal(await page.evaluate(() => window.phoneRace.switch()),true);
  assert.equal(await page.locator('#ph-say,#ph-chat').count(),0);
  assert.deepEqual(await page.evaluate(() => window.phoneRace.saved()),[]);
  await page.evaluate(() => window.phoneRace.release());
  await page.evaluate(() => new Promise(requestAnimationFrame));
  assert.deepEqual(await page.evaluate(() => window.phoneRace.saved()),[]);
  assert.equal(await page.locator('#ph-say,#ph-chat').count(),0);
  await page.evaluate(() => window.closePhone());
  assert.deepEqual(errors,[]);
  console.log('[PASS] Both the draft and pending reply stay with the previous citizen');

  for (const quiet of [true, false]) {
    assert.deepEqual(await page.evaluate(quiet => window.phoneRace.rejoin(quiet), quiet),
      [true, true, true, true, true, ['Ready', 'Station']],
      'reselecting the citizen after another tab returned reloads messages without paying an old shift');
  }
  assert.deepEqual(await page.evaluate(() => window.phoneRace.closed()), [true, true, true, true, true, []],
    'a tab left behind by a closed tab saves again when shown and can possess another citizen');
  assert.deepEqual(errors,[]);

  await page.goto(base);
  await page.evaluate(()=>localStorage.clear());
  assert.deepEqual(await page.evaluate(setupDrawer,{bonds:true,regional:true}),
    {explicit:false,canContact:false,greeted:false,fallback:true,listed:false,otherArea:true},
    'regional self cannot be greeted through the drawer or phone');
  assert.deepEqual(errors,[]);

  // A pin can be empty. One actual text opens a different question at
  // the next in-person meeting, and a direct answer works away from the pin.
  for (const path of ['text','here']) {
    await page.goto(base);
    await page.evaluate(()=>localStorage.clear());
    for (const file of ['src/ui/ui.css','src/npc/npc.css','src/mobile-touch.css','src/ui/panels.css']) await page.addStyleTag({path:file});
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(setupDrawer,{wishes:true,id:'16f95abbf0824b1eb2e822d4ed3bb151',at:Date.parse('2026-12-16T15:00:00+09:00')});
    await page.evaluate(()=>window.encounter.start());
    assert.equal(await page.locator('#god-wish').count(),1);
    assert.match(await page.locator('#wish-main').textContent(),/오성전한테 안부를 묻고 싶다/);
    const stats=()=>page.evaluate(()=>window.encounter.stats());
    if (path==='text') {
      await page.waitForTimeout(1150);
      assert.deepEqual(await stats(),[0,0,0,0]);
      await page.locator('#god-wish .chip').tap();
      await page.locator('#wish-main .au').tap();
      assert.equal(await page.evaluate(()=>window.encounter.chat()),0);
      await page.locator('#ph-say').fill('나중에 쓸 말');
      await page.locator('#ph-chat+.chips [data-check-in]').tap();
      await page.locator('#ph-chat .cb:not(.me):not(.dots)').first().waitFor();
      assert.equal(await page.locator('#ph-say').inputValue(),'나중에 쓸 말');
      assert.equal(await page.locator('#ph-chat+.chips [data-check-in]').count(),0);
      // the wish chip hides under an open phone (body.ui-modal, first-play UI): so read its text, not what is drawn
      assert.match(await page.locator('#god-wish .chip').textContent(),/문자를 보냈습니다/);
      assert.equal(await page.evaluate(()=>window.encounter.post()),undefined);
      assert.deepEqual(await stats(),[1,1,0,1]);
    }
    await page.evaluate(()=>window.encounter.arrive());
    assert.equal(await page.locator('#ni-arch').textContent(),'친구');
    assert.match(await page.locator('#ni-reg').textContent(),/편한 반말/);
    assert.match(await page.locator('#ni-rel option:checked').innerText(),/편한 동네 친구/);
    const say=page.locator('#ni-st [data-check-in]');
    if (path==='text') {
      await page.locator('#ni-chat').getByText('문자로 얘기하다 얼굴 보니까 더 좋네!').waitFor();
      assert.match(await say.innerText(),/내 문자/);
    } else assert.match(await say.innerText(),/오늘 네 생각/);
    await say.tap();
    if (path==='text') await page.locator('#ni-chat').getByText(/한창 집중하던/).waitFor();
    assert.equal(await say.count(),0);
    assert.deepEqual(await stats(),[1,1,1,1]);
    assert.equal(await page.evaluate(()=>window.encounter.register()),'편한 반말');
    const back=async()=>{
      await page.locator('#ni-close').tap();
      await page.evaluate(()=>window.encounter.arrive());
    };
    if (path==='here') {
      await back();
      await page.locator('#ni-chat').getByText('지난번엔 얘기하다 시간 가는 줄 몰랐어.').waitFor();
      assert.match(await say.innerText(),/넌 오늘 어땠어/);
      await say.tap();
      assert.equal(await page.evaluate(()=>window.encounter.register()),'편한 반말');
      assert.deepEqual(await stats(),[1,1,2,1]);
    }
    await back();
    assert.equal(await say.count(),0);
    await page.evaluate(()=>window.encounter.start());
    assert.equal(await page.locator('#wish-main').textContent(),'');
    await page.locator('#ni-rel').selectOption({index:0});
    assert.match(await page.locator('#ni-reg').textContent(),/해요체/);
    await page.evaluate(()=>window.encounter.switch());
    assert.equal(await page.locator('#god-wish').count(),0);
    assert.deepEqual(await stats(),[1,1,path==='here'?2:1,1]);
  }
  assert.deepEqual(errors,[]);
  console.log('[PASS] A wrong-place pin, a text, an in-person return and concurrent starts share one wish');

  // The baked homes of Baek and Kim share a doorway. Elsewhere, sample
  // the same one-second visit callback with a stationary, driving,
  // teleporting and walking resident, without waiting for a long real trip.
  await page.goto(base);
  const visitCounts=await page.evaluate(async()=>{
    const W=await import('./god/wish.js');
    const load=key=>fetch('data/npc/'+key+'.json').then(r=>r.json());
    const {citizens}=await load('seoul-citizens'),{homes,rel}=await load('routines');
    for (const c of citizens) {c.rel=rel[c.uuid];c.anchors.home=homes[c.uuid];}
    const npc={who:id=>citizens.find(c=>c.uuid===id)}, pos={x:0,z:0};
    const s={};
    window.__god={s,sv(){}};
    const g=window.__game={npc,st:{pos,mode:'walk',onGround:true},manifest:{origin:{lon:127,lat:37.55,kx:88100,kz:111000}}};
    Date.now=()=>Date.parse('2026-12-16T12:00:00+09:00');
    let tick;
    const interval=window.setInterval;
    window.setInterval=(fn,ms)=>{if (ms===1000) tick=fn;return interval(fn,60000);};
    const begin=displayName=>{
      const n=citizens.find(c=>c.displayName===displayName);
      npc.life={n};
      return W.start({npc,n,hr:12,sit:'lonely',fill:x=>x,v:{}});
    };
    try {
      await begin('백규훈');
      const same=!!g.wishAt;
      await begin('고선미');
      const log=[same,!!g.wishAt];
      const step=(dx,mode='walk')=>{g.st.mode=mode;pos.x=g.wishAt.x+dx;pos.z=g.wishAt.z;tick();log.push(s.wn||0);};
      step(0); step(0);
      g.traffic={riding:true}; step(1.5); step(3.5);
      g.traffic.riding=false; step(4); g.st.tpFrom=[0,0,1]; step(8);
      g.st.seat={}; step(12); g.st.seat=null;
      npc.atWalkingStop=()=>false; step(16);
      npc.atWalkingStop=()=>true; step(20);
      step(24,'drive'); step(28); step(-22); step(-20); step(-18);
      return log;
    } finally { window.setInterval=interval; W.stop(); }
  });
  assert.deepEqual(visitCounts.slice(0,2),[false,true]);
  assert.ok(visitCounts.slice(2,-1).every(n=>n===0),JSON.stringify(visitCounts));
  assert.equal(visitCounts.at(-1),1);
  assert.deepEqual(errors,[]);

  // A long arrival tip and a wrapped wish can leave only a few lines for the choices.
  await page.goto(base);
  await page.setViewportSize({ width:390, height:664 });
  await page.addStyleTag({ path:'src/mobile-touch.css' });
  await page.evaluate(async () => {
    document.body.classList.add('mb-port');
    document.body.innerHTML = '<div id="toast" style="height:105px">Tip</div>';
    document.getElementById('toast').style.opacity = 1;
    (await import('./ui/side-dock.js')).start();
    const n = { uuid:'arrival', displayName:'Soyeon', age:25, plan:[], anchors:{} };
    window.__game = { ensureNpc:() => ({life:{n}}) };
    const V = await import('./god/vignette.js');
    await V.start(n,12);
    window.__popped = !!document.getElementById('god-vg'); // scenes open only on request (phone app)
    window.__opened = V.scene();
    document.querySelector('#god-wish.min').style.height = '54px';
  });
  const card = page.locator('#god-vg.on');
  const tease = card.locator('.vg-tease');
  assert.deepEqual(await page.evaluate(() => [window.__popped, window.__opened]), [false, true]);
  assert.equal(await tease.getAttribute('aria-expanded'), 'true');
  assert.ok(await card.locator('.c').isVisible());
  await card.locator('.vg-fold').tap();
  assert.ok(await tease.isVisible());
  await tease.tap();
  await card.locator('.sd-grip').waitFor();
  const box = await card.boundingBox(), tip = await page.locator('#toast').boundingBox(), wish = await page.locator('#god-wish').boundingBox();
  assert.ok(box.y >= tip.y + tip.height && box.y + box.height <= wish.y, JSON.stringify({box,tip,wish}));
  // A first teleport can announce a power while the citizen's opening choices are active.
  const clearance = await page.evaluate(() => {
    const tip = document.getElementById('toast');
    tip.style.opacity = 0;
    const wake = document.createElement('div');
    wake.id = 'god-wake';
    wake.style.cssText = 'position:fixed;height:100px';
    document.body.appendChild(wake);
    const gap = document.getElementById('god-vg').getBoundingClientRect().top - wake.getBoundingClientRect().bottom;
    wake.remove();
    tip.style.opacity = 1;
    return gap;
  });
  assert.ok(clearance >= 4, 'the power notice clears the opening choices');
  const touch = await page.context().newCDPSession(page);
  // Chromium may omit scrollend for a CDP touch sequence. Require real
  // movement and a settled position before tapping the last choice.
  const initialTop = await card.evaluate(el => el.scrollTop);
  for (let i = 0; i <= 6; i++) {
    await touch.send('Input.dispatchTouchEvent', { type:i ? 'touchMove' : 'touchStart',
      touchPoints:[{x:box.x + 40,y:box.y + box.height - 10 - i * 16}] });
  }
  // Hold the finger still after scrolling to end the drag without a
  // fling. Otherwise Chromium may consume the first tap to stop momentum.
  await page.waitForFunction(({ el, initial }) => el.scrollTop > initial,
    { el: await card.elementHandle(), initial: initialTop }, { timeout: 3000 });
  await page.waitForTimeout(160);
  await touch.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
  await page.waitForFunction(async el => {
    const top = el.scrollTop;
    for (let i = 0; i < 3; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (el.scrollTop !== top) return false;
    }
    return true;
  }, await card.elementHandle(), { timeout: 3000 });
  assert.ok(await card.evaluate(el => el.scrollTop > 0), 'the swipe scrolled the choices');
  assert.equal((await card.boundingBox()).y,box.y,'scrolling moved the card');
  await card.locator('button.s').tap({ timeout:3000 });
  await card.waitFor({ state:'hidden',timeout:2000 });
  assert.deepEqual(errors, []);
  console.log('[PASS] mobile arrival: tip and wish clearance, touch scroll and final choice');

  // A second arrival while the wish module loads used to leave a null
  // stop handler, and clicking a fading card twice recorded two choices.
  await page.goto(base);
  const switches = await page.evaluate(async () => {
    const V = await import('./god/vignette.js');
    const god = window.__god = { s:{}, sv(){} };
    const citizen = i => ({uuid:'arrive-'+i,displayName:'Guest '+i,age:27,plan:[],anchors:{}});
    const first=citizen(1), second=citizen(2), npc={ life:{n:first}, open:false };
    window.__game = {ensureNpc:()=>npc};
    const outcomes=await Promise.allSettled([V.start(first,12),V.start(first,12)]);
    V.scene(); V.scene();
    const old = document.querySelector('#god-vg [data-i="0"]');
    const one = [document.querySelectorAll('#god-vg').length,document.querySelectorAll('#god-wish').length];
    npc.life={n:second};
    await V.start(second,12);
    V.scene();
    const count = () => god.s.b?.sjt?.length || 0;
    const key = () => dispatchEvent(new KeyboardEvent('keydown',{code:'Digit1',bubbles:true,cancelable:true}));
    const drawer=document.querySelector('#npc-drawer');
    const active=document.querySelector('#god-vg [data-i="0"]');
    drawer.classList.add('open'); npc.open=true;
    const covered = getComputedStyle(document.getElementById('god-vg')).display;
    old.click(); key(); await Promise.resolve();
    const behind=count();
    drawer.classList.remove('open'); npc.open=false;
    document.body.classList.add('ui-modal');
    key();
    const underModal=count();
    document.body.classList.remove('ui-modal');
    active.click(); active.click(); await Promise.resolve();
    const choices=count(), traces=Object.keys(god.s.t || {});
    const third=citizen(3);
    npc.life={n:third}; await V.start(third,12); V.scene();
    npc.life={n:first}; key();
    const switched=count();
    V.setAsking(false); key();
    return { outcomes:outcomes.map(x=>x.status), one, covered, behind, underModal, choices, traces, switched, final:count() };
  });
  assert.deepEqual(switches, {outcomes:['fulfilled','fulfilled'],one:[1,1],covered:'none',
    behind:0,underModal:0,choices:1,traces:['arrive-2'],switched:1,final:1});
  assert.deepEqual(errors,[]);
  console.log('[PASS] simultaneous arrivals, closed dialogue, overlay keys and one choice per card');


  // A wish can expand after the thought bubble was placed.
  await page.goto(base);
  await page.addStyleTag({ path: 'src/mobile-touch.css' });
  await page.evaluate(async () => {
    document.body.classList.add('mb-port');
    document.body.innerHTML = `<div id="npc-life" style="position:fixed;left:8px;top:295px">I should call my parents.</div>
      <div id="god-wish" style="position:fixed;left:8px;bottom:274px;width:300px;height:226px">Wish</div>`;
    (await import('./ui/side-dock.js')).start();
  });
  assert.equal(await page.locator('#npc-life').evaluate(el => getComputedStyle(el).visibility === 'visible'),false,'expanded wish covered the last thought');
  console.log('[PASS] expanded wish and last thought share a small viewport');

  // The menu that polls for busy windows can still be loading on the first frame.
  await page.goto(base);
  await mobileSize(568,320);
  await page.route('**/god/descend.js', r => r.fulfill({ contentType:'text/javascript', body:'export function play() {}' }));
  await page.evaluate(async () => {
    document.body.innerHTML = '<div id="mb-root"><div id="mb-stick"></div><div id="mb-actions"></div><div id="mb-ctx"></div></div><div id="npc-life-btn"></div><div id="life-pill"></div>';
    const home = {lat:0,lon:0,label:'Home'};
    window.__god = {s:{},sv(){}};
    const n = {uuid:'start',persona:'이웃과 산책하는 것을 좋아한다.',age:30,displayName:'Jin',plan:[[0,24,'home_rest','home']],anchors:{home}};
    const npc = {who:() => n,liveAs:p => { npc.life = p && {n:p}; }};
    const game = {ensureNpc:() => npc,ensureUi:() => new Promise(() => {}),
      manifest:{origin:{...home,kx:1,kz:1}},st:{pos:{x:0,z:0}}};
    await (await import('./npc/npc-spawn.js')).run(game,{...home,u:n.uuid,h:12,hd:0});
  });
  const controls = page.locator('#mb-stick,#mb-actions,#mb-ctx,#npc-life-btn,#life-pill');
  const visibility = () => controls.evaluateAll(els => els.map(e => getComputedStyle(e).visibility));
  assert.deepEqual(await visibility(),Array(5).fill('hidden'));
  await page.locator('#koop-me.on').waitFor();
  await touchRow('#koop-me button');
  await page.locator('#koop-me button').last().tap({timeout:3000});
  await page.locator('#koop-bd').waitFor({state:'detached',timeout:2000});
  assert.deepEqual(await visibility(),Array(5).fill('visible'));
  assert.deepEqual(errors, []);
  console.log('[PASS] first citizen choice hides and restores controls before menu boot');
  // The expanded place card sets a top inset. In short landscape mode
  // the toast must stay bottom-aligned without stretching across the NPC.
  await page.goto(base);
  await page.setViewportSize({width:844,height:340});
  for (const file of ['src/mobile-touch.css','src/npc/npc.css']) await page.addStyleTag({path:file});
  await page.evaluate(async () => {
    document.body.classList.add('mb-land');
    document.body.style.setProperty('--hudb','167px');
    document.body.innerHTML = `<div id="hud" class="xp"><div id="hud-me">Citizen</div></div>
      <button id="npc-life-btn">Auto</button>
      <button id="npc-prompt" style="display:block">Kwon Gyeongmuk, Songpa-gu, Commuting</button>
      <div id="toast" style="opacity:1">UI overlap check toast message with the place card open</div>`;
    (await import('./ui/side-dock.js')).start();
  });
  const promptBox = await page.locator('#npc-prompt').boundingBox();
  const toastBox = await page.locator('#toast').boundingBox();
  assert.ok(await page.locator('#npc-prompt').isVisible() && await page.locator('#toast').isVisible());
  assert.ok(toastBox.y >= promptBox.y + promptBox.height && toastBox.y + toastBox.height <= 340,
    JSON.stringify({promptBox,toastBox}));
  assert.deepEqual(errors, []);
  console.log('[PASS] landscape citizen prompt and expanded-place toast remain separate');

  await page.evaluate(() => {
    document.getElementById('toast').style.opacity = 0;
    document.getElementById('hud').classList.remove('xp');
    document.getElementById('npc-prompt').textContent = 'Kim Changseon Nowon-gu, Grocery shopping near the station';
    document.body.insertAdjacentHTML('beforeend', `
      <div id="mb-ctx" style="width:46px;height:154px"></div>
      <div class="ci-prompt" style="display:block">Subway</div>
      <div id="god-wish" style="position:fixed;left:188px;top:56px;width:360px;height:147px;overflow:auto">Wish</div>`);
  });
  for (const width of [844,740]) {
    await page.setViewportSize({width,height:340});
    const npc = await page.locator('#npc-prompt').boundingBox();
    const buttons = await page.locator('#mb-ctx').boundingBox();
    const wish = await page.locator('#god-wish').boundingBox();
    assert.ok(npc.x >= 130 && npc.x + npc.width <= buttons.x && wish.y + wish.height <= npc.y,
      JSON.stringify({width,npc,buttons,wish}));
    assert.ok(await page.locator('#npc-prompt').evaluate(el => el.scrollWidth <= el.clientWidth));
  }
  console.log('[PASS] long citizen prompt clears landscape controls and open wish');
  // Drive with the actual gauge, including touching portrait phones and safe insets.
  await page.goto(base);
  await page.addStyleTag({path:'src/mobile-touch.css'});
  await page.evaluate(async () => {
    document.body.innerHTML = `<div id="speed" style="display:block"><span id="spd">73</span><small>km/h</small></div>
      <div id="speed-limit" style="position:fixed;width:44px;height:44px">50</div>
      <div id="mb-top"><button id="mb-menu">M</button></div><div id="mini"></div>
      <div id="spd-w"><span class="dn">Seogyo-dong</span><span class="gu">Mapo-gu</span></div>`;
    window.fuelGauge = (await import('./app-ext/fleet.js')).fuelGauge;
  });
  for (const [width,height,inset,font] of [[844,390,0],[844,340,47],[568,320,0],[390,844,0],[360,740,0],[320,568,0],[320,568,0,'DejaVu Sans, sans-serif']]) {
    await page.evaluate(f => { document.body.style.fontFamily = f; },font || '');
    await page.setViewportSize({width,height});
    for (const [speed,fuel] of [[73,100],[138,9],[222,100],[222,null]]) {
      const result = await page.evaluate(({speed,fuel,inset}) => {
        document.body.classList.toggle('mb-land',innerWidth > innerHeight);
        document.body.classList.toggle('mb-port',innerWidth <= innerHeight);
        for (const side of ['l','r']) document.body.style.setProperty('--mb-'+side,inset+'px');
        document.getElementById('spd').textContent = speed;
        window.fuelGauge(fuel !== null,fuel,100);
        const boxes = Array.from(document.querySelectorAll('#mb-menu,#speed,#speed-limit,#mini,#spd-w'),e=>e.getBoundingClientRect());
        const speedBox = document.getElementById('speed').getBoundingClientRect();
        const fields = Array.from(document.querySelectorAll('#speed>*'),e=>e.getBoundingClientRect()).filter(r=>r.width);
        const gap = (a,b) => Math.max(b.left-a.right,a.left-b.right,b.top-a.bottom,a.top-b.bottom);
        const clear = (list,pad) => list.every((a,i)=>list.slice(i+1).every(b=>gap(a,b)>=pad));
        return {clear:clear(boxes,2), visible:fields.length===(fuel===null ? 2 : 3) && clear(fields,0) &&
          fields.every(r=>r.left>=speedBox.left && r.right<=speedBox.right+.01 && r.top>=speedBox.top-.01 && r.bottom<=speedBox.bottom+.01),
          boxes:boxes.map(r=>[r.x,r.y,r.right,r.bottom]),fields:fields.map(r=>[r.x,r.y,r.right,r.bottom])};
      },{speed,fuel,inset});
      assert.ok(result.clear && result.visible, JSON.stringify({width,speed,fuel,...result}));
    }
  }
  assert.deepEqual(errors,[]);
  console.log('[PASS] speed, fuel, local limit, place and map clear at six touch sizes');
  await page.addStyleTag({path:'public/gov/gov.css'});
  await page.addStyleTag({path:'src/subway.css'});
  const strings = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
  const {promptT} = JSON.parse(readFileSync('public/data/subway-meta.json', 'utf8'));
  await page.evaluate(text => {
    document.body.innerHTML = `<button class="gov-chip on"><b>Geumcheon-gu</b>
      <span class="gv-l"><span>Income 6.2 million won/mo</span><span>Satisfaction 70</span><span>Approval 91%</span></span></button>
      <div id="seoul-metro-prompt" style="display:block"></div>`;
    document.getElementById('seoul-metro-prompt').textContent = text;
  },strings[promptT].replace('{n}','Gasan Digital Complex').replace('{ls}','Line 1,Line 7'));
  for (const [width,height] of [[320,568],[390,844],[568,320],[844,340]]) {
    await page.setViewportSize({width,height});
    const cropped = await page.evaluate(() => {
      document.body.classList.toggle('mb-land',innerWidth > innerHeight);
      document.body.classList.toggle('mb-port',innerWidth <= innerHeight);
      const card = document.querySelector('.gov-chip');
      card.classList.add('on');
      const cuts = [...document.querySelectorAll('.gov-chip,.gv-l,.gv-l span')].filter(el => el.scrollWidth > el.clientWidth);
      card.classList.remove('on');
      const prompt = document.getElementById('seoul-metro-prompt');
      if (prompt.scrollWidth > prompt.clientWidth || prompt.getBoundingClientRect().right > innerWidth) cuts.push(prompt);
      return cuts.map(el => el.textContent);
    });
    assert.deepEqual(cropped, [], 'regional income and station prompt at ' + width);
  }
  console.log('[PASS] English income, satisfaction, approval and platform action fit narrow phones');

  // A var() inside an unsupported anchor() is parsed, then invalid at computed-value time.
  // Emulate engines without anchor positioning on current Chromium by using an unknown function.
  const routeCSS = readFileSync('src/ui/exploration.css', 'utf8');
  for (const fallback of [true, false]) {
    await page.goto('about:blank');
    await page.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1">
      <div id="explore-plan"><div id="hud" class="glass">
        <div id="where" class="where">Banpo-dong, Seocho-gu, Seoul</div>
        <div id="hud-me" class="sub"><div class="hm-a" data-route>
          <span class="hm-e">🚆</span><span class="hm-t">Commuting</span>
          <span class="hm-d">4.9km</span><span class="hm-r">↘<span class="hm-rl"> SE</span></span>
        </div></div>
      </div><button id="npc-life-btn" style="position:fixed;pointer-events:auto;font:700 11px system-ui">Follow</button></div>
      <div id="hud-time"><button id="ui-clock">14:04</button><button class="nw-pill" id="nw-pill">📰<b>9</b></button></div>
      <div id="god-wish" class="min" style="position:fixed"><button class="chip">Wishes</button><button class="duo">📷</button></div>
      <div id="mb-top" style="pointer-events:auto">${'<button type="button" class="explore-tool"></button>'.repeat(7)}</div>
      <div id="mb-root" data-mode="walk" class="active"><div id="mb-ctx">
        <button id="mb-btn-view" class="mb-ext mb-cap" style="display:block;user-select:none"></button>
      </div></div>
      <div id="explore-use"><button id="use-action"><i></i><span>우리 집 들어가기</span></button></div>`);
    for (const path of ['src/ui/ui.css', 'src/npc/npc.css', 'src/mobile-touch.css', 'public/ui/controls.css', 'public/news/news.css']) {
      await page.addStyleTag({ path });
    }
    await page.addStyleTag({ content: fallback ? routeCSS.replaceAll('anchor(', 'unsupported-anchor(') : routeCSS });
    for (const [width, height, inset = 0] of [[873, 393, 46], [844, 390], [667, 375], [667, 375, 22], [568, 320], [402, 874], [390, 844], [320, 568]]) {
      await page.setViewportSize({ width, height });
      const metrics = await page.evaluate(inset => {
        const $ = s => document.querySelector(s), box = s => $(s).getBoundingClientRect();
        const hit = s => {
          const r = box(s);
          return $(s).contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        };
        const gap = (a, b) => {
          const x = box(a), y = box(b);
          return Math.max(x.left - y.right, y.left - x.right, x.top - y.bottom, y.top - x.bottom);
        };
        const land = innerWidth > innerHeight, body = document.body;
        body.className = 'explore mb-touch ' + (land ? 'mb-land' : 'mb-port');
        body.style.setProperty('--mb-l', inset + 'px');
        body.style.setProperty('--mb-r', inset + 'px');
        body.style.setProperty('--mb-b', innerWidth === 402 ? '34px' : '0px');
        const actions = land
          ? [hit('.chip'), hit('.duo'), hit('#mb-top button'), gap('.chip', '#hud-time') >= 4, gap('.duo', '#mb-top') >= 4]
          : [hit('#use-action i'), hit('#mb-btn-view'), gap('#use-action', '#mb-btn-view') >= 6];
        const trips = [];
        for (const next of [false, true]) {
          $('.time')?.remove();
          if (next) $('.hm-t').insertAdjacentHTML('beforebegin', '<span class="hm-r time">08:30</span>');
          const follow = $('#npc-life-btn');
          follow.textContent = next ? '따라가기 중지' : 'Follow';
          follow.setAttribute('aria-pressed', String(next));
          body.classList.toggle('ui-z', next);
          body.style.setProperty('--uiz', next ? '1.3' : '1');
          body.style.setProperty('--follow-y', 'calc(var(--hud-top) + ' + box('#hud').height + 'px)');
          const btn = box('#npc-life-btn'), km = box('.hm-d');
          // Older Chromium returns unscaled coordinates inside a zoomed element.
          const scale = box('#explore-plan').height / box('#hud').height;
          trips.push([hit('#npc-life-btn'), btn.left - km.right * scale, innerWidth - inset - btn.right,
            Math.min(btn.bottom, km.bottom * scale) - Math.max(btn.top, km.top * scale), btn.height,
            btn.right - box('#explore-plan').right]);
        }
        $('.time')?.remove();
        return { actions, trips };
      }, inset);
      const detail = JSON.stringify({ width, fallback, metrics });
      assert.ok(metrics.actions.every(Boolean), detail);
      for (const [tap, distance, right, row, height, overflow] of metrics.trips) {
        // Keep the full button inside the card bounds used to place the bus line after rotation.
        assert.ok(overflow <= 1, detail);
        assert.ok(tap && distance >= 4 && right >= 0 && row > 4 && height < 55, detail);
      }
    }
  }
  console.log('[PASS] Phone route, wishes, home and view stay readable and tappable with or without anchors');
} finally {
  await browser.close();
}
