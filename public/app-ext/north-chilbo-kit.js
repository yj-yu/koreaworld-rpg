import {rings} from './north-arm-poses.js';
import {sides} from './north-chilbo-approach.js';
import {colours,jersey,playerHead} from './north-chilbo-shirts.js';

const sole=0x49413e,white=0xf6f1e5;
function shoes(k,{i,trim},d){
  const top=i===3||i===6?0x363545:white;
  rings(k,[[0,-.091,.046,.059,.143],[0,-.063,.046,.062,.148,sole],
    [0,-.048,.044,.064,.144,white],[0,-.024,.043,.063,.136,top],
    [0,-.008,.026,.059,.106,top],[0,.022,-.003,.054,.069,top]],10);
  k.box(.055*d,-.026,.046,.011,.028,.122,trim);
  for(let j=0;j<3;j++)k.box(0,-.011+.008*j,.109-.022*j,.077,.012,.012,0xd1cabd);
}
function leg(k,add,a,d){
  const {trousers:p,trim,shorts,skin,slim}=a;
  const r=slim?.087:.094;
  add('foot'+d);
  shoes(k,a,d);
  add('hip'+d);
  rings(k,[[0,-.45,0,.055,.066],[0,-.387,0,r-.016,.083,shorts?skin:p],
    [0,-.331,0,r-.013,.08,shorts?skin:p],[0,-.319,0,r+.007,.099,shorts?trim:p],
    [0,-.292,0,r+.005,.098,p],[0,-.174,0,r,.099,p],
    [0,-.061,0,r+.017,.112,p],[0,.049,0,r+.007,.106,p]],9);
  if(shorts)k.box(d*(r+.008),-.191,0,.01,.252,.021,trim);
  add('calf'+d);
  rings(k,[[0,-.421,0,.042,.042],[0,-.363,0,.049,.051,shorts?white:p],
    [0,-.316,0,.064,.067,shorts?white:p],[0,-.29,0,.059,.068,shorts?trim:p],
    [0,-.127,.012,.074,.079,shorts?skin:p],[0,-.044,0,.074,.081,shorts?skin:p],
    [0,.019,0,.062,.079,shorts?skin:p]],8);
}
function arm(k,add,{base,trim,skin,long},d){
  const hue=long?base:skin;
  add('arm'+d);
  rings(k,[[0,-.334,0,.049,.046],[0,-.294,0,.053,.056,hue],
    [0,-.216,0,.064,.067,hue],[0,-.18,0,.085,.084,hue],
    [0,-.156,0,.088,.089,trim],[0,-.061,0,.093,.089,base],
    [0,.019,0,.086,.083,base],[0,.054,0,.067,.061,base]],8);
  add('cuff'+d);
  rings(k,[[0,-.298,0,.029,.03],[0,-.261,0,.032,.036,skin],
    [0,-.235,0,.046,.041,long?trim:skin],[0,-.092,0,.059,.057,hue],
    [0,.014,0,.052,.054,hue]],8);
  add('hand'+d);
  rings(k,[[0,-.085,0,.037,.024],[0,-.054,0,.043,.029,skin],
    [0,-.021,0,.041,.028,skin],[0,.007,0,.029,.026,skin]],8);
  k.box(-d*.044,-.054,0,.023,.056,.036,skin);
  for(let i=0;i<4;i++)k.box((i-1.5)*.019,-.102,.002,.018,.05+.012*(i===1||i===2),.029,skin);
}
export function* clothes(k,add,i){
  const a=colours(i);
  add('chest');jersey(k,a);
  add('head');playerHead(k,a);yield;
  for(const d of sides){
    leg(k,add,a,d);
    arm(k,add,a,d);
    yield;
  }
}
