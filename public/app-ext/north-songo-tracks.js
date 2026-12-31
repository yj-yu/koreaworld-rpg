import {source} from './north-kimchaek-kit.js';
import {yard} from './north-songo-cloth.js';

const {hypot,sin,PI}=Math;
function* rut(k,read,r,[a,b,u,v,c,d]){
  // A worn strip takes the load. A wider lip fades into the clay
  // on each side. Offset both wheels along the tangent normal.
  const n=Math.ceil((hypot(a-u,b-v)+hypot(u-c,v-d))/.91);
  for(const w of [-1,1]){
    let back;
    for(let i=0;i<=n;i++){
      const t=i/n,p=1-t;
      const dx=(u-a)*p+(c-u)*t,dz=(v-b)*p+(d-v)*t,len=hypot(dx,dz);
      const x=a*p*p+2*u*p*t+c*t*t,z=b*p*p+2*v*p*t+d*t*t;
      const row=[-.224,-.079,.097,.219].map((side,j)=>{
        const off=(.767*w+side*(.743+r()*.385)+.086*sin(t*PI*5))/len;
        const a=x-dz*off,b=z+dx*off,h=read(a,b);
        return [a,h+(j===0||j===3?.004:.033),b];
      });
      if(back)for(let j=0;j<3;j++){
        const t=j===1?0xc3ae8c:0xe5d5b5;
        k.face(back[j],back[j+1],row[j+1],row[j],t,yard);
      }
      back=row;
      if(i%48===0)yield;
    }
  }
}

export function* tracks(k,read){
  const r=source(131463);
  // Enter past the houses, turn at the apron and head to the rice paddies.
  for(const arc of [[-48.843,-4.199,-17.45,-6.337,-18.712,16.017],
    [-48.843,-4.341,-17.726,-3.164,-22.84,-32.664],
    [-18.712,16.017,-19.975,35.534,18.47,26.981],
    [18.47,26.981,33.494,23.72,32.848,-16.422],
    [32.848,-16.422,31.265,-22.914,43.209,-21.794],
    [-17.681,-9.257,-14.33,-24.842,34.513,-21.471]])
    yield* rut(k,read,r,arc);
}
