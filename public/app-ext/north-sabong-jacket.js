// An upright commuter with a soft cap, buttoned jacket and
// trousers tucked clear of the chain on the right.
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {frame} from './north-kimchaek-kit.js';
import {features,heels} from './north-pedestrian.js';
import {black} from './north-sabong-roadster.js';

const skin=0xe4ac82,cheek=0xc68860,dark=0x2f3540;
const cloth=0x5c6871,hem=0x384249,light=0x828a8d,linen=0xd9d4bb;
const both=[-1,1];
function head(k){
  features(frame(k,[0,-1.508,0]),0,0x251e1b,skin,cheek);
  rings(k,[[0,.032,0,.091,.078],[-.009,.058,0,.103,.089,dark],
    [-.025,.084,0,.107,.094,black],[-.034,.133,0,.068,.072,black]],12);
  rings(k,[[0,.063,0,.114,.099],[.003,.094,0,.124,.109,hem],
    [-.01,.138,0,.116,.112,0x49515e],[-.019,.174,0,.064,.063,hem]],12);
  const brim=frame(k,[.084,.072,0],0,0,-.158);
  brim.box(0,0,0,.151,.014,.167,dark);
  brim.box(.053,0,0,.079,.013,.139,dark);
  k.box(.116,.094,0,.012,.024,.046,0xb09b65);
}
function jacket(k){
  rings(k,[[0,-.116,0,.084,.105],[-.012,-.076,0,.134,.156,dark],
    [-.006,.014,0,.136,.168,dark],[.002,.066,0,.117,.133,dark]],12);
  rings(k,[[0,-.012,0,.146,.172],[.018,.033,0,.159,.178,hem],
    [.034,.124,0,.136,.155,cloth],[.082,.254,0,.142,.167,cloth],
    [.135,.384,0,.127,.208,cloth],[.161,.438,0,.116,.202,cloth],
    [.18,.474,0,.081,.08,hem]],12);
  rings(k,[[.18,.442,0,.064,.067],[.219,.565,0,.072,.063,skin]],10);
  k.face([.28,.464,-.077],[.288,.465,.085],[.264,.335,.002],null,linen);
  rod(k,[.191,.091,0],[.279,.386,0],.007,hem);
  for(const d of both){
    k.face([.236,.459,.106*d],[.295,.472,.062*d],
      [.292,.407,.091*d],[.266,.314,.023*d],hem);
    rod(k,[.273,.437,.126*d],[.264,.344,.024*d],.004,light);
    const q=frame(k,[.248,.323,d*.091],0,0,-.319);
    q.box(0,0,0,.022,.064,.082,cloth);
    q.box(.009,.021,0,.016,.016,.091,hem);
  }
  for(let i=0;i<4;i++)k.box(.198+.022*i,.106+.067*i,0,.015,.015,.015,0x232322);
  k.box(.276,.381,-.102,.015,.023,.034,0xb42924);
}
export function* commuter(k,add){
  add('chest');jacket(k);yield;
  add('head');head(k);yield;
  for(const d of both){
    add('shoulder'+d);
    rings(k,[[0,-.328,0,.054,.061],[0,-.192,0,.066,.073,cloth],
      [0,-.046,0,.082,.086,cloth],[0,.044,0,.056,.059,cloth]]);
    add('elbow'+d);
    rings(k,[[0,-.257,0,.044,.044],[0,-.218,0,.053,.047,hem],
      [0,-.195,0,.057,.054,cloth],[0,-.126,0,.059,.064,cloth],
      [0,-.014,0,.061,.065,cloth],[0,.027,0,.048,.047,cloth]]);
    add('hand'+d);
    k.box(-.012,.019,0,.081,.064,.077,skin);
    k.box(-.024,-.012,-d*.031,.054,.037,.027,cheek);
    for(let i=-1;i<=1;i++)k.box(.023,-.008,.018*i,.034,.048,.015,skin);
    yield;
    add('hip'+d);
    rings(k,[[0,-.445,0,.068,.066],[0,-.306,0,.077,.081,dark],
      [0,-.175,0,.099,.091,dark],[0,-.036,0,.104,.104,dark],[0,.048,0,.078,.082,dark]]);
    add('knee'+d);
    rings(k,[[0,-.406,0,.051,.054],[0,-.369,0,.063,.064,black],
      [0,-.337,0,.066,.068,dark],[0,-.316,0,.068,.068,d===1?0x84796b:dark],
      [0,-.143,0,.071,.079,dark],[0,.035,0,.068,.069,dark]]);
    add('foot'+d);
    heels(frame(k,[0,-.099,0]),[0,0,0]);
    k.box(.111,-.119,0,.084,.035,.114,black);
    k.box(.111,-.118,d*.058,.052,.017,.007,0xe8962a);
    yield;
  }
}
