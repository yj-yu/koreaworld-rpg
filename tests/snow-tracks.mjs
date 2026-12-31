import assert from 'node:assert/strict';
import * as T from 'three';
import {createSnowTracks} from '../public/app-ext/snow-tracks.js';
const scene=new T.Scene(), pos=new T.Vector3(), npc={x:3,z:0,_gy:0}, agents=[];
let cleared=false;
const game={st:{mode:'walk',pos,onGround:true},streamer:{collider:{clearedAt:()=>cleared,kindAt:()=>1}},
  env:{quality:'low'},surfaceAt:(x,z)=>z*.01,npc:{active:[npc]},traffic:{agents}};
const batch=createSnowTracks(T,scene,game),mesh=scene.getObjectByName('snow-tracks'),stamp=mesh.geometry.attributes.stamp;
const tick=(rate=1)=>batch.update(.05,pos,1,rate);
const X=i=>mesh.instanceMatrix.array[i*16+12], Z=i=>mesh.instanceMatrix.array[i*16+14];
tick();for(let i=0;i<32;i++){pos.z+=.07;npc.z+=.07;tick();}
assert.equal(mesh.count,6);
assert.ok(X(0)>0&&X(2)<0&&X(1)>3&&X(3)<3,'alternating soles from both pedestrians');
const snow=mesh.material.uniforms.age.value;
const fall=snow.x;
for(let i=0;i<10;i++)tick(0);
assert.equal(snow.x,fall);
assert.equal(mesh.count,6,'stationary');
game.st.onGround=false;npc.sit=true;
for(let i=0;i<20;i++){pos.z+=.1;npc.z+=.1;tick();}
game.st.onGround=true;pos.z=0;tick();assert.equal(mesh.count,6,'air, sitting, teleport');
const car={active:true,len:4,wid:2,spawnN:1,motion:[0,7,0,0,0,0,0,0,1]};
agents.push(car);tick();
car.motion[6]=1.2;tick();
assert.equal(mesh.count,200,'bounded foot pool, four wheel paths in two pieces');
assert.ok(Math.abs(X(192)+.814)<.001&&Math.abs(X(194)-.814)<.001);
assert.ok(Z(192)>Z(196)+2);
car.spawnN++;car.motion[6]=8;tick();assert.equal(mesh.count,200);
mesh.instanceMatrix.clearUpdateRanges();stamp.clearUpdateRanges();
const matrixVersion=mesh.instanceMatrix.version, stampVersion=stamp.version;
cleared=true;for(let i=0;i<25;i++){car.motion[6]+=.3;tick();}
assert.equal(mesh.count,200);assert.ok(stamp.getY(192)<0,'plough erases old tracks');
assert.ok(stamp.version>stampVersion && stamp.updateRanges.length>0);
assert.equal(mesh.instanceMatrix.version,matrixVersion,'plough only changes track age');
assert.equal(mesh.instanceMatrix.updateRanges.length,0);
cleared=false;car.active=false;
game.st.mode='drive';game.st.car={pos,yaw:0};
game.fleet={snowAxles:{f:1.4,b:-1.3,w:.79},currentId:'sedan'};
tick();pos.z-=.45;tick();
assert.equal(mesh.count,204);assert.ok(Math.abs(X(200)-.79)<.001);
for(let i=0;i<960;i++){pos.z+=i%100<50?.3:-.3;tick();}
assert.ok(snow.x>42);
assert.equal(mesh.count,768);
assert.ok(stamp.updateRanges.length<=32 && mesh.instanceMatrix.updateRanges.length<=32);
assert.deepEqual(stamp.updateRanges,[{start:0,count:stamp.array.length}],'full upload covers later writes');
assert.equal(mesh.visible,true);
for(let i=0;i<850;i++)tick();
assert.equal(mesh.visible,false,'continued snowfall covers even the newest tyre marks');
pos.z+=.45;tick();
assert.equal(mesh.visible,true,'fresh tracks after burial');
batch.dispose();assert.equal(scene.children.length,0);
console.log('Snow tracks: walk, NPC, four contact paths, ground contact, plough, snowfall, bounded reuse and disposal OK');
