// Use the actual nearby hooks, E provider, meshes and wallet contract. No network or game loop.
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createSights } from '../public/sights/index.js';
import { AT, BOOTH, CAR } from '../public/nature/seouldal.js';
import { WALL, ROUTES, FACETS } from '../public/nature/ttukseom.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import { createMessages } from '../public/ui/messages.js';
import { swap } from '../public/god/body.js';
import { ACTIVE, captureLife, sampleStorage, stageLife } from '../tools/pc/life-state.mjs';
import { frame, STEP, WATER, DECK, wrap } from '../public/sights/pedalo-core.js';

const root = new URL('../public/',import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path,root)));
const scene = new THREE.Scene(), pos = new THREE.Vector3(), st = {pos,mode:'walk',yaw:0,walkPhase:0,camYaw:0,camPitch:.3,camDist:8,seat:null};
const bus = new EventTarget(), providers = [], payments = [], storage = new Map(), timers = new Map();
let serial = 0, clock = 5000, dialog;
const node = () => ({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},querySelector:node,
  addEventListener(){},isConnected:true,remove(){this.isConnected=false;},append(){},appendChild(el){if(el.id==='god-vg') dialog=el;}});
const old = ['performance','__game','__god','sessionStorage','localStorage','document','fetch','addEventListener','removeEventListener','dispatchEvent','requestAnimationFrame','cancelAnimationFrame','setTimeout','clearTimeout']
  .map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
const g = {st,scene,THREE,hour:14,keys:new Set(),manifest:{origin:{lat:37.5665,lon:126.978,kx:88237.38,kz:110950}},
  streamer:{collider:{hits:()=>false,kindAt:()=>0},roadWaysAround:()=>[]},heightAt:()=>5,coverAt:()=>1,
  npc:{life:{n:{uuid:'one'}},guests:[]},interact:{register:p=>providers.push(p)},
  ensureQuests:async()=>({stats:()=>({won:100000}),addWon:n=>{payments.push(n);return true;}})};
