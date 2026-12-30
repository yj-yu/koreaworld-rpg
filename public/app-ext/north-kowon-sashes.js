import {floor,pitch} from './north-kowon-row.js';
import {recessed} from './north-kowon-flats.js';
import {wall} from './north-kowon-paint.js';

export function* sashes(k,a,i){
  const {x,front,span,y,n,bays}=a;
  k.place(x,y,front,0);
  for(let j=0;j<n;j++){
    const h=floor+j*pitch;
    for(let b=0;b<bays;b++){
      const u=(b-(bays-1)*.5)*span;
      if(recessed(i,b)){
        k.box(u,h+1.026,.915,span+.04,.076,.239,0xe0dfd5);
        k.front(u,h+.573,1.033,span-.061,.809,0xe3e0d6,wall,.72);
        k.front(u,h+1.634,.283,.057,1.272,0xe2ded3);
        k.front(u,h+1.803,.29,2.062,.052,0xc0beb4);
      }else{
        const thin=b%6===2;
        const w=thin?.897:1.744,l=thin?.46:.726,t=thin?1.958:1.444;
        const frame=(x,y,w,h)=>k.front(x,y,.259,w,h,0xd2d0c6);
        for(const d of [-1,1])frame(u+d*w*.5,h+l+t*.5,.075,t+.032);
        frame(u,h+l+t,w,.083);frame(u,h+l+t*.73,w,.051);
        if(!thin)frame(u-.169,h+l+t*.5,.056,t);
        k.box(u,h+l-.058,.232,w+.254,.118,.401,0xd1cfc5);
      }
      if(b%9===8)yield;
    }
    yield;
  }
  for(const d of [-1,1]){
    const x=d*(a.w*.5-.299);
    k.box(x,a.roof*.5,.235,.128,a.roof,.131,0x898c88);
    for(let j=0;j<=n;j++)k.box(x,floor+j*pitch-.52,.24,.225,.06,.184,0x636962);
  }
}
