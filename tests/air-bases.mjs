// The shift and dispatch can outlive a dropped hospital list request.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { create as pilot, hospitalFor } from '../public/jobs/air.js';
import { createAir } from '../public/traffic-ext/air-ambulance.js';

const file = JSON.parse(readFileSync('public/data/bases/heli.json'));
const turn = () => new Promise(resolve => setImmediate(resolve));
const requests = [];
globalThis.fetch = (url, {signal}) => {
  assert.equal(url, 'data/bases/heli.json');
  const call = Promise.withResolvers();
  requests.push({...call, signal});
  return call.promise;
};
globalThis.__game = { coverAt:() => 0 };
const c = { THREE, scene:new THREE.Scene(), asset:s=>s, st:{pos:{x:0,z:0}} };
const shift = pilot(c, {me:()=>c.st.pos});
const call = {x:0,z:0,roll:()=>.5};
requests[0].reject(Error('offline'));
await turn();
for (let i=0; i<120; i++) shift.step(1/60);
assert.equal(shift.offer(call), null);
assert.equal(requests.length, 1);
shift.step(4);
requests[1].resolve({ok:true, json:async()=>({heli:[file.heli[0], []]})});
await turn();
assert.equal(shift.rows, null, 'no partial update');
shift.step(9);
assert.equal(requests.length,2);
shift.step(1);
const gate = Promise.withResolvers();
requests[2].resolve({ok:true, json:()=>gate.promise});
await turn();
shift.step(31);
assert.ok(requests[2].signal.aborted);
requests[3].resolve(Response.json(file));
await turn();
const current = shift.rows;
assert.equal(current.length,file.heli.length);
gate.resolve({heli:[file.heli[0]]});
await turn();
assert.equal(shift.rows,current);
assert.ok(shift.offer(call).base);
for (const row of current) {
  assert.equal(hospitalFor(current,row.x,row.z,false).name,row.name);
  const night = hospitalFor(current,row.x,row.z,true);
  assert.ok(night.kind === '119' || night.all);
}
shift.stop();
assert.equal(shift.rows,null);

const dispatch = createAir(c);
const incident = { id:1, x:0, z:0, y:0 };
assert.equal(dispatch.propose(incident), 'wait');
requests[4].resolve({ok:false,status:503});
await turn();
dispatch.frame(.1);
assert.equal(dispatch.propose(incident),null);
assert.equal(dispatch.why,'list');
dispatch.frame(15);
assert.equal(requests.length,5,'no idle dispatch requests');
dispatch.propose({...incident,id:2});
dispatch.load();
assert.equal(requests.length,6);
requests[5].resolve(Response.json(file));
await turn();
assert.equal(dispatch.rows.length,file.heli.length);
for (const [i,row] of dispatch.rows.entries()) {
  assert.deepEqual([row.hospital.x,row.hospital.z,row.hospital.grade], file.heli[i].slice(5,8));
}
dispatch.dispose();
const stopped = createAir(c);
stopped.load();
stopped.dispose();
assert.ok(requests[6].signal.aborted);
requests[6].resolve(Response.json(file));
await turn();
assert.equal(stopped.rows,null);
console.log('Hospital list recovery',file.heli.length,'pads');
