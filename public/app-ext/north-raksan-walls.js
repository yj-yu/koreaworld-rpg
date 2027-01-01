import {blocks,boards} from './north-raksan-print.js';
import {lines} from './north-raksan-lines.js';

// Sloping foot with level sections above. Turn the diamond openings
// towards the public side and give each run a different rail height.
function section(k,kind,w,rise,h,id){
  const l=-w*.5,r=w*.5,v=.111,mid=rise*.5;
  const cap=kind===0?0x98584a:kind===1?0x8d867c:0x745d43;
  for(const dir of [-1,1]){
    const x=r*dir,z=v*dir;
    const a=[-x,h,z],b=[x,h,z];
    const p=[-x,.27-mid*dir,z],q=[x,.27+mid*dir,z];
    k.face(p,q,b,a,kind===2?0x9e896e:kind?0xcfcbc1:0xf2f0e8,kind!==1?boards:null,.829);
    k.face([-x,-.27-mid*dir,z],[x,-.27+mid*dir,z],q,p,
      kind===0?0x934737:0xb0a699,kind===0?null:blocks,.72);
    if(kind===0){
      const h0=h-.457,c=id%3?0x684539:0x61453c;
      k.face([-.511*dir,h0,z*1.21],[0,h0-.267,z*1.21],[.511*dir,h0,z*1.21],[0,h0+.267,z*1.21],c);
      k.face([-.429*dir,h0,z*1.31],[0,h0-.189,z*1.31],[.429*dir,h0,z*1.31],[0,h0+.189,z*1.31],0x382c27);
    }
    k.face([x,-.275+mid*dir,z],[x,-.275+mid*dir,-z],[x,h,-z],b,cap);
    k.face([-x,h,z*1.33],[x,h,z*1.33],[x,h+.078,z*1.33],[-x,h+.078,z*1.33],cap);
  }
  k.face([l,h+.078,.152],[r,h+.078,.152],[r,h+.078,-.152],[l,h+.078,-.152],cap);
  if(!kind||id%2===0)k.box(r,h*.5+mid*.5,.004,.182,h+.292-mid,.282,kind===2?cap:0xb4ad9f);
}
export function* walls(k,floor,block){
  for(const [id,[kind,...p]] of lines.entries()){
    const tall=kind===0?1.526:kind===1?1.167:.926;
    for(let i=2;i<p.length;i+=2){
      const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z;
      const len=Math.hypot(dx,dz),a=Math.atan2(dz,dx)*180/Math.PI;
      const n=Math.ceil(len/3.842);
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,u=x+t*dx,v=z+t*dz;
        const h=floor(x+j*dx/n,z+j*dz/n),b=floor(x+(j+1)*dx/n,z+(j+1)*dz/n);
        const y=(h+b)*.5,w=len/n+.01;
        k.place(u,y,v,a);
        section(k,kind,w,b-h,tall,id+j);
      }
      const by=Math.min(floor(x,z),floor(p[i],p[i+1]));
      block(x+dx*.5,by-.19,z+dz*.5,len,.274,tall+Math.abs(floor(x,z)-floor(p[i],p[i+1]))+.37,a);
    }
    if(id%3===0)yield;
  }
  k.place(0,0,0,0);
}
