import {rings} from './north-arm-poses.js';
import {portrait} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {lantern} from './north-ragwon-nets.js';

const orange=0xf27029,strap=0x283247,rubber=0x344444,navy=0x213659;
const cobalt=0x2b467f,blue=0x33548f,silver=0xc2cbcc,glove=0x2b686c;
const sides=[-1,1];

function feet(k,coat){
  for(const s of sides){
    const x=s*.142,z=s*.091;
    k.box(x,.037,z+.042,.149,.072,.286,0x1f272c);
    rings(k,[[x,.057,z+.051,.096,.167],[x,.114,z+.057,.087,.159,rubber],
      [x,.138,z+.017,.078,.091,rubber],[x,.352,z,.09,.107,0x303f47],
      [x,.383,z,.097,.115,rubber],[x,.399,z,.099,.114,silver],
      [x,.411,z,.084,.092,navy],[x,.489,z+.062,.097,.111,coat],
      [s*.104,.851,0,.116,.113,navy]],8);
  }
}

function vest(k,coat){
  rings(k,[[0,-.128,0,.19,.129],[0,.06,0,.201,.148,navy],
    [0,.388,.021,.202,.138,coat],[0,.467,.03,.148,.114,coat],
    [0,.49,.048,.071,.081,strap],[0,.559,.048,.076,.076,0xc58466]],9);
  rings(k,[[0,.023,.011,.23,.151],[0,.162,.013,.222,.164,orange],
    [0,.204,.019,.226,.167,strap],[0,.238,.018,.219,.17,orange],
    [0,.414,.025,.25,.177,orange],[0,.483,.03,.192,.136,0xed6528],
    [0,.51,.047,.108,.107,orange]],10);
  for(const s of sides){
    const x=s*.098;
    k.box(x,.321,.146,.164,.202,.086,orange);
    k.box(x,.345,.19,.116,.058,.017,silver);
    rod(k,[s*.107,.445,-.056],[s*.128,.324,-.115],.02,strap);
    rod(k,[s*.084,.153,.171],[s*.088,.406,.193],.011,strap);
    rod(k,[s*.087,.411,.184],[s*.108,.482,.122],.014,strap);
  }
  k.box(0,.18,.169,.078,.054,.042,rubber);
}

function hat(k,other){
  portrait(k,other?0xc98c68:0xb67c5b,2);
  const c=other?0x2e4171:0x325797;
  rings(k,[[0,.012,-.024,.12,.129],[0,.061,-.018,.139,.145,c],
    [0,.109,-.017,.136,.141,blue],[0,.132,-.017,.121,.123,c],
    [0,.187,-.036,.083,.082,c],[0,.208,-.042,.009,.009,c]],12);
  if(other)k.box(0,.064,.111,.193,.027,.129,c);
  else k.box(.073,.081,.102,.042,.021,.016,silver);
}

export function* hand(k,part,other){
  const coat=other?navy:cobalt;
  part('boots');feet(k,coat);
  part('jacket');vest(k,coat);
  part('cap');hat(k,other);
  yield;
  for(const s of sides){
    part('upper'+s);
    rings(k,[[0,-.384,0,.043,.041],[0,-.314,0,.078,.073,cobalt],
      [0,-.104,0,.092,.093,coat],[0,.02,0,.092,.092,coat],[0,.075,0,.049,.056,blue]],8);
    part('lower'+s);
    rings(k,[[0,-.334,0,.037,.037],[0,-.178,0,.066,.061,glove],
      [0,-.142,0,.076,.076,rubber],[0,-.036,0,.085,.079,coat],
      [0,.025,0,.061,.069,coat]],8);
    part('glove'+s);
    k.box(0,.016,0,.097,.091,.124,glove);
    k.box(-.031*s,-.016,.051,.058,.049,.06,0x2c5757);
  }
  yield;
  part('cage');
  yield* lantern(k);
}
