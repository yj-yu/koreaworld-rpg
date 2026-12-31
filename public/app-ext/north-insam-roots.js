// Narrow neck, forked storage roots, long side branches and a fan
// of fine rootlets. Keep the origin on the neck between the fingers.
import {rings} from './north-arm-poses.js';
import {sides} from './north-insam-bays.js';

const honey=0xe7b363,wheat=0xffdc94,ivory=0xffe5ab;
const {sin,cos}=Math;
export function root(k,d){
  rings(k,[
    [.009*d,-.144,.012,.021,.019],[.005*d,-.119,.012,.03,.022,honey],
    [0,-.083,.007,.033,.029,wheat],[.002*d,-.052,0,.028,.021,ivory],
    [0,-.031,0,.015,.016,honey],[0,.018,0,.014,.012,wheat],
    [.006,.029,0,.019,.018,honey],[.008,.052,-.002,.009,.009,ivory]
  ],8);
  for(const s of sides){
    const x=s*(s===d?.066:.091);
    rings(k,[
      [x,-.237,.027*s,.006,.005],[x*.813,-.213,.021*s,.013,.011,honey],
      [x*.41,-.171,.014*s,.013,.012,wheat],[x*.37,-.139,.004,.02,.017,ivory],
      [.015*s,-.108,.013,.017,.014,wheat]
    ],7);
    for(let i=0;i<14;i++){
      const a=i*.76+1.27*d,b=i%3;
      const length=.084+.065*sin(a*.371)**2;
      const point=(t,w)=>{
        const m=x*(.413+.577*b*.5)+.046*t*sin(a+.74*t);
        const h=-.16-.031*b-length*t;
        const z=.01*s+.044*t*cos(a-.861*t);
        return [m+.0041*w*(1-.72*t),h,z];
      };
      for(let j=0;j<4;j++){
        k.face(point(.25*j,-1),point(.25*j,1),point(.25*(j+1),1),
          point(.25*(j+1),-1),i%2?ivory:honey);
      }
    }
  }
}
