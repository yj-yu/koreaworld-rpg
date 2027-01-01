import {portrait,frame} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {sides} from './north-chilbo-approach.js';

const ink=0x1a2230,ivory=0xf5f1df,blue=0x2b537a,peach=0xe0a37b;
// The two teams are mixed, in everyday shirts, track trousers,
// work slacks and a few pairs of shorts, without team colours.
const kit=[
  [0xe6dfd1,0x65547c,0x525260,0xe3aa82,0],
  [0x326ab3,ivory,ink,0xd59c70,2],
  [0xede9e4,blue,0x384f64,0xbf8865,2],
  [0x383145,0xad6b96,0x2c2838,peach,1],
  [0xac2f3b,ivory,0xb9a573,0xcb8c5e,2],
  [0xeee7d7,0x376d86,0x464452,peach,0],
  [0xdb776a,0x6b3f4f,0x2d2b34,0xdb9d76,2],
  [0x76a0b1,0x253a53,0x4f5252,0xd8a272,2]
];
export function colours(i){
  const [base,trim,trousers,skin,hair]=kit[i];
  return {i,base,trim,trousers,skin,hair,shorts:i===1||i===2||i===6,
    long:i===0||i===3||i===5,slim:hair!==2};
}
export function jersey(k,{base,trim,trousers,skin,i,slim}){
  const hem=slim?.177:.188;
  rings(k,[[0,-.116,.006,.125,.094],[0,-.074,0,.177,.118,trousers],
    [0,.118,0,.152,.102,trousers],[0,.163,0,.145,.103,trousers]],10);
  rings(k,[[0,.396,0,.071,.066],[0,.481,.006,.069,.062,skin],
    [0,.554,.019,.064,.054,skin]],9);
  rings(k,[[0,.044,-.004,hem,.134],[0,.066,-.004,hem,.134,trim],
    [0,.079,.009,hem,.127,base],[.009,.109,.004,hem-.009,.124,base],
    [0,.202,.006,hem-.023,.107,base],[0,.328,.007,.193,.138,base],
    [0,.394,.001,.212,.132,base],[0,.438,-.004,.192,.111,base],
    [0,.476,-.002,.113,.09,base],[0,.486,.003,.078,.072,trim]],12);
  for(const d of sides){
    const a=(u,h,v)=>[d*u,h,v];
    if(i===2||i===4||i===6){
      k.face(a(.139,.319,.101),a(.176,.321,.079),a(.191,.419,.049),a(.139,.448,.076),trim);
      k.face(a(.135,.448,.086),a(.188,.435,.055),a(.178,.438,-.058),a(.139,.459,-.074),trim);
    }
    if(i===7||i===4||i===5){
      k.face(a(.008,.431,.114),a(.104,.464,.07),a(.073,.397,.14),null,trim);
    }
  }
  if(i===0||i===5){
    for(let j=0;j<4;j++){
      const z=.144-j*.002;
      k.face([-.163,.289+j*.028,.107],[0,.289+j*.028,z],[0,.298+j*.028,z],
        [-.163,.298+j*.028,.107],trim);
    }
  }
  if(i===3||i===0)k.front(0,.331,.147,.009,.191,0xaaa2a0);
  if(i===1||i===6){
    // Stitched back numbers without a texture page.
    const m=frame(k,[0,.298,-.14],180);
    if(i===1)m.box(0,0,.001,.026,.166,.008,ivory);
    else{
      for(const h of [-.074,0,.074])m.box(0,h,0,.104,.018,.01,ivory);
      for(const d of sides)m.box(.044*d,.039*d,.001,.018,.069,.01,ivory);
    }
  }
}
export function playerHead(k,{skin,hair,i,trim}){
  portrait(k,skin,hair);
  if(i===1||i===4||i===7){
    const cap=i===7?0xcebd9b:i===1?0x2c4c7d:0xede9d9;
    rings(k,[[0,.06,-.027,.106,.139],[0,.089,-.021,.119,.141,trim],
      [0,.141,-.026,.102,.125,cap],[0,.17,-.031,.079,.093,cap],
      [0,.184,-.039,.039,.051,cap]],12);
    k.box(0,.091,.148,.181,.022,.105,cap);
    k.box(0,.086,.194,.144,.018,.043,cap);
  }
}
