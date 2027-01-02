// Manual end-to-end check with a synthetic resident and two independent
// loopback origins. No existing profile or browser session is read.
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { seedOf,swap } from '../../../public/god/body.js';
import { FUEL,BATT } from '../../../public/app-ext/fleet.js';
import { planAt } from '../../../public/npc/core.js';
import { noteAdvance,paidIv,slotReward } from '../../../public/npc/life-pay.js';
import { ECONOMY,POWERS } from './player-records.mjs';
import { purchase } from './purchase.mjs';
import { logSpend,SPEND } from '../../../public/lib/spend-log.js';
import { ACTIVE,RESUME,QUEST,PHONE,sampleStorage } from '../life-state.mjs';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { decodeTile,tileKey } from '../../../public/npc/population-clock.js';
import { regions,residents,residentBody } from './nation.mjs';
import { playGame } from './session.mjs';

import { launchLocal } from './checkpoint.mjs';
import { openSlot } from './slots.mjs';
import { openPlaySlot } from './exchange.mjs';
import { installBody } from './link.mjs';
import { worldFrame } from './frame.mjs';
import { JOURNEY,FLIGHT } from './progress.mjs';
import { REWARD } from '../../../public/journey/city-discovery.js';

const local=()=>playGame({pack:process.env.KOOP_TEST_PACK,built:process.argv.includes('--built')});
// Each fixture names the expected stamp independently of the discovery code.
// Choose an adult at home within that site's radius, never move the household.
const destinations={
  busan:['부산','해운대구 우동',0,'부산 해운대해수욕장'],
  // This household is 23.46 m from a Banwoldang entrance. The original
  // 30 m walking rule awards one stamp, including at a two-line transfer.
  daegu:['대구','중구 동성로',1,'대구 동성로',{metro:'daegu/반월당'}],
  // The KTX discovery and the rail traveller's 250 m stamp are independent.
  daejeon:['대전','동구 대전역',0,'대전역 KTX',{rail:'대전역'}]
};
const arg=process.argv.indexOf('--place'),place=arg<0?'busan':process.argv[arg+1];
assert.ok(Object.hasOwn(destinations,place),'--place '+Object.keys(destinations).join('|'));
const [city,district,index,spot,{metro,rail}={}]=destinations[place];
const root=mkdtempSync(join(tmpdir(),'KO-OP handoff '));
const storage=values=>({
  getItem:k=>values[k]??null,
  setItem:(k,v)=>{values[k]=String(v);},
  removeItem:k=>{delete values[k];}
});
const now=Date.now();
// Both the work and rest plans of the Busan host have a long stay at
// home here. Starting at 12:30 can roll past a missed 12:45 lunch on
// the return trip and correctly debit 3000 won for a meal at home.
const startHour=place==='busan'?16.5:12.5;
const parkKeys=['seoulworld-rpg:rides-pass','seoulworld-rpg:neungdong-rides-pass'], parkDay=new Date(now+9*36e5).toISOString().slice(0,10);
const host=residents(regions.find(r=>r.sido===city && r.district===district).key,now)
  .filter(n=>n.age>25 && n.age<50 && n.anchors?.home && n.plan?.length)[index];
