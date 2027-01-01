import {bottle} from './north-mart-goods.js';
import {coats,partner,skin} from './north-mart-coats.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

function grasp(k){
  const rose=0xdea283;
  rings(k,[[0,-.033,0,.029,.029],[.009,-.021,.007,.041,.031,skin],
    [.01,.022,.007,.043,.032,skin],[.009,.038,.003,.027,.029,skin]],9);
  // The bottle axis is 89 mm in front of the wrist. Curl four
  // fingers around the outside and oppose them with the thumb.
  for(let j=0;j<4;j++){
    const h=(j-1.5)*.0188,m=h-.002*j;
    const a=[.042,h,.025],b=[.058,m,.077],c=[.052,m,.115],d=[.031+j*.003,m+.004,.139];
    rod(k,a,b,.0093,skin);rod(k,b,c,.0091,j%2?rose:skin);
    rod(k,c,d,.0086,skin);
    k.box(...d,.013,.014,.011,0xeeb897);
  }
  rod(k,[-.018,.009,.012],[-.048,.026,.046],.014,skin);
  rod(k,[-.048,.026,.046],[-.059,.021,.092],.013,rose);
  k.box(-.068,.023,.088,.008,.015,.022,0xf2bda4);
}

export function* moving(k,start,offsets){
  const mark=()=>offsets.push(k.count-start);
  for(let i=0;i<2;i++){
    const dye=coats[i];
    mark();
    rings(k,[[0,-.353,0,.055,.05],[0,-.307,0,.077,.076,dye],
      [0,-.117,0,.089,.093,dye],[0,.015,0,.092,.092,dye],[0,.067,0,.035,.041,dye]]);
    mark();
    rings(k,[[0,-.322,0,.038,.03],[0,-.23,0,.054,.05,skin],
      [0,-.221,0,.066,.061,0x493f42],[0,-.193,0,.069,.071,0x493f42],
      [0,-.043,0,.077,.079,dye],[0,.04,0,.061,.064,dye]]);
    mark();grasp(k);
    mark();yield;
    partner(k,i);
    yield;
  }
  mark();
  bottle(k,0,0,0,0);
  mark();
}
