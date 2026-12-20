// Keep seasonal additions on the same four joints and the signalling
// motion on the same pavement throughout the 13 second loop.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { restoreFigure } from '../public/app-ext/north-world.js';
import { uniform, signalFigure } from '../public/app-ext/north-signals.js';
import { bakeSignal } from '../scripts/north/okryu-signal.mjs';

const pack=readFileSync(new URL('../public/north/okryu-signal.bin',import.meta.url));
const data=inflateRawSync(pack),bytes=restoreFigure(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
assert.equal(data.toString('ascii',0,4),'KPT2');
assert.equal(Buffer.from(bytes).toString('ascii',0,4),'KPT1');
assert.deepEqual(inflateRawSync(bakeSignal()),data);
assert(pack.length<9500);
assert.throws(()=>uniform(T,bytes.slice(0,-1)),/header/);
const actor=uniform(T,bytes),{mesh}=actor,g=mesh.geometry;
actor.dress(27,1);
const count=g.drawRange.count;
assert(count>0&&count<g.index.count&&g.index.count<18000);
const summer=g.attributes.color.array.slice();
actor.dress(14,6);
assert.notDeepEqual(g.attributes.color.array,summer);
actor.dress(-3,7);
assert.equal(g.drawRange.count,g.index.count);
actor.dress(undefined,6);
assert.deepEqual(g.attributes.color.array,summer);
actor.dress(NaN,1);
assert.equal(g.drawRange.count,g.index.count);
const pos=g.attributes.position,joint=g.attributes.skinIndex;
let tip,palm;
for(let i=0;i<pos.count;i++){
  if(joint.getX(i)!==3)continue;
  if(tip==null||pos.getY(i)<pos.getY(tip))tip=i;
  if(palm==null||Math.abs(pos.getY(i)-.73)<Math.abs(pos.getY(palm)-.73))palm=i;
}
assert.notEqual(tip,undefined);
const v=new T.Vector3(),w=new T.Vector3();
let high=-Infinity,low=Infinity,start,length;
for(let j=0;j<=52;j++){
  actor.pose(j*.25);
  mesh.getVertexPosition(tip,v);
  mesh.getVertexPosition(palm,w);
  if(!j){start=v.clone();length=w.distanceTo(v);}
  assert(Math.abs(w.distanceTo(v)-length)<1e-5,'The wand should stay rigid');
  high=Math.max(high,v.y);low=Math.min(low,v.y);
  if(j%4===0)for(let i=0;i<pos.count;i++){
    mesh.getVertexPosition(i,w);
    assert(mesh.boundingSphere.containsPoint(w));
    assert(w.y>-.002&&w.y<2.2);
    if(pos.getY(i)<.15)assert(Math.abs(w.y-pos.getY(i))<1e-6);
  }
}
assert(low<.3&&high>1.5&&v.distanceTo(start)<1e-6);
actor.pose(3.3,true);
assert(mesh.getVertexPosition(tip,w).distanceTo(start)<1e-6);
actor.dispose();

const scene=new T.Scene(),active=new Set(),x=-107659.37,z=-162246.43,pos1={x:x-8,z};
let pavement=-Infinity;
const collider={
  sidewalkAt:()=>pavement,addExtra:b=>active.add(b),removeExtra:b=>assert(active.delete(b))
};
const person=signalFigure({T,scene,collider,x,z,bytes});
person.update(pos1,12);
assert(!scene.children.length,'Wait for actual pavement');
pavement=14.86;
person.update({x,z},12);
person.update(pos1,6.99);
assert(!scene.children.length&&!active.size);
person.update(pos1,7);
const m=scene.getObjectByName('KP Okryu signal');
assert(m.visible&&active.size===1&&Math.abs(m.position.y-14.862)<1e-4);
person.update(pos1,18.5);
assert(!m.visible&&!active.size);
person.update(pos1,12);
pavement=10;
person.update(pos1,12);
assert(!m.visible&&!active.size);
pavement=14.86;
person.update(pos1,12);
person.update({x:x+78,z},12);
assert(!m.visible&&!active.size);
person.update(pos1,12);
let released=0;
for(const item of [m.material,m.geometry])item.addEventListener('dispose',()=>released++);
person.dispose();
person.dispose();
assert.equal(released,2);
assert(!active.size&&!scene.children.length);
console.log('[PASS] KP Okryu, seasonal uniforms, signal arc, reduced motion and pavement clearance');
