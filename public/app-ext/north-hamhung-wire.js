import {rod} from './north-moorings.js';
import {glass,curtain} from './north-hamhung-sheet.js';

const {cos,sin,PI}=Math;
const blue=0xbfcaca,iron=0x6f827b;

function grille(k,x,z){
  const p=t=>[x+.054*cos(t),2.329+.112*sin(t),z];
  for(let i=0;i<8;i++){
    const a=PI*i*.25,b=a+PI*.25;
    k.face(p(a),p(b),[x+.038*cos(b),2.329+.091*sin(b),z],
      [x+.038*cos(a),2.329+.091*sin(a),z],0x98a094);
  }
  k.front(x,2.33,z-.005,.013,.685,0x8e9991);
}
export function* windowBay(k,x,n){
  const y=1.838,z=.872;
  k.box(x,y,z-.076,2.439,1.728,.103,0x516962);
  k.front(x,y,z+.008,2.342,1.59,0xf5f7ef,n?glass:curtain,.925);
  for(const s of [-1,1]){
    for(const w of [1.182,.409])k.box(x+w*s,y,z+.036,.04,1.692,.045,blue);
    k.box(x,y+s*.828,z+.031,2.413,.043,.057,blue);
    k.box(x,y+s*.919,z+.083,2.527,.107,.111,0xd8d2be);
  }
  k.box(x,2.271,z+.04,.805,.041,.042,blue);
  for(let i=-9;i<=9;i++){
    if(Math.abs(i)>3)grille(k,x+.121*i,.943);
    else k.front(x+.105*i,2.469,.942,.014,.35,iron);
    if(i%4===0)yield;
  }
  for(const s of [-1,1]){
    k.box(x+s*.793,2.043,.958,.746,.022,.022,iron);
    k.box(x+s*.796,2.574,.958,.746,.024,.022,iron);
  }
  yield;
}
export function* festoons(k,x){
  const p=i=>[x-1.21+i*.075625,3.282-.296*sin(PI*i/8)**2,1.025];
  for(let i=0;i<32;i++){
    rod(k,p(i),p(i+1),.008,0x484840);
    if(i%8===7)yield;
  }
}
