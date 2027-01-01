import {dirt} from './north-chonsam-soil.js';
import {foliage} from './north-chonsam-twigs.js';
import {source} from './north-kimchaek-kit.js';

// A single small sheet. Keep the open parts of the metal gate
// and plaster screen clear instead of painting over the street.
export const blank=[507,4,0,0],roll=[4,4,22,96],lintel=[33,4,79,77];
export const curtains=[122,4,72,76],timber=[204,4,88,26];
export const rock=[207,41,134,26],brick=[206,78,135,38];
export const fence=[303,5,181,27],screen=[34,93,78,37];
export const height=244;

export function* pigment(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=height;
  const g=canvas.getContext('2d'),r=source(71125);
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill('#ffffff',0,0,512,height);
  fill('#e0e0d9',0,0,29,105);
  for(let i=0;i<7;i++){
    const y=i*14.56;
    fill('#726c65',0,y,29,1.824);
    fill('#f9edd3',0,y+2,29,1.58);
    for(let j=0;j<16;j++)fill(j%2?'#463a3836':'#fef4d948',r()*28,y+2,1+r()*2.61,r()*11);
  }
  const clear=([x,y,w,h])=>g.clearRect(x-2,y-2,w+4,h+4);
  clear(lintel);
  for(const i of [33,71,108])fill('#f8ecdc',i,4,4,77);
  for(const j of [4,24,77])fill('#f7efe1',33,j,79,4);
  fill('#9bb8a6',120,2,76,79);
  for(let j=0;j<22;j++)fill(j%2?'#1d55455c':'#ffffe978',122+j*3.32,4,1.6,76);
  for(let j=0;j<4;j++)fill('#f7ebd93a',122,6+j*18,72,4);
  yield;
  fill('#e6dece',202,2,93,30);
  for(let j=0;j<71;j++)fill('#764e3035',204+r()*52,2+r()*29,6+r()*31,.5+r());
  fill('#7f7971',205,39,139,31);
  for(let i=0;i<9;i++)for(let j=0;j<3;j++){
    fill(r()<.5?'#e6dcc8':'#d4cfc3',206+15*i,39+10*j,14.62,9.72);
  }
  fill('#f6f1e9',204,76,140,43);
  for(let j=0;j<12;j++){
    const y=77+j*3.5;
    fill('#a69d8a45',205,y,138,.67);
    fill('#ffffffca',205,y+.67,138,.69);
    for(let i=0;i<14;i++)fill('#948b7835',206+i*10+j%2*5,y,.47,3.46);
  }
  for(let j=0;j<273;j++)fill(j%3?'#ffffff56':'#66554c1e',206+134*r(),77+37*r(),r()*1.42,.94);
  yield;
  clear(fence);
  for(let i=0;i<9;i++)for(let j=0;j<20;j++){
    for(const s of [-1,1]){
      const d=9-Math.abs(9.5-j);
      fill('#eee9da',303+20*i+j,19+s*d-2.3,1.4,4.6);
      fill('#f4f0db',303+20*i+j,7+s*d*.56-1.6,1.37,3.2);
    }
  }
  clear(screen);
  for(let i=0;i<8;i++)fill('#aca69a',34+i*11,93,2.1,37);
  for(const y of [94,102,127])fill('#888881',34,y,78,2.2);
  yield* foliage(g);
  yield* dirt(g);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
