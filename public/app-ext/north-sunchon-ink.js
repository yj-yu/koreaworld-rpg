import {leaves} from './north-sunchon-leaves.js';
import {source} from './north-kimchaek-kit.js';

// Long grain along the rafter, six courses between the eave
// and the ridge, two grille patterns over the worker's lit glass.
export const blank=[506,121,0,0],roll=[4,4,27,117];
export const grilles=[[48,5,76,67],[138,5,76,67]];
export const skirt=[230,4,143,38],wood=[229,51,143,29];
export const bricks=[231,89,143,36];
export const rough=[44,83,174,41];

export function* pigment(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=128;
  const g=canvas.getContext('2d'),r=source(9317);
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill('#ffffff',0,0,512,128);
  fill('#c5c2b8',0,0,39,128);
  for(let i=0;i<7;i++){
    const y=i*19.5-4;
    fill('#6e6a64',0,y,37,2.29);fill('#f6f4e4',0,y+2,37,1.94);
    for(let j=0;j<14;j++){
      fill(j%3?'#70635845':'#fff9df73',r()*33,y+4,1+r()*3,2+r()*13);
    }
  }
  for(const [i,[x,y,w,h]]of grilles.entries()){
    g.clearRect(x-3,y-3,w+6,h+6);
    const rim=(l,t,a,b)=>fill('#e5dfc9',x+l,y+t,a,b);
    rim(0,0,w,6);rim(0,h-5,w,6);rim(0,0,5,h);rim(w-5,0,5,h);
    rim(3,18,w-6,3.8);rim(36,3,4,h-6);
    if(i){
      rim(5,44,w-10,2.8);
      for(const j of [20,54])rim(j,3,2.7,h-6);
    }else{
      for(let j=0;j<11;j++){
        const u=x+6+j*6.3;
        fill('#343b34',u,y+2,1.89,h-4);fill('#778477',u,y+1,.78,h-2);
      }
      for(const j of [15,53])fill('#3a4640',x+3,y+j,w-6,1.85);
    }
  }
  yield;
  fill('#efebdc',41,79,181,49);
  for(let i=0;i<7;i++){
    for(let j=0;j<78;j++){
      const x=42+168*r(),y=79+44*r();
      fill(i%2?'#8d765530':'#fffeedcf',x,y,.5+8*r(),1.2+r()*2.2);
    }
    yield;
  }
  for(let i=0;i<22;i++){
    const x=225+i*7;
    fill('#bdb6af',x,1,7,41);
    fill('#94948f',x,39-12*r(),7,21);
  }
  fill('#c8baa7',224,46,156,38);
  for(let i=0;i<7;i++){
    fill('#74604b',225,46+5.76*i,155,1.13);
    for(let j=0;j<9;j++)fill('#fdf6e888',226+125*r(),48+5.76*i,4+22*r(),.98);
  }
  fill('#8d857b',226,85,151,42);
  for(let i=0;i<5;i++)for(let j=0;j<11;j++){
    fill(r()<.4?'#dad3bc':'#e6dec8',222+15*j+(i%2)*7.5,85+8.8*i,14.01,7.56);
  }
  yield* leaves(g);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
