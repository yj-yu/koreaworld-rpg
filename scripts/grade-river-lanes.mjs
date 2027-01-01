// Offline only. After the Seoul DEM bake run this file, then tests/road-paint.mjs.
// NGII B2 503/212 heights from the processed survey-3d export. Recheck using
// scripts/hd-survey.py --world X Z --radius 26 --layers B2,A2 --format game.
// 41 samples along each HDR1 span match its B2 within 6 cm horizontally.
// Fit the relative grade only. Absolute Z, outer tapers and shoulder blends are
// estimates in game coordinates. Preserve the coarse bridge datum and decks.
import { sites, smooth, siteOffset } from './lib/approach-grade.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';

const write = process.argv.includes('--write');
assert.ok(write !== process.argv.includes('--check'), 'Use --write or --check');
// Monotone cubic Hermite controls [distance along line, height, grade].
function profileAt(curve,s) {
  const j=curve.findIndex(([t])=>t>=s);
  assert.ok(j>0);
  const [a,y,m]=curve[j-1], [b,h,k]=curve[j], t=(s-a)/(b-a);
  return y+(h-y)*smooth(t)+(b-a)*t*(1-t)*(m*(1-t)-k*t);
}
function near(pts,x,z,r,closed=false) {
  for(let i=closed?0:2;i<pts.length;i+=2) {
    const j=i?i-2:pts.length-2, dx=pts[i]-pts[j], dz=pts[i+1]-pts[j+1];
    const a=x-pts[j], b=z-pts[j+1];
    const t=Math.max(0,Math.min(1,(a*dx+b*dz)/(dx*dx+dz*dz||1)));
    if(Math.hypot(a-dx*t,b-dz*t)<=r)return true;
  }
  return false;
}
const props=propTerrainVertices(fileURLToPath(new URL('..',import.meta.url))), keep=new Set();
for(let i=0;i<props.length;i+=2)keep.add(props[i]+','+props[i+1]);
const digest=b=>createHash('sha256').update(b).digest('hex');
// The finished grade is a matter of heights: other steps may paint the cover bytes behind them (paint-yards-seoul.mjs).
// So does the bed below the river (cover 3, level-han-water.mjs), which no lane stands on.
const grade=b=>{
  const count=b.readUInt16LE(12)**2, land=Buffer.from(b.subarray(0,16+2*count));
  for(let k=0;k<count;k++)if(b[16+2*count+k]===3)land.writeInt16LE(0,16+2*k);
  return digest(land);
};
const file=name=>new URL('../public/chunks/'+name+'.bin',import.meta.url);
const pending=[];
for(const site of sites) {
  const url=file('height_'+site.tile), data=readFileSync(url), hash=digest(data);
  if(grade(data)===site.after)continue;
  assert.equal(hash,site.before,'Review new terrain at '+site.tile);
  const tile=decodeTerrainTile(data), {x0,z0,cell,n,halo,heights,cover}=tile;
  const {roads,buildings}=decodeChunk(readFileSync(file('c_'+site.chunk)));
  const side=roads.filter(r=>!(r.flags&1) && !(r.c===0 && r.w>10));
  const ramps=roads.filter(r=>r.c===0 && r.flags===147 && r.w<8);
  // A shared border includes both tiles' halos. Skip all such samples.
  for(let j=2*halo+1;j<n-2*halo-1;j++)for(let i=2*halo+1;i<n-2*halo-1;i++) {
    const k=i+j*n, x=x0+i*cell, z=z0+j*cell;
    const [s,u]=siteOffset(site,x,z);
    const w=site.weight(s,u);
    if(!w || cover[k]===3 || keep.has(x+','+z))continue;
    if(buildings.some(b=>near(b.pts,x,z,15,true)) || side.some(r=>near(r.pts,x,z,13+r.w/2)))continue;
    const y=profileAt(site.profile,s), target=site.fork?site.fork(s,u,y):y;
    // Retain independent narrow ramp anchors. At the two actual joins
    // fit the ground below the curved deck, tapering across both shoulders.
    if(target<heights[k] && ramps.some(r=>near(r.pts,x,z,14)))continue;
    const h=(1-w)*heights[k]+w*target;
    // Keep the inside shoulder below the rebuilt Mapo ramp as well as
    // the legacy profile. Restore the existing landing over the last 12 m.
    const inset=site.fork ? .24*smooth((-u-12)/6)*smooth((30-s)/12) : 0;
    heights[k]=site.fork
      ? h+Math.min(0,13.01+.034*s-.00043*s*s-h-inset)*smooth((-u-9)/9)*smooth((s+24)/16)*smooth((44-s)/13)
      : h+Math.min(0,21.82+.074*(s-104)-.00012*(s-104)**2-h)*smooth((s-104)/12)*
        smooth((177-s)/9)*smooth((21-Math.abs(u+3))/9);
  }
  const out=Buffer.from(encodeTerrainTile(tile));
  assert.equal(grade(out),site.after,'Review changed road or prop mask at '+site.tile);
  pending.push([url,out]);
}
if (!write)assert.equal(pending.length,0,'Reapply river grades');
else for(const [url,out] of pending)writeFileSync(url,out);
console.log('Mapo and Cheonho ground lanes verified');
