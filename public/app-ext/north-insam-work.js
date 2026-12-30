import {frame} from './north-kimchaek-kit.js';
import {heels} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {sides} from './north-insam-bays.js';
import {coat,face,skin,umber,teal,ivory} from './north-insam-wool.js';
import {root} from './north-insam-roots.js';

function sleeve(k,add,d,i){
  const a=i?teal:0xb09a80,b=i?0x133e40:umber;
  add('arm'+d);
  rings(k,[[0,-.312,0,.073,.077],[0,-.222,0,.091,.097,a],
    [0,-.197,0,.092,.095,i?a:umber],[0,-.074,0,.104,.093,a],
    [0,.026,0,.093,.084,a],[0,.056,0,.063,.055,a]],10);
  add('cuff'+d);
  rings(k,[[0,-.296,0,.034,.039],[0,-.23,0,.044,.046,skin[i]],
    [0,-.201,0,.066,.061,b],[0,-.186,0,.067,.062,i?ivory:b],
    [0,-.057,0,.084,.09,a],[0,.015,0,.075,.083,a]],9);
  add('hand'+d);
  const f=skin[i];
  rings(k,[[0,-.05,0,.024,.031],[0,-.031,0,.035,.051,f],
    [0,.014,0,.037,.048,f],[0,.042,0,.028,.031,f]],8);
  k.box(-d*.037,-.017,.029,.021,.063,.029,f);
  for(let n=0;n<4;n++){
    k.box(-d*.007,-.048,n*.018-.022,.026,.043+(n%2)*.01,.015,f);
  }
}

export function* clothes(k,add,i){
  const dark=i?0x292933:0x262126;
  for(const d of sides){
    add('foot'+d);
    heels(frame(k,[0,-.107,0],90),[0,0,0]);
    add('hip'+d);
    rings(k,[[0,-.447,0,.068,.072],[0,-.311,0,.083,.091,dark],
      [0,-.103,0,.092,.117,dark],[0,.044,0,.103,.116,dark]],8);
    add('calf'+d);
    rings(k,[[0,-.399,0,.063,.066],[0,-.274,0,.07,.074,dark],
      [0,-.072,0,.082,.084,dark],[0,.016,0,.077,.075,dark]],8);
    yield;
  }
  add('chest');
  coat(k,i);
  add('head');
  face(k,i);
  if(!i){
    for(const d of sides){
      add('root'+d);
      root(k,d);
      yield;
    }
  }
  for(const d of sides){sleeve(k,add,d,i);yield;}
}
