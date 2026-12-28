import assert from 'node:assert/strict';
import * as T from 'three';
import {createYeouido} from '../public/hanriver/yeouido.js';

import {seats} from '../public/hanriver/cruise-ride.js';
const scene=new T.Scene(),park=createYeouido(T,scene),ride=park.ride;
const st={mode:'walk',pos:new T.Vector3(-3516.3,12,4628.65),camYaw:2.39,camPitch:.1,yaw:0,walkPhase:0};
const vel=new T.Vector3(),wallet={won:0,addWon(n){if(this.won+n<0)return false;this.won+=n;return true;}};
const use=()=>ride.use(st,()=>wallet,()=>{});
const settle=()=>new Promise(resolve=>setTimeout(resolve,0));
function step(n,f=0,s=0){
  for(let i=0;i<n;i++){
    park.update(.05,st.pos);
    ride.walk(st,.05,f,s,false,vel);
    assert(st.pos.toArray().every(Number.isFinite));
  }
}
assert.equal(ride.action(st.pos),'buy');
use();await settle();
assert.equal(ride.ticket,false);
wallet.won=6000;
use();use();await settle();
assert.equal(wallet.won,3000);
assert.equal(ride.action(st.pos),'transfer');
use();assert.equal(ride.action(st.pos),'pier');
use();step(440,1);
assert.equal(ride.action(st.pos),'board');
use();step(1);
assert.equal(ride.area,'cabin');
assert(!ride.ticket);
// Exercise the same DOM picker as the game, including cancellation.
const panels=[];
class Element{
  style={};children=[];
  append(b){this.children.push(b);}
  remove(){panels.splice(panels.indexOf(this),1);}
}
globalThis.document={createElement:()=>new Element(),body:{append:b=>panels.push(b)}};
function checkSeats(){
  const here=ride.area;
  const chairList=seats.filter(q=>q.area===here);
  const ship=scene.getObjectByName('yeouido-cruise-sailing');
  const start=ship.worldToLocal(st.pos.clone());
  for(const seat of chairList){
    use();
    const choices=panels[0].children[0].children;
    const b=choices.find(b=>b.textContent===seat.id);
    assert.equal(b.disabled,seat.occupied);
    b.onclick();
    if(seat.occupied){
      assert(!ride.seat);
      choices.at(-1).onclick();
    }else{
      assert.equal(ride.seat,seat.id);
      step(2,1,1);
      const q=ship.worldToLocal(st.pos.clone());
      assert(Math.hypot(q.x-seat.x,q.z-seat.z)<.001);
      use();step(1);
      assert(ship.worldToLocal(st.pos.clone()).distanceTo(start)<.001);
    }
    assert.equal(panels.length,0);
  }
  use();
  const first=ride.selection;
  step(1,0,1);
  assert.notEqual(ride.selection,first);
  step(1);
  if(!ride.selection)step(1,0,1);
  use();step(1);
  assert(ride.seat);
}
checkSeats();
const walker=scene.getObjectByName('yeouido-cabin-walker');
const leg=walker.geometry.attributes.position.array.slice();
step(40);
assert.notDeepEqual(walker.geometry.attributes.position.array,leg);
use();step(1);
step(70,1);
assert.equal(ride.area,'stairs');
step(40,1);
assert.equal(ride.area,'deck');
const boat=scene.getObjectByName('yeouido-cruise-sailing');
const local=()=>boat.worldToLocal(st.pos.clone());
checkSeats();
const p=local();
step(3000);
assert(p.distanceTo(local())<.001,'passenger drift');
use();step(1);
delete globalThis.document;
step(130,-1);
assert.equal(ride.area,'cabin');
step(20,0,1);
assert(Math.abs(local().z)<3.16);
step(3100);
assert.equal(ride.action(st.pos),'exit');
use();assert(!ride.area);
assert.equal(ride.action(st.pos),'missing');
assert.equal(wallet.won,3000);
park.dispose();
assert.equal(scene.children.length,0);
console.log('PASS purchase, boarding, two floors, turn, docking, disembarkation');
