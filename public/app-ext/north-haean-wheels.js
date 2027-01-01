import { tube } from './north-haean-tube.js';

const blue=0x23498b,yellow=0xf4ca43;

function wheel(g){
  const paths=Array.from({length:25},(_,i)=>{
    const a=i*Math.PI/12;
    return [.278*Math.cos(a),1.327+.198*Math.sin(a),.195*Math.sin(a)];
  });
  tube(g,paths,.019,yellow,6);
  for(let j=0;j<3;j++){
    const [x,y,z]=paths[j*8+2];
    tube(g,[[0,1.327,0],[x,y,z]],.014,0xf8d862,6);
  }
  tube(g,[[0,1.193,.134],[0,1.35,-.023]],.042,0xbdccd2,10);
  tube(g,[[0,1.341,-.014],[0,1.37,-.043]],.03,0x4e5d68,8);
}

// Two pairs of tilted hand wheels on a blue exercise stand.
export function exercise(g,put,stop){
  const x=-4.08,z=-1.38;
  put(x,0,z);
  g.barrel(0,0,[[-.14,.207,0x999280],[.059,.201,0xc4bbaa],
    [.071,.139,blue],[.109,.067,blue],[.61,.064,0xc4cacc],[.821,.064,blue],
    [1.097,.064,0x4671ac],[1.132,.031]],12);
  stop(x,z,.087,1.12);
  for(const s of [-1,1]){
    put(x,0,z+s*.358,s>0?0:180);
    for(const d of [-1,1]){
      tube(g,[[0,.873,.358],[d*.115,.884,.23],[d*.237,.921,.104],
        [d*.308,1.022,.029],[d*.339,1.137,.042],[d*.339,1.216,.117]],.027,blue);
      put(x+.339*d*s,0,z+s*.358,s>0?0:180);
      wheel(g);
      put(x,0,z+s*.358,s>0?0:180);
    }
    stop(x,z+.335*s,.589,1.49,.173);
  }
}
