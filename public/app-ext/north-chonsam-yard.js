import {bicycle} from './north-insam-cycle.js';
import {frame,source} from './north-kimchaek-kit.js';
import {clay,ruts,grit} from './north-chonsam-soil.js';
import {door,verge} from './north-chonsam-rows.js';

export function* earth(k,land,row,i){
  const [,,,u,v,,s]=row;
  const z=verge(u,i),x=u+door(s),w=i===4?8.804:8.212;
  const r=source(1881+i*367);
  const point=(a,b,h)=>[a,land.ground(a,b)+h,b];
  function pad(a,b,c,d,h,mat,tone){
    const p=point(a,b,h),q=point(c,b,h),t=point(c,d,h),l=point(a,d,h);
    k.face(l,t,q,p,tone,mat,.948);
  }
  // Follow the sloping ground. Step back under the recessed door.
  const tint=[0xd4c5b4,0xe1d2bd,0xede0c5,0xdfceae][i%4];
  const span=(a,b,lo,hi,mat,tone)=>{
    const count=Math.ceil((b-a)/1.823),d=Math.ceil((hi-lo)/1.53);
    for(let j=0;j<count;j++){
      const m=a+(b-a)*j/count,n=a+(b-a)*(j+1)/count;
      for(let t=0;t<d;t++){
        pad(m,lo+(hi-lo)*t/d,n,lo+(hi-lo)*(t+1)/d,.026,mat,tone);
      }
    }
  };
  const l=x-1.027,h=x+1.027;
  span(u-w,l,v+4.404,z,clay,tint);
  span(h,u+w,v+4.404,z,clay,tint);
  span(l,h,v+3.097,z,ruts,0xe9d8c4);
  if(s<0)span(h,u+7.186,v+2.899,v+4.404,clay,tint);
  else span(u-7.186,l,v+2.899,v+4.404,clay,tint);
  const end=i===4?8.31:i===6?9.43:8.998+.0113*u;
  span(u-w,l,z,end,grit,0xeadfc9);
  span(l,h,z,end,ruts,0xe9d8c4);
  span(h,u+w,z,end,grit,0xeadfc9);
  yield;
  for(let j=0;j<26;j++){
    const a=u+(r()-.5)*2*w;
    if(Math.abs(a-x)<1.173)continue;
    const b=z+.242+r()*.163,h=.031+r()*.058;
    const col=j%3===0?0x8b806c:j%3===1?0xc0b197:0x988a71;
    const d=.056+r()*.101,t=.046+r()*.062;
    const f=point(a-d,b-t,.017),p=point(a-d*.363,b+t,.022);
    const q=point(a+d,b+.48*t,.018),m=point(a+.63*d,b-t*.91,.024);
    const top=point(a,b,h+.016);
    for(const side of [[f,p],[p,q],[q,m],[m,f]])k.face(...side,top,null,col,null,.65);
  }
  if(i!==2)return;
  const a=x+3.41,b=z+.479;
  const low=land.ground(a-.536,b),high=land.ground(a+.536,b);
  const tilt=Math.atan((high-low)/1.072);
  land.stop(a,b-.119,1.847,.537,1.181);
  yield* bicycle(frame(k,[a,(low+high)*.5+.029,b],0,.223,tilt));
}
