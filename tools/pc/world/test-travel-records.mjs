// Transfer only synthetic data. Use game writers before export and game
// readers on both subsequent machines, including all repeat-payment checks.
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { Vector3 } from 'three';
import { QUEST } from '../life-state.mjs';
import { createRide } from '../../../public/hanriver/cruise-ride.js';
import { recentSpend } from '../../../public/lib/spend-log.js';
import { KEY as FERRY, openBook } from '../../../public/journey/islands/log.js';
import { piers } from '../../../public/journey/islands/piers.js';
import { clock } from '../../../public/journey/rural/daily.js';
import { regions, route } from '../../../public/journey/rural/places.js';
import { KEY as FARM, load, transact } from '../../../public/journey/rural/store.js';
import { addEntry, readLog } from '../../../public/journey/regional/log.js';
import { planStore } from '../../../public/journey/regional/plan.js';
import { progressFor } from '../../../public/journey/regional/progress.js';
import { finished, readJournal, saveLeg, saveSchedule } from '../../../public/journey/trails/journal.js';
import { defaults } from '../../../public/journey/trails/day-split.js';
import { bookmark, restore } from '../../../public/journey/trails/day-book.js';

function storage(rows) {
  return { getItem:k=>rows[k]??null, setItem:(k,v)=>{ rows[k]=String(v); }, removeItem:k=>{ delete rows[k]; } };
}
const actor='kr:부산:부산진구 서면:'+'a'.repeat(32);
const at=Date.UTC(2026,10,14);
const pier=id=>({at,mode:'foot',position:piers[id]});
const env={...clock(new Date(2026,10,14,9)),mode:'drive',actor};
const farm=(db,cmd,position)=>transact({actor,day:env.day,...cmd},()=>({...env,position}),db,null);
const kiosk=db=>createRide(null,0,db,{dispose(){},unlock(){},hold(){},update(){}});
const leg={key:'123-1-1',revision:'ab0123456789',length:800};

