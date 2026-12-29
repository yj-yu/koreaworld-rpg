// Paved apron and kerb returns around the passage.
import {steps} from './north-eojeok-print.js';

export function* grounds(k,block,houses){
  // The game street has 23 cm kerbs. A shallow apron meets their
  // outer edge but stays below the lane itself.
  const bases=[[-55,-35,54,37],[-202,-6,-147,83]];
  for(const [a,b,c,d] of bases){
    k.box((a+c)*.5,-.053,(b+d)*.5,c-a,.256,d-b,0xa49d87);
  }
  const walks=[];
  for(const {u,v,a:w,b:d,yaw} of houses){
    const t=yaw*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    walks.push({u,v,w,d,c,s});
    k.place(u,0,v,yaw);
    for(const side of [-1,1]){
      const z=d+2.356;
      k.box(0,.052,z*side,2*w+2.86,.142,3.272,0x9b9b95);
      for(let i=0;i<10;i++){
        const r=(2*w+2.86)/10,x=i*r-w-1.43;
        const a=z*side-1.62,b=z*side+1.62;
        k.face([x,.126,b],[x+r,.126,b],[x+r,.126,a],[x,.126,a],0xf8f4ea,steps,.9);
      }
    }
    yield;
  }
  return (x,z,y)=>{
    for(const h of walks){
      const a=x-h.u,b=z-h.v;
      const u=Math.abs(a*h.c+b*h.s),v=Math.abs(b*h.c-a*h.s);
      if(u<h.w+1.43&&v<h.d+3.992&&v>h.d+.72)return y+.123;
      if(u<h.w+1.46&&v<h.d+1.07)return y+.122;
    }
    for(const [a,b,c,d] of bases)if(x>a&&x<c&&z>b&&z<d)return y+.075;
  };
}
