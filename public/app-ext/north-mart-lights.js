import {door,beams,pillars} from './north-mart-form.js';
import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {lamp,bounce,tiles,panel,reflection} from './north-mart-ink.js';

const white=0xf9fcf7;
export function* lights(k,{stop}){
  const {box,face}=k;
  const frontFrame=0xaeb7b5;
  for(const s of [-1,1]){
    const u=door+s*2.429;
    box(u,3.059,.553,1.669,.198,.143,frontFrame);
    box(u,1.518,.537,1.665,2.991,.113,0x465557,reflection);
    box(u,1.494,.547,.072,2.963,.181,frontFrame);
    box(u,.551,.553,1.684,1.038,.193,0x56646e);
    for(const d of [-1,1]){
      box(u+d*.804,1.537,.543,.101,3.03,.208,white);
    }
    stop(u,.546,1.664,.239,0,3.19);
    stop(door+s*1.776,-.239,1.443,.112,0,2.799,-s*76);
    box(door+s*1.577,2.017,.519,.114,2.032,.173,white);
    const g=frame(k,[door+s*1.605,.04,.45],-s*76);
    g.box(.711*s,.397,0,1.426,.783,.086,0x465763);
    g.box(.711*s,1.755,0,1.414,1.995,.053,white,reflection);
    for(const x of [0,1.414])g.box(x*s,1.374,0,.091,2.75,.106,frontFrame);
    for(const y of [.085,.767,2.723])g.box(.719*s,y,0,1.418,.089,.106,frontFrame);
    g.box(1.292*s,1.15,.101,.032,.414,.046,white);
  }
  box(door,2.87,.543,3.16,.627,.186,0x364450);
  box(door,2.532,.546,3.318,.11,.194,frontFrame);
  yield;
  face([-16,4.318,.06],[-16,4.318,-23.99],[16,4.318,-23.99],[16,4.318,.06],white,bounce);
  for(let i=-4;i<4;i++)for(let j=0;j<6;j++){
    const x=4*i,z=-4*j;
    face([x,.018,z],[x+4,.018,z],[x+4,.018,z-4],[x,.018,z-4],0xd1d7ce,tiles);
  }
  for(const [i,z] of beams.entries()){
    for(const u of [-14,-9,-4,1,6,11,15]){
      for(const s of [-1,1]){
        box(u+.443*s,3.872,z,.019,.401,.02,0x858781);
      }
      box(u,3.667,z,1.392,.112,.303,0x8e9e9f);
      for(const s of [-1,1])box(u,3.59,z+.066*s,1.256,.069,.085,white,lamp);
      if(i<2)box(u,4.231,z-3.45,.061,.076,7.029,0xc7ccc6);
    }
    for(const x of pillars){
      box(x,1.079,z,.564,.071,.564,0xa3c8c1);
      if(i!==1)continue;
      const art=panel[(x+12)/8];
      box(x,2.967,z+.344,1.632,.487,.106,white,art);
    }
    for(let j=0;j<8;j++){
      const p=t=>[-16+4*t,3.88-.318*Math.sin(Math.PI*t/8),z+.9];
      rod(k,p(j),p(j+1),.016,0x3d4043);
    }
    yield;
  }
}
