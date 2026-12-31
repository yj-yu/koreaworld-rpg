// The skins are laced together over two flared shells. Keep
// the contact planes shared with the ends of the beaters.
import {rod} from './north-moorings.js';
import {sides} from './north-onjong-plots.js';

const red=0xac3532,rim=0x642729,hide=0xffe7b5;
const cord=0xffd7ab,tassel=0xb03d3d;
export const head=.279,depth=.342,axis=.164;
export const stick=.247,ball=.028;
const pi=Math.PI;
function wheel(x,r,i){
  const a=i*pi/8;
  return [x,axis+r*Math.cos(a),depth+r*Math.sin(a)];
}

export function* janggu(k){
  const bands=[[0,.064,red],[.088,.071,red],[.119,.089,rim],
    [.128,.097,red],[.206,.149,rim],[.224,.15,red],
    [.253,.179,rim],[.272,.183,hide],[head,.165,hide]];
  for(const s of sides){
    for(let i=0;i<16;i++){
      let a=wheel(0,.064,i),b=wheel(0,.064,i+1);
      for(const [x,r,tone] of bands.slice(1)){
        const c=wheel(x*s,r,i+1),d=wheel(x*s,r,i);
        k.face(a,b,c,d,tone,null,.83);
        a=d;b=c;
      }
      k.face(a,b,[s*head,axis,depth],null,hide);
      rod(k,a,b,.007,rim);
    }
    const knot=wheel(s*.19,.151,-1);
    rod(k,[.122*s,.438,.069],knot,.018,red);
    rod(k,[.131*s,.447,.067],knot,.009,0xf0b93c);
    yield;
  }
  for(let i=0;i<16;i+=2){
    const a=wheel(-.249,.19,i),b=wheel(.249,.19,i+1);
    const c=wheel(-.249,.19,i+2);
    rod(k,a,b,.005,cord);rod(k,b,c,.005,cord);
    const p=wheel(-.018,.181,i+.47),q=wheel(.024,.181,i+.59);
    rod(k,p,q,.013,tassel);
  }
}

export const brass=.381,radius=.126;
export function gong(k){
  const at=(a,r,v)=>[r*Math.cos(a),r*Math.sin(a),v];
  const rings=[[.017,.104,0xc19553],[.087,.104,0xe6c163],
    [.116,.108,0xffdf73],[radius,.091,0xaf7340],[.113,.053,0x78552d]];
  for(let i=0;i<18;i++){
    const a=pi*i/9,b=a+pi/9;
    let l=at(a,0,.104),r;
    for(const [w,z,c] of rings){
      const A=at(a,w,z),B=at(b,w,z);
      if(r)k.face(l,r,B,A,c);else k.face(l,A,B,null,c);
      l=A;r=B;
    }
    k.face(r,l,[0,0,.041],null,0xa07842);
  }
  rod(k,[0,-.051,.052],[0,0,0],.016,rim);
}

export function beater(k,fine=false){
  rod(k,[0,0,-.065],[0,0,stick],fine?.008:.011,0xb37a3e);
  rod(k,[0,0,.035],[0,0,.066],.014,0xc33d37);
  if(!fine){
    for(let i=0;i<8;i++){
      const tip=t=>[ball*Math.cos(t),ball*Math.sin(t),stick];
      const l=tip(i*pi/4),r=tip((i+1)*pi/4);
      for(const t of sides)k.face(l,r,[0,0,stick+t*ball],null,t>0?hide:tassel);
    }
  }
}
