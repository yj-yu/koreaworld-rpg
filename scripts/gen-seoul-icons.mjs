// Well known Seoul places that stood as plain blocks. Each has a module in
// lib/seoul-icons with its lot, plan, sources and drawing.
// node scripts/gen-seoul-icons.mjs [--only=id,id] [--write | --check]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { farBlock } from './lib/seoul-icons/shared.mjs';
import { bareWalls, hideParcels, installSlab, pruneSigns, setUse } from './lib/slab-site.mjs';

const ids=['council-hall','cheondogyo-temple','jangchung-arena','yoido-gospel-church','jeoldusan','photography-museum','robot-museum',
  'kukkiwon','oil-tank-park','ahn-memorial','palgakdang','kkummaru','hangeul-museum','arko-art-center','arko-theater','national-library','aviation-museum','salvation-army-hall','kimkoo-museum',
  'baekje-museum','soma-museum','blue-square','assembly-library','gyeonggyojang','baejae-hall','buk-seoul-museum','sewoon-plaza','nam-seoul-museum',
  'constitutional-court','gugak-center','dilkusha','jungmyeongjeon','daehan-hospital',
  'seoul-science-center','heojun-museum','beonsachang','yundongju-hall','craft-museum',
  'eunpyeong-hanok-museum','jeongdok-library','folk-flea-market',
  'sohn-memorial','kyungdong-church','youngnak-church'];
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',');
const walls=[];
for(const id of ids.filter(id=>!only||only.includes(id))) {
  const {place,build}=await import(`./lib/seoul-icons/${id}.mjs`);
  const site=place(heightAt);
  const {asset,coll,far}=await build(site);
  console.log(site.name,{tris:asset.tris,low:asset.low,bytes:asset.buffer.length,gzip:gzipSync(asset.buffer).length});
  walls.push(...coll.map(c=>c.pts.map(([a,b])=>[a+site.x,b+site.z])));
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
  for(const tile of [site.tile,...(site.neighbours??[]).map(n=>n.tile)])pruneSigns(tile);
}
// Awnings, stair entrances, bags and bins that were baked against the old walls would hang in or on the new ones.
{
  const reach=(x,z,p)=>{
    let near=Infinity,inside=false;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const [a,b]=p[i],[c,d]=p[j],t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2||1)));
      near=Math.min(near,Math.hypot(x-a-t*(c-a),z-b-t*(d-b)));
      if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
    }
    return inside?0:near;
  };
  // A house gate stands up to 3 m before the wall it was made for.
  const gate=JSON.parse(readFileSync('public/chunks/bake-meta.json')).names.indexOf('hanok-gate');
  const stale=([kind,x,,z])=>walls.some(p=>Math.abs(x-p[0][0])<150&&Math.abs(z-p[0][1])<150&&reach(x,z,p)<(kind===gate?3:1));
  const all='public/chunks/bake.json', gone=JSON.parse(readFileSync(all)).filter(stale);
  const files=new Set([all,...walls.flat().map(([x,z])=>`public/chunks/bake_${Math.floor(x/1000)}_${Math.floor(z/1000)}.json`)]);
  for(const file of files){
    if(!existsSync(file))continue;
    let text=readFileSync(file,'utf8');
    for(const row of JSON.parse(text).filter(stale)){
      if(!process.argv.includes('--write'))throw Error(`Old prop on a new wall in ${file}: ${row}`);
      const key=JSON.stringify(row), next=text.replace(key+',','').replace(','+key,'');
      if(next.length!==text.length-key.length-1)throw Error('Unexpected prop format in '+file);
      text=next;
    }
    if(process.argv.includes('--write'))writeFileSync(file,text);
  }
  if(gone.length)console.log('old props cleared:',gone.length);
}
