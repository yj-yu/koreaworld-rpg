// Light and dark checks on the grower's jumper, and a belted
// teal coat with a turned collar on the visitor.
import {rings} from './north-arm-poses.js';
import {sides} from './north-insam-bays.js';
import {portrait} from './north-kimchaek-kit.js';

export const umber=0x382927,teal=0x286262,ivory=0xffeac0;
export const skin=[0xd09870,0xe3a780];
const cloth=0xd2b995;
function checks(k){
  const band=(u,y,v)=>[.214*Math.sin(u),y,(.149+v)*Math.cos(u)+.006];
  for(const d of sides)for(let i=0;i<10;i++){
    const a=(i-5)*.297,b=a+.299,s=d<0?Math.PI:0;
    for(const h of [.102,.223,.339]){
      const col=h===.223?0x755a47:umber;
      k.face(band(a+s,h,0),band(b+s,h,0),band(b+s,h+.019,0),band(a+s,h+.019,0),col);
    }
    const m=.5*(a+b)+s;
    if(i%2===0){
      k.face(band(m-.113,.128,.006),band(m-.113,.213,.006),
        band(m+.113,.213,.006),band(m+.113,.128,.006),0x976f54);
    }
    k.face(band(m-.083,.289,.009),band(m,.251,.009),
      band(m+.083,.289,.009),band(m,.329,.009),umber);
  }
}

export function coat(k,i){
  const c=i?teal:cloth;
  rings(k,[
    [0,i?-.277:-.038,0,i?.238:.205,.153],
    [0,.02,0,.207,.151,c],[0,.106,.005,.195,.136,i?0x173f3d:umber],
    [0,.33,.008,.207,.139,c],[0,.439,.013,.214,.122,c],
    [0,.488,.021,.081,.078,i?ivory:umber],[0,.573,.017,.063,.064,skin[i]]
  ],14);
  if(!i){checks(k);return;}
  for(const s of sides){
    k.face([s*.103,.477,.082],[s*.151,.43,.101],
      [s*.023,.29,.164],[0,.349,.166],ivory);
    k.face([s*.088,.016,.157],[s*.184,.046,.11],
      [s*.183,.013,.114],[s*.101,-.021,.154],0x7ba593);
  }
  for(let j=0;j<3;j++)k.box(.014,.129+.054*j,.155,.015,.017,.008,ivory);
}

export function face(k,i){
  portrait(k,skin[i],i?0:2);
  if(!i)rings(k,[[0,.089,-.034,.098,.102],[0,.116,-.028,.088,.089,0x413738],
    [0,.162,-.029,.049,.056,0x695854]],11);
}
