// The footway crosses the last two metres of the apron. Keep the
// new slabs above the existing path. Taper to grade on both sides.
import {pavers,floor,granite} from './north-hyoksin-paint.js';
const {max,min,abs}=Math;
export function stages(g){
  function level(u,v){
    const t=max(0,min(1,(13.7-abs(u))/3.16,(35.684-v)/2.514));
    const path=g(u,v)+.108+.023*t;
    const l=max(0,min(1,(5.677-abs(u))/.882,(25.721-v)/4.631));
    return v<21&&abs(u)<4.818?.086:path*(1-l)+.086*l;
  }
  return (u,v)=>{
    if(v>=14.514&&v<=21.018&&abs(u)<4.821)return .086;
    if(v>=20.618&&v<=35.51&&abs(u)<16.82)return level(u,v);
  };
}

export function* paving(k,at){
  const tone=[0xfffaf0,0xeee3da,0xfbf5e6,0xf7f2ed];
  const cols=[-16.81,-14.41,-12.01,-9.61,-7.21,-4.81,-2.405,0,2.405,4.81,7.21,9.61,12.01,14.41,16.81];
  const rows=[20.653,21.713,23.354,24.995,26.636,28.277,29.918,31.559,33.2,34.841,35.479];
  for(let i=1;i<cols.length;i++){
    const a=cols[i-1],b=cols[i];
    for(let j=1;j<rows.length;j++){
      const l=rows[j-1],r=rows[j],walk=j===1||j===10;
      const p=(x,z,h=0)=>[x,at(x,z)+h,z];
      if(j===1&&a>=-4.81&&b<=4.81){
        k.face(p(a,r),p(b,r),p(b,20.993),p(a,20.993),0xebe1d8,floor);
        continue;
      }
      const color=walk?0xacadaa:tone[(i+j*2+Math.floor(i*j*.314))%4];
      k.face(p(a,r),p(b,r),p(b,l),p(a,l),color,walk?granite:pavers);
      if(i===1||i===14){
        const x=i===1?a:b;
        k.face(p(x,l,-.189),p(x,r,-.189),p(x,r),p(x,l),0x9a9088,granite);
      }
      if(walk){
        const z=j===1?l:r;
        k.face(p(a,z,-.198),p(b,z,-.198),p(b,z),p(a,z),0x97897e,granite);
      }
    }
    if(i%3===0)yield;
  }
}
