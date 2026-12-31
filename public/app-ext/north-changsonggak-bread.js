import {rings} from './north-arm-poses.js';

const glaze=0xe79939,crust=0xd98732,wheat=0xfaca70;
export function roll(k,x,h,z,small){
  const u=small?.065:.083;
  rings(k,[[x,h,z,u*.86,.038],[x,h+.017,z,u,.045,crust],
    [x,h+.041,z,u*.917,.042,glaze],[x,h+.059,z,u*.789,.034,wheat],
    [x,h+.069,z,u*.62,.023,glaze]],8);
  for(const d of [-.031,.001,.033]){
    const l=x+d,y=h+.07;
    k.face([l-.012,y-.006,z+.029],[l-.004,y-.005,z+.029],
      [l+.019,y+.002,z-.018],[l+.011,y+.002,z-.018],0xffe2a7);
  }
}
export function pan(k,w,d){
  const c=0xd9dcdb;
  k.box(0,.007,0,w,.014,d,c);
  for(const s of [-1,1]){
    k.box(0,.023,d*.5*s,w,.036,.011,c);
    k.box(w*.5*s,.023,0,.011,.037,d,c);
  }
}
export function tray(k){
  pan(k,.455,.32);
  for(const s of [-1,1]){
    for(const z of [-.118,.079])k.box(.233*s,.036,z,.029,.061,.012,0xd8dbd7);
    k.box(.244*s,.059,-.02,.019,.019,.211,0x9fa9a7);
  }
  for(let i=0;i<3;i++)for(const x of [-.095,.095])roll(k,x,.014,.097*(i-1),false);
}
