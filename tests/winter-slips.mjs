import assert from 'node:assert/strict';
import * as T from 'three';
import {slips} from '../public/winter/slips.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
let pose;g.hands={react:n=>pose=n};const a=slips(ctx);
a.update(.1);p.x=.35;ctx.time=.1;a.update(.1);assert.equal(pose,undefined);
p.x=0;ctx.time=.2;a.update(.1);assert.equal(pose,'tumble');assert.ok(st.coast.x<0);
pose=undefined;ctx.time=10;a.update(.1);
p.x=42;ctx.time+=.1;a.update(.1);
p.x+=.15;ctx.time+=.1;a.update(.1);
assert.equal(pose,undefined);
// The live player has a separate replaceable avatar inside its movement root.
const player=new T.Group(), model=new T.Group();
model.name='seoul-quaternius-avatar';player.add(model);g.getPerson=()=>player;
const shoes={name:'boots'};model.userData.look={shoes};
const check=slips(ctx);
for(const [name,expected] of [['boots',undefined],['sneakers',undefined],['pumps','bumped']]){
  shoes.name=name;pose=undefined;ctx.time+=8;check.update(.1);
  p.x+=.39;ctx.time+=.1;check.update(.1);
  assert.equal(pose,expected,name);
}
for(const [name,expected] of [['boots',undefined],['sneakers','bumped'],['pumps','tumble']]){
  shoes.name=name;pose=undefined;ctx.time+=8;check.update(.1);
  p.x+=.6;ctx.time+=.1;check.update(.1);
  assert.equal(pose,expected,name);
}
console.log('PASS winter-slips');
