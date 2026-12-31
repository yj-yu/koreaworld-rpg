import {portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';

const skin=0xe2a481,lining=0xfff7e2,gold=0xf3c364,wine=0x992c53;
const jade=0x156989,blue=0x1887a0,cloud=0x369cb6;
export function jeogori(k,cobalt){
  const front=cobalt?0xd14369:blue,trim=cobalt?0xab274c:jade;
  rings(k,[[0,.138,0,.148,.128],[0,.161,0,.151,.129,trim],
    [0,.178,0,.153,.132,gold],[0,.288,.013,.173,.137,front],
    [0,.388,0,.186,.11,front],[0,.424,-.013,.158,.102,trim],
    [0,.456,-.013,.074,.078,front],[0,.477,0,.065,.062,lining],
    [0,.555,.007,.052,.056,skin]],14);
  for(const s of [-1,1]){
    k.face([-.038,.304,.154],[-.039+.018*s,.336,.15],[.051*s,.467,.062],
      [.073*s,.459,.068],lining);
  }
  k.face([-.104,.283,.141],[-.074,.274,.153],[.072,.446,.09],[.046,.456,.087],lining);
  k.box(-.059,.301,.152,.043,.032,.037,wine);
  for(const s of [-1,1]){
    k.face([-.059+.035*s,.268,.167],[-.047,.28,.179],[-.059+.084*s,.312,.154],
      [-.059+.081*s,.274,.146],cobalt?gold:wine);
    k.face([-.051+.021*s,.082+.027*s,.164],[-.024+.021*s,.09+.027*s,.164],
      [-.032,.288,.173],[-.071,.287,.174],cobalt?gold:wine);
  }
}
export function head(k,i){
  portrait(k,i%2?0xd49774:skin,0);
  const x=i%2?-.083:.083;
  k.box(x,.002,-.134,.046,.023,.04,gold);
  k.box(x,.011,-.123,.028,.014,.044,wine);
}
export function arms(k,add,s,cerulean){
  const c=cerulean?lining:blue,p=cerulean?0xeee5dc:cloud;
  add('arm'+s);
  rings(k,[[0,-.32,0,.079,.074],[0,-.213,0,.078,.081,c],
    [0,-.106,0,.083,.084,c],[0,.014,0,.084,.093,p],
    [0,.049,0,.054,.06,c]],9);
  add('sleeve'+s);
  rings(k,[[0,-.281,0,.051,.052],[0,-.249,0,.062,.057,lining],
    [0,-.237,0,.059,.063,gold],[0,-.138,0,.068,.062,p],
    [0,-.04,0,.081,.077,c],[0,.031,0,.081,.081,p]],9);
  add('hand'+s);
  k.box(0,0,0,.066,.089,.056,skin);
  k.box(.009*s,.027,.02,.047,.05,.031,skin);
  for(let j=0;j<4;j++)k.box(.02*s,j*.017-.029,.021,.039,.016,.027,0xd39674);
  if(s<0){
    k.box(0,.035,0,.019,.103,.018,0x7a4532);
    k.box(0,.061,0,.029,.012,.024,gold);
  }
}
