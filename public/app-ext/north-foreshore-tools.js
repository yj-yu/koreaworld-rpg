import {path,shaft} from './north-pegae-tube.js';
import {cloth} from './north-foreshore-clothes.js';

export function basin(k){
  const sea=0x33979f;
  cloth(k,0,0,sea,[
    [-.014,.179],[.028,.19],[.152,.241],[.168,.25,.25,0,0x75c8c7],
    [.181,.249],[.18,.231],[.088,.201,.201,0,0x28686a],[.082,.191]
  ],16);
  for(const [i,z] of [-.101,-.019,.061,.129].entries()){
    const x=i*.024-.053,y=.109+.006*i,f=i%3?1:-1;
    shaft(k,[x-.121*f,y,z],[x+.028*f,y,z],.007,0x7da7b0,6,.029);
    shaft(k,[x+.028*f,y,z],[x+.115*f,y,z],.029,0x668e9c,6,.01,true);
    k.face([x-.107*f,y,z],[x-.153*f,y,z-.032],[x-.14*f,y,z+.028],null,0xa9bfc4);
    shaft(k,[x-.081*f,y+.009,z],[x+.051*f,y+.022,z],.01,0xd6e3d6,4,.014);
    k.box(x+.089*f,y+.019,z,.009,.007,.009,0x222e2e);
  }
}

export function creel(k){
  const n=12,{cos,sin,PI}=Math;
  const at=(i,t)=>[(.119+t*.044)*cos(i*2*PI/n),t*.214,(.119+t*.044)*sin(i*2*PI/n)];
  const cane=0xc19a5e;
  for(let i=0;i<n;i++){
    k.face(at(i,0),at(i+1,0),at(i+1,.32),at(i,.32),0x564321);
    k.face(at(i,.34),at(i+1,.34),[0,.071,0],null,0x2a281e);
    shaft(k,at(i,0),at(i,1),.008,cane);
    for(const j of [0,.35,.51,.657,.812,.989]){
      shaft(k,at(i,j),at(i+1,j),j>.98?.014:.009,i%2?cane:0x956c40);
    }
  }
  path(k,[at(0,1),[.099,.37,0],[0,.408,0],[-.099,.37,0],at(n/2,1)],.009,0x836340);
}

export function rake(k){
  const rod=0x515151;
  const A=[0,-.256,.078];
  for(const f of [-1,1]){
    shaft(k,[f*.036,.031,-.021],A,.008,rod);
    shaft(k,[f*.026,.026,-.017],[0,.167,-.055],.011,0x795331);
    shaft(k,A,[.043*f,-.273,.151],.008,rod);
  }
  shaft(k,[-.046,-.271,.15],[.046,-.271,.15],.01,rod);
  for(let i=-2;i<=2;i++)shaft(k,[i*.02,-.273,.15],[i*.02,-.307,.185],.006,rod);
}

export function needle(k){
  const color=0xedd599;
  k.face([-.136,0,0],[-.095,-.022,0],[.118,-.014,0],[.115,.016,0],color);
  shaft(k,[-.039,0,0],[.042,0,0],.014,0xefbe42,6);
}
