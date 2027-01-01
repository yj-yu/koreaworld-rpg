import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {portrait} from './north-kimchaek-kit.js';
import {sides} from './north-unhung-palette.js';

const cloth=0xf1d280,shade=0xd1a556,pale=0xffedac,skin=0xdb9875;
const dark=0x33383e,trim=0x72795b;
function coat(k){
  rings(k,[[0,-.172,0,.228,.171],[0,-.141,0,.224,.167,shade],
    [0,-.072,0,.226,.162,cloth],[0,.082,0,.174,.124,cloth],
    [0,.211,0,.186,.142,cloth],[0,.293,.014,.202,.151,cloth],
    [0,.37,0,.214,.143,cloth],[0,.413,0,.202,.115,cloth],
    [0,.461,0,.091,.085,cloth],[0,.497,0,.077,.07,trim],
    [0,.574,0,.052,.05,skin]],16);
  for(const d of sides){
    k.face([0,.282,.171],[d*.112,.407,.122],[d*.076,.471,.059],
      [d*.049,.438,.105],pale);
    k.face([d*.051,.064,.152],[d*.154,.064,.099],
      [d*.133,.137,.099],[d*.042,.137,.147],shade);
    rod(k,[d*.042,.137,.147],[d*.135,.137,.098],.009,pale);
  }
  for(const [y,z]of [[-.09,.164],[.007,.152],[.105,.132],[.205,.146],[.3,.168]]){
    k.box(0,y,z,.018,.017,.009,0xfff4c6);
  }
  k.box(.031,.427,.119,.009,.051,.012,dark);
  k.box(.031,.397,.13,.02,.017,.012,0xbeaa87);
}
function mask(k){
  portrait(k,skin,0);
  const a=[0,-.009,.12],b=[0,-.046,.143],c=[0,-.117,.106];
  for(const d of sides){
    const p=[d*.077,-.018,.092],q=[d*.076,-.056,.093],r=[d*.054,-.103,.091];
    k.face(a,p,q,b,0xfcf0ed);k.face(b,q,r,c,0xe5cbd3);
    rod(k,p,[d*.103,.011,-.012],.003,0xf3e9df);
    rod(k,r,[d*.099,-.037,-.009],.003,0xc7b6af);
  }
}
function sleeves(k,add,d){
  add('arm'+d);
  rings(k,[[0,-.312,0,.068,.071],[0,-.246,0,.086,.082,cloth],
    [0,-.189,0,.078,.08,cloth],[0,-.06,0,.093,.091,cloth],
    [0,.031,0,.076,.076,cloth],[0,.065,0,.042,.057,pale]],10);
  add('cuff'+d);
  rings(k,[[0,-.283,0,.041,.042],[0,-.214,0,.048,.044,0xebe4cb],
    [0,-.202,0,.068,.061,trim],[0,-.178,0,.076,.063,shade],
    [0,-.071,0,.082,.078,cloth],[0,.019,0,.071,.069,cloth]]);
  add('hand'+d);
  const cotton=0xf1e5ce;
  rings(k,[[0,-.058,0,.025,.038],[0,-.019,0,.043,.045,cotton],
    [0,.013,0,.046,.045,cotton],[0,.037,0,.032,.033,cotton]]);
  k.box(-.038*d,0,.018,.024,.07,.03,cotton);
  for(let i=0;i<4;i++)k.box(-.013*d,-.039,-.031+.019*i,.053,.034,.017,0xe1d6c3);
}
export function* uniform(k,add,pack){
  for(const d of sides){
    add('foot'+d);
    rings(k,[[0,-.109,.057,.064,.136],[0,-.088,.058,.064,.137,0x141c1e],
      [0,-.056,.051,.067,.132,dark],[0,-.014,.011,.057,.087,dark],
      [0,.033,0,.058,.068,dark]],10);
    add('calf'+d);
    rings(k,[[0,-.411,0,.055,.063],[0,-.363,0,.064,.065,dark],
      [0,-.216,0,.077,.082,dark],[0,-.198,0,.082,.085,trim],
      [0,-.144,0,.071,.074,0x374444],[0,.036,0,.071,.079,0x444948]]);
    add('hip'+d);
    rings(k,[[0,-.448,0,.063,.073],[0,-.266,0,.084,.098,0x353e43],
      [0,-.146,0,.096,.106,0x313e45],[0,.039,0,.101,.113,0x374346]]);
    yield;
  }
  add('chest');
  coat(k);pack(k);yield;
  add('head');mask(k);yield;
  for(const d of sides){sleeves(k,add,d);yield;}
}
