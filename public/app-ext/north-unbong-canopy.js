import {rod} from './north-moorings.js';
import {sprigs} from './north-unbong-sprig.js';
const {sin,cos}=Math;

function bough(k,x,y,z,a,w,h,j,tone){
  const s=sin(a),c=cos(a),p=(u,v)=>[x+w*u*c+v*s*.253,y+v*h,z-w*u*s+v*c*.253];
  k.face(p(-.418,0),p(.418,0),p(.5,1),p(-.5,1),tone,sprigs[j%3],.794);
}

const trees=[
  [-21.017,34.133,1.193],[-16.173,34.144,1.074],
  [-2.473,34.196,1.088],[2.076,33.933,1.16],
  [13.23,14.778,.933],[-12.542,12.787,.84],
  [-8.04,-9.497,.887],[6.147,-13.184,.947]
];
const wood=0x674d3d,ash=0x877663;

// Lime wash ends at the first fork. The same branch tips support
// sparse spring growth, a second summer flush and a few amber tips.
function tree(k,i,s,size){
  if(!s){
    k.barrel(0,0,[[-.207,.112,0xa39681],[.161,.081,0xd5cdbc],
      [.857,.071,wood],[1.342,.052,wood],[1.831,.029,ash],[2.491,.012]],7);
  }
  for(let j=0;j<9;j++){
    const a=i*7.61+j*2.399,l=.899+.343*sin(a*4.73);
    const r=l*(1-.069*j),u=cos(a)*r,v=sin(a)*r;
    const base=[0,.991+j*.161,0];
    const y=1.572+j*.161+.426*(size-1)+.164*cos(a*3.61);
    const knee=[u*.528,y-.319,v*.528],fork=[u,y,v];
    if(!s){
      rod(k,base,knee,.029,wood);
      rod(k,knee,fork,.019,ash);
    }
    for(const t of [-1,1]){
      const x=u+v*.328*t,z=v-u*.328*t,h=y+.274+.163*sin(a*3.419+t);
      if(!s){
        rod(k,fork,[x,h,z],.011,wood);
        if(t>0)rod(k,fork,[u*1.217,y+.291,v*1.217],.011,ash);
      }else if(s===1){
        bough(k,x-.116*u,h-.188,z-.116*v,a+t,.875,.417,j,0xeefaad);
      }else if(s===2){
        bough(k,u*.84,y-.131,v*.84,a+t,1.283,.617,j+1,0xd9fedd);
        bough(k,x,h-.201,z,a+t*2.031,1.049,.504,j,0xf9ffd6);
        bough(k,u*.591,y+.099,v*.591,a+t*3.547,1.241,.493,j+2,0xc9f8b8);
      }else if(j>1){
        bough(k,x+.082,h-.013,z,a+t*2.83,1.269,.598,j+2,0xff9748);
      }
    }
  }
}

export function* branches(k,{ground,block},stage){
  for(const [i,[x,z,h]] of trees.entries()){
    const y=ground(x,z);
    k.place(x,y,z,0);
    tree(k,i,stage,h);
    if(!stage)block(x,z,.227,.227,y+2.41);
    yield;
  }
  k.place(0,0,0,0);
}
