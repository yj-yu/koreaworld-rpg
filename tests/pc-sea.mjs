// Compare both independent tile sizes against the original renderer field.
// Run --sanitize for C++ lifetime, orientation, truncation and edge checks.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync,readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeSurfaceTile } from '../src/streamer.js';
import { N,CELL,seaMap,seaTone } from '../public/nature/sea.js';
import { coastReader,oceanPatch } from '../tools/pc/world/coast.mjs';
import { manifest,openMap } from '../tools/pc/world/terrain.mjs';

const opt=k=>process.argv.includes('--'+k);
const {origin}=manifest,example=[];
const inland=()=>0;
assert.equal(oceanPatch(0,0,false,new Map(),inland,origin),undefined);
const map=await openMap();
const atlas=JSON.parse(readFileSync(new URL('../public/data/korea-atlas.json',import.meta.url)));
const land=coastReader(atlas,(x,z)=>map.korea.macroCoverAt(x,z));
const sites=[[192,267],[-66,462],[-34,13],[212,166],[158,277],[189,268]];
// seaMap.fadeEstuary uses a 400 m smoothstep sampled at cell centres.
// The run-up only propagates these levels. Byte one is a river sentinel.
const shares=new Set([0,255]);
for (let d=CELL/2;d<400;d+=CELL) {
  const t=d/400;
  shares.add(Math.max(2,Math.round(255*t*t*(3-2*t))));
}
assert.equal(shares.size,40);
let samples=0,wet=0,banks=0,deep=0,estuaries=0;
try {
  for (const [tx,tz] of sites.slice(0,opt('country')?sites.length:2)) {
    const cells=new Map();
    for (let x=tx-1;x<=tx+1;x++) for (let z=tz-1;z<=tz+1;z++) {
      await map.prepare(x,z);
      cells.set(x+','+z,decodeSurfaceTile(await map.ground(x,z)));
    }
    const x=tx*1000+500,z=tz*1000+500;
    const read=(u,v)=>{
      const cell=cells.get(Math.floor(u/1000)+','+Math.floor(v/1000));
      if (!cell) return -1;
      const i=Math.round((u-cell.x0)/cell.cell),j=Math.round((v-cell.z0)/cell.cell);
      return cell.cover[j*cell.n+i];
    };
    const ref=seaMap(x,z,read,land);
    let source;
    do { source=ref.next(); } while (!source.done);
    const water=source.value.data,tone=seaTone(origin.lat-z/origin.kz,origin.lon+x/origin.kx);
    for (const ring of [false,true]) {
      const r=map.sea(tx,tz,ring,cells),n=ring?301:101;
      assert.equal(r.side,n);
      assert.deepEqual(r.bed,[tone.bed,tone.wave,tone.milk]);
      assert.deepEqual(r.deep,tone.deep);
      assert.deepEqual(r.fade,tone.fade);
      const a=Buffer.from(r.pixels,'base64'),mid=(n-1)/2;
      assert.equal(a.length,4*n*n);
      if (example.length<2) example.push(a);
      for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
        const p=4*(n*j+i),q=4*(N*(N/2+j-mid)+N/2+i-mid);
        if (water[q]<=168) assert.equal(a[p],water[q]);
        else { assert.ok(a[p]>=168);deep++; }
        for (let c=1;c<=3;c++) assert.equal(a[p+c],water[q+c]);
        assert.ok(shares.has(a[p+3]));
        if (a[p+3]>0 && a[p+3]<255) estuaries++;
        samples++;
        if (a[p+3]) {wet++;if (a[p]>32 && a[p]<64) banks++;}
      }
    }
  }
} finally { map.restore(); }
assert.ok(wet>0 && banks>0 && deep>0 && estuaries>0);
if (opt('native') || opt('sanitize')) {
  const dir=mkdtempSync(join(tmpdir(),'koop-sea-')),exe=join(dir,'sea');
  try {
    const flags=opt('sanitize')?['-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:[];
    execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Werror','-O1',...flags,
      fileURLToPath(new URL('pc-sea.cpp',import.meta.url)),'-o',exe]);
    execFileSync(exe,[],{input:Buffer.concat(example)});
  } finally {rmSync(dir,{recursive:true,force:true});}
}
console.log('[PASS] Original sea, surge, sand, wet mask, logarithmic distance and 10 m lattice',{samples,wet,banks,deep});
