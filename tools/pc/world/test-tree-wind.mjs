// Exercise the actual UE vertex expression and the KWF4 pressure conversion
// against the shared wind function. No editor, packaged scene or web writes.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { treeWind } from '../../../src/tree-wind.js';

const src=fileURLToPath(new URL('../../../apps/unreal/Source/',import.meta.url));
const header=readFileSync(join(src,'KOOPWorldEditor/KoopMaterials.h'),'utf8');
const block=header.match(/Custom\(TEXT\("Tree wind"\),TEXT\(([\s\S]+?)\),-?\d+\);/);
assert.ok(block,'Missing tree vertex expression');
const hlsl=block[1].trim().split('\n').map(line=>JSON.parse(line.trim())).join('');
const fixtures=[];
for (const windDirDeg of [0,45,90,163,180,270,285,359]) for (const windSpeedMs of [0,3.6,6,10,12,20,31]) {
  const [east,south]=treeWind({liveOn:true,liveData:{windDirDeg,windSpeedMs}});
  const angle=windDirDeg*Math.PI/180;
  // The live frame has already converted both vector axes to UE.
  fixtures.push([-windSpeedMs*Math.cos(angle),-windSpeedMs*Math.sin(angle),-south,east].join(' '));
}

const tmp=mkdtempSync(join(tmpdir(),'koop-wind-'));
try {
  const cpp=join(tmp,'wind.cpp'),bin=join(tmp,process.platform==='win32'?'wind.exe':'wind');
  writeFileSync(cpp,`
#include "Public/KoopTreeWind.h"
#include "KoopDetail.h"
#include <algorithm>
#include <cassert>
#include <iostream>
using std::max;
using std::sin;
struct float3 {
    float x,y,z;
    float3(float a=0,float b=0,float c=0): x(a),y(b),z(c) {}
};
float length(float3 p) { return std::hypot(p.x,p.y,p.z); }
float smoothstep(float a,float b,float x) {
    float t=std::clamp((x-a)/(b-a),0.f,1.f);
    return t*t*(3.f-2.f*t);
}
struct Vertex {
    float3 TreeLocal,TreeEye;
    float TreeSpan,TreePhase,TreeNorth,TreeEast,TreeLens,SecondsInScene;
    float3 visible() const {
${hlsl}
    }
    float3 shadow() const {
#define SHADOW_DEPTH_SHADER 1
${hlsl}
    }
};
int main() {
    double n,e,refN,refE;
    int checks=0;
    using namespace KoopTreeWind;
    // The same tree on the boundary arrives with either tile origin.
    assert(Phase(-4,22,-100000,100000)==Phase(-3,23,0,0));
    assert(KoopDetail::Tree(8000.*8000.,1000.,800.,0)==2);
    assert(KoopDetail::Tree(9000.*9000.,1000.,800.,2)==2);
    assert(KoopDetail::Tree(10000.*10000.,1000.,800.,2)==1);
    while (std::cin>>n>>e>>refN>>refE) {
        const auto w=Pressure(n,e);
        assert(std::abs(w.North-refN)<1.e-8 && std::abs(w.East-refE)<1.e-8);
        for (int tx:{-31,0,104}) for (int tz:{-4,19,449})
        for (float h:{650.f,1000.f,1700.f}) for (float y:{-2.f,0.f,30.f,50.f,100.f,105.f})
        for (float time:{0.f,.2f,2.52f,14.f,100.f}) {
            Vertex v{{0,0,y},{h*3,0,0},h,Phase(tx,tz,-4200,73800),w.North,w.East,800.f,time};
            const double phase=(tx*1000.+738)*.21+(tz*1000.+42)*.17;
            const double sy=max(0.,y*.01-.3);
            const double offset=sy*sy*h*(.825+.175*sin(time*2.5+phase));
            const auto p=v.visible(),s=v.shadow();
            assert(!s.x && !s.y && !s.z && !p.z && length(p)<=156.f);
            assert(std::abs(p.x-offset*refN)<.001 && std::abs(p.y-offset*refE)<.001);
            if (y<=30.f || (n==0 && e==0)) assert(!p.x && !p.y);
            float last=length(p);
            for (float d:{4.5f,5.f,6.f,7.f,8.f,9.f,10.f}) {
                v.TreeEye.x=h*d;
                const float a=length(v.visible());
                assert(a<=last+.0001f && (d<8.f || a==0.f));
                last=a;
            }
            ++checks;
        }
    }
    assert(checks==${fixtures.length}*810);
    std::cout<<"Wind, canopy, shadow, LOD and tile-origin checks passed: "<<checks<<'\\n';
}`);
  const flags=process.argv.includes('--sanitize')?['-fsanitize=address,undefined','-fno-sanitize-recover=all']:[];
  execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Werror','-O1',...flags,
    '-I',join(src,'KOOPWorld'),cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,[],{input:fixtures.join('\n')+'\n',stdio:['pipe','inherit','inherit']});
} finally {
  rmSync(tmp,{force:true,recursive:true});
}
