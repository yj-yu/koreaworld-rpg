// Two local figures on the way out of the service centre. The
// hands share a toy so neither figure has to slide across the kerb.
import {frame,portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {heels} from './north-pedestrian.js';
import {rod} from './north-moorings.js';

const skin=0xc78361,cuffs=0xa44b49,trim=0xf2ddae;
const ink=0x2c313e,hem=0x342f35,plum=0x813745;
const wool=0x9d7458,flap=0x735341,honey=0xf1b047,boots=0x753332;
const both=[-1,1];

function feet(k){
  for(const n of both){
    const x=n*.126,z=n*.069;
    heels(frame(k,[x,0,z],90-n*9),[0,0,0]);
    rings(k,[[x,.092,z,.061,.058],[x,.294,z,.082,.073,ink],
      [x,.368,z+.028,.084,.076,ink],[x,.47,z+.035,.081,.086,ink],
      [x*.88,.801,-.013,.117,.125,ink]],7);
    // Smaller shoes with a broad toe, white sole and two buckles.
    const u=.091*n,v=1.045-.044*n;
    rings(k,[[u,.002,v-.039,.064,.105],[u,.023,v-.04,.067,.107,trim],
      [u,.056,v-.033,.069,.099,boots],[u,.102,v,.06,.076,boots],
      [u,.156,v,.06,.068,boots],[u,.179,v,.068,.069,cuffs]],7);
    k.box(u,.071,v-.098,.098,.02,.026,trim);
    rings(k,[[u,.113,v,.049,.062],[u,.256,v-.014,.066,.063,ink],
      [u,.318,v-.022,.073,.073,ink],[u*.87,.526,1.049,.086,.095,ink]],7);
  }
}

function mother(k){
  // The hem, waist belt and cross-body bag rotate around the hips.
  rings(k,[[0,-.181,.022,.245,.185],[0,-.14,.023,.247,.187,flap],
    [0,.001,0,.236,.167,wool],[0,.131,.008,.186,.143,wool],
    [0,.177,.008,.191,.147,flap],[0,.355,.024,.21,.133,wool],
    [0,.482,.017,.235,.136,wool],[0,.543,.018,.133,.116,wool],
    [0,.571,.033,.088,.076,plum],[0,.66,.04,.073,.063,skin]],10);
  for(const n of both){
    k.face([n*.142,.491,.112],[n*.021,.363,.175],[0,.388,.177],
      [n*.047,.543,.133],flap);
    k.face([.089*n,.065,.156],[.187*n,.03,.115],[.177*n,.007,.133],
      [.076*n,.047,.169],flap);
    for(let i=0;i<3;i++){
      k.box(.031*n,.211+i*.072,.158,.014,.017,.016,hem);
    }
  }
  rings(k,[[0,.471,.027,.122,.139],[0,.518,.038,.166,.157,plum],
    [0,.567,.027,.153,.129,cuffs],[0,.597,.049,.126,.113,plum]],8);
  k.face([-.011,.536,.207],[.088,.542,.188],[.098,.313,.179],[.023,.288,.197],plum);
  k.face([.012,.287,.19],[.096,.318,.177],[.096,.339,.179],[.012,.308,.192],trim);
  rod(k,[-.187,.503,.096],[.196,.073,.163],.012,hem);
  rod(k,[.196,.073,.163],[.238,-.064,.071],.012,hem);
  k.box(.231,-.093,.042,.109,.21,.219,0x634132);
  k.box(.262,-.053,.043,.072,.101,.23,0x7e4c33);
  k.box(.301,-.089,.038,.019,.039,.065,0xbe9d62);
}

function child(k){
  rings(k,[[0,-.063,0,.179,.133],[0,-.024,.009,.183,.124,cuffs],
    [0,.084,.011,.18,.119,honey],[0,.129,.009,.177,.12,honey],
    [0,.232,.013,.177,.119,honey],[0,.306,.021,.168,.105,honey],
    [0,.354,.025,.121,.093,trim],[0,.411,.036,.064,.054,skin]],9);
  k.box(0,.131,.131,.023,.329,.017,trim);
  for(const n of both)k.box(n*.081,.069,.126,.076,.047,.031,0xd58b31);
  // Piped day pack and two straps.
  k.box(0,.15,-.138,.253,.286,.097,0x587789);
  k.box(0,.087,-.2,.221,.115,.069,0x497793);
  for(const n of both){
    rod(k,[n*.118,.339,.018],[n*.116,.267,.111],.014,0x425b73);
    rod(k,[n*.116,.267,.111],[n*.107,.038,.109],.014,0x486983);
  }
}

function sleeves(k,part,small){
  const cloth=small?honey:wool,band=small?cuffs:flap;
  const r=small?.068:.079,a=small?.207:.321,b=small?.196:.304;
  const p=small?'small':'adult';
  for(const n of both){
    part(p+'Arm'+n);
    rings(k,[[0,-a-.043,0,r*.41,r*.41],[0,-a+.019,0,r*.94,r*.97,cloth],
      [0,-a*.51,0,r,r,cloth],[0,-.023,0,r*1.14,r*1.07,cloth],[0,.049,0,r*.72,r*.67,cloth]],7);
    part(p+'Elbow'+n);
    rings(k,[[0,.015-b,0,r*.69,r*.69],[0,.037-b,0,r*.81,r*.84,band],
      [0,.062-b,0,r*.87,r*.85,cloth],[0,-.043,0,r*.98,r,cloth],[0,.038,0,r*.79,r*.74,cloth]],7);
    part(p+'Hand'+n);
    const m=small?.039:.048,col=small?boots:skin;
    rings(k,[[0,-m*.89,0,m*.83,m*.79],[0,-m*.23,0,m,m,col],
      [0,m*.58,0,m,m,col],[0,m,0,m*.62,m*.65,col]],6);
    k.box(-n*m*.81,.011,.026,.023,.027,.047,col);
  }
}

export function* family(k,part){
  part('feet');feet(k);
  part('coat');mother(k);
  yield;
  part('head');portrait(frame(k,[0,.093,.029]),skin,0);
  yield;
  sleeves(k,part,false);
  part('jumper');child(k);
  yield;
  part('cap');
  const face=frame(k,[0,.087,.025]);
  portrait(face,0xda966d,2);
  rings(face,[[0,.044,0,.108,.105],[0,.065,-.004,.122,.127,cuffs],
    [0,.103,-.006,.124,.128,boots],[0,.125,-.009,.112,.116,trim],
    [0,.172,-.017,.083,.082,cuffs],[0,.187,-.021,.039,.038,boots],
    [0,.219,-.021,.049,.046,trim],[0,.25,-.021,.031,.028,trim]],9);
  yield;
  sleeves(k,part,true);
}
