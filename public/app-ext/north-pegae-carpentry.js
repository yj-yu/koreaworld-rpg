import {wings} from './north-pegae-lots.js';
import {lodging} from './north-pegae-wings.js';

// Sashes, mullions and seams share the lift's local draw. The shell,
// window lights and contacts live in the existing building batch.
export function* joinery(k){
  const trim={
    block(x,h,z,w,H,d,col){k.box(x,h+H/2,z,w,H,d,col);},
    face([a,b,c,d],col){k.face(a,b,c,d,col);}
  };
  for(const houses of wings)for(const [x,z,a,...data]of houses){
    k.place(x,0,z,a);
    lodging(null,trim,...data);
    yield;
  }
}
