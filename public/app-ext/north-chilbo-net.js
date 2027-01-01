import {X,Z,H} from './north-chilbo-clay.js';
import {pad} from './north-chilbo-canvas.js';

// The top tape dips slightly between the cables at the posts.
export const tape=v=>2.239+.058*(v/4.885)**2;
export function net(k,block){
  k.place(X,H,Z,0);
  for(const s of [-1,1]){
    const z=5.281*s;
    k.barrel(0,z,[[.003,.193,0x254566],[.121,.197,0x2c5284],[1.124,.093,0x245098],[2.694,.048]],12);
    k.box(0,.632,z,.331,1.232,.412,0xffffff,pad);
    k.barrel(0,z,[[1.209,.195,0x295087],[1.282,.165,0x204275],[1.321,.077]],10);
    k.barrel(0,z,[[2.672,.067,0xe6e3cd],[2.717,.064]],10);
    for(const y of [1.348,2.273]){
      k.box(0,y,s*5.056,.019,.018,.43,0xf9e8cc);
      k.box(0,y,z,.176,.046,.129,0xeadfc4);
    }
    k.box(0,1.841,s*4.888,.031,.951,.032,0xefefda);
    block(0,-.11,z,.387,.432,2.894);
    // The wide pad and the low foot are separate so the white lines
    // on the ground do not show through the blue canvas.
    k.box(0,.049,z,.364,.094,.462,0x233d5c);
  }
  block(0,.41,0,.067,10.224,1.982);
  for(let j=0;j<6;j++){
    const z=(j-3)*4.885/3,v=(j-2)*4.885/3;
    const band=(top,bottom,color)=>{
      const p=(z,h)=>[0,tape(z)+h,z];
      k.face(p(z,bottom),p(v,bottom),p(v,top),p(z,top),color);
    };
    for(let i=1;i<10;i++){
      const y=-.029-.092*i;
      band(y+.006,y-.006,0x3a3332);
    }
    for(let i=0;i<16;i++){
      const a=z+(i+.464)*(v-z)/16;
      const h=tape(a);
      k.face([0,h-.951,a-.006],[0,h-.951,a+.006],[0,h-.039,a+.006],[0,h-.039,a-.006],0x413938);
    }
    band(.003,-.054,0xfff9ea);
    band(-.944,-.972,0xd0c9be);
  }
}
