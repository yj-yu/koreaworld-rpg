import * as T from '../src/three-ns.js';
import {surround,pavingHeight,avoidPalaceProps,prepareGrounds,ready} from '../src/landmarks/palace-grounds.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {routes,tours,sideTours} from '../src/palace-sites.js';
const garden=JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json',import.meta.url))).specs.SEOKJOJEON_SPEC;
const letters=[];
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(t){letters.push(t)}})})};
document.baseURI=new URL('../public/',import.meta.url).href;
// Cold walks need no palace assets. The same hook must see streamed props as
// soon as the two normal callers (the guide and the district) finish loading.
const walk=new T.Vector3(2,1,-8),start=walk.clone();
assert.equal(ready(),false);
avoidPalaceProps(walk);
assert(walk.equals(start));
assert.equal(pavingHeight(2,-8,1),-Infinity);
const [guide,detail]=await Promise.all([prepareGrounds(),prepareGrounds()]);
assert.equal(guide,detail);
assert.equal(ready(),true);
const names='gyeonghoeru myeongjeongjeon junghwamun junghwajeon okcheongyo honghwamun changdeok-bridge donhwamun injeongmun gwanghwamun heungnyemun deoksu-bridge daehanmun seokjojeon'.split(' ');
for(const name of names){
 const group=new T.Group();
 group.position.set(12,1,-30);group.rotation.y=.37;
 let count=0,active=0;
 const source={addTrees(k,m){assert(m.every(Number.isFinite));count+=m.length/16;active++;return ()=>active--}};
 letters.length=0;
 const release=surround(T,group,name,source,()=>1,garden);
 if(name==='injeongmun')assert.equal(count,0);
 else assert(count>0);
 if(name==='gwanghwamun'){
   // 광장 모델이 맡는 월대 경사로에 문 상세 모델이 계단이나 돌난간을 덧놓지 않는다.
   group.updateMatrixWorld(true);
   const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
   for(const sign of [-1,1]){
     for(const x of [8.3,12.65]){
       const p=group.localToWorld(new T.Vector3(sign*x,2,39));
       assert.equal(pavingHeight(p.x,p.z,Infinity),-Infinity);
       ray.ray.origin.copy(p);
       assert.equal(ray.intersectObject(group).length,0,`광화문 월대 중복 형상 x=${sign*x}`);
     }
     const lawn=group.localToWorld(new T.Vector3(sign*20,0,28));
     assert.ok(Math.abs(pavingHeight(lawn.x,lawn.z,Infinity)-1.085)<.001);
   }
 }
 if(name==='okcheongyo'||name.endsWith('-bridge')){
   const end=name==='okcheongyo'?5.9:name==='deoksu-bridge'?3.5:5.4;
   group.updateMatrixWorld(true);const bank=group.getObjectByName("grounds-"+name).localToWorld(new T.Vector3(10,0,end+.12)),q=bank.clone();
   avoidPalaceProps(q);assert(q.distanceTo(bank)>.05);
   const middle=group.localToWorld(new T.Vector3(0,0,0)),r=middle.clone();
   avoidPalaceProps(r);assert(r.equals(middle));
 }
 group.traverse(o=>{
   if(o.geometry)assert(o.geometry.attributes.position.array.every(Number.isFinite));
   if(o.isInstancedMesh)assert(o.instanceMatrix.array.every(Number.isFinite));
 });
 if(name==='myeongjeongjeon'||name==='junghwajeon'){
   assert.equal(letters.length,36);
   const p=group.localToWorld(new T.Vector3(0,0,30));
   assert(Math.abs(pavingHeight(p.x,p.z,2)-1.213)<.001);
   assert.equal(pavingHeight(p.x,p.z,1),-Infinity);
   const q=group.localToWorld(new T.Vector3(4.61,0,name==='junghwajeon'?23:19));
   const original=q.clone();avoidPalaceProps(q);assert(q.distanceTo(original)>.4);
 }
 if(name==='seokjojeon'){
   const [x,z]=garden.poolC;
   const p=group.localToWorld(new T.Vector3(x+.1,0,z)),q=p.clone();avoidPalaceProps(q);assert(q.distanceTo(p)>6);
   release();assert.equal(active,0);q.copy(p);avoidPalaceProps(q);assert(q.equals(p));
 }else release();
 assert.equal(active,0);
 assert.equal(pavingHeight(12,-30,3),-Infinity);
 console.log(name,count);
}
for(const [id,[,,stops]] of Object.entries({...tours,...sideTours})){
 assert.equal(stops.at(-1)[0],routes[id].length-1,id);
}
