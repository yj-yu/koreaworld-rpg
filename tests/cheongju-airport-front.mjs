// node tests/cheongju-airport-front.mjs [detailed.json offline.json]
// The two public CJJ terminal parts share an axis. Walk the landmark kerb,
// use the existing crossing and get a pass through the real gate controller.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {approach} from './lib/landmark-walk.mjs';
import {checkCameras} from './lib/door-camera.mjs';
import {settleArrival,canLeave} from '../src/arrival.js';
import {decodeTerrainTile,encodeTerrainTile} from '../src/chunk-format.js';
import {airports,grade,local,pavementLevel,point} from '../public/airports/layout.js';
import {boarding,jetX,jetZ,elbow} from '../public/airports/boarding.js';
import {schedule,opens} from '../public/airports/service.js';
import {kioskX,kioskZ} from '../public/airports/kiosk.js';
import {sha256Hex,verifyGlbBuffer,parseGlbBuffer} from '../scripts/lib/glb-watermark.mjs';

const json=file=>JSON.parse(readFileSync(file,'utf8'));
const field=airports.find(a=>a.code==='CJJ'), [t]=field.terminals;
const {door,id,entry,core}=t;
const site=json('scripts/regional-landmarks/bespoke/'+id+'.json');
const {meta}=site, raw=readFileSync('public/'+meta.glb);
const reg=json('data/asset-watermark-registry.json').assets.find(e=>e.path===meta.glb);
assert.equal(id,'cheongju-airport-terminal');
assert.equal(core,64);
assert.equal(door,81);
assert.deepEqual(entry,point(t,door,41));
assert.ok(Math.abs(t.ry-meta.ry)<.00005);
assert.equal(reg.sha256,sha256Hex(raw));
assert.ok(verifyGlbBuffer(raw,{blind:true}).passed);
assert.ok(raw.length<=194636+500000&&reg.tris<=4144+6000);
const {json:model}=parseGlbBuffer(raw);
assert.equal(model.nodes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
const {detailWithin,standardCount,everyDevice}=model.nodes[0].extras;
assert.ok(everyDevice&&detailWithin>=220&&standardCount/3<=5100&&standardCount<reg.tris*3);
const mat=model.materials[0];
assert.ok(mat.emissiveTexture&&mat.pbrMetallicRoughness.metallicRoughnessTexture);

const tx=45,tz=93,n=105,x0=tx*1000-20,z0=tz*1000-20;
const app=await approach(id,x0,z0,n,n);
const {world,coll,load,walk,probe,citizen,ray,floor,lm}=app;
for(const k of ['coll','plat','walkSlope','viewColl','viewWalls'])
  assert.deepEqual(app.site[k],meta[k],'run register-bespoke.mjs');
const gates=[-41.95,-12.55,16.85], sleeves=Array.from({length:9},(_,k)=>-64+14.7*k);
const files=process.argv.slice(2);

// Exercise the same grade and decimetre round trip used before tile upload.
// Constant source grids are the two ungraded centre samples. Local QA can
// replace them with the surrounding site grids without shipping DEM data.
function graded(source) {
  const heights=new Float32Array(n*n).fill(typeof source==='number'?source:field.y);
  const cover=new Uint8Array(n*n);
  if(typeof source!=='number') {
    const capture=json(source);
    assert.equal(capture.id,id);
    for(const [x,z,y,c] of capture.points) {
      const i=(x-x0)/10, j=(z-z0)/10;
      if(i>=0&&i<n&&j>=0&&j<n) { heights[i+j*n]=y; cover[i+j*n]=c; }
    }
  }
  const bytes=encodeTerrainTile({tx,tz,n,heights,cover});
  const grid=decodeTerrainTile(grade(bytes,tx,tz,decodeTerrainTile,encodeTerrainTile));
  return Float32Array.from(grid.heights,h=>10*h);
}
const detailed=graded(files[0]||54.6), fallback=graded(files[1]||49.4);
for(const values of [fallback,detailed]) {
  const stats=load(values,field.y);
  for(const x of sleeves) {
    const [wx,wz]=world(x,67);
    assert.ok(coll.push({x:wx,z:wz},.35,field.y+.5),'missing column '+x);
    for(const low of [true,false]) {
      const distance=ray(x,1.7,65,0,0,1,low);
      assert.ok(distance>1.37&&distance<1.54,'blue sleeve '+distance);
    }
  }
  for(const x of [...gates,58.9,door]) {
    const [wx,wz]=world(x,x===door?41:65.25);
    const p=new Vector3(wx,0,wz);
    settleArrival(coll,p,floor);
    assert.ok(Math.hypot(p.x-wx,p.z-wz)<.01&&Math.abs(p.y-field.y)<.11&&canLeave(coll,p,floor));
  }
  for(const run of [false,true]) {
    const trip=(a,b)=>{walk(a,b,run,run?20:30);walk(b,a,run,run?20:30);};
    for(const x of gates) {
      trip([x,70.44,null],[x,63.89,.078]);
      for(const k of [-1.17,0,1.17]) {
        citizen(x+k,63.9);
        for(const low of [true,false]) {
          probe(x+k,63.89,low);
          const u=ray(x+k,1.77,64,0,0,-1,low);
          assert.ok(u>.62&&u<.85,'missing door '+[x,k,u]);
        }
      }
    }
    trip([-62,65.25,.078],[59,65.25,.078]);
    trip([59,65.25,.078],[59,43.74,.078]);
    trip([59,43.74,.078],[door,43.74,.078]);
    trip([door,43.74,.078],[door,24,null]);
    // The previous hall collider still extended to 64 where only a walk
    // stands. Both directions must be free at the turn and the crossing.
    trip([57.36,62.43,.078],[57.36,42.93,.078]);
  }
  for(const low of [false,true]) {
    for(let x=-65;x<=60;x+=2.5)probe(x,65.2,low);
    for(let z=43;z<=65;z+=2)probe(59,z,low);
    for(let x=59;x<84;x+=2)probe(x,43.6,low);
    for(let z=20;z<=41.31;z+=.5) {
      assert.equal(pavementLevel(...point(t,door,z)),field.y);
      for(const x of [door-2,door,door+2])
        assert.equal(ray(x,3,z,0,-1,0,low),Infinity,'landmark over crossing at '+[x,z]);
    }
    for(const x of [-40.5,25.6]) {
      const up=ray(x,1,72,0,1,0,low);
      assert.ok(up>4.34&&up<4.46);
    }
  }
  assert.ok(stats.gap<.032&&stats.peak<.201&&stats.clear>3.98);
  console.log(id,values===fallback?'fallback':'detailed',stats);
}

// Only the outboard entry starts check-in. Keep both the lateral turn
// and the stairs clear of the facade, also when carrying a boarding pass.
function passage(side) {
  const noop=()=>{},stand={t,d:door+jetX,extend:noop,status:noop};
  const slot=schedule(field,t,1800000000000),time={now:()=>1000*(slot.start+opens+2)};
  const gate=boarding(field,[stand],()=>true,noop,time);
  const [x,z]=point(t,door,24);
  const p=new Vector3(x,field.y,z),st={pos:p,mode:'walk',onGround:true};
  const at=()=>local(t,p.x,p.z);
  const step=(dx,dz)=>{
    const ox=p.x,oz=p.z;
    p.x+=dx*t.u-dz*t.v;p.z+=dx*t.v+dz*t.u;
    const y=gate.walk(p,ox,oz,st,noop,.1);
    if(y!=null)p.y=y;
    assert.ok(!coll.push(p.clone(),.35,p.y+.5),'hall overlaps boarding at '+at());
    gate.update(p);
  };
  const go=(u,v)=>{
    const [a,b]=at(), n=Math.ceil(Math.hypot(a-u,b-v)/.32);
    for(let i=0;i<n;i++)step((u-a)/n,(v-b)/n);
    assert.ok(Math.hypot(at()[0]-u,at()[1]-v)<.04,'blocked CJJ '+[u,v,...at()]);
  };
  const pause=n=>{for(let i=0;i<n;i++)step(0,0);};
  for(const u of gates) {
    [p.x,p.z]=world(u,64);
    step(0,0);assert.equal(gate.stand,undefined);
  }
  p.set(x,field.y,z);
  go(door,kioskZ+.86);
  assert.equal(gate.indoor()?.where.code,'CJJ');
  go(door+side*kioskX,kioskZ+.86);
  pause(9);
  const pass=stand.indicators.pass;
  assert.ok(pass?.label&&pass.number===slot.number);
  go(door,kioskZ+.86);
  go(door,13.19);
  assert.equal(gate.screened,false);
  pause(15);
  assert.ok(gate.screened);
  go(door,-18.2);
  assert.equal(gate.booking.number,pass.number);
  go(door,elbow);
  go(door+jetX,elbow);
  assert.ok(gate.cabin(st));
  assert.ok(jetZ<elbow);
  go(door,elbow);
  go(door,25.4);
  assert.ok(!gate.stand&&!gate.booking&&!st.hallEye);
  return pass.label;
}
const windowSeat=passage(-1),aisleSeat=passage(1);
assert.notEqual(windowSeat,aisleSeat);
console.log('CJJ check-in, security, bridge, cabin and walk back',windowSeat,aisleSeat);
lm.dispose();
await checkCameras({[id]:{
  doors:[...gates.map(x=>[x,63.31,0,1,.078]),[45,63.32,0,1,.078],
    ...[43.74,55,62].map(z=>[56.6,z,1,0,.078])],
  posts:[...sleeves.map(x=>[x,67,0,-1,.078]),
    ...[-40.5,25.6].map(x=>[x,82.4,0,-1,-.28])],
  distance:2.2,
}});
