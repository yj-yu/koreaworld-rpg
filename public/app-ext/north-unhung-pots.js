import {rod} from './north-moorings.js';
import {dirt,rubber,earth} from './north-unhung-rubber.js';
import {floor} from './north-unhung-palette.js';

const ink=0x28262b,rust=0x784933;
export const level=u=>floor(u)+.149;
export function bed(k,x,v,l,w){
  k.place(0,0,0,0);
  const p=(x,z)=>[x,level(x),z];
  for(let i=0;i<14;i++){
    const a=v+i*l/14,b=v+(i+1)*l/14;
    for(let j=0;j<3;j++){
      const u=x+j*w/3,t=x+(j+1)*w/3;
      k.face(p(u,b),p(t,b),p(t,a),p(u,a),0xdac49e,earth);
    }
  }
  for(const a of [x,x+w]){
    k.box(a,level(a)-.047,v+l/2,.137,.14,l,0xc4bbaa,earth);
  }
  for(const z of [v,v+l]){
    for(const d of [-.063,.063]){
      k.face([x,level(x)-.08,z+d],[x+w,level(x+w)-.08,z+d],
        [x+w,level(x+w)+.026,z+d],[x,level(x)+.026,z+d],0xb6a98c);
    }
    k.face([x,level(x)+.026,z+.063],[x+w,level(x+w)+.026,z+.063],
      [x+w,level(x+w)+.026,z-.063],[x,level(x)+.026,z-.063],0xcac1ac);
  }
}
export function pot(k,x,z,h,r){
  k.place(x,level(x),z,0);
  const p=(i,y,q)=>{
    const t=-i*Math.PI/6;
    return [q*Math.cos(t),y,q*Math.sin(t)];
  };
  const a=r*.933,y=h-.046;
  const dust=(i,q)=>{
    const point=p(i,.004,q);
    point[1]+=floor(point[0]);
    return point;
  };
  for(let i=0;i<12;i++){
    const j=i+1;
    k.face(dust(i,a-.014),dust(j,a-.014),dust(j,a+.144),dust(i,a+.144),
      0xdac49e,earth,.309);
    k.face(p(i,-.012,a),p(j,-.012,a),p(j,h,r),p(i,h,r),0xffffff,rubber,.58);
    k.face(p(i,h,r),p(j,h,r),p(j,h,r-.018),p(i,h,r-.018),0x393537);
    k.face(p(i,h,r-.018),p(j,h,r-.018),p(j,y,r-.018),p(i,y,r-.018),ink);
    const A=p(i,y,r-.018),B=p(j,y,r-.018),C=[0,h-.008,0];
    const u=A[0]/r,v=A[2]/r;
    const [l,t,w,d]=dirt;
    k.face(A,B,C,null,0xffffff,[l+47+u*45,t+47,26,d*.38+v*22],.59);
  }
}
export function pipe(k,a,b){
  rod(k,a,b,.014,0x302e34);
}
export function stake(k,x,z,h){
  k.place(x,level(x),z,0);
  k.box(0,h*.5,0,.044,h+.014,.044,rust);
  k.box(0,h-.054,0,.05,.035,.051,0x59443e);
  k.box(.028,h,0,.062,.053,.055,0x623f31);
}
