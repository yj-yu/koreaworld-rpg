import {frame} from './north-kimchaek-kit.js';
import {stock} from './north-changsonggak-pantry.js';

const cream=0xf1e6d6,green=0x416965,blue=0x326a89,light=0x70a3b3;
const wood=0x8c5c37,pine=0xc18755,shade=0x58432e;
function awning(k){
  for(let j=0;j<19;j++){
    const a=(j-9)*.199,l=a-.1,r=a+.1;
    const c=j%2?cream:blue;
    k.face([l,2.153,1.297],[r,2.153,1.297],[r,2.488,-1.27],[l,2.488,-1.27],c);
    const p=(u,h)=>[u,h,1.297];
    k.face(p(l,2.049),p(r,2.049),p(r,2.153),p(l,2.153),c);
    k.face(p(a-.063,1.994),p(a+.063,1.994),p(r,2.049),p(l,2.049),c,null,.812);
  }
  for(const x of [-1.592,1.592]){
    k.box(x,1.107,.951,.068,2.18,.071,green);
    k.box(x,1.205,-.971,.068,2.414,.071,green);
    k.face([x,2.061,1.212],[x,2.061,-1.123],[x,2.462,-1.123],[x,2.158,1.212],light);
  }
  k.box(0,2.108,.948,3.267,.148,.179,green);
  k.box(0,2.285,-.974,3.271,.112,.177,green);
}
function cupboard(k){
  k.box(0,.484,-.752,3.228,.995,.441,wood);
  for(const d of [-.998,.998]){
    k.box(d,.566,-.522,.891,.637,.034,pine);
    k.box(d,.61,-.489,.141,.031,.052,shade);
  }
  for(let j=0;j<8;j++)k.box(0,1.067+j*.167,-.936,3.132,.156,.084,j%2?pine:wood);
  k.box(0,1.377,-.749,3.164,.049,.389,cream);
  for(const s of [-1,1]){
    const x=s*1.221;
    for(let j=0;j<4;j++)k.box(x,.999+.037*j,-.732,.481,.024,.316,cream);
    k.box(x,1.594,-.742,.281,.386,.285,shade);
    k.box(x,1.807,-.739,.283,.043,.289,cream);
  }
}

// The counter and its location are illustrative. Set both shoes
// and all the props on the same level base above the sloping yard.
export function* stand(kit,land,block){
  const x=16.333,z=31.118,angle=59.66,y=land(x,z)+.128;
  const k=frame(kit,[x,y,z],angle);
  k.box(0,-.214,0,3.437,.428,2.208,0x756e5e);
  block(x,y-.287,z,3.386,2.094,2.771,angle);
  k.box(0,.437,.653,3.237,.874,.654,green);
  k.box(0,.879,.653,3.359,.088,.762,cream);
  k.box(0,.166,.983,3.218,.045,.048,wood);
  for(let i=-6;i<=6;i++){
    k.box(i*.243,.504,.988,.224,.541,.035,i%3?light:0x77a7ae);
  }
  cupboard(k);awning(k);yield;
  yield* stock(k);
  return {x,y,z,angle};
}
