import {frame} from './north-kimchaek-kit.js';
import {bicycle} from './north-insam-cycle.js';
import {rod} from './north-moorings.js';
import {height} from './north-kowon-walk.js';

// A single yellow chair beside the noodle house. The bicycle leans
// towards the sill. Keep the ramp and both passageways clear.
export function* stop(k,block){
  const u=-69.389,v=-17.137,h=height(v);
  k.place(0,0,0,0);
  yield* bicycle(frame(k,[u,h,v],180,-.204));
  block(u,h,v-.121,1.824,.547,1.119);
}

export function chair(k,block){
  const u=-70.782,v=-13.943,h=height(v),ochre=0xca8a20,lemon=0xebab2a;
  k.place(u,h,v,23);
  for(const a of [-1,1]){
    const x=.197*a;
    for(const b of [-1,1]){
      const z=.196*b;
      k.box(x,.202,z,.038,.404,.041,ochre);
      k.box(x,.017,z,.04,.034,.043,0x845332);
    }
    k.box(x,.167,0,.023,.034,.39,lemon);
    k.box(0,.208,x,.39,.038,.028,ochre);
    k.box(x,.592,-.196,.038,.424,.046,ochre);
    rod(k,[x,.714,-.197],[.146*a,.818,-.208],.021,lemon);
  }
  k.box(0,.779,-.206,.407,.095,.031,lemon);
  for(let j=-2;j<=2;j++)k.box(.062*j,.591,-.193,.033,.307,.027,ochre);
  k.box(0,.409,.002,.463,.044,.443,lemon);
  k.box(0,.371,.196,.379,.059,.036,ochre);
  block(u,h,v,.458,.443,.846,23);
}
