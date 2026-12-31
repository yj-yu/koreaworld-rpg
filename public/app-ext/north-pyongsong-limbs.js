import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {head,jacket,coat,tones} from './north-pyongsong-clothes.js';

const wool=[0x29252b,0x393538,0x1b2534,0x36342e,0x36353e,0x494840];
const shoe=0x222026,sole=0x363334;

function hand(k,tone,s){
  rings(k,[[0,-.041,.008,.028,.033],[0,-.028,0,.052,.042,tone],
    [0,.015,.003,.049,.042,tone],[0,.042,0,.039,.022,tone]],6);
  for(let j=-1;j<3;j++){
    const x=(j-.5)*.018;
    rod(k,[x,-.048,.019],[x,-.018,.046],.009,tone);
  }
  rod(k,[-s*.036,.027,.012],[-s*.027,.004,.05],.011,tone);
}
export function* person(k,add,i){
  const suit=coat[i],skin=tones[i],pants=wool[i];
  add('jacket');jacket(k,i);yield;
  add('head');yield* head(k,i);
  for(const s of [-1,1]){
    add('arm'+s);
    k.barrel(0,0,[[-.364,.059,suit],[-.306,.069,suit],
      [-.21,.067,suit],[0,.089,suit],[.047,.06]],8);
    add('elbow'+s);
    k.barrel(0,0,[[-.32,.039,skin],[-.268,.041,suit],
      [-.253,.055,suit],[-.126,.063,suit],[0,.07,suit],[.061,.053]],8);
    add('hand'+s);hand(k,skin,s);
    yield;
    add('hip'+s);
    k.barrel(0,0,[[-.491,.064,pants],[-.422,.084,pants],
      [-.25,.094,pants],[.027,.097,pants],[.06,.081]],9);
    add('knee'+s);
    k.barrel(0,0,[[-.445,.074,pants],[-.409,.09,pants],
      [-.308,.077,pants],[-.139,.09,pants],[-.016,.077,pants],[.045,.057]],9);
    add('shoe'+s);
    rings(k,[[0,-.077,.052,.063,.137],[0,-.051,.057,.074,.146,sole],
      [0,-.012,.056,.073,.141,shoe],[0,.03,.014,.073,.099,shoe],
      [0,.061,-.009,.062,.063,shoe]],9);
    yield;
  }
}
