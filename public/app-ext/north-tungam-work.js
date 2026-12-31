import {frame} from './north-kimchaek-kit.js';
import {heels} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {coat,mask,skin,sides,red,blue,ink} from './north-tungam-dress.js';
import {basket,leafLoad} from './north-tungam-wicker.js';
import {blade} from './north-tungam-tips.js';

function sleeve(k,add,d,i){
  const main=i?blue:ink;
  add('arm'+d);
  rings(k,[[0,-.313,0,.071,.078],[0,-.243,0,.084,.08,main],
    [0,-.045,0,.1,.093,main],[0,.041,0,.067,.071,main]],9);
  if(!i)for(const z of [-.024,.014]){
    k.face([d*.101,-.061,z],[d*.099,-.061,z+.017],
      [d*.086,-.249,z+.017],[d*.087,-.249,z],red);
  }
  add('cuff'+d);
  rings(k,[[0,-.287,0,.045,.044],[0,-.247,0,.047,.05,skin[i]],
    [0,-.208,0,.059,.061,i?0x125a96:ink],
    [0,-.124,0,.076,.081,main],[0,.018,0,.078,.082,main]],9);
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
    rings(k,[[0,-.399,0,.063,.066],[0,-.274,0,.07,.074,ink],
      [0,-.072,0,.082,.084,dark],[0,.016,0,.077,.075,dark]],8);
    yield;
  }
  add('chest');
  coat(k,i);
  add('head');
  mask(k,i);
  yield;
  for(const d of sides){sleeve(k,add,d,i);yield;}
  add('creel');
  basket(k,16);
  leafLoad(k,31);
  yield;
  add('tea');
  blade(k,0,0,0,.064,.541,0x719936,1);
  blade(k,0,0,0,.069,2.837,0x94b144,1.11);
}
