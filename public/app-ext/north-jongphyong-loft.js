import {rod} from './north-moorings.js';
import {frame} from './north-kimchaek-kit.js';
import {hung} from './north-jongphyong-reed.js';
import {cover} from './north-jongphyong-cap.js';
const sides=[-1,1],wood=0x614635,bark=0x816049,strip=0xa28b63;
const x=-5.71,z=-20.132,turn=-21;

export function* shelter(k,{rise,block}){
  const y=rise(x,z)+2.284;
  const q=frame(k,[x,y,z],turn);
  for(const s of sides){
    for(const t of sides){
      const top=[s*1.128,1.407,t*.914];
      const a=1.147*s+.08*t,b=t*1.001;
      const [u,,v]=q.point([a,0,b]);
      const base=rise(u,v)-y-.072;
      const foot=[a,base,b],knee=[s*1.164+s*t*.012,-.924,t*.89];
      rod(q,foot,knee,.051,s===t?wood:bark);
      rod(q,knee,top,.051,wood);
      const [w,,e]=q.point([s*1.122,0,t*.92]);
      block(w,e,.37,.326,y+1.543,y-2.984,turn);
      for(const h of [-.19,-.13,.1,1.264,1.311]){
        q.box(s*1.128,h,t*.919,.126,.021,.121,strip);
      }
    }
    rod(q,[s*1.151,-.974,-.908],[s*1.134,-.081,.877],.027,bark);
    rod(q,[-1.351,-.126,s*.922],[1.342,-.131,s*.921],.058,wood);
    rod(q,[1.133*s,-.076,-1.141],[1.137*s,-.078,1.171],.059,bark);
    rod(q,[s*1.09,-.719,-.936],[s*.128,-.154,-.936],.039,bark);
    yield;
  }
  for(let j=0;j<12;j++)q.box(0,-.031,j*.178-.969,2.526,.058,.173,j%2?bark:strip);
  yield;
  // The ladder leans away from the deck. Match each foot to the bank.
  for(const s of sides){
    const [u,,v]=q.point([.388*s,0,1.769]);
    const h=rise(u,v)-y;
    rod(q,[.388*s,h-.039,1.769],[.338*s,.213,1.045],.031,wood);
    const [a,,b]=q.point([s*.373,0,1.436]);
    block(a,b,.122,.795,y+.205,y+h-.166,turn);
  }
  for(let j=0;j<6;j++){
    const y=-.093-.38*j,d=1.129+j*.109;
    rod(q,[-.397,y,d],[.407,y-.014,d+.016],.027,j%2?bark:wood);
  }
  const [u,,v]=q.point([0,0,1.468]);
  block(u,v,.721,.712,y+.089,y-2.731,turn);
  yield;
  yield* hung(q);
  yield* cover(q);
}
