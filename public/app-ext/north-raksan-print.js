// One 512 by 128 sheet for the entire lane. Keep the clay rolls
// continuous over the hip seams. All colour variation is repeatable.
import {source} from './north-kimchaek-kit.js';

import {web} from './north-raksan-net.js';
import {strings} from './north-raksan-braids.js';
import {leafPrint} from './north-raksan-crowns.js';
import {grit} from './north-raksan-soil.js';

export const white=[497,116,0,0],boards=[249,5,56,107],blocks=[315,5,84,59];
export function* paint(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=128;
  const g=canvas.getContext('2d'),r=source(2647);
  g.fillStyle='#fff';g.fillRect(0,0,512,128);
  function grey(a){
    const b=Math.min(255,Math.floor(a));
    g.fillStyle='rgb('+b+','+b+','+b+')';
  }
  grey(128);g.fillRect(0,0,244,128);
  for(let j=0;j<21;j++){
    for(let i=0;i<=40;i++){
      const x=i*6,y=j*6+(r()-.5)*.8,f=180+r()*41;
      grey(f);g.fillRect(x,y,5.93,5.4);
      grey(f*.71);g.fillRect(x,y,.975,5.96);
      grey(f*.82);g.fillRect(x+4,y,.86,5.75);
      grey(f+30);g.fillRect(x+1.48,y,1.443,5.91);
      grey(f+22);g.fillRect(x+.92,y+4.43,3.1,.86);
      grey(f*.64);g.fillRect(x+.37,y+5.263,4.91,.836);
    }
    if(j%4===0)yield;
  }
  grey(122);g.fillRect(246,1,63,118);
  for(let j=0;j<8;j++){
    const x=j*8+246;
    grey(197+r()*48);g.fillRect(x,1,7.07,117);
    grey(255);g.fillRect(x,1,.926,116);
    for(let i=0;i<14;i++){
      grey(148+r()*118);g.fillRect(x+1+r()*5,1+r()*96,.733,4+r()*26);
    }
    grey(76);g.fillRect(x+2,6,1.34,1.42);g.fillRect(x+2,106,1.34,1.42);
  }
  yield;
  grey(216);g.fillRect(312,1,91,67);
  for(let y=2;y<67;y+=8){
    for(let x=312;x<401;){
      const w=7+Math.floor(10*r());
      grey(156+r()*77);g.fillRect(x,y,w-.83,7.147);
      grey(239);g.fillRect(x+.88,y+.279,w-2,.86);
      grey(137);g.fillRect(x+.48,y+6.242,w-1.27,.874);
      x+=w;
    }
  }
  for(let j=0;j<850;j++){
    grey(177+r()*78);g.fillRect(312+r()*91,1+r()*65,.693,.668);
  }
  yield;
  yield* grit(g,r);
  yield* leafPrint(g);
  yield* strings(g);
  web(g);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
