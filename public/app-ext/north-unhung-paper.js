import {source} from './north-kimchaek-kit.js';
import {sprigs} from './north-unhung-sprigs.js';

export const white=[502,17,0,0],title=[5,4,209,44];
export const wall=[224,5,124,68],sand=[358,5,125,68];
export const metal=[6,59,110,99],screen=[128,59,83,99];
export const rows=[224,84,158,78],pane=[393,83,50,78],lit=[454,83,50,78];
export const net=[5,171,147,37],sign=[5,218,147,32],soil=[162,171,159,78];
function page(w){
  const a=document.createElement('canvas');a.width=w;a.height=w/2;
  const g=a.getContext('2d');
  g.scale(w/512,w/512);
  return {g,a,rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}};
}
function finish(T,a){
  const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
  return map;
}
export function lamps(T){
  const {a,rect}=page(128);
  rect('#000',0,0,512,256);
  rect('#fdc072',456,85,46,74);
  return finish(T,a);
}
function* noise(rect,r,[x,y,w,h],n,ratio=1){
  for(let j=0;j<n;j++){
    for(let i=0;i<127;i++){
      const d=r()*1.11+.629;
      rect(i%3?'#44352729':'#fff5cd66',x+r()*(w-3),y+r()*(h-3),d,d*ratio);
    }
    yield;
  }
}
export function* paper(T){
  const {a,g,rect}=page(512),rand=source(726421);
  rect('#fff',0,0,512,256);
  rect('#17534c',3,2,214,48);
  rect('#dfcb8d',5,4,209,1.3);rect('#dfcb8d',5,46,209,1.3);
  g.fillStyle='#fcf3dc';g.font='bold 29px sans-serif';g.textAlign='center';
  g.textBaseline='middle';g.fillText('평안남도양묘장',109,26.4,199);
  yield* noise(rect,rand,wall,6);
  yield* noise(rect,rand,sand,19);
  for(let i=0;i<18;i++){
    rect('#202f3027',6+i*6.11,59,1.8,99);
    rect('#7c939548',8+i*6.11,59,1.2,99);
    rect('#21272755',127,60+5.57*i,87,.9);
  }
  for(const x of [393,454]){
    const m=g.createLinearGradient(x,161,x+11,84);
    m.addColorStop(0,'#334b46');m.addColorStop(.52,'#263330');m.addColorStop(1,'#759aaf');
    rect(m,x-2,81,54,82);
    for(let i=0;i<14;i++){
      const h=rand()*18+7;
      rect('#344338',x+48*rand(),143-h,2.5,h);
    }
    rect('#bfc5b651',x+8,83,2.868,78);
    rect('#93a499',x+24,83,2.623,78);
    rect('#bfc3b4',x,103,50,2.791);
  }
  yield;
  for(let i=0;i<9;i++){
    rect('#443d32',224,84+8.67*i,158,7.31);
    rect('#6d8d40',224,85+8.67*i,158,5.95);
    rect('#abb954',224,86+8.67*i,158,2.1);
  }
  yield* noise(rect,rand,rows,11);
  for(let i=0;i<23;i++){
    rect('#32453f42',5,171+1.568*i,147,.738);
    rect('#24273138',5+i*6.52,171,1.52,37);
  }
  rect('#62a779',3,216,151,36);
  g.font='bold 23px sans-serif';
  for(const [i,a]of [...'경기질생산장'].entries()){
    g.fillStyle='#5c6049';g.fillText(a,20+23.6*i,236.5,22);
    g.fillStyle='#ffdda3';g.fillText(a,19+23.6*i,234.6,22);
  }
  rect('#bd9a69',161,170,162,81);
  yield* noise(rect,rand,soil,15,.758);
  yield* sprigs(g,rand);
  return finish(T,a);
}
