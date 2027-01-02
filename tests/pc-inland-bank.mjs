// Use the original terrain triangles. --shader also runs the actual
// editor's inland mask, stone relief and decking under Clang, with a
// controlled pixel footprint. DXC and UE remain separate.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildTerrainTileMesh,decodeSurfaceTile} from '../src/streamer.js';
import {shoreChannels} from '../tools/pc/surface.mjs';
import {manifest,openMap} from '../tools/pc/world/terrain.mjs';
import {places} from '../tools/pc/world/visits.mjs';
import {seaTone} from '../public/nature/sea.js';

const shader=process.argv.includes('--shader'),country=process.argv.includes('--country');
const source=readFileSync(new URL('../apps/unreal/Source/KOOPWorldEditor/KoopMaterials.h',import.meta.url),'utf8');
function block(key) {
  const raw=source.split('const FString '+key+' = TEXT(')[1].split('");')[0]+'"';
  return [...raw.matchAll(/"(?:[^"\\]|\\.)*"/g)].map(m=>JSON.parse(m[0])).join('').replaceAll('[branch] ','');
}
const inland=block('Inland'),shape=block('SoilDetail');
const bankSource=source.split('Custom(TEXT("Alluvial bank")')[1].split('BindSea(BankColor)')[0];
const transmission=[...bankSource.matchAll(/"(?:[^"\\]|\\.)*"/g)].map(m=>JSON.parse(m[0])).join('')
  .match(/float air=saturate[\s\S]*?float3 emerging=[^;]+;/)?.[0];
assert(transmission && bankSource.includes('ShoreFoam=ShoreFilm*foam;'));
assert(source.includes('SeaSpecular->Alpha.Connect(1,BankColor);'));
assert(source.includes('Breaker->Alpha.Connect(2,BankColor);'));
const deck=block('Paving').split('bool paving=')[0];
assert(deck.includes('float deckHeight=') && deck.includes('deckColour=lerp('));
assert.equal(source.split('TreeField + Inland +').length,3,'pigment and normal must use the same mask');
assert(!/\b(?:Texture2D|discard|clip)\b/.test(inland));
assert(!/\b(?:Pcm|Ribbon|RoadTag|water|sea|wet|offshore)\s*=(?!=)/.test(inland));

