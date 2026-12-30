import assert from 'node:assert/strict';
import * as T from 'three';
import {createYeouido} from '../public/hanriver/yeouido.js';
import {recentSpend} from '../public/lib/spend-log.js';

const data=new Map();
globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
const scene=new T.Scene(),park=createYeouido(T,scene),ride=park.ride;
const st={mode:'walk',pos:new T.Vector3(-3516.3,12,4628.65),camYaw:2.39,camPitch:.1,yaw:0,walkPhase:0};
const vel=new T.Vector3(),wallet={won:3000,addWon(n){if(this.won+n<0)return false;this.won+=n;return true;}};
const use=()=>ride.use(st,()=>wallet,()=>{});
const settle=()=>new Promise(resolve=>setTimeout(resolve,0));
const panels=[];
class Element{
  style={};children=[];
  append(b){this.children.push(b);}
  blur(){}
  remove(){panels.splice(panels.indexOf(this),1);}
}
let visibility,playing=false,gain,closed=false,pcm;
globalThis.document={createElement:()=>new Element(),body:{append:b=>panels.push(b)},
  addEventListener:(event,f)=>visibility=f};
let ctx;
globalThis.AudioContext=class{
  currentTime=0;
  constructor(){ctx=this;}
  resume(){return Promise.resolve();}
  createGain(){return {connect(){},gain:{setTargetAtTime:v=>gain=v}};}
  createBuffer(n,size,rate){return {duration:size/rate,copyToChannel:s=>pcm=s};}
  createBufferSource(){return {connect(){},start(){assert(!playing);playing=true;},stop(){playing=false;}};}
  close(){closed=true;}
};
function step(dt,fwd=0,side=0){
  if(ctx)ctx.currentTime+=dt;
  park.update(dt,st.pos);
  ride.walk(st,dt,fwd,side,false,vel);
  ride.view(st,new T.PerspectiveCamera(),new T.Vector3());
}
const mesh=n=>scene.getObjectByName('yeouido-live-'+n);
use();await settle();use();use();step(20,1);use();
step(7);assert(!playing&&!mesh('keys').visible);
step(1.1);assert(playing&&mesh('keys').visible&&mesh('sax').visible);
assert(pcm.every(v=>Number.isFinite(v)&&Math.abs(v)<1)&&pcm.some(v=>v>.15));
const pose=mesh('keys').geometry.attributes.position.array.slice();
step(.2);
assert.notDeepEqual(mesh('keys').geometry.attributes.position.array,pose);
panels[0].onclick();step(.1);assert.equal(gain,0);
panels[0].onclick();step(.1);assert(gain>.3);
document.hidden=true;visibility();assert(!playing);
document.hidden=false;step(.1);assert(playing);
step(1.35,-1);
const action=()=>ride.action(st.pos);
assert.equal(action(),'cafe');
use();use();await settle();
assert.equal(wallet.won,0);assert.equal(action(),'cafe');
wallet.won=8000;
use();step(.1,1);use();assert.equal(action(),'cafe');
for(const [i,name] of ['lemon','coffee','bun','popcorn'].entries()){
  use();assert.equal(action(),'order');
  const button=panels.at(-1).children[0].children[i];
  const balance=wallet.won,price=[2500,2000,1500,2000][i];
  if(i===1){step(.1,0,1);use();}else button.onclick();
  use();await settle();
  assert.equal(balance-wallet.won,price);
  assert.equal(recentSpend(1)[0][3],price);
  assert.equal(action(),'consume');
  step(.1);assert(mesh(name).visible);
  const before=mesh(name).matrix.clone();
  use();step(1);assert.equal(action(),'eating');
  assert(!before.equals(mesh(name).matrix));
  step(1);assert(!mesh(name).visible);assert.equal(action(),'cafe');
}
use();step(310);
assert(!playing&&!mesh('sax').visible);
assert.equal(action(),'exit');assert.equal(panels.length,0);
use();park.dispose();assert(closed);
assert.equal(scene.children.length,0);
console.log('PASS cruise music, controls, cafe orders, spending and consumption');
