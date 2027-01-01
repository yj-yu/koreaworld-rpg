import {rod} from './north-moorings.js';
import {streaks} from './north-jongju-stone.js';

const cap=0x8b8a80,zinc=0xbbb7ae,old=0xd9d7c9;
const reversed=[streaks[0]+streaks[2],streaks[1],-streaks[2],streaks[3]];

// Streaks under the cap in the Jongju photo. End each patch at
// a change in the wall plane or behind a window sill.
export function* drains(k,floor){
  for(let i=-3;i<=3;i++){
    const x=i*4.061,centre=Math.abs(i)<3;
    k.front(x,20.637,38.737,4.061,1.826,0xe9e6d7,i%2?streaks:reversed);
    if(centre)k.front(x,22.389,38.649,4.061,1.481,0xd9d6ca,i%2?reversed:streaks);
    for(let j=0;j<3;j++){
      if(!j&&Math.abs(i)<2)continue;
      k.front(x,6.091+j*4.916,38.752,2.11,.824,0xece9db,(j+i)%2?streaks:reversed);
    }
  }
  for(const s of [-1,1]){
    const x=16.776*s;
    k.front(x,20.273,38.743,4.972,2.562,0xe7e4d6,s<0?reversed:streaks);
    k.front(11.03*s,22.39,38.649,1.637,1.479,0xdad7cb,streaks);
    const u=18.147*s,z=39.064;
    rod(k,[u,21.43,38.687],[u,20.84,z],.078,cap);
    k.barrel(u,z,[[.515,.089,cap],[.666,.088,zinc],[20.874,.083,cap],[21.016,.09]],8);
    for(let i=0;i<7;i++){
      const y=.655+i*3.324;
      k.barrel(u,z,[[y,.095,cap],[y+.089,.098]],8);
      k.box(u,y+.042,z-.177,.157,.063,.352,cap);
    }
    const foot=floor(u,z+.641);
    spout(k,u,foot,z);
    k.box(u,foot+.008,z+.641,.434,.094,.692,old);
    k.box(u,foot+.057,z+.641,.298,.013,.544,0x3a4041);
    for(let i=-3;i<=3;i++)k.box(u,foot+.069,z+.638+.074*i,.308,.021,.023,cap);
    yield;
  }
}

// Both rings lie in the plane of the slanted mouth. Keep the
// recessed dark throat on that axis even over sloping pavers.
function spout(k,x,y,z){
  const v=.327-y,d=.409,l=Math.hypot(v,d),s=v/l,c=d/l;
  const pt=(i,r,t=0)=>{
    const a=i*Math.PI/6,b=r*Math.sin(a);
    return [x+Math.cos(a)*r,.578-v*t+b*c,z+d*t+b*s];
  };
  for(let i=0;i<12;i++){
    const p=(r,t)=>pt(i,r,t),q=(r,t)=>pt(i+1,r,t);
    k.face(p(.083,0),q(.083,0),q(.083,.849),p(.083,.849),zinc);
    k.face(p(.088,.827),q(.088,.827),q(.088,1),p(.088,1),cap);
    k.face(p(.071,1),q(.071,1),q(.088,1),p(.088,1),0xd2cec0);
    k.face(p(.071,1),q(.071,1),q(.068,.815),p(.068,.815),0x434441);
    k.face(p(.068,.815),q(.068,.815),pt(0,0,.815),null,0x232c2c);
  }
}
