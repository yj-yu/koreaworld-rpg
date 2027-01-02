// Check the actual terrain expressions against the shipped linear WebPs.
// --shader requires Clang for its small-vector operations. This samples a
// fixed mip in software. DXC, UE material translation and GPU review remain
// separate checks.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import sharp from 'sharp';
import {COVER_COL} from '../src/chunk-format.js';
import {mapLibrary} from '../tools/pc/world/surface-library.mjs';
import {grassTriangles} from '../tools/pc/world/groundcover.mjs';

const raw=readFileSync(new URL('../apps/unreal/Source/KOOPWorldEditor/KoopMaterials.h',import.meta.url),'utf8');
const lines=Array.from(raw.matchAll(/^\s*("(?:[^"\\]|\\.)*")/gm),m=>JSON.parse(m[1])).join('');
function section(from,to) {
  const i=lines.indexOf(from),j=lines.indexOf(to,i);
  assert(i>=0 && j>i,from+' / '+to);
  return lines.slice(i,j).replaceAll('[branch] ','');
}
const turn=section('float lotHard=','float source=255.*LandCover');
const bend=section('float2 layerWind=','float2 grown=');
const paint=section('pigment=Texture2DSampleGrad(ScanTint,ScanTintSampler,lotUV','if(grassMix>.001)');
const normal=section('groundSlope=Texture2DSampleGrad(ScanRelief,ScanReliefSampler,lotUV','if(grassMix>.001)');
const foliage=section('float3 facing=BankOutward','float damp=lerp(.16,.37,');
assert.equal(raw.split('SoilDetail + Forecourt +').length,3);
assert(!turn.includes('Texture2D') && !turn.includes('ddx(') && !turn.includes('ddy('));
assert.equal(paint.match(/Texture2DSampleGrad/g).length,4);
assert.equal(normal.match(/Texture2DSampleGrad/g).length,2);
const grass=await grassTriangles();
const hills=grass.get('nature/hill-grass');
assert.equal(hills.idx.length,39*3);
for(let i=0;i<hills.pos.length;i+=15) {
  assert(hills.pos[i+1]<-.15 && hills.pos[i+4]<-.15);
  assert(hills.pos[i+13]>.5);
}

function compile(dir) {
  const cpp=`
#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstdio>
using std::abs;
using uint=std::uint32_t;
using float2=float __attribute__((ext_vector_type(2)));
using float3=float __attribute__((ext_vector_type(3)));
using uint2=uint __attribute__((ext_vector_type(2)));
using int2=int __attribute__((ext_vector_type(2)));
#define uint2(x) __builtin_convertvector((x),uint2)
#define int2(x) __builtin_convertvector((x),int2)
#define float2(a,b) (float2{a,b})
#define float3(a,b) three(a,b)
float3 three(float2 xy,float z){return {xy.x,xy.y,z};}
float max(float x,float y){return std::max(x,y);}
float saturate(float v){return std::clamp(v,0.f,1.f);}
float2 floor(float2 p){return {std::floor(p.x),std::floor(p.y)};}
float2 frac(float2 p){return p-floor(p);}
float2 sin(float2 p){return {std::sin(p.x),std::sin(p.y)};}
float dot(float2 a,float2 b){return a.x*b.x+a.y*b.y;}
float3 normalize(float3 a){return a/std::sqrt(a.x*a.x+a.y*a.y+a.z*a.z);}
template<class T> T lerp(T a,T b,float q){return a+(b-a)*q;}
float smoothstep(float a,float b,float v) {float f=saturate((v-a)/(b-a));return f*f*(3.f-2.f*f);}
float3 leaf(float3 BankOutward,float BankSide,float2 RoadTag,float2 Ribbon) {
  ${foliage}
}
// The browser and PC reverse Y during upload. Sample a filtered 4x4
// footprint using the wrap guard, or periodic addressing for the broom.
struct Texture {
  int width;
  float3 data[512*512];
  void load(int side){
    width=side/4;
    unsigned char row[2048*3];
    for(int y=0;y<side;y++){
      assert(std::fread(row,3,side,stdin)==size_t(side));
      for(int x=0;x<side;x++) {
        data[width*((side-1-y)/4)+x/4]+=float3{float(row[x*3]),float(row[x*3+1]),float(row[x*3+2])}/(16.f*255.f);
      }
    }
  }
  float3 at(int x,int y) const {return data[(x&(width-1))+width*(y&(width-1))];}
  float3 read(float2 uv,float2 dx,float2 dy) const {
    assert(dot(dx,dx)>0 && dot(dy,dy)>0 && std::abs(dot(dx,dy))<1e-8f);
    const float2 xy=uv*float(width)-.5f,a=frac(xy);
    const int x=int(std::floor(xy.x)),y=int(std::floor(xy.y));
    return lerp(lerp(at(x,y),at(x+1,y),a.x),lerp(at(x,y+1),at(x+1,y+1),a.x),a.y);
  }
};
Texture ScanTint,StreetGrain,ScanRelief;
#define Texture2DSampleGrad(t,s,p,x,y) t.read(p,x,y)
int main(){
  ScanTint.load(2048);ScanRelief.load(2048);StreetGrain.load(512);
  for(float side:{-1.f,1.f}) {
    const float3 dir={.6f,0,-.8f};
    for(float id:{0.f,1.f,2.f,3.f}) {
      const auto n=leaf(dir,side,float2(id,.5f),float2(.8f,1.f));
      if(id==1)assert(n.z>.85f);else assert(n.z==dir.z*side);
    }
  }
  float f[12];
  while(std::fread(f,sizeof(float),12,stdin)==12) {
    const float2 groundUV={f[0],f[1]};
    const float3 Tint={f[2],f[3],f[4]},SurfaceNormal={0,0,f[5]};
    const float water=f[6],wet=f[7],SnowCover=f[8],LibraryReady=f[9],pixel=f[10];
    const float grassMix=smoothstep(.013,.092,Tint.g-max(Tint.r,Tint.b))*(1.-wet);
    const float detailWeight=f[11];
    const float2 dxGround={pixel,0},dyGround={0,pixel};
    const float2 stepX=dxGround*.25*.46875,stepY=dyGround*.25*.46875;
    const float2 tiles=frac(groundUV*.25)*.46875+float2(.515625,.015625);
    ${bend}
    ${turn}
    float3 pigment,groundSlope;
    {
      ${paint}
    {
      ${normal}
    const float3 old=ScanTint.read(tiles,stepX,stepY)*1.99219*
      (1.+.73*(StreetGrain.read(groundUV*.5,dxGround*.5,dyGround*.5).b-.502));
    const float3 slope=ScanRelief.read(tiles,stepX,stepY)-.502;
    const float out[]={lotHard,lotTurn,lotDamp,pigment.g,groundSlope.x,groundSlope.y,groundSlope.z,
      old.g,slope.x,slope.y,slope.z,lotU.x,lotU.y};
    std::fwrite(out,sizeof(float),13,stdout);
  }
}`;
  const exe=join(dir,'paving');
  execFileSync(process.env.CLANGXX||'clang++',['-std=c++17','-Wshadow','-Wall','-Werror','-O2','-x','c++','-','-o',exe],
    {input:cpp,stdio:['pipe','inherit','inherit']});
  return exe;
}

const urban=[.2261,.2246,.214],pixel=.015625;
const point=(x,z,t=urban)=>[x,z,...t,1,0,0,0,1,pixel,1];
function replay(exe,maps) {
  const p=point(504.6875,397.375);
  const off=[1,2,3,4,5,7,8,9,10,11,12,13].map(i=>point(p[0],p[1],COVER_COL[i]));
  off.push(point(p[0],p[1],[.119,.125,.131]),p.with(5,.75),p.with(6,1),p.with(7,1),
    p.with(8,1),p.with(9,0),p.with(10,1.35));
  const rows=[...off,p,point(p[0],p[1],COVER_COL[6]),p.with(0,p[0]-1000),p.with(1,p[1]+1000)];
  for(let k=-100;k<100;k++) for(const v of [-.001,0,.001]) {
    rows.push(point(k*4+v,37.123),point(82.789,k*4+v));
  }
  const start=rows.length;
  let seed=259;
  const jitter=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>16)/65536;
  for(let i=0;i<4096;i++) {
    const x=448+112*jitter(),z=342+112*jitter();
    rows.push(point(x,z),point(x+4,z),point(x,z+4));
  }
  const payload=Buffer.concat([...maps,Buffer.from(new Float32Array(rows.flat()).buffer)]);
  const data=execFileSync(exe,{input:payload,maxBuffer:4<<20});
  assert.equal(data.length,13*4*rows.length);
  const get=i=>new Float32Array(data.buffer,data.byteOffset+i*52,13);
  const unchanged=r=>{for(let j=3;j<=6;j++)assert(Math.abs(r[j]-r[j+4])<1e-6,'material change outside blend');};
  for(let i=0;i<off.length;i++) { assert.equal(get(i)[0],0,'ineligible '+i);unchanged(get(i)); }
  const c=get(off.length);
  assert(c[0]>.98 && get(off.length+1)[0]>.98);
  for(const i of [off.length+2,off.length+3])for(let j=0;j<13;j++)
    assert(Math.abs(get(i)[j]-c[j])<.0005,'changed on a 1 km origin shift');
  for(let i=off.length+4;i<start;i++) unchanged(get(i));
  const samples=[];
  for(let i=start;i<rows.length;i+=3)samples.push([get(i),get(i+1),get(i+2)]);
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
  function corr(k,j) {
    const a=samples.map(s=>s[0][k]),b=samples.map(s=>s[j][k]),x=mean(a),y=mean(b);
    return mean(a.map((v,i)=>(v-x)*(b[i]-y)))/Math.sqrt(mean(a.map(v=>(v-x)**2))*mean(b.map(v=>(v-y)**2)));
  }
  const delta=mean(samples.map(([a])=>a[3]-a[7]));
  assert(Math.abs(delta)<.025,'large scan brightness change');
  const correlations=[3,4,5,6].map(k=>[1,2].map(j=>+corr(k,j).toFixed(4)));
  for(let k=3;k<=6;k++)for(let j=1;j<=2;j++){
    assert(corr(k+4,j)>.9999);
    assert(Math.abs(corr(k,j))<.6,'unchanged 4 m repeat '+correlations);
  }
  const dual=mean(samples.map(([a])=>Number(a[1]<.999)));
  assert(dual<.2);
  console.log('Forecourt, 4 m autocorrelation (tint, slopes, roughness)',correlations,'mean change',delta,'blended fraction',dual);
}
if(process.argv.includes('--shader')) {
  const dir=mkdtempSync(join(tmpdir(),'koop-forecourt-'));
  try {
    const maps=[];
    for(const slot of ['ScanTint','ScanRelief','StreetGrain']) {
      const [name]=mapLibrary[slot],width=slot==='StreetGrain'?512:2048;
      const path=new URL('../public/textures/'+name+'.webp',import.meta.url);
      const {data,info}=await sharp(readFileSync(path)).removeAlpha().raw().toBuffer({resolveWithObject:true});
      assert.equal(info.width,width);assert.equal(info.height,width);assert.equal(info.channels,3);
      maps.push(data);
    }
    replay(compile(dir),maps);
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
console.log('[PASS] Original scans, guarded rotation and grounded hill fans');
