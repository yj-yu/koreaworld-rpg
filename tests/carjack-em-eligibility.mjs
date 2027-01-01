import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as core from '../public/carjack/em-base-core.js';

// Execute the actual 119 tick without starting the 3D engine.
const src=readFileSync('public/carjack/carjack.js','utf8');
const tick=src.match(/^  function stepEm\(dt\) \{[\s\S]*?^  \}/m)[0]
  .replaceAll('import.meta.url',"'file:///carjack.js'");
const nearest=src.match(/^  const nearestOf = .+$/m)[0];
const select=src.match(/^  const emBase = .+$/m)[0];
const gangwon=JSON.parse(readFileSync('public/data/bases/gangwon.json'));
const [,x,z]=gangwon.fire.find(([n])=>n==='태백소방서');
const noop=()=>{};
function fixture(x,z,id='ambulance') {
  const calls=[],fleet={currentId:id,siren:on=>calls.push(['siren',on])};
  const state={
    C:{pos:{x:x-140,y:0,z},speed:0}, st:{mode:'drive'}, duty:{}, taxi:null,
    em:null,emT:0,emPickP:true,emPick:core,EM:null,emRetryAt:0,emBlink:0,hospitalMisses:0,
    calls,random:()=>0,abs:Math.abs,hypot:Math.hypot,sin:Math.sin,cos:Math.cos,PI:Math.PI,
    fl:()=>fleet,tr:()=>({dispatch:{nearest(kind,x,z,max){
      let best=null;
      for(const [name,bx,bz] of state.bases?.[kind]||[]) {
        const d=Math.hypot(x-bx,z-bz);
        if(d<=max && (!best||d<best.d)) best={name,x:bx,z:bz,d};
      }
      return best;
    }}}),
    toXZ:(lat,lon)=>[lon,lat],roadNear:()=>({x,z,dx:1,dz:0,w:8}),g:{surfaceAt:()=>0},
    rear:null,emLights:noop,emLine:noop,rearOpen:noop,fireFx:noop,pick:a=>a[0],
    toast:msg=>calls.push(['toast',msg]),setDest:(x,z,n)=>calls.push(['dest',n]),
    passenger:()=>{calls.push(['spawn']);return {position:{set:noop},rotation:{set:noop},userData:{release:noop}};},
    emEnd:msg=>{calls.push(['cancel',msg]);state.em=null;}
  };
  const step=runInNewContext([nearest,select,tick,'stepEm'].join('\n'),state);
  // The real car controller caps dt at .05 seconds.
  state.advance=(frames=1)=>{for(let i=0;i<frames;i++) step(.05);};
  return state;
}

const warning='🚑 근처에 병원 정보가 없습니다';
const rural=fixture(x,z);
rural.bases=gangwon;
assert.ok(gangwon.hospital.every(([,hx,hz])=>Math.hypot(hx-x,hz-z)>6016));
rural.advance();
if(rural.em) {
  rural.C.pos={x,y:0,z};
  rural.advance(40);
  assert.fail('unserviceable call reached pickup: '+JSON.stringify(rural.calls));
}
assert.deepEqual(rural.calls,[],'no impossible pickup, siren, patient or destination in the uncovered area');
assert.equal(rural.em,null);
assert.equal(rural.emT,2);
rural.advance(79);
assert.deepEqual(rural.calls,[],'no warning for two transient misses');
rural.advance();
assert.deepEqual(rural.calls,[['toast',warning]]);
rural.advance(1200);
assert.deepEqual(rural.calls,[['toast',warning]],'no repetition over a minute without service');
rural.st.mode='walk';
rural.advance(100);
assert.equal(rural.hospitalMisses,0);
assert.equal(rural.calls.length,1);

const [name,hx,hz]=gangwon.hospital[0];
const late=fixture(hx+500,hz);
late.advance();
assert.deepEqual(late.calls,[]);
late.bases=gangwon;
late.advance(39);
assert.equal(late.em,null);
late.advance();
assert.equal(late.em.kind,'amb');
assert.equal(late.hospitalMisses,0);
assert.equal(late.calls.filter(([k])=>k==='spawn').length,1);
late.C.pos={x:hx+500,y:0,z:hz};
late.advance(40);
assert.equal(late.em.onboard,true);
assert.equal(late.em.h.n,name);
assert.equal(late.em.limit,30+500/9);
assert.ok(Math.abs(late.em.hp-(100-2*.6))<1e-8);
assert.ok(!late.calls.some(([,msg])=>msg===warning));

const delayed=fixture(hx+500,hz);
delayed.advance(81);
assert.deepEqual(delayed.calls,[['toast',warning]]);
delayed.bases=gangwon;
delayed.advance(40);
assert.equal(delayed.em.kind,'amb','late data after a warning revives assignments');
assert.equal(delayed.hospitalMisses,0);

const edge=fixture(hx,hz+6000);
edge.bases={hospital:[[name,hx,hz]]};
edge.advance();
assert.ok(edge.em,'road lies within the inclusive limit, even when patient is on the outer pavement');
edge.C.pos={x:hx,y:0,z:hz+6000};
edge.advance(40);
assert.equal(edge.em.h.d,6000);
const listed=fixture(300,200);
listed.emPick=null;
listed.EM={hospitals:[['Listed',200,100]]};
listed.advance();
assert.equal(listed.em.kind,'amb','the local list still works during module loading');
assert.ok(!listed.calls.some(([,msg])=>msg===warning));
const fire=fixture(x,z,'firetruck');
fire.advance();
assert.equal(fire.em.kind,'fire');
assert.deepEqual(fire.calls[0],['siren',true]);
assert.ok(!fire.calls.some(([,msg])=>msg===warning));
for(const inactive of [{taxi:{}},{duty:null},{st:{mode:'walk'}},{C:{raceMode:true}},{roadNear:()=>null}]) {
  const other=Object.assign(fixture(x,z),inactive);
  other.advance(200);
  assert.deepEqual(other.calls,[]);
}
console.log('[PASS] Provincial ambulance availability, retry, pickup and fire dispatch');
