import {rod} from './north-moorings.js';
import {frame} from './north-kimchaek-kit.js';
import {flask} from './north-pyongsong-flask.js';
const red=0x9b3429,chalk=0xe4e1d6,steel=0xc0c5c4,black=0x27272b;
const {sin,cos,PI}=Math;

function pail(k,x,z,y,tint){
  k.barrel(x,z,[[y,.11,tint],[y+.015,.118,tint],[y+.26,.143,tint],
    [y+.268,.147,chalk],[y+.272,.142,tint],[y+.254,.134,0x68797b],
    [y+.228,.129,0x8da6b6],[y+.226,.118]],14);
  for(let j=0;j<9;j++){
    const p=i=>[x+.145*cos(i*PI/9),y+.197+.159*sin(i*PI/9),z];
    rod(k,p(j),p(j+1),j===4?.013:.006,j===4?black:steel);
  }
}
function bowl(k,x,z,h){
  k.place(x,h,z,0);
  k.barrel(0,0,[[0,.133,chalk],[.013,.189,chalk],[.13,.254,0x266684],
    [.137,.261,chalk],[.143,.248,chalk],[.073,.199,0x7e9d9e],
    [.074,.196]],20);
  k.barrel(.045,-.032,[[.055,.053,0xd6663a],[.108,.084,0xb64425],
    [.11,.078,0xf68e62],[.073,.061]],12);
  rod(k,[.098,.096,-.032],[.322,.172,-.028],.018,0xd76b3f);
}
export function* sell(k,{ground,block}){
  const u=9.824,v=.803,h=ground(u,v)+.036;
  for(let j=0;j<3;j++){
    const x=u+.539+j*.014,z=v+(j-1)*.348;
    pail(k,x,z,ground(x,z)+.029,j===1?0x345a70:red);
    yield;
  }
  const q=frame(k,[u-.217,h,v]);
  for(const x of [-.365,.365])for(const z of [-.236,.236]){
    q.box(x,.291,z,.057,.695,.061,0x4e6155);
    if(z<0)q.box(x,.193,0,.025,.038,.512,0x6a8b71);
  }
  for(let j=-2;j<=2;j++)
    q.box(0,.645,.129*j,.984,.062,.125,j%2?0x9b7950:0xae8753);
  yield;
  bowl(k,u-.37,v+.039,h+.677);
  k.place(0,0,0,0);
  yield* flask(k,u+.062,h+.677,v-.145);
  block(u,v,1.48,1.067,h+1.176);
}
