import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {heels} from './north-pedestrian.js';
import {frame,portrait} from './north-kimchaek-kit.js';
import {skin,shirt,sleeves} from './north-kowon-checked.js';

const dark=0x272630,steel=0xada99f;
export function* vendor(k,add){
  for(const d of [-1,1]){
    add('foot'+d);
    heels(frame(k,[0,-.107,0],90),[0,0,0]);
    add('hip'+d);
    rings(k,[[0,-.442,0,.066,.076],[0,-.298,0,.083,.091,dark],
      [0,-.124,0,.098,.118,dark],[0,.061,0,.102,.121,dark]]);
    add('calf'+d);
    rings(k,[[0,-.403,0,.081,.077],[0,-.281,0,.076,.08,dark],
      [0,-.076,0,.08,.083,dark],[0,.017,0,.071,.078,dark]]);
    yield;
  }
  add('chest');
  shirt(k);
  add('head');
  portrait(k,skin,0);
  yield;
  for(const d of [-1,1]){sleeves(k,add,d);yield;}
  add('cup');
  k.barrel(0,0,[[-.061,.038,0xf4f0e5],[.048,.052,0x98958b],[.055,.052,0xeeefe6],
    [.067,.054,steel],[.067,.044,0xe4d5b9],[.043,.039]],12);
  add('ladle');
  rod(k,[-.202,.183,-.144],[0,-.008,0],.009,steel);
  rod(k,[-.202,.183,-.144],[-.108,.098,-.078],.012,0x754029);
  k.barrel(0,0,[[-.023,.024,steel],[-.007,.045,0xb7b7b1],[.015,.049,0xe7e8e1],
    [.018,.042,0x898485],[-.014,.022]],12);
}
