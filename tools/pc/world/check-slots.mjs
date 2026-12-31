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
import { ECONOMY,POWERS,SITES,ER_DEBT,BOWLING } from './player-records.mjs';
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
const root=mkdtempSync(join(tmpdir(),'KO-OP handoff '));
const storage=values=>({
  getItem:k=>values[k]??null,
  setItem:(k,v)=>{values[k]=String(v);},
  removeItem:k=>{delete values[k];}
});
const now=Date.now();
const parkKey='seoulworld-rpg:rides-pass', parkDay=new Date(now+9*36e5).toISOString().slice(0,10);
const host=residents(regions.find(r=>r.sido==='부산').key,now)
  .find(n=>n.age>25 && n.age<50 && n.anchors?.home && n.plan?.length);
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
  return residentBody(u,now,undefined,{u,cell,h:12.5}).person;
}
const resident=choose();
const initial=storage({});
initial.setItem(ER_DEBT,'28000');
initial.setItem(BOWLING,'204');
initial.setItem(SITES,JSON.stringify({'namsan-cable':{ticket:now}}));
swap(initial,resident.uuid,()=>seedOf(resident,{},now),now);
assert.equal(initial.getItem(ER_DEBT),'28000','a new body does not clear the player’s unpaid bill');
initial.setItem(ACTIVE,resident.uuid);
const {lat,lon}=host.anchors.home;
let payment,order;
const activation=JSON.parse(readFileSync(new URL('../../../public/data/phone.json',import.meta.url))).fare.gift;
let expectedWon=432100+REWARD.arrive[1]+REWARD.spot[1];
// A workday at home can finish an actual schedule slot on arrival.
const block=planAt(resident,12.5);
const homeXp=kind==='national' && block[2]==='home_rest' && block[3]==='home'?slotReward(block[2]).xp:0;
const expectedXp=123+REWARD.arrive[0]+REWARD.spot[0]+homeXp;
let firstStamp,native,hover,portrait,miracle;
initial.setItem(RESUME,JSON.stringify({u:resident.uuid,nm:resident.displayName,
  pl:host.district,h:12.5,t:now,lat,lon,cell}));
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

