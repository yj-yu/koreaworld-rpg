import {rod} from './north-moorings.js';
import {leaves,needles} from './north-unhung-rubber.js';

const pine=[0x9abd78,0xa7cc98,0x83ba88],lime=[0xecf594,0xcddd79,0xd1eea1];
const {sin,cos,PI}=Math;

function tip(k,[x,y,z],a,l,w,h,c,print){
  const u=x+l*cos(a),v=z+l*sin(a);
  for(const t of [a+1.571,a+.247]){
    const b=w*cos(t)*.5,d=w*sin(t)*.5;
    k.face([x-b,y,z-d],[x+b,y,z+d],[u+b,y+h,v+d],[u-b,y+h,v-d],c,print,.658);
  }
}
export function sapling(k,h,scale,leaf,rand,summer){
  const rotation=rand()*2*PI;
  const height=(leaf?.829:1.018)*scale,r=(rand()-.5)*.077;
  const foot=[0,h-.041,0],top=[r,h+height,0],wood=leaf?0x705031:0x694732;
  rod(k,foot,top,.021,wood);
  for(let j=0;j<8;j++){
    const a=rotation+j*2.4,t=.29+j*.079;
    const start=[r*t,h+height*t,0];
    const w=scale*(leaf?.32-.201*t:.294-.196*t)*(.811+rand()*.52);
    const end=[start[0]+w*cos(a),start[1]+.145*scale,w*sin(a)];
    rod(k,start,end,.009,wood);
    const d=leaf?lime:pine;
    const q=[end,a,w*.53,scale*(leaf?.391:.354),scale*(leaf?.359:.422),
      d[Math.floor(rand()*3)],leaf?leaves:needles];
    if(leaf)summer.push(q);else{
      tip(k,...q);
      if(j<6)tip(k,start,a,.177*scale,.311*scale,.358*scale,0xa4c183,needles);
    }
  }
  const q=[top,rotation,.045,scale*.297,scale*.369,leaf?lime[0]:pine[1],leaf?leaves:needles];
  if(leaf)summer.push(q);else tip(k,...q);
}
export function* foliage(k,trees){
  for(const [x,y,z,list] of trees){
    k.place(x,y,z,0);
    for(const q of list)tip(k,...q);
    yield;
  }
}
