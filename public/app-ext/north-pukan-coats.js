import {pleats} from './north-pukan-skirt.js';
import {sneaker} from './north-pukan-shoes.js';
import {features} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {bag} from './north-pukan-bookbag.js';

const hair=0x231e20,skin=0xd0936d,palm=0xbb7a55,white=0xf6f2e2;
const sides=[-1,1],bow=0xeb6b96;
function haircut(k,girl,adult,ribbon=bow){
  k.place(0,-1.413,0,0);
  features(k,0,hair,skin,palm,adult?.11:.102);
  rings(k,[[-.069,1.439,0,.041,.073],[-.067,1.482,0,.061,.092,hair],
    [-.049,1.524,0,.074,.103,hair],[-.02,1.598,0,.114,.113,hair],
    [.002,1.636,0,.093,.096,0x302627],[.003,1.67,0,.068,.064,hair],
    [-.003,1.691,0,.017,.017,hair]],11);
  if(girl||adult){
    const v=girl?1.578:1.512;
    rings(k,[[-.171,v-.132,0,.032,.052],[-.158,v-.058,0,.062,.084,hair],
      [-.149,v,0,.067,.083,hair],[-.142,v+.063,0,.052,.07,hair],
      [-.13,v+.072,0,.027,.034,hair]],9);
    if(girl)for(const s of sides){
      k.box(-.137,v+.03,.055*s,.039,.071,.064,ribbon);
      rod(k,[-.137,v+.032,0],[-.171,v-.134,s*.076],.012,0xf2c5c2);
    }
  }
  k.place(0,0,0,0);
}

const colours=[
  [0x23569d,0x273f78,0x1b355e,0x618aca],
  [0x943046,0x651d35,0x424956,0xb44463],
  [0x68578c,0x4f476b,0x38303b,0x9c8abd]
];
function jacket(k,i,dress){
  const [cloth,fold,pants,trim]=dress?.tones??colours[i];
  rings(k,[[0,-.064,0,.097,.133],[0,.016,0,.132,.157,pants],
    [-.008,.058,0,.135,.175,fold],[0,.159,0,.121,.153,cloth],
    [.009,.315,0,.139,.178,cloth],[.009,.432,0,.119,.197,cloth],
    [.016,.487,0,.107,.173,cloth],[.016,.509,0,.071,.078,trim],
    [.028,.585,0,.054,.064,skin],[.026,.632,0,.056,.055,palm]],10);
  for(const s of sides){
    k.face([.084,.477,.093*s],[.144,.455,0],[.158,.38,.067*s],[.114,.412,.121*s],white);
    k.face([.114,.471,.093*s],[.155,.433,.041*s],[.162,.354,0],[.15,.381,.053*s],i===2?fold:0xc52923);
    k.face([.155,.286,.074*s],[.173,.359,0],[.162,.258,.016*s],null,i===2?fold:0xb12320);
    k.box(.131,.061,s*.081,.015,.067,.071,fold);
    k.box(.135,.093,s*.081,.017,.01,.078,trim);
  }
  if(i<2)k.box(.159,.357,0,.051,.048,.054,0xdb2e1b);
  for(let j=0;j<4;j++)k.box(.146,.107+j*.067,0,.018,.013,.014,0xc6b38f);
  if(dress){
    k.box(0,.034,0,.247,.044,.337,pants);
    k.box(.135,.029,0,.021,.038,.054,0x999276);
    for(const s of sides)k.box(.123,.12,s*.118,.022,.175,.046,pants);
  }
  if(i<2)bag(k,dress?.flowers??(i===1),dress?.bag);
}
export function* person(k,part,i,dress){
  const [cloth,fold,pants,trim]=dress?.tones??colours[i];
  part('head');
  haircut(k,i===1,i===2,dress?.ribbon);
  yield;
  part('body');
  jacket(k,i,dress);
  if(i===1)pleats(k,part);
  yield;
  for(const s of sides){
    const leg=dress?.stocking??(i===1?0xbbbdce:pants);
    part('leg'+s);
    rings(k,[[0,-.435,0,.056,.065],[0,-.319,0,.07,.063,leg],
      [0,-.134,0,.083,.078,leg],[0,.031,0,.084,.073,leg]]);
    part('shin'+s);
    const sock=dress?.sock??(i===1?0xc0c3cc:pants);
    rings(k,[[0,-.421,0,.046,.048],[0,-.372,0,.052,.047,sock],
      [0,-.22,0,.068,.058,sock],[0,-.111,0,.073,.062,sock],
      [0,.024,0,.068,.063,sock]]);
    part('shoe'+s);
    sneaker(k,i);
    part('arm'+s);
    rings(k,[[0,-.331,0,.051,.048],[.007,-.23,0,.059,.057,cloth],
      [0,-.132,0,.061,.07,fold],[0,-.021,0,.08,.077,cloth],
      [0,.052,0,.061,.056,cloth]]);
    part('elbow'+s);
    rings(k,[[0,-.305,0,.032,.031],[0,-.251,0,.04,.038,trim],
      [0,-.223,0,.052,.043,fold],[0,-.042,0,.049,.056,cloth],
      [0,.028,0,.057,.052,cloth]]);
    part('hand'+s);
    rings(k,[[0,-.086,0,.024,.021],[.01,-.022,0,.042,.032,palm],
      [0,.026,0,.041,.029,skin],[0,.043,0,.034,.026,palm]],7);
    rod(k,[.031,.006,.016*s],[.041,-.043,.022*s],.012,skin);
    yield;
  }
}
