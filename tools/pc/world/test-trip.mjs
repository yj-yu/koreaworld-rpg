// Run two independent game sessions against a disposable Busan resident.
// No UE editor, AI service, rendered page, desktop, account or real save.
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { seedOf,swap } from '../../../public/god/body.js';
import { noteAdvance,paidIv } from '../../../public/npc/life-pay.js';
import { REWARD } from '../../../public/journey/city-discovery.js';
import { seoulHour } from '../../../src/session-time.js';
import { ACTIVE,RESUME,QUEST } from '../life-state.mjs';
import { JOURNEY,PENDING,FLIGHT } from './progress.mjs';
import { regions,residents,residentBody } from './nation.mjs';
import { manifest } from './terrain.mjs';
import { worldFrame } from './frame.mjs';
import { openSlot } from './slots.mjs';
import { openTrip } from './trip.mjs';
import { openPhysics } from './physics.mjs';
import { control } from './control.mjs';
import { keys,publish,encodeFrame } from './protocol.mjs';

const storage=state=>({
  getItem:k=>state[k]??null,
  setItem:(k,v)=>{state[k]=String(v);},
  removeItem:k=>{delete state[k];}
});
export async function travel(slot,folder,now) {
  const trip=openTrip(slot,()=>now), play=await openPhysics(trip.start);
  const initial=trip.balance();
  const game=control(play,folder,'sedan_c');
  const packet=Buffer.alloc(24);
  packet.write('KWI2');
  packet.writeUInt32LE(game.session,4);
  const start=play.st.pos.clone();
  let serial=0,elapsed=0,won=0,xp=0;
  async function walk(count,...buttons) {
    packet.writeUInt32LE(++serial,8);
    packet.writeUInt32LE(buttons.reduce((m,k)=>m|(1<<keys.indexOf(k)),0),12);
    publish(join(folder,'Keys.kwi'),packet);
    const frame=await game.tick(elapsed+=count*1000/60);
    assert.ok(game.connected);
    const pay=await trip.update(frame);
    if (pay) { won+=pay.won;xp+=pay.xp; }
  }
  try {
    assert.ok(!globalThis.document && !globalThis.window);
    const first=await game.tick(0);
    if (first.player.mode==='walk') {
      const {person,look,heights}=trip.start.body;
      const arch=look.pickCitizenArchetype(person);
      assert.equal(person.uuid,slot.rows[ACTIVE]);
      assert.equal(first.player.model,arch+'_16');
      assert.equal(first.player.scale,look.realHs(person,look.hashString(person.uuid),heights[arch]));
      assert.ok(!JSON.stringify(first).includes(person.uuid));
    }
    await game.tick(elapsed=300);
    assert.ok(!game.connected);
    assert.equal(first.frame,play.frame().frame);
    assert.ok(Math.abs(first.sky.hour-seoulHour(trip.start.utcMs))<.0001);
    if (trip.start.flight) {
      const pose=trip.start.flight;
      assert.equal(first.player.mode,'fly');
      assert.equal(first.player.position[1],pose.alt);
      assert.equal(first.player.yaw,pose.yaw);
      assert.equal(first.player.camYaw,pose.camYaw);
      assert.equal(first.player.camPitch,pose.camPitch);
      assert.equal(play.st.flyVel.length(),0);
    }
    await walk(1);
    if (!trip.start.flight) await walk(1,'KeyG');
    for(let i=0;i<3;i++) await walk(12,'Space');
    for(let i=0;i<4;i++) await walk(12,'KeyW','Space');
    const last=play.frame();
    assert.ok(last.player.mode==='fly' && last.player.model==='sky_suit');
    const horizontal=Math.hypot(play.st.pos.x-start.x,play.st.pos.z-start.z);
    assert.ok(horizontal>6,'no horizontal movement');
    await trip.flush();
    assert.equal(await trip.flush(),false);
    assert.deepEqual(trip.balance(),{won:initial.won+won,xp:initial.xp+xp});
    const after=JSON.parse(slot.rows[RESUME]);
    assert.ok(Math.abs(after.lat-last.lat)<1e-6 && Math.abs(after.lon-last.lon)<1e-6);
    assert.equal(after.h,+last.sky.hour.toFixed(3));
    const flight=JSON.parse(slot.rows[FLIGHT]);
    assert.equal(last.player.position[1],flight.alt);
    return {won,xp,horizontal,after,flight,model:first.player.model,scale:first.player.scale};
  } finally {
    await game.release();
    play.close();
  }
}

