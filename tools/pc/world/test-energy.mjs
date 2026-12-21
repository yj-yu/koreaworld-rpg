// Actual car controller, two simulation processes in sequence. Include
// legacy tanks, untouched vehicles and a short drive before auto-save.
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { FUEL,BATT,tankOf,capOf } from '../../../public/app-ext/fleet.js';
import { seedOf,swap } from '../../../public/god/body.js';
import { ACTIVE,RESUME,QUEST } from '../life-state.mjs';
import { openSlot } from './slots.mjs';
import { openTrip } from './trip.mjs';
import { openPhysics } from './physics.mjs';
import { residents } from './nation.mjs';
import { origin } from './player.mjs';
import { manifest } from './terrain.mjs';
import { memory } from './energy.mjs';

const root=mkdtempSync(join(tmpdir(),'KO-OP fuel test ')),now=Date.parse('2026-12-15T03:30:00Z');
const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
const {x,z}=origin({place:'seoul'}),o=manifest.origin;
const n=residents('seoul',now)[0],values=new Map(),ls=memory(values);
swap(ls,n.uuid,()=>seedOf(n,{},now),now);
ls.setItem(ACTIVE,n.uuid);
ls.setItem(RESUME,JSON.stringify({u:n.uuid,nm:n.displayName,pl:n.district,
  t:now,h:12.5,lat:o.lat-z/o.kz,lon:o.lon+x/o.kx}));
ls.setItem(QUEST,JSON.stringify({won:350000,xp:20}));
ls.setItem(FUEL.key,'9.15');
ls.setItem(BATT.key,'11.02');
ls.setItem(FUEL.keyBy,JSON.stringify({sedan_l:12.34}));
ls.setItem(BATT.keyBy,JSON.stringify({pickup_ev:99.4}));

try {
  const slot=await openSlot('vehicle',root);
  await slot.save(Object.fromEntries(values));
  const revision=slot.revision;
  for (const [key,v] of [[FUEL.key,-1],[BATT.key,'oops'],[FUEL.keyBy,{suv_ev:1}],
    [BATT.keyBy,{suv_ev:capOf('suv_ev')+.01}],[FUEL.keyBy,{sedan_l:tankOf('sedan_l')+1}],
    [BATT.keyBy,{unknown:0}],[FUEL.keyBy,{sedan_c:'1'}]]) {
    await assert.rejects(slot.save({...slot.rows,[key]:JSON.stringify(v)}),/fleet record|vehicle energy|energy source/);
    assert.equal(slot.revision,revision);
  }
  let gas=9.15,charge=11.02;
  for (const city of [false,true]) {
    const saved=await openSlot('vehicle',root);
    const trip=openTrip(saved,()=>now);
    const play=await openPhysics({...trip.start,city});
    try {
      assert.equal(globalThis.localStorage.getItem(QUEST),null);
      const drive=async (id,field,start,key)=>{
        assert.ok(play.drive(id),id+' at the plaza');
        const car=play.st.car;
        play.keys.add('KeyW');
        const frame=await play.step(45);
        play.keys.clear();
        const left=car[field];
        assert.ok(left<start && start-left<.01,field+' continuity '+start+' to '+left);
        await trip.update(frame);
        await trip.flush();
        assert.equal(JSON.parse(saved.rows[key])[id],left);
        play.park();
        return left;
      };
      gas=await drive('sedan_c','fuel',gas,FUEL.keyBy);
      charge=await drive('suv_ev','batt',charge,BATT.keyBy);
      assert.equal(JSON.parse(saved.rows[FUEL.keyBy]).sedan_l,12.34);
      assert.equal(JSON.parse(saved.rows[BATT.keyBy]).pickup_ev,99.4);
      console.log('Short drives',gas,'L,',charge,'kWh');
    } finally {play.close();}
    assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis,'localStorage'),before);
  }
  console.log('[PASS] Sedan and EV consumption, legacy tanks, short trips and untouched vehicles');
} finally {rmSync(root,{recursive:true,force:true});}
