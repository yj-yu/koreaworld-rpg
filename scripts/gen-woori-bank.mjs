// Woori Bank head office in Hoehyeon-dong. It stood as one plain dark block.
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installSlab } from './lib/slab-site.mjs';
import { wooriBank } from './lib/woori-bank.mjs';

const x=334,z=788,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),base=48.6;
// Metres along the north wall and back from it, from the north west corner.
const at=([a,b])=>[+(300.4+.9522*a+.3055*b-x).toFixed(2),+(771.1-.3055*a+.9522*b-z).toFixed(2)];
const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]].map(at);
// Four towers and the core between them, read from the mapped outline.
const W=20.3,E=30.5,X=55.1,n0=0,n1=24.3,s0=34,s1=53.6,cl=4.2,cr=40.3,ct=13.7,cb=44;
const faces=[
  [[0,n0],[W,n0]],[[W,n0],[W,ct],'return'],[[W,ct],[E,ct],'core'],[[E,ct],[E,n0],'return'],[[E,n0],[X,n0]],[[X,n0],[X,n1]],[[X,n1],[cr,n1],'return'],
  [[cr,n1],[cr,s0],'core'],[[cr,s0],[X,s0],'return'],[[X,s0],[X,s1]],[[X,s1],[E,s1]],[[E,s1],[E,cb],'return'],[[E,cb],[W,cb],'core'],[[W,cb],[W,s1],'return'],
  [[W,s1],[0,s1]],[[0,s1],[0,s0]],[[0,s0],[cl,s0],'return'],[[cl,s0],[cl,n1],'core'],[[cl,n1],[0,n1],'return'],[[0,n1],[0,n0]],
].map(([a,b,kind])=>[at(a),at(b),kind]);
const inner=[[[W,ct],[W,n1]],[[W,n1],[cl,n1]],[[cr,n1],[E,n1]],[[E,n1],[E,ct]],[[E,cb],[E,s0]],[[E,s0],[cr,s0]],[[cl,s0],[W,s0]],[[W,s0],[W,cb]]].map(q=>q.map(at));
const site={
  id:'woori-bank-head-office',name:'우리은행 본점',english:'Woori Bank head office',gu:'중구',x,z,h:rel(base+111.9),r:50,
  faces,inner,named:[4,14],
  towers:[box(0,n0,W,n1),box(E,n0,X,n1),box(E,s0,X,s1),box(0,s0,W,s1)],core:box(cl,ct,cr,cb),plant:[box(W+1,n1,E-1,s0)],
  levels3:{ground:rel(base),foot:rel(base+9),core:rel(base+105),top:rel(base+111.9),floors:23},
  tile:'0_1',
  pins:[{x,z,h:112,name:'우리은행 본점',english:'Woori Bank head office'}],
  parcels:[{index:274,was:111.9,h:30,tint:[96,120,150],at:[326.76,790.42],key:'3eaf876bb208a71dee8991bb9f5742c6a175b6a07386d1aa241e6acf69c1f9e0',pts:[[8,17],[36,17],[36,40],[8,40]].map(at).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)])}],
};
const {asset,coll}=await wooriBank(site), L=site.levels3;
console.log(site.name,{tris:asset.tris,low:asset.low,bytes:asset.buffer.length,gzip:gzipSync(asset.buffer).length});
const far=([a,b,,d],h,color)=>{
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]), e=Math.hypot(d[0]-a[0],d[1]-a[1]);
  return [(b[0]+d[0])/2,-4,(b[1]+d[1])/2,w,h+4,e,Math.atan2(-(b[1]-a[1])/w,(b[0]-a[0])/w),color].map((v,i)=>i<7?+v.toFixed(5):v);
};
installSlab(site,asset,coll,[...site.towers.map(q=>far(q,L.top,0x71869c)),far(site.core,L.core,0x3c6696)],[2,2,2,2,2]);
