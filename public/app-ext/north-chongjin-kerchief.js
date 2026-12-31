import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {frame} from './north-kimchaek-kit.js';
import {sides} from './north-chongjin-yard-paint.js';

const {sin,cos,PI}=Math;
const stripe=0x202647,mid=0x2d508c,indigo=0x244279,sky=0x4784bd;
function check(i,j){
  if(i%4===0||j%4===1)return j%4===1&&i%4===0?0x7492bc:stripe;
  return (i%8<4?j%8<4:j%8>=4)?mid:i%8<4?sky:indigo;
}
export function* scarf(k){
  // Fold the ends around the bun, leaving the cheeks and forehead free.
  const layers=[
    [-.121,-.087,.058,.108,1.49],[-.097,-.08,.089,.136,1.36],
    [-.066,-.061,.106,.163,1.185],[-.039,-.043,.113,.178,1.18],
    [-.016,-.024,.116,.173,1.13],[.012,-.014,.119,.156,1.04],
    [.043,-.013,.119,.141,.937],[.073,-.016,.116,.137,.742],
    [.095,-.016,.112,.132,.467],[.114,-.02,.104,.122,.21],
    [.129,-.02,.094,.109,.078],[.143,-.023,.081,.103,0],
    [.155,-.024,.069,.081,0],[.171,-.027,.047,.058,0],
    [.179,-.029,.023,.031,0]];
  const at=(i,j)=>{
    const [h,z,w,d,f]=layers[j],a=f+(PI-f)*i/12;
    return [w*sin(a),h+.003*cos(a*5),z+d*cos(a)];
  };
  for(let j=1;j<layers.length;j++){
    for(let i=0;i<24;i++){
      k.face(at(i,j-1),at(i+1,j-1),at(i+1,j),at(i,j),check(i,j));
    }
    if(j%4===0)yield;
  }
  for(let i=0;i<24;i++){
    k.face(at(i,14),at(i+1,14),[0,.181,-.029],null,indigo);
  }
  for(const a of [0,24])for(let i=1;i<=11;i++)rod(k,at(a,i-1),at(a,i),.006,mid);
  rings(k,[[0,-.135,-.168,.049,.032],[0,-.103,-.159,.076,.067,stripe],
    [0,-.072,-.159,.062,.058,mid]],9);
}
export function ends(k){
  for(const d of sides){
    const f=frame(k,[.021*d,0,0],d*12,.225,d*.22);
    const q=(i,j)=>[(i-2)*.026,-j*.031-.011*(i%3),.015*cos(i*2+j*.319)];
    for(let j=0;j<7;j++)for(let i=0;i<4;i++){
      f.face(q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1),check(i+1,j));
    }
  }
}
