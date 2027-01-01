import {frame,portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {heels} from './north-pedestrian.js';

const skin=0xd99a77,shirt=0xfcf8ed,fold=0xdde1df,blue=0x315aaf,navy=0x233b78;
const light=0x4466b6;
function skirt(k){
  for(const s of [-1,1]){
    const x=s*.103,z=.028*s;
    heels(frame(k,[x,0,z],90-s*6),[0,0,0]);
    rings(k,[[x,.1,z,.036,.035],[x,.196,z,.031,.037,skin],
      [x,.326,z,.057,.062,skin],[x,.467,z,.056,.053,skin],
      [x,.621,z,.077,.074,skin]],8);
  }
  rings(k,[[0,.466,0,.218,.184],[0,.504,0,.212,.18,navy],
    [0,.716,0,.192,.152,blue],[0,.809,0,.184,.137,blue],
    [0,.931,0,.151,.118,navy]],16);
  for(let i=-4;i<4;i++){
    const rim=(j,y,d,r)=>[Math.sin(j*.371)*d,y,Math.cos(j*.371)*r];
    const pts=(j,h)=>h?rim(j,.93,.166,.126):rim(j,.496,.234,.192);
    k.face(pts(i,0),pts(i+1,0),pts(i+1,1),pts(i,1),i%2?blue:light,null,.821);
  }
  k.box(0,.856,.007,.322,.051,.231,navy);
}
function blouse(k){
  rings(k,[[0,-.036,0,.14,.106],[0,.053,0,.152,.116,blue],
    [0,.081,0,.154,.117,navy],[0,.152,.002,.144,.113,shirt],
    [0,.279,.018,.173,.135,shirt],[0,.385,0,.188,.107,fold],
    [0,.421,-.009,.164,.103,shirt],[0,.469,-.011,.078,.07,shirt],
    [0,.567,.001,.056,.059,skin]],12);
  for(const s of [-1,1]){
    k.face([0,.351,.153],[.076*s,.303,.142],[.108*s,.423,.088],[.056*s,.462,.072],shirt);
    k.face([0,.315,.162],[s*.079,.423,.093],[s*.018,.361,.144],null,navy);
    k.face([s*.108,.312,.145],[s*.153,.299,.12],[s*.152,.421,.033],[s*.122,.439,.052],blue);
    k.face([s*.097,.283,.145],[s*.142,.297,.113],[s*.132,.395,-.069],[s*.121,.424,.003],blue);
  }
  for(const s of [-1,1]){
    k.face([0,.064,.132],[.11*s,.064,.094],[.133*s,.32,.126],[0,.321,.168],blue);
  }
  k.box(0,.311,.169,.079,.014,.009,light);
}
export function* baker(k,add){
  add('legs');skirt(k);yield;
  add('body');blouse(k);yield;
  add('head');portrait(k,skin,0);
  k.barrel(0,-.039,[[.084,.132,shirt],[.17,.139,fold],[.183,.135,shirt],
    [.202,.123,shirt],[.211,.095]],14);
  yield;
  for(const s of [-1,1]){
    add('arm'+s);
    rings(k,[[0,-.299,0,.045,.044],[0,-.195,0,.057,.056,skin],
      [0,-.183,0,.074,.079,fold],[0,-.16,0,.079,.085,shirt],
      [0,-.134,0,.084,.087,fold],[0,-.047,0,.092,.089,shirt],
      [0,.029,0,.073,.081,shirt],[0,.059,0,.043,.057,fold]],9);
    add('fore'+s);
    rings(k,[[0,-.266,0,.029,.028],[0,-.214,0,.031,.031,skin],
      [0,-.087,0,.049,.049,skin],[0,.017,0,.043,.043,skin]],9);
    add('hand'+s);
    k.box(0,.003,.022,.058,.051,.093,skin);
    for(let j=0;j<4;j++)k.box(-.031*s,.002,.056-.02*j,.056,.026,.016,0xc78866);
    k.box(-.02*s,.036,.008,.043,.021,.021,skin);yield;
  }
}
