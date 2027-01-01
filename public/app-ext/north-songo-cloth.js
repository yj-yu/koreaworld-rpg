import {source} from './north-kimchaek-kit.js';

export const blank=[509,31,0,0];
export const yard=[3,3,106,58],timber=[115,3,57,23],burlap=[177,3,90,58];
export const straw=[273,3,58,58],rice=[337,3,56,58];
export const flag=[398,5,104,52];

function scatter(g,r,rect,base,paints,n,dx,dz){
  const [x,y,w,h]=rect;
  g.fillStyle=base;g.fillRect(x-2,y-2,w+4,h+4);
  for(let i=0;i<n;i++){
    g.fillStyle=paints[i%paints.length];
    g.fillRect(x+r()*(w-dx),y+r()*(h-dz),.56+r()*dx,.44+r()*dz);
  }
}

function stamp(g){
  const [x,y,w,h]=flag;
  g.fillStyle='#315792';g.fillRect(x-2,y-2,w+4,h+4);
  g.fillStyle='#fffaec';g.fillRect(x-2,y+8,w+4,36);
  g.fillStyle='#c53638';g.fillRect(x-2,y+10,w+4,32);
  const u=x+34,v=y+26;
  g.fillStyle='#fffaec';g.beginPath();g.arc(u,v,14,0,Math.PI*2);g.fill();
  g.fillStyle='#c53638';g.beginPath();
  for(let i=0;i<10;i++){
    const t=i*Math.PI/5,r=i%2?4.99:13;
    if(i)g.lineTo(u+r*Math.sin(t),v-r*Math.cos(t));
    else g.moveTo(u,v-r);
  }
  g.closePath();g.fill();
}

export function* paint(T){
  const a=document.createElement('canvas');a.width=512;a.height=64;
  const g=a.getContext('2d'),r=source(93005);
  g.fillStyle='#fff';g.fillRect(0,0,512,64);
  scatter(g,r,yard,'#d5c7af',['#b4a58a','#eddfc5','#c8b9a3'],811,1.89,1.46);
  for(let i=0;i<113;i++){
    g.fillStyle=i%3?'#6b604f24':'#fff7c355';
    g.fillRect(3+r()*99,4+r()*53,r()*6,1.08+r()*1.81);
  }
  scatter(g,r,timber,'#b48a65',['#ceb18a','#806046'],139,14,.512);
  yield;
  scatter(g,r,burlap,'#fbf8ea',['#d3ccb8','#eee6d0'],472,1.94,1.13);
  for(let i=0;i<30;i++){
    g.fillStyle=i%5?'#685b3f32':'#71604949';
    g.fillRect(177+i*3,1,.921,62);
  }
  for(let i=0;i<27;i++){
    g.fillStyle='#776e5521';
    g.fillRect(175,i*2.25+2,93,.76);
  }
  yield;
  scatter(g,r,straw,'#d9aa52',['#966931','#eebe5f','#ffe1a3'],380,1.16,18.2);
  scatter(g,r,rice,'#d9ab62',['#c6954d','#f1ce8b','#fff1b8'],612,1.86,1.99);
  stamp(g);
  yield* willow(g,r);
  const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}


// The unused half below the timber sample holds a hanging twig.
// Map its long edge from the crown down to its tip.
function* willow(g,r){
  g.clearRect(113,31,62,31);
  for(let i=0;i<20;i++){
    const y=33+r()*24,end=145+r()*25;
    for(let j=114;j<end;j+=1.119){
      const z=y+.082*(j-114)+2.132*Math.sin(j*.126+i);
      if(z<33||z>58)continue;
      g.fillStyle=['#a4a180','#e5dfba','#fffdd9','#bfbd94'][i%4];
      g.fillRect(j,z,.866+r()*3.07,.752+r()*1.146);
    }
    if(i%5===2)yield;
  }
}
