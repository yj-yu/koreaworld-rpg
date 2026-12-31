import {foliage} from './north-kowon-leaves.js';
import {source} from './north-kimchaek-kit.js';
export const white=[500,18,0,0],mark=[5,5,41,112];
export const render=[191,6,132,111],sand=[5,133,304,116];
export const boxCloth=[58,5,120,112],floral=[333,6,84,105];
export const folds=[328,147,178,102],check=[424,5,55,61];
export function* paper(T){
  const a=document.createElement('canvas');
  a.width=512;a.height=256;
  const g=a.getContext('2d'),rand=source(152);
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function strip(angle,c,x,y,w,h){
    const u=Math.cos(angle),v=Math.sin(angle);
    g.fillStyle=c;g.beginPath();
    g.moveTo(u*x-v*y,v*x+u*y);
    for(const [a,b]of [[x+w,y],[x+w,y+h],[x,y+h]])g.lineTo(u*a-v*b,v*a+u*b);
    g.fill();
  }
  rect('white',0,0,512,256);
  rect('#dbdad0',2,3,48,118);
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#8c3332';g.font='bold 34px sans-serif';
  g.fillText('조',26,38);g.fillText('선',26,83);
  for(const [x,y,w,h]of [boxCloth,check]){
    const n=w/11;
    rect(w>100?'#e4eff0':'#eaded0',x-2,y-2,w+4,h+4);
    for(let j=-1;j<11;j++){
      const c=w>100?'#4f9fbc68':'#38262a89';
      rect(c,x+(j+.63)*n,y,n*.49,h);
      rect(c,x,y+(j+.39)*h/11,w,h/22);
    }
  }
  rect('#eceae2',66,29,104,63);
  for(const x of [88,118,148]){
    g.save();g.translate(x,62);
    for(let j=0;j<6;j++){
      strip(j*Math.PI/3,'#3f739b',-1,-14,2,15);
      strip(j*Math.PI/3,'#3f739b',-3,-11,6,2);
    }
    g.restore();
  }
  yield;
  rect('#903542',331,4,88,111);
  for(let i=0;i<20;i++){
    const x=340+rand()*67,y=15+rand()*85;
    g.save();g.translate(x,y);
    for(let j=0;j<5;j++){
      strip(j*Math.PI*.4,'#d67778',-2,2,5,6);
    }
    g.restore();rect('#eab76b',x-2,y-2,4,4);
  }
  for(const [x,y,w,h]of [render,sand,folds]){
    if(x>310)for(let j=0;j<35;j++){
      g.save();g.translate(411,197);
      strip((j%2?1:-1)*rand()*.251,j%2?'#b3bdde55':'#26304937',-84,-49+rand()*97,168,rand()*5.5);
      g.restore();
    }
    for(let j=0;j<11;j++){
      for(let i=0;i<144;i++){
        const s=rand()*1.604+.479;
        rect(i%4?'#40291e25':'#eee8d948',x+rand()*(w-2),y+rand()*(h-2),s,s*1.282);
      }
      yield;
    }
  }
  yield* foliage(g,rand);
  const m=new T.CanvasTexture(a);m.colorSpace=T.SRGBColorSpace;return m;
}
