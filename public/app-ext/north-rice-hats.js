import {portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
const {PI,sin,cos}=Math;
export const tones=[0xbc7956,0xc88f71];

export function* head(k,i){
  const cloth=i?0xefe6ce:0xc9a260,shade=i?0xb94c49:0x8e5c37;
  portrait(k,tones[i],i);
  yield;
  if(i){
    rings(k,[[0,-.143,-.127,.038,.044],[0,-.097,-.126,.067,.049,shade],
      [0,-.048,-.096,.095,.072,shade],[0,.068,-.018,.108,.131,shade]],8);
    for(const s of [-1,1]){
      k.face([s*.016,-.084,-.177],[s*.039,-.071,-.172],
        [s*.081,-.225,-.172],[s*.034,-.204,-.194],shade);
    }
  }
  const n=i?12:18;
  function p(j,w,y){
    const a=j*2*PI/n,d=i?.021*sin(3*a+.35):.007*sin(2*a);
    return [w*sin(a),y+d*w/.246,w*cos(a)-.014];
  }
  for(let j=0;j<n;j++){
    const brim=i?.176:.211,col=!i&&j%3===1?0xe1bd7b:cloth;
    k.face(p(j,.105,.097),p(j+1,.105,.097),p(j+1,brim,.059),p(j,brim,.059),col);
    rod(k,p(j,brim,.059),p(j+1,brim,.059),.005,shade);
    if(!i&&j%2===0)rod(k,p(j,.182,.068),p(j+1,.182,.068),.003,0x8b6032);
  }
  yield;
  rings(k,[[0,.046,-.013,.112,.124],[0,.098,-.016,.114,.127,shade],
    [0,.132,-.017,.117,.132,shade],[0,.163,-.028,.101,.108,cloth],
    [0,.195,-.029,.073,.083,cloth]],n);
  for(const s of [-1,1])rod(k,[.117*s,.078,.011],[.024*s,-.117,.046],.004,shade);
  yield;
}
