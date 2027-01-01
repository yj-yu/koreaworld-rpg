import {shaft} from './north-pegae-tube.js';
import {grain} from './north-foreshore-twine.js';

// Local x runs from the squared transom to the raised bow. Each
// station gives half the width, the bottom rise and the sheer line.
const shape=[
  [-2.196,.396,.092,.611],[-1.719,.564,.043,.559],[-1.15,.649,.009,.515],
  [-.42,.695,0,.503],[.43,.671,.004,.529],[1.107,.571,.037,.577],
  [1.629,.41,.116,.644],[1.994,.232,.224,.716],[2.308,.026,.371,.839]
];
const sides=[-1,1],rail=0x8b694f,brace=0x655143;
export function ribs(i,f,t,out=0){
  const [u,w,y,h]=shape[i],x=u+Math.max(u-1.379,0)*t*.113;
  const z=w*(.45+.55*Math.sqrt(t))+out;
  return [x,y+(h-y)*t,f*z];
}

export function boat(k){
  const boards=[0x503c2f,0x5d4535,0x725440,0x634936,0x835a41,0x38484b];
  for(let f of sides){
    for(let i=1;i<shape.length;i++){
      for(let j=0;j<6;j++){
        const a=j/6,b=(j+1)/6;
        const p=(i,t)=>ribs(i,f,t,(t-a)*.047);
        k.face(p(i-1,a),p(i,a),p(i,b),p(i-1,b),boards[j],grain,.79);
      }
      shaft(k,ribs(i-1,f,1),ribs(i,f,1),.049,rail,5);
      shaft(k,ribs(i-1,f,.829,.014),ribs(i,f,.829,.014),.019,0xd6c3a0);
    }
    for(let i=0;i<shape.length-1;i++){
      const a=t=>ribs(i,f,t,-.036);
      shaft(k,a(.01),a(.41),.039,brace);
      shaft(k,a(.41),a(.963),.039,brace);
    }
  }
  for(let i=1;i<shape.length;i++){
    k.face(ribs(i-1,1,0),ribs(i,1,0),ribs(i,-1,0),ribs(i-1,-1,0),0x564b3d,grain);
    shaft(k,ribs(i,-1,0),ribs(i,1,0),.046,brace);
  }
  for(let i of [0,shape.length-1]){
    k.face(ribs(i,1,0),ribs(i,-1,0),ribs(i,-1,1),ribs(i,1,1),0x71533d,grain);
    shaft(k,ribs(i,1,1),ribs(i,-1,1),.047,rail);
  }
  // Seats and the long floorboards are set into the ribs.
  for(let i=-2;i<=2;i++)k.box(-.15,.105,i*.118,2.58,.036,.112,0x917057,grain);
  for(const i of [1,3,5]){
    const [x,w]=shape[i];
    k.box(x,.336,0,.287,.059,1.74*w,0x94745a,grain);
  }
  for(const f of sides){
    k.box(.277,.538,.681*f,.096,.23,.057,0x453123);
    shaft(k,[.273,.605,.656*f],[.273,.605,.709*f],.028,0x444748,6,.027,true);
  }
  shaft(k,[-1.42,.425,.27],[1.712,.563,-.404],.031,0xc18f58,6,.023,true);
  k.face([-1.447,.386,.379],[-1.07,.406,.281],[-1.043,.452,.144],
    [-1.51,.439,.192],0xc3905c,grain);
}
