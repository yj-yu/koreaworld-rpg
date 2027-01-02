import {form,entrance} from './north-sunchon-rows.js';

const plaster=[0xe2d9bf,0xe3d8c9,0xc3c8b6,0xd3c9b4,0xbcb8a7,0xd3c2a3];
const wash=[0xbcd6c5,0xbacabc,0x98bdb1,0xdbc9ae,0xacc1c0];
const tiles=[0x676861,0x76756a,0x595d5c,0x7b7e79,0x5f5c52,0x727472];

// The visible crown and the contact use the same four roof planes.
// Slightly darker rear pitches separate one row from the next.
export function build(m,row,i){
  const {w,d,n,h,a,b,rise,run,win,step}=form(row,i);
  const col=n===2?wash[i%5]:plaster[i%6],tile=tiles[i%6];
  const top=h+rise,board=0x675647,stone=i%3===1?0x847d71:0x958d7a;
  m.block(0,-1.138,0,w,h+.992,d,col);
  m.block(0,-1.416,0,w+.124,1.437,d+.147,stone);
  for(const s of [-1,1]){
    const x=s*a,z=s*b,j=s*run,l=s*d*.5;
    m.face([[-x,h,z],[x,h,z],[j,top,0],[-j,top,0]],tile);
    m.face([[x,h,z],[x,h,-z],[j,top,0]],run===a?col:tile);
    m.face([[-x,h-.146,z],[x,h-.146,z],[x,h,z],[-x,h,z]],board);
    m.face([[x,h-.146,z],[x,h-.146,-z],[x,h,-z],[x,h,z]],board);
    if(d>4){
      const q=d>6?2:1;
      for(let f=0;f<n;f++)for(let k=0;k<q;k++){
        const v=(k-(q-1)*.5)*d*.446;
        m.pane(s*(w*.5+.056),.847+2.836*f,v,1.496,1.265,0x4d6061,0,-s);
      }
    }
    for(let k=0;k<win;k++){
      const u=(k-(win-1)*.5)*step,door=entrance(k,win);
      if(door&&s===1)m.block(u,-.039,l,1.126,2.126,.156,i%2?0x4b6863:0x685042);
      else if(!door||n===1)m.pane(u,.793,l+s*.062,1.471,1.243,0x4d6062,s);
      if(n>1)m.pane(u,3.629,l+s*.062,1.471,1.243,0x4d6062,s);
    }
  }
  m.face([[a,h-.146,b],[a,h-.146,-b],[-a,h-.146,-b],[-a,h-.146,b]],0x624f41);
  m.block(0,top-.075,0,run*2+.071,.188,.244,i%4?0xddd8c4:0xbcbab0);
  m.block(-run*.643,h+.046,-.991,.433,rise+.548,.47,stone);
  m.hit(0,0,w+.124,d+.147,top);
}
