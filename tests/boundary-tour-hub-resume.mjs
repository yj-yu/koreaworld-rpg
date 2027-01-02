import assert from 'node:assert/strict';
import { createBoundaryTourCore } from '../public/journey/boundary-tour-core.js';

const stop=(name,x,z=0)=>({name,x,z,kind:'l',icon:'📍'});
const id='district:link:전북 A군 ↔ 충남 B군';
const route={id,name:'전북 A군 ↔ 충남 B군',stops:[
  stop('서쪽 거점',0),stop('경계 마을',500),stop('중간 거점',1000),stop('동쪽 거점',1500),
],boundary:{type:'province-boundary'}};
const saved={}, first=createBoundaryTourCore([route],saved);
assert.ok(first.open(id,{hub:'서쪽 거점',direction:1}));
first.step(0,0,10);
first.step(500,0,20);
assert.equal(first.snapshot().active.hub,'경계 마을');
const reversed=first.reverseAtHub();
assert.equal(reversed.direction,-1);
assert.equal(reversed.stop.name,'동쪽 거점');
first.stop();
const restored=createBoundaryTourCore([route],saved);
assert.ok(restored.open(id));
assert.equal(restored.snapshot().active.hub,'경계 마을');
assert.equal(restored.snapshot().active.direction,-1);
assert.equal(restored.next().stop.name,'동쪽 거점');
assert.equal(restored.step(1500,0,30).done,false);
assert.equal(restored.routeRecord(id).missing.includes('중간 거점'),true);
console.log('boundary hub reverse resume and persisted anchor passed');
