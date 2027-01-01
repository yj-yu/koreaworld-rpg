import {bean} from './north-jongphyong-vine.js';
import {earth} from './north-jongphyong-paint.js';
import {source} from './north-kimchaek-kit.js';
const {cos,sin}=Math;

function mound(k,ground,x,z,d){
  const a=ground(x,z),b=ground(x+d,z);
  const strip=(v,h)=>[[x,a+h,z+v],[x+d,b+h,z+v]];
  const [l,r]=strip(.572,-.014),[m,n]=strip(.291,.104);
  const [u,v]=strip(-.274,.094),[p,q]=strip(-.539,-.01);
  k.face(l,r,n,m,0xb09e7e,earth,.734);
  k.face(m,n,v,u,0xbba17d,earth);
  k.face(u,v,q,p,0xb19b78,earth);
}

export function cluster(k,x,y,z,a,w,h,colour){
  // The stem starts on the row axis and curves outwards.
  const c=cos(a),s=sin(a),d=.443*w;
  const p=(t,j)=>[x+t*w*c+j*s*d,y+h*j,z+t*w*s-j*c*d];
  k.face(p(-.434,0),p(.434,0),p(.59,1),p(-.59,1),colour,bean,.782);
}

function plant(k,x,y,z,a,r,s){
  if(!s){
    for(const q of [0,.147]){
      const d=q?.024:0,b=.024-d;
      k.face([x-b,y,z-d],[x+b,y,z+d],[x+.063+b,y+.423+q,z+.069+d],
        [x+.064-b,y+.423+q,z+.069-d],q?0x916a3e:0xaf8949);
    }
    return;
  }
  const n=s===1?3:s===2?10:2;
  const tone=s===1?0xf4edaf:s===2?0xe3ffd2:0xffbd54;
  for(let j=0;j<n;j++){
    const b=a+j*2.399,d=j<5?.278:.184;
    const u=x+d*r*cos(b),v=z+d*r*sin(b);
    const h=s===1?.077:r*(.133+.047*j);
    const w=(s===1?.556:.931)*(.97+.183*sin(5*j+a));
    cluster(k,u,y+h,v,b+1.311,w*r,w*(.854-.18*sin(a+j)),tone);
  }
}

export function* field(k,{ground},s){
  const rand=source(94909);
  for(let i=0;i<5;i++){
    const z=-6.314-1.309*i;
    for(const [left,count]of [[-23.516,23],[-.518,27]]){
      for(let j=0;j<count;j++){
        const x=left+j*.801;
        if(!s)mound(k,ground,x,z,.801);
        const a=x+.407+.228*(rand()-.5),v=z+.158*(rand()-.5);
        plant(k,a,ground(a,v)+.092,v,rand()*6.281,.852+.278*rand(),s);
        if(!(j%7))yield;
      }
    }
  }
}
