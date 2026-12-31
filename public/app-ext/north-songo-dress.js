import {frame,portrait} from './north-kimchaek-kit.js';
import {heels} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

const {cos,sin,PI}=Math;
const sides=[-1,1];
const cloth=[0x8b704d,0x768b7c,0xece3c8],shade=[0x655139,0x385452,0xc9c3ad],skin=[0xd99970,0xc7845a,0xc2855d];
function hat(k){
  const straw=0xdab76f,band=0x916638,tip=0xe2c785;
  rings(k,[[0,.058,0,.222,.213],[0,.087,0,.142,.143,straw],
    [0,.082,0,.122,.139,tip],[0,.127,0,.121,.133,band],
    [0,.179,-.016,.113,.119,straw],[0,.211,-.017,.087,.089,tip]],20);
  for(let j=0;j<24;j++){
    const t=j*PI/12;
    rod(k,[.12*cos(t),.112,.136*sin(t)],[.111*cos(t),.177,.121*sin(t)-.013],.0038,tip);
  }
}
function coat(k,i){
  const a=cloth[i],b=shade[i],f=skin[i];
  rings(k,[[0,-.061,0,.192,.141],[0,.033,0,.199,.135,b],
    [0,.057,0,.182,.124,a],[0,.176,0,.181,.143,a],
    [0,.322,.014,.202,.151,a],[0,.411,0,.209,.114,a],
    [0,.459,0,.098,.105,a],[0,.489,0,.068,.081,b],
    [0,.527,.007,.074,.083,f]],12);
  if(i)return;
  for(const d of sides){
    k.face([0,.32,.167],[d*.148,.39,.112],[d*.102,.48,.053],[d*.071,.459,.096],b);
    k.box(d*.111,.239,.13,.118,.1,.043,b);
    k.box(d*.111,.295,.134,.119,.038,.051,0x9b7952);
    k.box(d*.11,.298,.163,.015,.016,.005,0x4b4538);
  }
  rod(k,[0,.024,.137],[0,.32,.169],.009,b);
  for(let j=0;j<=3;j++)k.box(0,.081+j*.067,.157+.006*j,.021,.022,.014,0x594433);
}
function shoe(k,add,d,i){
  const pants=i?0x303340:0x41433c;
  add('foot'+d);
  heels(frame(k,[0,-.107,0],90),[0,0,0]);
  add('hip'+d);
  rings(k,[[0,-.427,0,.073,.078],[0,-.332,.006,.079,.089,pants],
    [0,-.103,0,.107,.105,pants],[0,.041,0,.104,.124,pants]]);
  add('calf'+d);
  rings(k,[[0,-.406,.004,.067,.062],[0,-.328,.003,.078,.064,0x383433],
    [0,-.281,0,.079,.083,pants],[0,-.237,0,.079,.077,0x313437],
    [0,-.209,0,.086,.086,pants],[0,.037,0,.074,.081,pants]]);
}
function sleeve(k,add,d,i){
  const a=cloth[i],f=skin[i],b=shade[i];
  add('arm'+d);
  rings(k,[[0,-.303,.002,.074,.066],[0,-.232,0,.081,.079,i?f:a],
    [0,-.211,0,.083,.077,b],[0,-.191,0,.09,.089,a],
    [0,-.053,0,.101,.097,a],[0,.033,0,.086,.084,a],
    [0,.068,0,.041,.054,a]],9);
  add('fore'+d);
  rings(k,[[0,-.298,0,.035,.033],[0,-.244,0,.044,.049,f],
    [0,-.161,0,.048,.054,f],[0,-.129,0,.074,.072,i?f:b],
    [0,-.103,0,.079,.079,i?f:a],[0,.029,0,.066,.069,i?f:a]]);
  add('hand'+d);
  rings(k,[[0,-.033,.017,.049,.05],[0,0,0,.059,.064,f],
    [0,.038,-.013,.042,.044,f]],8);
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.024;
    rod(k,[x,-.016,.035],[x,-.003,.112-.009*Math.abs(j-1)],.0114,f);
  }
  rod(k,[-d*.039,.005,-.016],[-d*.063,.027,.066],.014,f);
}

export function* worker(k,add,i){
  for(const d of sides){shoe(k,add,d,i);yield;}
  add('body');coat(k,i);
  add('head');portrait(k,skin[i],i?2:0);
  if(i===2)hat(k);
  yield;
  for(const d of sides){sleeve(k,add,d,i);yield;}
}
