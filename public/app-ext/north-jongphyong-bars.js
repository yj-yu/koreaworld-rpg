import {rod} from './north-moorings.js';
import {frame} from './north-kimchaek-kit.js';
import {steel,chrome,blue,rubber} from './north-jongphyong-wheel.js';

function dial(q,x,y,z,base,r){
  const p=(s,t,a)=>[x+t,y+s*Math.cos(a),z+s*Math.sin(a)];
  const rim=[[r*.82,.073,steel],[r,.05,chrome],[r,-.016,0x6a7274],
    [r*1.02,-.027,chrome],[r*.853,-.043,steel],[r*.818,-.038,base]];
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
    for(let j=0;j<rim.length-1;j++){
      const [s,t,c]=rim[j],[v,w]=rim[j+1];
      q.face(p(s,t,a),p(v,w,a),p(v,w,b),p(s,t,b),c);
    }
    const c=i<4||i>12?0xfff6cf:base;
    q.face(p(r*.818,-.038,b),p(r*.818,-.038,a),p(0,-.055,a),null,c);
    q.face(p(r*.82,.073,a),p(r*.82,.073,b),p(0,.073,b),null,blue);
  }
}
export function* steering(q){
  rod(q,[-.507,.632,0],[-.388,.904,0],.047,blue);
  q.box(-.479,.699,0,.093,.052,.219,steel);
  for(const s of [-1,1]){
    const p=(x,y,z)=>[x,y,z*s];
    rod(q,p(-.607,.257,.081),p(-.551,.484,.082),.021,steel);
    rod(q,p(-.554,.46,.083),p(-.473,.762,.086),.014,chrome);
    rod(q,p(-.509,.596,.083),p(-.454,.777,.089),.027,blue);
    rod(q,p(-.482,.729,.083),p(-.539,.822,.061),.012,steel);
    rod(q,p(-.496,.793,.085),p(-.525,.793,.145),.008,steel);
    q.box(-.535,.793,s*.145,.061,.055,.053,0xed9f39);
  }
  yield;
  dial(q,-.542,.847,0,0xc9d6ce,.093);
  for(const s of [-1,1]){
    const h=frame(q,[-.466,.926,.048*s],0,0,-1.913);
    dial(h,0,0,0,0x699591,.041);
    yield;
  }
  for(const s of [-1,1]){
    const p=(x,y,z)=>[x,y,z*s];
    rod(q,p(-.391,.888,0),p(-.38,.894,.119),.014,chrome);
    rod(q,p(-.38,.894,.119),p(-.341,1.004,.217),.014,chrome);
    rod(q,p(-.341,1.004,.217),p(-.287,1.014,.349),.019,rubber);
    rod(q,p(-.354,1.005,.215),p(-.395,1.013,.235),.009,chrome);
    rod(q,p(-.395,1.013,.235),p(-.357,1.011,.346),.006,chrome);
    q.box(-.331,1.005,s*.239,.069,.057,.05,0x3c4244);
    let a=p(-.353,1.003,.234);
    for(const b of [p(-.477,.988,.203),p(-.508,.879,.129),
      p(-.433,.767,.057),p(-.53,.493,.092),p(-.615,.294,.07)]){
      rod(q,a,b,.004,rubber);a=b;
    }
  }
  yield;
}
