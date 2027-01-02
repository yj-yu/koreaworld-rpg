import {source} from './north-kimchaek-kit.js';

export const height=112,blank=[509,70,0,0],lamp=[496,12,0,0];
export const bounce=[496,42,0,0];
export const panel=[0,1,2,3].map(i=>[4+117*i,3,108,32]);
export const shelf=[4,44,174,48],reflection=[189,44,75,62];
export const checks=[274,48,69,50],tiles=[353,44,107,64];
export const biscuit=[5,98,113,10],soap=[130,98,47,9];

export function* enamel(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=height;
  const g=canvas.getContext('2d'),r=source(41911);
  const paint=(c,...rect)=>{g.fillStyle=c;g.fillRect(...rect);};
  paint('#fff',0,0,512,height);
  for(const [i,rect]of panel.entries()){
    const [x,y]=rect;
    paint('#1c5593',...rect);
    paint('#fbf9ea',x+2,y+2,104,28);
    g.fillStyle='#143e77';
    g.font='bold 22px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText(['식료품','일용품','옷','천'][i],x+54,y+17);
  }
  yield;
  const labels=['#c33f2a','#c7a445','#418339','#39538a','#d3d3b8','#d58552'];
  paint('#454957',...shelf);
  for(let n=0;n<2;n++){
    for(let i=0;i<13;i++){
      const x=4+13.34*i,y=46+23*n,a=r()*6;
      paint(labels[Math.floor(6*r())],x,y+a,12.4,19-a);
      paint('#fcf5dc',x+1.4,y+9,8.4,4.1);
      paint('#3e3d4a',x+3.1,y+10,5.4,1.6);
      paint('#fff4c9',x+1.4,y+15,3.2,1.1);
    }
    paint('#b9c9c8',4,65+23*n,174,2);
  }
  paint('#c08534',...biscuit);paint('#157d8e',...soap);
  for(let i=0;i<7;i++){
    const x=5+i*16;
    paint('#bb3728',x,98,1.4,10);paint('#fff5c4',x+2,100,11,4);
  }
  for(let i=0;i<4;i++){
    const x=130+i*12;
    paint('#fff5d5',x+1,100,9,2.7);paint('#edae45',x+3,104,6,1.6);
  }
  yield;
  paint('#4c668b',...checks);
  for(let i=0;i<12;i++){
    paint(i%2?'#ec8d6d':'#e7bd75',274+i*6,48,2,50);
    if(i<9)paint(i%2?'#eee4cf':'#eec768',274,48+i*6,69,1.41);
  }
  g.clearRect(...reflection);
  for(let i=0;i<75;i++){
    const a=189+i;
    paint('#dfefed',a,45,1,1.8);
    paint('#adcecc',a,68-i*.23,1,2);
    if(i>13)paint('#e9fffa',a,104-i*.39,1,2.07);
    if(i%17===1)paint('#789a9c',a,49,1.07,57);
  }
  paint('#f3f2ed',...tiles);
  for(let i=0;i<10;i++){
    paint('#a3acab',353+10.7*i,44,.36,64);
    paint('#abb1ab',353,44+6.4*i,107,.32);
  }
  yield;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// Two cells for fluorescent light and its softer reflection above.
export function tubes(T){
  const data=new Uint8Array(16*4*4);
  data.fill(255,data.length-4);
  data.set([39,54,72,255],data.length-68);
  const t=new T.DataTexture(data,16,4);
  t.needsUpdate=true;
  return t;
}