async function checkJournal(page,first) {
  const result=await page.evaluate(async ({actor,first})=>{
    const {planStore}=await import('/journey/regional/plan.js');
    const {progressFor}=await import('/journey/regional/progress.js');
    const {readLog,addEntry}=await import('/journey/regional/log.js');
    const {readJournal,saveLeg}=await import('/journey/trails/journal.js');
    const plan=planStore(actor), leg='123-1-1';
    const stops=[{id:'islands:wando',name:'완도'},{id:'islands:cheong',name:'청산도'}];
    const prior=plan.read();
    if (first) {
      if (prior.length || plan.edit('append',stops.map(s=>s.id))!=='saved') throw Error('Unexpected base plan');
      const run=progressFor(actor);
      if (!run.start(stops) || run.arrive('islands','wando')!=='advanced') throw Error('Journey start');
      if (!addEntry(actor,'islands','완도') ||
          !saveLeg('me',leg,{revision:'a0b1c2d3e4f5',at:400,day:null,seen:[100]})) throw Error('Journal write');
      localStorage.setItem('koreaworld.intermodal.visits.v1','private-test');
      localStorage.setItem('seoulworld.trail-plans.v1','device-test');
      sessionStorage.setItem('koop:rail-itinerary:1','window-test');
    }
    return [progressFor(actor).current?.index,progressFor('me').current,readLog(actor)?.[0]?.name,
      readJournal('me')?.legs[leg]?.at,readJournal(actor)?.recent??null];
  },{actor:resident.uuid,first});
  assert.deepEqual(result,[1,null,'완도',400,null]);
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
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),parkKey),parkDay);
    await checkJournal(page,byTab);
    assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k))?.['namsan-cable']?.ticket,SITES),now);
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
    await page.evaluate(flying=>{
      const g=window.__game, {st,manifest:{origin:o}}=g;
      const fix=()=>({lat:o.lat-st.pos.z/o.kz,lon:o.lon+st.pos.x/o.kx,alt:st.pos.y});
      // Only the fixture origin sees this observation. A real tab close
      // destroys sessionStorage, so read the fix on the inert reader page.
      addEventListener('koop:body-save',()=>{
        localStorage.setItem('test-save-fix',JSON.stringify({...fix(),mode:st.mode}));
      },{capture:true});
      if (!flying) return;
      const first=()=>{
        if (st.mode!=='fly') return requestAnimationFrame(first);
        window.firstFlightFix={mode:st.mode,...fix(),speed:st.flyVel.length(),yaw:st.yaw};
      };
      requestAnimationFrame(first);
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
      console.log('Resumed above Busan',pose.alt,'m, speed',pose.speed);
    }
    await page.waitForFunction(key=>window.__game.quests?.state?.xp>=key,expectedXp);
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'{}').cities?.['부산'],JOURNEY);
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
    const admission=await page.evaluate(async()=>{
      const {createKit}=await import('/sites/kit.js');
      const kit=createKit(window.__game,{}).scope('namsan-cable');
      return [await kit.once('ticket',40),await kit.once('up')];
    });
    assert.deepEqual(admission,[false,byTab],'the original reader pays a first visit once across clients');
    const info=await page.evaluate(key=>({
      frames:window.__game.worldFrames,
      balance:JSON.parse(localStorage.getItem(key)).won,
      live:window.__game.quests.state.won,
      xp:window.__game.quests.state.xp
    }),QUEST);
    assert.equal(info.balance,expectedWon);
    assert.equal(info.live,expectedWon);
    assert.equal(info.xp,expectedXp);
    console.log('Resumed in Busan',kind,info,byTab?'close tab':'close sidecar');
    if (!payment) {
      payment=await page.evaluate(purchase,{quest:QUEST});
      expectedWon-=payment.amount;
      assert.equal(payment.balance,expectedWon);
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
    // Test both the user closing the tab and the UE process exiting.
    if (byTab) await closeTab(page);
    await session.finish();
    assert.deepEqual(errors,[]);
    const rows=slot.rows;
    assert.equal(rows[ER_DEBT],'28000');
    assert.equal(rows[BOWLING],'204');
    assert.ok(JSON.parse(rows[SITES])['namsan-cable'].up>0);
    assert.equal(rows[ACTIVE],resident.uuid);
    assert.equal(rows[parkKey],parkDay);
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
    if (homeXp) {
      const progress=JSON.parse(rows['seoulworld-rpg.life.v1']).autoOrders;
      assert.equal(progress.uuid,resident.uuid);
      assert.equal(progress.slots.filter(s=>s===JSON.stringify(block.slice(0,4))).length,1);
    }
    assert.equal(rows.unrelated,undefined);
    for (const key of ['koreaworld.intermodal.visits.v1','seoulworld.trail-plans.v1','koop:rail-itinerary:1'])
      assert.equal(rows[key],undefined);
    assert.equal(JSON.parse(rows[QUEST]).xp,expectedXp);
    const ledger=JSON.parse(rows[JOURNEY]);
    const stamps=[ledger.cities['부산'],ledger.spots['부산/부산 해운대해수욕장']];
    assert.ok(stamps.every(Number.isFinite));
    if (byTab) firstStamp=stamps;
    else assert.deepEqual(stamps,firstStamp);
    const delta=JSON.parse(rows[RESUME]);
    const reader=byTab?page.context().pages().find(p=>p.url().startsWith(server.url+'__slot_')):page;
    const saved=await reader.evaluate(()=>JSON.parse(localStorage.getItem('test-save-fix')));
    assert.equal(rows['test-save-fix'],undefined);
    assert.equal(saved.mode,native?'fly':'walk');
    const error=Math.hypot((delta.lat-saved.lat)*111000,(delta.lon-saved.lon)*91000);
    console.log(saved.mode,'movement',Math.hypot((saved.lat-origin.lat)*111000,(saved.lon-origin.lon)*91000),'m, save error',error,'m');
    assert.ok(error<.1);
    if (native) {
      const airborne=JSON.parse(rows[FLIGHT]);
      assert.ok(Math.abs(airborne.alt-saved.alt)<.01);
    } else {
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
  const open=device=>openPlaySlot('부산',root,join(root,device));
  const left=across?await open('web'):await openSlot('web',root);
  const vehicles={[FUEL.keyBy]:JSON.stringify({sedan_c:17.456789}),
    [BATT.keyBy]:JSON.stringify({suv_ev:42.2026})};
  // sampleStorage intentionally captures body state only. Include the
  // synthetic player records separately, just like the vehicle records.
  const visits=Object.fromEntries([ER_DEBT,BOWLING,SITES].map(k=>[k,initial.getItem(k)]));
  await left.save({...sampleStorage(initial),...vehicles,...visits,[parkKey]:parkDay});
  assert.equal(left.rows[SITES],initial.getItem(SITES));
  await visit(left,true);
  if (across) {
    assert.equal(await left.finishExchange(),'published');
    const right=await open('pc');
    assert.equal(right.exchangeOnOpen,'received');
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
    await visit(home,false);
    assert.equal(await home.finishExchange(),'published');
    const pc=await open('pc');
    assert.equal(home.revision,pc.revision);
    assert.equal(pc.rows[parkKey],parkDay);
    assert.equal(pc.rows[SITES],home.rows[SITES]);
    assert.equal(pc.rows[ER_DEBT],'28000');
    // The PC must receive exactly the pose that the browser just saved.
    assert.equal(pc.rows[FLIGHT],home.rows[FLIGHT]);
    await refusePartialSnapshot(home);
    console.log('[PASS] Web to PC to web to PC through one private folder');
  } else {
    const go=join(root,'go.json'),back=join(root,'back.json');
    left.exportTo(go);
    const right=await openSlot('pc',root);
    await right.importFrom(go);
    await visit(right,false);
    right.exportTo(back);
    await left.importFrom(back);
    assert.equal(left.revision,right.revision);
    await refusePartialSnapshot(left);
  }
  console.log('[PASS] Two local game origins, same body, location, wallet and paid interval');
} finally {
  await browser?.close();
  rmSync(root,{recursive:true,force:true});
}
