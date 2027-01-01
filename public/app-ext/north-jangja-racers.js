import {rings} from './north-arm-poses.js';
import {knit} from './north-jangja-knit.js';
import {quilt,sleeve} from './north-jangja-coats.js';
import {boot} from './north-jangja-boot.js';

const gray=0x474a57,navy=0x232d44,cream=0xe6decb;
const kit=[
  [0x973237,0xc69762,cream,0x353348,0x1a293c],
  [0x28466a,0x84a0ae,0xc6d5d6,navy,0x288aca],
  [0x657071,0x283b4a,0xdea64f,0x252835,0x3b3945],
  [0xbc7a84,0x6e3b46,cream,0x353443,0xf38baa],
  [0x2a3846,0x2d6872,0x98b8ba,gray,0x20212b],
  [0x90a4be,0xefe8d8,0x37436d,0x303038,0x2266b2]
];

export function* dress(k,add,i){
  const [dye,panel,trim,denim,color]=kit[i];
  add('coat');
  quilt(k,dye,panel,trim);
  yield;
  add('head');
  knit(k,i,panel,i%2?dye:trim);
  yield;
  for(const s of [-1,1]){
    yield* sleeve(k,add,s,dye,panel,trim);
    add('leg'+s);
    rings(k,[[0,-.49,0,.038,.051],[0,-.438,0,.081,.085,denim],
      [0,-.355,0,.083,.093,denim],[0,-.273,0,.093,.106,denim],
      [0,-.155,0,.094,.118,denim],[0,-.069,0,.096,.101,denim],
      [0,.034,0,.063,.059,denim]],8);
    add('calf'+s);
    rings(k,[[0,-.409,0,.064,.066],[0,-.369,0,.074,.074,navy],
      [0,-.306,0,.072,.071,denim],[0,-.214,0,.083,.084,denim],
      [0,-.078,0,.085,.087,denim],[0,-.036,0,.086,.081,denim],
      [0,.043,0,.078,.086,denim]],8);
    yield;
    add('boot'+s);
    boot(k,color);
    yield;
  }
}
