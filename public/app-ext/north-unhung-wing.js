import {floor,white,dark,sides} from './north-unhung-palette.js';
import {stripes,letter,earth} from './north-unhung-rubber.js';
import {rod} from './north-moorings.js';

function slogan(k,block){
  // Six freestanding boards in the photograph. The two openings
  // keep the passages between the doors and the beds clear.
  const x=250.662,y=floor(x)+.107;
  for(const [i,z]of [52.1,48.682,40.63,33.413,29.841,22.605].entries()){
    k.place(x,y,z,-90);
    k.box(0,.18,0,1.913,.439,.827,0x94877e,earth);
    k.box(0,.427,0,1.958,.064,.882,0xcfc7b0);
    for(const d of sides){
      k.box(d*.453,1.296,-.018,.046,1.724,.056,0x5e5544);
      rod(k,[d*.453,.423,-.291],[d*.453,1.163,-.014],.022,0x655c44);
    }
    k.box(0,1.402,.029,1.271,1.641,.097,white);
    k.front(0,1.411,.084,1.177,1.546,0xbb252e);
    k.front(0,1.411,.091,1.138,1.277,0xffffff,letter(i));
    block(x,y,z,.858,1.961,2.222);
  }
}

export function* wing(k,block){
  const x=240.201,z=66.272,y=floor(x)+.091;
  k.place(x,y,z,-90);
  k.box(0,1.62,0,20.243,3.936,13.516,white);
  k.box(0,3.659,0,20.553,.221,13.794,white);
  k.box(0,3.788,0,20.701,.046,13.926,0x406a6c);
  for(const d of sides){
    for(let i=0;i<3;i++){
      const a=(i-1)*6.651,f=6.836*d;
      k.box(a,.172,f,6.442,.531,.166,0xadb4a8,earth);
      k.box(a,1.51,f,6.311,2.337,.115,0xafe0b6,stripes);
      k.box(a,2.99,f,6.318,.462,.112,dark);
      k.box(a,2.697,f,6.434,.095,.259,white);
      for(let j=0;j<4;j++){
        const u=a-2.359+1.571*j;
        k.box(u,3.006,f+.079*d,1.486,.331,.074,0x233534);
        k.box(u+.779,2.969,f+.137*d,.046,.497,.072,white);
      }
      yield;
    }
    const u=d*9.898;
    k.box(u,1.635,0,.684,3.304,3.272,dark);
    for(const l of sides){
      k.box(u+d*.316,1.526,.761*l,.181,3.106,1.486,0x638e7a,stripes);
      k.box(u+d*.435,1.391,l*.134,.09,.48,.068,0xabb5a6);
      k.box(d*9.944,1.805,6.962*l,.212,3.552,.211,white);
    }
    k.box(d*10.488,3.326,0,.946,.152,3.997,0x537e77);
  }
  block(x,y-.277,z,13.997,20.577,4.164);
  slogan(k,block);
}
