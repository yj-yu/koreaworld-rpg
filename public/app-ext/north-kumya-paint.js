import {lattice} from './north-kumya-screen.js';
import {source} from './north-kimchaek-kit.js';

export const bank=[3,3,121,52],dirt=[3,61,121,62],wood=[130,3,119,55];
export const panes=[130,64,65,59],blank=[505,121,0,0];
export const field=[0,1,2].map(j=>[260+j*81,4,74,119]);

// Use the same blades for rows seen through the gaps in the near
// leaves. The tassels stand free of each other up against the sky.
function* plants(g,r,rect){
  const [x,y,w,h]=rect;
  g.clearRect(x-2,y-2,w+4,h+4);
  for(let j=0;j<4;j++){
    const axis=x+12+j*16+r()*4,root=y+h,top=y+r()*19+2;
    const lean=(r()-.5)*9;
    const stalk=(u)=>axis+u*lean;
    const dark=j%2?'#adaba0':'#a1a49b';
    g.beginPath();g.moveTo(axis,root);g.lineTo(stalk(1),top+6);
    g.strokeStyle=dark;g.lineWidth=1.6;g.stroke();
    for(let a=0;a<11;a++){
      const u=.126+a*.073+r()*.054;
      const p=stalk(u),q=root+(top-root)*u;
      const b=(a+j)%2?-1:1;
      const v=b*Math.min(b>0?x+w-1-p:p-x-1,8+17*r());
      const tip=q+r()*14-14*u,arch=q-11-13*r();
      g.fillStyle=['#86877e','#bfc2b4','#e3e3d7','#969a90'][Math.floor(r()*4)];
      g.beginPath();g.moveTo(p,q);
      g.bezierCurveTo(p+.15*v,q-6,p+.58*v,arch,p+v,tip);
      g.bezierCurveTo(p+.55*v,arch+8,p+.25*v,q-2,p,q+1);
      g.fill();
    }
    for(let i=-2;i<=2;i++){
      g.strokeStyle=i%2?'#ece0b6':'#c1b995';g.lineWidth=.86;
      g.beginPath();g.moveTo(stalk(.92),top+13);
      g.lineTo(stalk(1)+3.1*i,top+1.82*Math.abs(i));g.stroke();
    }
    yield;
  }
}

export function* paint(T){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const g=canvas.getContext('2d'),r=source(1406);
  const fill=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  fill('#fff',0,0,512,128);
  fill('#d9d3c7',0,0,127,57);
  for(let j=0;j<5;j++){
    for(let i=-1;i<7;i++){
      const x=i*22+j%2*11,h=j*11;
      fill(['#aba69e','#bdb9ab','#a3a097'][Math.floor(r()*3)],x+.8,h+.9,20.8,10.1);
      fill('#dad9cc',x+1,h+1,20,.76);
    }
    yield;
  }
  fill('#e2daca',0,59,127,69);
  for(let j=0;j<7;j++){
    for(let i=0;i<82;i++){
      const x=r()*126,y=60+r()*66;
      fill(i%3?'#615f5555':'#fffbd6ce',x,y,r()*3+.4,.7+r());
    }
    yield;
  }
  fill('#b8ab99',128,0,125,61);
  for(let i=0;i<9;i++){
    const y=i*6.8;
    fill('#948572',128,y,125,1.3);fill('#fdf5e1',128,y+1.3,125,.8);
    for(let j=0;j<14;j++){
      const x=130+99*r();
      fill(j%2?'#a89f8d':'#d2c6b4',x,y+2+r()*4,5+r()*18,.64);
    }
  }
  fill('#e3dcce',127,61,70,64);
  for(let i=0;i<4;i++){
    for(let j=0;j<3;j++){
      const x=131+i*15.9,y=65+j*19;
      fill('#7d827c',x,y,14.03,17.66);
      fill(j<2?'#4a6478':'#394f5a',x+1.14,y+1.01,13,16.15);
      fill('#bbd1d53d',x+1.21,y+1.16,12.9,6.44);
    }
  }
  for(const rect of field)yield* plants(g,r,rect);
  lattice(g);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
