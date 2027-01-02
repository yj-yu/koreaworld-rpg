// node tests/pc-shop-lights.mjs --sanitize
// Optional --pack <Unreal/Visits> --frames <survey-live directory>.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {sample} from '../src/night-windows-lit.js';
import {litFronts,shutShare} from '../src/shop-spill.js';

const {values:{sanitize,pack,frames}}=parseArgs({options:{
  sanitize:{type:'boolean'},pack:{type:'string'},frames:{type:'string'},
}});
assert.equal(!!pack,!!frames);
const temp=mkdtempSync(join(tmpdir(),'koop-shop-lights-')), reader=join(temp,'test');
function compile() {
  const source=`
#include "KoopShopLight.h"
#include <chrono>
#include <iostream>
#include <iomanip>
using namespace KoopShop;
using U32=std::uint32_t;
template<class T> T Read()
{
    T A{};
    if(!std::cin.read(reinterpret_cast<char*>(&A),sizeof(A))) std::exit(2);
    return A;
}
int main()
{
    std::cout<<std::setprecision(17);
    Fronts Panels;
    const U32 Sections=Read<U32>();
    for(U32 I=0;I<Sections;++I)
    {
        const auto Bytes=Read<U32>();
        if(Bytes>32*1024*1024) return 3;
        std::vector<std::uint8_t> Data(Bytes);
        if(!std::cin.read(reinterpret_cast<char*>(Data.data()),Bytes)) return 4;
        KoopGeometry::View Geometry;
        if(!Geometry.Open(Data.data(),Data.size())) return 5;
        Panels.Read(Geometry);
    }
    std::cout<<Panels.Size()<<" "<<sizeof(Row)<<" ";
    const U32 Views=Read<U32>(),Repeats=Read<U32>();
    Plan Live;
    for(U32 I=0;I<Views;++I)
    {
        const auto P=Read<std::array<float,11>>();
        const auto Before=std::chrono::steady_clock::now();
        int Used=0;
        std::array<Emitter,Limit> Batch{};
        for(U32 K=0;K<Repeats;++K)
        {
            Live.Begin(P[0],P[1],P[2],P[3],P[4],P[5],P[6],int(P[7]));
            if(P[10]>0) Live.Gather(Panels,P[8],P[9]);
            if(P[10]>1) Live.Gather(Panels,P[8],P[9]);
            Used=Live.Present([&](int Slot,Emitter E){Batch.at(Slot)=E;});
        }
        const double Time=std::chrono::duration<double,std::micro>(std::chrono::steady_clock::now()-Before).count();
        std::cout<<Time/Repeats<<" "<<Used<<" ";
        for(int J=0;J<Used;++J)
        {
            const auto& E=Batch[J];
            for(float V:{E.X,E.Y,E.Z,E.NX,E.NY,E.Power,E.Tint,E.Range}) std::cout<<V+0.f<<" ";
        }
    }
}`;
  const includes=fileURLToPath(new URL('../apps/unreal/Source/KOOPWorld/Public',import.meta.url));
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O2','-Wall','-Wextra','-Werror','-I',includes,
    ...sanitize?['-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:[],
    '-x','c++','-','-o',reader],{input:source,stdio:['pipe','inherit','inherit']});
}

