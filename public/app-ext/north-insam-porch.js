import {hall,door} from './north-insam-bays.js';
import {caps} from './north-insam-battens.js';
import {casements,base} from './north-insam-joinery.js';

const rad=Math.PI/180;
export function* porch(k,site,block){
  const dx=hall.x-site.x,dz=hall.z-site.z;
  const h=hall.y-site.y,r=site.angle*rad,a=hall.angle-site.angle;
  const u=dx*Math.cos(r)+dz*Math.sin(r),v=dz*Math.cos(r)-dx*Math.sin(r);
  const c=Math.cos(a*rad),s=Math.sin(a*rad);
  const at=(x,z,turn=0)=>k.place(u+c*x-s*z,h,v+c*z+s*x,a+turn);
  yield* casements(k,at);
  yield* base(k,at);
  at(0,0);
  yield* caps(k);
  const lip=-14.493,width=3.641;
  const top=i=>.167-.149*i;
  for(let i=0;i<4;i++){
    const x=lip-.211-i*.427,w=width+.039*i;
    k.box(x,top(i)-.451,door.z,.429,.748,w*2,0x999487);
    k.box(x-.034,top(i)-.045,door.z,.433,.091,w*2+.021,0xd5cfc0);
  }
  for(const d of [-1,1]){
    const x=lip-.681,z=door.z+4.198*d;
    k.box(x,-.171,z,1.426,.846,.501,0x918a79);
    k.box(x,.231,z,1.476,.146,.578,0xccc2ae);
    block(u+c*x-s*z,h-.565,v+c*z+s*x,1.476,.578,.878,a);
  }
  k.place(0,0,0,0);
  return (x,z)=>{
    const t=lip-(x-u)*c-(z-v)*s;
    const i=Math.floor((t+.009)/.427);
    if(i>=0&&i<4&&Math.abs((z-v)*c-(x-u)*s-door.z)<=width+.039*i)return h+top(i);
  };
}
