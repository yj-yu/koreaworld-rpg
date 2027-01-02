// Optional CPU check of the editor's actual HLSL vertex expressions. Clang
// provides the vector swizzles used by both Custom nodes. DXC and Unreal
// validation remain separate because this does not emulate a GPU pipeline.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';

function shader() {
  const h=readFileSync(new URL('../apps/unreal/Source/KOOPWorldEditor/KoopMaterials.h',import.meta.url),'utf8');
  const parse=(prefix)=>{
    const raw=h.split(prefix)[1].split('"),-')[0].split('");')[0]+'"';
    return [...raw.matchAll(/"(?:[^"\\]|\\.)*"/g)].map(m=>JSON.parse(m[0])).join('');
  };
  const axes=parse('const FString TurbineAxes = TEXT(');
  const motion=parse('TEXT("Turbine motion"),TurbineAxes+TEXT(');
  const normal=parse('TEXT("Turbine normal"),TurbineAxes+TEXT(');
  return `
#include <algorithm>
#include <cmath>
#include <cstdio>
using float3=float __attribute__((ext_vector_type(3)));
using float2=float __attribute__((ext_vector_type(2)));
inline float3 make3(float x,float y,float z) {return {x,y,z};}
inline float2 make2(float x,float y) {return {x,y};}
#define float3(...) make3(__VA_ARGS__)
#define float2(...) make2(__VA_ARGS__)
float length(float2 x){return std::sqrt(x.x*x.x+x.y*x.y);}
float length(float3 x){return std::sqrt(x.x*x.x+x.y*x.y+x.z*x.z);}
float max(float x,float y){return std::max(x,y);}
float clamp(float x,float a,float b){return std::clamp(x,a,b);}
void sincos(float a,float& s,float& c){s=std::sin(a);c=std::cos(a);}
struct Input {
    float3 RotorA,RotorB,RotorC,TurbineLocal,TurbineEye,TurbineFace;
    float2 Ribbon;
    float HubHeight,BladeRadius,RotorClass,RotorPhase,RotorLight,Offshore;
    float3 motion() {
        ${axes}
        ${motion}
    }
    float3 normal() {
        ${axes}
        ${normal}
    }
};
int main(){
    Input data{};
    float f[25];
    while(std::fread(f,sizeof(float),25,stdin)==25){
      data.TurbineLocal=float3(f[0],f[1],f[2]);
      data.TurbineEye=float3(f[3],f[4],f[5]);
      data.TurbineFace=float3(f[6],f[7],f[8]);
      data.RotorA=float3(f[9],f[10],f[11]);
      data.RotorB=float3(f[12],f[13],f[14]);
      data.RotorC=float3(f[15],f[16],f[17]);
      data.Ribbon.x=f[18];data.HubHeight=f[19];data.BladeRadius=f[20];data.RotorClass=f[21];data.RotorPhase=f[22];data.RotorLight=f[23];data.Offshore=f[24];
      float3 p=data.motion()+data.TurbineLocal,n=data.normal();
      std::fwrite(&p,sizeof(float),3,stdout);
      std::fwrite(&n,sizeof(float),3,stdout);
    }
}
`;
}

const engine=([x,y,z])=>[-z,x,y];
const yaw=([x,y,z],a)=>[x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)];
const spin=([x,y,z],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z];

// Independent original model in east, up, south coordinates. The light
// mount follows the yaw of its own nacelle, never rotor size class zero.
function source(kind,p,n,h,r,angle,a,sea,away,on) {
  const k=h/80,wide=away*.00032;
  const scale=s=>p.map(v=>v*s);
  if (kind===0) {
    const s=Math.max(k,wide/Math.max(.1,Math.hypot(p[0],p[2])));
    p=[p[0]*s,p[1]>0?p[1]*h:p[1],p[2]*s];
  } else if (kind===1 || kind===2) {
    if (kind===2) {
      p=scale(r);
      p[2]=p[2]*Math.max(1,wide*.4/Math.max(r*.01,.1))+3.9*k;
      p=spin(p,angle);n=spin(n,angle);
    } else p=scale(k);
    p=yaw(p,a);n=yaw(n,a);p[1]+=h;
  } else if (kind===3) {
    const centre=yaw([0,h+2.6*k,-5.2*k],a);
    p=scale(on*Math.max(.22,away*.0024)).map((v,i)=>v+centre[i]);
  } else if (kind===4) p=scale(sea);
  else p=[p[0]*k,p[1],p[2]*k].map(v=>v*(1-sea));
  return [...engine(p).map(v=>v*100),...engine(n)];
}

export function checkShader(temp,models,size,flags) {
  const tool=join(temp,'rotor');
  execFileSync(process.env.CLANGXX||'clang++',[...flags,'-x','c++','-','-o',tool],
    {input:shader(),stdio:['pipe','inherit','inherit']});
  const angles=[0,.7,1.22,1.51,2.618,3.41,4.9,5.85];
  let vertex=0,distance=0,alignment=0;
  for (const {kwm,s} of models) {
    const rows=[],expect=[];
    for (const [type,[,h,r]] of size.entries()) for (const sea of [0,1]) for (const d of [31,10600]) {
      const a=Math.PI*(type/4-.5),phase=3.7+type*.19,on=+(d>1000);
      for (let i=0;i<s.K.length;i++) {
        const v=j=>kwm.readFloatLE(16+(14*i+j)*4);
        rows.push(v(0),v(1),v(2),v(0),v(1)-d*100,v(2)-200,v(3),v(4),v(5),
          ...angles,a,v(6),h,r,type,phase,on,sea);
        const p=s.P.slice(3*i,3*i+3),n=s.N.slice(3*i,3*i+3);
        expect.push(...source(s.K[i],p,n,h,r,phase-angles[type],a,sea,Math.hypot(d,h-2),on));
      }
    }
    const output=execFileSync(tool,[],{input:Buffer.from(Float32Array.from(rows).buffer),maxBuffer:8*1024*1024});
    assert.equal(output.length,expect.length*4);
    for (let i=0;i<expect.length;i++) {
      const err=Math.abs(output.readFloatLE(4*i)-expect[i]);
      if (i%6<3) distance=Math.max(distance,err);else alignment=Math.max(alignment,err);
    }
    vertex+=expect.length/6;
  }
  assert(distance<.02,'centimetre error '+distance);
  assert(alignment<1e-5,'normal error '+alignment);
  console.log('[PASS] Actual Custom expressions,',vertex,'vertex poses, max deviation',
    distance.toFixed(5),'cm,',alignment.toFixed(8),'per normal component');
}
