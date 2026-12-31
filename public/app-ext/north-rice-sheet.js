import {plate,series,size,water,clay,clod,leaf,plug,stem} from './north-rice-ink.js';
import {grains,straw} from './north-rice-grain.js';
import {blades} from './north-rice-blades.js';

function* ground(bytes,box){
  const {put,stroke}=plate(bytes,box),seed=series(301+box[2]);
  const [, ,w,h]=box,flood=box===water,bund=box===clay;
  for(let j=-4;j<h+4;j++){
    for(let i=-4;i<w+4;i++){
      const row=Math.sin(j*.82+Math.sin(i*.138+j*.47));
      const fine=(seed()-.5)*(flood?14:44);
      const t=1+(fine+row*(flood?8:14))/255;
      if(flood)put(i,j,166*t,181*t,181*t);
      else if(bund)put(i,j,144*t,122*t,86*t);
      else put(i,j,172*t,151*t,118*t);
    }
    if(j%11===0)yield;
  }
  for(let i=0;i<(flood?91:561);i++){
    const x=w*seed(),y=h*seed(),q=seed();
    if(flood){
      const c=q<.6?[196,206,200]:q<.85?[109,140,141]:[248,245,220];
      stroke(x,y,x+1+seed()*14,y-.58,.624,c);
    }else{
      const m=bund?.48+q*.311:.621+.373*q;
      stroke(x,y,x+seed()*1.9,y-seed()*2,.662+seed(),[249*m,213*m,143*m]);
    }
    if(i%64===0)yield;
  }
}

export function* paint(T){
  const bytes=new Uint8ClampedArray(512*size*4);
  // Fade to the colour of the plants between narrow blades as the
  // view recedes. Black gutters darken every seedling at a distance.
  for(let j=0;j<119;j++){
    const n=(size-j-1)*512;
    for(let x=0;x<512;x++){
      const p=4*(n+x),gold=x>185&&x<346||x>345&&j>46;
      bytes[p]=gold?204:166;bytes[p+1]=gold?163:206;bytes[p+2]=gold?72:87;
    }
    if(j%12===0)yield;
  }
  for(let i=142;i<173;i++)for(let j=466;j<489;j++){
    const p=((size-i-1)*512+j)*4;
    bytes.fill(255,p,p+4);
  }
  for(const art of [leaf,plug,stem])yield* blades(bytes,art);
  yield* grains(bytes);yield* straw(bytes);
  for(const art of [water,clay,clod])yield* ground(bytes,art);
  const tex=new T.DataTexture(new Uint8Array(bytes.buffer),512,size);
  tex.colorSpace=T.SRGBColorSpace;
  tex.generateMipmaps=true;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}
