// A stop may be processed by the street update both before and after
// the local NPC update. There must only be one queue and one dwell time.
import assert from 'node:assert/strict';
globalThis.window = globalThis;
globalThis.document = {baseURI:'http://localhost/'};
globalThis.fetch = async () => ({ok:false,json:async()=>({})});
const { createStreetTraffic } = await import('../public/carjack/street-traffic.js');

for (const kr of [false,true]) {
  const flow = kr ? 'ride' : 'rideSeoul';
  const crowd = Array.from({length:15}, (_,i)=>({isCrowd:true,x:-3,z:i-3,_rd:2}));
  const bus = {isBus:true,slot:2,spawnN:1,len:11,wid:2.5,active:true,
    edge:{id:7,kr,stopS:30,L:90},motion:[30,0,2,0,0,0,0,0,1]};
  const npc = {crowd,rcFlows:{[flow]:{}}};
  globalThis.__game = {npc,traffic:{agents:[bus], graph:{edges:[]}},st:{pos:{x:0,z:0}},manifest:{}};
  const street = createStreetTraffic();
  street.update(.6);
  assert.equal(bus.motion[2],2,'no second dwell extension');
  assert.equal(street.stats.boarding,0);

  // Even without the main boarding manager, people already walking
  // away from a bus must never turn around and board again.
  npc.rcFlows = {};
  bus.spawnN++;
  street.update(.6);
  assert.ok(crowd.every(a=>!a.st && !a.ab));

  // Without a local rider flow the simple fallback still takes pedestrians.
  for (const a of crowd) { a._rd = 0; a.kdT = 9; }
  bus.spawnN++;
  street.update(.6);
  assert.equal(street.stats.boarding,0,'leave injured pedestrians on the pavement');
  for (const a of crowd) a.kdT = 0;
  bus.spawnN++;
  street.update(.6);
  assert.ok(street.stats.boarding > 0);
  const actor = crowd.find(a=>a.st);
  const patient = crowd.find(a=>a.st && a !== actor);
  patient.fell = {state:'claimed'};
  patient.x = patient.st.x; patient.z = patient.st.z;
  actor._rd = 1;
  actor.x = actor.st.x; actor.z = actor.st.z;
  street.update(.1);
  assert.ok(!patient.ab && !patient.st && !patient.wt,'release an injured rider at the door');
  assert.ok(!actor.ab,'a pending fallback cannot claim a walker from another queue');
}
console.log('[PASS] one owner for each stop and each passenger');
