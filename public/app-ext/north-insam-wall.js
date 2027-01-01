// Limewashed field wall. Leave an opening for the side path and
// swing both wooden leaves back from the main lane.
import {ring} from './north-moorings.js';
import {stones,timber} from './north-insam-paint.js';
import {sides} from './north-insam-beds.js';

const u=-22.744,wood=0x924633,grey=0x585652;
function jamb(k,read,block,d){
  const v=d<0?1.021:7.016,h=read(u,v)+.062;
  k.place(u,h,v,0);
  block(u,h,v,.667,.626,2.432);
  k.box(0,.021,0,.632,.476,.601,0x857b69);
  k.box(0,.266,0,.539,.107,.513,0xb6ae99);
  k.box(0,1.219,0,.353,1.91,.345,wood);
  k.box(0,2.113,0,.551,.159,.533,0x79412e);
  k.box(0,2.212,0,.819,.094,.787,0x3a322b);
  for(const e of sides){
    k.face([0,2.447,-.451],[.467*e,2.237,-.451],
      [.467*e,2.237,.451],[0,2.447,.451],grey);
    for(let i=-3;i<=3;i++){
      const z=i*.13;
      k.face([0,2.484,z],[.482*e,2.269,z],[.476*e,2.23,z+.054],[0,2.439,z+.054],0x373632);
    }
  }
  k.box(0,2.452,0,.104,.094,1.033,0x302e31);
  block(u+1.202,h,v+.192*d,2.107,.179,1.907);
  for(let j=0;j<11;j++){
    k.box(.255+.188*j,1.039,.193*d,.187,1.718,.086,0xffc9a4,timber);
  }
  for(const a of [.303,1.061,1.739]){
    k.box(1.194,a,.171*d,2.113,.106,.141,wood);
    k.box(.495,a,.089*d,.718,.046,.032,0x3a3432);
    for(let j=0;j<6;j++)k.box(.339+.334*j,a,.092*d,.037,.042,.027,0xe2ab5e);
  }
  k.box(2.131,1.031,.177*d,.124,1.81,.168,wood);
  for(const a of sides){
    k.box(2.131,1.128,.178*d+.092*a,.087,.105,.019,0x282422);
    k.box(2.131,1.144,.178*d+.102*a,.03,.036,.079,0xc38941);
    ring(k,2.131,1.087,.184*d+.132*a,.067,.009);
  }
  k.place(0,0,0,0);
}

function panel(k,read,a,b){
  const h=read(u,a),t=read(u,b),side=(x,y,v)=>[u+x,(v===a?h:t)+y,v];
  for(const d of sides){
    const p=(m,y)=>side(d*m,y,a),q=(m,y)=>side(d*m,y,b);
    k.face(p(.216,-.236),q(.216,-.236),q(.216,.212),p(.216,.212),0x927e66);
    k.face(p(.213,.197),q(.213,.197),q(.213,1.23),p(.213,1.23),0xfffaee,stones);
    k.face(p(.216,1.22),q(.216,1.22),q(.216,1.347),p(.216,1.347),0xe2d6b9);
    k.face(p(.34,1.299),q(.34,1.299),q(.34,1.363),p(.34,1.363),0x403b37);
    k.face(p(.34,1.363),q(.34,1.363),q(0,1.49),p(0,1.49),grey);
    if(a< -15||a>23)continue;
    for(let j=0;j<7;j++){
      const z=a+(j+.5)*(b-a)/7,y=h+(t-h)*(z-a)/(b-a);
      const r=(s,b)=>[u+s*d,y+(s?1.393:1.514)+b*.029,z+b*.049];
      k.face(r(0,-1),r(.353,-1),r(.353,1),r(0,1),0x393737);
    }
  }
}

export function* wall(k,read,block){
  for(const d of sides)jamb(k,read,block,d);
  for(const [lo,hi]of [[-60.1,-35.17],[-31.174,.943],[7.146,59.539]]){
    const n=Math.ceil((hi-lo)/1.413);
    const z=i=>lo+(hi-lo)*i/n;
    for(let j=0;j<n;j++){
      panel(k,read,z(j),z(j+1));
      if(j%5===0){
        const a=z(j),b=z(Math.min(n,j+5));
        const y=read(u,a),h=read(u,b);
        block(u,Math.min(y,h)-.077,(a+b)*.5,.526,b-a+.026,1.581+Math.abs(h-y));
        yield;
      }
    }
    for(const v of [lo,hi])k.box(u,read(u,v)+.53,v,.439,1.617,.054,0xcbbfa8);
  }
}
