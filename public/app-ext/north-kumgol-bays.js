import {plaster,sides} from './north-kumgol-blocks.js';
import {windows,door,stair} from './north-kumgol-glass.js';
import {seed,brick} from './north-kumgol-paint.js';

export function sash(k,x,y,z,rand,width=1.65){
  k.front(x,y,z,width+.18,1.778,0x9c958b);
  k.front(x,y+.023,z+.019,width,1.604,0xffffff,windows[Math.floor(rand()*4)]);
  k.front(x,y-.854,z+.053,width+.259,.098,plaster);
}
function spine(k,q,t){
  const {h,style,stripe,n}=q;
  const wall=style===3?0x718080:stripe,z=6.201;
  k.box(0,h*.5,5.431,4.32,h,1.49,plaster);
  k.front(0,h*.5,z,3.7,h-.06,wall,brick);
  k.front(0,h*.5+.13,z+.031,1.854,h-.412,plaster);
  for(let j=0;j<n;j++){
    const y=1.17+2.91*j;
    if(!j&&t===1)k.front(0,y,z+.056,1.55,2.164,0xffffff,door);
    else k.front(0,y+.101,z+.056,1.021,1.713,0xd6d8d1,stair);
  }
}
function loggia(k,q,side,d,rand){
  const {w,h,n,stripe}=q,b=w*.5;
  const width=(b-2.21)*(w<24?.561:.46),end=b-2.15-width;
  const outer=(q.style===1||q.style===4)!==(side<0);
  const mid=outer?b-width*.5-.121:2.145+width*.5;
  const room=outer?2.151+end*.5-.061:b-end*.5;
  k.box(d*room,h*.5,5.353,end,h,1.29,q.stucco);
  k.box(d*(b-.09),h*.5,5.39,.176,h,1.312,plaster);
  k.front(d*mid,h*.5,4.746,width-.15,h-.17,0xb1a599);
  for(let j=0;j<n;j++){
    const y=j*2.91;
    const p=end>5.5?2:1;
    for(let i=0;i<p;i++){
      const x=d*(room+(i-(p-1)*.5)*end/p);
      sash(k,x,y+1.506,6.029,rand);
    }
    const colour=j===0||q.i%2?stripe:plaster;
    k.box(d*mid,y+.163,5.478,width,.206,1.522,plaster);
    k.box(d*mid,y+.671,6.171,width,.866,.13,colour);
    k.front(d*mid,y+1.139,6.251,width,.102,plaster);
    k.front(d*(mid-width*.215),y+1.315,4.772,.954,2.14,0xb3aca1,door);
    k.front(d*(mid+width*.138),y+1.532,4.781,Math.min(width*.409,2.02),1.552,0xd6d3c1,
      windows[Math.floor(rand()*4)]);
  }
}
export function* bays(k,q){
  const {x,y,z,i}=q,rand=seed(52476+i*374971);
  for(const d of sides){
    k.place(x,y,z,90*d);
    spine(k,q,d);
    for(const t of sides){loggia(k,q,d,t,rand);yield;}
  }
}
