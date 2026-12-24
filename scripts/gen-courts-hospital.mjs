// Mokdong Hospital and the court and prosecution office in Munjeong-dong.
// Each whole site stood as one block of the height of its tallest part.
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installSlab, pruneSigns } from './lib/slab-site.mjs';
import { mokdongHospital } from './lib/mokdong-hospital.mjs';
import { easternCourt, easternProsecution } from './lib/munjeong-courts.mjs';

const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
// Metres along the street grid: u to the east, s to the south, from a corner of the lot.
const frame=(x,z,[ox,oz],[ax,az])=>{
  const at=([u,s])=>[+(ox+ax*u-az*s-x).toFixed(2),+(oz+az*u+ax*s-z).toFixed(2)];
  const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]].map(at);
  return {at,box,world:q=>q.map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)])};
};
// A far block over a rectangle given clockwise.
const block=([a,b,,d],h,color)=>{
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]), e=Math.hypot(d[0]-a[0],d[1]-a[1]);
  return [(b[0]+d[0])/2,-6,(b[1]+d[1])/2,w,h+6,e,Math.atan2(-(b[1]-a[1])/w,(b[0]-a[0])/w),color].map((v,i)=>i<7?+v.toFixed(5):v);
};
{
  const x=-8070,z=3342,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),base=11.5;
  const {at,box,world}=frame(x,z,[-8159,3318.4],[.9163,-.4004]), side=frame(x,z,[-8031.7,3362.1],[.9163,-.4004]);
  const site={
    id:'ewha-mokdong-hospital',name:'이대목동병원',english:'Ewha Womans University Mokdong Hospital',gu:'양천구',x,z,h:rel(base+55),r:110,
    podium:[[0,0],[97,-3],[97,34],[86.5,35],[86.5,73],[26,73],[26,41.5],[.5,41.5]].map(at),
    ward:box(2,9,93,36),plant:box(34,15,60,30),blank:9,wardFloors:9,
    annex:side.box(-4,0,27,20.5),joint:side.box(20,20.5,26,24.5),stair:side.box(22,24.5,28.2,33.6),annexSouth:side.box(-6,20.5,21.9,33),sign:side.box(10,.8,26.6,20),annexFloors:10,
    levels3:{ground:rel(base),podium:rel(base+15),top:rel(base+55),annex:rel(base+44),stair:rel(base+48)},
    tile:'-17_6',
    pins:[{x:-8088,z:3325,h:55,name:'이대목동병원',previous:'이대목동병원 병원동',english:'Ewha Womans University Mokdong Hospital'}],
    parcels:[
      {index:49,was:55,h:9,tint:[196,194,186],at:[-8087.99,3324.8],key:'06c6a8ad71da7dc72ce106eb30d8c76a4d824179f5f7f890441ee0fb3a17a4d2',pts:world(box(6,12,80,34))},
      {index:55,was:44,h:9,tint:[158,159,158],at:[-8011.41,3371.98],key:'4e30983794255839596bd1fd1f86b5318a08fa337220870410b86fcc60235486',pts:side.world(side.box(4,3,22,17))},
    ],
  };
  const {asset,coll}=await mokdongHospital(site), L=site.levels3;
  report(site.name,asset);
  installSlab(site,asset,coll,[block(site.ward,L.top,0xc4c3bb),block(box(1,0,86,72),L.podium,0xb8b6ae),block(side.box(-4,0,27,33),L.annex,0x9c9e9d)],[2,2,2]);
}
{
  const x=12505,z=9210,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),base=15.8;
  const {at,box,world}=frame(x,z,[12458.8,9260.1],[.906,-.423]);
  const site={
    id:'seoul-eastern-court',name:'서울동부지방법원',english:'Seoul Eastern District Court',gu:'송파구',x,z,h:rel(base+58.6),r:95,
    wings:[box(0,-66.2,27.5,0),box(27.5,-37,77.7,0),box(77.7,-62.2,112.3,31.1)],
    slabs:[
      {pts:box(6,-38.3,77,-15),glass:0,top:rel(base+52),sides:[2]},
      {pts:box(77,-56,97,0),glass:-1,top:rel(base+58.6),sides:[1,3]},
    ],
    plants:[box(81,-40,93,-18)],gate:[[42,-38.3],[61,-38.3]].map(at),floors:10,
    levels3:{foot:rel(base-6),ground:rel(base),low:rel(base+15),top:rel(base+58.6)},
    tile:'25_18',
    pins:[{x:12507,z:9210,h:59,name:'서울동부지방법원',english:'Seoul Eastern District Court'}],
    parcels:[{index:92,was:58.6,h:9,tint:[202,200,195],at:[12507.42,9210.02],key:'12e0ef275e5986e8a8089927a89dbe6d26b349be3d743cbaf5a352c50e4e6e9a',pts:world(box(8,-33,95,-4))}],
  };
  const {asset,coll}=await easternCourt(site), L=site.levels3;
  report(site.name,asset);
  installSlab(site,asset,coll,[block(site.slabs[0].pts,L.top-6.6,0xb9bfc0),block(site.slabs[1].pts,L.top,0xc4c7c6),block(box(1,-60,111,20),L.low-2,0xc0bfba)],[2,2,2]);
}
{
  const x=12347,z=9288,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),base=17.4;
  const {at,box,world}=frame(x,z,[12325.8,9353.2],[.906,-.423]);
  const site={
    id:'seoul-eastern-prosecution',name:'서울동부지방공소청',english:"Seoul Eastern District Prosecutors' Office",gu:'송파구',x,z,h:rel(base+58.9),r:95,
    wings:[box(0,-95,30,0),box(30,-59,64,-32.4),box(64,-95,91.5,0)],
    slab:box(3,-59.4,89,-32),plant:box(34,-53,60,-39),gate:[[56,-32],[38,-32]].map(at),floors:11,
    levels3:{foot:rel(base-6),ground:rel(base),low:rel(base+14),top:rel(base+58.9)},
    tile:'24_18',
    pins:[{x:12346,z:9289,h:59,name:'서울동부지방공소청',previous:'서울동부지방공소청사',english:"Seoul Eastern District Prosecutors' Office"}],
    parcels:[{index:12,was:58.9,h:9,tint:[204,204,201],at:[12346.12,9288.59],key:'a95580c02fc9abd61c5a711c27c449a25ed828bbc5b645696c18473d14272677',pts:world(box(8,-55,84,-37))}],
  };
  const {asset,coll}=await easternProsecution(site), L=site.levels3;
  report(site.name,asset);
  installSlab(site,asset,coll,[block(site.slab,L.top,0xc6c7c5),block(site.wings[0],L.low,0xbfbebb),block(site.wings[2],L.low,0xbfbebb)],[2,2,2]);
}
for(const tile of ['-17_6','25_18','24_18'])pruneSigns(tile);
