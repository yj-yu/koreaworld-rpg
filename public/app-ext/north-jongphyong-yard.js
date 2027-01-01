import {base,turn} from './north-jongphyong-moped.js';
import {earth} from './north-jongphyong-paint.js';
import {source,frame} from './north-kimchaek-kit.js';

export function* apron(k,{ground}){
  const {x,y,z,pitch,roll}=base(ground);
  const q=frame(k,[x,y,z],turn,pitch,roll);
  const rand=source(370247);
  q.face([-2.803,0,1.886],[3.041,0,1.886],[3.041,0,-1.853],
    [-2.803,0,-1.853],0xffffff,earth);
  for(const s of [-1,1]){
    for(const side of [false,true]){
      const n=side?13:21;
      const point=(i,t)=>{
        const a=i/n,ray=(.211+.066*Math.sin(a*14+s)+.127*rand())*t;
        const u=side?(s===1?3.041:-2.803)+s*ray:-2.803+5.844*a;
        const v=side?-1.853+a*3.739:s*(s===1?1.886:1.853)+s*ray;
        const p=q.point([u,.001,v]);
        p[1]=p[1]*(1-t)+t*(ground(p[0],p[2])+.009);
        return p;
      };
      let a=point(0,0),b=point(0,1);
      for(let j=1;j<=n;j++){
        const c=point(j,0),d=point(j,1);
        k.face(a,c,d,b,0xefe6d9,[4+j%9*16,5+(j%4)*21,17,22]);
        a=c;b=d;
      }
      yield;
    }
  }
  for(let j=0;j<88;j++){
    const x=rand()*5.706-2.8,z=rand()*3.596-1.825;
    if(Math.abs(x)<1.39&&Math.abs(z)<.929)continue;
    const d=.013+.033*rand();
    q.face([x-d,.002,z],[x+d,.003,z],[x+.341*d,.56*d,z+d],
      null,j%2?0x857667:0xd5c3b2);
    q.face([x+d,.003,z],[x-.19*d,0,z+1.61*d],[x+.341*d,.56*d,z+d],
      null,0x98846c);
    if(!(j%16))yield;
  }
}