const step = () => scene.userData.nearby.step(.5,pos);
const below = () => { st.metro={}; scene.userData.nearby.below(pos); };
const query = pattern => {
  const out=[]; for (const p of providers) p.near(pos.x,pos.z,out);
  const item = out.find(o=>pattern.test(o.label)); assert.ok(item,String(pattern)); return item;
};
async function open(id) {
  st.metro=null; const api=createSights(scene);
  // Isolate just this sight, including its real dynamic import and provider.
  const entry=api.all.find(s=>s.id===id); api.all.splice(0,api.all.length,entry);
  step(); await entry.wait; step(); assert.ok(entry.made,id);
  return { api,site:entry.made };
}
const saved = {sights:{seouldal:{ticket:25000}}};
try {
  Object.assign(globalThis,{performance:{now:()=>clock},document:{baseURI:root.href,head:node(),body:node(),createElement:node,getElementById:()=>null},
    __game:g,__god:{s:saved,sv(){}},fetch:async url=>({json:()=>json(url)}),
    addEventListener:bus.addEventListener.bind(bus),removeEventListener:(k,f,o)=>bus.removeEventListener(k,f,o===true?{capture:true}:o),
    dispatchEvent:bus.dispatchEvent.bind(bus),requestAnimationFrame:f=>{queueMicrotask(f);return ++serial;},cancelAnimationFrame(){},
    setTimeout:(fn,ms)=>{timers.set(++serial,{fn,ms});return serial;},clearTimeout:id=>timers.delete(id)});
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{
    getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
  const cases = {
    async seouldal() {
      const [x,z,yaw]=AT,[u,v]=BOOTH;
      pos.set(x+Math.cos(yaw)*u+Math.sin(yaw)*(v+1.95),5,z-Math.sin(yaw)*u+Math.cos(yaw)*(v+1.95));
      g.weather={mode:'rain'};
      const {api}=await open('seouldal');
      const first=query(/돌려받기/); g.npc.life.n.uuid='two';
      const live=query(/돌려받기/); await first.run();
      assert.deepEqual(payments,[]); assert.equal(saved.sights.seouldal.ticket,25000);
      await live.run(); assert.deepEqual(payments,[25000]); api.dispose(); delete g.weather;
    },
    async balloon() {
      pos.set(AT[0]+2.5,5+CAR.floor,AT[1]);
      saved.sights.seouldal.ticket=25000;
      const person=new THREE.Group(), replacement=new THREE.Group();
      replacement.visible=false; g.getPerson=()=>person; g.streamer.hasTerrainAt=()=>true;
      st.camDist=8; st.camPitch=.3;
      const {api,site}=await open('seouldal');
      for(let step=0;step<100 && !site.mesh;step++) {
        for(const [k,t] of [...timers]) if(!t.ms) {timers.delete(k);t.fn();}
        await Promise.resolve();
      }
      assert.ok(site.mesh); site.begin();
      for(let i=0;i<33;i++) step();
      assert.ok(st.airView); st.airView.apply(new THREE.PerspectiveCamera(),new THREE.Vector3());
      assert.equal(person.visible,false); g.getPerson=()=>replacement; g.npc.life.n.uuid='third';
      st.camDist=5; st.camPitch=.43; below();
      assert.equal(person.visible,true); assert.equal(replacement.visible,false);
      assert.equal(st.camDist,5); assert.equal(st.camPitch,.43); assert.equal(st.airView,null);
      api.dispose(); delete g.getPerson; delete g.streamer.hasTerrainAt;
    },
    async pedalo() {
      const place=json('data/sights/pedalo.json').places.find(p=>p.id==='jamsil');
      const p=frame(place).out(...STEP.duck); pos.set(p.x,WATER+DECK.top,p.z);
      const {site,api}=await open('pedalo'); site.force({month:7,hour:14}); step();
      const old=query(/오리배 타기/); st.camFloor=-7;
      await old.run(); assert.ok(st.seat(.05)); assert.equal(st.camFloor,WATER+.7);
      const before=payments.length; below(); st.metro=null; await old.run();
      assert.equal(payments.length,before); assert.equal(st.seat,null); assert.equal(st.camFloor,-7);
      api.dispose();
    },
    async ttukseom() {
      const [x,z]=WALL.at(ROUTES[0].a,FACETS[ROUTES[0].f].b+1);
      pos.set(x,5,z);
      const {api,site}=await open('ttukseom');
      await query(/초급 벽/).run(); assert.ok(site.wall);
      const first=query(/내려오기/); await first.run();
      for(let i=0;i<100 && st.seat;i++) st.seat(.05);
      assert.equal(st.seat,null); pos.set(x,5,z);
      await query(/초급 벽/).run(); assert.equal(site.wall.phase,'up');
      await first.run(); assert.equal(site.wall.phase,'up');
      below(); assert.equal(st.seat,null); api.dispose();
    },
    async picnic() {
      const {x,z}=json('data/sights/picnic.json').shops.find(s=>s.p==='이촌');
      pos.set(x,5,z); st.camDist=8;
      storage.set('koop.picnic',JSON.stringify({kind:'table',at:{x,y:5,z,yaw:0}}));
      const {site,api}=await open('picnic');
      await query(/앉기/).run(); assert.ok(st.seat); assert.equal(st.camDist,4);
      const waitCard = async () => {
        const until=Date.now()+2500;
        while (!dialog?.isConnected && Date.now()<until) await new Promise(setImmediate);
        assert.ok(dialog?.isConnected);
      };
      const card=query(/배달 시키기/).run(); await waitCard();
      assert.equal(getEventListeners(bus,'keydown').length,1);
      const balance=payments.length; below();
      assert.equal(st.seat,null); assert.equal(st.camDist,8); assert.equal(dialog.isConnected,false);
      assert.equal(getEventListeners(bus,'koop:act').length,0);
      assert.equal(scene.children.length,0);
      assert.equal(getEventListeners(bus,'keydown').length,0);
      await card; assert.equal(payments.length,balance); assert.equal(site.debug.order,null);
      st.metro=null; step(); assert.ok(storage.has('koop.picnic')); assert.ok(site.debug.set?.at);
      assert.equal(getEventListeners(bus,'koop:act').length,1); assert.ok(site.debug.rig.mesh?.parent);
      // Paid deliveries resume on the bank. Underground there is no guest, mesh or charge.
      clock+=2000; await query(/앉기/).run();
      const order=query(/배달 시키기/).run(); await waitCard();
      const key=new Event('keydown',{cancelable:true}); key.code='Digit1'; bus.dispatchEvent(key); await order;
      const pending=site.debug.order; assert.ok(pending); pending.t=6;
      for(let i=0;i<75 && pending.phase!=='wait';i++) step();
      assert.equal(pending.phase,'wait'); assert.equal(g.npc.guests.length,1);
      below(); below(); assert.equal(g.npc.guests.length,0); assert.equal(scene.children.length,0);
      st.metro=null; step(); assert.equal(site.debug.order,pending); assert.equal(g.npc.guests.length,1);
      assert.equal(payments.length,balance+1); api.dispose(); assert.equal(g.npc.guests.length,0);
    },
    async laps() {
      // Keep the old park record and XP. Compare the lap with this rider
      // after a change of body and a portable save round trip.
      const key = 'seoulworld-rpg.life.v1', rows = new Map(), notes = [], awards = [];
      const ls = { getItem: k => rows.get(k) ?? null, setItem: (k,v) => rows.set(k,v), removeItem: k => rows.delete(k) };
      Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:ls });
      const shared = saved.sights.pedalo = { best:{ yeouido:60, 'ttukseom-kayak':44 }, rode:2 };
      const [title,,[pin]] = THINGS.flatMap(([,items]) => items).find(r => r[0] === '오리배, 돗자리 소풍');
      // Use one normal message feed across rentals. Numbers alone are not new messages.
      const feed = createMessages({ store:null, now:() => clock });
      g.toast = (s, priority) => { if (feed.gate(s, priority)) notes.push(s); };
      g.ensureSearch = async () => ({ visit([,,,x,z]) { pos.set(x,5,z); st.tpFrom = []; } });
      g.ensureQuests = async () => ({ stats:() => ({ won:100000 }), addWon:n => payments.push(n), addXp:n => awards.push(n) });
      const arriving = async id => {
        swap(ls, id, () => ({ [key]:{ marker:id } }));
        ls.setItem(ACTIVE, id);
        g.npc.life.n.uuid = id;
        g.life = { state: JSON.parse(ls.getItem(key)), save() { ls.setItem(key, JSON.stringify(this.state)); } };
        assert.equal(g.life.state.marker, id);
        assert.ok(await goThing(g, title, pin));
      };
      await arriving('A');
      const { api, site } = await open('pedalo');
      site.force({ month:7, hour:14, sea:0 });
      const tick = () => { clock += 50; st.seat?.(.05); scene.userData.nearby.step(.05, pos); };
      let chip;
      document.body.append = el => { if (el.id === 'pedalo-chip') chip = el; };
      const steer = (mark, fast) => {
        const { b, p, phase } = site.ride;
        if (phase === 'free') {
          const [u,v] = p.course[mark], goal = p.F.out(u + 2.4,v);
          const turn = wrap(Math.atan2(goal.x - b.x, goal.z - b.z) - b.yaw);
          g.keys.clear(); g.keys.add('KeyW');
          if (fast) g.keys.add('ShiftLeft');
          if (Math.abs(turn) > .14) g.keys.add(turn > 0 ? 'KeyA' : 'KeyD');
        }
        tick();
      };
      const lap = async (fast, kayak = false, retry = false) => {
        step(); notes.length = 0;
        const offer = kayak ? query(/카약 타기/) : st.activityTrip.select([query(/오리배 타기/)]);
        if (!kayak) assert.ok(offer.quick);
        await offer.run();
        assert.ok(site.ride);
        const { trial } = site.ride;
        for (let i = 0; i < 3000 && !trial.done; i++) steer(trial.next % 3, fast);
        const t = Math.round(site.ride.trial.done * 10) / 10;
        assert.ok(t > 0);
        assert.match(chip.textContent, /1번에서 .*더 멀리/, 'the finish frame must stop pointing at the red buoy');
        assert.ok(!notes.some(s => s.includes('지난 바퀴')), 'splits are private to one rental');
        if (retry) {
          const charges = payments.length;
          for (let i = 0; i < 400; i++) steer(0);
          assert.ok(trial.wait && !trial.on);
          assert.match(chip.textContent, /1번에서 .*더 멀리/);
          for (let i = 0; i < 700 && trial.wait; i++) steer(1);
          assert.match(chip.textContent, /1번으로 돌아오면 재출발/);
          for (let i = 0; i < 700 && !trial.on; i++) steer(0);
          assert.ok(trial.on);
          assert.match(chip.textContent, /2번 부표/);
          assert.ok(notes.at(-1).includes('내 기록은 ' + t + '초'));
          for (let i = 0; i < 3000 && trial.on; i++) steer(trial.next % 3);
          assert.ok(trial.wait && trial.done > t);
          const splits = notes.filter(s => s.includes('지난 바퀴'));
          assert.equal(splits.length, 2);
          assert.match(splits[0], /흰 부표.+느려요/);
          assert.match(splits[1], /빨간 부표.+느려요/);
          assert.equal(payments.length, charges);
        }
        g.keys.clear();
        await query(/구조정|배를 대고/).run();
        for (let i = 0; i < 2200 && st.seat; i++) tick();
        assert.ok(!st.seat);
        await new Promise(setImmediate);
        return t;
      };
      const before = payments.length, slow = await lap(false);
      assert.ok(notes.includes('출발! 2번 노란 부표로 가세요.'));
      assert.ok(notes.some(s => s.includes('첫 기록')), 'no inherited lap from the older save');
      assert.equal(shared.best.yeouido,60);
      assert.deepEqual(awards, []);
      await arriving('B');
      const fast = await lap(true);
      assert.ok(notes.some(s => s.includes('첫 기록')), 'second rider starts independently');
      assert.ok(!notes.some(s => s.includes('내 기록은')), 'the yellow buoy does not reveal another rider’s time');
      assert.ok(fast < 60 && slow > 60);
      assert.equal(shared.best.yeouido,fast);
      const restored = await stageLife(await captureLife(sampleStorage(ls)));
      rows.clear();
      for (const [k,v] of Object.entries(restored)) ls.setItem(k,v);
      assert.equal(JSON.parse(ls.getItem(key)).pedaloBest.yeouido,fast);
      await arriving('A');
      assert.equal(g.life.state.pedaloBest.yeouido,slow);
      await lap(false);
      assert.ok(notes.includes('2번 노란 부표로! 내 기록은 ' + slow + '초예요.'), 'remember the target on the next visit');
      assert.ok(notes.some(s => s.includes('내 최고 ' + slow + '초')));
      await arriving('A'); await lap(true, false, true);
      assert.ok(notes.some(s => s.includes('이전 ' + slow + '초')));
      assert.equal(g.life.state.pedaloBest.yeouido, fast);
      assert.deepEqual(awards,[15], 'a personal record cannot pay shared XP twice');
      assert.deepEqual(shared.best,{ yeouido:fast, 'ttukseom-kayak':44 });
      assert.deepEqual(payments.slice(before), Array(4).fill(-25000));

      // The same body can walk to the kayak at Ttukseom. Its legacy
      // shared lap and the current rider's pedal boat are separate.
      const dock = json('data/sights/pedalo.json').places.find(p => p.id === 'ttukseom');
      const at = frame(dock).out(...STEP.kayak);
      st.activityTrip = null;
      st.tpFrom = [];
      pos.set(at.x, WATER + DECK.top, at.z);
      step();
      const paddle = await lap(true, true, true);
      assert.ok(notes.some(s => s.includes('첫 기록')));
      assert.equal(payments.at(-1), -10000);
      assert.equal(g.life.state.pedaloBest.yeouido, fast);
      assert.equal(g.life.state.pedaloBest['ttukseom-kayak'], paddle);
      assert.equal(shared.best['ttukseom-kayak'], Math.min(paddle, 44));

      // A rejected personal save must not become a target on the next
      // attempt or be committed accidentally by a later autosave.
      await arriving('D');
      g.life.save = () => false;
      await lap(false);
      assert.ok(notes.some(s => s.includes('개인 기록은 저장하지 못했어요')));
      assert.equal(g.life.state.pedaloBest, undefined);
      await arriving('D');
      const first = await lap(false);
      assert.ok(notes.some(s => s.includes('첫 기록')));
      await arriving('D');
      const book = g.life.state.pedaloBest;
      g.life.save = () => { throw Error('quota'); };
      await lap(true);
      assert.ok(notes.some(s => s.includes('개인 기록은 저장하지 못했어요')));
      assert.equal(g.life.state.pedaloBest.yeouido, first);
      assert.equal(book.yeouido, first);
      assert.equal(JSON.parse(ls.getItem(key)).pedaloBest.yeouido, first);

      // A second tab takes over the save after C starts the timer.
      // Keep the shared lap separate from the missing personal time.
      await arriving('C'); step(); notes.length = 0;
      await st.activityTrip.select([query(/오리배 타기/)]).run();
      const { trial } = site.ride;
      for (let i = 0; i < 700 && !trial.on; i++) steer(0);
      assert.ok(trial.on);
      swap({ ...ls }, 'B');
      const other = ls.getItem(key);
      assert.equal(JSON.parse(other).marker, 'B');
      for (let i = 0; i < 3000 && trial.on; i++) steer(trial.next % 3);
      assert.ok(trial.done > fast);
      assert.match(notes.at(-1), /개인 기록은 저장하지 못했어요/);
      assert.equal(g.life.state.pedaloBest, undefined);
      // Like the real life.act('fun'), write the active file on disembarking.
      g.life.act = () => g.life.save();
      g.keys.clear();
      await query(/구조정|배를 대고/).run();
      for (let i = 0; i < 2200 && st.seat; i++) tick();
      assert.ok(!st.seat);
      assert.equal(ls.getItem(key), other);
      assert.equal(shared.best.yeouido, fast);
      assert.deepEqual(awards,[15]);
      api.dispose();
    },
  };
  for(const run of Object.values(cases)) await run();
} finally {
  for(const [k,d] of old) if(d) Object.defineProperty(globalThis,k,d); else delete globalThis[k];
}
