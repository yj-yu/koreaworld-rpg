// Fired tile, split stone and the alternating rows of red and grey
// bricks in Ragwon. The narrow strip on the right stays unprinted.
import {windows,bracing} from './north-ragwon-glass.js';
export const blank=[503,9,0,0],pan=[4,4,151,67],brick=[164,4,132,67];
export const slate=[305,4,108,67],rail=[422,4,70,65];
export const view=[4,80,72,58],pair=[85,80,40,58],door=[135,80,39,58];
export const wood=[183,80,84,58],floor=[276,80,96,58],setts=[381,80,115,58];
export const rose=[4,147,40,41],straw=[53,147,66,41],foliage=[128,147,73,41];
export const pebble=[210,147,87,41],grill=[306,147,47,41],lace=[362,147,74,41];
export const clad=[444,170,30,17];
export const glow=[456,151,0,0],bulb=[488,166,0,0];

export function* paint(T){
  const page=document.createElement('canvas');
  page.width=512;page.height=192;
  const g=page.getContext('2d');
  let seed=203548548;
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
  rect('#fff',0,0,512,192);
  rect('#695a53',1,1,157,73);
  for(let i=0;i<15;i++)for(let j=0;j<9;j++){
    const x=3+i*10.2,y=2+j*7.95;
    rect(pick(['#ddc9b9','#e3d4c6','#ecd9cf','#e4d1ce']),x,y,10.2,7.55);
    rect('#60483563',x,y,1.92,7.55);rect('#ababab67',x+2,y,.97,7.1);
    rect('#fff6e7aa',x+3,y+.1,1.73,6.48);
    rect('#57372c91',x+7.5,y+6.4,3,.9);
    rect('#fff2e1b5',x+1.9,y+5.98,6.69,.91);
  }
  yield;
  function bond(x,z,w,h,n,m,palette){
    const dx=w/n,dy=h/m;
    rect('#e7e4d8',x-2,z-2,w+4,h+4);
    for(let j=0;j<m;j++){
      let p=x;
      for(let i=0;i<n+(j%2);i++){
        const v=z+dy*j,q=Math.min(x+w,x+dx*(i+1-.5*(j%2)+.28*(rand()-.5)));
        if(i===n-1+(j%2))rect('#9d9588',q,v,x+w-q,dy-.83);
        rect(pick(palette),p+.52,v,q-p-.79,dy-.73);
        rect('#3e302e6e',p+.52,v,q-p-.88,.69);
        rect('#fff7e159',p+.84,v+dy-1.67,q-p-1.9,.87);
        p=q;
      }
    }
  }
  bond(162,2,136,70,13,15,['#d5c1b1','#ceb8a3','#f1d9be','#bdaf9d','#b99d8e']);
  bond(303,2,112,70,7,9,['#c5c9c1','#838888','#596267','#929085','#999a94','#757979']);
  bond(379,78,119,62,8,6,['#d7d3c7','#d1ccbe','#bfbdb3','#e4e1d7']);
  yield;
  for(const [x,y,w,h,c] of [[208,145,91,45,'#a7a598']]){
    rect(c,x,y,w,h);
    for(let i=0;i<1372;i++){
      rect(i%2?'#27272845':'#e9e1d636',x+w*rand(),y+h*rand(),.4+rand(),.44+rand()*.81);
    }
    yield;
  }
  rect('#c4a88f',181,78,88,62);
  for(let j=0;j<16;j++){
    const x=181+j*5.5;
    rect('#614732',x,78,.87,61);
    rect('#f6eee3',x+.94,78,.62,61);
    for(let i=0;i<10;i++)rect('#68523d59',x+1.5+rand()*3.8,79+rand()*37,.29,12+rand()*9);
  }
  rect('#cba87b',274,78,100,62);
  for(let j=0;j<10;j++){
    const y=78+j*6.19;
    rect('#876447',274,y,100,.974);
    rect('#fae6b6',274,y+1,100,.61);
    for(let i=0;i<14;i++){
      rect(i%3?'#ffebbf51':'#82583561',276+rand()*73,y+1.6+4*rand(),12+rand()*10,.47);
    }
    for(let i=0;i<2;i++)rect('#826142',276+i*48+rand()*43,y,.64,6.22);
  }
  windows(kit);yield;
  bracing(kit);
  rect('#fcfbfa',441,167,36,24);
  for(let i=0;i<=7;i++)rect('#aeaaa8',444+4.28*i,168,.53,22);
  for(let i=0;i<=3;i++)rect('#948f8c',441,170+i*5.66,36,.62);
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function lightMap(T){
  const a=new Uint8Array(128*48*4);
  function lamp(x,y,w,h,r,g,b){
    for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)a.set([r,g,b,255],4*((47-j)*128+i));
  }
  for(const x of [2,6,10,14])for(const [y,h]of [[21,3],[25,8]])lamp(x,y,3,h,123,68,22);
  lamp(21,20,10,14,20,18,14);
  lamp(112,36,5,5,242,191,99);
  lamp(120,39,6,5,255,235,180);
  const map=new T.DataTexture(a,128,48);
  map.needsUpdate=true;
  return map;
}
