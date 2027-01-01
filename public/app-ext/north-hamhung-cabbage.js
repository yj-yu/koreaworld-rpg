import {frame} from './north-kimchaek-kit.js';

const {cos,sin,PI}=Math;
const outside=[0x6f9144,0x8c9c41,0x697f3b,0x98ae54];
const heart=[0xf3eed2,0xe8eace,0xced9b3,0xe3e5c2];
const ribs=[0xecebdc,0xdedec6,0xf6f0db,0xd5dcca];

// Each cabbage lies on its side. Positive Z points to the cut stalk.
// Nine unequal ribs cup the core and flare into curled leaves.
function napa(k,n,scale){
  const turn=n*1.72;
  function point(i,r,z){
    if(i===9)i=0;
    const a=turn+2*PI*i/9+1.323*z;
    const w=.102*r*scale*(1+.035*sin(i*11+n));
    const base=z>.136?.006*sin(n+7*i):.004*cos(n+i);
    return [w*cos(a)+.067*z*sin(n*7),.984*w*sin(a)+.048*z*cos(n),z+base];
  }
  const wrap=j=>outside[(n+j)%4],pale=j=>heart[(n*3+j)%4];
  for(let i=0;i<9;i++){
    const R=(a,b)=>point(i,a,b),L=(a,b)=>point(i+1,a,b);
    const end=R(.209,.183),next=L(.209,.183);
    k.face([0,0,.191],end,next,null,i%3?0xddd3a5:0xc7b989);
    const B=R(.785,.149),C=L(.785,.149);
    k.face(end,B,C,next,ribs[(n+3*i)%4],null,.777);
    const bud=point(i+.5,.622,.173);
    const rim=point(i+.46,.944,.127);
    if(i%3!==1){
      k.face(end,point(i+.188,.812,.149),bud,null,0xf1eee0);
      k.face(bud,point(i+.789,.811,.151),next,null,pale(i));
      k.face(point(i+.044,.819,.149),rim,point(i+.901,.813,.149),bud,
        (i+n)%5===0?0xacc576:0xeaedcf);
    }
    k.face(B,R(1,.068),L(1,.068),C,pale(i));
    k.face(R(1,.068),R(.852,-.111),L(.852,-.111),L(1,.068),wrap(i));
    k.face(R(.852,-.111),[0,0,-.166],L(.852,-.111),null,pale(i));
    if(i%2===1)continue;
    const sign=i%4===2?1:-1;
    const left=R(.862,.124),right=L(.862,.124);
    const v=point(i+.5,1.103,.047);
    k.face(left,v,right,null,0xf6efd0);
    const mid=point(i+.561,1.024,-.099);
    const a=point(i-.233,.961,-.132),b=point(i+1.167,.954,-.131);
    const t=point(i+.68,.714,-.187+.016*sign);
    const fold=point(i+.04,1.125,-.041);
    k.face(v,fold,a,mid,wrap(i+1));
    k.face(point(i,.951,.114),v,fold,null,pale(i));
    k.face(v,mid,b,null,wrap(n));
    k.face(mid,a,t,null,wrap(i+3));k.face(b,mid,t,null,wrap(i+2));
    k.face(point(i+.38,1.063,.027),point(i+.46,1.08,-.063),
      point(i+.61,1.061,.02),null,pale(i));
  }
}

export function* load(k){
  let n=0;
  for(let j=-1;j<=1;j++){
    for(const s of [-1,1]){
      const q=frame(k,[s*.211,.163,j*.225],s*90);
      napa(q,n++,.989);yield;
    }
  }
  for(let layer=0;layer<3;layer++){
    const m=6-layer,step=.202;
    for(let i=0;i<m;i++){
      const x=(i-(m-1)*.5)*step-.006*layer;
      const y=.352+.174*layer+.007*sin(i*5);
      for(const s of [-1,1]){
        const flip=(n%5===1||n%11===6)?-1:1;
        const q=frame(k,[x+.009*cos(n*53),y+.009*sin(n*3.64),s*(.183-.009*sin(n*5))],(s*flip<0?180:0)+sin(n)*9.3,
          .157*cos(n*34),.163*sin(i+layer));
        napa(q,n++,1+.054*sin(n*6.6));yield;
      }
    }
  }
}
