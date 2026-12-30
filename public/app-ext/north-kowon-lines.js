import {rod} from './north-moorings.js';
import {floor,pitch} from './north-kowon-row.js';
import {recessed} from './north-kowon-flats.js';

function* wire(k,a,b){
  const x=a.x+a.w*.5-.151,u=b.x-b.w*.5+.151;
  k.place(0,0,0,0);
  for(const [p,v]of [[x,a.front],[u,b.front]]){
    k.box(p,6.76,v+.83,.087,.914,.091,0x766455);
    k.box(p,6.511,v+.471,.086,.102,.987,0x625446);
    k.box(p,7.023,v+.629,.105,.078,.985,0x63544a);
    for(const d of [-1,1])k.barrel(p,v+.666+.247*d,
      [[7.027,.069,0x938674],[7.093,.061,0xdad5c5],[7.181,.073]],6);
  }
  for(const j of [-1,1]){
    const at=t=>[x+(u-x)*t,7.146-(1.974+.34*j)*t*(1-t),
      a.front+(b.front-a.front)*t+.666+.247*j];
    for(let i=0;i<8;i++)rod(k,at(i/8),at((i+1)/8),.015,0x544940);
  }
  yield;
}

export function* lines(k,lots){
  for(const [i,a]of lots.entries()){
    if(i>0)yield* wire(k,lots[i-1],a);
    k.place(a.x,a.y,a.front,0);
    const span=a.span;
    for(let b=0;b<a.bays;b++){
      if(!recessed(i,b))continue;
      const x=(b-(a.bays-1)*.5)*span;
      for(let j=0;j<a.n;j++){
        if((b+j*3+i)%4)continue;
        const y=floor+j*pitch+1.083;
        k.box(x,y,.903,1.383,.114,.244,0x7f7052);
        k.box(x,y+.074,.908,1.426,.036,.276,0xc7ab7a);
        for(const d of [-1,1]){
          k.box(x+d*.454,y-.091,1.047,.054,.324,.059,0x605856);
        }
      }
    }
    yield;
  }
}

export function* plants(k,lots){
  for(const [i,a]of lots.entries()){
    k.place(a.x,a.y,a.front,0);
    for(let b=0;b<a.bays;b++)for(let j=0;j<a.n;j++){
      if((b+j*3+i)%4||!recessed(i,b))continue;
      const x=(b-(a.bays-1)*.5)*a.span,y=floor+pitch*j+1.152;
      for(let e=-6;e<=6;e++){
        const u=x+e*.102,h=y+.151+.157*Math.cos(e*1.547+j)**2;
        k.face([u-.069,y,.821],[u+.071,y,.914],[u+.139,h,.814],null,0x426141);
        k.face([u,y,.883],[u+.045,y,.906],[u-.175,h+.043,1.142],null,0x53783f);
        if(e%3===0)k.box(u,h-.017,.871,.078,.053,.063,e?0xd16e5c:0xffcb84);
      }
      yield;
    }
  }
}
