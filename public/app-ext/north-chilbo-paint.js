import {mapSign} from './north-chilbo-sign.js';
import {print} from './north-chilbo-print.js';
// One sheet for the curved tiles, door frames and yard walls.
// A black quarter-size copy only carries the occupied windows.
export const plain=[493,111,0,0];
export const tile=[4,4,320,92],ends=[4,101,320,13];
export const plaster=[4,120,114,54],brick=[126,120,122,54];
export const pebble=[257,120,102,54],timber=[370,121,69,54];
export const panes=[0,1,2,3].map(i=>[332+i*45,4,38,64]);
export const vent=[333,76,36,28],door=[446,120,36,85];
export const plate=n=>[4+(n-1)%10*27,n<11?181:218,21,28];
export function seed(n){
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
function page(w,ink){
  const sheet=document.createElement('canvas');
  sheet.width=w;sheet.height=w/2;
  const g=sheet.getContext('2d');
  g.scale(w/512,w/512);
  const rect=(col,x,y,l,h)=>{g.fillStyle=col;g.fillRect(x,y,l,h);};
  rect(ink,0,0,512,256);
  return {sheet,rect,g};
}
function finish(T,p){
  const map=new T.CanvasTexture(p.sheet);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
function glass({rect},[x,y,w,h],light,j){
  const side=j%2?3:2;
  if(!light)rect('#ba833f',x-1,y-1,w+2,h+2);
  for(let i=0;i<side;i++){
    const u=x+2+i*(w-2)/side,l=(w-2)/side-1.85;
    if(light){
      rect(light,u,y+3,l,14);
      rect(light,u,y+21,l,h-24);
    }else{
      rect('#644433',u-.5,y+1,l+1,h-2);
      rect('#92a0a0',u,y+2,l,15);
      rect(['#59605d','#404747','#767573','#af9682'][j],u,y+20,l,h-22);
      for(let k=0;k<3;k++)rect('rgba(236,224,195,.42)',u+k*1.7,y+20,1.28,h-23);
      rect('#8e683d',u,y+41,l,1.65);
      rect('#dab564',u,y+42,l,.6);
      rect('#eed592',u-1.33,y+2,.8,h-4);
    }
  }
}
export function lamps(T){
  const p=page(152,'#000');
  glass(p,panes[1],'#ffc088',1);
  glass(p,panes[3],'#fce4b8',3);
  return finish(T,p);
}
function* tiles({rect},rand){
  for(let i=0;i<40;i++){
    const x=4+i*8;
    for(let j=0;j<11;j++){
      const y=4+j*8.4;
      rect('#626263',x,y,8,8.48);
      rect('#ceced1',x+1.6,y,6,7.5);
      rect('#929293',x+3.6,y,3.1,7.5);
      rect('#f7f5ee',x+1.6,y,1.3,7.5);
      rect('#78797b',x+6,y,1.8,7.7);
      rect('rgba(41,32,25,'+rand()*.25+')',x,y,8,8.43);
    }
    rect('#4a4546',x,100,8,15);
    rect('#8c827c',x+.5,101,7,7);
    rect('#cabbb0',x+1,101,5.5,1.7);
    rect('#473f3b',x+2,103,3.8,4);
    rect('#ba9d74',x+1.3,109,4.7,4.3);
    if(i%5===0)yield;
  }
}
function* masonry({rect},rand){
  rect('#bfb5aa',...brick);
  for(let j=0;j<10;j++)for(let i=0;i<10;i++){
    const x=126+i*12.4-(j%2)*6,y=120+j*5.4;
    const a=Math.max(126,x);
    rect(rand()<.33?'#bd8771':'#9f6752',a,y,Math.min(248,x+11.65)-a,4.61);
  }
  rect('#d7d1c6',...pebble);
  for(let j=0;j<7;j++)for(let i=0;i<7;i++){
    const x=258+i*14.6,y=120+j*7.8;
    rect(['#a7a39e','#b9b5a8','#8e8986'][Math.floor(3*rand())],x,y,13.9,7.2);
    rect('#d3cbbf',x,y,12.8,1.2);
  }
  rect('#ddc9af',...timber);
  for(let i=0;i<11;i++)rect('#81523c',370,122+i*5,69,1.2);
  for(const a of [plaster,brick,pebble,timber]){
    const [x,y,w,h]=a;
    for(let i=0;i<476;i++){
      rect('rgba(64,58,47,.14)',x+rand()*(w-2),y+rand()*(h-1),1.8,.94);
    }
    yield;
  }
}
export function* paint(T,lots){
  const p=page(448,'#fff'),{g,rect}=p,rand=seed(7125);
  yield* tiles(p,rand);
  yield* print(p,rand);
  yield* masonry(p,rand);
  mapSign(p,lots);
  for(let j=0;j<4;j++)glass(p,panes[j],null,j);
  rect('#faf4de',...vent);rect('#414241',336,79,30,22);
  rect('#926430',...door);rect('#e9bc64',448,122,32,81);
  rect('#503e31',451,126,26,46);rect('#626768',452,128,24,42);
  rect('#af8143',463,128,2,42);rect('#ddb36d',452,147,24,3);
  rect('#ba8747',451,178,26,22);rect('#dba958',452,180,23,18);
  for(let j=1;j<=20;j++){
    const [x,y,w,h]=plate(j);
    rect('#815b39',x-1,y-1,w+2,h+2);
    rect('#fbefd6',x+.7,y+.7,w-1.4,h-1.4);
    g.fillStyle='#433a30';g.font='bold 20px sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.fillText(String(j),x+w/2,y+h*.51,w-1.8);
    if(j%4===0)yield;
  }
  return finish(T,p);
}
