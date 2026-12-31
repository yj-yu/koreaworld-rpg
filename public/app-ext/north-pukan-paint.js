// Masonry, timber and fired clay share one sheet. Build the grain
// here from a local seed. No photography is shipped with the scene.
import {joinery,roundel} from './north-pukan-grain.js';

export const ochre=[4,4,124,74],wash=[137,4,121,74],stones=[267,4,113,74];
export const pan=[389,4,96,74],blank=[502,12,0,0],rock=[4,86,78,65];
export const grille=[91,86,77,65],gate=[177,86,62,65],oak=[248,86,85,65];
export const gravel=[342,86,63,65],end=[414,86,92,65];
export const petal=[4,160,56,59],paper=[69,160,81,59],board=[159,160,62,59];
export const wicker=[230,160,77,59],leaves=[316,160,88,59],bark=[413,160,92,59];

export function* paint(T){
  const page=document.createElement('canvas');
  page.width=512;page.height=224;
  const g=page.getContext('2d');
  let seed=140485615;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=arr=>arr[Math.floor(rand()*arr.length)];
  const rect=(t,x,y,w,h)=>{g.fillStyle=t;g.fillRect(x,y,w,h);};
  function line(t,w,x,y,u,v){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.strokeStyle=t;g.lineWidth=w;g.stroke();
  }
  function disc(t,x,y,r){
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);
    g.fillStyle=t;g.fill();
  }
  const kit={g,rand,rect,line,disc,pick};
  rect('#fff',489,0,23,82);
  rect('#f0e7d3',0,0,131,81);
  for(let j=0;j<9;j++){
    const red=j<5,y=red?3+j*6:33+(j-5)*11.4;
    const row=red?['#985143','#954538','#af5640','#9f4934']:['#bb7543','#b68151','#c48e5d','#b47b53'];
    const step=red?12.8:7.62;
    for(let x=3-(j%2)*step/2;x<129;x+=step){
      const base=Math.max(x,1);
      rect(pick(row),base,y+rand()*.5,Math.min(130,x+step-1)-base,red?4.91:9.87);
    }
  }
  rect('#e2d7c6',134,0,127,82);
  for(let i=0;i<496;i++){
    const x=134+rand()*118,y=rand()*80;
    rect(i%4?'#fffcee14':'#7862580b',x,y,rand()*8,1+rand()*4);
  }
  for(let i=0;i<35;i++){
    const x=137+rand()*117;
    line('#775c4412',.49+rand()*3,x,78,x+1,72-rand()*9);
  }
  for(let i=0;i<875;i++){
    const x=2+rand()*256,y=2+rand()*77;
    rect(i%2?'#4a302926':'#edead432',x,y,rand()*1.9,.65);
  }
  yield;
  function blocks(x0,y0,W,H,n,m,palette){
    const d=W/n,t=H/m;
    rect('#7c756e',x0-2,y0-3,W+5,H+6);
    for(let i=0;i<m;i++){
      let a=x0,y=y0+t*i;
      for(let j=0;j<n+(i%2);j++){
        const b=Math.min(x0+W,x0+(j+1-.5*(i%2)+.228*(rand()-.5))*d);
        const h=t*(.84+rand()*.099),w=b-a-.78;
        rect(pick(palette),a+.43,y+.54,w,h);
        line('#f0e7ce92',.95,a+1,y+.81,b-1,y+.93);
        for(let f=0;f<9;f++)rect('#605b5335',a+rand()*(w-1),y+rand()*h,rand()*2,.71);
        a=b;
      }
    }
  }
  blocks(266,3,115,76,9,8,['#aaa299','#ada595','#a59f94','#bbb0a1','#b1a699']);
  blocks(3,85,80,67,3,4,['#989085','#8c8986','#a29d96','#b3aa9f','#97918a']);
  rect('#b3a28d',339,83,69,71);
  for(let i=0;i<513;i++)rect(i%2?'#faf2d94c':'#57473539',341+64*rand(),84+67*rand(),rand()*1.6,.66);
  yield;
  yield* joinery(kit);
  roundel(kit);
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
