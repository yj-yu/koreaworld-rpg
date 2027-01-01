// Korea Exchange in Yeouido. Its tower, slab, trading hall and links stood as
// one block of 104 m over the whole site. Only the tower is that tall.
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installSlab } from './lib/slab-site.mjs';
import { koreaExchange } from './lib/korea-exchange.mjs';

const x=-4405,z=4822,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),at=([a,b])=>[+(a-x).toFixed(2),+(b-z).toFixed(2)];
const base=dem, tower=[[-4483,4873.7],[-4466.3,4859.3],[-4427.5,4904.9],[-4444.2,4919.3]].map(at);
const slab=[[-4403,4746],[-4384.6,4730.2],[-4340.8,4781.3],[-4359.2,4797.1]].map(at);
const hall=[[-4453.7,4845.2],[-4452.8,4833.4],[-4410.7,4797.1],[-4399,4798],[-4362.7,4840.2],[-4363.6,4852],[-4405.7,4888.2],[-4417.4,4887.5]].map(at);
// The stone cross that rises over the lower glass corners of the tower.
const crown=(q,c,d)=>q.flatMap((p,i)=>{
  const a=q[(i+3)%4], b=q[(i+1)%4], u=([m,n])=>{const l=Math.hypot(m-p[0],n-p[1]);return [(m-p[0])/l,(n-p[1])/l];}, [ax,az]=u(a), [bx,bz]=u(b);
  return [[p[0]+ax*c,p[1]+az*c],[p[0]+ax*c+bx*d,p[1]+az*c+bz*d],[p[0]+bx*c+ax*d,p[1]+bz*c+az*d],[p[0]+bx*c,p[1]+bz*c]].filter((_,j)=>c!==d||j!==2).map(v=>v.map(n=>+n.toFixed(2)));
});
const site={
  id:'korea-exchange',name:'한국거래소 서울사옥',english:'Korea Exchange Seoul office',gu:'영등포구',x,z,h:rel(base+103.8),r:115,
  tower,slab,hall,crown:crown(tower,1.3,1.3),
  plant:[[[-4465,4877],[-4455,4868.5],[-4442,4884],[-4452,4892.5]].map(at)],
  links:[[[-4397.4,4799.9],[-4375.5,4778.2],[-4336.6,4801.8],[-4371.8,4829.6]],[[-4448.5,4848.5],[-4457,4866],[-4437,4890],[-4420,4884]]].map(q=>q.map(at)),
  levels3:{ground:rel(base),foot:rel(base+4.8),link:rel(base+12),hall:rel(base+24),slab:rel(base+60),slabFloors:14,floors:21,tall:rel(base+89.4),sign:rel(base+98.6),top:rel(base+103.8)},
  tile:'-9_9',
  pins:[{x,z,h:104,name:'한국거래소 서울사옥',english:'Korea Exchange Seoul office'}],
  parcels:[{index:28,was:103.8,h:18,tint:[176,174,170],at:[-4403.65,4819.09],key:'7420d602b36c3b1d3dc0372a588a50d5e99f537392dd8fbc3781ecc1b8999900',pts:[[-4440,4838],[-4409,4811],[-4377,4847],[-4408,4874]]}],
};
const {asset,coll}=await koreaExchange(site), L=site.levels3;
console.log(site.name,{tris:asset.tris,low:asset.low,bytes:asset.buffer.length,gzip:gzipSync(asset.buffer).length});
// A far block over a rectangle given clockwise.
const block=([a,b,,d],h,color)=>{
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]), e=Math.hypot(d[0]-a[0],d[1]-a[1]);
  return [(b[0]+d[0])/2,-4,(b[1]+d[1])/2,w,h+4,e,Math.atan2(-(b[1]-a[1])/w,(b[0]-a[0])/w),color].map((v,i)=>i<7?+v.toFixed(5):v);
};
installSlab(site,asset,coll,[block(tower,L.top,0xb6b2ac),block(slab,L.slab,0xaeaba6),block([hall[1],hall[2],hall[4],hall[6]],L.hall,0xb6b2ac)],[2,2,2]);