assert.ok(host,'Missing resident at '+district);
// The same destination separates rewards for the journey from actor identity.
// One case starts far from the worker's household, the other from a different
// regional street cast than the nationwide picker.
const kind=process.argv.includes('--street')?'street':process.argv.includes('--census')?'census':'national';
const cell=kind==='census'?'0_0':undefined;
function choose() {
  if (kind==='national') return host;
  if (kind==='street') {
    const base=residents('seoul',now).find(b=>b.age>=25 && b.planW?.length && b.planR?.length);
    return residentBody('kr:부산:부산진구 서면:'+base.uuid,now).person;
  }
  const file=new URL('../../../public/population-v1/'+cell+'.bin',import.meta.url);
  const t=decodeTile(new Uint8Array(gunzipSync(readFileSync(file))).buffer);
  const i=t.id.findIndex((id,i)=>(t.sexage[i]&127)>=25 && t.work[i] && tileKey(t.x[i]/500,t.z[i]/500)===cell);
  assert.ok(i>=0);
  const u='census:'+t.id[i];
  return residentBody(u,now,undefined,{u,cell,h:startHour}).person;
}
const resident=choose();
const initial=storage({});
swap(initial,resident.uuid,()=>seedOf(resident,{},now),now);
initial.setItem(ACTIVE,resident.uuid);
// The Busan home pin overlaps a street prop once the area loads. Start on clear
// ground one metre south, still at home, so a collision correction
// cannot pass for a save error. Use the game's six-decimal precision.
const {lat:homeLat,lon:homeLon}=host.anchors.home;
const lat=+(homeLat-.000009).toFixed(6),lon=+homeLon.toFixed(6);
let payment,order;
const activation=JSON.parse(readFileSync(new URL('../../../public/data/phone.json',import.meta.url))).fare.gift;
const station=metro?REWARD.metro:rail?REWARD.rail:[0,0];
let expectedWon=432100+REWARD.arrive[1]+REWARD.spot[1]+station[1];
// A workday at home can finish an actual schedule slot on arrival.
const block=planAt(resident,startHour);
if (kind==='national' && place==='busan') {
  assert.deepEqual(block.slice(2,4),['home_rest','home']);
  assert.ok(block[1]-startHour>=1,'leave time for both visits before the next activity');
}
const homeXp=kind==='national' && block[2]==='home_rest' && block[3]==='home'?slotReward(block[2]).xp:0;
const shopping=block[2]==='errand_shop';
let expectedXp=123+REWARD.arrive[0]+REWARD.spot[0]+station[0]+homeXp;
let firstStamp,native,hover,portrait,miracle;
initial.setItem(RESUME,JSON.stringify({u:resident.uuid,nm:resident.displayName,
  pl:host.district,h:startHour,t:now,lat,lon,cell}));
initial.setItem(QUEST,JSON.stringify({won:432100,xp:123}));
noteAdvance(10320,initial,'day-test',[[8,9]]);
logSpend('☕','동네 카페',3000,now,initial);

let browser;
async function closeTab(page) {
  // An ordinary window close asks the document to unload. Playwright's
  // default hard close may destroy a busy WebGL renderer before pagehide.
  await Promise.all([page.waitForEvent('close'),page.close({runBeforeUnload:true})]);
}

// Answer once through Powers. Both the receipt and the reply must survive handoff
// without triggering a second need change, reward or diary entry on the other client.
async function checkMiracle(page,first) {
  await page.waitForFunction(()=>window.__game.life?.state?.n);
  await page.evaluate(async first=>{
    const ui=await window.__game.ensureUi();
    // Use the test resident's leisure wish. Finish it once through the same
    // callbacks as a book or a complete song, without touching the wallet.
    if (first) Object.assign(window.__game.life.state.n,{hun:75,ene:75,fun:1,soc:75,hyg:75});
    ui.open('quick');
    document.querySelector('#ui-god').closest('details').open=true;
  },first);
  const dialog=page.locator('#god-miracle');
  await page.locator('[data-gp=miracle]').click();
  if (first) {
    await dialog.locator('label').first().click();
    await dialog.locator('button.primary').click();
  }
  await page.locator('#god-miracle.answered').waitFor();
  assert.equal(await dialog.locator('input').count(),0);
  const reply=await dialog.locator('blockquote').innerText();
  if (!first) await dialog.locator('.yesterday').waitFor();
  await dialog.locator('header button').click();
  await page.evaluate(()=>window.__game.ui.close());
  const state=await page.evaluate(first=>{
    const {life}=window.__game;
    if (first) {
      if (life.state.miracle[3]==='song') life.sang();
      else dispatchEvent(new CustomEvent('koop:act',{detail:{fx:'read'}}));
    }
    return life.state;
  },first);
  assert.equal(state.log.filter(([,line])=>line===reply).length,1);
  assert.deepEqual(state.afterWish.slice(0,4),state.miracle);
  assert.equal(state.afterWish[7],1);
  const result={receipt:state.miracle,reply,memory:state.afterWish};
  if (first) miracle=result;
  else assert.deepEqual(result,miracle);
}

