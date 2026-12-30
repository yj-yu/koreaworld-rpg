// Approach both glass corners with the outdoor collider still in control.
import assert from 'node:assert/strict';
import {ChunkCollider} from '../src/streamer.js';
import * as T from '../src/three-ns.js';
import {buildAirport} from '../public/airports/render.js';
import {airports,local,point} from '../public/airports/layout.js';

const noop=()=>{}, gradient=()=>({addColorStop:noop});
const context=new Proxy({
  measureText:text=>({width:text.length*64}),
  createLinearGradient:gradient,createRadialGradient:gradient
},{get:(obj,key)=>obj[key]??noop});
globalThis.document={createElement:()=>({getContext:()=>context})};

function approach(field,t,offset,coll,boarding) {
  const label=[field.code,t.label,offset].join(' ');
  const [x,z]=point(t,t.door+offset,41);
  const pos=new T.Vector3(x,field.y,z);
  const st={pos,mode:'walk',onGround:true};
  const depth=()=>local(t,pos.x,pos.z)[1];
  function move(side,forward) {
    const ox=pos.x,oz=pos.z;
    pos.x+=side*t.u+forward*t.v;
    pos.z+=side*t.v-forward*t.u;
    const floor=coll.airport.walk(pos,ox,oz,st,noop,1/30);
    if(floor==null)coll.push(pos,.35,pos.y+.5);
    else pos.y=floor;
  }
  for(let i=0;i<160;i++)move(0,.15);
  // Slide along the glazing, then walk directly at the scanner.
  const lateral=local(t,pos.x,pos.z)[0]-t.door;
  const steps=Math.ceil(Math.abs(lateral)/.15);
  for(let i=0;i<steps;i++)move(-lateral/steps,0);
  // The last allowed stride can stop up to one step before the barrier.
  for(let i=0;i<60 && depth()>13.25;i++)move(0,.15);
  assert.ok(depth()<=13.25,label+' stuck outside at '+depth());
  move(0,.15);
  assert.ok(depth()>=13.1-1e-6,label+' skipped security at '+depth());
  assert.ok(st.hallEye,label+' lost hall');
  assert.equal(boarding.screened,false,label);
  for(let i=0;i<90;i++)move(0,0);
  assert.ok(boarding.screened,label+' cannot finish screening');
  for(let i=0;i<10;i++)move(0,.15);
  assert.ok(depth()<12,label+' blocked after screening');
  boarding.clear();
}

let paths=0;
for(const field of airports) {
  if(field.code==='GMP'||field.code==='ICN')continue;
  const coll=new ChunkCollider();
  const model=buildAirport(T,new T.Scene(),coll,field,{now:()=>1800000000000});
  try {
    for(const t of field.terminals)for(const sign of [-1,1])
      for(const offset of [2.36,2.38,2.4,2.45,2.5,2.52,2.6,2.7,2.8,2.95]) {
        approach(field,t,sign*offset,coll,model.boarding);
        paths++;
      }
  } finally {
    model.dispose();
  }
}
assert.ok(paths>=280);
console.log('[PASS]',paths,'regional entrance paths require screening and allow onward travel');
