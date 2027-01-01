import {rod} from './north-moorings.js';
import {straw,cloth} from './north-jongphyong-straw.js';
const {sin,cos}=Math;
const rodTone=0x8d6e4d,twine=0xc4aa75;

export function* hung(q){
  for(const s of [-1,1]){
    rod(q,[-1.276,1.218,s*.923],[1.216,1.253,s*.933],.029,rodTone);
    const a=s*.476,b=s*1.147;
    q.face([a,.116,.961],[b,.038,.924],[b,1.281,.935],
      [s*.511,1.257,1.017],0xeaca96,straw,.78);
    q.face([b,.076,.924],[b,.048,-.941],[b,1.253,-.939],
      [b,1.282,.944],0xdbcbad,straw,.87);
    rod(q,[b,.046,.924],[b,.056,-.945],.021,rodTone);
    rod(q,[a,.123,.976],[s*.511,1.264,1.022],.021,rodTone);
    for(let j=0;j<4;j++){
      const h=.149+j*.289;
      rod(q,[a,h,1.001],[b,h-.058,.961],.007,twine);
      rod(q,[s*1.17,h,-.921],[s*1.17,h-.049,.932],.008,twine);
    }
    yield;
  }
  q.face([-1.126,.058,-.908],[1.101,.058,-.908],
    [1.129,1.315,-.916],[-1.126,1.301,-.916],0xccae80,straw);
  // The front sheet is loose at the bottom. Let light in at the sides.
  const hem=j=>.286+.031*cos(j)+.062*sin(j*1.872);
  const point=(j,t)=>{
    const x=(j/10-.5)*(1.086-.182*t)-.057*t;
    return [x,1.27*(1-t)+hem(j)*t,.921+.051*sin(j*1.76)+.068*t];
  };
  for(let j=0;j<10;j++){
    const a=point(j,1),b=point(j+1,1);
    const [x,y,w,h]=cloth;
    q.face(a,b,point(j+1,0),point(j,0),0xc2cfd2,[x+j*w*.1,y,w*.1,h],.81);
    rod(q,a,b,.009,twine);
  }
  q.box(-.568,.139,.226,.531,.261,.532,0x906947);
  q.box(-.564,.291,.224,.543,.053,.548,0xb89869);
  yield;
}
