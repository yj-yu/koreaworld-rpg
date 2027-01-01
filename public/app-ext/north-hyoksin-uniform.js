import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {face} from './north-hyoksin-face.js';

const sides=[-1,1],white=0xe0e5ed,seam=0x273b63,sole=0x324b75;
const coats=[0x30569c,0x375eaa,0x4768b0,0x3a639c];
export const skins=[0xd69977,0xc58461,0xdba27b,0xce9271];
function jacket(k,tint,skin){
  rings(k,[[0,-.046,0,.139,.181],[0,.104,0,.108,.143,seam],
    [.006,.291,0,.131,.159,tint],[.011,.363,0,.126,.168,tint],
    [0,.435,0,.099,.181,tint],[0,.481,0,.081,.092,tint],
    [0,.493,0,.053,.056,white],[.003,.563,0,.049,.051,skin]],10);
  for(const s of sides){
    k.face([.023,.488,s*.081],[.092,.445,s*.079],[.144,.376,s*.031],null,white);
    k.face([.078,.474,s*.066],[.14,.42,s*.014],[.138,.331,0],null,0xa8bdda);
    k.box(.127,.287,.095*s,.013,.015,.077,0x5375b6);
  }
  k.box(.119,.362,-.084,.018,.022,.037,0xbd3435);
  for(let i=0;i<3;i++){
    const h=.094+.107*i;
    k.box(.119+.011*i,h,0,.014,.021,.022,0xf4ddab);
  }
  rod(k,[.115,.104,0],[.139,.325,0],.008,seam);
}
function shoe(k,shade){
  const toe=0x5782bb;
  k.box(-.044,-.078,0,.043,.052,.053,sole);
  k.box(.101,-.091,0,.115,.024,.089,sole);
  rings(k,[[.113,-.09,0,.058,.053],[.056,-.064,0,.137,.065,shade],
    [.034,-.043,0,.116,.065,toe],[0,-.009,0,.078,.058,shade],
    [-.009,.009,0,.056,.055,sole]],8);
}
export function* suit(k,part,i){
  const skin=skins[(i*7)%4],palm=0xba7659,tint=coats[(i*3+(i>>2))%4];
  part('body');jacket(k,tint,skin);
  part('head');face(k,i,skin,palm);
  yield;
  for(const d of sides){
    part('hip'+d);
    rings(k,[[0,-.416,0,.058,.058],[.008,-.319,0,.072,.073,skin],
      [0,-.182,0,.085,.083,skin]],7);
    part('shin'+d);
    rings(k,[[0,-.395,0,.037,.036],[0,-.319,0,.042,.041,skin],
      [-.011,-.143,0,.062,.061,skin],[0,-.051,0,.056,.053,skin],
      [0,.025,0,.053,.054,skin]],7);
    part('shoe'+d);shoe(k,tint);
    part('arm'+d);
    rings(k,[[0,-.303,0,.044,.044],[0,-.178,0,.052,.053,seam],
      [0,-.173,0,.072,.069,tint],[0,-.144,0,.073,.07,0x5574bb],
      [0,-.139,0,.073,.07,tint],
      [0,-.031,0,.081,.078,tint],[0,.035,0,.061,.067,tint]],7);
    part('cuff'+d);
    rings(k,[[0,-.291,0,.039,.037],[0,-.245,0,.045,.044,seam],
      [0,-.219,0,.047,.045,tint],[0,.019,0,.048,.051,tint]],7);
    yield;
  }
  return skin;
}
