// Painted playground ornament and rainbow, simplified from the
// side view. The swing set and chutes stand clear on either side.
import {mark} from './north-kowon-print.js';

const white=0xdfded4,blue=0x68a4b2,red=0xac4441;
function star(k,x,y,z,w,col){
  for(let i=0;i<10;i++){
    const v=j=>{
      const a=j*Math.PI/5,r=j%2?w*.481:w;
      return [x-r*Math.sin(a),y+r*Math.cos(a),z];
    };
    const a=v(i),b=v(i+1);
    k.face([x,y,z],a,b,null,col);
    k.face([x,y,z],b,a,null,col);
  }
}
function* arc(k){
  const point=(j,r,z)=>{
    const a=(j/24-.09)*1.966;
    return [1.356-2.053*r*Math.cos(a),1.011+1.829*r*Math.sin(a),z];
  };
  for(let i=0;i<24;i++){
    for(const [a,b,c]of [[.838,.868,0x4d808d],[.868,1.066,blue],[1.066,1.099,0x4d808d]]){
      const panel=(j,z,p)=>[point(j,p,z),point(j+1,p,z)];
      const [A,B]=panel(i,.026,a),[C,D]=panel(i,.026,b);
      const [E,F]=panel(i,-.057,a),[G,H]=panel(i,-.057,b);
      k.face(A,B,D,C,c);
      k.face(F,E,G,H,c);
      if(a===.838)k.face(E,F,B,A,c);
      if(b===1.099)k.face(C,D,H,G,c);
    }
    if(i%3===0){
      const p=point(i+1,.956,.035);
      star(k,...p,.136,0xffd276);
      yield;
    }
  }
}
export function* arch(k,block){
  k.place(-6.742,0,-34.859,0);
  yield* arc(k);
  k.box(0,.173,0,1.951,.374,.923,blue);
  k.box(.182,.429,0,1.119,.15,.753,white);
  k.barrel(0,0,[[.503,.262,white],[.664,.201,0xb9d3d6],[1.803,.201,white],
    [2.882,.186,0xb9d3d6],[3.56,.123,red],[3.676,.086,red],[3.709,.025]],14);
  for(const d of [-1,1]){
    k.face([.113*d,.501,.05],[.526*d,.501,.05],[.158*d,1.093,.05],null,white);
    k.face([.526*d,.501,.05],[.113*d,.501,.05],[.158*d,1.093,.05],null,white);
  }
  k.front(0,2.344,.206,.317,.853,0xffffff,mark);
  star(k,0,3.226,.179,.092,red);
  block(-6.742,0,-34.859,1.956,.923,3.721);
}