// These expressions have no texture reads, vertex displacement or engine
// callbacks. Supply only the vector operations and screen derivatives.
function compile(dir) {
  const path=join(dir,'bank');
  const program=`
#include <algorithm>
#include <cmath>
#include <cstdio>
using float3=float __attribute__((ext_vector_type(3)));
using float2=float __attribute__((ext_vector_type(2)));
using float4=float __attribute__((ext_vector_type(4)));
float2 vec2(float a,float b){return {a,b};}
float3 vec3(float x,float y,float z){return {x,y,z};}
float3 vec3(float2 a,float z){return {a.x,a.y,z};}
#define float2(...) vec2(__VA_ARGS__)
#define float3(...) vec3(__VA_ARGS__)
using std::abs;
float max(float x,float y){return std::max(x,y);}
float2 max(float2 a,float b){return {max(a.x,b),max(a.y,b)};}
float min(float x,float y){return std::min(x,y);}
float lerp(float a,float b,float f){return a+(b-a)*f;}
float3 lerp(float3 a,float3 b,float f){return a+(b-a)*f;}
float saturate(float x){return std::clamp(x,0.f,1.f);}
float step(float a,float x){return x>=a?1.f:0.f;}
float frac(float x){return x-std::floor(x);}
float smoothstep(float a,float b,float x){
  const float f=std::clamp((x-a)/(b-a),0.f,1.f);
  return f*f*(3.f-2.f*f);
}
float2 sin(float2 p){return {std::sin(p.x),std::sin(p.y)};}
float2 floor(float2 p){return {std::floor(p.x),std::floor(p.y)};}
float2 frac(float2 p){return p-floor(p);}
float3 frac(float3 p){return {p.x-std::floor(p.x),p.y-std::floor(p.y),p.z-std::floor(p.z)};}
float dot(float2 a,float2 b){return a.x*b.x+a.y*b.y;}
float dot(float3 a,float3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}
float length(float3 a){return std::sqrt(dot(a,a));}
float length(float2 a){return std::sqrt(dot(a,a));}
float rsqrt(float a){return 1.f/std::sqrt(a);}
float3 exp(float3 p){return {std::exp(p.x),std::exp(p.y),std::exp(p.z)};}
float3 lerp(float3 a,float3 b,float3 f){return a+(b-a)*f;}
float3 cross(float3 a,float3 b){return a.yzx*b.zxy-a.zxy*b.yzx;}
int main(){
  float f[15];
  while(std::fread(f,sizeof(float),15,stdin)==15){
    if(f[14]==-2){
      const float3 GroundEye={f[0],f[1],f[2]},SeaFade={f[3],f[4],f[5]};
      const float3 waterBody={f[6],f[7],f[8]},bottom={f[9],f[10],f[11]};
      const float depth=f[12];
      ${transmission}
      float light[]={emerging.x,emerging.y,emerging.z,reflectance,air,under};
      std::fwrite(light,sizeof(float),6,stdout);
      continue;
    }
    if(f[14]<0){
      const float2 RoadTag={f[0],0},Ribbon={.2f*f[1],.2f*f[2]};
      const float4 Control={0,0,0,.2f*f[3]};
      const float3 Tint={f[6],f[7],f[8]};
      const float mottling=f[9];
      #define fwidth(x) float2(f[4],f[5])
      ${deck}
      #undef fwidth
      float wood[]={deckColour.x,deckColour.y,deckColour.z,deckRough,deckHeight,float(waterWalk)};
      std::fwrite(wood,sizeof(float),6,stdout);
      continue;
    }
    const float2 groundUV={f[0],f[2]},RoadTag={f[3],f[4]},Ribbon={-2,f[5]};
    const float3 Pcm={-f[2]*100,f[0]*100,f[1]*100},Tint={f[6],f[7],f[8]};
    const float groundSlopeZ=f[9],pixel=f[12];
    const float2 Beach={0,f[13]};
    const float2 dxGround={pixel,0},dyGround={0,pixel};
    const float water=smoothstep(.004,.078,Tint.b-max(Tint.r,Tint.g));
    #define ddx(x) (100.f*f[10]*pixel)
    #define ddy(x) (100.f*f[11]*pixel)
    #define fwidth(x) f[14]
    ${shape.slice(shape.indexOf('float2 layerWind='),shape.indexOf('float2 grainUV='))}
    ${inland}
    float out[]={bankMix,bankWet,bankHerb,bankStone,bankSlope.x,bankSlope.y};
    std::fwrite(out,sizeof(float),6,stdout);
  }
}`;
  execFileSync(process.env.CLANGXX||'clang++',['-std=c++17','-Wshadow','-Wall','-Werror','-O2','-x','c++','-','-o',path],
    {input:program,stdio:['pipe','inherit','inherit']});
  return rows=>{
    const input=new Float32Array(rows.flat());
    assert.equal(input.length,15*rows.length);
    const out=execFileSync(path,{input,maxBuffer:8*1024*1024});
    assert.equal(out.length,24*rows.length);
    const data=new Float32Array(out.buffer,out.byteOffset,out.length/4);
    assert(data.every(Number.isFinite));
    return rows.map((_,i)=>data.subarray(6*i,6*i+6));
  };
}

