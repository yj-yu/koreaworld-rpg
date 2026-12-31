import {frame} from './north-kimchaek-kit.js';
import {heels} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {sides} from './north-songgok-palette.js';
import {look,blouse,shirt,trim} from './north-songgok-smock.js';
import {pom} from './north-songgok-trees.js';

function boots(k,add,d,i){
  const jeans=i?0x232535:0x392d3a;
  add('foot'+d);
  heels(frame(k,[0,-.107,0],90),[0,0,0]);
  add('hip'+d);
  rings(k,[[0,-.431,0,.066,.073],[0,-.343,0,.084,.084,jeans],
    [0,-.222,0,.092,.101,jeans],[0,.026,0,.106,.121,jeans]],8);
  add('calf'+d);
  rings(k,[[0,-.419,.012,.06,.058],[0,-.313,0,.077,.083,0x242634],
    [0,-.291,0,.081,.081,0x634942],[0,-.073,0,.083,.092,jeans],
    [0,.018,0,.077,.082,jeans]],8);
}
function gloves(k,add,d,i){
  const glove=0xf2dfbf;
  add('arm'+d);
  rings(k,[[0,-.298,0,.064,.068],[0,-.229,0,.087,.092,shirt[i]],
    [0,-.087,0,.096,.102,shirt[i]],[0,.025,.008,.094,.091,shirt[i]],
    [0,.059,.007,.056,.059,shirt[i]]],9);
  add('cuff'+d);
  rings(k,[[0,-.288,0,.041,.037],[0,-.201,0,.052,.055,glove],
    [0,-.162,0,.068,.06,trim[i]],[0,-.074,0,.082,.081,shirt[i]],
    [0,.026,0,.071,.083,shirt[i]]],8);
  add('hand'+d);
  rings(k,[[0,-.052,.013,.022,.032],[0,-.031,0,.031,.052,glove],
    [0,.041,0,.036,.043,glove],[0,.057,0,.028,.036,glove]],7);
  k.box(-d*.029,.012,-.041,.032,.042,.018,glove);
  for(let m=0;m<4;m++)k.box(-d*.013,-.053,m*.026-.031,.034,.053-((m+1)%2)*.006,.022,glove);
}
export function* sorter(k,add,i){
  for(const d of sides){boots(k,add,d,i);yield;}
  add('chest');
  blouse(k,i);
  add('head');
  look(k,i);
  yield;
  for(const d of sides){gloves(k,add,d,i);yield;}
  add('fruit');
  pom(k,0,0,0,.053,.351,i);
  k.box(0,.053,0,.007,.034,.008,0x633322);
}
