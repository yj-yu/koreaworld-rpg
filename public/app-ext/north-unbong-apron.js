import {fold} from './north-unbong-fold.js';
import {portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

const black=0x363345,edge=0x525166,shoe=0x29272b;
const plum=0x7a394f,red=0xad423f,berry=0xb44673;
const pink=0xf29da1,navy=0x274569,sky=0x557994;
const skin=[0xd39770,0xca8763],sides=[-1,1];

function kerchief(k,i){
  portrait(k,skin[i],i?0:2);
  if(i)return;
  rings(k,[[0,.052,-.016,.105,.123],[0,.067,-.018,.116,.131,pink],
    [0,.111,-.024,.114,.124,berry],[0,.148,-.036,.092,.11,plum],
    [0,.166,-.039,.056,.067,berry]],12);
  for(const s of sides){
    k.face([s*.026,.156,-.117],[s*.117,.082,-.042],
      [s*.116,-.023,-.09],[s*.056,-.004,-.137],berry);
    k.face([s*.083,.079,-.118],[0,.139,-.136],
      [s*.016,-.066,-.197],[s*.09,-.09,-.158],plum);
    for(const x of [.048,.084]){
      const p=[x*s,.078,Math.sqrt(.116**2-x*x)-.009];
      k.box(...p,.015,.018,.012,pink);
    }
  }
}

// The two knees stay planted next to the wash tub. A low stool
// supports the hips. Leave the feet apart so the shoes are visible.
function seated(k,i){
  const cloth=i?black:0x4b4148;
  k.box(0,.139,-.066,.367,.064,.304,0x916444);
  for(const s of sides){
    k.box(.133*s,.063,-.065,.058,.134,.242,0x67432f);
    const u=.186*s;
    rings(k,[[u,.004,.156,.064,.119],[u,.037,.176,.071,.134,shoe],
      [u,.083,.144,.074,.123,black],[u,.115,.101,.053,.076,shoe]],8);
    rings(k,[[u,.083,.094,.058,.081],[u,.138,.114,.074,.095,cloth],
      [s*.192,.275,.215,.092,.106,cloth],[s*.209,.362,.267,.096,.123,edge],
      [s*.208,.438,.267,.071,.079,cloth]],8);
    rings(k,[[s*.115,.167,-.021,.091,.101],[s*.092,.238,-.012,.151,.159,black],
      [s*.153,.351,.131,.157,.237,cloth],[s*.209,.414,.239,.079,.117,cloth]],9);
  }
  const sash=i?0xbca490:sky;
  for(let j=-5;j<5;j++){
    const p=(a,t)=>[a*(.031+t*.032),.301+.137*t+.019*Math.cos(a*3.4)*t,.081+.218*t];
    k.face(p(j,1),p(j+1,1),p(j+1,0),p(j,0),sash);
  }
}

function apron(k,i){
  const top=i?red:navy,bib=i?0xd2c1b0:sky,tie=i?0xe9d9be:0x86aeae;
  rings(k,[[0,.014,0,.155,.106],[0,.117,.012,.185,.138,top],
    [0,.276,.018,.212,.142,top],[0,.373,0,.199,.122,top],
    [0,.423,0,.099,.072,top],[0,.503,.012,.067,.064,skin[i]]],12);
  rings(k,[[0,.042,.028,.191,.132],[0,.12,.024,.193,.139,bib],
    [0,.143,.016,.189,.148,tie]],12);
  k.face([-.151,.116,.161],[.151,.116,.161],[.131,.311,.164],
    [-.131,.311,.164],bib);
  for(const s of sides){
    rod(k,[s*.103,.3,.163],[s*.142,.404,.018],.019,tie);
    rod(k,[s*.14,.399,.029],[s*.121,.113,-.114],.016,tie);
    k.face([s*.132,.316,.161],[s*.189,.134,.048],[s*.106,.083,.141],
      [s*.111,.158,.166],bib);
  }
  for(let j=-2;j<=2;j++)rod(k,[j*.041,.128,.165],[j*.041,.301,.168],.003,tie);
}

function glove(k,i,s){
  const bright=i?0xffc154:0x4db79a;
  const palm=i?0xd58329:0x328371;
  rings(k,[[0,-.058,.02,.036,.022],[0,-.021,.01,.044,.031,bright],
    [0,.022,0,.031,.024,palm],[0,.046,0,.038,.031,bright]],7);
  for(let j=-1;j<3;j++){
    const x=(j-.5)*.018;
    rod(k,[x,-.044,.015],[x,-.083+.006*Math.abs(j),.053],.0084,bright);
  }
  rod(k,[-s*.024,.001,.019],[-s*.047,-.048,.049],.013,palm);
}

export function* resident(k,add,i){
  const sleeve=i?red:navy,cuff=i?0xd55a43:sky;
  add('legs');seated(k,i);yield;
  add('upper');apron(k,i);yield;
  add('head');kerchief(k,i);yield;
  for(const s of sides){
    add('arm'+s);
    k.barrel(0,0,[[-.329,.064,sleeve],[-.19,.073,sleeve],[-.034,.086,sleeve],
      [.026,.079,sleeve],[.059,.054]],9);
    add('wrist'+s);
    k.barrel(0,0,[[-.299,.043,i?0xe49535:0x3da589],[-.173,.057,cuff],
      [-.149,.07,sleeve],[-.046,.073,sleeve],[.047,.046]],8);
    add('hand'+s);glove(k,i,s);
    add('leaf'+s);fold(k,s===1);
    yield;
  }
}