function controls(run) {
  // The lit layer already gets a reflection. Check the actual transmission
  // code against the source's clear, open and sediment-heavy colour profiles.
  for(const [lat,lon] of [[33.45,126.3],[37.5,126.4],[37.8,129],[34.8,128]]) {
    const {deep,fade}=seaTone(lat,lon);
    const samples=[];
    for(const depth of [0,.2,1,12,80,1024]) for(const c of [0,.08,.35,.78,1])
      samples.push([1e3*Math.sqrt(1-c*c),0,-1e3*c,...fade,...deep,.56,.52,.41,depth,0,-2]);
    const lights=run(samples);
    for(const [i,q] of lights.entries()) {
      assert(q[3]>=.02 && q[3]<=.721 && q[5]>=1 && q[5]<1.513);
      for(const [k,l] of q.subarray(0,3).entries()) {
        assert(l>=0 && l<.32);
        if(i%5) assert(l>=lights[i-1][k]-1e-6,'reflections must reduce transmitted light');
        if(i>=5) assert(l<=lights[i-5][k]+1e-6,'sand must recede with depth');
        if(i>=25) assert(Math.abs(l-(1-q[3])*deep[k])<1e-6);
      }
    }
  }
  const bank=[32,38,53,-1,0,0,.36,.29,.21,.96,.63,.18,.018,0,.018];
  const change=(index,value)=>bank.with(index,value);
  const tests=[bank,change(3,0),change(3,-5),change(3,5),change(3,0).with(14,0),change(4,1.2),change(5,1),
    change(1,5.8),change(12,.72),change(13,2),[...bank.slice(0,6),.015,.048,.135,...bank.slice(9)]];
  const [active,center,...dry]=run(tests);
  assert(active[0]>.99 && center[0]>.99);
  for(const result of dry) assert(result.every(v=>v===0),'sea, absent UV, dry, lake, distant or open water');
  const detailed=run([bank,change(12,.18),change(0,1032),change(2,-947)]);
  assert(detailed[1].slice(3).every(v=>v===0),'subpixel stones must retire');
  for(const moved of detailed.slice(2)) for(let k=0;k<6;k++)
    assert(Math.abs(moved[k]-active[k])<(k<3?.001:.004),'cover or gravel changed on origin shift');
  const wood=[.59,.47,.35].map(v=>v**2.2);
  const walk=(tag,x=0,px=.015,y=.0725,err=0)=>[tag,x,y,err,px,px,...wood,0,0,0,0,0,-1];
  const [near,far,edge,strip,side,steel,street,lock]=run([walk(-16),walk(-16,0,.9),
    walk(-16,1.28),walk(-16,1.20),walk(-17),walk(-18),walk(1),walk(-16,0,.015,.07,.0025)]);
  assert.equal(near[5],1);
  assert.equal(street[5],0);
  assert.deepEqual(street.slice(0,3),Float32Array.from(wood));
  assert.deepEqual(lock,near,'longitudinal residual changes a plank');
  assert(far[0]<near[0] && far[3]>near[3] && edge[0]<near[0] && side[0]<edge[0]);
  assert(strip[0]>near[0]*1.5 && strip[1]>near[1]*1.5,'safety strip lost');
  assert(Math.abs(steel[3]-.37)<1e-6 && steel[4]===0,'metal bracket');
}

