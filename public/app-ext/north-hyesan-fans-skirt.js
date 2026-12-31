import {rings} from './north-arm-poses.js';

const {sin,cos,PI}=Math;
const light=0xfff2db,pearl=0xfdfbf4,gold=0xe1b673;
const flax=0xe1d5bc,blue=0x2b86b1,aqua=0x38a2c3;
export function shoes(k){
  rings(k,[[0,0,.049,.049,.122],[0,.018,.049,.049,.122,0x655658],
    [0,.039,.057,.051,.128,pearl],[0,.062,.051,.052,.112,light],
    [0,.097,-.006,.045,.059,flax],[0,.184,-.011,.033,.042,pearl]],10);
  k.face([-.041,.058,.107],[0,.045,.158],[.041,.058,.107],[0,.082,.061],gold);
}
export function* bell(k,cerulean){
  const c=cerulean?blue:light,b=cerulean?aqua:pearl;
  // Four radial folds per broad panel. Both bands at the bottom
  // follow the same joint weights as the main silk.
  const bands=[[.209,.131,.112],[.089,.17,.145,c],[-.193,.229,.194,b],
    [-.53,.298,.246,c],[-.758,.34,.303,b],[-.776,.345,.308,gold],
    [-.813,.352,.314,c],[-.824,.354,.317,b]];
  const n=40;
  function rib(i,j){
    const [h,w,d]=bands[j],r=2*PI*i/n,p=i%2?.955:1.03;
    return [w*p*cos(r),h,d*p*sin(r)];
  }
  for(let j=1;j<bands.length;j++){
    for(let i=0;i<n;i++){
      k.face(rib(i,j),rib(i+1,j),rib(i+1,j-1),rib(i,j-1),bands[j][3],null,i%2?.836:.96);
    }
    if(j%3===0)yield;
  }
}
