import {portrait,frame} from './north-kimchaek-kit.js';
import {heels} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {parcel} from './north-tongchon-bag.js';

const skin=0xd99876,coat=0xc6bcb1,dark=0x9c8e88,lining=0xeee7dc;
export function jacket(k,tone,shade){
  rings(k,[[0,-.017,0,.164,.137],[0,.016,0,.163,.134,shade],
    [0,.075,.007,.153,.111,tone],[0,.168,.01,.145,.119,tone],
    [0,.263,.013,.178,.143,tone],[0,.36,0,.186,.126,tone],
    [0,.419,-.006,.175,.101,shade],[0,.47,-.024,.092,.08,tone],
    [0,.488,0,.074,.064,lining],[0,.578,0,.051,.051,skin]],14);
  k.face([0,.247,.164],[.098,.427,.091],[0,.472,.062],[-.107,.424,.104],lining);
  for(const d of [-1,1]){
    k.face([0,.262,.165],[d*.147,.364,.092],[d*.086,.482,.061],[d*.067,.4,.112],shade);
    k.face([d*.011,.338,.152],[d*.084,.485,.073],[d*.134,.439,.096],
      [d*.101,.393,.117],tone);
    k.box(d*.102,.079,.104,.092,.017,.019,shade);
  }
  for(let j=0;j<5;j++)k.box(-.015,.261-j*.051,.158-.009*j,.014,.016,.024,lining);
}
function limbs(k,add,d){
  add('foot'+d);heels(frame(k,[0,-.094,0],90),[0,0,0]);
  add('thigh'+d);
  rings(k,[[0,-.429,0,.046,.059],[0,-.216,0,.054,.069,0x926754],
    [0,-.129,0,.064,.065,0x6a6164],[0,.011,0,.089,.092,0x64575d]],8);
  add('calf'+d);
  rings(k,[[0,-.396,0,.029,.029],[0,-.298,0,.031,.034,0xa47667],
    [0,-.113,0,.047,.058,0xb67f6b],[0,.023,0,.044,.056,0xb47666]],8);
  add('upper'+d);
  rings(k,[[0,-.313,0,.052,.056],[0,-.155,0,.071,.063,dark],
    [0,-.052,0,.072,.089,coat],[0,.041,0,.074,.072,coat],[0,.063,0,.043,.049,dark]],9);
  add('sleeve'+d);
  rings(k,[[0,-.277,0,.045,.041],[0,-.251,0,.051,.049,lining],
    [0,-.193,0,.052,.058,dark],[0,-.034,0,.069,.068,coat],
    [0,.011,0,.054,.057,coat]],9);
  add('hand'+d);
  k.box(0,.008,0,.069,.069,.089,skin);
  for(let j=0;j<4;j++)k.box(.013*d,-.016,j*.022-.029,.044,.054,.019,0xc88b6a);
  k.box(-.03*d,.015,.019,.026,.058,.035,0xbb835e);
}
export function* shopper(k,add){
  add('jacket');jacket(k,coat,dark);yield;
  add('head');portrait(k,skin,0);
  k.box(.084,.021,-.099,.035,.022,.044,0x5d3339);yield;
  for(const d of [-1,1]){limbs(k,add,d);yield;}
  add('parcel');parcel(k);yield;
}
