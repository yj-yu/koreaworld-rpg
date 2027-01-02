import {shaft} from './north-pegae-tube.js';
import {deep,rubber,rim,ink,pearl} from './north-sokhyon-paint.js';

const {sin,cos,PI}=Math;
export const axles=[-2.851,3.093];

export function wheels(k,contact){
  for(const x of axles)for(const f of [-1,1]){
    const z=f*.998,y=contact(x,z)+.4894,front=x>0;
    const pt=(t,r,d)=>[x+cos(t)*r,y+sin(t)*r,z+f*d];
    const rimLine=[[-.182,.434],[-.134,.482],[.102,.482],[.151,.44],[.158,.346],[.134,.306],
      [.154,.293],[.157,.274],[front?.107:.013,.242],[front?.173:.065,.184]];
    const colors=[deep,rubber,0x292932,rubber,0x18181d,rim,pearl,ink,rim];
    // Tread, moulded sidewall, two rims and a recessed rear dish.
    for(let j=0;j<18;j++){
      const a=j*PI/9,b=(j+1)*PI/9;
      for(let i=0;i<colors.length;i++){
        const [u,r]=rimLine[i],[v,s]=rimLine[i+1];
        k.face(pt(a,r,u),pt(b,r,u),pt(b,s,v),pt(a,s,v),colors[i]);
      }
      k.face([x,y,z-.182*f],pt(b,.434,-.182),pt(a,.434,-.182),null,deep);
      const w=front?.173:.065;
      k.face([x,y,z+w*f],pt(b,.184,w),pt(a,.184,w),null,rim);
    }
    for(let j=0;j<8;j++){
      const a=j*PI/4,w=front?.174:.066;
      const p=pt(a,.15,w),q=pt(a,.15,w+.024);
      k.face(p,pt(a+.133,.155,w),pt(a,.173,w),null,deep);
      shaft(k,p,q,.024,ink,4,.02,true);
    }
    const h=front?.146:.064;
    shaft(k,[x,y,z+f*h],[x,y,z+f*.194],.119,front?pearl:rim,10,.101,true);
    shaft(k,[x,y,z+f*.192],[x,y,z+f*.212],.081,ink,9,.079,true);
  }
}
