// Two silhouettes on the bank in the winter photograph. Their caps,
// jacket cuts and the carried pail are estimates.
import {heels} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
const skin=0xbd815f,dusk=0x4b4647,hair=0x29252a,both=[-1,1];

// The static mesh is packed across the entire field. Keep the eyes
// and lips a few millimetres wide after that quantisation.
function cheeks(k){
  const shade=0xaa6956;
  rings(k,[[.022,1.413,0,.047,.046],[.014,1.432,0,.07,.063,skin],
    [.012,1.469,0,.085,.077,skin],[.004,1.513,0,.094,.087,skin],
    [-.002,1.552,0,.096,.089,skin],[-.007,1.583,0,.096,.085,skin],
    [-.019,1.632,0,.093,.082,hair]],12);
  for(const s of both){
    k.face([.101,1.508,s*.016],[.094,1.504,s*.033],[.085,1.509,s*.054],
      [.094,1.514,s*.034],hair);
    k.face([.099,1.523,s*.014],[.084,1.529,s*.056],[.088,1.537,s*.047],
      [.098,1.531,s*.021],dusk);
    k.face([.101,1.51,0],[.098,1.483,s*.017],[.121,1.474,0],null,skin);
    k.face([.121,1.474,0],[.098,1.483,s*.017],[.094,1.465,0],null,shade);
    k.face([.098,1.459,0],[.091,1.456,s*.029],[.098,1.451,0],null,0x8c5145);
    rings(k,[[-.011,1.463,.082*s,.009,.01],[-.018,1.488,.08*s,.021,.016,shade],
      [-.019,1.525,.08*s,.018,.013,skin]],6);
  }
}

export function* neighbours(k,land,block){
  for(const i of [0,1]){
    const coat=i?0x66594e:0x354150,fold=i?0x56493e:0x2e3843;
    const scarf=i?0x93554b:0x59726d,leg=i?0x353742:0x484646;
    const u=7.182-i*.493,v=i?-13.878:-11.834,t=land(u,v);
    const yaw=i?112:-99;
    k.place(u,t,v,yaw);
    for(const s of both){
      const z=.125*s,x=.081*s;
      heels(k,[x,0,z]);
      rings(k,[[x,.072,z,.061,.053],[x,.12,z,.067,.066,leg],
        [x,.23,z,.063,.066,leg],[x*.81,.469,z,.085,.073,leg],
        [x*.24,.739,z*.84,.102,.094,leg],[0,.901,z*.75,.105,.084,leg]],7);
    }
    const hem=i?.578:.779;
    rings(k,[[-.011,hem,0,.155,.218],[-.019,hem+.056,0,.164,.222,fold],
      [-.018,.923,0,.145,.203,coat],[-.004,1.012,0,.129,.188,fold],
      [.005,1.21,0,.152,.228,coat],[0,1.319,0,.119,.196,coat],
      [.001,1.392,0,.078,.108,fold]],10);
    for(let j=0;j<4;j++)k.box(.149-j*.003,1.02+.081*j,0,.015,.019,.021,dusk);
    for(const s of both){
      const carry=i&&s===1;
      const a=[0,1.26,.218*s],b=[-.071,1.011,.258*s];
      const c=carry?[.056,.769,.369]:[.123,.854,.179*s];
      rod(k,a,b,.074,coat);rod(k,b,c,.057,fold);
      if(carry){
        rings(k,[[.05,.722,.363,.045,.037],[.055,.761,.365,.051,.039,dusk],
          [.049,.791,.362,.034,.032,coat]],7);
        rings(k,[[.06,.247,.391,.106,.106],[.06,.277,.391,.125,.125,0x717271],
          [.06,.512,.391,.159,.159,0xb3b6ad],[.06,.532,.391,.168,.168,0xd3d7ce],
          [.06,.527,.391,.146,.146,0xc5c2b6],[.06,.458,.391,.137,.137,0x5b6a6b]],11);
        for(const d of both)rod(k,[.06,.494,.391+d*.15],c,.007,0x676661);
      }
    }
    rings(k,[[0,1.298,0,.134,.149],[0,1.368,0,.147,.134,scarf],
      [0,1.414,0,.122,.101,scarf],[0,1.456,0,.071,.073,skin]],8);
    cheeks(k);
    rings(k,[[-.018,1.562,0,.119,.106],[.016,1.588,0,i?.134:.148,.111,fold],
      [-.021,1.628,0,.121,.116,i?scarf:dusk],[-.029,1.682,0,.086,.093,fold]],11);
    for(const d of both)k.box(-.069,1.518,.076*d,.096,.119,.053,fold);
    block(u,v,.353,i?.712:.499,t+1.67,t-.17,yaw);
    yield;
  }
  k.place(0,0,0,0);
}
