// The punched openings share the worker window positions. Frames
// are cut out of the print so lit and unlit flats can sit together.
import {sides,step} from './north-onjong-plots.js';
import {hall,light,double,lamp,pine} from './north-onjong-paint.js';

const chalk=0xfff9e7,cove=0xe7d7bc,umber=0x785945;

function landing(k,x,z){
  for(const i of [1,2])k.front(x,i*step+1.247,z+.519,1.704,2.083,chalk,hall);
  for(const t of sides){
    k.box(x+t*1.46,4.18,z+.481,.323,8.673,.214,chalk);
    k.box(x+t*2.513,4.15,z+.452,.252,8.609,.237,chalk);
    k.box(x+t*1.778,2.36,z+.906,.146,.187,1.044,umber);
  }
  k.box(x,2.643,z+1.233,4.79,.097,2.918,0xb55349);
  k.box(x,2.35,z+2.32,4.667,.108,.214,cove);
  for(const s of sides){
    const u=x+s*.471;
    k.box(u,1.061,z+.546,.934,2.131,.142,umber);
    k.front(u,.386,z+.628,.746,.573,0xc3926b,pine);
    k.front(u,1.352,z+.637,.718,1.093,0x40535b);
    k.front(u,1.352,z+.652,.749,1.122,0xe6ba87,hall);
    k.box(x+s*.134,.967,z+.685,.037,.262,.085,0xf5d67a);
    k.box(x+s*1.008,1.045,z+.548,.149,2.205,.224,chalk);
  }
  k.box(x,2.188,z+.543,2.222,.126,.254,chalk);
  k.front(x,1.96,z+.645,1.721,.103,0xb88a64);
  k.box(x,2.303,z+1.747,.37,.148,.208,0xffdaa0,lamp);
}

function gallery(k,x,u,z,s,i){
  const y=i*step;
  k.front(x,y+1.497,z+.099,1.993,1.581,0xffffff,light);
  k.box(x,y+.722,z+.102,2.093,.107,.292,cove);
  k.front(u,y+1.301,z+.112,2.784,2.002,0xffffff,double);
  k.box(u,y+.075,z+.447,3.167,.181,1.367,chalk);
  k.box(u,y+1.037,z+1.157,3.146,.095,.183,chalk);
  k.box(u,y+.551,z+1.06,3.08,.889,.104,i?cove:0xdd9a81);
  k.box(u-s*1.473,y+.546,z+.56,.119,.911,1.07,i?cove:0xda8f73);
  k.box(u-s*1.47,y+1.021,z+.56,.153,.087,1.123,chalk);
  k.front(u,y+.564,z+1.17,2.763,.57,i?0xf6e5cb:0xe6ac88);
}

export function* joinery(k,{x,w,z},s){
  landing(k,x,z);
  for(const t of sides){
    const u=x+t*w*.716;
    k.box(u+t*1.526,4.122,z+.535,.176,8.387,1.171,chalk);
    k.box(u,8.369,z+.497,3.186,.135,1.338,cove);
    for(let i=0;i<3;i++)gallery(k,x+t*w*.409,u,z,t,i);
    yield;
  }
  const n=w>11?4:3;
  for(let i=0;i<3;i++){
    const y=i*step+1.455;
    for(let j=0;j<n;j++)for(const t of sides){
      const u=x+t*w*(j+.58)/n;
      k.front(u,y,-z-.108,-1.937,1.577,0xffffff,light);
    }
    for(const t of sides){
      const edge=x+s*(w+.101),v=3.982*t;
      k.face([edge,y-.819,v+s*.825],[edge,y-.819,v-s*.825],
        [edge,y+.774,v-s*.825],[edge,y+.774,v+s*.825],chalk,light);
    }
  }
}
