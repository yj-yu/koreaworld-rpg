import {source} from './north-kimchaek-kit.js';
import {slats,side,bushel} from './north-songgok-palette.js';

const lip=0xfbd34b,yellow=0xe6a61d,white=0xffffff;
export const pitch=.317,span=.605;
export function crate(k,x,y,z,n,cargo){
  const a=x-.291,b=x+.291,v=z-.197,w=z+.197;
  for(let j=0;j<n;j++){
    const h=y+j*pitch,t=h+.309;
    k.front(x,h+.151,w,.582,.308,white,side);
    k.face([b,h,v],[a,h,v],[a,t,v],[b,t,v],white,side);
    k.face([b,h,w],[b,h,v],[b,t,v],[b,t,w],white,slats);
    k.face([a,h,v],[a,h,w],[a,t,w],[a,t,v],white,slats);
    if(j<n-1)continue;
    // Stiff top flange, rim and floor of an empty case.
    for(let i=0;i<4;i++){
      const end=(i,s)=>[x+((i+1)&2?1:-1)*(.292-s),t,z+(i&2?-1:1)*(.197-s)];
      const u=end(i,.023),r=end(i+1,.023);
      k.face(end(i,0),end(i+1,0),r,u,lip);
      k.face([u[0],h,u[2]],[r[0],h,r[2]],r,u,yellow,null,.436);
    }
    k.face([a,h+.016,v],[a,h+.016,w],[b,h+.016,w],[b,h+.016,v],0xaf701c);
    cargo?.push([x,t,z]);
  }
}
function fruit(k,x,y,z,r,shade){
  // A low crown above the painted lower layer of each crate.
  const p=(i,b,s)=>[x+[1,.31,-.81,-.81,.31][i]*s*r,
    y+b*r,z+[0,.95,.58,-.58,-.95][i]*s*r];
  for(let j=0;j<5;j++){
    const n=(j+1)%5;
    const l=p(j,.523,.721),m=p(n,.523,.721);
    k.face(p(j,-.264,.923),p(n,-.264,.923),m,l,shade,null,.653);
    k.face(l,m,[x,y+r*.383,z],null,shade,null,.873);
  }
}
const reds=[0xcc4423,0xe87429,0xb24222,0xeb9b2e,0xca3828,0xe26432,0xd35227];
export function* filled(k,cargo){
  const rnd=source(100357);
  k.place(0,0,0,0);
  for(const [j,[x,h,z]]of cargo.entries()){
    const y=h-.023,a=x-.272,b=x+.272,v=z-.177,w=z+.177;
    k.face([a,y,w],[b,y,w],[b,y,v],[a,y,v],white,bushel);
    for(let n=0;n<6;n++){
      const i=(n+j)%6;
      const l=(Math.floor(j/4)+i*2+n)%4;
      fruit(k,x-.204+i*.081+(rnd()-.5)*.026,y+.011,z+(l-1.5)*.075,.041+rnd()*.007,
        reds[Math.floor(rnd()*reds.length)]);
    }
    if(j%5===4)yield;
  }
}
export function* packing(k,land,block,cargo){
  for(const [a,z,size,n]of [[-18.79,-16.587,16,3],[-19.983,-13.982,11,1],
    [-12.067,-13.882,7,1],[.657,-17.051,8,2],[.276,-14.863,7,1]]){
    for(let i=0;i<size;i++){
      const x=a+i*span,y=land(x,z)-.016;
      crate(k,x,y,z,n,cargo);
      if(i%3===0)yield;
    }
    block(a+(size-1)*span/2,land(a,z)-.124,z,span*size,.396,n*pitch+.118);
  }
}
