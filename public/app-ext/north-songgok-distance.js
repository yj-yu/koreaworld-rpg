import {sides,edging} from './north-songgok-palette.js';
import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';

const dirt=[448,68,58,36],straw=0xd2ac70;
function* drive(k,land,base,z,w,d,seed){
  // Follow the relief in short bands, including the tracks worn
  // beside the stacks of crates. Leave both mapped roads clear.
  const rnd=source(seed),nu=Math.ceil(w/2.22),nv=Math.ceil(d/1.203);
  const at=(u,v,h=.018)=>[u,land(u,v)+h,v];
  for(let i=0;i<nu;i++){
    const x=base+i*w/nu,a=base+(i+1)*w/nu;
    for(let j=0;j<nv;j++){
      const v=z+j*d/nv,b=z+(j+1)*d/nv;
      k.face(at(x,v),at(x,b),at(a,b),at(a,v),rnd()>.41?straw:0xcfac78,dirt);
    }
    for(const offset of [.662,2.446]){
      const v=z+d-offset;
      k.face(at(x,v,.033),at(x,v+.254,.033),at(a,v+.254,.033),at(a,v,.033),
        0xbe9762,dirt);
    }
    for(let j=0;j<4;j++){
      const u=x+rnd()*(a-x-.271),v=z+rnd()*d;
      k.face(at(u,v,.042),at(u+.153,v+.025,.042),at(u+.139,v+.115,.043),
        at(u+.01,v+.088,.042),j%2?0xbc955c:0xdab279);
    }
    if(i%2===1)yield;
  }
}
function verge(k,land,x,v,z){
  const p=(u,t,h)=>[u,land(u,t)+h,t];
  for(const d of sides){
    const a=x+d*.136;
    k.face(p(x,v,-.06),p(x,z,-.06),p(a,z,.329),p(a,v,.318),0xe1d279,edging);
  }
}
function post(k,land,block,x,z){
  const h=land(x,z);
  k.barrel(x,z,[[h-.076,.169,0x4b4943],[h+.287,.157,0x8a887f],
    [h+2.814,.132,0x797569],[h+7.762,.091,0x807970],[h+8.226,.082]],8);
  k.box(x,h+7.895,z,2.163,.117,.139,0x494643);
  for(const d of [-1,0,1]){
    k.barrel(x+d*.853,z,[[h+7.861,.033,0x383636],[h+8.122,.058,0x9aafbd],
      [h+8.183,.087,0xb7c5c9],[h+8.241,.036]],6);
  }
  block(x,h,z,.31,.31,8.227);
  return h;
}
export function* apron(k,land,block){
  yield* drive(k,land,-27.732,-18.671,21.306,7.453,581944);
  yield* drive(k,land,-.512,-18.219,28.756,9.822,62381);
  for(const d of sides){
    for(let i=0;i<12;i++)verge(k,land,d<0?-6.948:-.695,-21.45-i*3.655,-25.1-i*3.655);
    yield;
  }
  // The pole line follows the angled farm track. Keep the clear
  // space above the lane at the wire low points.
  let prev;
  for(let i=0;i<5;i++){
    const x=-7.173-.143*i,z=-12.353-31.662*i,h=post(k,land,block,x,z);
    if(i){
      for(const d of [-1,0,1]){
        const at=t=>[prev[0]+(x-prev[0])*t+d*.853,
          prev[1]+(h-prev[1])*t+8.241-3.413*t*(1-t),prev[2]+(z-prev[2])*t];
        for(let j=0;j<8;j++)rod(k,at(j/8),at((j+1)/8),.012,0x393736);
      }
    }
    prev=[x,h,z];
    yield;
  }
}
