import {clay} from './north-sasum-ochre.js';
import {brush} from './north-sasum-sprig.js';

// Burgundy enamel and two lines of raised gold type.
export const blank=[502,6,0,0];
export const plaque=[1,1,329,114],paper=[348,1,78,115];

export function* paint(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=256;
  const g=canvas.getContext('2d');
  const fill=(x,y,w,h,t)=>{g.fillStyle=t;g.fillRect(x,y,w,h);};
  const line=(s,x,y,n,col)=>{
    g.textAlign='center';g.textBaseline='middle';
    g.font='900 '+n+'px "Malgun Gothic", "Noto Sans KR", sans-serif';
    g.fillStyle=col;g.fillText(s,x,y);
  };
  fill(0,0,512,128,'#ffffff');
  fill(0,0,332,118,'#efce7b');
  fill(4,4,324,110,'#582237');
  fill(7,7,318,104,'#d5b46a');
  fill(9,9,314,100,'#72293e');
  const names=[['덕천시삼탄소학교',29,26],['사슴골분교',74,53]];
  for(const [s,y,n]of names){
    line(s,166,y+2,n,'#3c191b');
    line(s,165,y,n,'#fff0a8');
  }
  fill(348,1,79,116,'#f5f2dd');
  fill(352,5,71,107,'#c3beb4');
  fill(354,7,67,103,'#efecdc');
  line('알 림',387,22,16,'#6a322c');
  for(let i=0;i<8;i++){
    const w=38+(i*13)%21;
    fill(360,37+8*i,w,i===0?3:2,i===0?'#8a4a44':'#77736c');
  }
  yield* brush(g);
  yield* clay(g);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
