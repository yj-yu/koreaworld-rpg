// Superseded on 2026-12-25: grade-seongsu-south.mjs brings this ground to the survey. Kept for the record, do not run --write.
// Estimated embankment at the 203973727 merge and the lower carriageway
// under Seongsan. Change both copies of a shared terrain sample. Leave
// land cover, the Han water surface and unrelated cells untouched.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

const { abs, hypot, max, min, round }=Math;
const write=process.argv.includes('--write');
assert.ok(write!==process.argv.includes('--check'),'Use --write or --check');
const samples=new Map(),changes=[];
for(const j of [0,1]) {
  const path='public/chunks/height_-8_'+j+'.bin',before=fs.readFileSync(path);
  const t=decodeTerrainTile(Uint8Array.from(before).buffer);
  assert.ok(before.equals(Buffer.from(encodeTerrainTile(t))));
  for(let i=0;i<t.heights.length;i++) {
    const x=t.x0+i%t.n*t.cell,z=t.z0+Math.floor(i/t.n)*t.cell;
    if(t.cover[i]===3)continue;
    let y=t.heights[i];
    const d=hypot(x+7452.5,z-958.6);
    if(d<53)y=max(y,13.4-.066*max(0,d-10));
    const s=-(x+7336.9)*.648-(z-1018.4)*.762;
    const a=abs((x+7336.9)*.762-(z-1018.4)*.648);
    if(s>=-10 && s<115 && a<=25) {
      y=min(y,11.8+.02*max(0,s)+.055*max(0,s-45)+.30*max(0,a-10));
    }
    if(d>=53 && (s< -10 || s>=115 || a>25))continue;
    const h=round(10*y)/10,key=x+','+z;
    if(samples.has(key))assert.equal(h,samples.get(key),'Terrain seam '+key);
    samples.set(key,h);
    t.heights[i]=h;
  }
  const data=Buffer.from(encodeTerrainTile(t));
  if(!before.equals(data))changes.push([path,data]);
}
assert.ok(samples.size>100);
if(write)for(const [file,data] of changes)fs.writeFileSync(file,data);
else assert.equal(changes.length,0,'Rebuild Seongsan approaches');
console.log('Seongsan terrain',samples.size,'samples,',changes.length,'changed tiles');