async function test() {
  const tmp=mkdtempSync(join(tmpdir(),'KO-OP native trip '));
  try {
    const at=Date.now();
    const p=residents(regions.find(r=>r.sido==='부산').key,at).find(n=>n.age>25 && n.age<50 && n.anchors?.home && n.plan?.length);
    const slot=await openSlot('test',tmp);
    assert.throws(()=>openTrip(slot),/resident/);
    const rows={},ls=storage(rows);
    swap(ls,p.uuid,()=>seedOf(p,{},at),at);
    rows[ACTIVE]=p.uuid;
    rows[RESUME]=JSON.stringify({u:p.uuid,nm:p.displayName,pl:p.district,
      t:at,h:12.5,lat:p.anchors.home.lat,lon:p.anchors.home.lon});
    rows[QUEST]=JSON.stringify({won:432100,xp:123,visited:{home:at}});
    rows[PENDING]=JSON.stringify([{xp:120,won:1000,gift:'서울',msg:'first'}]);
    noteAdvance(10320,ls,'test',[[8,9]]);
    await slot.save(rows);
    const stale=await openSlot('test',tmp);
    const first=await travel(slot,tmp,at);
    const expected={xp:REWARD.arrive[0]+REWARD.spot[0],won:REWARD.arrive[1]+REWARD.spot[1]};
    assert.deepEqual({won:first.won,xp:first.xp},expected);
    const again=await openSlot('test',tmp);
    for (const invalid of [{u:'another'},{v:2},{alt:1e9},{yaw:9},{lat:first.after.lat+.001},{vel:999}]) {
      const modified={...again.rows,[FLIGHT]:JSON.stringify({...first.flight,...invalid})};
      await assert.rejects(again.save(modified),/flight continuation/);
    }
    const replay=await travel(again,tmp,at+5000);
    assert.deepEqual([replay.won,replay.xp],[0,0]);
    const end=again.rows;
    assert.equal(end[ACTIVE],p.uuid);
    assert.equal(end[PENDING],rows[PENDING]);
    assert.deepEqual(JSON.parse(end[QUEST]),{won:432100+expected.won,xp:123+expected.xp,visited:{home:at}});
    assert.deepEqual(paidIv('test',storage(end)),[[8,9]]);
    const book=JSON.parse(end[JOURNEY]);
    assert.equal(book.cities['부산'],at);
    assert.equal(book.spots['부산/부산 해운대해수욕장'],at);
    assert.equal(book.souv['부산'],at);
    await assert.rejects(travel(stale,tmp,at+8000),/Concurrent edit/);
    assert.equal((await openSlot('test',tmp)).revision,again.revision);
    console.log('[PASS] Native trip',first.horizontal,'m, once',expected,'then',replay.won,'won, no duplicate');
  } finally {rmSync(tmp,{recursive:true,force:true});}
}

// Manual sweep. Check every adult template and one real lookup per area,
// without regenerating a whole district for each resident or reading saves.
function appearances() {
  const now=Date.parse('2026-12-15T03:30:00Z');
  const game={manifest,worldFrames:1,st:{pos:{x:0,y:1,z:0},mode:'walk',yaw:0},
    camera:{position:{x:0,y:2,z:3},quaternion:{x:0,y:0,z:0,w:1},fov:60,aspect:1}};
  const models=new Set();
  let count=0, maxError=0;
  for (const {key} of regions) {
    const list=residents(key,now), sample=list[count%list.length];
    const {look,heights,person}=residentBody(sample.uuid,now);
    assert.equal(person.uuid,sample.uuid);
    assert.equal(look.pickCitizenArchetype(person),look.pickCitizenArchetype(sample));
    for (const n of list) {
      const arch=look.pickCitizenArchetype(n);
      assert.ok(heights[arch]>0);
      const scale=look.realHs(n,look.hashString(n.uuid),heights[arch]);
      const frame=worldFrame({...game,residentBody:{look,heights,person:n}});
      assert.equal(frame.player.model,arch+'_16');
      assert.equal(frame.player.scale,scale);
      const bytes=encodeFrame(frame,7,++count);
      assert.ok(!bytes.includes(n.uuid));
      maxError=Math.max(maxError,Math.abs(bytes.readFloatLE(212)-scale)*heights[arch]);
      models.add(arch);
    }
  }
  assert.ok(maxError<.000001 && models.size>1);
  console.log('[PASS] Active appearance',regions.length,'areas',count,'residents',
    models.size,'archetypes, max height error',maxError,'m');
}

if (process.argv[1]?.endsWith('test-trip.mjs')) {
  await test();
  if (process.argv.includes('--all')) appearances();
}
