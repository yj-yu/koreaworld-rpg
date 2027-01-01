import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { project, shift } from '../public/app-ext/regional-atlas.js';
import { groundPixels } from '../src/atlas-ground.js';

const bounds={x0:-256000,x1:440000,z0:-624000,z1:504000};
for(const [w,h,dpr] of [[1280,840,1],[390,780,2],[1024,680,1.25]]) {
  const camera={x:183710,z:267245,ppm:.03,min:.0005};
  const at=(u,v)=>{
    const dm=project(camera,w*dpr,h*dpr,dpr);
    return [dm.b.x0+u*dm.w/dm.s,dm.b.z0+v*dm.h/dm.s];
  };
  for(const factor of [1.65,.5,100,.4]) {
    const [u,v]=[.27,.71], target=at(u,v);
    shift(camera,factor,(u-.5)*w,(v-.5)*h,bounds);
    const [x,z]=at(u,v);
    assert.ok(Math.hypot(x-target[0],z-target[1])<1e-6);
  }
  assert.ok(camera.ppm<=.19);
}
const buf=new Uint8Array(160008), dv=new DataView(buf.buffer);
assert.throws(()=>groundPixels(buf));
dv.setUint32(0,0x434c4b53,true);
dv.setUint16(4,400,true);
dv.setUint16(6,40,true);
buf.set([1,13,255],8);
const pixels=groundPixels(buf);
assert.ok(pixels[1]>pixels[0] && pixels[6]>pixels[4] && !pixels[11]);
const json=f=>JSON.parse(readFileSync('public/data/'+f+'.json'));
const sheets=json('regional/index'), {lcTiles}=json('korea-atlas');
for(const key of sheets) assert.ok(existsSync('public/data/regional/'+key+'.webp'));
for(let i=0;i<lcTiles.length;i+=2) assert.ok(sheets.includes((lcTiles[i]>>2)+'_'+(lcTiles[i+1]>>2)));
const {names,bus}=json('regional-names');
for(const [name,kind,x,z] of names) assert.ok(name && kind && Number.isFinite(x+z));
for(const city of ['부산','제주','강릉','대전','인천','광주','울산','세종','대구'])
  assert.ok(names.some(([name,k])=>name===city && k==='city'));
assert.ok(bus.length && names.some(p=>p[1]==='metro'));
console.log('[PASS] Regional projection, land cover, labels and tile coverage');
