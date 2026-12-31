import {sides} from './north-songgok-palette.js';
import {paint,fold,edge} from './north-songgok-bonnet.js';
import {rod} from './north-moorings.js';

const slats=[476,36,32,26],load=[370,68,72,41];
function gate(k){
  k.box(1.821,1.24,0,4.552,.133,2.414,fold);
  for(let i=0;i<11;i++){
    k.box(1.815,1.314,(i-5)*.211,4.331,.031,.202,i%2?0x6b6459:0x79705e);
  }
  for(const d of sides){
    const x=1.822+2.232*d;
    k.box(x,1.663,0,.08,.749,2.394,paint);
    k.box(x,2.042,0,.101,.092,2.453,edge);
    for(let j=0;j<4;j++)k.box(x+.047*d,1.386+.151*j,0,.031,.041,2.32,fold);
    for(const v of [-1.131,-.541,.525,1.131])k.box(x+.07*d,1.639,v,.066,.809,.077,edge);
    if(d<0){
      for(const v of [-1.158,0,1.158])k.box(x,2.339,v,.101,.617,.079,paint);
      k.box(x,2.616,0,.103,.109,2.416,edge);
    }
  }
  k.box(4.087,.684,0,.124,.147,2.396,0x333338);
  for(const d of sides){
    k.box(4.068,1.015,d*.951,.11,.161,.424,0x2b3035);
    k.box(4.133,1.021,d*.983,.023,.108,.272,0xb62f25);
    k.box(4.133,1.021,d*.8,.023,.108,.073,0xe9a634);
    k.box(4.134,1.733,d*.821,.042,.079,.156,0xf6e3bd);
  }
}
export function* tray(k){
  gate(k);
  for(const d of sides){
    const v=d*1.191;
    k.box(1.817,1.644,v,4.42,.736,.065,paint);
    for(let j=0;j<=4;j++)k.box(1.821,1.363+.155*j,d*1.223,4.47,.036,.039,fold);
    k.box(1.821,2.038,v,4.553,.098,.112,edge);
    for(let i=0;i<=4;i++){
      const u=-.352+1.081*i;
      k.box(u,1.646,d*1.248,.1,.845,.082,paint);
      k.box(u,1.263,d*1.253,.136,.095,.096,0x848690);
    }
    yield;
  }
}
const tones=[0x62aab6,0x3793c1,0xefac28,0xd46543,0xe7b32e,0xbfc0a5,0x488ebb];
export function* consignment(k){
  // Stack the visible cases in three courses behind the tailgate.
  // The low courses are hidden by the walls of the bed.
  k.box(1.817,1.638,0,4.21,.618,2.148,0xc6862a);
  for(let i=0;i<7;i++){
    const x=-.004+i*.608,a=x-.295,b=x+.295;
    for(let j=0;j<5;j++){
      const z=(j-2)*.442,v=z-.213,w=z+.213;
      const n=(i+j*7+3)%5===0?2:3;
      for(let l=0;l<n;l++){
        const h=1.94+.296*l,t=h+.29,col=tones[(i*3+j+Math.floor(l*.571+i*.155))%7];
        k.face([a,h,w],[b,h,w],[b,t,w],[a,t,w],col,slats);
        k.face([b,h,v],[a,h,v],[a,t,v],[b,t,v],col,slats);
        k.face([b,h,w],[b,h,v],[b,t,v],[b,t,w],col,slats);
        k.face([a,h,v],[a,h,w],[a,t,w],[a,t,v],col,slats);
        if(l===n-1)k.face([a,t,w],[b,t,w],[b,t,v],[a,t,v],0xffffff,load);
      }
    }
    yield;
  }
  for(const x of [.283,2.729]){
    for(const d of sides)rod(k,[x,1.218,d*1.309],[x,2.866,d*1.108],.018,0xab8756);
    rod(k,[x,2.866,-1.111],[x,2.866,1.111],.019,0xdeb476);
  }
}
