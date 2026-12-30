// Only the first three hedges need folded leaves. Set their stems on
// the actual surface of the cut, with a pale midrib against the sun.
import {seed} from './north-tungam-paint.js';
import {tuft,tip} from './north-tungam-shoot.js';
import {crown,row} from './north-tungam-hedge.js';
import {plots} from './north-tungam-rows.js';

const {sin,cos,ceil,abs}=Math;
export function blade(k,x,y,z,r,a,col,rise=.48){
  const c=cos(a),s=sin(a),h=rise*r;
  const edge=t=>[x+r*(.476*c-.204*t*s),y+h*.551+r*.069,z+r*(.476*s+.204*t*c)];
  const start=[x,y,z],tip=[x+c*r,y+h,z+s*r],rib=[x+.51*c*r,y+.394*h,z+.51*s*r];
  k.face(start,edge(-1),tip,rib,col,null,.81);
  k.face(tip,edge(1),start,rib,col,null,.79);
}
export function* tips(k,read){
  const r=seed(87658);
  for(const [i,a,b]of plots()){
    if(i>14)break;
    const n=ceil((b-a)/(i<3?1.386:2.581));
    for(let j=0;j<n;j++){
      const x=a+(.32*r()+j+.34)*(b-a)/n,z=row(x,i),y=read(x,z)+crown(x,i);
      const d=.44*r()-.22;
      const shape=side=>[x+side*.51,y-.261,z+d+side*.253];
      const top=side=>[x+side*.49,y+.155,z+d+.166+side*.237];
      k.face(shape(-1),shape(1),top(1),top(-1),0xe9efcc,tuft,.684);
      if(i<3&&abs(x)<23){
        const m=i===0?10:6;
        for(let p=0;p<m;p++){
          const w=x+r()*1.187-.593,h=y-.101+.146*r();
          const v=z+r()*.639-.256;
          k.front(w,h+.079,v,.123,.197,0xe1ebbd,tip,.66);
          if(i===0||p<3){
            const a=r()*6.283;
            blade(k,w,h,v,.105+.081*r(),a,0x72943b);
            blade(k,w,h,v,.128,a+2.82,0x8fab46,.774);
          }
        }
      }
      if(j%12===0)yield;
    }
  }
}
