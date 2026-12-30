import {needles} from './north-chilbo-twigs.js';
import {dirt} from './north-chilbo-clay.js';

export const slat=[334,111,170,41];
export const rock=[4,181,314,65],pad=[335,164,56,81];

export function* canvas(T){
  const a=document.createElement('canvas');
  a.width=384;a.height=192;
  const g=a.getContext('2d');
  g.scale(.75,.75);
  let n=616356;
  const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect('#fff',0,0,512,256);
  rect('#eddcc5',...dirt);
  for(let i=0;i<5161;i++){
    const c=i%2?'rgba(91,57,39,.17)':'rgba(247,235,216,.29)';
    rect(c,4+316*rand(),4+164*rand(),.61+3.7*rand(),.62+1.65*rand());
    if(!(i%260))yield;
  }
  for(let i=0;i<121;i++){
    const u=23+rand()*281,v=33+rand()*103,t=rand()*2.83;
    for(let j=0;j<4;j++){
      const z=(j-2)*.961;
      rect('rgba(123,97,81,.29)',u+z*Math.cos(t),v+z*Math.sin(t),1.08,1.22);
    }
  }
  rect('#cfb694',...slat);
  for(let i=0;i<223;i++)rect('rgba(104,55,13,.27)',335+153*rand(),111+39*rand(),14*rand(),1.047);
  yield;
  rect('#a9a7a4',...rock);
  for(let j=0;j<4;j++)for(let i=0;i<14;i++){
    const x=4+i*22.36-j%2*8,y=180+j*16.5;
    rect(rand()>.4?'#c5c3bd':'#e2dacb',x,y,21.08,14.79);
    rect('#afa397',x,y+13,21.58,1.721);
    rect('#eae3d7',x,y,19.203,1.057);
  }
  rect('#416da3',...pad);
  for(let i=0;i<6;i++)rect('#5887bd',337+i*9,164,6.11,81);
  for(const y of [176,223])rect('#315681',334,y,57,4.6);
  yield* needles(g,rand);
  const map=new T.CanvasTexture(a);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
