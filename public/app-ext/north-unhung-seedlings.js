import {source} from './north-kimchaek-kit.js';
import {floor} from './north-unhung-palette.js';
import {spray,shoot} from './north-unhung-sprigs.js';
import {rod} from './north-moorings.js';

function bush(k,x,y,z,t,w,h,col,art){
  const a=Math.cos(t)*w/2,b=Math.sin(t)*w/2;
  const p=[x-a,y,z-b],q=[x+a,y,z+b];
  k.face(p,q,[x+a*.914,y+h,z+b],[x-a*.932,y+.993*h,z-b],col,art,.697);
}

export function* mulch(k,block){
  const trees=[],rand=source(7781);
  for(const v of [9.716,-8.123]){
    for(let j=-15;j<=38;j++){
      if(Math.abs(j)<2||j>15&&v>0&&j%4===0)continue;
      const x=j*8.234+rand()*.438;
      if(x>310)break;
      const y=floor(x)+.101,h=1.713+rand()*.747;
      k.place(x,y,v,0);
      k.barrel(0,0,[[-.202,.088,0xcfc9b8],[.69,.061,0x73563a],[h*.88,.03]],5);
      for(const s of [-1,1]){
        rod(k,[0,.697,0],[s*.319,h*.713,.223],.026,0x725e44);
      }
      block(x,y-.198,v,.216,.216,h+.24);
      trees.push({x,v,y,h});
      if(j%8===0)yield;
    }
  }
  return trees;
}

export function* crown(k,trees,plots){
  const rand=source(1731);
  k.place(0,0,0,0);
  for(const {x,v,y,h}of trees){
    const a=rand()*Math.PI;
    for(let j=0;j<3;j++){
      const t=j*Math.PI/3+a;
      bush(k,x,y+.523,v,t,1.311,h-.167,j%2?0x78984d:0x5b8f47,spray);
    }
  }
  yield;
  for(const {l,r,z,b,full}of plots){
    if(!full)continue;
    const deep=b< -34;
    const width=(r-l)/(deep?10:18);
    for(let i=0;i<(deep?2:5);i++){
      const v=z+(i+.712)*(b-z)/(deep?2:5.417);
      const t=deep?0:rand()*.134;
      for(let x=l+.669+width*.41;x<r-1;x+=width){
        const y=floor(x)+.167,h=(deep?.326:.494)+rand()*.357;
        bush(k,x,y,v,t,width*1.133,h,i%2?0x85af52:0x62914b,shoot);
        if(!deep)bush(k,x,y,v,1.59,1.972,h*.983,0xacc752,shoot);
      }
    }
    yield;
  }
}
