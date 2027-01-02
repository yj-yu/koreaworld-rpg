import {path,shaft} from './north-pegae-tube.js';

const {PI,cos,sin}=Math;
const bar=0x286183,shade=0x385466,tread=0x647577,red=0xb74431,cream=0xe9c447;
const palette=[0x70aa8b,0x277abb,0xce4735,0xf4cf39,0xeddca7];

// A ribbon of bent sheet metal, with a flared runout and rolled
// edges on both sides. The short lead-in meets the landing level.
export function helix(k,ground,solid){
  const x=23.23,z=22.468,y=ground(x,z);
  const R=.872,top=3.767,n=42,depth=ground(x-1.433,z+R)-y;
  const height=t=>top-(top-.712-depth)*(t-.035*sin(t*PI*2));
  const point=(i,d,h)=>{
    if(i>n){
      const a=(i-n)/6;
      return [-a*1.431,.712+depth-.407*a*(2-a)+h,R+d*(1+.13*a)];
    }
    const angle=i/n*PI*2;
    return [-(R+d)*sin(angle),height(i/n)+h,(R+d)*cos(angle)];
  };
  k.place(x,y,z,0);
  for(let i=0;i<n+6;i++){
    const skin=i<n?0xb7c2c4:0xc5cac6;
    for(const d of [-1,1]){
      const A=(w,h)=>point(i,d*w,h),B=(w,h)=>point(i+1,d*w,h);
      // The inner edge loses height in a much shorter run than
      // the outer edge. Two bends keep the normals near the metal.
      k.face(A(0,0),A(.139,.009),B(.139,.009),B(0,0),skin,null,.85);
      k.face(A(.139,.009),A(.267,.031),B(.267,.031),B(.139,.009),skin,null,.85);
      k.face(A(.267,.031),A(.309,.194),B(.309,.194),B(.267,.031),shade);
      k.face(A(.309,.194),A(.336,.192),B(.336,.192),B(.309,.194),cream);
      k.face(A(.336,.192),A(.291,.004),B(.291,.004),B(.336,.192),
        palette[Math.floor(i/4)%5]);
    }
    if(i<n&&i%7===2){
      const b=point(i,.196,-.019);
      shaft(k,[0,b[1]-.114,0],b,.034,shade);
    }
  }
  for(let i=0;i<5;i++)shaft(k,[0,.782*i-.036,0],[0,.782*(i+1)-.036,0],.096,
    [red,red,0xb3cdd4,bar,bar][i],8);
  k.box(0,.045,0,.42,.223,.421,0x858072);
  k.box(.49,top-.066,R,1.073,.133,.876,bar);
  k.box(.479,top-.016,R,1.058,.032,.818,tread);
  for(const f of [-1,1]){
    const v=R+f*.411;
    shaft(k,[0,top-.16,0],[.921,top-.16,v],.064,bar);
    shaft(k,[0,top-.704,0],[.854,top-.096,v],.042,bar);
    for(let i=0;i<=4;i++){
      const u=i*.245;
      shaft(k,[u,top-.091,v],[u,top+1.012,v],.021,palette[(i+4)%5]);
      const loop=[];
      if(i===4)continue;
      for(let j=0;j<=8;j++)loop.push([
        u+.122+.097*cos(j*PI/4),top+.87+.097*sin(j*PI/4),v
      ]);
      path(k,loop,.016,cream,3);
    }
    shaft(k,[0,top+1.011,v],[.98,top+1.011,v],.033,bar);
    shaft(k,[0,top+.73,v],[.98,top+.73,v],.021,bar);
  }
  const length=4.432,dx=length/20,stairFoot=ground(x+.98+length,z+R)-y;
  const step=(top-stairFoot)/20;
  for(let i=0;i<20;i++){
    const t=.98+(i+.5)*dx,h=top-(i+1)*step;
    k.box(t,h-.034,R,dx+.013,.064,.769,tread);
  }
  for(const f of [-1,1]){
    const v=R+f*.397,st=(t,h)=>[.98+t*length,top-(top-stairFoot)*t+h,v];
    shaft(k,st(0,-.128),st(1,-.128),.097,bar);
    for(const h of [.471,.96])shaft(k,st(0,h),st(1,h),.03,bar,6);
    for(let i=0;i<=20;i++)shaft(k,st(i/20,-.137),st(i/20,.964),.019,palette[i%5]);
  }
  for(const d of [-1,1])shaft(k,[-1.196,depth-.113,R+d*.229],
    [-1.196,depth+.359,R+d*.229],.038,shade,5);
  k.place(0,0,0,0);
  solid(x,z,1.127,1.151,4.349);
  solid(x-.972,z+R,.476,.286,.686);
  for(let i=0;i<5;i++){
    const u=1.055+length*(i+.5)/5;
    solid(x+u,z+R,length/10,.361,top*(1-i/5)+.742);
  }
}
