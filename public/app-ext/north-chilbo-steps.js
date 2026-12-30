import {desk,glassDoors} from './north-chilbo-sign.js';
import {pebble} from './north-chilbo-paint.js';

export function entrances({w,n,sign}){
  return n<7?[-w*.748,w*.748]:[sign*w*.748];
}
// Re-sample the foot after changing the flight length. On the
// higher inland plots the last tread lands noticeably downhill.
function flight(k,read,x,y,z,b,depth){
  let m=2;
  const below=count=>{
    const v=z+count*depth+.074,l=b*.84;
    // The stairs are level across their width. Use the lower end
    // for the drop instead of cutting a high step on that side.
    return y-Math.min(read(x-l,v),read(x+l,v),read(x,v));
  };
  while(m<18&&below(m)/(m+1)>.149)m++;
  const rise=below(m)/(m+1);
  for(let i=0;i<m;i++){
    const top=-rise*(i+1),v=(i+.5)*depth,w=b+.021*i;
    k.box(0,top-.529,v,2*w,.914,depth+.001,0xbfb6a5,pebble);
    k.box(0,top-.037,v+.026,2*w+.057,.075,depth+.064,0xd0c4b4);
  }
  return (u,v)=>{
    const i=Math.floor((v-z-.052)/depth);
    if(i>=0&&i<m&&Math.abs(u-x)<b+.021*i+.022)return y-(i+1)*rise;
  };
}
export function stair(k,q,read,block){
  const {x,y,z,w,d,lip}=q;
  const front=z+lip+.093,doors=entrances(q);
  const all=doors.map(u=>{
    k.place(x+u,y,front,0);
    return flight(k,read,x+u,y,front,.966,.358);
  });
  block(x,y-1.816,z+d+.757,2*w+.167,1.621,1.789);
  return (u,v)=>{
    if(v>front+.052){
      for(const step of all){
        const h=step(u,v);
        if(h!=null)return h;
      }
    }else if(v>=z+d&&Math.abs(u-x)<w+.112)return y+.012;
  };
}

export function* welcome(k,read,block){
  const x=1.36,y=1,z=10.922,lip=z+2.034;
  k.place(x,y,z,0);
  k.box(0,-1.065,.951,10.033,2.001,2.117,0xa4a099,pebble);
  k.box(0,-.056,.951,10.213,.134,2.202,0xc7baac);
  block(x,y-2.13,z+1,10.091,2,2.11);
  for(const side of [-1,1]){
    for(const p of [2.765,4.663]){
      const u=side*p;
      k.box(u,1.691,1.675,.366,3.382,.366,0xd7cbb7);
      k.box(u,.231,1.675,.593,.45,.594,0x988f86,pebble);
      k.box(u,3.327,1.675,.668,.265,.576,0x7d4e35);
      block(x+u,y,z+1.675,.561,.593,3.46);
    }
  }
  k.box(0,3.333,1.713,10.495,.302,.359,0x6b4435);
  k.box(0,3.475,1.592,10.693,.154,1.893,0x5f473b);
  for(let i=-16;i<=16;i++)k.box(i*.321,3.591,1.609,.256,.119,1.978,0x527877);
  yield;
  desk(k,x-3.716,lip+3.073,block,read);
  glassDoors(k,x,z+.156);
  k.place(x,y,lip,0);
  const steps=flight(k,read,x,y,lip,2.318,.387);
  return (u,v)=>{
    if(v>lip+.052)return steps(u,v);
    if(v>=z&&Math.abs(u-x)<5.09)return y+.01;
  };
}
