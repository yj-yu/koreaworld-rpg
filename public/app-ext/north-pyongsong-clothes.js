import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {portrait} from './north-kimchaek-kit.js';

export const tones=[0xc78963,0xbd815d,0xd19571,0xbd8566,0xc98a66,0xb47956];
export const coat=[0x8a4738,0x4f575e,0x1e3455,0x5c5c42,0x282735,0xc1b89e];
const collar=[0x292620,0x393e49,0xf4f2eb,0x3c3d32,0xd4cbc0,0x86846d];
const sides=[-1,1];

export function* head(k,i){
  portrait(k,tones[i],i===0||i===2?0:i===4?1:2);
  yield;
  if(i===0||i===3||i===5){
    const band=i===0?0xf1dbaf:i===3?0x4c4a31:0x33363e;
    rings(k,[[0,.052,-.01,.12,.139],
      [0,.086,-.012,.118,.132,band],[0,.113,-.017,.114,.123,band],
      [0,.164,-.014,.087,.09,i===0?0x282522:band],
      [0,.177,.006,.051,.053,i===0?0x1e1e20:band]],10);
    for(const s of sides){
      k.face([s*.117,.069,.017],[0,.077,.069],[0,.044,.209],
        [s*.11,.026,.183],band);
      k.face([s*.117,.069,.017],[s*.11,.026,.183],[s*.137,.035,.11],null,band);
    }
  }
}
export function jacket(k,i){
  const shade=collar[i],dress=coat[i];
  rings(k,[[0,-.055,0,.179,.126],[0,.041,.002,.194,.135,dress],
    [0,.173,.002,.181,.128,dress],[0,.294,.01,.21,.147,dress],
    [0,.404,.007,.219,.116,dress],[0,.453,.004,.146,.099,dress],
    [0,.469,.01,.095,.094,shade],[0,.552,.01,.061,.059,tones[i]]],10);
  for(const s of sides){
    k.face([s*.045,.45,.108],[s*.138,.441,.071],[s*.106,.338,.153],
      [0,.36,.162],shade);
  }
  k.box(0,.202,.147,.018,.283,.019,shade);
  for(let j=0;j<4;j++)k.box(.003,.095+j*.072,.162,.018,.018,.011,0xb0aa91);
  if(i===0)for(const x of sides){
    rod(k,[.01,.069,.142],[x*.133,.284,.126],.009,0xc1824d);
    rod(k,[x*.133,.069,.117],[0,.283,.164],.009,0xc1824d);
  }
}
