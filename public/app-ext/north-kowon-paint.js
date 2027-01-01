import {foliage} from './north-kowon-leaves.js';
import {source} from './north-kimchaek-kit.js';
import {titles} from './north-kowon-boards.js';

export const white=[476,66,0,0],stone=[248,55,173,78];
export const wall=[5,55,101,78],slab=[142,143,122,108],tin=[274,143,86,108];
export const glass=[5,143,60,108],night=[73,143,60,108],grid=[369,143,139,108];
function sheet(w,bg){
  const a=document.createElement('canvas');a.width=w;a.height=w/2;
  const g=a.getContext('2d');
  g.scale(w/512,w/512);
  const rect=(col,x,y,d,h)=>{g.fillStyle=col;g.fillRect(x,y,d,h);};
  rect(bg,0,0,512,256);
  return {a,g,rect};
}
function finish(T,a){
  const map=new T.CanvasTexture(a);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
export function lamps(T){
  const {a,rect}=sheet(144,'#000');
  rect('#fad399',75,144,56,106);
  for(let j=0;j<4;j++)rect('#ffb972',378+33*j,156,23,62);
  return finish(T,a);
}
function* worn({rect},rand,[x,y,w,h],base,scale){
  rect(base,x-1,y-1,w+2,h+2);
  for(let j=0;j<5;j++){
    for(let i=0;i<147;i++){
      const d=.56+rand()*1.66;
      rect(i%4?'#4837261e':'#fcfcef70',x+rand()*(w-3),y+rand()*(h-5),d,d*scale);
    }
    yield;
  }
}
function reflect({g,rect},[x,y,w,h],rand,open){
  rect(open?'#bcc7c8':'#66747a',x-1,y-1,w+2,h+2);
  rect(open?'#8f9c99':'#3c4343',x-1,y+h*.42,w+2,h*.58+1);
  rect(open?'#b1aca3':'#62635b',x-1,y+h*.625,w+2,h*.376+1);
  for(let i=0;i<11;i++){
    const u=x+rand()*(w-9),l=4+rand()*19;
    rect('#32363171',u,y+h*.51-l,6,l);
  }
  rect('#6d7e7e',x,y+h*.64,w,1.6);
  g.fillStyle='#f1f5ea26';
  for(const a of [0,12]){
    g.beginPath();g.moveTo(x+41+a,y);
    g.lineTo(x+48+a,y);g.lineTo(x+7+a,y+h);g.lineTo(x+a,y+h);g.fill();
  }
}
export function* paint(T){
  const p=sheet(512,'#fff'),{rect}=p,rand=source(2376);
  yield* titles(p);
  yield* foliage(p.g,rand);
  const {g}=p;
  g.save();g.font='bold 23px serif';
  g.textAlign='center';g.textBaseline='middle';
  for(const [i,name]of ['국수집','리발'].entries()){
    const x=131+i*38,n=name.length;
    rect('#f3eee0',x-17,54,34,82);
    for(let j=0;j<n;j++){
      g.fillStyle=i?'#2a5082':'#8a3430';
      g.fillText(name[j],x,95+(j-(n-1)*.5)*24,28);
    }
  }
  g.restore();
  yield* worn(p,rand,wall,'#fcfbf6',2.2);
  yield* worn(p,rand,stone,'#d2cfc8',1.15);
  for(let j=0;j<5;j++){
    const y=55+15.6*j;
    for(let i=0;i<5;i++)rect('#726e694d',248+i*34+(j%2)*14,y,1,15.3);
    rect('#4d4e4673',248,y,173,1.2);
  }
  yield* worn(p,rand,slab,'#e1ded3',1.02);
  rect('#978f82',142,143,122,1.15);
  rect('#a49788',142,143,1.2,108);
  rect('#efe7d9',143.25,144.25,120,1.08);
  reflect(p,glass,rand,false);reflect(p,night,rand,true);
  rect('#d4d3ce',...tin);
  for(let j=0;j<15;j++){
    rect('#a19787',274,143+j*7.2,86,1.35);
    rect('#736e64',274,144.4+j*7.2,86,.85);
  }
  rect('#cbc9b8',...grid);
  for(let j=0;j<4;j++){
    const x=378+j*33;
    rect('#746f64',x-2,154,27,70);
    rect('#434f4e',x,156,23,65);
    rect('#dad6c8',x,173,24,2);
    rect('#c2bdab',x+12,156,2,66);
  }
  return finish(T,p.a);
}
