import {palette} from './north-chongjin-beds.js';
import {hillside,valley} from './north-chongjin-panels.js';
import {source} from './north-kimchaek-kit.js';

export const white=[496,95,0,0],lamp=[496,115,0,0];
export const town=[3,3,242,46],station=[3,52,232,13];
export const timber=[254,3,79,48],fruit=[393,3,114,41];
export const paving=[4,70,80,54],soot=[90,70,74,52];
export const earth=[170,70,79,53];
export const ink=0x293038,iron=0x535c5b,cream=0xe7dcca,creamWhite=0xf3ebd8;
export const sides=[-1,1];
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
  const base=night?'#141210':'#e9e6d8',c=night?'#040303':'#96261d';
  fill(base,1,1,247,66);
  label(...town,c,'청진청년역',42.6,46.5);
  label(...station,night?'#040303':'#222e36','CHONGJIN CHONGNYON',13.2,10.53);
  fill(night?'#2e3735':'#fffef3',390,1,121,46);
  label(...fruit,night?'#111822':'#23609d','청량음료',26,27.5);
}
function grains(pg,rnd,box,c,a,b,d){
  const [x,y,w,h]=box;
  pg.fill(c,x-2,y-2,w+4,h+4);
  for(let i=0;i<320;i++){
    pg.fill(i%2?a:b,x+rnd()*(w-d),y+rnd()*(h-1.34),1+rnd()*d,.38+1.26*rnd());
  }
}
export function* paint(T){
  const pg=page(1),{fill}=pg,r=source(45683);
  signs(pg,false);yield;
  grains(pg,r,paving,'#eeeeea','#d7d5cf','#ffffff',.87);
  for(let j=0;j<5;j++){
    fill('#c3c0b9',4+16*j,70,.556,55);
    fill('#ccc7c1',4,70+10.8*j,80,.644);
  }
  yield;
  grains(pg,r,soot,'#e5e4dc','#ada99c','#fefde6',2);
  grains(pg,r,timber,'#d5b185','#a9885a','#ddb780',16);
  yield;
  grains(pg,r,earth,'#968570','#8a795b','#a69773',2);
  yield* hillside(pg,r);
  yield* valley(pg,r);
  fill('#fff',483,83,28,43);palette(pg.a,'summer');yield;
  return canvas(T,pg.a);
}
export function glow(T){
  const pg=page(.5);
  pg.fill('#000',0,0,512,128);
  signs(pg,true);
  pg.fill('#fff7de',483,105,28,23);
  return canvas(T,pg.a);
}