const word=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b;};
const floats=values=>Buffer.from(new Float32Array(values).buffer);
function run(parts,cameras,repeat=1) {
  const data=[word(parts.length),...parts.flatMap(b=>[word(b.length),b]),word(cameras.length),word(repeat)];
  for(const {eye=[400,0,180],dir=[-1,0],night=1,rate=.92,budget=8,offset=[0,0],visits=1} of cameras)
    data.push(floats([...eye,...dir,night,rate,budget,...offset,visits]));
  const out=execFileSync(reader,{input:Buffer.concat(data)}).toString().trim().split(/\s+/).map(Number);
  const [rows,stride]=out;
  let i=2;
  const views=cameras.map(cam=>{
    const us=out[i++],n=out[i++];
    assert.ok(Number.isFinite(us) && n>=0 && n<=Math.max(0,Math.min(8,cam.budget??8)));
    const lights=[];
    for(let j=0;j<n;j++) {
      const [x,y,z,nx,ny,power,tint,range]=out.slice(i,i+8); i+=8;
      assert.ok([x,y,z,nx,ny,power,tint,range].every(Number.isFinite));
      assert.ok(power>0 && power<=1 && tint>=0 && tint<1 && range>=180 && range<=1040);
      assert.ok(Math.abs(nx*nx+ny*ny-1)<1e-5);
      const [a,b,c]=cam.eye??[400,0,180];
      assert.ok((a-x)*nx+(b-y)*ny>0 && Math.hypot(a-x,b-y,c-z)<2400);
      assert.ok(!lights.some(p=>Math.hypot(x-p.x,y-p.y,z-p.z)<5 && nx*p.nx+ny*p.ny>.99));
      lights.push({x,y,z,nx,ny,power,tint,range});
    }
    return {lights,us};
  });
  assert.equal(i,out.length);
  return {views,rows,stride};
}

function quad({x=0,y=0,height=420,width=450,dir=1,block=1,trade=238,
  u=0,bays=1,flip=false,floor=0,broken=false}={}) {
  const end=width*bays*.5;
  const vertex=(i,top)=>floats([x,y+(i?end:-end)*(flip?-1:1),top*height,dir,0,0,
    i?u+bays:u,floor+top,block,trade+2,1,1,1,1]);
  return Buffer.concat([Buffer.from('KWM1'),word(4),word(6),word(14),
    vertex(0,0),vertex(1,0),vertex(1,1),vertex(0,1),
    ...[0,flip?2:1,flip?1:2,0,flip?3:2,broken?0:flip?2:3].map(word)]);
}

function basics() {
  const cases=[{},{night:0},{visits:0},{night:.24},{budget:0},{eye:[-200,0,180]},
    {eye:[2426,0,180]},{eye:[2000,0,180]},{visits:2},{rate:0},{},
    {eye:[-99600,100000,180],offset:[-100000,100000]}];
  const a=run([quad()],cases).views.map(r=>r.lights);
  assert.deepEqual(a.map(r=>r.length),[1,0,0,0,0,0,0,1,1,1,1,1]);
  assert.deepEqual(a[0],a[10]);assert.deepEqual(a[0],a[8]);assert.deepEqual(a[0],a[9]);
  assert.deepEqual(a[0][0],{x:25,y:0,z:180,nx:1,ny:0,power:1,tint:sample(0,0,31),range:1040});
  assert.deepEqual(a[11][0],{...a[0][0],x:-99975,y:100000});
  assert.ok(a[7][0].power<a[0][0].power);
  const invalid=[{block:0},{block:65},{trade:256},{u:1.2},{floor:1},{height:135},{width:10},
    {dir:0},{bays:300},{broken:true}].map(quad);
  assert.equal(run(invalid,[{}]).rows,0);
  const barrier=run([quad(),quad({x:600,dir:-1,trade:0})],[{rate:0},{eye:[700,0,180],rate:0}]);
  assert.equal(barrier.views[0].lights[0].range,575);
  assert.equal(barrier.views[1].lights.length,0);
  // Budget changes retain a soft transition at the first unselected light.
  const busy=run([quad({bays:22,width:345})],[{budget:30},{budget:4},{budget:0},{budget:8}]);
  assert.deepEqual(busy.views.map(v=>v.lights.length),[8,4,0,8]);
  assert.deepEqual(busy.views[0].lights,busy.views[3].lights);
}

