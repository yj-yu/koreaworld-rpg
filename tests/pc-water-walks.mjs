// PC-only visual dressing. Compare the worker's original physical strip,
// both sides of a kilometre seam, and the encoded KWM road channels.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeChunk,encodeTerrainTile } from '../src/chunk-format.js';
import { decodeSurfaceTile,initTerrainOverview,sampleTri } from '../src/streamer.js';
import { buildingStreamer } from '../tools/pc/world/building-source.mjs';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { cutPaint,streetChannels } from '../tools/pc/world/road-surface.mjs';
import { manifest,openMap } from '../tools/pc/world/terrain.mjs';
import { places } from '../tools/pc/world/visits.mjs';
import { observeWater,waterSources } from '../tools/pc/world/water-sources.mjs';
import { waterWalks } from '../tools/pc/world/water-walks.mjs';

const f=a=>Float32Array.from(a);
const rect={x0:990,z0:80,x1:1010,z1:120};
const river={...rect,w:16,pts:[990,101,1010,101]};
const path={c:7,w:2.6,pts:[[997,101],[1003,101]]};
const bldg={...rect,pts:[990,80,1010,80,1010,120,990,120]};
const pond={...rect,o:[bldg],h:[]};
const strip={
  pos:f([998,10.065,99.7, 998,10.065,102.3, 1002,10.065,102.3, 1002,10.065,99.7]),
  norm:f([0,1,0,0,1,0,0,1,0,0,1,0]),
  uv:f([-.26,0,.26,0,.26,.8,-.26,.8]),
  detail:f([.052,.052,.052,.052]),col:new Float32Array(12).fill(.8),
  idx:Uint32Array.of(0,1,2,0,2,3)
};
const source={road:strip,roadSegs:[path],coll:[]};
const tile=(tx,height=10,cover=3)=>encodeTerrainTile({
  tx,tz:0,heights:new Float32Array(105**2).fill(height),cover:new Uint8Array(105**2).fill(cover)
});
const stream=observeWater(({waitForMap})=>({
  createKoreaStreamer:()=>({
    async buildTerrain(tx,tz,ww=[river],w=[],...args) {
      await waitForMap(null,()=>[{ww,w}]);
      await waitForMap(null,()=>[{ww:[river],w:[pond]}]);
      return tile(tx,...args);
    }
  })
}),{waitForMap:async(_,read)=>read()})();
const [west,east,lake,dry,low,tiny]=await Promise.all([
  stream.buildTerrain(0,0),stream.buildTerrain(1,0),stream.buildTerrain(1,0,[river],[pond]),
  stream.buildTerrain(1,0,[river],[],10,1),stream.buildTerrain(1,0,[river],[],3.8),
  stream.buildTerrain(1,0,[{...river,w:13}])
]);
assert.equal(waterSources(tiny),undefined);
assert.equal(waterSources(west).polygons.length,0);
assert.equal(waterSources(lake).polygons.length,1);
const job={lod:'near',demBuf:west,extraDemBufs:[east]};
const visual=(args,changes,local=strip.pos.slice(),stats)=>
  waterWalks({...job,...args},{...source,...changes},stats)?.(strip,local)??strip;
const stats={},whole=visual({},null,undefined,stats);
assert.equal(stats.tops,2);
assert.equal(stats.edges,2);
assert.equal(stats.straps,2);
assert.equal(stats.sideLength,8);
// Negative cases must return the original array owner, even when the
// blocking geometry is in a different chunk.
for(const other of [undefined,lake,dry,low,tiny,tile(1)]) {
  assert.equal(visual({extraDemBufs:other?[other]:[]}),strip);
}
// A rejected corner on one bank cannot leave a diagonal half-panel.
const corner=await stream.buildTerrain(0,0,[river],[{...rect,
  o:[{pts:[997.8,102.1,998.2,102.1,998.2,102.5,997.8,102.5]}],h:[]}]);
assert.equal(visual({demBuf:corner}),strip);
assert.equal(visual({lod:'mid'}),strip);
for(const flags of [{c:4},{w:4},{bridge:true},{ys:[10,10]},{f:1}])
  assert.equal(visual({},{roadSegs:[{...path,...flags}]}),strip);
