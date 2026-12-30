import {spring,stream} from './north-chongjin-panels.js';
import {sides,creamWhite,iron,ink} from './north-chongjin-yard-paint.js';
import {shade} from './north-chongjin-footings.js';
import {sack,valise} from './north-chongjin-luggage.js';
import {rod} from './north-moorings.js';

const mortar=0xf3f6f2,verge=0x75bd83,pole=0x518c54,paint=0x66a470;
const span=1.928;
function post(k,x){
  shade(k,x,0,.228,.237,.139);
  k.box(x,.233,0,.245,.471,.241,mortar);
  k.box(x,1.431,0,.223,1.989,.224,paint);
  k.box(x,.871,0,.231,.783,.23,verge);
  k.box(x,2.326,0,.293,.143,.284,pole);
  k.box(x,2.372,0,.207,.094,1.926,pole);
  k.box(x,.384,.377,.166,.134,.437,pole);
}
function poster(k,x,art){
  k.box(x,1.386,0,1.708,1.133,.094,iron);
  for(const d of sides){
    const z=d*.056;
    k.face([x-.813*d,.854,z],[x+.813*d,.854,z],[x+.813*d,1.92,z],
      [x-.813*d,1.92,z],0xffffff,art);
    k.box(x,d*.566+1.386,0,1.728,.043,.116,ink);
    k.box(x+.84*d,1.389,0,.027,1.119,.119,0x253b39);
  }
}
function castor(k,x,z){
  const at=(i,s,t=.076)=>{
    const a=i*Math.PI/6;
    return [x+s,.076+t*Math.sin(a),z+t*Math.cos(a)];
  };
  for(let i=0;i<12;i++){
    k.face(at(i,-.023),at(i+1,-.023),at(i+1,.023),at(i,.023),ink);
    for(const d of sides){
      const r=.023*d;
      k.face(at(i,r),at(i+1,r),at(i+1,r,.034),at(i,r,.034),ink);
      k.face(at(i,r,.034),at(i+1,r,.034),at(i,r+d*.013,0),null,iron);
    }
  }
  for(const d of sides)rod(k,[x+.033*d,.076,z],[x+d*.029,.161,z],.011,iron);
  shade(k,x,z,.048,.06,.064);
}
function trolley(k){
  for(const d of sides){
    const x=1.677+d*.262;
    rod(k,[x,.131,.526],[x,.875,.123],.019,iron);
    rod(k,[x,.728,.202],[x,.173,.177],.018,pole);
    rod(k,[x,.12,.53],[x,.148,.092],.017,pole);
    for(const v of [.13,.545])castor(k,x,v);
  }
  for(let i=0;i<5;i++)k.box(1.677,.176,.168+.089*i,.535,.019,.037,iron);
  k.box(1.677,.867,.127,.561,.044,.056,pole);
}
export function* shelter(k,block){
  // Modelled on a Chongjin street photograph. The stand at the
  // end of the station benches is an inferred location.
  const x=29.84,h=.12,z=12.518;
  k.place(x,h,z,0);
  for(const u of [-span,0,span])post(k,u);
  k.box(0,2.452,0,6.238,.165,2.168,verge);
  k.box(0,2.389,0,6.121,.091,2.093,pole);
  for(const d of sides){
    k.box(0,2.552,1.051*d,6.226,.055,.098,paint);
    k.box(d*3.083,2.559,0,.063,.05,2.06,paint);
    k.box(d*1.78,2.362,0,2.59,.093,.111,pole);
  }
  k.box(0,.414,.368,4.057,.13,.512,pole);
  k.box(0,.476,.368,4.087,.041,.53,verge);
  poster(k,-span/2,spring);poster(k,span/2,stream);
  block(x,h,z+.252,4.116,.764,2.428);
  yield;
  valise(k,1.362,.499,.341,.847,.426,0x534135);
  sack(k,.685,.499,.357,.197,.46,0x3d5254,1);
  k.box(.316,.628,.383,.246,.276,.309,0xb45037);
  k.box(.316,.77,.381,.256,.035,.321,creamWhite);
  yield;
  k.place(x,h,z+.691,0);
  trolley(k);
  block(x+1.677,h,z+1,.683,.689,.927);
  yield;
}
