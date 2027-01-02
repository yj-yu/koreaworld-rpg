import assert from 'node:assert/strict';
import { createBoundaryTourSession } from '../public/journey/boundary-tour-session.js';

const stop=(name,x,z=0)=>({name,x,z,kind:'l',icon:'📍'});
const routes=[{id:'district:link:동기화 A군 ↔ 동기화 B군',stops:[
  stop('서쪽 거점',0),stop('경계 마을',200),stop('중간 거점',400),stop('동쪽 거점',600)
]}];
const bag=new Map();
const storage={
  getItem:k=>bag.get(k) ?? null,
  setItem:(k,v)=>bag.set(k,v),
  removeItem:k=>bag.delete(k),
};

const first=createBoundaryTourSession({routes,storage,key:'shared'});
assert.ok(first.open(routes[0].id,{hub:'서쪽 거점'}));
first.step(0,0,1);
assert.equal(first.snapshot().next.stop.name,'경계 마을');

const remote=createBoundaryTourSession({routes,storage,key:'shared',saved:structuredClone(first.saved)});
assert.ok(remote.open(routes[0].id,{hub:'서쪽 거점'}));
remote.step(0,0,2);
remote.step(200,0,3);
assert.equal(remote.snapshot().next.stop.name,'중간 거점');

// The first tab pulls the remote save. Its live cursor advances without
// rewarding or re-visiting either already recorded stop.
const synced=first.sync();
assert.equal(synced.next.stop.name,'중간 거점');
assert.deepEqual(synced.missing,['동쪽 거점']);
assert.deepEqual(first.routeRecord(routes[0].id).visited,['서쪽 거점','경계 마을','중간 거점']);

// A completion written by another tab immediately ends the local run and
// cannot be replayed for a second reward.
remote.step(400,0,4);
remote.step(600,0,5);
assert.equal(remote.snapshot().active,null);
assert.equal(first.sync().active,null);
assert.equal(first.open(routes[0].id),null);
assert.equal(first.revisit(routes[0].id),null);
console.log('boundary-tour-sync: live cursor merge, completion invalidation, and no replay passed');
