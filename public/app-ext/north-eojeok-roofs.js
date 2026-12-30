// A hipped sheet roof with two shorter hips projecting out above
// the entries. The bottom line of each projection meets the main slope.
import {tin} from './north-eojeok-print.js';
const oxide=0x973b38,claret=0x843635,gutter=0x642d2d,edge=0xf6ead5;
const sides=[-1,1];

function returnHip(k,x,y,d,rise,w,side,metal){
  // The valley ends where the short ridge crosses the main roof.
  const tip=d+1.58,back=d*(1-.869)-.077;
  const A=[x-w,y,tip*side],B=[x+w,y,tip*side];
  const C=[x+w,y,d*side],D=[x-w,y,d*side];
  const F=[x,y+rise,(tip-1.704)*side],G=[x,y+rise,back*side];
  k.face(A,B,F,null,metal,tin,.792);
  k.face(B,C,G,F,metal,tin,.763);
  k.face(D,A,F,G,metal,tin,.764);
  k.box(x,y-.108,(d+.798)*side,w*2,.216,1.581,edge);
  k.box(x,y-.041,side*tip,w*2+.117,.15,.12,gutter);
  k.box(x,y+rise,(tip+back-1.72)*.5*side,.136,.11,tip-back-1.65,claret);
}

export function* roof(k,h){
  const {a,b,eave:y,rise,n,index}=h;
  const metal=index===5?0xe8dfd6:n>3?oxide:index===1?0xb55046:0xc35349;
  const w=a+.566,d=b+.634,span=w-d*.762,top=y+rise;
  const A=[-w,y,d],B=[w,y,d],C=[w,y,-d],D=[-w,y,-d];
  const L=[-span,top,0],R=[span,top,0];
  // Three widths of corrugations across each long side.
  for(const side of sides)for(let i=0;i<3;i++){
    const x0=w*(i*2/3-1),x1=w*((i+1)*2/3-1);
    const u0=span*(i*2/3-1),u1=span*((i+1)*2/3-1);
    k.face([x0,y,d*side],[x1,y,d*side],[u1,top,0],[u0,top,0],metal,tin,.856);
  }
  k.face(B,C,R,null,metal,tin,.76);
  k.face(D,A,L,null,metal,tin,.76);
  k.box(0,top,0,2*span+.083,.153,.241,index===5?0xd5d1c9:claret);
  k.box(0,y-.251,0,w*2,.281,d*2,edge);
  k.box(0,y-.075,0,2*w+.036,.157,2*d+.036,index===5?0xab9f95:gutter);
  for(const sign of sides){
    const u=sign*a*.486;
    for(const side of sides)returnHip(k,u,y+.015,d,rise*.869,a*.236,side,metal);
    // Hoods over the two ventilation stacks.
    const x=sign*(span-1.21);
    k.box(x,top-.111,-1.28,.789,1.52,.666,0xcabcb0);
    k.box(x,top+.6,-1.28,.924,.197,.757,0x75645b);
    k.box(x,top+.727,-1.28,1.071,.083,.792,edge);
    yield;
  }
}