function gather(tile,land,ocean) {
  const {idx,pos,col,norm,coast,tx,tz}=tile;
  if(!coast) return [];
  // Match the 10 m grid lookup in KoopSea::Field::At. The terrain may
  // reindex vertices independently of all four ocean channels.
  const coverageAt=k=>{
    const u=Math.round((pos[3*k]-tx*1000)*.1),v=Math.round((pos[3*k+2]-tz*1000)*.1);
    assert(u>=0 && v>=0 && u<=100 && v<=100);
    const bit=ocean[4*(u+101*v)+3];
    assert(bit===0 || bit===255);
    return bit/255;
  };
  const rows=[];
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    const mean=(p,s,k)=>(p[s*a+k]+p[s*b+k]+p[s*c+k])/3;
    const d=mean(coast,2,0),sea=mean(coast,2,1);
    if(Math.abs(d)>=5) continue;
    const x=mean(pos,3,0)-tx*1000,z=mean(pos,3,2)-tz*1000;
    const dx=pos[3*b]-pos[3*a],dz=pos[3*b+2]-pos[3*a+2],dy=pos[3*b+1]-pos[3*a+1];
    const ex=pos[3*c]-pos[3*a],ez=pos[3*c+2]-pos[3*a+2],ey=pos[3*c+1]-pos[3*a+1];
    const det=dx*ez-dz*ex;
    assert(Math.abs(det)>0);
    const coverage=ocean?1+(coverageAt(a)+coverageAt(b)+coverageAt(c))/3:0;
    const pu=coast[2*b]-coast[2*a],pv=coast[2*c]-coast[2*a];
    const width=.025*(Math.abs((pu*ez-dz*pv)/det)+Math.abs((dx*pv-pu*ex)/det));
    rows.push([x,mean(pos,3,1),z,d,sea,land?mean(land,2,1):0,mean(col,3,0),mean(col,3,1),mean(col,3,2),
      mean(norm,3,1),(dy*ez-dz*ey)/det,(dx*ey-dy*ex)/det,.025,coverage,width]);
  }
  return rows;
}

// The cheap test without a compiler covers the unambiguous exclusions.
// A valid candidate may still be suppressed by slope, tint or pixel size.
function eligible([,height,,d,sea,stream,r,g,b,,,,,coverage,width]) {
  return height>5.8 && !sea && !stream && coverage<=1 && (d!==0 || width>0) &&
    b-Math.max(r,g)<.07801;
}

const ids=new Set(['197_192','205_223','207_224','210_244','36_132']);
if(country) for(const {site:{tile}} of places) ids.add(tile.join('_'));
const tmp=shader?mkdtempSync(join(tmpdir(),'koop-bank-')):null;
const map=await openMap(),counts={},pack=process.env.KOOP_MAP_PACK;
try {
  const run=shader?compile(tmp):null;
  if(run) controls(run);
  for(const id of ids) {
    const [tx,tz]=id.split('_').map(Number),tile=await map.mesh(tx,tz);
    const raw=await map.ground(tx,tz),web=await buildTerrainTileMesh(raw,true,manifest.terrain.tiles.includes(tx+','+tz));
    for(const channel of ['pos','idx','norm','col']) assert.deepEqual(tile[channel],web[channel],id+' '+channel);
    const patch=tile.coast?.some((v,i)=>i%2 && v>0)?
      map.sea(tx,tz,false,new Map([[tx+','+tz,decodeSurfaceTile(raw)]])):undefined;
    const rows=gather(tile,shoreChannels(tile).land,patch?Buffer.from(patch.pixels,'base64'):null);
    if(!run) {counts[id]=rows.filter(eligible).length;continue;}
    const output=run(rows);
    let active=0;
    for(const [i,[factor,wet,herb,stone,n,e]] of output.entries()) {
      if(!eligible(rows[i])) assert.equal(factor,0);
      if(factor>0) active++;
      assert(factor>=0 && factor<=1 && wet>=0 && wet<=1 && herb>=0 && herb<=1);
      assert(Math.abs(stone)<1 && Math.hypot(n,e)<.5);
    }
    counts[id]=active;
  }
  if(pack==='peninsula'||pack==='peninsula22') {
    assert.equal(counts['207_224'],0,'dry Ulsan park');
    for(const id of ['197_192','205_223','36_132']) assert(counts[id]>100,id+' lost the river bank');
  }
  assert.equal(counts['210_244'],0,'marine shoreline');
  map.survey?.check();
  console.log('[PASS] Original terrain unchanged, bank triangle centres',shader?'shaded':'candidates',counts);
} finally {
  map.restore();
  if(tmp) rmSync(tmp,{recursive:true,force:true});
}
