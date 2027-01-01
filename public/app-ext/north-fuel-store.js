import {tiles} from './north-fuel-glass.js';
import {ribs} from './north-fuel-dials.js';
import {door,sash} from './north-fuel-bay.js';

const trim=0x39795d,cream=0xf5f0e1,green=0x3e926e;
// The white office and diamond band are visible through the open
// steelwork in the Wonsan photograph. Estimate bay sizes and depth.
export function* store(k,{arch},block){
  if(!arch)return;
  const z=-10.726,d=6.156,w=20.374;
  k.place(0,0,z,0);
  k.box(0,.264,-d/2,w,.842,d,0x7a827f);
  k.box(0,2.187,-d/2,w-.1,3.334,d-.081,cream);
  k.box(0,.628,-d/2,w+.082,.126,d+.087,green);
  for(const s of [-1,1]){
    k.front(s*5.092,2.098,0,10.19,2.837,0xfffcef,tiles);
    for(let i=0;i<2;i++)yield* sash(k,s*(3.614+4.38*i),i);
    k.box(s*9.976,2.127,.067,.329,3.249,.236,trim);
  }
  yield* door(k,0);
  k.box(0,3.503,-d/2,w+.277,.69,d+.28,0xe1ecda);
  k.box(0,3.135,-d/2,w+.286,.098,d+.327,trim);
  for(let j=-4;j<=4;j++){
    const x=j*2.338;
    function diamond(r,p,col){
      k.face([x-r,3.517,p],[x,3.517-r,p],[x+r,3.517,p],[x,3.517+r,p],col);
    }
    diamond(.308,.164,cream);diamond(.26,.179,0x285944);
  }
  yield;
  const back=-d/2;
  for(const s of [-1,1]){
    const a=back+s*(d/2+.318);
    const p=(x,y)=>[s*x*(w/2+.594),3.901+y*.768,y?back:a];
    for(let j=0;j<6;j++){
      const i=j/3-1,h=i+1/3;
      k.face(p(i,0),p(h,0),p(h,1),p(i,1),0x4aa975,ribs);
    }
    k.box(0,3.819,a,w+1.152,.21,.152,green);
    const x=s*(w/2+.397);
    k.face([x,3.807,-.044],[x,3.807,-d+.044],[x,4.659,back],null,cream);
    yield;
  }
  k.box(0,4.655,back,w+1.342,.108,.235,green);
  k.place(0,0,0,0);
  block(0,z+back,w,d,4.734);
  block(0,z+.684,2.822,1.344,.335);
}
