#!/usr/bin/env node
// Incheon Art Platform. Outside Seoul a place is a file in regional-landmarks/bespoke, not a lot in the Seoul chunks:
// this writes the model, its manifest and that file, then the game tables.
//   node scripts/gen-incheon-art-platform.mjs && node scripts/regional-landmarks/register-bespoke.mjs
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { latLonToXZ, xzToLatLon } from './lib/heritage-park-kit.mjs';
import { levelGround } from './lib/level-ground.mjs';
import { build, place } from './lib/seoul-icons/incheon-art.mjs';

const root=new URL('../',import.meta.url), at=p=>new URL(p,root);
const draft=place(pts=>pts.map(()=>0));
// The elevation model puts a hump of 4 m under the lane, which is nearly level. The open port hall keeps its ground.
const {at:ground,pads}=await levelGround(draft.outline.map(([a,b])=>[a+draft.x,b+draft.z]),22,[[draft.x+48,draft.z-41,29]]);
const site=place(pts=>pts.map(p=>ground(...p))), {id,name,english,gu,guEnglish,x,z,demY,near,r}=site, [lat,lon]=xzToLatLon(x,z).map(v=>+v.toFixed(7));
const {asset,coll,far}=await build(site);
// Trees go from the houses only: the ginkgo rows of the lane, 4 m either side of its axis, stay.
const LANE=[[37.47258,126.62063],[37.47325,126.61937]].map(([a,b])=>latLonToXZ(a,b)).map(([a,b])=>[a-x,b-z]);
const clear=(()=>{
  const [[ax,az],[bx,bz]]=LANE, L=Math.hypot(bx-ax,bz-az), row=(a,b)=>Math.abs(Math.abs(((a-ax)*(bz-az)-(b-az)*(bx-ax))/L)-4);
  const inside=(P,a,b)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>b)!==(P[j][1]>b)&&a<(P[j][0]-P[i][0])*(b-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c;};
  const houses=coll.filter(c=>c.pts&&!(c.low>0)), left=new Set(), out=[];
  for(let a=-76;a<=76;a+=2)for(let b=-76;b<=76;b+=2)if(row(a,b)>1.5&&houses.some(c=>inside(c.pts,a,b)))left.add([a,b]);
  while(left.size&&out.length<40){
    let best=null, most=0;
    for(const [a,b] of left){const R=Math.min(14,row(a,b)-.8);let n=0;for(const [c,d] of left)if(Math.hypot(a-c,b-d)<R)n++;if(n>most){most=n;best=[a,b,+R.toFixed(1)];}}
    if(!best||most<3)break;
    out.push(best);for(const p of left)if(Math.hypot(best[0]-p[0],best[1]-p[1])<best[2])left.delete(p);
  }
  return out.map(([a,b,R],i)=>[...xzToLatLon(x+a,z+b).map(v=>+v.toFixed(7)),R,`실제 건물 ${name}${i?' '+(i+1):''}`]);
})();
const json=JSON.parse(asset.buffer.toString('utf8',20,20+asset.buffer.readUInt32LE(12)));
const tops=json.nodes.map(n=>json.accessors[json.meshes[n.mesh].primitives[0].attributes.POSITION]).map((a,i)=>[a.count,a.max[1]*json.nodes[i].scale[1]]);
const h=+Math.max(...tops.map(t=>t[1])).toFixed(2);
const glb=`models/heroes/${id}.glb`;
writeFileSync(at('public/'+glb),asset.buffer);
writeFileSync(at(`scripts/regional-landmarks/bespoke/${id}.json`),JSON.stringify({
  hero:{id,name,gu,lat,lon,h,exclusionRadius:r,exclusionOutline:site.outline,kr:1,est:1},
  demY,
  meta:{id,r,far:true,near,pre:120,ev:350,approxFacade:true,approxDims:true,emissiveNight:1.05,glb,ry:0,coll,yOff:0},
  farShapes:far.map(f=>['b',...f]),
  treeClear:clear[0],moreTrees:clear.slice(1),pads,
  i18n:{[name]:english,[gu]:guEnglish},
},null,1)+'\n');
writeFileSync(at(`contributions/assets/${id}.json`),JSON.stringify({
  id,kind:'landmark',name:`${english} (${name})`,files:[glb],license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,origin:[lon,lat],
  notes:'Twelve buildings, footbridge and yard walkway on OpenStreetMap and Overture outlines. Heights and openings measured by eye from five photographs of 2019. Backs, side walls in the gaps and the fronts to the main road are estimates.',
},null,2)+'\n');
console.log(name,{tris:asset.tris,low:asset.low,vertices:tops.map(t=>t[0]),bytes:asset.buffer.length,gzip:gzipSync(asset.buffer).length,h,demY,lat,lon,coll:coll.length,far:far.length,trees:clear.length});