async function visit(slot,byTab) {
  const server=await local();
  const origin=JSON.parse(slot.rows[RESUME]);
  let page;
  try {
    const session=await launchLocal(browser,server.url,slot,
      {viewport:{width:960,height:600},timezoneId:'Asia/Seoul',locale:'ko-KR',reducedMotion:'reduce'});
    page=session.page;
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(120000);
    await page.addInitScript(()=>{
      localStorage.setItem('seoulworld.ui.v1','{"guide":1}');
      localStorage.setItem('unrelated','private');
    });
    await page.goto(session.start+'&lang=ko',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__game && document.querySelector('#start').style.display==='block');
    const label=await page.locator('#start').innerText();
    assert.match(label,/이어서 살기/);
    assert.ok(label.includes(resident.displayName));
    for (const key of parkKeys) assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),parkDay);
    const boot=await page.evaluate(({lat,lon})=>{
      const {st,manifest:{origin:o}}=window.__game;
      return Math.hypot(st.pos.x-(lon-o.lon)*o.kx,st.pos.z-(o.lat-lat)*o.kz);
    },origin);
    console.log('Initial position error',boot,'m');
    assert.ok(boot<.1);
    await page.evaluate(()=>{
      window.__game.env.setQuality('low');
      window.__game.renderer.setPixelRatio(.25);
    });
    // Observe the first airborne frame. By the time the identity and
    // portrait checks finish, the simulation has already moved on.
    // Other pedestrians can move an idle player. Sample the same instant as
    // the body flush, including pagehide after a real tab close. Keep this
    // independent observation on the disposable origin only.
    await page.evaluate(airborne=>{
      const g=window.__game, {st,manifest:{origin:o}}=g;
      const fix=()=>({lat:o.lat-st.pos.z/o.kz,lon:o.lon+st.pos.x/o.kx,alt:st.pos.y});
      const first=()=>{
        if (st.mode!=='fly') return requestAnimationFrame(first);
        window.firstFlightFix={mode:st.mode,...fix(),speed:st.flyVel.length(),yaw:st.yaw};
      };
      if (airborne) requestAnimationFrame(first);
      addEventListener('koop:body-save',()=>{
        localStorage.setItem('test-body-fix',JSON.stringify({mode:st.mode,...fix()}));
      },{capture:true});
    },!!hover);
    await page.click('#start');
    await page.waitForFunction(()=>window.__game.worldFrames>1 &&
      getComputedStyle(document.querySelector('#loading')).display==='none');
    if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
    await page.waitForFunction(id=>window.__game.npc?.life?.n?.uuid===id,resident.uuid);
    const identity=await page.evaluate(()=>{
      const n=window.__game.npc.life.n;
      return {name:n.displayName,occupation:n.occupation,home:n.anchors.home,work:n.anchors.work};
    });
    assert.deepEqual(identity,{name:resident.displayName,occupation:resident.occupation,home:resident.anchors.home,work:resident.anchors.work});
    await page.evaluate(installBody);
    const live=await page.evaluate(worldFrame);
    assert.ok(!JSON.stringify(live).includes(resident.uuid));
    if (!hover) {
      portrait={model:live.player.model,scale:live.player.scale};
      console.log('Walking body',portrait);
    }
    if (hover) {
      await page.waitForFunction(()=>window.firstFlightFix,null,{timeout:10000});
      const pose=await page.evaluate(()=>window.firstFlightFix);
      assert.equal(pose.mode,'fly');
      assert.ok(Math.hypot((pose.lat-native.lat)*111000,(pose.lon-native.lon)*91000)<.1);
      assert.ok(Math.abs(pose.alt-hover.alt)<.01 && pose.speed<.01);
      assert.ok(Math.abs(pose.yaw-hover.yaw)<.001);
      console.log('Resumed above',place,pose.alt,'m, speed',pose.speed);
    }
    await page.waitForFunction(key=>window.__game.quests?.state?.xp>=key,expectedXp);
    await page.waitForFunction(([key,id])=>JSON.parse(localStorage.getItem(key)||'{}').cities?.[id],[JOURNEY,city]);
    // A regenerated arrival might otherwise be queued just after checking
    // the restored wallet. Exercise the game's real discovery tick.
    await page.evaluate(async()=>{
      const g=window.__game, city=await g.loadCities();
      city.tick(g.st.pos.x,g.st.pos.z);
    });
    const amounts=await page.evaluate(async()=>{
      const {fuelLoadBy,battLoadBy}=await import('/app-ext/fleet.js');
      return [fuelLoadBy('sedan_c'),battLoadBy('suv_ev')];
    });
    assert.deepEqual(amounts,[17.456789,42.2026]);
    const info=await page.evaluate(key=>({
      frames:window.__game.worldFrames,
      balance:JSON.parse(localStorage.getItem(key)).won,
      live:window.__game.quests.state.won,
      xp:window.__game.quests.state.xp
    }),QUEST);
    assert.equal(info.balance,expectedWon);
    assert.equal(info.live,expectedWon);
    assert.equal(info.xp,expectedXp);
    console.log('Resumed in',place,kind,info,byTab?'close tab':'close sidecar');
    if (!payment) {
      payment=await page.evaluate(purchase,{quest:QUEST});
      expectedWon-=payment.amount;
      assert.equal(payment.balance,expectedWon);
      // The paid convenience store purchase can complete a scheduled errand.
      // A cancelled selection and the second confirm must leave it paid once.
      if (shopping) {
        assert.equal(payment.receipt[3],payment.amount);
        const reward=slotReward(block[2],{manual:true,price:payment.amount});
        assert.equal(reward.won,0);
        expectedXp+=reward.xp;
        await page.waitForFunction(xp=>window.__game.quests.state.xp>=xp,expectedXp);
        assert.equal(await page.evaluate(()=>window.__game.quests.state.xp),expectedXp);
        console.log('Paid convenience store errand',reward.xp,'XP');
      }
      console.log('Cancelled one selection and confirmed twice, one receipt',payment.amount);
    } else {
      const restored=await page.evaluate(({key,monthKey})=>({
        first:JSON.parse(localStorage.getItem(key))[0],month:JSON.parse(localStorage.getItem(monthKey))
      }),SPEND);
      assert.deepEqual(restored,{first:payment.receipt,month:payment.month});
      console.log('Reloaded receipt and monthly total with the same resident');
    }
    // Record a future policy through the original live economy. The PC
    // session must leave the timeline untouched when it advances movement.
    const rule=await page.evaluate(async ({key,amend})=>{
      const g=window.__game;
      await g.economy();
      const before=g.econ.now();
      if (amend) g.econ.setPolicy({minWage:before.policy.minWage===12000?13000:12000});
      const tl=JSON.parse(localStorage.getItem(key)).tl;
      const { policyAt }=await import('/economy/econ-core.js');
      return {week:before.week,rate:before.policy.minWage,tl,following:policyAt({},tl,before.week+1).minWage};
    },{key:ECONOMY,amend:byTab});
    if (byTab) {
      assert.equal(rule.tl.at(-1).week,rule.week+1);
      assert.notEqual(rule.following,rule.rate);
      order=rule.tl;
    } else assert.deepEqual(rule.tl,order);
    console.log('Policy schedule',rule.week,rule.rate,rule.following);
    // Only the first activation pays. A second independent origin receives
    // the previous phone record and the player's power flags.
    const cash=expectedWon;
    if (byTab) expectedWon+=activation;
    await page.evaluate(async()=>{(await window.__game.phone()).go('pay');});
    await page.waitForFunction(()=>document.querySelector('#ph.on [data-page=pay] .balance'));
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'{}').gift===1,PHONE);
    const after=await page.evaluate(async key=>{
      (await window.__game.phone()).close();
      return [window.__game.quests.state.won,JSON.parse(localStorage.getItem(key)).won,window.__god.s.gift];
    },QUEST);
    assert.deepEqual(after,[expectedWon,expectedWon,1]);
    console.log('Phone credit',byTab?'first activation':'reopened',expectedWon-cash);
    await checkMiracle(page,byTab);
    const last=native?null:await page.evaluate(()=>{
      const {st,manifest:{origin:o}}=window.__game;
      return {lat:o.lat-st.pos.z/o.kz,lon:o.lon+st.pos.x/o.kx};
    });
    // Test both the user closing the tab and the UE process exiting.
    if (byTab) await closeTab(page);
    await session.finish();
    assert.deepEqual(errors,[]);
    const rows=slot.rows;
    assert.equal(rows[ACTIVE],resident.uuid);
    for (const key of parkKeys) assert.equal(rows[key],parkDay);
    assert.equal(JSON.parse(rows[RESUME]).u,resident.uuid);
    assert.equal(JSON.parse(rows[RESUME]).cell,cell);
    assert.equal(JSON.parse(rows[QUEST]).won,expectedWon);
    assert.deepEqual(JSON.parse(rows[ECONOMY]).tl,order);
    assert.equal(JSON.parse(rows[POWERS]).gift,1);
    assert.deepEqual(JSON.parse(rows['seoulworld-rpg.life.v1']).miracle,miracle.receipt);
    assert.deepEqual(JSON.parse(rows['seoulworld-rpg.life.v1']).afterWish,miracle.memory);
    assert.equal(JSON.parse(rows[PHONE]).gift,1);
    assert.deepEqual(JSON.parse(rows[SPEND.key])[0],payment.receipt);
    assert.deepEqual(JSON.parse(rows[SPEND.monthKey]),payment.month);
    assert.deepEqual(paidIv('day-test',storage(rows)),[[8,9]]);
    if (homeXp || shopping) {
      const progress=JSON.parse(rows['seoulworld-rpg.life.v1']).autoOrders;
      assert.equal(progress.uuid,resident.uuid);
      assert.equal(progress.slots.filter(s=>s===JSON.stringify(block.slice(0,4))).length,1);
    }
    assert.equal(rows.unrelated,undefined);
    assert.equal(JSON.parse(rows[QUEST]).xp,expectedXp);
    const ledger=JSON.parse(rows[JOURNEY]);
    const stamps=[ledger.cities[city],ledger.spots[city+'/'+spot]];
    assert.deepEqual(Object.keys(ledger.metro??{}),metro?[metro]:[]);
    assert.deepEqual(Object.keys(ledger.rail??{}),rail?[rail]:[]);
    if (metro) stamps.push(ledger.metro[metro]);
    if (rail) stamps.push(ledger.rail[rail]);
    assert.ok(stamps.every(Number.isFinite));
    if (byTab) firstStamp=stamps;
    else assert.deepEqual(stamps,firstStamp);
    const delta=JSON.parse(rows[RESUME]);
    const [reader]=page.context().pages();
    const saved=await reader.evaluate(()=>JSON.parse(localStorage.getItem('test-body-fix')));
    assert.equal(rows['test-body-fix'],undefined);
    assert.equal(saved?.mode,native?'fly':'walk');
    const error=Math.hypot((delta.lat-saved.lat)*111000,(delta.lon-saved.lon)*91000);
    console.log(saved.mode,'movement',Math.hypot((saved.lat-origin.lat)*111000,(saved.lon-origin.lon)*91000),'m, save error',error,'m');
    assert.ok(error<.1);
    assert.equal(delta.lat,+saved.lat.toFixed(6));
    assert.equal(delta.lon,+saved.lon.toFixed(6));
    if (native) {
      const airborne=JSON.parse(rows[FLIGHT]);
      assert.ok(Math.abs(airborne.alt-saved.alt)<.01);
    } else {
      const drift=Math.hypot((delta.lat-origin.lat)*111000,(delta.lon-origin.lon)*91000);
      const error=Math.hypot((delta.lat-last.lat)*111000,(delta.lon-last.lon)*91000);
      console.log('Stationary drift',drift,'m, save error',error,'m');
      assert.ok(drift<.1);
      assert.ok(error<.1);
      assert.equal(rows[FLIGHT],undefined);
    }
    console.log('After pagehide',delta.h,Math.round(Math.hypot((delta.lat-lat)*111000,(delta.lon-lon)*91000)),'m');
  } finally {
    await page?.context().close();
    await server.close();
  }
}
async function refusePartialSnapshot(slot) {
  const server=await local();
  const before=slot.revision;
  let page;
  try {
    const session=await launchLocal(browser,server.url,slot);
    page=session.page;
    await page.route(session.start,r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
    await page.goto(session.start);
    await page.evaluate(key=>{
      addEventListener('koop:body-save',event=>{
        localStorage.setItem(key,'{"won":1}');
        event.preventDefault();
      });
    },QUEST);
    await closeTab(page);
    await assert.rejects(session.finish(),/Incomplete body snapshot/);
    assert.equal(slot.revision,before);
    console.log('[PASS] A cancelled flush leaves the previous slot intact');
  } finally {
    await page?.context().close();
    await server.close();
  }
}

try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
  const across=process.argv.includes('--motion');
  const open=device=>openPlaySlot(city,root,join(root,device));
  const left=across?await open('web'):await openSlot('web',root);
  const vehicles={[FUEL.keyBy]:JSON.stringify({sedan_c:17.456789}),
    [BATT.keyBy]:JSON.stringify({suv_ev:42.2026})};
  await left.save({...sampleStorage(initial),...vehicles,...Object.fromEntries(parkKeys.map(k=>[k,parkDay]))});
  await visit(left,true);
  if (across) {
    assert.equal(await left.finishExchange(),'published');
    const right=await open('pc');
    assert.equal(right.exchangeOnOpen,'received');
    assert.equal(right.rows[RESUME],left.rows[RESUME]);
    const {travel}=await import('./test-trip.mjs');
    const trip=await travel(right,root,Date.now());
    assert.deepEqual([trip.won,trip.xp],[0,0]);
    assert.deepEqual({model:trip.model,scale:trip.scale},portrait);
    native=trip.after;
    hover=trip.flight;
    console.log('Independent movement',trip.horizontal,'m without a browser renderer');
    assert.equal(await right.finishExchange(),'published');
    const home=await open('web');
    assert.equal(home.revision,right.revision);
    assert.equal(home.rows[RESUME],right.rows[RESUME]);
    await visit(home,false);
    assert.equal(await home.finishExchange(),'published');
    const pc=await open('pc');
    assert.equal(home.revision,pc.revision);
    assert.equal(pc.rows[RESUME],home.rows[RESUME]);
    for (const key of parkKeys) assert.equal(pc.rows[key],parkDay);
    // The PC must receive exactly the pose that the browser just saved.
    assert.equal(pc.rows[FLIGHT],home.rows[FLIGHT]);
    await refusePartialSnapshot(home);
    console.log('[PASS] Web to PC to web to PC through one private folder');
  } else {
    const go=join(root,'go.json'),back=join(root,'back.json');
    left.exportTo(go);
    const right=await openSlot('pc',root);
    await right.importFrom(go);
    assert.equal(right.rows[RESUME],left.rows[RESUME]);
    await visit(right,false);
    right.exportTo(back);
    await left.importFrom(back);
    assert.equal(left.rows[RESUME],right.rows[RESUME]);
    assert.equal(left.revision,right.revision);
    await refusePartialSnapshot(left);
  }
  console.log('[PASS] Two local game origins, same body, location, wallet and paid interval');
} finally {
  await browser?.close();
  rmSync(root,{recursive:true,force:true});
}
