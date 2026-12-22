// An open oval frame, not a solid slab. The helipad and the narrow steel
// ribs each have a top. A downward ray between two ribs reaches the roof.
import { landing } from './boramae-roofs.mjs';

const steel=0xb9beb9,cap=0xe3e1d5,shadow=0x546069,light=0xf1dfac;

function beam(k,a,b,y,h,width,paint){
  const side=k.strip(a,b),l=side.length,d=width/2;
  side.extrusion(0,l,y,h,-d,d,paint,cap,shadow);
  side.surface(l,0,y,h,-d,shadow);
  k.volume([[0,-d],[l,-d],[l,d],[0,d]].map(([s,t])=>{
    const [x,,z]=side.p(s,0,t);
    return [x,z];
  }),y,h);
}

export function oval(k){
  const {landing:[x,z],roof:y,h}=k.site;
  const at=i=>{
    const t=Math.PI*i/24;
    return [x+22.44*Math.cos(t),z+16.61*Math.sin(t)];
  };
  landing(k,15.21,15.21,0x729384);
  const top=h-.46;
  for(let i=0;i<48;i++){
    const a=at(i),b=at(i+1);
    beam(k,a,b,top-.96,top,.96,steel);
    if(i%4===0){
      const [u,v]=a;
      k.box([u-.26,u+.26,v-.26,v+.26],y,top-.91,shadow,steel);
      const s=k.strip(a,b);
      s.surface(.08,.64,top-.44,top-.18,.516,light);
    }
  }
  // Pairs of parallel beams on each side of the central landing. Leave
  // all four corner spans clear and show their supporting diagonals.
  for(const sign of [-1,1]){
    for(const n of [-3,-2,-1,0,1,2,3]){
      const i=sign>0?n:24-n;
      beam(k,[x+sign*7.56,z+n*2.07],at(i),top-.83,top-.19,.51,steel);
    }
    for(const n of [-2,-1,0,1,2]){
      const i=sign>0?12-n:36+n;
      beam(k,[x+n*3.02,z+sign*7.56],at(i),top-.86,top-.19,.54,steel);
    }
    for(const v of [-1,1]){
      const a=[x+sign*7.43,z+v*7.43];
      beam(k,a,at(sign>0?v*5:24-v*5),top-.91,top-.27,.48,shadow);
    }
  }
}
