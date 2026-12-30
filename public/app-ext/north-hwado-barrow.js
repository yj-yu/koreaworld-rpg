// A small hand barrow parked to the left of the open doors.
// Local x is along the handles. Two feet and the tyre meet the yard.
import {rod} from './north-moorings.js';
import {beam,salt,random} from './north-hwado-paint.js';

const arms=0x926446,edge=0xb79069,rim=0x797564,bolt=0xaaa598;
const frame=0x526a65,oil=0x404337,steel=0x73867e,rust=0x914f32;
const {PI,sin,cos}=Math,sides=[-1,1];

function front(k){
  const radius=.222,y=.266,x=.573;
  const point=(i,d,a)=>[x+d*cos(i*PI/10),y+d*sin(i*PI/10),a];
  for(let i=0;i<20;i++){
    const q=(j,n)=>{
      const a=n*PI/3;
      return point(j,radius+.044*cos(a),.053*sin(a));
    };
    for(let j=0;j<6;j++)
      k.face(q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1),j===3?rim:0x31302e);
    if(i%2===0)
      rod(k,[x,y,.007],point(i,.188,0),.0085,oil);
  }
  k.box(x,y,0,.079,.079,.279,steel);
  for(const m of sides){
    const z=m*.119;
    k.front(x,y,z+.013*m,.099,.105,frame);
    k.front(x,y,z+.024*m,.051,.047,bolt);
    rod(k,[x,y,z],[.174,.456,m*.184],.032,arms);
  }
}

// A patched tub. The upper edge rolls over the handle supports.
function tray(k){
  const point=(n,m,t)=>[n*(.388+.152*t)+.009+.106*t,.547+.347*t,m*(.225+.104*t)];
  const top=[];
  for(const n of sides){
    k.face(point(n,-1,0),point(n,1,0),point(n,1,1),point(n,-1,1),steel,null,.791);
    k.face(point(-1,n,0),point(1,n,0),point(1,n,1),point(-1,n,1),frame,null,.759);
    rod(k,point(-1,n,1),point(1,n,1),.017,rim);
    rod(k,point(n,-1,1),point(n,1,1),.016,rim);
    for(const t of [-.24,.399]){
      const a=[t,.541,n*.242],b=[t+.039,.898,n*.343];
      rod(k,a,b,.024,oil);
      for(const h of [.61,.835]){
        k.front(t+.039*(h-.541)/.357,h,n*(.271+.308*(h-.54)),.033,.034,bolt);
      }
    }
    // The darkened lower seam.
    k.face(point(-1,n*1.018,0),point(1,n*1.018,0),
      point(1,n*1.018,.074),point(-1,n*1.018,.074),rust);
  }
  const r=random(144);
  for(let i=0;i<16;i++){
    const a=i*PI/8,u=cos(a),v=sin(a);
    const m=Math.max(Math.abs(u),Math.abs(v));
    const h=.733+r()*.089,t=(h-.547)/.347;
    top.push([.009+.106*t+(.38+.152*t)*u/m,h,(.218+.104*t)*v/m]);
  }
  for(let i=0;i<16;i++)
    k.face(top[i],top[(i+1)%16],[.012,1.038,.025],null,i%3?0xf5f0e2:0xebe2cf,salt,.828);
  k.box(.009,.533,0,.801,.049,.477,steel);
  rod(k,[-.302,.798,.194],[.441,1.286,-.238],.025,edge);
  rod(k,[.382,1.28,-.297],[.495,1.281,-.184],.023,arms);
}

export function barrow(k,block){
  k.place(-10.49,.049,-66.94,-16);
  front(k);
  tray(k);
  for(const n of sides){
    const m=n*.233;
    rod(k,[-1.186,.695,m*1.48],[-.413,.462,m],.039,arms);
    rod(k,[-1.186,.695,m*1.48],[-1.017,.646,m*1.38],.043,oil);
    rod(k,[-.421,.464,m],[.302,.462,m*.739],.036,edge);
    rod(k,[-.388,.455,m],[-.405,.028,m],.026,frame);
    rod(k,[-.405,.028,m],[.082,.44,m*.82],.024,frame);
    k.box(-.414,.017,m,.168,.032,.11,oil);
  }
  rod(k,[-.399,.241,-.254],[-.399,.241,.254],.023,steel);
  block(-10.645,-66.897,2.084,.752,1.083,-16);
  k.place(0,0,0,0);
}
