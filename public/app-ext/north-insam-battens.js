import {point} from './north-insam-tiles.js';
import {roofs,main} from './north-insam-bays.js';

// Dark, slightly raised caps on the folds and pale timber ends
// under the four eaves. Shorten the rows towards each ridge.
export function* caps(k){
  for(const q of roofs){
    for(let d=0;d<4;d++){
      const w=d%2?q.d:q.w,n=Math.ceil((w+1)*4.416);
      const at=(j,t,v)=>{
        const [x,h,z]=point(q,d,j/n,t);
        return [x,h+v,z];
      };
      for(let j=0;j<n;j++){
        const m=j+.48,lift=q===main?.053:.036;
        for(let t=1;t<5;t++){
          const a=at(m-.212,t,lift),b=at(m+.212,t,lift);
          const col=j%3?0x434548:0x4c4f4f;
          k.face(a,b,at(m+.212,t+1,lift),at(m-.212,t+1,lift),col);
        }
        const l=at(m-.171,1,-.219),r=at(m+.171,1,-.219);
        const c=d%3?0xd8bf99:0xf1e5d1;
        k.face(l,r,[r[0],r[1]+.123,r[2]],[l[0],l[1]+.123,l[2]],c);
        k.face(r,l,at(m-.154,2,-.204),at(m+.154,2,-.204),0x694634);
        if(j%12===0)yield;
      }
    }
  }
}
