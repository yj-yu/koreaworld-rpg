import {door,panes,plate,pebble,vent,plaster,brick,timber} from './north-chilbo-paint.js';
import {cover} from './north-chilbo-roof.js';

// A cut into the uphill bank keeps the verandas level and limits
// the number of steps on the seaward side of each house.
export function home([n,x,z,W,D],read){
  const w=W*.5,d=D*.5,h=3.372+n%3*.091;
  const edge=s=>read(x+s*w,z+d);
  const y=Math.max(Math.max(edge(1),edge(-1))+.25,
    (edge(1)+edge(-1))*.5+.527,read(x,z-d)-.845);
  const stone=[0xede1d3,0xf2e4cf,0xe0d3c1,0xe7dacd][n%4];
  const post=[0xb7a69b,0xc2ae95,0xbab4ac][n%3];
  const slate=[0x948681,0x968273,0x918d8d,0x827778,0xa79787][n%5];
  const sign=n%2?1:-1,lip=d+1.583;
  return {n,x,z,w,d,y,h,stone,post,slate,sign,lip,rise:d*.504};
}
function leaf(k,i,u,z,room){
  if(room){
    k.box(u,1.187,z+.019,1.265,2.395,.108,0xe1d3b9);
    k.front(u,1.178,z+.083,1.111,2.337,0xffffff,door);
    k.box(u+.392,1.016,z+.128,.068,.232,.071,0x61452c);
    k.front(u+.825,2.143,z+.05,.241,.33,0xffffff,plate(room));
  }else{
    k.box(u,1.472,z+.023,1.921,1.915,.127,0xe1d4bf);
    k.front(u,1.492,z+.093,1.741,1.742,0xffffff,panes[i]);
    k.box(u,.563,z+.081,1.982,.105,.216,0xc0afa2);
  }
}
export function* house(k,q,block){
  const {n,x,y,z,w,d,h,rise,lip,stone,post,sign}=q;
  k.place(x,y,z,0);
  block(x,y-2.12,z,2*w+.095,2*d+.131,2.385+h+rise);
  k.box(0,-1.096,.017,2*w+.095,2.162,2*d+.092,0xac9e89,pebble);
  k.box(0,h*.5,0,2*w,h,2*d,stone,plaster);
  k.box(0,h-.218,0,2*w+.227,.378,2*d+.228,0x70513e,timber);
  k.box(0,-.074,0,2*w+.177,.136,2*d+.179,post);
  for(const s of [-1,1]){
    for(let j=-1;j<=1;j++){
      const a=w+.046,l=.961,t=1.763,v=j*1.721;
      k.face([s*a,t,v+l*.5],[s*a,t,v-l*.5],[s*a,t+.806,v-l*.5],[s*a,t+.806,v+l*.5],
        0xfff6e3,vent);
      k.front(s*2.091+j*1.669,1.72,-d-.068,1.336,1.375,0xf1f1ee,panes[(j+n+1)%4]);
    }
    k.box(s*w,h*.47,d,.267,h*.96,.272,post);
  }
  for(let i=0;i<5;i++){
    const u=(2-i)*w*.374*sign;
    const number=i===0?n:(i===4&&n<7?n+1:0);
    leaf(k,(n+i)%4,u,d,number);
  }
  yield;
  const gap=lip-d;
  k.box(0,-1.022,d+gap*.5,2*w,1.847,gap,0xeae2d8,brick);
  k.box(0,-.057,d+gap*.5,2*w+.182,.135,gap+.173,0xc59580);
  k.box(0,-.021,lip+.073,2*w+.267,.067,.151,0xe3c5b0);
  for(let j=-2;j<=2;j++){
    const u=j*(w-.185)*.5,v=lip-.256;
    k.box(u,h*.461,v,.234,h*.924,.24,post,plaster);
    k.box(u,.125,v,.312,.25,.304,0x9a9088);
    k.box(u,h-.574,v,.394,.23,.363,post);
    block(x+u,y,z+v,.294,.284,h);
  }
  k.box(0,h-.411,lip-.256,w*2+.172,.314,.298,post);
  k.box(0,h-.378,d+.06,w*2+.06,.103,.155,0x925a37);
  yield;
  yield* cover(k,q);
  k.place(0,0,0,0);
}
