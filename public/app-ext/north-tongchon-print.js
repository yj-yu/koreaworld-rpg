// Sign layout follows the 2010 approach from the bridge. Only the
// shop name is taken as a transcription. Use a service motto for the
// panels on the roof and a department list on the street boards.
import {source} from './north-kimchaek-kit.js';
import {leafPrint} from './north-tongchon-poplar.js';
import {ceramics} from './north-tongchon-ceramics.js';

export const white=[502,121,0,0],shop=[3,3,222,42],slip=[233,4,31,37];
export const title='인민을위하여복무함!';
export const glyph=i=>[3+37*i,90,33,35];
export const boards=[[3,51,136,23],[144,51,194,23]],mark=[343,46,24,33];
function enamel(g,r){
  g.fillStyle='#33797d';g.fillRect(0,0,227,47);
  g.fillStyle='#6ba2a054';g.fillRect(3,3,222,25);
  for(let j=0;j<450;j++){
    g.fillStyle=j%3?'#deab6338':'#e3e9ca43';
    g.fillRect(r()*227,r()*47,r()*5,r()*2);
  }
  for(const sign of [-1,1]){
    g.save();g.translate(114+sign*106,24);g.scale(-sign,1);
    for(const a of [-1,1]){
      g.save();g.scale(1,a);
      g.strokeStyle='#d8ad5c';g.lineWidth=1.3;
      g.beginPath();g.moveTo(103,19);g.lineTo(17,19);
      g.bezierCurveTo(-6,19,5,3,10,7);
      g.bezierCurveTo(17,10,6,18,4,6);g.lineTo(4,0);g.stroke();
      g.restore();
    }
    g.restore();
  }
  g.textBaseline='middle';g.textAlign='center';
  g.font='900 36px "Noto Serif KR","Batang",serif';
  g.save();g.transform(1.12,0,-.193,.948,7,-1);
  for(let i=0;i<4;i++){
    const x=39+41*i,letter='종합상점'[i];
    g.fillStyle='#263e3e';g.fillText(letter,x+1.47,25.84);
    g.fillStyle='#e3b562';g.fillText(letter,x,24);
    g.fillStyle='#fff1c9';g.fillText(letter,x-.41,23);
  }
  g.restore();
  for(let i=0;i<140;i++){
    g.fillStyle='#72573938';
    g.fillRect(5+r()*217,4+r()*38,.37+r()*1.4,.5+r()*2.33);
  }
}
export function* paint(T){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const g=canvas.getContext('2d'),r=source(1475435518);
  g.fillStyle='#fff';g.fillRect(0,0,512,128);
  enamel(g,r);yield;
  g.font='900 31px "Noto Serif KR","Batang",serif';
  for(let i=0;i<title.length;i++){
    const [x,y,w,h]=glyph(i);
    g.fillStyle='#e3e1d9';g.fillRect(x-1,y-1,w+2,h+2);
    g.fillStyle='#7e2421';g.fillText(title[i],x+w*.5,y+h*.484,31);
  }
  g.font='bold 16px sans-serif';
  for(const [i,[x,y,w,h]] of boards.entries()){
    g.fillStyle=i?'#a13629':'#90221e';g.fillRect(x-1,y-1,w+2,h+2);
    g.fillStyle=i?'#ffe39c':'#f3e6ce';
    const line=i?'식료품  일용잡화  천  신발':'우리 상품이 제일이다!';
    g.fillText(line,x+w*.5,y+h*.47,w-5);
  }
  g.fillStyle='#324d3d';g.font='900 23px sans-serif';g.fillText('꽃',355,62);
  g.fillStyle='#e7e1cf';g.fillRect(231,2,35,42);g.fillStyle='#652c26';
  g.font='bold 7px sans-serif';g.fillText('알림',248,10);
  g.fillStyle='#54575b';
  for(let i=0;i<7;i++)g.fillRect(236,16+i*3,18+r()*8,1.32);
  yield;
  yield* ceramics(g,r);
  yield* leafPrint(g);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
