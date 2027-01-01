import {rings} from './north-arm-poses.js';
import {tiles} from './north-mart-ink.js';
import {foot} from './north-mart-form.js';
import {rod} from './north-moorings.js';

export function* pave(k,{ground,stop}){
  const mark=(x,z)=>[x,ground(x,z)+.031,z];
  // Stop short of the raised sidewalk and leave the service road
  // alone. The tile has no sidewalk east of the last segment.
  for(let j=0;j<65;j++){
    const l=-55.84+111.68*j/65,r=l+111.68/65,z=8.216;
    k.face(mark(l,z),mark(r,z),mark(r,foot-.038),mark(l,foot-.038),
      j%7===1?0xb9afa4:0xc2b7a9,tiles);
    if(j%22===0)yield;
  }
  for(const x of [-11.14,-10.31,10.39,11.203]){
    const z=1.131;
    rings(k,[[x,.017,z,.201,.201],[x,.078,z,.218,.218,0x915440],
      [x,.421,z,.314,.314,0xbb6748],[x,.472,z,.337,.337,0xd68958],
      [x,.486,z,.298,.298,0xe5a479],[x,.439,z,.295,.295,0x52332b]],10);
    stop(x,z,.589,.577,.016,1.126);
    rod(k,[x,.403,z],[x,1.074,z],.034,0x654739);
    const h=x<0 ? .923 : 1.048;
    for(let i=0;i<7;i++){
      const a=i*2.4,r=.216*(i/7),u=x+r*Math.cos(a),v=z+r*Math.sin(a);
      const y=h-i*.036,d=i%2 ? .141 : .197;
      rings(k,[[u,y-.219,v,.081,.086],[u,y-.096,v,d,d,0x345737],
        [u,y+.064,v,d*.8,d*.93,i%2?0x607739:0x708746],
        [u,y+.157,v,.059,.073,0x81964a]],5);
    }
    yield;
  }
}
