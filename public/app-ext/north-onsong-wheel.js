import {tile,sign} from './north-onsong-letters.js';
import {axis,chalk} from './north-onsong-circuit.js';
import {shaft} from './north-pegae-tube.js';

const blue=0x11499e,red=0xb81b21,white=0xfffdf4;
const {PI,sin,cos}=Math;
export const gate=-37.36;
const span=3.91,depth=.567;

function arc(k){
  const point=(a,z,r)=>[(2.88+2.14*r)*sin(a),1.092+(2.63+1.18*r)*cos(a),z];
  for(let j=-8;j<=7;j++){
    const a=j*PI/16,b=a+PI/16;
    const A=(z,r)=>point(a,z,r),B=(z,r)=>point(b,z,r);
    k.face(A(-depth,1),A(depth,1),B(depth,1),B(-depth,1),white);
    k.face(A(depth,0),A(-depth,0),B(-depth,0),B(depth,0),0xc5c5c1);
    for(const f of [-1,1]){
      const z=depth*f,p=f===1?A:B,q=f===1?B:A;
      k.face(p(z,0),q(z,0),q(z,.117),p(z,.117),blue);
      k.face(p(z,.117),q(z,.117),q(z,1),p(z,1),white);
    }
  }
  for(const f of [-1,1])for(let i=-4;i<=4;i++){
    const t=Math.abs(i)===4?.136:.173;
    const a=f*i*.2095,b=f*t*.5,z=(depth+.009)*f;
    k.face(point(a-b,z,.207),point(a+b,z,.207),point(a+b,z,.926),point(a-b,z,.926),white,tile(Math.abs(i)===4?7:i+3));
  }
}

function wheel(k,x,h){
  const radius=1.081;
  k.box(x,h*.5-.08,0,2.105,h+.19,1.127,chalk);
  shaft(k,[x,h,-.715],[x,h,.715],radius,red,28,radius,true);
  for(const f of [-1,1]){
    const vs=(a,r,d)=>[x+r*cos(a)*f,h+r*sin(a),d*f];
    for(let i=0;i<28;i++){
      const a=PI*i/14,b=a+PI/14;
      const band=(l,m,r,n,col)=>k.face(vs(a,l,m),vs(b,l,m),vs(b,r,n),vs(a,r,n),col);
      band(1.081,.714,.984,.783,0xe83e32);
      band(.984,.783,.806,.783,red);
      band(.806,.783,.692,.802,blue);
      band(.692,.802,.692,.726,0x143076);
    }
    const p=(u,v)=>[x+u*f,h+v,f*.728];
    k.face(p(-.7,-.7),p(.7,-.7),p(.7,.7),p(-.7,.7),white,sign(x<0?0:1));
  }
}
export function arch(k,block){
  const y=k.floor(axis,gate);
  k.place(axis,y,gate,0);
  arc(k);
  for(const s of [-1,1]){
    const x=span*s;
    wheel(k,x,1.112);
    k.box(x,.083,0,2.38,.295,1.834,0xc4c3bd);
    block(axis+x,gate,1.202,.927,3.12);
  }
  k.place(0,0,0,0);
}
