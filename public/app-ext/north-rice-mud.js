import {series} from './north-rice-ink.js';
import {flood} from './north-rice-tread.js';
import {stands} from './north-rice-gesture.js';
const {cos,sin,PI}=Math;

// The water takes a tint with the furrows at harvest. The short
// curved strokes left by the boots turn into darker impressions.
export function* waterlines(k,work){
  const random=series(3105),p=work.point;
  for(const [x,z,a] of stands){
    for(const s of [-1,1]){
      const u=x+s*(.159*cos(a)+.08*sin(a));
      const v=z+s*(.08*cos(a)-.159*sin(a));
      for(let j=0;j<3;j++){
        const y=flood+.009+j*.005,alpha=random()*PI,r=.142+j*.131;
        const ring=(i,d)=>p(u+(r+d)*cos(alpha+i*.298),y,v+(r+d)*.754*sin(alpha+i*.298));
        for(let i=0;i<16;i++){
          if((i+j)%7<2)continue;
          const tint=j===1?(i>4?0xbdd4d1:0xf3e8cd):0x887d5a;
          const w=.011+.019*random();
          k.face(ring(i,w),ring(i,0),ring(i+1,0),ring(i+1,.015),tint);
        }
        yield;
      }
    }
    for(let j=0;j<3;j++){
      for(let i=0;i<23;i++){
        const x0=x-1.045+random()*2.16,z0=z-1.314+random()*2.12;
        const w=.024+.251*random(),y=flood+.015+.009*j;
        const tint=random()<.46?0xe9ebcf:0x7e7a62;
        k.face(p(x0,y,z0),p(x0+w*.46,y,z0-.024),p(x0+w,y,z0),
          p(x0+w*.542,y,z0+.017),tint);
      }
      yield;
    }
  }
}
