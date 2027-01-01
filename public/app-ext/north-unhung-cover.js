import {net,screen,wall,pane} from './north-unhung-paper.js';
import {sides,floor,trim,steel} from './north-unhung-palette.js';
import {rod} from './north-moorings.js';

const rim=0x977f58,flint=0x697672;
// Roofs are paired across the middle drain. Each half stands
// on its own foundation so the long faces follow the hill.
const arc=[[10.432,1.953],[10.206,2.996],[9.744,3.973],[8.673,4.849],
  [7.054,5.592],[4.78,6.17],[2.42,6.54],[0,6.67]];
function* film(k,x,z,tone){
  k.place(0,0,0,0);
  const point=(d,i,u,h=0)=>{
    const [v,y]=arc[i],l=x+d*u;
    return [l,floor(l)+y+h,z+v*d];
  };
  for(const d of sides){
    const roof=(i,u,h)=>point(d,i,u,h);
    const base=(x,y)=>[x,floor(x)+y,z+10.34*d];
    for(let j=0;j<6;j++){
      const u=j*8.104-24.312;
      const a=x+d*u,b=x+d*(u+8.104);
      k.face(base(a,-.381),base(b,-.381),base(b,.512),base(a,.512),0x88887e,wall);
      k.face(base(a,.512),base(b,.512),roof(0,u+8.104),roof(0,u),0x8da39a,screen);
      for(let i=1;i<arc.length;i++){
        const colour=i<3?0x38433d:tone;
        k.face(roof(i-1,u),roof(i-1,u+8.104),roof(i,u+8.104),roof(i,u),colour,net);
      }
    }
    yield;
    for(let j=0;j<=12;j++){
      const u=4.052*j-24.312,w=j===6?.163:.065;
      for(let i=1;i<arc.length;i++){
        k.face(roof(i-1,u-w,.046),roof(i-1,u+w,.046),
          roof(i,u+w,.046),roof(i,u-w,.046),j%6?flint:0xa9aa9c);
      }
      rod(k,base(x+d*u,.375),roof(0,u),.073,steel);
      if(!(j%5))yield;
    }
    for(const j of [0,3])rod(k,roof(j,-24.37,.054),roof(j,24.37,.054),.047,flint);
    const l=x+d*24.312;
    k.place(l,floor(l),z,-d*90);
    k.box(0,1.245,0,20.813,2.938,.098,0xc0ccb6,wall);
    for(const s of sides){
      for(let i=1;i<arc.length;i++){
        const p=(i,b)=>[s*arc[i][0],b?arc[i][1]:1.938,0];
        const a=s<0?i-1:i,b=s<0?i:i-1;
        k.face(p(a,0),p(b,0),p(b,1),p(a,1),0xa7b7aa,screen);
        rod(k,p(i-1,1),p(i,1),.073,trim);
      }
      for(const [j,h]of [[3,4.606],[7,5.572],[9.644,3.928]]){
        k.box(s*j,h/2,.126,.11,h,.112,rim);
      }
      for(const u of [3.915,6.043,8.255]){
        k.box(u*s,1.702,.1,1.935,1.72,.164,0xafd4bd,pane);
      }
    }
    k.box(0,3.374,.076,.091,6.526,.118,steel);
    k.box(0,1.861,.141,4.747,3.813,.184,trim);
    k.box(0,1.743,.262,4.41,3.516,.149,0x517e6a,screen);
    k.box(0,1.765,.368,.12,3.527,.112,0x91aa99);
    k.box(0,3.871,.675,5.122,.183,1.728,0x72887c);
    k.place(0,0,0,0);yield;
  }
}
export function* tunnels(k,block){
  for(const [j,u]of [-68.421,66.71].entries()){
    for(const [i,z]of [26.422,58.413].entries()){
      for(const d of sides){
        const x=u+24.846*d;
        yield* film(k,x,z,j===i?0x404934:0x354337);
      }
      block(u,floor(u)-1.22,z,99.188,20.86,8.911);
    }
  }
}
