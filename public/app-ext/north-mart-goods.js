import {rings} from './north-arm-poses.js';
import {frame} from './north-kimchaek-kit.js';
import {soap,biscuit,checks} from './north-mart-ink.js';

const labels=[0xf7edcc,0xfff4db,0xbacf5b];
const parcels=[0xc32827,0x8370a8,0xa85129,0xd79039,0x4e8674,0x8ca63c,0xb65a5f,0x3f6c92];
const drinks=[0xe5b52a,0x83b72d,0xee9524,0x6f9936,0xe9e9cf];
const caps=[0x417230,0x2e9136,0xe4bb24,0xb94632];
const dye=[0xc02429,0x333a3f,0x31567e,0xc67798,0xf5e7cf,0x8c9679];
export function bottle(k,x,h,z,i){
  const col=drinks[i%5],cap=caps[i%4],s=i%4===3 ? .807 : 1;
  const rows=[[0,.037],[.03,.053,col],[.074,.049,col],[.18,.049,labels[i%3]],
    [.228,.049,col],[.259,.023,col],[.281,.018,col],[.285,.022,cap],[.306,.022,cap]];
  rings(k,rows.map(([y,r,p])=>[x,h+y*s,z,r*s,r*s,p]),7);
  k.box(x,h+.121*s,z+.047*s,.041,.043,.011,cap);
}

function cloth(k,x,z,n){
  let y=.921;
  for(let j=0;j<3+n%3;j++){
    const q=frame(k,[x,y,z],((j*13+n)%17)-7);
    const c=dye[(j+3*n)%6],a=j===3&&n%2?checks:null;
    q.box(.004,.036,0,.427,.066,.273,a?0xffffff:c,a);
    q.box(.007,.055,.113,.409,.043,.083,c);
    y+=.069;
  }
  k.box(x,y,.009+z,.098,.012,.267,0xe5d3ae);
}

function cartons(k,x,i,tall){
  const col=parcels[i%8];
  for(let j=0;j<(tall?4:2);j++){
    const w=.54-j*.019,y=.979+j*.114,z=.021-j*.034;
    k.box(x,y,z,w,.111,.326,j%3?col:parcels[(i+3)%8]);
    if(i%3)k.box(x-.097,y+.012,z,.047,.109,.33,0xf1e7d3);
    k.box(x,y,z+.167,w,.102,.014,0xffffff,i%2?biscuit:soap);
  }
}

function tubs(k,x,j){
  for(let i=0;i<4;i++){
    const h=.921+i*.047,col=dye[(3*i+j)%dye.length];
    rings(k,[[x,h,0,.077,.077],[x,h+.071,0,.149,.149,col],
      [x,h+.082,0,.155,.155,col],[x,h+.084,0,.139,.139,0xe7dedd],
      [x,h+.029,0,.093,.093,col]],10);
  }
}

export function* goods(k,index){
  const i=index%6,close=index===2;
  for(let j=0;j<6;j++){
    if(close&&j===3)continue;
    const x=(j-2.5)*.681;
    if(close&&(j===4||j===1)){
      for(let l=0;l<5;l++){
        bottle(k,x-.226+l*.116,.921,l%2?.068:-.069,l+2*j);
      }
    }else if(i===3&&(j===2||j===4)||index===1&&j===3){
      tubs(k,x,index+j);
    }else if(i>=4||index===1&&j%3||close&&j===5){
      cloth(k,x,.019,j+index);
    }else{
      const n=13*index+5*j;
      cartons(frame(k,[x,0,.061*(((n%7)-3)/3)],n%23-11),0,n,(i+3*j+index)%5===1);
    }
    if(j%2===1)yield;
  }
}
