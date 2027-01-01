import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
const twine=0x574432,pale=0xe5d9bd,black=0x201f20;

// Each wrapper swells between two ties. One side of the pack
// hangs over the plank and the knots gather at the far end.
function parcel(k,[x,y,z,w,h,d,pigment,angle,cord]){
  const a=frame(k,[x,y,z],angle);
  rings(a,[[0,-h*.861,0,.69*w,.781*d],
    [-.018,-h*.544,.014,.956*w,.98*d,pigment],
    [.021,h*.254,-.015,w,d,pigment],
    [.004,h*.773,.011,.832*w,.892*d,pigment],[0,h,0,.52*w,.514*d,pigment]],10);
  for(const sign of [-1,1]){
    const v=sign*.345*d;
    const loop=[[-w*.956,.55*h,v],[-w*.53,1.02*h,v],
      [w*.52,h*1.031,v],[.977*w,h*.565,v],[w,-h*.624,v]];
    loop.unshift([-w,-h*.682,v]);
    for(let i=1;i<loop.length;i++)rod(a,loop[i-1],loop[i],.012,cord);
  }
  const e=w*.996;
  const knot=frame(a,[e,.018,0],0,0,.478);
  knot.box(0,0,0,.093,.069,.102,cord);
  for(const sign of [-1,1]){
    const z=sign*.112;
    knot.face([0,.03,.009],[.026,-.033,0],[.102,-.034,z],[.091,.054,z],pigment);
  }
}
export function* parcels(k){
  for(const row of [
    [-.364,.24,.034,.351,.226,.505,0x9d917e,7,black],
    [.248,.242,.028,.39,.234,.522,0xd4ceba,-12,twine],
    [.575,.264,-.184,.196,.176,.357,0x896a44,-16,pale],
    [-.076,.503,.277,.381,.194,.247,0x364760,12,pale],
    [.371,.562,-.197,.275,.199,.42,0xe0b95d,-25,black],
    [-.364,.591,-.116,.376,.283,.419,0x444636,6,black],
    [-.172,.798,.185,.238,.154,.224,0xb5402e,5,twine],
    [.25,.811,.063,.219,.163,.311,0xbbb49e,-19,black]
  ]){
    parcel(k,row);yield;
  }
}
