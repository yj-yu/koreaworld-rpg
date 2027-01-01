// Inward opening doors, a stone threshold and the raised floor at
// the inner end of the yard. Keep the hinge leaves against the sides.
import {oak,board,gate,rock,gravel,end} from './north-pukan-paint.js';
import {court} from './north-pukan-plots.js';
import {place} from './north-pukan-finish.js';
const ash=0x535352,wood=0x754129,white=0xfff7ec,bronze=0x776039;
export function lintel(k,x,h,z,w){
  k.box(x,h-.071,z,w,.118,.21,0x774b31);
  k.box(x,h+.064,z,w+.172,.162,.255,white,oak);
  for(const sign of [-1,1]){
    k.box(x+sign*(w*.5-.23),h-.12,z+.026,.211,.263,.323,wood);
    k.box(x+sign*(w*.5-.23),h-.052,z+.036,.37,.102,.37,0xa46e48);
  }
}

export function* entry(k,hit,y){
  place(k,court,y);
  k.box(0,-.327,1.56,4.3,.715,7.89,0x9e8d76,gravel);
  for(let i=0;i<4;i++){
    const v=-2.34+i*1.94;
    for(const u of [-2.05,0])k.face([u,.034,v],[u+2.05,.034,v],[u+2.05,.034,v+1.94],[u,.034,v+1.94],white,gravel);
    const z=v+.318;
    k.box(.03,.04,z,1.17,.027,.546,0x847d71);
    k.face([-.554,.059,z+.273],[.615,.059,z+.273],[.615,.059,z-.273],[-.554,.059,z-.273],white,rock);
  }
  k.box(0,-.096,5.87,2.23,.281,1.12,0x857b71,rock);
  k.box(0,.103,-1.966,4.13,.293,.918,white,rock);
  k.box(0,.227,-1.957,4.03,.047,.89,0xb3a898);
  k.box(0,.071,-1.363,4.073,.116,.357,0xa79d90);
  k.front(0,.391,-2.12,3.63,.209,white,oak);
  for(let i=0;i<7;i++)k.box(0,.281,-2.17+i*.097,3.834,.046,.091,0x9d6a44);
  for(const s of [-1,1]){
    k.box(1.859*s,.176,1.31,.326,.322,5.29,white,rock);
    k.box(1.821*s,.336,1.283,.412,.083,5.331,0xb8a384);
    for(const z of [-1.568,.821,3.681]){
      k.box(s*1.871,.382,z,.278,.41,.278,0x88786a);
      k.box(s*1.871,1.536,z,.168,2.244,.168,white,oak);
      k.box(s*1.871,2.48,z,.214,.23,.357,0xaa7246);
    }
    hit(1.854*s,-.065,1.32,.514,5.43,2.77);
    // An open leaf with three iron straps and an inset pull.
    for(const z of [4.13,6.27]){
      k.box(s*1.076,.261,z,.32,.49,.322,white,rock);
      k.box(s*1.076,1.353,z,.212,2.31,.223,white,oak);
    }
    k.box(s*1.093,1.266,4.769,.116,2.105,1.045,white,board);
    for(const h of [.41,1.42,2.131]){
      k.box(s*1.002,h,4.769,.071,.077,.98,wood);
      k.box(s*.958,h,4.474,.023,.094,.384,ash);
    }
    k.box(s*1.079,1.268,5.882,.076,2.009,.592,white,gate);
    k.box(s*.982,1.27,5.152,.078,.211,.024,bronze);
    hit(s*1.096,-.061,5.22,.352,2.44,2.53);
    yield;
  }
  for(const z of [4.013,5.342,6.392]){
    k.box(0,2.328,z,2.59,.073,.217,wood);
    if(z>6)lintel(k,0,2.395,z,2.63);
  }
  k.face([-1.04,2.323,6.28],[1.04,2.323,6.28],[1.04,2.323,4.13],[-1.04,2.323,4.13],white,end);
  for(let i=-3;i<4;i++)k.box(.305*i,2.312,5.184,.073,.089,2.199,wood);
}
