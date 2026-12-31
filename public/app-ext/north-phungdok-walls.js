import {flight,wall} from './north-phungdok-stone.js';
import {stone,lattice,cedar} from './north-phungdok-paint.js';

const white=0xf7f4eb;
const end=8.565,half=7.85,opening=.918;
export const gates=[-5.6,5.62,-.84,5.62,-5.61,5.61,-.84,5.62,-.84,
  -5.61,5.62,-.84,-5.61,5.62,-.84];
export const shut=i=>i===1||i===6||i===10||i===12;
function fence(k,width){
  const n=Math.ceil(width/3.668);
  k.box(width/2,.146,0,width,.296,.16,white);
  k.box(width/2,1.063,0,width,.136,.19,white);
  for(let i=0;i<n;i++){
    const a=i*width/n,b=(i+1)*width/n;
    k.front((a+b)/2,.646,.013,b-a,.771,0xffffff,lattice);
    if(i)k.box(a,.594,0,.146,1.204,.232,white);
  }
}
function gate(k,x,h,z,u,closed,block){
  const v=z+end-.085;
  for(const t of [-1,1]){
    k.box(u+1.037*t,.681,end-.091,.236,1.381,.24,white);
    k.box(u+1.037*t,1.397,end-.091,.283,.085,.297,0xfefcf6);
  }
  const center=closed?x+u:x+u-opening+.078;
  const front=closed?v:v-opening;
  k.place(center,h,front,closed?0:-90);
  k.box(0,.603,0,1.814,1.115,.092,0xfff7e9,cedar);
  for(const a of [-.843,.843])k.box(a,.611,0,.051,1.137,.122,0x6f432d);
  for(const y of [.203,.971]){
    k.box(-.715,y,.066,.353,.072,.026,0x433b37);
    k.box(0,y,-.072,1.773,.061,.056,0x724934);
  }
  k.box(.746,.65,.097,.074,.239,.062,0x392d24);
  block(center,h-.042,front,1.817,.116,1.229,closed?0:-90);
}
export function* courtyard(k,lot,i,read,add,block){
  const [x,z,,b]=lot,h=b-.113,u=gates[i];
  const v=z+end;
  k.place(x,h,z,0);
  // The paved strip turns at the foot of the veranda.
  k.face([-half,0,end],[half,0,end],[half,0,3.165],[-half,0,3.165],0xb9a98a);
  const a=Math.min(-.84,u)-.708,r=Math.max(-.84,u)+.708;
  const n=Math.ceil((r-a)/.794);
  for(let j=0;j<n;j++){
    const q=a+(j+.5)*(r-a)/n;
    k.box(q,.003,5.39,(r-a)/n-.019,.018,1.391,j%3?0xd5cbb7:0xcbbea5);
  }
  for(let j=0;j<4;j++)k.box(u,.003,6.39+j*.612,1.404,.025,.587,0xd3c9b7);
  for(const t of [-1,1]){
    k.face([t*half,-1.45,3.165],[t*half,-1.45,end],[t*half,0,end],
      [t*half,0,3.165],0xe4dace,stone);
  }
  wall(k,-half,half,end,0);
  add(x-1.213-.839,x+1.213-.839,z+3.17,z+4.651,b+.067);
  add(x-half,x+half,z+3.165,v,h+.012);
  yield;
  for(const t of [-1,1]){
    const l=t<0?-half:u+opening,r=t<0?u-opening:half;
    k.place(x+l,h,v-.09,0);
    fence(k,r-l);
    block(x+(l+r)/2,h-1.35,v-.09,r-l,.252,2.482);
    k.place(x+t*(half-.087),h,z+3.14,90);
    fence(k,end-3.218);
    block(x+t*(half-.087),h-1.35,z+5.83,.21,5.391,2.482);
    k.box(.047,.636,0,.205,1.274,.231,white);
    k.box(end-3.259,.586,0,.223,1.193,.231,white);
  }
  k.place(x,h,z,0);
  gate(k,x,h,z,u,shut(i),block);
  flight(k,x,z,h,u,end,.861,read,add,block,i<7?0:1);
  yield;
}
