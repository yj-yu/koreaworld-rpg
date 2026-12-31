import {source} from './north-kimchaek-kit.js';
import {shoots} from './north-unhung-shoots.js';

export const white=[502,249,0,0],rubber=[6,7,56,136];
export const dirt=[76,6,122,126],board=[211,6,121,147];
export const needles=[344,5,76,121],leaves=[430,5,76,121];
export const letter=i=>[351+i%3*49,148+49*Math.floor(i/3),38,42];
export const earth=[6,157,172,93],stripes=[198,168,136,81];

function* dots(g,r,[x,y,w,h],n,c){
  for(let j=0;j<n;j++){
    for(let i=0;i<146;i++){
      const a=r()*2.6+.4;
      g.fillStyle=c[i%c.length];
      g.fillRect(x+r()*w-1,y+r()*h-1,a,a*.73);
    }
    yield;
  }
}
function* studs(g){
  // Each panel repeats two columns of staggered holes. Offset the
  // highlights and lower lips to give the raised plastic a lit side.
  g.fillStyle='#292831';g.fillRect(1,1,67,148);
  for(let j=0;j<18;j++){
    for(let i=-1;i<=2;i++){
      const x=6+i*28+(j%2?19:5),y=7+j*8;
      if(x< -3||x>72)continue;
      for(const [a,b,t,c]of [[1.1,2.2,7,'#18151a'],[0,0,6.9,'#393944'],
        [-1,-2,4.4,'#777885'],[0,-.25,3.9,'#25242c'],[0,0,2.8,'#0d0e13']]){
        g.fillStyle=c;g.beginPath();g.arc(x+a,y+b,t,0,2*Math.PI);g.fill();
      }
    }
    if(j%5===4)yield;
  }
}
export function* paper(T){
  const a=document.createElement('canvas');a.width=512;a.height=256;
  const g=a.getContext('2d'),rand=source(26839);
  g.fillStyle='#fff';g.fillRect(0,0,512,256);
  yield* studs(g);
  g.fillStyle='#755540';g.fillRect(72,0,133,138);
  yield* dots(g,rand,dirt,17,['#241b1aa3','#e1b877ba','#866344','#492f25bd']);
  yield* dots(g,rand,earth,17,['#97522934','#5d412729','#72572f1d']);
  g.fillStyle='#254c39';g.fillRect(206,1,131,157);
  g.textAlign='center';g.textBaseline='middle';g.font='bold 36px sans-serif';
  for(const [i,caption]of ['큰나무','재배장'].entries()){
    for(const [j,word]of [...caption].entries()){
      const x=246+i*49,y=40+j*41;
      g.fillStyle='#10281c';g.fillText(word,x+1.4,y+1.9);
      g.fillStyle='#fffcf3';g.fillText(word,x,y);
    }
  }
  for(let i=0;i<19;i++){
    g.fillStyle='#25413259';g.fillRect(195,166+i*4.5,144,1.9);
  }
  g.fillStyle='#b22b30';g.fillRect(345,143,152,100);
  g.font='bold 29px sans-serif';
  for(const [i,t] of [...'과학기술혁명'].entries()){
    const [x,y]=letter(i);
    for(const [d,c]of [[1.4,'#891527'],[0,'#fff4da']]){
      g.fillStyle=c;g.fillText(t,x+19+d,y+21+d);
    }
  }
  yield* shoots(g,rand,needles,leaves);
  const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
  return map;
}
