import {shade} from './north-sabong-leaves.js';
import {source} from './north-kimchaek-kit.js';

export const white=[499,88,0,0],lamp=[499,115,0,0];
export const pavers=[4,68,56,56],earth=[67,68,52,56];
export const wood=[125,68,53,56],sign=[4,4,117,54];
export const plates=[[128,4,113,43],[248,4,113,43],[368,4,113,43]];
function page(scale){
  const a=document.createElement('canvas');
  a.width=512*scale;a.height=128*scale;
  const g=a.getContext('2d');g.scale(scale,scale);
  function fill(col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h);}
  function label(x,y,w,h,col,word,size,gap){
    g.fillStyle=col;
    g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+size+'px "Noto Sans CJK KR", sans-serif';
    if(!gap){g.fillText(word,x+w*.5,y+h*.493,w-6);return;}
    const mid=x+w/2;
    for(let i=0;i<word.length;i++)g.fillText(word[i],mid+(i-(word.length-1)/2)*gap,y+h*.489,gap);
  }
  return {a,fill,label};
}
function canvas(T,a){
  const t=new T.CanvasTexture(a);
  t.colorSpace=T.SRGBColorSpace;
  return t;
}
function signs({fill,label},night){
  fill(night?'#182928':'#e3e6d0',1,1,123,60);
  fill(night?'#08110e':'#206763',3,5,119,15);
  label(10,4,105,17,night?'#e3e5d5':'#fffcf0','궤도전차',14,20);
  label(8,20,108,39,night?'#060503':'#132d27','사봉',35,45);
  const words=['식료품','일용품','리발'];
  for(let i=0;i<3;i++){
    const [x,y,w,h]=plates[i];
    fill(night?'#442e24':'#f8efda',x-2,y-3,w+4,h+6);
    label(x,y,w,h,night?'#100803':['#8e2821','#154376','#18634f'][i],words[i],29,33);
  }
}
function grains(pg,rnd,box,c,a,b,d){
  const [x,y,w,h]=box;
  pg.fill(c,x-2,y-2,w+4,h+4);
  for(let i=0;i<320;i++){
    pg.fill(i%2?a:b,x+rnd()*(w-d),y+rnd()*(h-1.34),1+rnd()*d,.38+1.26*rnd());
  }
}
export function* print(T){
  const pg=page(1),{fill}=pg,r=source(18387);
  signs(pg,false);yield;
  grains(pg,r,pavers,'#efeee8','#c2bebb','#ffffff',.8);
  for(let j=0;j<7;j++){
    fill('#c5c2b8',4+8*j,68,.692,56);
    for(let i=0;i<=4;i++)fill('#c5c2b8',4+8*j,68+i*14-(j%2)*7,8,.64);
  }
  yield;
  grains(pg,r,earth,'#977257','#755646','#aea373',1.83);
  grains(pg,r,wood,'#b37e5a','#996c43','#d0a273',9.64);
  fill('#fff',490,74,22,53);
  for(const k of ['summer','spring','autumn'])yield* shade(pg.a,k);
  return canvas(T,pg.a);
}
export function glow(T){
  const pg=page(.5);
  pg.fill('#000',0,0,512,128);
  signs(pg,true);
  pg.fill('#ffecc9',490,104,22,24);
  return canvas(T,pg.a);
}
