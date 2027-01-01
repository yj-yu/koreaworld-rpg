// Street-facing joinery. The upper panes sit behind the sliding rails.
// Each lower leaf has a short stile and a recessed field of dark boards.
import {boards,lime,rock} from './north-pochon-print.js';

const sill=0x392e2a,rail=0x4b382d,pine=0x644932;
export function panels(k,x,z,width,pairs,light=false){
  const b=light?0x886044:sill,d=width/(pairs*2);
  k.box(x,1.074,z+.021,width+.13,2.171,.116,b,boards);
  for(let i=0;i<pairs*2;i++){
    const u=x+(i+.5-pairs)*d,t=z+.093+(i%2)*.038;
    k.front(u,.539,t,d-.065,.898,light?0xb2855d:i%2?0x74563b:pine,boards,.685);
    k.front(u,1.517,t,d-.052,.954,i%3?0xe1ebea:0xd1dcde,lime,.883);
    for(const j of [-1,1]){
      k.box(u+j*(d/2-.019),1.046,t+.012,.044,2.108,.039,b);
      k.front(u+j*d*.227,.535,t+.004,.013,.784,b);
    }
    for(const [v,h] of [[.112,.096],[1.003,.1],[1.56,.032],[2.042,.079]])
      k.box(u,v,t+.026,d-.065,h,.042,b);
    k.box(u,1.522,t+.031,.037,.974,.047,b);
    if(!light){
      const edge=u+(i%2?-.397:.397)*d;
      k.box(edge,.971,t+.056,.035,.12,.021,0x967959);
      k.front(edge,.971,t+.07,.022,.086,sill);
    }
  }
  k.box(x,.034,z+.136,width+.28,.086,.337,rail);
  k.box(x,2.16,z+.119,width+.22,.156,.224,b);
}
export function wall(k,w,d,h,pale){
  const b=pale?0x955f3b:rail;
  // Embed the rough fieldstone foundation into the rising ground.
  k.box(0,-.912,0,w+.064,1.801,d+.061,0xb5a58d,rock);
  k.box(0,-.106,0,w+.176,.245,d+.144,0xc2b496);
  k.box(0,h*.5,0,w,h,d,0xf4ebcf,lime,.79);
  k.box(0,h-.065,0,w+.148,.155,d+.141,b);
  for(const s of [-1,1]){
    k.box(0,.127,s*(d*.5+.034),w+.072,.115,.097,b);
    k.box(s*(w*.5+.027),.126,0,.107,.114,d+.07,b);
    for(const side of [-1,1]){
      k.box(w*.5*s,h*.5,d*.5*side,.166,h+.048,.166,b,boards);
    }
  }
}
