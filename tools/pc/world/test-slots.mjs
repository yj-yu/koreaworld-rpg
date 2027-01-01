// Temporary, synthetic saves only. No access to a player's data directory.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { QUEST, PHONE, ACTIVE } from '../life-state.mjs';
import { openSlot,openTransfer } from './slots.mjs';
import { openPlaySlot } from './exchange.mjs';
import { JOURNEY,PENDING,slotKeys } from './progress.mjs';
import { begin,shoot } from '../../../public/grounds/orchards/visit.js';
import { policyAt } from '../../../public/economy/econ-core.js';
import { recall } from '../../../public/economy/job-shift.js';
import { normPolicy } from '../../../public/gov/gov-model.js';
import { normNation } from '../../../public/gov/gov-nation.js';
import { ECONOMY,GOVERNMENT,POWERS,WORKDAY,TRAINING,CHECKUP,PARTTIME,VEHICLE,NEEDS,MIND,RX,SCALING,CHUNA,VACCINES,MAIL,LIBRARY } from './player-records.mjs';
import { calcTransitFare } from '../../../public/lib/kr-life-economy.js';
import { SPEND } from '../../../public/lib/spend-log.js';
import { roofKeys } from './player-records.mjs';
import { createPass } from '../../../public/rides/visit.js';
import { fare as parkFare } from '../../../public/rides/neungdong/park.js';
import { createWalking } from '../../../src/walking.js';

const root=mkdtempSync(join(tmpdir(),'KO-OP slots '));
const profile=(name,machine='a')=>openSlot(name,join(root,machine));
const file=name=>join(root,name+'.json');
const wallet=won=>({[QUEST]:JSON.stringify({won,xp:22}),[PHONE]:'{"ct":[],"wall":"private"}'});
const balance=slot=>JSON.parse(slot.rows[QUEST]).won;

