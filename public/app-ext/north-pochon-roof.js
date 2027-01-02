// The slightly raised ends and dark, overlapping boards on the eaves
// carry the silhouette. The colour sheet carries the small seams.
import {tile,boards,lime} from './north-pochon-print.js';
import {frame} from './north-kimchaek-kit.js';
const {ceil,atan,hypot}=Math;

export function* roof(k,w,d,h,colour,brown){
  const X=w*.5+.616,Z=d*.5+.77,R=h+1.495;
  const n=ceil(X/2.022),top=0x504e4e;
  const edge=x=>h+.126*(x/X)**6;
  for(const s of [-1,1]){
    const p=(i,t)=>[(i/n*2-1)*X,(R-h)*(1-t)+edge((i/n*2-1)*X),s*Z*t];
    for(let i=0;i<n;i++){
      for(let j=0;j<2;j++){
        const b=j*.5,t=b+.5;
        const a=p(i,t),r=p(i+1,t);
        k.face(a,r,p(i+1,b),p(i,b),colour,tile);
        k.face(a,r,[r[0],r[1]-.067,r[2]],[a[0],a[1]-.067,a[2]],top);
      }
      const [x,l,z]=p(i,1),[u,m]=p(i+1,1);
      k.face([x,l-.16,z],[u,m-.16,z],[u,m-.064,z],[x,l-.064,z],brown);
      k.face([x,l-.156,z],[u,m-.156,z],[u,m-.145,s*(Z-.81)],[x,l-.145,s*(Z-.81)],0x4a3b31);
      for(let j=0;j<5;j++){
        const a=(j+.489)/5,b=x+(u-x)*a;
        k.box(b,l+(m-l)*a-.186,s*(Z-.344),.081,.078,.591,j%2?brown:0x735543);
      }
    }
    // Raised bargeboards follow the two outer pitches.
    const run=hypot(Z,R-h);
    for(const side of [-1,1]){
      const t=frame(k,[side*(X-.038),R+.124,0],0,-s*atan((R-h)/Z));
      t.box(0,.046,s*run*.506,.135,.139,run*1.033,0x575453);
      t.box(0,-.103,s*run*.5,.16,.168,run*1.023,brown);
    }
    const x=s*w*.5;
    k.face([x,h-.039,-d*.5],[x,h-.039,d*.5],[x,R-.062,0],null,0xe8d9bb,lime);
    k.box(x,h+.47,0,.14,1.17,.14,brown,boards);
    k.box(x,h+.225,0,.181,.112,d*.72,brown);
    yield;
  }
  const m=ceil(2*X/.892);
  for(let i=0;i<m;i++){
    k.box((i+.5-m*.5)*2*X/m,R+.036+.126*((i+.5-m*.5)*2/m)**6,0,2*X/m-.005,.159,.274,i%3?top:0x615f5c);
  }
}
