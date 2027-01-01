// Two colours of wall on the opposite side of Food Street. These
// balcony strips, parapets and roof heights are interpretations.
import {slate,curtain,door} from './north-hoeryong-paint.js';

import {pairs,niche,stairs} from './north-hoeryong-casements.js';
const trim=0xe1daca,side=0xbfb69f,both=[-1,1];

// Location of the grouped roofs on the far side in the 2013 image.
// Leave w807388753 through the western gap and w807388754 behind them.
const houses=[
  [-72.7,18.4,18.7,12.2,4,0xdebd9a],[-39.4,18.1,17.4,11.37,4,0xc6d0b7],
  [5.8,18.93,19.3,12.06,5,0xe2b49e],[43.6,14.04,16.9,10.35,4,0xb8d7cf],
  [75.9,14,25.6,10.74,5,0xa3ccbd],[106.8,14.37,24.27,10.74,5,0xb5cfd8],
  [135.2,14.57,21.59,10.67,5,0xb7dcca]
];

function terrace(k,u,y,w,color){
  k.front(u,y+1.42,.046,w,2.81,color,niche);
  k.box(u,y+.073,.398,w+.04,.153,.908,trim);
  for(const d of both)k.box(u+d*(w*.5-.058),y+1.412,.419,.116,2.786,.78,side);
  k.box(u,y+.452,.807,w,.708,.128,color);
  k.front(u,y+.456,.878,w-.31,.396,0x889e98);
  k.box(u,y+.862,.812,w,.104,.184,trim);
  k.box(u,y+1.041,.822,w,.044,.041,0x526465);
}

export function* avenue(k,block,land){
  for(const [i,[x,v,w,d,n,color]]of houses.entries()){
    const y=land(x,v)+.138,h=n*2.83;
    k.place(x,y,v,180);
    const blue=i>3,red=0xff967e;
    k.box(0,h*.5-.404,-d*.5,w,h+.81,d,color);
    k.box(0,.027,-d*.5,w+.147,.811,d+.162,0x808887);
    const count=blue?5:3,size=w/count;
    for(let j=0;j<count;j++){
      const u=(j-(count-1)*.5)*size,stair=Math.abs(u)<.5;
      for(let floor=0;floor<n;floor++){
        const a=floor*2.83;
        if(floor&&blue&&(j===0||j===3)){
          terrace(k,u,a,size*.943,color);
        }else{
          k.front(u,a+1.421,.022,size,2.815,color,stair?stairs:pairs,.931);
        }
        k.front(u,a+1.43,-d-.025,size,2.794,color,stair?pairs:(floor%3?pairs:stairs));
      }
      if(stair){
        k.front(u,1.202,.097,1.79,2.399,0xebdac8,door);
        k.box(u,2.463,.448,2.812,.138,1.129,trim);
      }
    }
    for(const b of both){
      const a=b*(w/2+.014);
      for(let j=0;j<n;j++){
        const y=j*2.83+.916,z=d*.5;
        k.face([a,y,-z-1],[a,y,-z+1],[a,y+1.65,-z+1],[a,y+1.65,-z-1],
          0x98a1a0,curtain);
      }
      k.box(b*(w*.5-.149),h*.5,.071,.264,h,.18,trim);
    }
    k.box(0,h+.072,-d*.5,w+.432,.22,d+.547,trim);
    const rise=blue?.591:1.409;
    for(const b of both){
      const z=b>0?.31:-d-.31;
      for(let j=0;j<count;j++){
        const a=-w*.5+j*size,t=a+size;
        k.face([a,h+.184,z],[t,h+.184,z],[t,h+rise,-d*.5],[a,h+rise,-d*.5],
          blue?0x7392bc:red,slate);
      }
      const e=b*w*.5;
      k.face([e,h+.178,.31],[e,h+.178,-d-.31],[e,h+rise,-d*.5],null,color);
      k.box(e*.642,h+rise-.193,-d*.5,1.427,1.567,1.057,trim);
      k.box(e*.642,h+rise+.652,-d*.5,1.606,.139,1.166,0x62686b);
    }
    block(x,y-.781,v+d*.5,w+.16,d+.16,h+rise+1.36);
    yield;
  }
  k.place(0,0,0,0);
}
