import {steps} from './north-pegae-steps.js';
import {decks} from './north-pegae-route.js';
import {shaft} from './north-pegae-tube.js';

const red=0xae392e,rail=0x65767c,cool=0x4b6a7d;
function wheel(k){
  k.barrel(0,0,[[0,.368,0x698089],[.463,.384,rail],[.52,.215,rail],[3.64,.215]],10);
  for(let j=0;j<10;j++){
    const a=j*Math.PI/5;
    shaft(k,[0,2.99,0],[1.879*Math.cos(a),2.99,1.879*Math.sin(a)],.065,rail);
  }
  for(let j=0;j<32;j++){
    const pt=i=>[1.85*Math.cos(i*Math.PI/16),2.99,1.85*Math.sin(i*Math.PI/16)];
    shaft(k,pt(j),pt(j+1),.071,red);
  }
}
function cover(k,s){
  for(const u of [-8,-3,2.66]){
    for(const j of [-1,1]){
      const x=u*s,v=j*3.062;
      k.box(x,.154,v,.33,.328,.34,rail);
      k.box(x,2.144,v,.126,4.17,.119,cool);
      shaft(k,[x,3.153,v],[x,4.071,j*2.206],.094,cool);
    }
    k.box(u*s,4.059,0,.147,.182,6.682,cool);
  }
  for(const j of [-1,1]){
    const x=-2.712*s,l=x-6.17*j,r=x+6.17*j,z=3.693*j;
    k.box(x,4.193,z,12.409,.267,.139,0xe3e5d9);
    k.face([l,4.33,z],[r,4.33,z],[r,5.358,0],[l,5.358,0],0x387582);
    k.face([l,4.185,z],[l,5.251,0],[r,5.251,0],[r,4.185,z],0xadbbb8);
    k.face([r,4.165,z],[r,4.165,-z],[r,5.356,0],null,0xdee5de);
    for(let i=0;i<=16;i++){
      const a=l+(r-l)*i/16;
      shaft(k,[a,4.33,z],[a,5.365,0],.035,0x447988);
    }
  }
}
export function* stations(k,ground,block,add){
  for(const [x,z,h,s]of decks){
    k.place(x,h,z,0);
    const l=x+(s===1?-10:-3.24),r=x+(s===1?3.24:10);
    const depth=s===1?1.203:2.61;
    k.box(-3.38*s,-depth/2,-1.253*s,13.24,depth,8.942,0x979189);
    k.box(-3.38*s,-.067,-1.253*s,13.274,.145,8.95,0xc2bfb4);
    add(l,r,s===1?-5.72:-3.218,s===1?3.218:5.72,h+.006);
    k.box(-3.38*s,.009,-3.639*s,13.18,.012,.163,0xedbf42);
    for(let j=0;j<33;j++)k.box((2.969-.39*j)*s,.016,-3.399*s,.198,.016,.131,0x654739);
    block(x-8.645*s,h-3,z,23.77,6.39,8.45);
    for(let j=0;j<7;j++){
      k.box((2.86-2.074*j)*s,.541,-5.65*s,.082,1.039,.082,rail);
    }
    for(const y of [.53,1.04])k.box(-3.368*s,y,-5.65*s,12.529,.063,.057,rail);
    block(x-3.368*s,h-depth,-5.65*s,12.545,.106,depth+1.05);
    wheel(k);cover(k,s);yield;
    steps(k,ground,block,add,l,r,h+.006,s);
  }
}
