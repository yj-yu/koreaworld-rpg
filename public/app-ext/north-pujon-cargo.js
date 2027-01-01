// Pale ribs fan out from a short stem. The outside leaves of the
// top row curl over the side board. The crop is drawn with the cart.
import {rod} from './north-moorings.js';
const {sin,cos}=Math;
const ivory=0xe7edba;
const dark=[0x417827,0x527a32,0x6b943d,0x53743b];
const mid=[0x92b946,0xb0c764,0x86ad49,0x9fbf52];

function greens(k,x,y,z,r,seam,tilt){
  const n=9,b=cos(tilt),c=sin(tilt);
  function p(u,h,v){
    return [x+r*u,y+r*(h*b-v*c),z+r*(v*b+h*c)];
  }
  for(let i=0;i<n;i++){
    const a=i*2.39996+seam,w=cos(a),d=sin(a);
    const scale=1-.83*i/n,tall=1-.72*scale*scale;
    const point=(l,v,h)=>p(l*w-v*d,h,l*d+v*w);
    const A=point(.041,-.206,-.875);
    const B=point(.041,.206,-.875);
    const C=point(.714*scale,.533*scale,tall-.397);
    const D=point(.714*scale,-.533*scale,tall-.391);
    const E=point(.91*scale,.496*scale,tall+.043);
    const F=point(.847*scale,-.438*scale,tall+.087);
    const G=point(.69*scale,.201*scale,tall+.219-.052*cos(a));
    const H=point(.772*scale,-.211*scale,tall+.236+.05*sin(a));
    const leaf=(scale>.68?dark:mid)[(i+seam)%4];
    k.face(A,B,C,D,scale>.491?mid[i%4]:ivory,null,.58);
    k.face(D,C,E,F,leaf,null,.81);
    k.face(F,E,G,H,scale<.26?0xe0ed88:leaf);
    if(i<3){
      const q=(l,r,h)=>point(l*scale,r,h);
      const U=q(.764,.071,tall-.385),V=q(.764,-.071,tall-.385);
      k.face(point(.057,-.127,-.856),point(.057,.127,-.856),U,V,0xdfe7ae);
      k.face(V,U,q(.943,0,tall+.084),null,ivory);
    }
  }

}

export function* freight(k){
  k.box(.077,.397,0,1.743,.344,1.013,0x4a6d32);
  for(let row=0;row<3;row++){
    const h=.491+row*.222;
    for(let j=0;j<4-row;j++)for(let i=0;i<7-row;i++){
      const t=i*4+j+row*13;
      const x=.056+.288*(i-3+row*.5)+.036*cos(t);
      const z=(j-1.5+row*.5)*.318+.031*sin(t);
      greens(k,x,h+.033*sin(3*t),z,.187+.012*cos(t),t,z*(row===1?2.18:.726));
    }
    yield;
  }
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const t=11*i+(s+1);
      greens(k,-.682+i*.291,.723+.038*cos(t),.517*s,.203+.011*sin(t),t,s*(1.14+.217*cos(t)));
    }
    const x=s*.693;
    rod(k,[x,.564,.646],[x,.998,.423],.011,0x92663e);
    rod(k,[x,.998,.423],[x,1.105,0],.011,0xb59268);
    rod(k,[x,1.105,0],[x,.967,-.444],.011,0xb59268);
    rod(k,[x,.967,-.444],[x,.558,-.632],.011,0x92663e);
  }
}
