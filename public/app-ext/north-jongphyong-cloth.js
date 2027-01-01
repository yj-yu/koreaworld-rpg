import {portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {hat} from './north-jongphyong-hat.js';

const skin=[0xc78f69,0xae7655],shadow=[0x93644d,0x90553b];
const tee=[0xe9e4db,0x5a6c77],hem=[0xc5beb4,0x465960],shoe=0x313233;
const sides=[-1,1];

// Spread the knees so that the forearms can come down between them.
function rolled(k,i){
  const pants=i?0x3c4449:0x6d6858,fold=i?0x6b777b:0x817b67;
  const leg=skin[i];
  for(const s of sides){
    const u=.217*s;
    rings(k,[[u,.001,.134,.072,.136],
      [u,.033,.146,.081,.154,0x272529],[u,.067,.155,.076,.141,shoe],
      [u,.097,.121,.07,.083,shoe]],9);
    rings(k,[[u,.069,.103,.052,.055],[u,.172,.142,.061,.076,leg],
      [s*.231,.214,.166,.071,.084,leg],[s*.239,.218,.171,.089,.092,fold],
      [s*.241,.265,.193,.093,.109,fold],[s*.243,.272,.2,.083,.097,pants],
      [s*.248,.397,.261,.094,.112,pants],[s*.247,.468,.266,.077,.089,pants]],9);
    rings(k,[[s*.093,.197,-.03,.098,.121],[s*.121,.277,.007,.137,.175,pants],
      [s*.202,.358,.158,.116,.203,pants],[s*.249,.453,.263,.087,.097,pants]],9);
  }
  rings(k,[[0,.205,-.031,.168,.121],[0,.28,-.014,.192,.156,pants],
    [0,.325,-.008,.181,.146,0x433731]],10);
}

function shirt(k,i){
  const top=tee[i];
  rings(k,[[0,-.016,0,.186,.128],[0,.039,0,.199,.148,hem[i]],
    [0,.121,.011,.189,.139,top],[0,.27,.015,.212,.143,top],
    [0,.371,.013,.225,.117,top],[0,.424,.009,.121,.097,top],
    [0,.436,.013,.084,.081,hem[i]],[0,.511,.016,.063,.064,skin[i]]],12);
  for(const s of sides){
    k.face([s*.113,.118,-.105],[s*.171,.143,-.071],[s*.124,.217,-.098],
      null,hem[i]);
  }
}

function fist(k,i,s){
  const tone=skin[i];
  rings(k,[[0,-.04,0,.024,.038],[0,-.02,.006,.044,.041,tone],
    [0,.013,.009,.043,.042,tone],[0,.048,.003,.033,.027,tone]],8);
  for(let j=-1;j<=2;j++){
    const d=(j-.5)*.016;
    rod(k,[d,-.031,.01],[d,-.019,.047],.008,tone);
  }
  rod(k,[-s*.032,.008,.016],[-s*.019,-.003,.05],.014,shadow[i]);
}

export function* mechanic(k,add,i){
  add('legs');rolled(k,i);yield;
  add('shirt');shirt(k,i);yield;
  add('head');portrait(k,skin[i],2);yield;
  if(i)yield* hat(k);
  for(const s of sides){
    add('arm'+s);
    k.barrel(0,0,[[-.346,.054,skin[i]],[-.251,.066,skin[i]],
      [-.2,.069,hem[i]],[-.193,.084,tee[i]],[-.021,.092,tee[i]],
      [.028,.079,tee[i]],[.064,.048]],9);
    add('wrist'+s);
    k.barrel(0,0,[[-.294,.035,skin[i]],[-.179,.047,skin[i]],
      [-.098,.062,skin[i]],[-.05,.063,skin[i]],[.052,.042]],8);
    add('hand'+s);fist(k,i,s);
    yield;
  }
}
