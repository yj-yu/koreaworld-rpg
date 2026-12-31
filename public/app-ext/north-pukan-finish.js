import {front,openings} from './north-pukan-bays.js';
import {grille,paper,gate,board,oak,rock,wash,ochre} from './north-pukan-paint.js';
import {court} from './north-pukan-plots.js';

const {cos,sin,ceil,PI}=Math;
const milk=0xfffbef,wood=0x9f643f,iron=0x323230;
export function place(k,q,y,x=0,z=0,turn=0){
  const a=q.yaw*PI/180,c=cos(a),s=sin(a);
  k.place(q.u+c*x-s*z,q.y-y,q.v+s*x+c*z,q.yaw+turn);
}

// The same lower courses continue onto the walls between houses.
export function run(k,p,w,h,top,paint=milk,inside=false){
  const n=ceil(w/2.52),d=w/n;
  for(let i=0;i<n;i++){
    const u=p-w/2+(i+.5)*d;
    k.front(u,-.183,.054,d,1.046,0xefe7de,rock,.72);
    if(!inside)k.front(u,.858,.021,d,1.051,paint,ochre,.873);
    const b=inside?.337:1.382;
    if(h>b)k.front(u,(b+h)/2,.014,d,h-b,milk,wash);
  }
  k.front(p,.33,.057,w,.039,0x675343);
  if(top)k.front(p,h-.037,.032,w,.129,0x8f6a4e);
}
function join(k,old,p,w,y,h,style){
  const door=style==='door',screen=style==='screen',grate=style==='vent';
  const m=screen?.084:.061,depth=screen?.174:.086;
  const N=screen?Math.round(w/.782):grate?1:2;
  for(let i=0;i<N;i++){
    const u=p+w*((i+.5)/N-.5),d=w/N;
    k.front(u,y+h/2,.089,d,h,milk,door?(old?board:gate):screen?paper:grille);
    if(i)k.box(u-d/2,y+h/2,.095,m,h-.016,.116,wood,oak);
    if(door){
      for(const j of [.19,.83])k.box(u,y+h*j,.14,d,.064,.072,0x895639);
      k.box(u+(i?-.231:.231),y+.938,.135,.069,.228,.044,iron);
    }
    if(screen)k.front(u,y+.171,.111,d,.341,milk,board);
  }
  for(const s of [-1,1]){
    k.box(p+s*w/2,y+h/2,.085,m*1.33,h-.031,depth,0xc19e83,oak);
    k.box(p,y+(1+s)*h/2,.11,w+.212,m*1.22,depth+.016,wood);
  }
  if(grate)k.box(p,y-.054,.117,w+.134,.081,.177,0xb1a999);
}
export function finish(k,q,y,room){
  const inCourt=q===court,i=q.rooms.indexOf(room);
  const tone=[0xc6b8ac,0xd8c3ae,0xfffdf1,0xf6e8d7][q.id%4];
  function face({x,z,turn}){
    place(k,q,y,x,z,turn);
  }
  for(let side=0;side<4;side++){
    const wall=front(room,side),w=wall.span,t=room.t;
    const inner=inCourt&&[0,1,3,2][i]===side;
    face(wall);
    if(inCourt&&i===3&&side%2===0){
      for(const d of [-1,1])run(k,d*2.89,3.44,t-.211,true,tone,inner);
    }else run(k,0,w,t-.211,true,tone,inner);
    if(inner){
      for(const s of [-1,1])k.box(s*(w/2-.076),t/2,.06,.147,t,.181,milk,oak);
    }
  }
  openings(q,room,(wall,...args)=>{
    face(wall);join(k,q.id%3===0,...args);
  });
}