export async function travelTransfer(profile,file) {
  const source=await profile('crossing'),target=await profile('crossing','b');
  await source.save({[QUEST]:'{"won":6000}'});
  const rows=source.rows, db=storage(rows);
  assert.equal(kiosk(db).ticket,false);
  assert.deepEqual(planStore(actor,db).read(),[]);
  const visitor={mode:'walk',pos:new Vector3(-3516.3,12,4628.65),walkPhase:0};
  const wallet=JSON.parse(rows[QUEST]);
  const buy=kiosk(db);
  buy.use(visitor,()=>({addWon(n){wallet.won+=n;return true;}}),()=>{});
  await setImmediate();
  rows[QUEST]=JSON.stringify(wallet);
  assert.equal(wallet.won,3000);
  assert.ok(buy.ticket);
  buy.dispose();

  const plan=planStore(actor,db);
  plan.read();
  const list=[{id:'islands:wando',name:'완도'},{id:'islands:cheong',name:'청산도'}];
  assert.equal(plan.edit('append',list.map(s=>s.id)),'saved');
  const run=progressFor(actor,db);
  assert.ok(run.start(list));
  assert.equal(run.arrive('islands','wando'),'advanced');
  const book=openBook(actor,db);
  assert.ok(book.apply({type:'collect',to:'cheong'},pier('wando')).state.parcel);
  assert.ok(book.apply({type:'board',to:'cheong'},pier('wando')).state.trip);
  assert.ok(addEntry(actor,'islands','완도',piers.wando,db,at,'wando'));
  const taken=await farm(db,{type:'take',rev:0,region:'cheongsong',crop:'apple',
    centre:0,quantity:1,channel:'fair'},regions.cheongsong);
  assert.ok(taken.state.lot);
  const mark={revision:leg.revision,at:leg.length,day:env.day,seen:[50,150]};
  assert.ok(saveLeg('me',leg.key,mark,null,db));
  assert.ok(saveSchedule('me',bookmark([leg],defaults(false)),null,db));
  await source.save(rows);
  const outward=file('outward');
  source.exportTo(outward);
  await target.importFrom(outward);
  const loaded=await profile('crossing','b');
  const resume=loaded.rows, next=storage(resume);
  assert.equal(await loaded.save(resume),false);
  assert.equal(await loaded.save(Object.fromEntries(Object.entries(resume).reverse())),false);
  assert.deepEqual(planStore('me',next).read(),[]);
  assert.equal(openBook('me',next).current().parcel,null);
  assert.equal(load('me',next).lot,null);
  assert.deepEqual(readLog(actor,next),readLog(actor,db));
  assert.equal(readJournal(actor,next).recent,undefined);
  const journal=readJournal('me',next);
  assert.deepEqual(restore(journal.schedule,[leg]),defaults(false));
  assert.ok(finished(leg,journal.legs[leg.key]));
  assert.ok(!saveLeg('me',leg.key,mark,null,next));

  const ride=kiosk(next), vel=new Vector3();
  const use=()=>ride.use(visitor,()=>assert.fail('fare already paid'),()=>{});
  assert.equal(ride.action(visitor.pos),'transfer');
  use();
  use();
  for (let i=0;i<440;i++) ride.walk(visitor,.05,1,0,false,vel);
  assert.equal(ride.action(visitor.pos),'board');
  use();
  assert.ok(ride.aboard && !ride.ticket);
  const ferry=openBook(actor,next);
  assert.equal(ferry.apply({type:'land'},pier('cheong')).stamp,'cheong');
  assert.ok(ferry.apply({type:'deliver'},pier('cheong')).state);
  assert.equal(progressFor(actor,next).arrive('islands','cheong'),'complete');
  const sale={type:'handoff',rev:taken.state.rev}, market=route('cheongsong','fair').at(-1);
  const paid=await farm(next,sale,market);
  assert.ok(paid.earned>0);
  await loaded.save(resume);
  const back=file('return');
  loaded.exportTo(back);
  await source.importFrom(back);
  const home=await profile('crossing');
  const last=storage(home.rows), stamp=home.stamp;
  assert.equal(kiosk(last).ticket,false);
  assert.equal(JSON.parse(last.getItem(QUEST)).won,3000);
  assert.deepEqual(recentSpend(2,last).map(row=>row[3]),[3000]);
  assert.equal((await farm(last,sale,market)).error,'stale');
  assert.equal(load(actor,last).points,paid.earned);
  assert.equal(openBook(actor,last).apply({type:'deliver'},pier('cheong')).error,'parcel');
  assert.equal(progressFor(actor,last).arrive('islands','cheong'),'ignored');
  assert.equal(await home.save(home.rows),false);

  // Unrecognised versions, suffixes and nested fields cannot be smuggled
  // into an export. The accepted checkpoint stays available.
  const trails='seoulworld-rpg.journey.trails.v1.';
  const bad=structuredClone(paid.state);
  bad.receipts[0].extra='private';
  for (const [key,value] of [
    [FARM,{version:1,players:{['id/'+actor]:bad}}],
    [FARM,{version:2,players:{}}],
    [FERRY,{version:1,actors:{'id:me':{...book.current(),trip:{from:'wando',to:'unknown'}}}}],
    ['seoulworld-rpg.yeouido.ticket.v1',2],
    [trails+'%ZZ',journal],[trails+'%6De',journal],[trails+'constructor',journal],
    [trails+'me',{...journal,schedule:{...journal.schedule,secret:1}}],
    [trails+'me',{...journal,legs:{[leg.key]:{...mark,at:-1}}}],
    ['seoulworld-rpg.journey.plan.v1.me',['islands:wando','islands:wando']],
    ['seoulworld-rpg.journey.active.v1.me',{...run.current,index:10}],
    ['seoulworld-rpg.journey.regional.v1.me',[{kind:'rural',name:'a',at,secret:1}]]
  ]) await assert.rejects(()=>home.save({...home.rows,[key]:JSON.stringify(value)}),/Unexpected local gameplay record/);
  assert.equal((await profile('crossing')).stamp,stamp);
  const edited=home.rows, changed=storage(edited);
  const newer=planStore(actor,changed);
  newer.read();
  assert.equal(newer.edit('remove','islands:cheong'),'saved');
  await home.save(edited);
  assert.equal(progressFor(actor,storage(home.rows)).current,null);
  console.log('[PASS] Journey handoff, two citizens, ferry delivery, farm sale, trail and single cruise fare');
}
