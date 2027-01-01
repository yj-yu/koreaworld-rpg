// The outside of the drying bed faces a narrow strip of grass.
// A few real stems lean out of the denser patches towards the road.
import {source} from './north-kimchaek-kit.js';

const {cos,sin,round,atan2,hypot,PI}=Math;
const white=0xfffbef,pink=0xee71a7,colours=[white,pink,0xc73176,0xffbcda,0xd64d89];

export function* sprays(data){
  const next=source(12570);
  function dot(u,v,c){
    const k=4*(u+(127-v)*256);
    data[k]=c>>16;data[k+1]=c>>8;data[k+2]=c;data[k+3]=255;
  }
  for(let j=21;j<128;j++)data.fill(0,(256*(127-j)+164)*4,256*(128-j)*4);
  function flower(x,y,r,col){
    const end=Math.ceil(r),p=next();
    for(let a=-end;a<=end;a++)for(let b=-end;b<=end;b++){
      const t=hypot(a,b)/r,g=atan2(a,b)+p;
      if(t>.834-.136*cos(g*8)-.043*cos(16*g))continue;
      const c=t<.123?0x8e4823:t<.262?0xffd05f:t<.375&&cos(g*8)>.33?0xe16f95:col;
      dot(x+a,y+b,c);
    }
  }
  // Two flowers with wavy tips for the freestanding heads.
  flower(183,39,16,white);
  flower(228,39,16,pink);
  yield;
  const tops=[];
  for(let j=0;j<59;j++){
    const x=5+next()*72,h=32+next()*25,s=next()*4-2;
    for(let t=0;t<h;t++){
      const u=169+round(x+s*t*t/1800),v=121-t;
      const c=next()>.69?0x77853a:0x486030;
      dot(u,v,c);
      if(t%3===0){
        const d=2+round(next()*2),f=next()<.5?-1:1;
        for(let i=1;i<=d;i++)dot(u+i*f,v-i,c);
      }
      if(t+1>=h&&next()<.7)tops.push([u,v,colours[j%5]]);
    }
    if(j===28)yield;
  }
  for(const [u,v,c]of tops)flower(u,v,2.67+next()*1.52,c);
}

function stem(k,x,y,z,n){
  const turn=cos(n*5.1),a=sin(n*5.1),u=x+.104*turn,v=z+.098*a;
  const h=y+.715+.138*sin(n*1.891);
  for(let i=0;i<2;i++){
    const e=i?.004:0,f=i?0:.004;
    k.face([x-e,y-.035,z-f],[x+e,y-.035,z+f],[u+e,h,v+f],[u-e,h,v-f],0x56652e);
  }
  for(const t of [.39,.51,.61]){
    const c=x+(u-x)*t,b=z+(v-z)*t,m=y+(h-y)*t,q=t===.51?-1:1;
    k.face([c,m,b],[c+.048*q,m+.04,b+.029],[c+turn*.117*q,m+.073,b+a*.106*q],null,0x668636);
  }
  // Flower leaning out towards the verge, yellow disc at the centre.
  const r=.057+.012*cos(n),tilt=.45+.21*sin(n),p=(i,j)=>[
    u+r*(i*turn-j*a),h+r*(i*tilt+j*.364),v+r*(i*a+j*turn)];
  const ink=n%3?[420,22,72,34]:[330,22,72,34];
  k.face(p(-1,1),p(1,1),p(1,-1),p(-1,-1),n%3===2?0xecabc2:white,ink);
}

export function* border(k,ground){
  const next=source(3892);
  let t=0;
  for(const [u,v,n]of [[7.778,-8.297,5],[7.784,-.168,4],[7.756,4.986,5],[-6.424,-4.449,3]]){
    for(let i=0;i<n;i++){
      const x=u+next()*.189,z=v+.528*i,y=ground(x,z)-.057;
      const h=y+.49+.201*next();
      for(let j=0;j<2;j++){
        const a=.923+j*1.48+next()*.524,s=.432*sin(a),c=.432*cos(a);
        k.face([x-c,y,z-s],[x+c,y,z+s],[x+c+.047,h,z+s],[x-c+.047,h,z-s],white,[336,58,168,65]);
      }
      stem(k,x+.082,y,z,++t);
      if(i%2===0)stem(k,x-.113,y,z+.165,++t);
    }
    yield;
  }
}
