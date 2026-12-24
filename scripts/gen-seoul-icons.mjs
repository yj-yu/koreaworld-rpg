// Well known Seoul places that stood as plain blocks. Each has a module in
// lib/seoul-icons with its lot, plan, sources and drawing.
// node scripts/gen-seoul-icons.mjs [--only=id,id] [--write | --check]
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { hideParcels, installSlab, pruneSigns, setUse } from './lib/slab-site.mjs';

const ids=['council-hall','cheondogyo-temple','jangchung-arena','yoido-gospel-church','jeoldusan','photography-museum','robot-museum'];
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',');
for(const id of ids.filter(id=>!only||only.includes(id))) {
  const {place,build}=await import(`./lib/seoul-icons/${id}.mjs`);
  const site=place(heightAt);
  const {asset,coll,far}=await build(site);
  console.log(site.name,{tris:asset.tris,low:asset.low,bytes:asset.buffer.length,gzip:gzipSync(asset.buffer).length});
  if(site.hidden)hideParcels(site.tile,site.hidden);
  installSlab(site,asset,coll,far,far.map(()=>2));
  // A public building gets no shop front from the lot under it.
  if(site.parcels)setUse(site.tile,site.parcels.map(p=>p.index),4);
  pruneSigns(site.tile);
}
