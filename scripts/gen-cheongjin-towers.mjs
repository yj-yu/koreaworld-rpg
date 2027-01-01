// Cheongjin-dong next to Gwanghwamun. The city still drew the alley houses that
// made way for KT Gwanghwamun Building East, D Tower, Tower 8 and Signa Tower
// between 2013 and 2015. Lots, floors and heights: OpenStreetMap contributors (ODbL).
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { heightAt } from './bake-props.mjs';
import { installSlab, hideParcels, rebuildParcels, pruneSigns } from './lib/slab-site.mjs';
import { kteast } from './lib/cheongjin-towers.mjs';
import { dTower } from './lib/d-tower.mjs';

const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
const about=(x,z)=>([a,b])=>[+(a-x).toFixed(2),+(b-z).toFixed(2)];
const plan=JSON.parse(readFileSync(new URL('./lib/cheongjin-plan.json',import.meta.url)));

// D Tower keeps street shops under its podium: only their storey of the lot is left, the copper and glass start above it. Tower 8 is a plain office tower of the city tile:
// no photograph shows enough of its walls. Signa Tower is LINA Tower today, gen-lina-tower.mjs owns its lot and far block.
const lots={
  '0_-1':[
    {index:49,pts:plan.dtower,h:5.2,was:15.9,k:3,tint:[128,104,92]},
    {index:33,pts:plan.tower8,h:105,k:4,tint:[138,156,172]},
  ],
  '0_-2':[{index:163,pts:plan.signa,h:104,k:4,tint:[150,158,166],own:true}],
};
for(const [tile,rows] of Object.entries(plan.houses)) {
  hideParcels(tile,Object.entries(rows).map(([index,key])=>{const lot=lots[tile].find(v=>v.index===+index);return {index:+index,key,now:lot?.h,was:lot?.was};}));
  rebuildParcels(tile,lots[tile].filter(v=>!v.own));
}
for(const tile of Object.keys(plan.houses))pruneSigns(tile);

{
  const x=83,z=-499,dem=heightAt(x,z),at=about(x,z), base=+(38.3-dem).toFixed(2);
  const box=(a,b,c,d)=>[...at([a,b]),...at([c,d])];
  const site={
    id:'d-tower-gwanghwamun',name:'D타워',english:'D Tower',gu:'종로구',x,z,h:+(base+105.5).toFixed(2),r:75,ground:base,
    five:[[63,-552],[102.2,-552],[102.2,-446],[64,-446]].map(at), three:[[66,-446],[100.4,-446],[101.4,-441],[94.4,-434],[66,-434]].map(at),
    // Mapped parts: two slabs of 24 floors. Block order, heights and glass storeys from photographs.
    towers:[
      {plan:box(65.5,-494.6,98.2,-448),order:[['dark',27,0,0],['tan',27,.6,-.6],['glass',29.7,-.3,.3,5]]},
      {plan:box(64.6,-550,97.6,-503.2),order:[['tan',30.5,.4,.4],['dark',27,-.5,0],['glass',26.2,.3,.3,4]]},
    ],
    pins:[{x,z,h:105,name:'D타워',english:'D Tower'}], oldLabel:'D타워',
  };
  const {asset,coll}=await dTower(site);
  report(site.name,asset);
  installSlab(site,asset,coll,[
    [0,-3,0,39,base+24.8,106,0,0x6e5a50],[2,-3,55,34,base+16.6,20,0,0x8a6654],
    ...site.towers.map(({plan:[a,b,c,d]},i)=>[(a+c)/2,base+21.8,(b+d)/2,c-a,i?57.5:54,d-b,0,i?0x8c7768:0x8a7667]),
    ...site.towers.map(({plan:[a,b,c,d]},i)=>[(a+c)/2,base+(i?79.3:75.8),(b+d)/2,c-a,i?26.2:29.7,d-b,0,0x8f989c]),
  ],[2,2,1,1,2,2]);
}
{
  const x=76.7,z=-609,dem=heightAt(x,z),at=about(x,z), g=+(38.7-dem).toFixed(2);
  const box=(a,b,c,d)=>[...at([a,b]),...at([c,d])];
  const site={
    id:'kt-gwanghwamun-east',name:'KT광화문빌딩 East',english:'KT Gwanghwamun Building East',gu:'종로구',x,z,h:+(g+110).toFixed(2),r:60,
    // Raised 11.5 m on columns, 25 floors.
    ground:g,foot:+(g+11.5).toFixed(2),head:+(g+103.5).toFixed(2),top:+(g+110).toFixed(2),
    outline:plan.kteast.map(at), core:[[64,-624],[90,-624],[90,-596],[64,-596]].map(at),
    columns:[60.5,74.5,80.5,94].flatMap(a=>[-632.5,-627,-610,-593,-588].map(b=>at([a,b]))).concat([at([50,-614]),at([50,-607])]),
    plates:[box(56.6,-636.4,76.4,-582.6),box(78.4,-637.4,98.4,-581.8)],
    pins:[{x,z,h:110,name:'KT광화문빌딩 East',english:'KT Gwanghwamun Building East'}], oldLabel:'KT광화문빌딩East',
  };
  const {asset,coll}=await kteast(site);
  report(site.name,asset);
  installSlab(site,asset,coll,[
    [.3,-3,-1,26,g+14.5,28,0,0x9fb0ba],
    [-9.7,site.foot-.7,-.4,17.4,92.7,50,0,0xb4cad8],[9.9,site.foot-.7,0,19.4,92.7,51,0,0xb4cad8],[-23.7,site.foot-.7,-1.6,10.4,92.7,11.6,0,0xb4cad8],
    [-10.2,site.head,-.5,19.8,6.5,53.8,0,0xd6dcdf],[11.7,site.head,-.6,20,6.5,55.6,0,0xd6dcdf],
  ],[0,2,2,2,0,0]);
}
