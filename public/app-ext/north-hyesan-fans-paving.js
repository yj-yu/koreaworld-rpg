import {footprint} from './north-display-kit.js';

// Keep the steps and the long passage by the two flower boxes clear.
export const cx=-19.54,cz=49.785,floor=.109;
const half=10.112,depth=4.568;
const tau=2*Math.PI,stone=0xb9ad9e,tile=0xc5bcb0,granite=0x81796f;
const inset=0x987863,jade=0x6d8d84;
export function terrace(site){
  const angle=site.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const p=footprint({...site,x:site.x+cx*c,z:site.z+cx*s},half,cz-depth,cz+depth,1);
  p.floor=(x,z)=>{
    const u=(x-site.x)*c+(z-site.z)*s;
    const v=(z-site.z)*c-(x-site.x)*s;
    if(Math.abs(u-cx)<=half&&Math.abs(v-cz)<=depth)return site.y+floor;
  };
  return p;
}

function fan(k,x,z,s){
  const pt=(t,r,h=floor+.014)=>[x+r*Math.sin(t)*s,h,z-r*Math.cos(t)*s];
  function band(a,b,r,q,c){
    k.face(pt(a,r),pt(a,q),pt(b,q),pt(b,r),c);
  }
  for(let i=-6;i<6;i++){
    const a=i*.174,b=a+.172;
    band(a,b,.073,.185,granite);
    band(a,b,.204,.458,i%2?jade:inset);
    band(a,b,.47,.505,granite);
    band(a,a+.036,.184,.215,granite);
  }
  const p=[x,floor+.014,z];
  for(let i=0;i<8;i++)k.face(p,pt(i*tau/8,.058),pt((i+1)*tau/8,.058),null,granite);
}
export function* pave(k){
  k.box(cx,floor-.215,cz,half*2,.376,depth*2,granite);
  const dx=(half-.352)/15,dz=(depth-.351)/6;
  function slab(x,z,w,d,col){
    const p=(i,j)=>[cx+x+i*w*.5,floor,cz+z+j*d*.5];
    k.face(p(-1,-1),p(-1,1),p(1,1),p(1,-1),col);
  }
  for(let i=-15;i<15;i++){
    for(let j=-6;j<6;j++){
      const n=(i*i+3*j+29)%11;
      slab((i+.5)*dx,(j+.5)*dz,dx-.009,dz-.009,n<4?stone:n<6?tile:0xbfb6a9);
    }
    if(i%5===0)yield;
  }
  for(const s of [-1,1]){
    for(const [x,col,w]of [[.252,jade,.172],[.108,stone,.089],[.034,granite,.052]]){
      slab(0,s*(depth-x),2*half-.005,w,col);
      slab(s*(half-x),0,w,depth*2-.7,col);
    }
    for(let j=-3;j<=3;j++)fan(k,cx+j*2.854,cz+s*4.093,s);
    yield;
  }
}