assert.equal(visual({},{coll:[bldg]}),strip);
for(const flags of [{c:4,w:9,flags:0},{c:7,w:2.6,flags:1}]) {
  const near=encodeChunk(2,0,[],[{...flags,pts:[997,101,1003,101]}]);
  assert.equal(visual({nbBufs:[near]}),strip);
}
const near=encodeChunk(2,0,[{...bldg,h:9,k:3,flags:0}],[]);
assert.equal(visual({nbBufs:[near]}),strip);
const again=visual({demBuf:east,extraDemBufs:[west]},null,strip.pos.map((v,i)=>i%3?v:v-1000));
assert.deepEqual(whole.idx,again.idx);
for(const key of ['uv','detail','norm','col']) assert.deepEqual(whole[key],again[key]);
for(let i=0;i<whole.pos.length;i++)
  assert(Math.abs(whole.pos[i]-again.pos[i]-(i%3?0:1000))<.0001);

const sampled=new Set(),summary={chunks:0,sections:0,tops:0,edges:0,straps:0,triangles:0,bytes:0,rim:0};
function verify(part,picture,local,job,anchor,stats) {
  const surfaces=new Map();
  for(const bytes of [job.demBuf,...job.extraDemBufs??[]]) {
    const g=decodeSurfaceTile(bytes);
    surfaces.set(g.tx+','+g.tz,g);
  }
  const height=(x,z)=>{
    const g=surfaces.get(Math.floor(x/1000)+','+Math.floor(z/1000));
    const {heights,n,cell,x0,z0,cover}=g;
    assert.equal(cover[Math.round((x-x0)/cell)+Math.round((z-z0)/cell)*n],3);
    return sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
  };
  const {pos:p,idx,detail:d,norm,uv}=picture;
  const pack=streetChannels(picture,true,p.slice());
  assert.equal(d.length*3,p.length);
  assert.equal(d.length*3,norm.length);
  assert.equal(d.length*2,uv.length);
  const first=part.detail.length;
  assert.deepEqual(p.slice(0,local.length),local);
  for(const key of ['col','detail','norm','uv'])
    assert.deepEqual(picture[key].subarray(0,part[key].length),part[key]);
  // Original edges across the width and along the length may carry a
  // change of finish. An internal diagonal never should.
  const seen=new Map();
  for(let i=0;i<part.idx.length;i+=3) {
    if(Math.abs(part.detail[part.idx[i]]-.052)>.00001) continue;
    const wet=d[idx[i]]===-16;
    for(let j=0;j<3;j++) {
      const a=part.idx[i+j],b=part.idx[i+(j+1)%3],u=part.uv;
      if(Math.abs(u[2*a]-u[2*b])<=.001 || Math.abs(u[2*a+1]-u[2*b+1])<=.001) continue;
      const key=a<b?a+','+b:b+','+a;
      if(seen.has(key)) assert.equal(wet,seen.get(key));
      seen.set(key,wet);
    }
  }
  let tops=0,sides=0,iron=0;
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    if(i<part.idx.length && a<first) {
      for(let j=i;j<i+3;j++) assert.equal(idx[j],part.idx[j]);
      continue;
    }
    assert.equal(d[a],d[b]);
    assert.equal(d[a],d[c]);
    for(const j of [a,b,c]) {
      assert(j>=first && j<d.length);
      assert.equal(pack.tags[2*j],d[j]);
      assert.equal(pack.uv[2*j],uv[2*j]);
      assert.equal(pack.uv[2*j+1],uv[2*j+1]);
      const rgb=d[j]===-18?[.2,.21,.22]:[.59,.47,.35];
      for(let k=0;k<3;k++) assert(Math.abs(pack.color[j*4+k]-rgb[k]**2.2)<1e-6);
    }
    if(i<part.idx.length) {
      tops++;
      assert.equal(d[a],-16);
      for(let j=i;j<i+3;j++) {
        const next=idx[j],source=part.idx[j];
        for(let k=0;k<3;k++) {
          assert.equal(p[next*3+k],local[source*3+k]);
          assert.equal(norm[next*3+k],part.norm[source*3+k]);
        }
        for(let k=0;k<2;k++) assert.equal(uv[next*2+k],part.uv[source*2+k]);
      }
    } else {
      if(d[a]===-17) sides++;
      else {assert.equal(d[a],-18);iron++;}
      const sub=(v,k)=>p[v*3+k]-p[a*3+k];
      const x=sub(b,0),y=sub(b,1),z=sub(b,2),u=sub(c,0),v=sub(c,1),w=sub(c,2);
      const facing=(y*w-z*v)*norm[a*3]+(z*u-x*w)*norm[a*3+1]+(x*v-y*u)*norm[a*3+2];
      assert(facing>1e-8);
    }
  }
  assert.equal(tops,stats.tops);
  assert(sides>=stats.edges*2);
  assert.equal(iron,stats.straps*10);
  for(let i=first;i<d.length;i++) {
    if(d[i]!==-17) continue;
    const j=3*i;
    for(let q=0;q<4;q++) assert.equal(d[i+q],-17);
    assert.equal(uv[2*i],0);
    assert.equal(uv[2*i+2],0);
    for(let k=0;k<=12;k++) {
      const a=k/12,b=1-a;
      const x=p[j]*b+p[j+3]*a+anchor[0],z=p[j+2]*b+p[j+5]*a+anchor[2],h=height(x,z);
      const top=p[j+1]*b+p[j+4]*a-h,bottom=p[j+10]*b+p[j+7]*a-h;
      assert(top>.009 && top<.211);
      assert(bottom<-.004 && bottom>-.006);
      summary.rim++;
    }
    i+=3;
  }
}

