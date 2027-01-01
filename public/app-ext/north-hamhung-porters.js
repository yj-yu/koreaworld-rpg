import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {head,skin} from './north-hamhung-hair.js';
import {blouse} from './north-hamhung-coats.js';

const shoes=0x282527,sole=0x393531;

function fingers(k,s,tone,push){
  rings(k,[[0,-.038,.001,.024,.023],[0,-.019,.001,.047,.038,tone],
    [0,.021,0,.047,.04,tone],[0,.037,.003,.032,.032,tone]],7);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.019;
    rod(k,[x,.014,.028],[x,push?-.007:-.038,push?.092:.044],.009,tone);
    if(!push)rod(k,[x,-.038,.044],[x,-.049,.013],.009,tone);
  }
  rod(k,[-.039*s,.021,.012],[-.051*s,-.015,.042],.012,tone);
}
export function* shirt(k,add,i){
  add('jacket');blouse(k,i);yield;
  const shirt=i?0x617666:0x934945,tone=skin[i];
  for(const s of [-1,1]){
    add('arm'+s);
    k.barrel(0,0,[[-.34,.053,shirt],[-.284,.061,shirt],[-.163,.061,shirt],
      [-.041,.077,shirt],[0,.076,shirt],[.051,.049]],8);
    add('elbow'+s);
    k.barrel(0,0,[[-.303,.032,tone],[-.231,.042,shirt],[-.22,.053,shirt],
      [-.125,.056,shirt],[.001,.061,shirt],[.041,.051]],8);
    yield;
  }
}
export function* porter(k,add,i){
  const tone=skin[i],pants=i?0x675139:0x413835;
  add('head');yield* head(k,i);
  for(const s of [-1,1]){
    add('hand'+s);fingers(k,s,tone,i);
    yield;
    add('hip'+s);
    k.barrel(0,0,[[-.461,.058,pants],[-.405,.081,pants],
      [-.205,.098,pants],[.006,.094,pants],[.057,.073]],9);
    add('knee'+s);
    k.barrel(0,0,[[-.427,.077,pants],[-.388,.088,pants],
      [-.347,.082,pants],[-.211,.087,pants],[-.008,.074,pants],[.041,.066]],8);
    add('shoe'+s);
    rings(k,[[0,-.072,.041,.066,.126],[0,-.047,.046,.068,.13,sole],
      [0,-.014,.053,.066,.129,shoes],[0,.013,.029,.066,.101,shoes],
      [0,.055,-.01,.06,.068,0x201f1d]],9);
    k.box(0,-.016,.057,.093,.027,.044,0x47392e);
    yield;
  }
}
