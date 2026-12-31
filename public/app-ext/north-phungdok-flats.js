import {panes,stone} from './north-phungdok-paint.js';

const white=0xf6f4e9;
function rail(k,x,h,z,w,closed){
  k.box(x,h+.235,z,w,.47,.14,white);
  if(closed){
    k.front(x,h+.565,z+.054,w,.83,white);
    return;
  }
  for(const y of [.675,.869])k.box(x,h+y,z,w,.048,.074,0x524d47);
  for(const a of [-1,0,1])k.front(x+a*(w/2-.14),h+.674,z+.044,.061,.436,0x514943);
}
// The alternating ochre and grey blocks share a setback. The stair
// well has its own half landings, with a canopy over the ground door.
export function* storeys(k,[x,z,t,b],block){
  k.place(x,b,z,0);
  const ochre=t===4;
  const panel=ochre?0xd3a05a:0xb9784d;
  k.box(0,-.64,0,26.94,1.306,9.86,0x93928c);
  k.front(0,-.495,4.954,26.93,1.065,0xffffff,stone);
  k.box(0,4.591,0,26.82,9.226,9.71,ochre?0xece6d6:0xa39f98);
  k.box(0,9.262,.3,27.22,.192,10.5,white);
  k.box(0,9.387,-.18,26.64,.135,9.68,0x807f7b);
  k.box(0,9.769,-1.792,4.21,.776,3.18,0xdcd9cc);
  k.box(0,10.2,-1.792,4.5,.143,3.44,0x9b9790);
  k.box(0,4.84,5.22,3,9.655,.682,white);
  k.front(0,1.245,5.581,1.89,2.51,0x48382a);
  k.box(0,2.53,6.019,2.79,.155,1.418,white);
  for(const d of [-1,1]){
    k.front(.479*d,1.536,5.62,.744,1.59,0xedf5e9,panes[1]);
    k.box(.126*d,1.17,5.675,.048,.506,.111,0xb69b56);
  }
  for(let i=0;i<2;i++)k.front(0,4.056+i*3.068,5.597,1.68,1.86,0xffffff,panes[i+1]);
  block(x,b-1.23,z,26.82,9.71,10.67);
  block(x,b-.13,z+5.224,3,.754,9.79);
  yield;
  for(const d of [-1,1]){
    k.place(x,b,z,-d*90);
    for(let i=0;i<3;i++)for(const a of [-1,1]){
      k.front(a*2.7,1.581+i*3.068,13.44,1.696,1.59,white);
      k.front(a*2.7,1.581+i*3.068,13.47,1.503,1.423,0xffffff,panes[i]);
    }
    k.place(x,b,z,0);
    for(const u of [2.038,6.612,10.561,13.22]){
      k.box(d*u,4.662,5.585,.219,9.452,1.56,white);
    }
    const tower=ochre?4.316:8.583;
    k.box(d*tower,7.714,5.657,ochre?4.51:4.05,3.658,1.661,panel);
    for(let i=0;i<3;i++){
      const h=i*3.064;
      k.box(7.56*d,h+.033,5.611,11.46,.152,1.64,white);
      for(const [a,w]of [[4.316,4.4],[8.583,3.78],[11.88,2.44]]){
        const spot=a===tower&&i===2;
        if(!spot)rail(k,d*a,h+.109,6.229,w,ochre&&a!==11.88&&i!==1);
        const j=(i+Math.floor(a)+(d<0?1:0))%3;
        const f=spot?6.507:4.88;
        k.front(a*d,h+1.538,f,1.73,1.926,white);
        k.front(a*d,h+1.538,f+.033,1.566,1.755,0xffffff,panes[j]);
      }
      yield;
    }
    block(x+d*7.57,b-.12,z+5.59,11.55,1.546,9.55);
  }
  k.box(0,9.281,5.488,27.5,.205,2.256,white);
  k.place(x,b,z,180);
  for(let i=0;i<3;i++)for(let j=0;j<8;j++){
    k.front((j-3.5)*3.16,i*3.064+1.572,4.884,1.642,1.69,white);
    k.front((j-3.5)*3.16,i*3.064+1.572,4.915,1.457,1.538,0xffffff,panes[(i+j)%3]);
  }
}
