import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';
import {make,mid,bayPts,BAY_L,AISLE} from '../public/props/terminal-bays.js';
import {TERMINAL_BAYS} from '../public/props/terminal-bays-data.js';

const axis=[269.7,-81.4],bridge={low:28.45,h:34.68};
const [c,s]=axis.map(v=>v/Math.hypot(...axis));
const local=(x,z)=>[c*(x-145675)+s*(z-187347),c*(z-187347)-s*(x-145675)];
// Removing the generic shop makes the entire mapped coach station available
// to the platform generator. Exercise both islands and each reversing aisle.
const row=TERMINAL_BAYS.find(r=>r[0]==='dongdaegu-terminal');
const [x,z]=mid(row[1]);
const deck=make({}).bays({tx:Math.floor(x/500),tz:Math.floor(z/500),
  bAt:()=>[],rd:()=>false,H:()=>0,X:[row]});
const coaches=deck.bays[row[0]];
assert.equal(coaches.length,43);
assert.equal(new Set(coaches.map(b=>b.pi)).size,2);
const clear=[];
for(const b of coaches){
  for(const p of bayPts(b.x,b.z,b.ex,b.ez,b.nx,b.nz))clear.push(local(...p));
  for(const t of [.25,.5,.75,1]){
    const d=BAY_L/2+AISLE*t;
    clear.push(local(b.x+b.nx*d,b.z+b.nz*d));
  }
}
for(const {x,z,s:[u,,v],yaw} of deck.boxes){
  const a=Math.cos(yaw),d=Math.sin(yaw);
  for(const i of [-.5,.5])for(const j of [-.5,.5]){
    clear.push(local(x+i*u*a+j*v*d,z+j*v*a-i*u*d));
  }
}

await checkHighrise({
  id:'daegu-transfer-store',x:145675,z:187347,dem:55.22,top:57.89,axis,bridge,
  neighbours:['daegu-transfer-famille'],
  replaced:[[145690,187359],[145840,187242]],
  inspect(m){
    assert.equal(m.coll[0].pts.length,40);
    assert.equal(m.coll[0].low,12.18);
    assert.equal(m.coll.find(p=>p.low===bridge.low).pts.length,16);
    assert.equal(m.coll.filter(p=>p.low===-7&&p.h===bridge.low).length,5);
  },
  walk(blocked){
    for(const [a,d] of clear)assert.ok(!blocked(a,d,1.4),'coach deck obstruction at '+[a,d]);
    for(let a=129;a<160;a++){
      for(const h of [1,6,11,20,27])assert.ok(!blocked(a,-43,h),'traffic under link');
      assert.ok(blocked(a,-43,30),'link');
    }
    assert.ok(blocked(-96,42,2)&&!blocked(-96,60,1),'west lobby');
    assert.ok(blocked(-57,48,1)&&!blocked(-57,53,1),'set back entry');
    assert.ok(blocked(82,21,13)&&!blocked(82,21,7),'terminal clearance');
    assert.ok(blocked(36,10,1)&&!blocked(36,6,1),'column');
    assert.ok(blocked(-84,23,57)&&!blocked(-84,23,58),'crown');
    assert.ok(blocked(16,-29,49)&&!blocked(16,-29,54),'north garden elephant');
    assert.ok(blocked(-58,-33,51)&&blocked(-17,-33,51),'timber lattice');
    assert.ok(!blocked(-40,-33,48)&&blocked(-40,-33,50),'pass under garden footbridge');
    assert.ok(blocked(83,-1,47)&&!blocked(83,-1,52),'east roof light');
    for(let u=0;u<=20;u++){
      const a=266+u*1.6,d=-60.3-u*.22;
      assert.ok(blocked(a,d,31),'shared landing '+u);
    }
  },
  visit({raycast}){
    const roof=(x,z)=>65-raycast(x,z,65);
    assert.ok(Math.abs(roof(-94,22)-57.89)<.01);
    assert.ok(Math.abs(roof(-20,31)-53.9)<.01);
    assert.ok(Math.abs(roof(148,-43)-bridge.h)<.03);
    assert.ok(Math.abs(roof(14.11,-28.76)-52.97)<.04,'inlaid shell');
    assert.ok(Math.abs(roof(-40,-33.17)-49.85)<.04,'timber walk');
    assert.ok(roof(-51,-24)>46.72&&roof(-51,-24)<46.86,'terrace');
    assert.ok(Math.abs(roof(83.35,-1.2)-50.79)<.04,'arched light well');
    assert.ok(Math.abs(raycast(148,-43,0,[0,1,0])-bridge.low)<.03);
    for(const {x,z} of coaches){
      const h=raycast(...local(x,z),0,[0,1,0]);
      assert.ok(h>9&&h<13,'bus headroom '+h);
    }
    const edge=h=>71-raycast(-96,71,h,[0,0,-1]);
    assert.ok(edge(45)>edge(34)+2.5,'deep upper reveal');
    assert.ok(edge(23)>edge(9)+.82,'glass set behind stone');
  },
});

await checkHighrise({
  id:'daegu-transfer-famille',x:146060,z:187151,dem:56.01,top:40.44,axis:[214,-100],
  neighbours:['daegu-transfer-store'],replaced:[[146064,187145]],
  inspect(m){
    assert.equal(m.coll[0].pts.length,20);
    const gallery=m.coll.find(p=>p.pts.length===8&&p.low===27.66);
    assert.ok(gallery);
    assert.equal(+(56.01+gallery.low-55.22).toFixed(2),bridge.low);
    assert.equal(+(56.01+gallery.h-55.22).toFixed(2),bridge.h);
  },
  walk(blocked){
    assert.ok(blocked(-9,22,1)&&!blocked(-9,24,1),'annex entrance');
    assert.ok(blocked(94,12,10)&&!blocked(94,12,13),'roof car park');
    assert.ok(blocked(-138,-7,28)&&!blocked(-138,-7,24),'moving walk');
    assert.ok(blocked(-99,17,40)&&!blocked(-99,17,41),'top floor');
    for(let x=-167;x<=-123;x++)assert.ok(blocked(x,-6.8,31),'west link '+x);
  },
  visit({raycast}){
    const roof=(a,d)=>49-raycast(a,d,49);
    assert.ok(Math.abs(roof(75,5)-11.56)<.04);
    assert.ok(Math.abs(roof(-138,-7)-33.89)<.04);
    assert.ok(Math.abs(roof(-85,14)-40.28)<.04);
    assert.ok(roof(-85,14)>roof(-37,7)&&roof(-37,7)>roof(8,5),'three setbacks');
    for(const d of [-18.78,-2.8])for(let i=0;i<25;i++){
      const x=34.53+i*3.03,z=d+5.29;
      assert.ok(Math.abs(raycast(x,z,14)-1.18)<.04,'charger '+[x,z]);
    }
    assert.ok(Math.abs(raycast(-138,-7,15,[0,1,0])+15-27.66)<.04);
  },
});
console.log('[PASS] Dongdaegu shop, two levels of clearance, coach platforms and sixth floor moving walk');
