import {portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {strap} from './north-tungam-wicker.js';

export const sides=[-1,1];
export const blue=0x198ac0,red=0xbd2830,ink=0x211f24,cream=0xfff9df;
export const skin=[0xdb9e74,0xe4ae86];

export function coat(k,i){
  const outer=i?blue:ink,vest=i?0x199ccc:red;
  const edge=i?0x0d5b99:0x771e25;
  rings(k,[
    [0,-.147,-.017,.218,.14],[0,-.101,-.01,.224,.157,edge],
    [0,.046,-.011,.209,.148,vest],[0,.237,.009,.182,.148,vest],
    [0,.337,.022,.206,.151,vest],[0,.431,.022,.206,.127,vest],
    [0,.471,.018,.102,.088,outer],[0,.542,.015,.072,.071,skin[i]]
  ],12);
  for(const s of sides){
    k.face([.122*s,.473,.058],[.158*s,.408,.116],
      [.04*s,.367,.185],[.019*s,.418,.168],outer);
    k.face([.012*s,.369,.181],[.023*s,.353,.182],
      [.022*s,.008,.148],[.012*s,.006,.149],edge);
    k.face([.07*s,.051,.146],[.167*s,.09,.109],
      [.178*s,.057,.103],[.083*s,.022,.148],edge);
  }
  if(!i){
    rings(k,[[0,.418,.018,.133,.148],[0,.456,.023,.144,.146,0xffbe30],
      [0,.494,0,.134,.134,0xffe879],[0,.53,0,.094,.097,0xf4ba34]],11);
    k.face([.002,.442,.171],[.091,.439,.154],
      [.128,.214,.153],[.057,.231,.19],0xffdd56);
    k.face([-.015,.439,.171],[.055,.441,.167],
      [-.028,.263,.191],[-.107,.239,.151],0xebaf31);
  }
  strap(k,i?1:-1);
}

export function mask(k,i){
  portrait(k,skin[i],0);
  for(const s of sides){
    const edge=[.078*s,-.013,.076];
    rod(k,edge,[s*.103,-.003,-.012],.004,cream);
    rod(k,[.069*s,-.076,.076],[s*.103,-.003,-.012],.004,cream);
    k.face([0,-.106,.103],[.065*s,-.077,.078],edge,[0,-.01,.138],cream);
    k.face([0,-.067,.122],[.068*s,-.057,.091],
      [.077*s,-.031,.084],[0,-.039,.136],0xd4dcd6);
  }
}
