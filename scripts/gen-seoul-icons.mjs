// Well known Seoul places that stood as plain blocks. Each has a module in
// lib/seoul-icons with its lot, plan, sources and drawing.
// node scripts/gen-seoul-icons.mjs [--only=id,id] [--write | --check]
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { farBlock } from './lib/seoul-icons/shared.mjs';
import { bareWalls, hideParcels, installSlab, pruneSigns, setUse } from './lib/slab-site.mjs';

const ids=['council-hall','cheondogyo-temple','jangchung-arena','yoido-gospel-church','jeoldusan','photography-museum','robot-museum',
  'kukkiwon','oil-tank-park','ahn-memorial','palgakdang','kkummaru','hangeul-museum','arko-art-center','arko-theater','national-library','aviation-museum','salvation-army-hall','kimkoo-museum'];
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',');
for(const id of ids.filter(id=>!only||only.includes(id))) {
  const {place,build}=await import(`./lib/seoul-icons/${id}.mjs`);
  const site=place(heightAt);
  const {asset,coll,far}=await build(site);
  console.log(site.name,{tris:asset.tris,low:asset.low,bytes:asset.buffer.length,gzip:gzipSync(asset.buffer).length});
  // The far shape reaches the top of the model, as a finial, a flue or a stair head would.
  const top=Math.max(...far.map(f=>f[1]+f[4]));
  if(top<site.h-1.2) {
    const {pts}=coll.reduce((a,b)=>b.h>a.h?b:a), [x,z]=[0,1].map(i=>pts.reduce((s,p)=>s+p[i],0)/pts.length);
    far.push(farBlock([[x+1.2,z-1.2],[x+1.2,z+1.2],[x-1.2,z+1.2],[x-1.2,z-1.2]],site.h-.3,far.at(-1)[7],top-1));
  }
  if(site.hidden)hideParcels(site.tile,site.hidden);
  // Lots that carried ready-made house fronts lose them, or they cannot be lowered.
  for(const [tile,list] of site.bare??[])bareWalls(tile,list);
  installSlab(site,asset,coll,far,far.map(()=>2));
  // A public building gets no shop front from the lot under it.
  if(site.parcels)setUse(site.tile,site.parcels.map(p=>p.index),4);
  pruneSigns(site.tile);
}