// Compare both windings and both halves of the original room tags against
// shop-spill.js, including a cut that starts on an odd bay and a closed shop.
function reference() {
  const presets=[{rate:.5,night:.6},{rate:.75},{rate:.92},{rate:0},{night:.24}];
  for(const flip of [false,true]) for(const width of [315,455]) {
    const sources=Array.from({length:32},(_,seed)=>({
      block:seed*2+1+(seed&1),x:seed*6000,u:seed+1,trade:seed%4===0?14:seed%4===1?224:0,
      bays:5,flip,width,
    }));
    const cameras=sources.flatMap(f=>presets.map(p=>({...p,eye:[f.x+1150,0,180]})));
    const native=run(sources.map(quad),cameras);
    assert.equal(native.rows,sources.length);
    for(let i=0;i<cameras.length;i++) {
      const seed=Math.floor(i/presets.length),f=sources[seed];
      const {rate,night=1}=cameras[i];
      const d=Math.min(1,Math.max(0,(night-.2)/.72)),dusk=d*d*(3-2*d);
      let open=0;
      for(let j=0;j<f.bays;j++) {
        const bay=f.u+(flip?f.bays-1-j:j);
        if(((f.trade>>(4*(bay&1)))&15)===14) open|=1<<j;
      }
      const face={x:0,z:0,y:0,nx:0,nz:-1,h:f.bays*width/200,n:f.bays,
        seed,open,dir:flip?-1:1,bay:f.u+(flip?f.bays-1:0)};
      const expected=litFronts([face],1,night<=.24?-1:rate*(.26+.74*dusk*dusk),
        night>.85?shutShare(rate):.05).map(r=>r[0]*100).sort((a,b)=>a-b);
      const actual=native.views[i].lights.map(p=>p.y).sort((a,b)=>a-b);
      assert.ok(actual.length===expected.length && expected.every((y,j)=>Math.abs(actual[j]-y)<.001),
        JSON.stringify({flip,seed,width,rate,night,actual,expected}));
    }
  }
}

function checked(path,hash) {
  const b=readFileSync(path);
  assert.equal(createHash('sha256').update(b).digest('hex'),hash);
  return b;
}
function survey() {
  const places=JSON.parse(readFileSync(join(pack,'Index.json'))).places;
  const views=JSON.parse(readFileSync(join(frames,'Index.json'))).views;
  let fronts=0,lit=0,bytes=0,highest=0;
  for(const v of views) {
    assert.equal(v.period,'night');
    const scene=places.find(p=>p.key===v.place);
    assert.deepEqual(scene.tile,v.tile);
    const raw=checked(join(frames,v.layers),v.layerHash);
    assert.equal(raw.toString('ascii',0,4),'KXL1');
    const base=raw.subarray(16,16+raw.readUInt32LE(4));
    assert.equal(base.toString('ascii',0,4),'KWF4');
    assert.deepEqual([base.readInt32LE(12),base.readInt32LE(16)],v.tile);
    const eye=[48,52,56].map(i=>base.readFloatLE(i)),dir=[60,64].map(i=>base.readFloatLE(i));
    let rate;
    for(let i=16+base.length;i<raw.length;i+=8+raw.readUInt32LE(i+4))
      if(raw.toString('ascii',i,i+4)==='WIN1') rate=raw.readFloatLE(i+20);
    assert.ok(rate>=0 && rate<=1);
    const b=checked(join(pack,'Regions',v.tile.join('_')+'.kwr'),scene.geometry);
    assert.equal(b.toString('ascii',0,4),'KWR1');
    const buffers=[];
    for(let i=16;i<b.length;) {
      const end=i+8+b.readUInt32LE(i+4);
      if(b.readUInt32LE(i)===5) buffers.push(b.subarray(i+8,end));
      i=end;
    }
    const view={eye,dir,rate};
    const {rows,stride,views:[on,off,day,again]}=run(buffers,[view,{...view,budget:0},
      {...view,night:0},view],sanitize?10:500);
    assert.equal(off.lights.length+day.lights.length,0);
    assert.deepEqual(on.lights,again.lights);
    fronts+=rows;lit+=on.lights.length;bytes=Math.max(bytes,rows*stride);highest=Math.max(highest,again.us);
    console.log(v.place,rows,'panels,',on.lights.length,'sources,',again.us.toFixed(2),'us');
  }
  assert.ok(fronts>0 && lit>0);
  console.log(views.length,'night views,',fronts,'panels,',lit,'sources, peak',bytes,
    'row bytes, highest mean',highest.toFixed(2),'us per selection');
}
try {
  compile();
  basics();
  reference();
  if(pack) survey();
  console.log('[PASS] UE shop windows, source schedule, clipping, fades, tile shifts and budgets');
} finally {
  rmSync(temp,{recursive:true,force:true});
}