try {
  // 놀이공원 입장 날짜는 플레이어에게 속하며 저장소에는 JSON 따옴표가 없다.
  {
    const keys=['rides','everland','seoulland','gyeongju','neungdong-rides'].map(p=>'seoulworld-rpg:'+p+'-pass');
    const from=await profile('park'),to=await profile('park','b'),handoff=file('park');
    const day='2024-02-29';
    assert.ok(keys.every(k=>slotKeys.includes(k)));
    await from.save({[QUEST]:'{"won":90000}',...Object.fromEntries(keys.map(k=>[k,day]))});
    from.exportTo(handoff);
    const ticket=await openTransfer(handoff);
    await to.importFrom(handoff);
    const reopened=await profile('park','b');
    for (const k of keys) {
      assert.equal(ticket.player.records[k],day);
      assert.ok(!Object.hasOwn(ticket.life.rows,k));
      assert.equal(reopened.rows[k],day);
    }
    assert.equal(await reopened.save(reopened.rows),false);
    for (const k of keys) for (const bad of ['2025-02-29','2026-02-30',JSON.stringify(day)])
      await assert.rejects(()=>reopened.save({...reopened.rows,[k]:bad}),/Unexpected local gameplay record/);
    assert.equal(reopened.stamp,ticket.stamp);
    // A different citizen using the same ticket can return before
    // midnight. Only the next Korean day should debit the wallet again.
    const key='seoulworld-rpg:neungdong-rides-pass';
    const stamp=Date.now;
    try {
      Date.now=()=>Date.parse('2024-02-29T14:59:59Z');
      let recorded=reopened.rows[key],won=balance(reopened),writes=0;
      const game={st:{},ensureQuests:async()=>({stats:()=>({won}),addWon:n=>{won+=n;}})};
      const actor={age:25,uuid:'first'};
      const pass=createPass({g:()=>game,say(){},fare:parkFare,hour:()=>12,people:()=>({life:{n:actor}}),
        storage:{read:()=>recorded,write:d=>{recorded=d;writes++;}}});
      assert.ok(await pass.buy());
      actor.uuid='second';
      assert.ok(await pass.buy());
      assert.deepEqual([won,writes],[90000,0]);
      Date.now=()=>Date.parse('2024-02-29T15:00:00Z');
      assert.ok(!pass.has());
      assert.deepEqual(await Promise.all([pass.buy(),pass.buy()]),[true,true]);
      assert.deepEqual([won,writes,recorded],[60000,1,'2024-03-01']);
    } finally { Date.now=stamp; }
  }

  // A new character has an empty jumps map. Completed jobs also carry
  // the real-time streak used by public/quests/shift.js.
  {
    const slot=await profile('work');
    const save=q=>slot.save({[QUEST]:JSON.stringify({won:1250,...q})});
    await save({jumps:{}});
    const work={jobsDone:{taxi:4},jumps:{taxi:1},shift:{n:3,at:1798300000000}};
    await save(work);
    const reopened=await profile('work'), stamp=reopened.stamp;
    assert.deepEqual(JSON.parse(reopened.rows[QUEST]),{won:1250,...work});
    for (const bad of [{jumps:{taxi:-1}},{jumps:['fare']},{shift:{n:0,at:1}},
      {shift:{n:1,at:'1'}},{shift:{...work.shift,private:true}},{unknown:true}])
      await assert.rejects(()=>save(bad),/Unexpected quest state/);
    assert.equal((await profile('work')).stamp,stamp);
  }

  // A first photo survives a handoff. The next winter stop is still the
  // second one after New Year, even though the day number wrapped.
  {
    const slot=await profile('orchard'),other=await profile('orchard','b');
    const record=orchard=>({[QUEST]:JSON.stringify({won:1250,orchard})});
    const first=begin([],365,true),shot=shoot([],first,first,365,true);
    await slot.save(record(shot.rows));
    slot.exportTo(file('orchard'));
    const transfer=await openTransfer(file('orchard'));
    assert.deepEqual(transfer.player.quest.orchard,shot.rows);
    assert.deepEqual(JSON.parse(transfer.life.rows[QUEST]),{won:1250});
    await other.importFrom(file('orchard'));
    const reopened=await profile('orchard','b');
    let rows=JSON.parse(reopened.rows[QUEST]).orchard;
    assert.deepEqual(rows,shot.rows);
    assert.equal(begin(rows,0,true).index,1);
    for (const day of [0,0,59,59,59,151,151,151,243,243,243]) {
      const target=begin(rows,day,true);
      rows=shoot(rows,target,target,day,true).rows;
    }
    assert.equal(rows.length,12);
    await reopened.save(record(rows));
    const full=await profile('orchard','b');
    assert.deepEqual(JSON.parse(full.rows[QUEST]).orchard,rows);
    for (const bad of [null,{},[['unknown',0]],[['a',366]],[['a',0.5]],[['a',0,'private']],
      [['b',0]],[['a',0],['a',1]],[['a',0],['b',59]],[['a',59],['a',0]],[...rows,rows[0]]])
      await assert.rejects(()=>reopened.save(record(bad)),/Unexpected quest state/);
    assert.equal((await profile('orchard','b')).stamp,full.stamp);
  }

  // A real v1 export made before the monthly ledger belonged to each body.
  const legacy=file('before-monthly');
  const stamp='6d8dcb362210f213b0d5ec7c588dd422cb4b957ac0be9915adb8b9aec4ca8a80';
  writeFileSync(legacy,JSON.stringify({format:'koop-handoff',version:1,life:{
    format:'koop-life',version:1,world:'seoulworld-rpg',
    revision:'15be329eb5cc8829309f0b9cff44717d25c8e69d7e6245b0a0f11915ace1c2fc',
    rows:{[PHONE]:'{"ct":[]}',[QUEST]:'{"won":13000}'}},
    player:{quest:{xp:22}},parents:[],stamp}));
  const old=await profile('legacy');
  await old.importFrom(legacy);
  assert.equal(balance(old),13000);
  assert.equal(old.stamp,stamp);
  assert.equal(await old.save(old.rows),false);
  const total=JSON.stringify({m:'2026-12',n:1,by:{'☕':1200}});
  await old.save({...old.rows,[SPEND.monthKey]:total});
  const now=await profile('legacy');
  assert.ok(now.follows(stamp));
  assert.equal(now.rows[SPEND.monthKey],total);
  await assert.rejects(now.importFrom(legacy),/Different histories/);
  assert.equal(now.rows[SPEND.monthKey],total);
  // Played outcomes are portable. Device preferences, photo blobs and
  // questionnaire answers must never hitch a ride in these mixed records.
  const earned=await profile('earned'),otherClient=await profile('earned','b');
  const when=Date.UTC(2026,11,16,1);
  const params={mode:'sub',region:'서울',km:5,hour:10,nowMs:when};
  const tap=calcTransitFare(params).nextTap;
  const phone={gift:1,cnt:{bike:3},ach:['bike1'],bike:when,lastTap:tap,paid:{customer:'2026-12-16'},ckN:{customer:2026}};
  const voted={policy:normPolicy({wfh:.24,tax:-.01}),npolicy:normNation({balance:.55}),
    log:[{d:'12/16 10:00',t:'시행 기록'}]};
  const plan={tl:[{week:2,patch:{minWage:12000,autoRate:false,rentCapPct:null}},
    {week:4,patch:{baseRate:4.5,wfh:.24}}],newsDay:20803,work:{n:1,won:48700,rep:{shop:{d:20803,g:'good'}}}};
  const discoveries=[{'강북구':47},6,['-23,45','-17,35'],['100,-5'],{'강북구':1},['0,0']];
  const earnedRows={...wallet(45000),
    ...Object.fromEntries(roofKeys.map((k,i)=>[k,JSON.stringify(discoveries[i])])),
    [VEHICLE]:'{"n":3,"fares":6,"rescues":7,"fires":9,"escapes":1,"busted":0,"stunt":4.3}',
    [NEEDS]:JSON.stringify({customer:{t:when,n:{soc:45.5,ene:0,fun:100,hun:85,hyg:22}}}),
    [MIND]:'{"customer":"2026-12-16"}',
    [RX]:'{"customer":"2026-12-16"}',
    [SCALING]:'{"customer":2026}',
    [CHUNA]:'{"customer":[2026,7]}',
    [VACCINES]:'{"customer":{"flu":[1,"2026-10-20","2026-10-20"]}}',
    [MAIL]:'{"customer":[["reg","2026-12-31",0]]}',
    [LIBRARY]:'{"customer":{"loans":[["마포중앙도서관",2,"2027-01-09",0,1]],"stop":""}}',
    [GOVERNMENT]:JSON.stringify({...voted,chip:'private'}),
    [ECONOMY]:JSON.stringify({...plan,toast:'private'}),
    [POWERS]:'{"a":{"possess":1},"gift":1,"b":"private"}',
    [PHONE]:JSON.stringify({...phone,ct:[],wall:1,shots:['private'],voice:'private'}),
    [TRAINING]:'1',[PARTTIME]:'20803',[WORKDAY]:'{"day":20803,"ids":["me","customer"]}',
    [CHECKUP]:'{"customer":2026}'};
  await earned.save(earnedRows);
  earned.exportTo(file('earned'));
  assert.ok(!readFileSync(file('earned'),'utf8').includes('private'));
  await otherClient.importFrom(file('earned'));
  const restored=otherClient.rows;
  for (const k of roofKeys) assert.equal(restored[k],earnedRows[k]);
  const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>restored[k]}});
    const {ui}=JSON.parse(readFileSync(new URL('../../../public/data/streamer-shaders.json',import.meta.url)));
    const progress=createWalking([{},{}],[],ui).getRoofProgress();
    assert.deepEqual(progress,{roofs:discoveries[0],hopBest:6,tankN:2,titles:discoveries[4]});
  } finally {
    if (prior) Object.defineProperty(globalThis,'localStorage',prior);
    else delete globalThis.localStorage;
  }
  assert.deepEqual(JSON.parse(restored[PHONE]),{...phone,ct:[]});
  assert.deepEqual(JSON.parse(restored[POWERS]),{a:{possess:1},gift:1});
  const policies=JSON.parse(restored[GOVERNMENT]),economy=JSON.parse(restored[ECONOMY]);
  assert.deepEqual(policies,voted);
  assert.deepEqual(economy,plan);
  assert.equal(recall(economy.work.rep.shop,20804),'again');
  for (const week of [0,2,3,4,52])
    assert.deepEqual(policyAt({},economy.tl,week),policyAt({},plan.tl,week));
  for(const k of [TRAINING,PARTTIME,WORKDAY,CHECKUP,VEHICLE,NEEDS,MIND,RX,SCALING,CHUNA,VACCINES,MAIL,LIBRARY])
    assert.deepEqual(JSON.parse(restored[k]),JSON.parse(earnedRows[k]));
  const fare=prevTap=>calcTransitFare({...params,mode:'bus',prevTap,nowMs:when+60000});
  assert.deepEqual(fare(JSON.parse(restored[PHONE]).lastTap),fare(tap));
  assert.ok(fare(tap).transfer);
  assert.equal(await otherClient.save(restored),false);
  const stampBefore=otherClient.stamp;
  for (const [k,v] of [[PHONE,{gift:2}],[PHONE,{lastTap:{...tap,count:-1}}],
    [VEHICLE,{rescues:-1}],[VEHICLE,{stunt:'one'}],[MIND,{customer:when}],[RX,{customer:when}],
    [NEEDS,{customer:{t:when,n:{soc:100.01}}}],
    [roofKeys[0],{'강북구':-1}],[roofKeys[2],['not a coordinate']],[roofKeys[5],Array(501).fill('1,1')],
    [PHONE,{ach:[1]}],[POWERS,{a:{possess:'wrong'}}],[CHECKUP,{customer:-8}],[SCALING,{customer:'2026'}],[CHUNA,{customer:7}],[VACCINES,{customer:{flu:[1,when]}}],[MAIL,{customer:[['reg',when,0]]}],[LIBRARY,{customer:{loans:[['x',1,when,0,0]],stop:''}}],
    [ECONOMY,{tl:[{week:1,patch:{foreign:true}}]}],[GOVERNMENT,{policy:{share:{safety:[]}}}],
    [WORKDAY,{day:9,ids:['me',44]}],[TRAINING,2], [PARTTIME,-1]])
    await assert.rejects(otherClient.save({...restored,[k]:JSON.stringify(v)}),/gameplay record/);
  assert.equal(otherClient.stamp,stampBefore);
  console.log('[PASS] Policies, phone credit, achievements, pay, transfer, work and checkup. No photos or settings');
  for (const bad of ['','A','a/../../b','../slot','x.y','/','a '.repeat(80)])
    await assert.rejects(profile(bad),/letters/);
  const a=await profile('서울');
  assert.equal(a.revision,null);
  assert.throws(()=>a.exportTo(file('empty')),/Empty/);
  assert.ok(await a.save(wallet(13000)));
  assert.equal(await a.save(wallet(13000)),false);
  await assert.rejects(a.save({...wallet(9000),[ACTIVE]:'unavailable'}),/slots disagree/);
  await assert.rejects(a.save({...wallet(9000),token:'no'}),/unrecognized/);
  assert.deepEqual(a.rows,{[QUEST]:'{"xp":22,"won":13000}',[PHONE]:'{"ct":[]}'});
  a.exportTo(file('out'));
  assert.throws(()=>a.exportTo(file('out')),e=>e.code==='EEXIST');
  const b=await profile('부산','b');
  assert.ok(await b.importFrom(file('out')));
  assert.equal(await b.importFrom(file('out')),false);
  assert.equal(b.revision,a.revision);
  // Longer than a 128-checkpoint drive, with only five copies on disk.
  for(let i=1;i<=135;i++) await b.save(wallet(13000-i));
  const entries=readdirSync(join(root,'b','slot-부산'));
  assert.equal(entries.length,5);
  b.exportTo(file('back'));
  assert.ok(await a.importFrom(file('back')));
  assert.equal(balance(await profile('서울')),12865);
  await assert.rejects(a.importFrom(file('out')),/Different histories/);
  await a.save(wallet(12000));
  await b.save(wallet(11999));
  b.exportTo(file('fork'));
  await assert.rejects(a.importFrom(file('fork')),/Different histories/);
  assert.equal(balance(a),12000);
  assert.equal(balance(b),11999);

  const other=await profile('서울');
  await a.save(wallet(11000));
  await assert.rejects(other.save(wallet(9000)),/Concurrent edit/);
  const dir=join(root,'a','slot-서울');
  const backup=readdirSync(dir).find(k=>k.startsWith('conflict-'));
  const c=await profile('복구');
  await c.importFrom(join(dir,backup));
  assert.equal(balance(c),9000);
  assert.equal(balance(await profile('서울')),11000);

  const traveler=await profile('visitor');
  const journey={cities:{'부산':10},spots:{'부산/부산 해운대해수욕장':11},shelf:{'부산':12}};
  const pending=[{xp:120,won:1000,gift:'부산',msg:'first'}];
  const record={...wallet(5000),[JOURNEY]:JSON.stringify(journey),[PENDING]:JSON.stringify(pending)};
  await traveler.save(record);
  const receipt=traveler.revision;
  traveler.exportTo(file('trip'));
  const moved=await profile('visitor','c');
  await moved.importFrom(file('trip'));
  assert.deepEqual(JSON.parse(moved.rows[JOURNEY]),journey);
  assert.deepEqual(JSON.parse(moved.rows[PENDING]),pending);
  const packed=await openTransfer(file('trip'));
  assert.deepEqual(packed.player.quest,{xp:22});
  assert.deepEqual(JSON.parse(packed.life.rows[QUEST]),{won:5000});
  assert.ok(!Object.hasOwn(packed.life.rows,JOURNEY));
  assert.equal(moved.revision,receipt);
  await moved.save({...record,[PENDING]:'[]'});
  assert.notEqual(moved.revision,receipt,'zero-won changes also move the save forward');
  for (const extra of [{[PENDING]:'[{"won":1000}]'}, {[QUEST]:'{"xp":-5}'},
      {[QUEST]:'{"won":0,"login":"bad"}'}, {[JOURNEY]:'{"shelf":{"unknown":1}}'},
      {[JOURNEY]:'{"future":0}'}, {[JOURNEY]:'{"spots":{"__proto__":1}}'}]) {
    await assert.rejects(traveler.save({...record,...extra}));
    assert.equal(traveler.revision,receipt);
  }
  writeFileSync(file('changed'),JSON.stringify({...packed,player:{...packed.player,quest:{xp:999}}}));
  await assert.rejects(openTransfer(file('changed')),/Damaged/);
  const outgoing=JSON.parse(readFileSync(file('fork')));
  for (const broken of [{...outgoing,parents:[]},{...outgoing,version:42},
      {...outgoing,life:{...outgoing.life,rows:wallet(99999)}},{...outgoing,extra:1}]) {
    writeFileSync(file('bad'),JSON.stringify(broken));
    await assert.rejects(openTransfer(file('bad')));
  }
  writeFileSync(c.latest,'{"partial":');
  await assert.rejects(profile('복구'));
  await assert.rejects(openPlaySlot(undefined,root,root),/PRIVATE_DIRECTORY/);
  await assert.rejects(openPlaySlot('seoul',file('bad'),root),/PRIVATE_DIRECTORY/);
  const shared=join(root,'private'), replica=join(root,'offline');
  mkdirSync(shared);
  mkdirSync(replica);
  const open=(device,folder=shared)=>openPlaySlot('부산',folder,join(root,'device-'+device));
  const web=await open('web');
  assert.equal(web.exchangeOnOpen,'current');
  await web.save(wallet(15000));
  assert.equal(await web.finishExchange(),'published');
  const pc=await open('pc');
  assert.equal(pc.exchangeOnOpen,'received');
  assert.equal(balance(pc),15000);
  for(let i=0;i<8;i++) await pc.save(wallet(15000-100*i));
  assert.equal(await pc.finishExchange(),'published');
  const back=await open('web');
  assert.equal(balance(back),14300);
  assert.equal(await back.finishExchange(),'current');
  const history=join(shared,'KO-OP-부산'), away=join(replica,'KO-OP-부산');
  const list=()=>readdirSync(history).sort();
  assert.equal(list().length,2);
  mkdirSync(away);
  const mirror=name=>copyFileSync(join(history,name),join(away,name));
  // Another device may receive the latest file before the older one.
  mirror(list()[1]);
  await assert.rejects(open('laptop',replica),/Incomplete/);
  mirror(list()[0]);
  const laptop=await open('laptop',replica);
  await laptop.save(wallet(13000));
  await laptop.finishExchange();
  // Both players started at the same point. Do not add up their money.
  await pc.save(wallet(14100));
  await pc.finishExchange();
  await back.save(wallet(14200));
  await assert.rejects(back.finishExchange(),/Different play histories/);
  assert.equal(balance(await profile('부산','device-web')),14200);
  assert.equal(balance(await open('pc')),14100);
  // A file service delivering two versions of turn three cannot overwrite
  // either. A new device must refuse to pick a winner automatically.
  const fork=readdirSync(away).sort().at(-1);
  assert.notEqual(fork,list()[2]);
  copyFileSync(join(away,fork),join(history,fork));
  assert.equal(list().length,4);
  await assert.rejects(open('laptop'),/conflicting/);
  assert.equal(balance(await profile('부산','device-laptop')),13000);
  assert.equal(balance(await profile('부산','device-pc')),14100);
  console.log('[PASS] Private folder return trip, out-of-order copies and concurrent offline sessions');
  console.log('[PASS] Slot return trip, long session, divergent edits, same-device race, private fields and interrupted save');
} finally { rmSync(root,{recursive:true,force:true}); }
