// node tests/pc-parked.mjs [--city]. No render, network or player slot.
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {setTimeout as delay} from 'node:timers/promises';
import {Euler,Matrix4} from 'three';
import {installParked} from '../tools/pc/world/parked.mjs';
import {worldFrame} from '../tools/pc/world/frame.mjs';
import {actorSize,encodeFrame,frameSize} from '../tools/pc/world/protocol.mjs';

const matrix=new Float32Array(4*16);
const im={pk0:1,count:4,instanceMatrix:{array:matrix},sigA:[19,24+16/2048,0,24]};
const rank=new Matrix4().makeRotationFromEuler(new Euler(-.1,1.2,.2,'YXZ')).setPosition(1006,15,-22);
rank.toArray(matrix,16);
new Matrix4().setPosition(1008,14,-20).toArray(matrix,32);
const row=slot=>({im,slot,parked:true,kind:'sedan',motion:[0,0,0,0,1010,13,-50,0,0,0]});
const car=row(1),lot=row(2),parked=[car,lot,row(3),row(0),row(4),car];
const game={
  worldFrames:1,keys:new Set(),manifest:{origin:{lat:37.56,lon:126.97,kx:88000,kz:111000}},
  st:{mode:'walk',pos:{x:1001,y:15,z:-25},yaw:0},
  camera:{position:{x:1001,y:17,z:-21},quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:65},
  env:{sun:{alt:-10,az:235}},traffic:{agents:[{...row(0),parked:false,active:true}],parked},
};
const before=structuredClone(game.traffic),frame=worldFrame(game);
assert.deepEqual(game.traffic,before);
assert.deepEqual(frame.actors.map(a=>a[13]),[19,24,0]);
assert.deepEqual(frame.actors[1].slice(2,6),['sedan',6,15,978]);
for (const [i,v] of [[6,1.2],[9,-.1],[10,.2]]) assert.ok(Math.abs(frame.actors[1][i]-v)<1e-6);
const bytes=encodeFrame(frame,10,1);
assert.equal(bytes.readUInt32LE(frameSize+actorSize+80),24);
// The private browser link evaluates both functions outside module scope.
const page={__game:game};
runInNewContext('('+installParked+')()',page);
const view=()=>runInNewContext('('+worldFrame+')()',page);
assert.deepEqual(encodeFrame(view(),10,1),bytes);
page.__koopScenes={sample:()=>({flags:0})};
assert.equal(view().actors.length,0);
// Hidden rest slots and retired bays disappear immediately. Reordering
// the original array cannot swap a car's session identity with its slot.
parked.splice(0,parked.length,lot,car);
assert.deepEqual(worldFrame(game).actors.map(a=>a[0]),[1,3,2]);
matrix.fill(0,16,32);
assert.deepEqual(worldFrame(game).actors.map(a=>a[0]),[1,3]);
parked.length=0;
assert.equal(worldFrame(game).actors.length,1);

if (process.argv.includes('--city')) {
  const {openPhysics}=await import('../tools/pc/world/physics.mjs');
  const {origin}=await import('../tools/pc/world/player.mjs');
  const play=await openPhysics({...origin({place:'jeju'}),city:true,utcMs:1789189200000,quality:'ultra'});
  try {
    const {traffic}=play.residents;
    for (let i=0;i<24 && !traffic.parked.length;i++) {await delay(4);await play.step(30);}
    const sample=play.frame(),stationary=sample.actors.filter(a=>a[1]==='traffic' && a[13]===24);
    const live=traffic.parked.filter(({im,slot})=>Math.floor(im.sigA[slot])===24);
    assert.ok(live.length>0);
    assert.equal(stationary.length,live.length);
    for (const [i,{im,slot,kind}] of live.entries()) {
      const j=slot*16,m=im.instanceMatrix.array,[tx,tz]=sample.tile;
      assert.deepEqual(stationary[i].slice(2,6),[kind,m[j+12]-tx*1000,m[j+13],m[j+14]-tz*1000]);
    }
    encodeFrame(sample,11,1);
    console.log('Jeju parked vehicles',live.length);
  } finally {play.close();}
}
console.log('[PASS] Original parking slots, motion, retirement and private KWF4');
