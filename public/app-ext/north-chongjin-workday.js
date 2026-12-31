import {frame,portrait} from './north-kimchaek-kit.js';
import {heels} from './north-pedestrian.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {sides} from './north-chongjin-yard-paint.js';

export const skin=0xd19770;
const shirt=0x978e91,seam=0x6c6063,trim=0xe3d5c8,jeans=0x302636;
function blouse(k){
  rings(k,[[0,-.044,.004,.207,.155],[0,-.023,-.002,.199,.145,seam],
    [0,.112,.001,.142,.109,shirt],[0,.207,.014,.16,.112,shirt],
    [0,.31,.03,.171,.126,shirt],[0,.405,0,.196,.084,shirt],
    [0,.461,0,.099,.075,shirt],[0,.487,0,.072,.065,seam],
    [0,.571,0,.057,.052,skin]],14);
  for(const d of sides){
    k.face([0,.333,.157],[.117*d,.417,.083],[.072*d,.484,.05],
      [0,.421,.091],trim);
    rod(k,[d*.089,.151,.107],[d*.129,.207,.086],.008,seam);
  }
  for(const [h,z] of [[.095,.113],[.17,.127],[.246,.147],[.319,.16]]){
    k.box(0,h,z,.016,.016,.011,trim);
  }
}
export function fist(k,d,winter){
  const fabric=winter?0x314264:skin;
  const unit=winter?1.123:1;
  const hand=frame(k,[0,.009,0],0,.098,-d*.157);
  hand.box(0,0,0,.072*unit,.071*unit,.102*unit,fabric);
  for(let i=0;i<4;i++){
    const p=-.031+i*.021;
    hand.box(d*.019,-.024,p,.053*unit,.058*unit,.021*unit,fabric);
    hand.box(d*.004,-.047,p,.053*unit,.019*unit,.021*unit,fabric);
  }
  rod(hand,[-d*.029,.027,-.026],[-d*.048,-.012,.041],.015*unit,fabric);
}
function limb(k,d,add){
  add('foot'+d);heels(frame(k,[0,-.094,0],90),[0,0,0]);
  add('hip'+d);
  rings(k,[[0,-.427,0,.061,.063],[0,-.359,0,.079,.085,jeans],
    [0,-.104,0,.098,.106,jeans],[0,.049,0,.091,.105,jeans]],10);
  add('knee'+d);
  rings(k,[[0,-.399,0,.065,.068],[0,-.371,0,.067,.073,0x453749],
    [0,-.304,0,.063,.067,jeans],[0,-.127,-.009,.077,.08,jeans],
    [0,.027,0,.069,.073,jeans]],9);
  add('arm'+d);
  rings(k,[[0,-.312,0,.063,.065],[0,-.242,0,.072,.081,shirt],
    [0,-.109,0,.086,.086,shirt],[0,.033,0,.078,.092,shirt],
    [0,.062,0,.038,.064,shirt]],10);
  add('elbow'+d);
  rings(k,[[0,-.299,0,.044,.045],[0,-.22,0,.046,.043,skin],
    [0,-.206,0,.058,.057,trim],[0,-.106,0,.069,.072,shirt],
    [0,.029,0,.061,.066,shirt]],9);
  add('hand'+d);fist(k,d,false);
}
export function* porter(k,add){
  add('chest');blouse(k);yield;
  add('head');portrait(k,skin,0);yield;
  for(const d of sides){limb(k,d,add);yield;}
}
