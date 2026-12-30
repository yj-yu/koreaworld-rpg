// The canopy has a folded edge over two tiled piers. The woven
// screen and handles stay behind the steps, between the potted shrubs.
import { run, level, lobby, shaft, shaftWidth, posts, canopy } from './north-huichon-form.js';
import { mirror, cooler, stone, shade, screen, plaster } from './north-huichon-paint.js';

const ivory=0xe9e8df,warm=0xdedcd0,metal=0xa1a9a9,bronze=0xa0875e;
const dark=0x685549,shadow=0x433931,blue=0x455a64,white=0xffffff;

function vestibule({box,front,face}){
  const x=lobby;
  front(shaft,11.101,1.397,shaftWidth-.023,18.77,white,mirror);
  for(const i of [-1,1])box(shaft+i*2.116,10.65,1.38,.044,19.666,.08,blue);
  const edge=canopy+.406;
  for(let i=0;i<9;i++){
    const u=x+(i-4)*1.4;
    box(u,edge,5.104,1.393,.777,.104,i%2?0xc9ced0:0xc2cace);
    front(u-.681,edge,5.164,.016,.694,0x545961);
    for(const z of [1.12,2.69,4.281]){
      box(u,canopy-.025,z,1.386,.052,1.564,i%2?ivory:warm);
    }
  }
  box(x,canopy+1.223,5.088,12.784,1.074,.229,0xe2e6e6);
  box(x,canopy+1.794,5.104,12.819,.083,.284,white);
  for(let j=0;j<13;j++){
    const u=x+(j-6)*.88,t=canopy+1.225;
    face([u-.38,t,5.218],[u,t-.366,5.218],[u+.38,t,5.218],[u,t+.366,5.218],0xf2f2ee);
    face([u-.297,t,5.235],[u,t-.288,5.235],[u+.297,t,5.235],[u,t+.288,5.235],0xd9dbda);
    box(u,t,5.25,.18,.185,.043,0xf4f2e9);
  }
  for(const p of posts){
    box(p,3.401,3.784,.384,3.831,.389,0xf1f0eb,stone);
    box(p,1.6,3.784,.464,.42,.451,metal);
    for(let i=0;i<3;i++)box(p,5.171-i*.059,3.784,.614-i*.08,.059,.582-i*.063,ivory);
    box(p,4.621,1.594,.91,.047,.411,ivory);
  }
  box(x,4.766,1.21,3.367,.581,.121,dark);
  for(const d of [-1,1])box(x,4.766+d*.237,1.287,3.314,.02,.025,bronze);
  for(let j=0;j<7;j++){
    const u=x+(j-3)*.381;
    face([u-.127,4.77,1.31],[u,4.643,1.31],[u+.127,4.77,1.31],[u,4.897,1.31],0xb89460);
    front(u,4.77,1.343,.074,.074,dark);
  }
  for(const side of [-1,1]){
    const u=x+side*.567;
    front(u,2.788,.511,1.114,2.721,white,screen);
    for(const i of [1,-1])box(u+i*.528,2.815,.581,.066,2.822,.1,shadow);
    box(u,1.572,.593,1.018,.209,.116,metal);
    box(u,4.221,.583,1.069,.11,.098,bronze);
    for(const t of [2.366,2.867])box(x+side*.153,t,.649,.046,.049,.218,bronze);
    box(x+side*.153,2.617,.757,.042,.578,.049,0xc19e63);
    for(const shift of [1.708,2.883]){
      const q=x+shift*side;
      front(q,2.786,.531,1.058,2.534,0x4f5554,shade);
      front(q,3.965,.544,1.06,.079,shadow);
      front(q,2.781,.566,.054,2.61,dark);
    }
  }
}

export function* detail(kit){
  const {box,front}=kit;
  vestibule(kit);
  yield;
  for(let j=0;j<run.length;j++){
    const [left,v,pitch,count]=run[j];
    for(let i=0;i<count;i++){
      const u=left+(i+.5)*pitch;
      if(j||Math.abs(u-lobby)>4.53){
        if(i%4!==2)front(u,3.39,v+.317,2.185,2.534,i%2?0xe6e6d9:0xc4c4c8,shade);
        box(u,2.002,v+.219,2.586,.083,.283,ivory);
        front(u,1.294,v+.102,2.823,1.179,0xdfdacd,plaster);
      }
      for(let n=0;n<3;n++){
        const t=level(n),x=u-1.113;
        // Mount the compressor on two brackets in the balcony recess.
        if((11*i+7*n+j)%4!==2){
          box(x,t+.975,v+.512,.796,.602,.376,warm);
          front(x,t+.997,v+.712,.752,.528,white,cooler);
          for(const k of [-1,1])box(x+k*.29,t+.655,v+.417,.063,.074,.594,metal);
          box(x-.248,t+1.462,v+.241,.064,.492,.069,warm);
        }
        for(const k of [-1,1])front(u+k*.468,t+.721,v+1.437,.026,.538,metal);
        if((i+2*n+j)%8===2)box(u+.668,t+1.5,v+.313,.043,.315,.058,bronze);
      }
    }
    yield;
  }
}
