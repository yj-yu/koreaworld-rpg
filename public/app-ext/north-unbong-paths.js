import {soil,grit} from './north-unbong-clay.js';
import {row} from './north-unbong-homes.js';
const {sin,cos,ceil}=Math;

// Drape the hard-packed crossings close to the field. The existing
// terrain remains the walking surface, up to each first riser.
export function* plot(k,ground,x,z,w,d,texture,col,h,ruffle=0){
  const m=ceil(w/2.473),n=ceil(d/2.015);
  function point(i,j){
    const u=x+w*i/m+((i===0||i===m)?ruffle*sin(j*6.85+i):0);
    const v=z+d*j/n+((j===0||j===n)?ruffle*cos(i*4.91+j):0);
    return [u,ground(u,v)+h,v];
  }
  for(let j=0;j<n;j++){
    for(let i=0;i<m;i++){
      k.face(point(i,j+1),point(i+1,j+1),point(i+1,j),point(i,j),col,texture,.979);
    }
    if(j%3===2)yield;
  }
}

export function* lane(k,{ground}){
  for(const [i,[u,,v]]of row.entries()){
    yield* plot(k,ground,u-14.1,v-7.271,28.2,16.741,grit,0xd6cbb8,.043,.121);
    yield* plot(k,ground,u-3.536,v-13.022,2.884,6.42,grit,0xebe5df,.069,.16);
    if(i===1){
      yield* plot(k,ground,u-3.651,v+6.564,2.937,8.642,grit,0xf2eae2,.067,.14);
      yield* plot(k,ground,-15.09,-16.095,27.24,2.24,grit,0xddd8cb,.037,.187);
      continue;
    }
    yield* plot(k,ground,-3.72,7.819,3.006,11.435,grit,0xfff7eb,.08,.092);
    yield* plot(k,ground,-14.228,10.234,12.106,6.78,grit,0xf7ede0,.052,.128);
    yield* plot(k,ground,-35.206,16.211,36.061,1.414,grit,0xe4dfd1,.033,.179);
    yield* plot(k,ground,.409,10.803,12.271,6.296,soil,0xd9c6b3,.043,.082);
    yield* plot(k,ground,-16.352,-12.938,1.853,29.103,grit,0xede5db,.034,.16);
    yield* plot(k,ground,-33.964,-17.902,16.69,33.937,soil,0xb9aa97,.031,.094);
  }
  yield* plot(k,ground,-34.615,-42.584,8.551,21.229,soil,0xc7c1ac,.034,.098);
  yield* plot(k,ground,16.27,-13.935,13.43,27.161,soil,0xd8c5ab,.041,.092);
}
