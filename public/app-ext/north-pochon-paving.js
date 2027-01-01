// A narrow bed of gravel, a broken kerb and an apron cut to the DEM.
// Separate each quad along the rendered diagonal on uneven ground.
import {dirt,clay,granite} from './north-pochon-print.js';
import {source} from './north-kimchaek-kit.js';
export function* paving(k,ground){
  const rng=source(3440);
  function slab(x,z,w,d,h,col,art){
    const at=(u,v)=>[u,ground(u,v)+h,v];
    const a=at(x,z+d),b=at(x+w,z+d),c=at(x+w,z),e=at(x,z);
    k.face(a,b,c,null,col,art);
    const [u,v,p,q]=art;
    k.face(c,e,a,null,col,[u+p,v+q,-p,-q]);
  }
  for(let i=0;i<42;i++){
    const u=-23+i*.891;
    slab(u,6.51,.891,1.094,.035,0xa39a8d,dirt);
    k.box(u+.444,ground(u+.444,7.61)+.012,7.61,.882,.173,.199,
      i%3?0xc9bfa9:0xd8c9b0,granite);
    for(let j=0;j<3;j++){
      const step=7.69+j*1.425;
      slab(u,step,.891,1.425,.056,0xccb297,clay);
      if(j===2&&u> -19.52&&u< -4.6)slab(u,step+1.425,.891,2.147,.056,0xb5a27b,dirt);
    }
    if(i%4===3){
      const y=ground(u,7.34)+.056;
      k.box(u,y,7.34,.549,.044,.267,0x544738);
      for(let j=-2;j<=2;j++)k.box(u+j*.094,y+.031,7.34,.032,.027,.264,0x90785c);
    }
    if(i%5===0)yield;
  }
  for(let i=0;i<44;i++){
    const x=-22+rng()*36,z=6.591+rng()*.572;
    k.box(x,ground(x,z)+.042,z,.016+.057*rng(),.034,.048,i%3?0x847968:0xd0b396);
  }
}
