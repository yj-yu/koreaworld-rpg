import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {match,lot,floor,pitch} from './north-kowon-row.js';
import {flats} from './north-kowon-flats.js';

export default Object.assign(draw,homes);

// Keep the lights in the same worker mesh as the shell. The shop
// doors, grilles and signs load as the visitor turns into the lane.
function draw(...args){
  const i=match(args[0]);
  if(i<0)return homes(...args);
  const a=lot(i),{x,z,w,d,n,y,roof,front}=a;
  const m=mason({x:23657,z:-207923,y:4+y,angle:-7},args);
  const chalk=[0xe2dfd6,0xeeeae2,0xe4e0d2,0xd8d8cc][i];
  const base=[0x7e7872,0x6abeb2,0xb5ccbe,0xa4bcb2][i];
  m.block(x,-1.679,z,w+.04,1.746,d+.047,0x776f68);
  m.block(x,0,z,w,floor,d,base);
  m.block(x,-.012,z,w+.136,.326,d+.13,0x746d66);
  m.block(x,floor-.038,z,w+.287,roof-floor+.052,d+.306,chalk);
  m.block(x,roof-.117,z,w+.722,.241,d+.85,0xa8a59c);
  m.block(x,roof+.113,z,w+.357,.079,d+.411,0x737377);
  const lift=i===3?4:1;
  for(let j=0;j<lift;j++){
    const u=x+w*((j+.5)/lift-.5);
    m.block(u,roof+.144,z-2.41,3.572,1.87,2.68,0xcac6bd);
    m.block(u,roof+1.983,z-2.41,3.895,.151,3.08,0x88847b);
    m.block(u+1.343,roof+2.079,z-2.41,.507,.615,.457,0x6f6e66);
  }
  for(const sign of [-1,1]){
    const u=x+sign*(w*.5+.183);
    for(let j=0;j<n;j++)for(const offset of [-2.704,2.704]){
      m.pane(u,floor+.681+pitch*j,z+offset,1.166,1.462,0x555d64,0,-sign);
    }
  }
  flats(m,a,i,chalk);
  // The overhang starts at the lintel, high enough for pedestrians.
  m.block(x,floor-.252,front+.414,w+.584,.274,1.336,0xdfdcd2);
  m.hit(x,z,w+.116,d+.129,roof+.185);
  return true;
}
