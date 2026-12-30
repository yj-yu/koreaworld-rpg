import {tile,granite,bars,floor,panels,light} from './north-hyoksin-paint.js';
import {radius as r,half,stone,steel,shade,sides} from './north-hyoksin-hall.js';

export function* cladding(k){
  for(let i=0;i<6;i++){
    k.place(0,0,0,i*60);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*half*.5;
      if(i||j===0||j===3){
        k.front(x,2.405,r+.03,half*.5,4.106,0xfffaf7,tile);
        k.front(x,.054,r+.089,half*.5,.724,0xa89797,granite);
      }
      k.front(x,7.797,r+.032,half*.5,4.587,0xfffdfd,tile);
      for(let a=0;a<2;a++){
        const u=x+half*.125*(2*a-1);
        k.front(u,4.956,r+.654,half*.25,1.003,0xfff9fb,tile);
        k.front(u,10.642,r+.95,half*.25,.918,0xfffbfc,tile);
      }
    }
    for(const s of sides){
      const x=s*(half-.722);
      for(let j=0;j<4;j++)k.front(x,1.576+j*2.433,r+.258,1.311,2.427,0xfffefa,tile);
      if(!i){
        k.front(s*5.253,2.344,r+.036,1.587,4.303,0xfffcfb,tile);
        k.box(s*7.759,3.147,r+.113,1.612,.117,.228,shade);
        k.box(s*7.758,.883,r+.091,1.571,.101,.253,stone);
        k.box(s*7.755,2.398,r+.143,1.37,.072,.079,steel);
      }
    }
    yield;
  }
  k.place(0,0,0,0);
}

export function vestibule(k){
  k.box(0,3.313,14.761,3.379,.681,.541,0x646368);
  k.front(0,3.313,15.062,3.265,.596,0xffffff,panels);
  for(const s of sides){
    k.place(4.781*s,0,17.785,s*90);
    k.front(0,2.121,0,6.141,3.262,0xfcf4e9,tile);
    k.front(0,.576,.032,6.161,.944,0xefefeb,granite);
    k.box(0,1.131,.035,6.046,.093,.119,stone);
    k.box(.047,2.296,.087,2.092,1.699,.14,steel);
    k.front(.047,2.296,.177,1.972,1.604,0xf3efe1,bars);
    for(const d of sides){
      k.box(-2.104*d,2.649,.117,.308,.682,.281,stone);
      k.box(-2.104*d,2.648,.277,.239,.504,.054,0xfff0cd,light);
    }
  }
  k.place(0,0,0,0);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*2.407;
    for(let j=0;j<3;j++){
      const z=14.514+2.16*j;
      k.face([x-1.204,.086,z],[x-1.204,.086,z+2.161],[x+1.204,.086,z+2.161],
        [x+1.204,.086,z],0xf7efe5,floor);
    }
  }
}
