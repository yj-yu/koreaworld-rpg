import {rod} from './north-moorings.js';
import {face,cut,roof,steel,grey,trim,ink} from './north-myongsasimni-enamel.js';
import {panes,title,english} from './north-myongsasimni-finish.js';

// The top and the lower seam of the silver cladding rise at
// different angles. Trim the ribs to the seam at their own x.
export function* sail(k){
  const z=face,a=-43.611,b=34.101;
  const y=x=>Math.max(5.427,cut(x));
  const span=(b-a)/52;
  for(let i=0;i<52;i++){
    const l=a+span*i,r=l+span;
    const h=y(l),m=y(r),t=roof(l),q=roof(r);
    const shade=i%7===0?0xd7dde2:i%3?0xeeeff0:0xe9e9ea;
    const pt=(x,y)=>[x,y,z+.42+.016*y];
    const A=pt(l,h),B=pt(r,m),C=pt(r,q+.091),D=pt(l,t+.091);
    k.face(A,B,C,D,shade,null,.831);
    k.face(A,[l,h,z],[r,m,z],B,grey);
    k.face(D,C,[r,q,face-.148],[l,t,face-.148],steel);
    k.face(A,D,[l+.041,D[1],D[2]+.014],[l+.041,h,A[2]+.014],0xa4acb2);
    for(let j=0;j<12;j++){
      const u=t-.682-j*1.413,v=q-.682-j*1.413;
      if(u<h+.039)break;
      const w=v<m+.039?(u-h-.039)/(m-h+u-v):1;
      const line=(x,y)=>[x,y,z+.446+y*.016];
      const X=l+w*span,Y=u+(v-u)*w;
      if(X-l>.05)k.face(line(l,u),line(X,Y),line(X,Y+.054),line(l,u+.054),0x677582);
    }
    if(i%4===3)yield;
  }
  const w=12.683;
  k.front(-31.833,15.866,face+.764,w,2.941,0xffffff,title);
  k.box(-31.833,13.826,face+.72,w-.857,.499,.166,0x514445);
  k.front(-31.833,13.83,face+.814,w-.949,.487,0xffffff,english);
  for(let j=0;j<7;j++){
    const x=-40.956+j*10.671;
    k.front(x+5.33,13.307,z,10.713,16.09,0xffffff,panes,.747);
    yield;
  }
  k.face([33.69,5.262,z],[40.493,5.262,z],[34.04,20.104,z],[33.69,20.104,z],
    0xcedce6,panes,.613);
  const shift=.541,h=5.352;
  for(const x of [-31.681,-22.424,-13.163,-3.917,5.338,14.611,23.859,33.123]){
    const t=(cut(x)+shift*h*.231)/(1+shift*.231);
    const X=x-shift*(t-h);
    rod(k,[x,h,z+.159],[X,t,z+.159],.171,trim);
    rod(k,[x+.212,h,z+.129],[X+.212,t,z+.129],.057,ink);
    yield;
  }
  k.box(36.636,9.249,9.066,7.211,6.873,5.637,0x7392ac);
  for(let j=0;j<7;j++){
    k.box(39.057,6.166+1.61*j,12.617,9.08,.231,.127,steel);
    k.front(39.057,6.817+1.61*j,12.559,9.08,1.477,0x7296c4,panes);
  }
}
