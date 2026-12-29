// Static roadsters on northern streets. The carrier, chain guard,
// head tube and basket all follow the slope between the two axles.
import {rod,ring} from './north-moorings.js';

const {PI,sin,cos}=Math;
const sides=[-1,1],ash=0xcac8b9,iron=0x46585a,heat=0x5c3626;

export function bicycle(kit,level,x,z,color){
  const a=level(x-.539,z)+.365,b=level(x+.539,z)+.365;
  const p=(u,y,d=0)=>[x+u,(a+b)*.5+(b-a)*u/1.078+y,z+d];
  const tube=(l,r,radius,c)=>rod(kit,p(...l),p(...r),radius,c);
  const silver=0xc3c5bc,black=0x25282b;
  const rear=[-.539,0],axle=[.539,0],seat=[-.21,.491],gear=[-.074,-.049];
  const head=[.325,.54],stem=[.269,.713];
  for(const s of sides){
    const x0=x+s*.539,y=s<0?a:b;
    ring(kit,x0,y,z,.336,.031);
    for(let i=0;i<10;i++){
      const r=PI*i/5;
      const t=j=>[x0+.307*cos(j),y+.307*sin(j),z];
      rod(kit,t(r),t(r+PI/5),.009,silver);
      rod(kit,[x0,y,z+.028*(i%2?1:-1)],t(r),.004,ash);
    }
    const d=s*.051;
    tube([...rear,d],[...seat,d],.013,color);
    tube([...rear,d],[...gear,d],.014,color);
    tube([...axle,d],[.354,.441,d],.014,color);
    tube([-.539,0,d],[-.659,.411,d],.011,iron);
    tube([-.736,.413,d],[-.29,.413,d],.016,black);
    tube([...stem,d],[.224,.71,s*.27],.018,silver);
    tube([.224,.71,s*.27],[.087,.704,s*.27],.021,black);
  }
  tube(gear,head,.023,color);
  tube([.325,.51],seat,.021,color);
  tube(gear,seat,.026,color);
  tube([.364,.437],stem,.022,silver);
  tube(seat,[-.213,.573],.023,silver);
  kit.box(...p(-.218,.552),.272,.065,.175,heat);
  kit.box(...p(-.311,-.073,.068),.616,.108,.034,iron);
  tube([-.074,-.049,.104],[-.153,-.161,.104],.018,silver);
  kit.box(...p(-.153,-.179,.153),.092,.033,.14,black);
  tube([-.158,.04,.032],[-.264,-.397,.261],.014,iron);
  kit.box(...p(.512,.393),.245,.028,.336,black);
  for(const h of [.503,.629]){
    tube([.39,h,-.167],[.39,h,.167],.009,iron);
    tube([.637,h,-.167],[.637,h,.167],.009,iron);
  }
  for(const s of sides){
    for(let k=0;k<4;k++){
      const u=.392+k*.081;
      tube([u,.409,s*.167],[u,.632,s*.167],.007,iron);
    }
    tube([.384,.629,s*.167],[.642,.629,s*.167],.012,black);
  }
}
