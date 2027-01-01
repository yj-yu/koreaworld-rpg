import {sacks} from './north-munak-sacks.js';
import {landing} from './north-munak-landing.js';
import {ranges} from './north-munak-rows.js';
import {rod} from './north-moorings.js';

const iron=0x434848,slate=0x6e6d63,trim=0xc9c4b3,steel=0x8c8676;
function lintel(k,x){
  for(const d of [-1,1]){
    const u=x+1.259*d;
    rod(k,[u,2.727,7.531],[u,3.163,8.206],.035,slate);
    k.box(u,3.137,7.919,.089,.076,1.154,steel);
    k.box(u,2.795,7.582,.154,.437,.101,steel);
    k.box(x+d*1.524,3.29,7.5,1.219,.062,.153,trim);
  }
  for(let j=0;j<10;j++){
    const a=x+(j-5)*.319;
    k.face([a,3.178,8.524],[a+.319,3.178,8.524],
      [a+.319,3.321,7.374],[a,3.321,7.374],j%2?0x6b817f:0x73918c);
    k.face([a,3.177,8.524],[a+.051,3.213,8.524],
      [a+.051,3.356,7.374],[a,3.321,7.374],0x8ea39a);
  }
  k.box(x,3.145,8.525,3.221,.079,.071,0x6b827b);
}
function doors(k,x,i){
  const z=7.598;
  for(const d of [-1,1]){
    const u=x+d*.576;
    k.box(u,1.583,z,1.131,2.761,.047,i%2?0x65564c:0x566564);
    for(let j=-3;j<=3;j++)k.front(u+.144*j,1.603,z+.026,.014,2.576,iron);
    for(const h of [.637,2.481]){
      k.box(u,h,z+.041,1.121,.096,.043,slate);
      k.box(x+d*1.113,h,z+.083,.173,.148,.092,iron);
    }
    const a=u+d*.473,b=u-d*.468;
    rod(k,[a,.703,z+.056],[b,2.397,z+.056],.036,slate);
    k.box(x+d*.114,1.323,z+.1,.05,.243,.119,iron);
    k.box(x+d*.114,1.324,z+.166,.034,.208,.029,steel);
    k.box(x+d*1.194,1.594,z-.011,.096,2.927,.137,trim);
    const v=x+d*1.478;
    for(const j of [-1,0,1])k.front(v+.276*j,3.481,7.509,.056,.41,slate);
  }
  k.box(x,3.059,z,2.599,.158,.253,trim);
  k.box(x,1.086,z+.163,.429,.056,.061,steel);
  k.box(x+.017,1.033,z+.214,.082,.129,.046,0xb5a470);
}
export function* store(k,land,paths,block){
  const [x,y,z,angle,w]=ranges[2],first=ranges[1];
  const a=angle-first[3],r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const m=first[3]*Math.PI/180,dx=x-first[0],dz=z-first[2];
  const X=dx*Math.cos(m)+dz*Math.sin(m),Z=dz*Math.cos(m)-dx*Math.sin(m);
  const h=y-189;
  const soil=(u,v)=>land(X+u*c-v*s,Z+u*s+v*c)-h;
  k.place(X,h,Z,a);
  const bays=[-1.5,-.5,.5,1.5].map(b=>b*w*.25);
  const read=landing(k,bays,soil);
  paths.push((x,z)=>{
    const b=x-X,d=z-Z;
    const level=read(b*c+d*s,d*c-b*s);
    if(level!=null)return h+level;
  });
  yield;
  for(const [i,u]of bays.entries()){
    doors(k,u,i);lintel(k,u);
    block(X+u*c-7.524*s,h,Z+u*s+7.524*c,2.519,.363,3.149,a);
    yield;
  }
  for(const u of [-7.422,.416,6.83]){
    yield* sacks(k,u);
    block(X+u*c-7.86*s,h,Z+u*s+7.86*c,1.713,.811,1.176,a);
  }
  k.place(0,0,0,0);
}
