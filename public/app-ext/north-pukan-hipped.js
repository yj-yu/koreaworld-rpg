import {frame,charcoal} from './north-pukan-rafters.js';

const rim=0x4f4d49,under=0x5c4637,trim=0x805235;
const edge=[[-1,1],[-.57,1],[.57,1],[1,1],[1,0],
  [1,-1],[.57,-1],[-.57,-1],[-1,-1],[-1,0]];
function down(p,h){
  return [p[0],p[1]-h,p[2]];
}
export function hipped({face,block},room,tile){
  const {u,v,a,t,rise,hip,across,course}=frame(room);
  const low=edge.map(([i,j])=>course(i,j,0));
  const mid=edge.map(([i,j])=>course(i,j,1));
  const cap=edge.map(([i,j])=>course(i,j,2));
  for(let n=0;n<low.length;n++){
    const k=(n+1)%low.length;
    const p=low[n],q=low[k],r=mid[k],s=mid[n];
    const f=down(p,.156),g=down(q,.156);
    face([p,f,g,q],rim);
    face([p,q,r,s],tile);
    face([s,r,cap[k],...(edge[k][0]!==edge[n][0]?[cap[n]]:[])],charcoal);
    face([g,f,[u,t+.381,v]],under);
  }
  const len=(a-hip)*2+.31;
  block(u,t+rise+.014,v,across?.24:len,.17,across?len:.24,charcoal);
  block((room.l+room.r)/2,t-.324,(room.f+room.b)/2,room.r-room.l+.114,.201,room.f-room.b+.116,trim);
}
