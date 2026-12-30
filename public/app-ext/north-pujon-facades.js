// These shallow layers share the same plot coordinates as the
// permanent walls, windows, overhangs and flues in the terrain worker.
import {plank,siding,shingle,stone} from './north-pujon-paint.js';
import {plots} from './north-pujon-plots.js';
import {side} from './north-pujon-track.js';
import {rod} from './north-moorings.js';

const trim=0xf8f2e3,peg=0x523927;
function sheets(k,x,a,b,low,peak,across,tint){
  const at=(u,v)=>{
    const y=peak+(low-peak)*Math.abs(u)/a+.054;
    return across?[x+v,y,-u]:[x+u,y,v];
  };
  const w=a+.45,d=b+.594;
  for(const s of side){
    k.face(at(w*s,-d),at(w*s,d),at(0,d),at(0,-d),tint,shingle);
    if(across)continue;
    for(let j=0;j<3;j++){
      const v=s*d*(j+1)/3;
      rod(k,at(w,v),at(0,v),.043,0x544b42);
      rod(k,at(-w,v),at(0,v),.043,0x544b42);
    }
  }
}

// A few paired curtains behind the white window bars. Leave the
// glass itself with the worker for reflection and night lighting.
function curtains(k,centre,id){
  const hues=[0xbac9c4,0xe8e3c9,0xc7c0ad,0xcbb1a0];
  for(let i=-1;i<=1;i++){
    if((id+i)%3===1)continue;
    const x=centre+3.313*i;
    const p=(s,u,y,z=0)=>[x+s*(.853-u),.849+y,4.541+z];
    for(const s of side){
      const d=.18+.051*((id+2*i+s)%5);
      const tint=hues[(id+i*2+s)%4];
      k.face(p(s,0,0),p(s,d*.811,0),p(s,d*.41,.463),p(s,0,.487),tint,null,.79);
      k.face(p(s,0,.487),p(s,d*.41,.463),p(s,d,1.612),p(s,0,1.612),tint,null,.69);
      k.face(p(s,.047,.012,.007),p(s,d*.485,.019,.007),p(s,.097,.399,.007),null,0x989c89);
    }
  }
}

function house(k,q){
  const x=-2.107*q.side,d=4.432;
  const wood=[0xb0794c,0x8d573f,0xa16b4d,0x844f37][q.id%4];
  const tint=[0xfff9ed,0xdbdadd,0xf7a098,0xdedfe3,0xd3e3f4,0xf3f7ff,0xf59386][q.id%7];
  sheets(k,x,5.358,4.395,3.164,7.282,false,tint);
  sheets(k,5.295*q.side,4.267,2.129,2.742,3.771,true,tint);
  for(const s of side){
    k.front(x,1.659,s*d,10.714,2.868,wood,siding,.72);
    k.front(0,-.056,s*4.545,15.003,.512,0xeae0d4,stone);
    k.face([x-5.36,3.093,s*d],[x+5.36,3.093,s*d],[x,7.238,s*d],null,wood,siding,.92);
    const u=x+5.397*s;
    k.face([u,.228,d],[u,.228,-d],[u,3.102,-d],[u,3.102,d],wood,siding,.78);
    for(const t of side){
      const a=x+5.247*s;
      k.box(a,1.653,4.401*t,.112,2.972,.214,0x673c2c);
    }
  }
  for(let i=-1;i<=1;i++)k.box(x+3.313*i,.736,4.539,2.023,.088,.225,trim);
  curtains(k,x,q.id);
  const u=q.side*5.295;
  k.box(u,2.485,4.559,1.786,.177,.841,peg);
  k.box(u,.893,4.506,1.132,1.121,.06,0x978978,plank);
  k.box(u+.498,1.231,4.56,.071,.163,.091,0xefd497);
}
export function* facades(k,y){
  for(const q of plots){
    k.place(q.u,q.y-y,q.v,0);
    if(q.shed){
      sheets(k,0,4.412,7.524,3.271,5.637,true,q.id===667?0xfff6d8:0xeee5c6);
      for(const s of side){
        k.front(0,1.726,4.473*s,14.971,2.527,0xe8e3d8,plank,.75);
        k.front(0,.107,4.566*s,15.055,.694,0xe1d7c3,stone);
      }
    }else house(k,q);
    yield;
  }
  k.place(0,0,0,0);
}
