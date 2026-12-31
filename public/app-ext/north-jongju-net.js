import {rod} from './north-moorings.js';
import {court,cord} from './north-jongju-stone.js';

const white=0xf7f4e3,steel=0x356765,brass=0xc4ad73;
export const centre=[23.08,.027,49.503];
const width=8.16,depth=4.321;

// One worn rectangle and 40 mm doubles and singles lines.
function* stripes(k){
  const green=0x4c877a,umber=0xaf6454;
  const flat=(a,b,c,d,h,colour,t)=>{
    k.face([a,h,d],[b,h,d],[b,h,c],[a,h,c],colour,t);
  };
  k.box(0,-.019,0,width*2,.034,depth*2,umber);
  for(let i=0;i<10;i++){
    const x=-6.7+1.34*i;
    for(let j=0;j<5;j++){
      const z=-3.05+1.22*j;
      flat(x,x+1.34,z,z+1.22,0,(i+j*37)%7?green:0x528c7f,court);
    }
    if(i%5===0)yield;
  }
  for(const d of [-1,1]){
    for(const z of [2.59,3.03])flat(-6.7,6.7,d*z-.02,d*z+.02,.011,white);
    for(const x of [1.98,5.92,6.68])flat(d*x-.02,d*x+.02,-3.01,3.01,.01,white);
    flat(d*2,d*6.66,-.02,.02,.012,white);
  }
}

function stand(k,s){
  const z=s*3.05;
  for(const x of [-.159,.159]){
    rod(k,[x,.061,z],[x,.061,z+s*.638],.038,steel);
    rod(k,[x,.08,z+s*.562],[0,.59,z],.014,steel);
    k.box(x,.054,z+s*.613,.076,.108,.119,0x333932);
  }
  k.box(0,.116,z+s*.46,.364,.14,.25,0x436d63);
  k.box(0,.187,z+s*.46,.285,.008,.143,0x324846);
  k.barrel(0,z,[[0,.049,steel],[.622,.049,steel],[.646,.049,brass],
    [.698,.039,steel],[1.502,.029,brass],[1.56,.03]]);
  for(const y of [.781,1.498]){
    k.box(.041,y,z,.061,.041,.062,brass);
    rod(k,[.047,y,z],[.046,y-.068,z+s*.072],.01,steel);
  }
}

// The tape drops 26 mm in the centre. Mesh below the tape uses
// a cutout in the stone atlas, no extra transparent surface.
export function* badminton(k,block){
  const [x,y,z]=centre;
  k.place(x,y,z,0);
  yield* stripes(k);
  for(const s of [-1,1]){
    stand(k,s);
    block(x,y,z+s*3.352,.433,.72,.583);
  }
  block(x,y,z,.063,6.161,1.55);
  const point=(i,j)=>{
    const u=i/7.5-1;
    return [0,1.524+.026*u*u-j,3.041*u];
  };
  for(let i=0;i<15;i++){
    for(const [a,b,col]of [[0,.042,white],[.746,.76,0x574138]]){
      k.face(point(i,b),point(i+1,b),point(i+1,a),point(i,a),col);
    }
    for(let j=0;j<17;j++){
      const a=.042+.704*j/17,b=a+.704/17;
      k.face(point(i,b),point(i+1,b),point(i+1,a),point(i,a),0x443a31,cord);
    }
    if(i%5===2)yield;
  }
  k.place(0,0,0,0);
  return (a,b)=>Math.abs(a-x)<=width&&Math.abs(b-z)<=depth?y:undefined;
}
