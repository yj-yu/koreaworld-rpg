import {rod} from './north-moorings.js';

const {PI,sin,cos}=Math;
const sides=[-1,1],metal=0x608387,rail=0x237379,black=0x283239;
const rubber=0x24272c,hoop=0xa2a29d,rope=0xb49c64;

export const radius=.302,axle=.433;
function wheel(k,s){
  const p=(i,r,d)=>{
    const t=i*PI/11;
    return [r*cos(t),r*sin(t),s*d];
  };
  const steps=[[.24,-.026],[.276,-.029],[radius,-.014],[radius,.014],
    [.276,.029],[.24,.026],[.24,-.026]];
  for(let i=0;i<22;i++){
    for(let j=1;j<steps.length;j++){
      const a=steps[j-1],b=steps[j];
      k.face(p(i,...a),p(i+1,...a),p(i+1,...b),p(i,...b),j===6?hoop:rubber);
    }
    if(i%2===0)rod(k,p(i-1,.031,.026),p(i,.245,.003),.0055,hoop);
  }
  k.box(0,0,0,.091,.091,.109,metal);
}

export function* barrow(k,part){
  part('carry');
  k.box(0,.302,0,.069,.07,axle*2,black);
  for(const s of sides){
    rod(k,[-.77,.932,s*.274],[.12,.348,s*.293],.028,rail);
    rod(k,[0,.308,s*.3],[.439,.393,s*.293],.023,metal);
    k.box(-.748,.921,s*.274,.221,.05,.048,black);
  }
  k.box(.038,.408,0,1.053,.071,.725,0x497a7b);
  for(const s of sides){
    for(const t of sides)k.box(.038+s*.487,.567,.347*t,.042,.318,.046,metal);
    for(const h of [.504,.664]){
      k.box(.038,h,s*.347,1,.114,.022,rail);
      k.box(.038+s*.48,h,0,.03,.112,.663,metal);
    }
  }
  for(let j=0;j<6;j++){
    const x=.189-.311*(j%2),z=-.207+Math.floor(j/2)*.205;
    const r=j%2?.141:.122,col=j%3?0xdc7a3c:0x89877b;
    k.barrel(x,z,[[.494,r*.62,col],[.641,r,col],[.757,.126,col],
      [.809,r*.404,rope],[.837,.043]],8);
  }
  for(const s of sides){
    const a=s*.256;
    rod(k,[a,.552,-.359],[a,.84,-.117],.013,rope);
    rod(k,[a,.84,-.117],[a,.845,.138],.012,rope);
    rod(k,[a,.845,.138],[a,.552,.359],.013,rope);
  }
  yield;
  for(const s of sides){
    part('wheel'+s);
    wheel(k,s);yield;
  }
}
