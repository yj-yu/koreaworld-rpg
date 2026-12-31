import {shaft} from './north-pegae-tube.js';

const iron=0x425560,stone=0x91867b,edge=0xeddfc8;
// A straight flight in the saddle would end at the neighbouring wall.
// Turn at a deep landing and come down parallel with the windows.
export function turn(k,x,h,z,b,ground,block,tread){
  const a=b*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const U=(u,v)=>x+c*u-s*v,V=(u,v)=>z+s*u+c*v;
  k.box(0,-1.137,1.601,3.134,2.274,3.141,stone);
  k.box(0,-.069,1.601,3.169,.155,3.16,0xbdb1a1);
  tread(x,z,c,s,.023,3.173,h+.008,1.567);
  for(const v of [1.245,2.153,3.087])k.box(-1.345,.493,v,.076,1.022,.073,iron);
  for(const u of [-1.391,0,1.465])k.box(u,.493,3.087,.073,1.022,.073,iron);
  for(const y of [.519,1.019]){
    k.box(0,y,3.087,2.937,.071,.073,iron);
    k.box(-1.345,y,2.168,.078,.071,1.874,iron);
  }
  for(const [u,v,w,d]of [[-1.345,2.168,.127,1.973],[0,3.087,2.992,.109],[1.294,1.251,.174,.156]]){
    block(U(u,v),h-1.422,V(u,v),w,d,u===1.294?4.12:2.472,b);
  }
  const start=1.567,step=.326,center=2.188;
  let n=7,drop;
  for(let j=0;j<6;j++){
    const f=start+n*step;
    drop=h-ground(U(f,center),V(f,center));
    n=Math.max(1,Math.ceil(drop/.161));
  }
  const rise=drop/n,end=start+step*n;
  for(let j=1;j<=n;j++){
    const l=start+(j-1)*step,H=-j*rise;
    k.box(l+step/2,H-.795,center,step,1.59,1.933,stone);
    k.box(l+step-.052,H-.027,center,.114,.063,1.946,edge);
    tread(U(0,center),V(0,center),s,-c,l,l+step,h+H+.004,.964);
  }
  for(const v of [center-.887,center+.887]){
    for(let j=0;j<=3;j++){
      k.box(start+(end-start)*j/3,.406-drop*j/3,v,.075,1.232,.071,iron);
    }
    for(const y of [.519,1.019])shaft(k,[start,y,v],[end,y-drop,v],.05,iron,5);
    const f=(start+end)/2;
    block(U(f,v),h-drop-.22,V(f,v),end-start+.08,.133,1.318+drop,b);
  }
}
