import { timber } from './north-square-letters.js';

const steel=0x536962,trim=0x93a295,oak=0xa66c48,brass=0xc49e61;
export const height=.987,mid=.327;
const signs=[-1,1];

export function bench(k){
  k.box(0,height-.024,mid,1.643,.04,.575,0xca8b5b,timber);
  // The kit textures just the four sides of a box. The veneer has
  // its own top face so the grain runs along the length of the desk.
  const a=.818,b=.8215,v=mid+.284,w=mid-.284,y=height-.004;
  k.face([-a,height,v],[a,height,v],[a,height,w],[-a,height,w],0xd89d73,timber);
  k.face([-b,y,v+.0035],[b,y,v+.0035],[a,height,v],[-a,height,v],0xd99c66);
  k.face([b,y,w-.0035],[-b,y,w-.0035],[-a,height,w],[a,height,w],0xd69b73);
  for(const side of signs){
    const p=side*a,q=side*b,f=mid+side*.284,g=mid-side*.284;
    k.face([q,y,f+side*.0035],[q,y,g-side*.0035],[p,height,g],[p,height,f],0xa46148);
  }
  k.box(0,height-.015,mid+.289,1.626,.021,.004,0xa6653c,timber);
  k.box(0,height-.077,mid,1.484,.067,.457,oak,timber);
  k.box(0,height-.132,mid+.18,1.456,.022,.031,steel);
  k.box(0,.224,.133,1.477,.037,.036,steel);
  k.box(0,.245,.133,1.477,.008,.036,trim);
  for(const side of signs){
    k.box(.811*side,height-.023,mid,.025,.045,.563,0xb4784f);
    k.box(.739*side,.177,mid,.044,.047,.45,steel);
    for(const end of signs){
      const x=side*.739,z=mid+end*.224;
      k.box(x,.493,z,.042,.913,.042,steel);
      k.box(x,.471,z+.019,.036,.823,.006,trim);
      k.box(x,.031,z,.056,.075,.056,0x333537);
      k.box(x,.067,z,.052,.016,.052,brass);
      k.box(x,.902,z,.069,.084,.067,steel);
      k.box(x,.914,z+.035,.015,.015,.007,brass);
    }
    for(const i of [0,1,2]){
      k.box(side*(.405+i*.106),.914,mid+.233,.013,.011,.009,brass);
    }
  }
  // Low stone sill and two brushed channels below the existing panes.
  k.box(0,1.316,.026,1.98,.063,.212,0xa8a6a0);
  k.box(0,1.364,.052,1.94,.034,.127,0xe6e2d7);
  k.box(0,1.398,.046,1.927,.021,.073,0x686d6a);
  // Three clips for the leads within the rear edge of the desk.
  for(let i=-1;i<=1;i++){
    const u=i*.342;
    k.box(u,height+.003,.084,.068,.008,.054,0x544135);
    k.box(u,height+.008,.087,.04,.004,.02,0x292527);
    k.box(u,height+.01,.152,.009,.009,.135,0x49382d);
  }
}
