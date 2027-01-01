import {portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

export const sun=0xc8845b,sleeve=0x41434e,denim=0x2c3343;

// Animate this group from the neck. The cords follow the cheek
// and stay under the brim when the picker looks down.
export function bonnet(k,rose){
  portrait(k,sun,rose?0:2);
  const edge=0xe2dac6,cloth=0xf0f5ea;
  for(const s of [-1,1]){
    rod(k,[s*.084,-.024,.079],[s*.101,-.009,.005],.004,edge);
    rod(k,[s*.078,-.073,.071],[s*.101,-.009,.001],.004,edge);
    k.face([0,-.021,.136],[s*.095,-.016,.073],
      [s*.089,-.081,.074],[0,-.087,.137],cloth);
    k.face([0,-.087,.137],[s*.089,-.081,.074],
      [s*.05,-.117,.052],[0,-.126,.078],0xc7d8cf);
    for(const a of [-.066,-.044]){
      rod(k,[0,a,.14],[s*.081,a,.087],.0028,0xbcd1c8);
    }
  }
  if(rose){
    // A narrow band around the bun above the collar.
    rings(k,[[0,-.03,-.117,.076,.055],[0,-.008,-.117,.091,.057,0x593345],
      [0,.018,-.112,.098,.056,0x302732]],9);
    return;
  }
  rings(k,[[0,-.032,-.11,.081,.065],[0,.05,-.082,.109,.091,0x3b2d28],
    [0,.109,-.03,.121,.115,0x372a27]],10);
  for(let j=0;j<4;j++){
    const x=-.029+.012*j;
    rod(k,[x,-.032*j,-.159],[x+.012,-.056-.036*j,-.148],.023,0x4a3230);
  }
  rings(k,[[0,.055,-.012,.127,.121],[0,.077,-.012,.292,.283,0xc99453],
    [0,.096,-.012,.293,.281,0xa17647],[0,.111,-.02,.144,.142,0xe9be78],
    [0,.136,-.02,.141,.14,0x765134],[0,.184,-.017,.125,.128,0xc79151],
    [0,.216,-.006,.079,.081,0xd9a25f]],16);
  for(let j=0;j<16;j++){
    const t=j*Math.PI/8,x=Math.cos(t),z=Math.sin(t);
    rod(k,[.148*x,.112,.145*z-.02],[.281*x,.098,.274*z-.013],.0044,0xf5d190);
  }
  k.box(.132,.12,-.086,.077,.047,.045,0x794c39);
}
