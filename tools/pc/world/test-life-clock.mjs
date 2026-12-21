// Exercise a real outfit-independent resident, actual fixed-step motion,
// an atomic save and two reloads on either side of a simulated midnight.
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dailyHousing,monthOf,seedOf,swap } from '../../../public/god/body.js';
import { lifeHour,lifeTravel,storedLifeHour } from '../../../public/npc/daily-life.js';
import { openPhysics } from './physics.mjs';
import { openTrip } from './trip.mjs';
import { openSlot } from './slots.mjs';
import { ACTIVE,QUEST,RESUME } from '../life-state.mjs';
import { residents,regions,residentBody } from './nation.mjs';

const epoch=Date.parse('2026-12-14T03:00:00Z');
const clock=()=>epoch;
assert.equal(storedLifeHour(11.1234),11.123);
assert.equal(storedLifeHour(23.99992),23.99992);
assert.equal(lifeTravel({mode:'walk',bike:true}),'drive');
assert.equal(lifeTravel({mode:'walk',seat:true}),'');
assert.equal(lifeTravel({mode:'drive'},false,true),'');
assert.equal(lifeTravel({mode:'walk'},true),'bus');
const home=regions.find(r=>r.sido==='부산');
const person=residents(home.key,epoch).find(p=>p.age>28 && p.age<55 && p.anchors?.home && p.plan?.length && dailyHousing(p,1e6,epoch)>0);
assert.ok(person);
const resident=residentBody(person.uuid,epoch).person;
const month=monthOf(resident,epoch);
const fee=Math.round(month.C*month.housingShare/3000)*100;
assert.equal(dailyHousing(resident,1e6,epoch),fee);
assert.equal(dailyHousing(resident,1,epoch),1);
assert.equal(dailyHousing(resident,0,epoch),0);
const folder=mkdtempSync(join(tmpdir(),'koop-midnight-'));
const rows={};
swap({getItem:k=>rows[k]??null,setItem:(k,v)=>{rows[k]=String(v);},removeItem:k=>{delete rows[k];}},
  resident.uuid,()=>seedOf(resident,{},epoch),epoch);
rows[ACTIVE]=person.uuid;
rows[RESUME]=JSON.stringify({u:person.uuid,nm:resident.displayName,pl:resident.district,t:epoch,
  h:23.9998,lat:person.anchors.home.lat,lon:person.anchors.home.lon});
rows[QUEST]=JSON.stringify({won:500000,xp:30});
const read=async name=>openSlot(name,folder);
try {
  const initial=await read('boundary');
  await initial.save(rows);
  const trip=openTrip(initial,clock), play=await openPhysics(trip.start);
  let first;
  try {
    const source={simClockH:play.frame().sky.hour};
    const ref=()=>source.simClockH;
    async function step(mode,count) {
      for(let i=0;i<count;i++) {
        const f=await play.step();
        const h=lifeHour(source,1/60,ref,play.st.pos.x,play.st.pos.z,mode);
        assert.ok(Math.abs(h-f.sky.hour)<1e-8,mode+' clock divergence');
        await trip.update(f);
      }
    }
    first=play.frame();
    const welcome=await trip.update(first);
    const prev=trip.balance();
    assert.equal(prev.won,500000+(welcome?.won??0));
    await step('walk',1);
    await trip.flush();
    const justBefore=await read('boundary');
    const fix=JSON.parse(justBefore.rows[RESUME]);
    assert.ok(fix.h>23.9995 && fix.h<24);
    assert.equal(JSON.parse(justBefore.rows[QUEST]).won,prev.won);
    await step('walk',1);
    const after=play.frame();
    assert.ok(after.sky.hour>0 && after.sky.hour<.001);
    assert.equal(trip.balance().won,prev.won-fee);
    await trip.update(after);
    assert.equal(trip.balance().won,prev.won-fee);
    await assert.rejects(trip.update(first),/Invalid/);
    const justAfter=await read('boundary');
    assert.equal(JSON.parse(justAfter.rows[QUEST]).won,prev.won-fee);
    assert.ok(JSON.parse(justAfter.rows[RESUME]).h<.001);
    const next=openTrip(justAfter,clock);
    await next.update(after);
    assert.equal(next.balance().won,prev.won-fee);
    play.keys.add('KeyW');
    await step('walk',80);
    play.drive('sedan_c');
    await step('drive',80);
    play.keys.clear();
    play.suit(true);
    await step('',90);
    assert.ok(play.frame().sky.hour>.015);
  } finally {play.close();}
  // Crossing on a discovery must persist both changes in a single save.
  const fresh=await read('entry');
  await fresh.save({...rows,[RESUME]:JSON.stringify({...JSON.parse(rows[RESUME]),h:23.98})});
  const same=openTrip(fresh,clock),initialWon=same.balance().won;
  const gift=await same.update({...first,frame:100,sky:{hour:.001}});
  assert.ok(gift);
  const saved=await read('entry');
  assert.equal(JSON.parse(saved.rows[QUEST]).won,initialWon-fee+gift.won);
  assert.equal(JSON.parse(saved.rows[RESUME]).h,.001);
  assert.equal(await same.flush(),false);
  console.log('[PASS] Standing, walking, driving, flight, duplicate frames, pre/post-midnight reload, one housing fee',fee,'and simultaneous discovery',gift.won);
} finally {rmSync(folder,{recursive:true,force:true});}