const country=process.argv.includes('--country'),pack=process.env.KOOP_MAP_PACK;
const original=await openMap();
let baseline;
try {
  const g=await original.cell(395,384);
  assert.equal(waterSources(g.demBuf),undefined);
  baseline=g.demBuf.slice(0);
} finally {original.restore();}
const map=await openMap(pack,buildingStreamer);
try {
  const file=new URL('../public/'+manifest.terrain.overview,import.meta.url);
  initTerrainOverview(manifest.grid,Uint8Array.from(readFileSync(file)).buffer);
  const send=await localWorker(manifest);
  for(const {key,site:{tile:[tx,tz]}} of places) {
    if(!country && !['gyeongbuk','gwangju','sejong','jeju'].includes(key)) continue;
    const anchor=[tx*1000,0,tz*1000];
    await map.prepare(tx,tz);
    for(const x of [tx*2,tx*2+1]) for(const z of [tz*2,tz*2+1]) {
      const g=await map.cell(x,z,'near'),job={id:1,...g},chunk=await send(job,'built');
      summary.chunks++;
      const centre=x===395 && z===384;
      if(centre) assert.deepEqual(g.demBuf,baseline);
      const stats={},dress=waterWalks(job,chunk,stats);
      if(!dress) continue;
      const part=cutPaint(chunk.road),local=part.pos.map((v,i)=>v-anchor[i%3]);
      const original=part.idx.slice(),pic=dress(part,local);
      if(part===pic) continue;
      assert.deepEqual(part.idx,original);
      verify(part,pic,local,job,anchor,stats);
      if(centre && pack==='peninsula') {
        // The real worn strip crossing the visible channel in Gyeongju.
        for(const i of [869,853,846,3712,3695,3681]) assert.equal(pic.detail[pic.idx[i*3]],-16);
        const alt=waterWalks(job,chunk)(part,local);
        for(const k of ['idx','pos','detail','col','norm','uv']) assert.deepEqual(pic[k],alt[k]);
      }
      summary.sections++;
      for(const k of ['tops','edges','straps','triangles']) summary[k]+=stats[k];
      summary.bytes+=stats.vertices*56+stats.triangles*12;
      sampled.add(key);
    }
  }
  map.survey?.check();
} finally {map.restore();}
if(pack==='peninsula') {
  assert.deepEqual([...sampled].sort(),['gwangju','gyeongbuk','jeju']);
  assert(summary.tops>500 && summary.straps>450 && summary.rim>7000);
} else if(!pack) assert.equal(summary.tops,0);
assert.equal(summary.chunks,(country?17:4)*4);
console.log('Road fittings checked',summary);

