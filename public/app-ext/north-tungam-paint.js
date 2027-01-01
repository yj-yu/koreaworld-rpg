import {shoots} from './north-tungam-shoot.js';

export const trail=[4,137,184,80],seam=[5,231,172,18];
export const cane=[196,136,118,70],slats=[323,137,117,67];
export const plain=[487,224,0,0];

export function seed(n){
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
export function* paint(T){
  const page=document.createElement('canvas');
  page.width=384;page.height=192;
  const g=page.getContext('2d');
  const rand=seed(9552);
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,x,y,x1,y1,d)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);
    g.lineWidth=d;g.strokeStyle=c;g.stroke();
  };
  const oval=(c,x,y,r,t,a)=>{
    g.beginPath();g.ellipse(x,y,r,t,a,0,Math.PI*2);
    g.fillStyle=c;g.fill();
  };
  g.scale(.75,.75);
  fill('#fff',451,167,61,89);
  yield* shoots({g,fill,oval,line,rand});
  fill('#e3d0b4',2,135,188,84);
  fill('#e3d0b4',2,234,177,17);
  for(let i=0;i<1051;i++){
    const c=i%2?'#ebdabe':'#d1bfaa';
    oval(c,4+182*rand(),136+80*rand(),1.6+4.3*rand(),.69+1.61*rand(),rand());
    if(i<229)oval(c,4+173*rand(),231+12*rand(),1+rand(),1+1.6*rand(),rand());
    if(i%128===0)yield;
  }
  fill('#7d461d',193,132,124,77);
  for(let i=0;i<10;i++)for(let j=0;j<8;j++){
    const x=194+i*12,y=134+j*9;
    fill('#c38d47',x+2,y,7,10);
    fill((i+j)%2?'#f8d791':'#efc678',x,y+1,11.5,6.4);
    fill('#d39c4d',x+1,y+6,10,1.5);
  }
  fill('#633f2e',321,135,123,71);
  for(let i=0;i<6;i++){
    const y=136+i*11.5;
    fill(i%2?'#bb8c5b':'#ce9d69',322,y,120,10.5);
    for(let j=0;j<14;j++)fill('#b08554',321+94*rand(),y+10*rand(),7+19*rand(),.64);
  }
  g.clearRect(193,213,256,43);
  for(let i=0;i<142;i++){
    const x=202+224*rand();
    line(i%2?'#7d913d':'#bbaf66',x,254,x+24*rand()-12,216+27*rand(),1.5+2*rand());
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
