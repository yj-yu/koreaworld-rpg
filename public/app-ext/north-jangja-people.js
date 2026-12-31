import {frame,portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {heels} from './north-pedestrian.js';
import {side} from './north-jangja-berth.js';
import {dress} from './north-jangja-silk.js';

const skin=[0xd39776,0xbd805f,0xd99c76],dark=0x36353c,linen=0xf1e9cf;
const sleeves=[0xe7a2b2,0x454456,0x57797a];

function seated(k,i){
  const trousers=i===1?0x3d444f:0x4b4b53;
  for(const s of side){
    const x=s*.102,v=.477+.036*s;
    heels(frame(k,[x,0,v],90-s*7),[0,0,0]);
    rings(k,[[x,.075,v,.064,.066],[x,.18,v,.072,.08,trousers],
      [x,.34,.435,.089,.083,dark],[x,.541,.403,.089,.096,trousers]],8);
    const thigh=frame(k,[x,.549,.466],0,Math.PI/2);
    rings(thigh,[[0,0,0,.081,.056],[0,.069,0,.094,.083,trousers],
      [0,.223,.018,.098,.092,trousers],[0,.536,0,.104,.104,trousers]],8);
  }
}

function jacket(k,i){
  const cloth=sleeves[i];
  rings(k,[[0,-.072,0,.205,.138],[0,.101,.008,.178,.122,cloth],
    [0,.203,.019,.183,.121,cloth],[0,.387,.027,.212,.131,cloth],
    [0,.451,.026,.176,.099,cloth],[0,.471,.035,.073,.068,linen],
    [0,.564,.056,.072,.071,skin[i]]],10);
  k.face([-.075,.438,.134],[.076,.438,.134],[0,.241,.159],null,linen);
  for(const d of side){
    k.face([d*.077,.451,.111],[d*.123,.362,.132],[0,.203,.164],null,0x263244);
  }
  for(let j=0;j<3;j++)k.box(.006,.062+j*.069,.153,.017,.017,.019,0xa9a3a3);
}

export function* people(k,add,i){
  const host=i===0,cloth=sleeves[i],tone=skin[i];
  add('legs');
  if(host){
    for(const s of side)heels(frame(k,[.126*s,0,.058*s],90-s*8),[0,0,0]);
    dress(k);
  }else seated(k,i);
  yield;
  add('chest');
  if(host)blouse(k,tone);else jacket(k,i);
  add('head');
  portrait(k,tone,host?0:i===1?2:1);
  for(const s of side){
    add('arm'+s);
    rings(k,[[0,-.311,0,.067,.069],[0,-.185,0,.075,.08,cloth],
      [0,-.059,0,.091,.087,cloth],[0,.045,0,.057,.055,cloth]],8);
    add('sleeve'+s);
    rings(k,[[0,-.289,0,.037,.036],[0,-.244,0,.044,.042,tone],
      [0,-.236,0,.069,.068,linen],[0,-.196,0,.074,.069,host?0xf6d4df:cloth],
      [0,-.153,0,.071,.073,cloth],[0,.022,0,.066,.065,cloth]],8);
    add('hand'+s);
    rings(k,[[0,-.044,0,.024,.04],[0,-.029,0,.039,.058,tone],
      [0,.011,0,.041,.065,tone],[0,.044,0,.03,.039,tone]],7);
    k.box(-s*.035,.023,.018,.032,.053,.061,tone);
    yield;
  }
}
function blouse(k,f){
  const pink=0xe7a2b2,bow=0xaf536d;
  rings(k,[[0,.196,0,.205,.143],[0,.252,0,.189,.142,pink],
    [0,.388,.02,.213,.147,pink],[0,.451,.021,.159,.115,pink],
    [0,.48,.022,.076,.078,linen],[0,.568,.046,.067,.066,f]],10);
  for(const s of side){
    k.face([-.013+.089*s,.472,.079],[-.011+.082*s,.457,.131],
      [-.054,.316,.181],[-.066,.328,.182],linen);
    k.face([-.057,.32,.188],[-.074,.35,.189],[-.063+.092*s,.379,.172],
      [-.074+.104*s,.308,.176],bow);
    k.face([-.065,.322,.181],[-.031,.322,.183],
      [-.064+.053*s,.112+.035*s,.181],[-.104+.053*s,.132+.035*s,.181],bow);
  }
}
