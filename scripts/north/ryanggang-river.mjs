// Three riverfront buildings in Hyesan. +Z on the theatre faces the
// bridge, +X faces the river. Roof heights and hidden elevations are estimates.
import { PI, cos, sin, tint } from './model-kit.mjs';
import { pair, panel, patch, stairs, door, sconce, white, dark } from './sport-kit.mjs';

const chalk=0xf3ebda, pearl=0xe1e0d6, stone=0xc0b9a8, iron=0x425052;
const sea=0x75bbb0, edge=0x569589, gold=0xbd9758, bronze=0x876743;
const cyan=0x7bc8c7, clay=0xb96454, grey=0x6d787a, pine=0x729149;

function shell(m,x,z,w,d,h,c,top=sea,y=-1.37){
  m.box(x,z,w,d,y,h-.62,c,3,4.3,3.4);
  m.rect(x,z,w,d,h,y<0?undefined:y);
  m.box(x,z,w+.48,d+.48,h-.85,h-.58,tint(c,.84));
  m.box(x,z,w+1.04,d+1.04,h-.58,h-.156,chalk);
  m.box(x,z,w+1.14,d+1.14,h-.156,h,tint(top,.81),0,4,4,top);
  m.loft(x,z,w+1.14,d+1.14,h,h-.58);
  if(y<0){
    m.box(x,z,w+.16,d+.16,-1.4,2.974,pearl,5,4,3.2);
    m.box(x,z,w+.35,d+.35,2.965,3.146,stone);
    m.box(x,z,w+.55,d+.55,3.14,3.317,chalk);
  }
  if(!m.near)return;
  m.box(x,z,w+.38,d+.38,h-.37,h-.283,edge);
  for(const s of pair){
    m.box(x,z+s*(d/2+.365),w+.86,.212,h-.04,h+.064,tint(top,.77));
    m.box(x+s*(w/2+.365),z,.212,d+.86,h-.04,h+.064,tint(top,.77));
  }
}
// Recessed sash pairs in the masonry bays. A lower continuous course of
// limestone and the paired openings are visible in the river elevation.
function gallery(m,x,z,angle,w,n,from=0,to=4){
  m.frame(x,z,angle,()=>{
    const step=w/n;
    if(!m.near){
      patch(m,0,.127,w-.09,from*3.075+.15,to*3.075,pearl,1,n,to-from);
      return;
    }
    for(let i=0;i<n;i++){
      const u=(i+.5-n/2)*step;
      for(let j=from;j<to;j++){
        const t=j?j*3.075+1.012:.88,b=t+(j?1.685:1.305);
        const f=j?.068:.155,v=j?1.54:1.38;
        panel(m,u,f,v+.19,t-.09,b+.13,0x746f66);
        panel(m,u,f+.028,v,t,b,white,(i+j*5)%7===3?4:14);
        m.box(u,f+.074,v+.34,.201,t-.173,t-.046,chalk);
        if(j===to-1)m.box(u,f+.034,v+.18,.19,b,b+.13,chalk);
      }
      if(i)m.box(u-step/2,.096,.39,.28,3.31,12.773,stone);
    }
    for(const v of [0,w])m.box(v-w/2,.074,.274,.321,3.31,12.72,stone);
  });
}
function poster(m,x,z,angle,k){
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    m.box(0,0,2.47,.34,.93,3.94,iron);
    m.box(0,.18,2.36,.066,1.025,3.851,gold);
    m.box(0,.12,2.62,.67,3.87,4.058,edge);
    panel(m,0,.233,2.194,1.115,3.733,white,k);
    for(const s of pair){
      m.box(.904*s,0,.115,.124,-.167,1.06,iron);
      m.box(.904*s,0,.311,.44,-.36,.27,stone);
    }
    m.rect(0,0,2.463,.373,4.058);
  });
}
function seat(m,x,z,angle){
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    for(const s of pair){
      const u=s*.934;
      m.box(u,0,.116,.476,-.33,.394,iron);
      m.box(u,-.263,.098,.086,.25,.881,iron);
      m.box(u,0,.136,.646,.279,.356,iron);
    }
    for(let i=0;i<4;i++)m.box(0,-.221+i*.14,2.543,.122,.354,.447,i%2?0xb0713f:0xab622e);
    for(let i=0;i<2;i++)m.box(0,-.211,2.543,.074,.542+i*.172,.676+i*.172,0xac6f3f);
    m.rect(0,-.018,2.545,.659,.881);
  });
}
function trough(m,x,z,angle,w){
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    m.box(0,0,w-.178,.691,-.41,.32,stone);
    m.box(0,0,w,.854,.308,.47,chalk);
    m.box(0,0,w-.18,.677,.466,.489,0x6a513d);
    m.rect(0,0,w,.88,.78);
    m.foliage(()=>{
      const n=Math.ceil(w/.282);
      for(let i=0;i<n;i++){
        const u=(i+.5-n/2)*(w-.24)/n,v=.09*cos(5*i);
        const h=.716+.127*sin(i*2);
        m.ring(u,v,.182,.245,.486,.128,.19,h,tint(pine,.87+.21*cos(i*2)),6);
        m.ring(u,v,.048,.05,h-.04,.115,.094,h+.112,[0xc34d42,0xf2c663,0xe17668][i%3],5);
      }
    });
  });
}


// Slender trees on the bank and on either side of the courtyard. The
// trunks meet the ground on the slope. Bare branches remain in winter.
function trees(m,row){
  for(const [x,z,h] of row){
    const r=h*.018;
    if(!m.near){
      m.box(x,z,2*r,2*r,-2,h*.57,0x635746);
      m.foliage(()=>{
        const b=h*.21;
        m.ring(x,z,.58*b,.6*b,h*.31,b,b,h*.686,0x41633a,5,null);
        m.ring(x,z,b,b,h*.686,.228*b,.232*b,h,0x6d8e42,5,0x85a75d);
      });
      continue;
    }
    m.ring(x,z,r*1.49,r*1.49,-2.021,r,r,h*.772,0x695341,6);
    m.rect(x,z,r*2.41,r*2.41,h*.771);
    m.disc(x,z,r*1.546,-1.68,1.047,0xcecbbe,6);
    for(let i=0;i<3;i++){
      const a=i*2*PI/3+z*.45;
      const u=x+cos(a)*h*.109,v=z+sin(a)*h*.092;
      const y=h*(.566+i*.084),b=h*(.156-i*.009);
      m.beam([x,y*.597,z],[u,y+.12,v],r*.763,0x594935);
      m.foliage(()=>{
        m.ring(u,v,b*.42,b*.513,y-1.473*b,b,b,y,0x365535,6,null,a);
        m.ring(u,v,b,b,y,b*.696,b*.734,y+1.13*b,0x52763b,6,null,a);
        m.ring(u,v,b*.696,b*.734,y+1.13*b,b*.176,b*.202,y+1.793*b,0x79994c,6,0x85a75d,a);
      });
    }
  }
}
function colonnade(m,n,pitch,front,depth,withSign){
  const width=n*pitch;
  const step=stairs(m,0,front,width+.17,depth,4,.416,.16);
  const line=front+depth-1.132;
  const centre=front+depth/2;
  m.box(0,centre,width+.19,depth,11.881,12.814,stone,3);
  m.box(0,centre,width+.44,depth+.21,12.066,12.741,chalk);
  m.box(0,centre,width+1.08,depth+1.13,12.741,13.28,pearl);
  m.box(0,centre,width+1.18,depth+1.23,13.28,13.45,edge,0,4,4,sea);
  m.loft(0,centre,width+1.18,depth+1.23,13.45,11.881);
  m.box(0,front+depth+.04,width+.21,.293,11.61,11.962,stone);
  for(let i=0;i<=n;i++){
    const x=(i-n/2)*pitch;
    m.box(x,line,1.09,1.05,step,11.89,pearl);
    m.rect(x,line,1.282,1.27,11.97);
    if(m.near){
      m.box(x,line,1.455,1.398,step,1.133,stone);
      m.box(x,line,1.322,1.338,1.095,1.29,chalk);
      m.box(x,line,1.207,1.195,1.29,1.52,stone);
      m.box(x,line,1.21,1.24,11.17,11.54,stone);
      m.box(x,line,1.47,1.46,11.54,11.87,chalk);
      for(const s of pair)m.box(x+s*.431,line+.542,.096,.097,1.52,11.19,chalk);
    }
    if(i===n)break;
    const u=x+pitch/2;
    const middle=Math.abs(u)<pitch*2.08;
    if(m.near){
      if(middle){
        door(m,u,front+.161,2.39,step,3.004,bronze);
        m.box(u,front+.274,2.658,.342,3.626,3.845,gold);
      }else{
        panel(m,u,front+.148,2.097,1.286,3.566,white,6);
        m.box(u,front+.138,2.36,.329,1.065,1.295,chalk);
      }
      for(const y of [4.23,7.893]){
        panel(m,u,front+.098,2.154,y,y+3.034,white,4);
        m.box(u,front+.127,2.42,.274,y-.15,y+.046,chalk);
      }
      m.box(u,front+depth*.47,.947,.917,11.708,11.92,bronze);
      m.box(u,front+depth*.47,.751,.734,11.65,11.75,chalk,7);
    }else patch(m,u,front+.129,2.931,step,11,pearl,1,1,3);
  }
  if(withSign){
    const z=front+depth+.71;
    m.box(0,z-.157,20.056,.36,11.8,13.28,gold);
    panel(m,0,z+.05,19.843,11.885,13.216,white,8);
  }
}
function wicket(m,x,z,angle){
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    m.box(0,.147,3.52,.34,.097,3.182,bronze);
    panel(m,0,.35,3.254,.896,2.323,white,4);
    panel(m,0,.37,3.23,2.402,3.048,white,9);
    for(const dx of [-1.461,-.765,0,.765,1.461])m.box(dx,.398,.054,.071,.817,2.311,bronze);
    for(const dx of [-.79,.79]){
      panel(m,dx,.443,.41,.984,1.345,dark);
      m.box(dx,.471,.444,.061,.951,.984,gold);
    }
    m.box(0,.381,3.785,.81,.824,.957,stone);
    m.box(0,.412,4.335,1.242,3.142,3.345,edge);
    for(const s of pair)sconce(m,s*2.29,.152,1.884);
    m.rect(0,.351,3.841,.91,1.063);
    m.loft(0,.412,4.335,1.242,3.345,3.142);
  });
}
// Double setbacks above the auditorium with short clerestory lights and
// blind panels on the high stage house. Avoid sealing the arcade below.
// Shallow hipped sheet roofs. The concentric collision rings differ by
// less than a single stair riser. Every fold slopes toward the same sill.
function hip(m,x,z,w,d,h,rise){
  const r=Math.min(w,d)*.423;
  const points=(inset,y)=>{
    const u=w/2-inset,v=d/2-inset;
    return [[x-u,y,z+v],[x+u,y,z+v],[x+u,y,z-v],[x-u,y,z-v]];
  };
  const ridge=h+rise,base=points(0,h+.018),top=points(r,ridge);
  m.face(...top,0x91c8bb,15);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(base[i],base[j],top[j],top[i],[0x86bcad,0x93c1b2,0x9fcbbb,0x7db5a5][i],15);
    m.beam(base[i],top[i],.194,edge,4);
    if(!m.near)continue;
    m.beam(top[i],top[j],.147,edge,4);
    const n=1+Math.floor((i%2?d:w)/2.45);
    const mix=(q,t)=>q[i].map((v,k)=>v+(q[j][k]-v)*t);
    for(let a=1;a<n;a++)m.beam(mix(base,a/n),mix(top,a/n),.059,0x74a897,4);
  }
  if(!m.near)return;
  const n=Math.ceil(rise/.148);
  for(let i=1;i<=n;i++){
    const margin=r*(i-.5)/n;
    m.loft(x,z,w-2*margin,d-2*margin,h+rise*i/n,h-.18);
  }
}
function attic(m,x,z,w,d,y,h,n,c,blind=false){
  shell(m,x,z,w,d,h,c,sea,y);
  for(let i=0;i<4;i++){
    const a=i*PI/2,dd=i%2?w:d,L=i%2?d:w;
    const count=Math.max(3,Math.round(n*L/w));
    m.frame(x-sin(a)*dd/2,z+cos(a)*dd/2,a,()=>{
      for(let k=0;k<count;k++){
        const u=L*((k+.5)/count-.5);
        if(!blind)panel(m,u,.066,L/count*.52,h-2.48,h-1.487,white,14);
        if(m.near){
          if(!blind)m.box(u,.114,L/count*.56,.238,h-2.549,h-2.456,pearl);
          m.box(u-L/count/2,.061,.25,.243,y+.04,h-.83,tint(c,1.086));
        }
      }
    });
  }
}
export function ryanggangTheatre(m){
  trees(m,[
    [44.79,35.941,7.52],
    [40.9,43.55,8.022],
    [30.615,42.14,9.014],
    [18.14,42.17,8.684],
    [55.44,12.894,8.143],
    [55.47,-0.075,8.902],
    [55.49,-12.738,9.33],
    [55.37,-25.411,7.992]
  ]);
  const ochre=0xc7c1af;
  // The street and bridge arcades meet along the north-west corner.
  shell(m,-19.54,.24,47.4,67.38,13.45,ochre);
  shell(m,19.38,-.62,30.44,77.63,13.49,ochre);
  shell(m,35.27,-1.52,20.37,52.99,13.33,ochre);
  shell(m,46.24,-1.72,5.298,36.1,13.31,ochre);
  shell(m,23.776,-41.635,12.844,5.206,13.24,ochre);
  gallery(m,48.889,-1.72,-PI/2,35.945,9);
  gallery(m,45.455,20.66,-PI/2,8.587,2);
  gallery(m,45.455,-23.921,-PI/2,8.042,2);
  gallery(m,34.60,31.58,-PI/2,12.91,3);
  gallery(m,34.60,-33.868,-PI/2,11.54,3);
  gallery(m,19.38,38.195,0,30.37,8);
  gallery(m,39.94,24.976,0,10.846,3);
  gallery(m,39.94,-28.016,PI,10.846,3);
  gallery(m,10.87,-39.435,PI,13.127,3);
  gallery(m,23.776,-44.238,PI,12.81,3,1);
  gallery(m,-19.54,-33.45,PI,47.26,12);
  gallery(m,-43.24,-26.55,PI/2,13.595,3);
  gallery(m,-43.24,29.49,PI/2,8.835,2,1);

  m.frame(-19.54,33.93,0,()=>colonnade(m,11,4.126,0,4.596,false));
  m.frame(-43.24,2.6,PI/2,()=>colonnade(m,9,4.862,0,5.839,true));
  wicket(m,-43.24,29.78,PI/2);
  m.frame(23.776,-44.238,PI,()=>{
    const y=stairs(m,0,0,6.35,1.967,3,.363,.157);
    door(m,0,.147,3.67,y,2.62,bronze);
    for(const s of pair)sconce(m,s*2.543,.153,1.83);
  });
  attic(m,-15.913,-.51,44.98,54.52,13.28,16.317,9,stone);
  hip(m,-15.913,-.51,45.86,55.41,16.317,1.09);
  attic(m,18.56,-1.116,27.45,58.713,13.326,18.129,6,stone);
  hip(m,18.56,-1.116,28.104,59.488,18.129,.631);
  attic(m,35.67,-1.725,10.532,35.846,13.247,17.71,2,stone);
  hip(m,35.67,-1.725,11.288,36.47,17.71,.466);
  attic(m,19.136,-1.35,20.882,33.253,18.042,23.421,5,0x98958a,true);
  hip(m,19.136,-1.35,21.734,34.053,23.421,.749);
  // The theatre posters, lights and seating are original set dressing.
  poster(m,-38.96,43.87,.106,10);
  poster(m,.48,43.88,-.09,11);
  seat(m,-34.05,44.174,.012);seat(m,-4.455,44.174,-.02);
  trough(m,-27.561,44.291,0,3.65);trough(m,-11.349,44.291,0,3.65);
}

function frontDoor(m,x,z,angle,w=4.34){
  m.frame(x,z,angle,()=>{
    const y=stairs(m,0,0,w,1.657,2,.411,.153);
    door(m,0,.168,1.97,y,2.353,iron);
    m.box(0,.847,w+.244,1.916,2.812,3.028,pearl);
    m.box(0,.847,w+.267,1.942,3.027,3.119,edge);
    m.loft(0,.847,w+.267,1.942,3.119,2.812);
    if(!m.near)return;
    for(const s of pair){
      m.box(s*1.49,.144,.105,.197,y,2.816,chalk);
      sconce(m,s*1.279,.162,1.575);
    }
  });
}
function apartmentWall(m,x,z,a,width,n,openings,light=pearl){
  const spacing=width/n;
  m.frame(x,z,a,()=>{
    for(let i=0;i<n;i++){
      const u=(i+.5)*spacing-width/2;
      const entry=openings.includes(i);
      if(entry){
        m.box(u,.115,spacing-.14,.319,-.371,13.466,clay,3,3.9,3.33);
        m.box(u,.285,spacing-.04,.116,13.453,13.611,pearl);
        frontDoor(m,u,.252,0,3.435);
      }
      if(!m.near){
        patch(m,u,entry?.341:.14,spacing,entry?3.46:.139,13.47,entry?clay:light,2,1,entry?3:4);
        continue;
      }
      for(let j=entry?1:0;j<4;j++){
        const y=j*3.325+.977,w=entry?1.089:1.897;
        const d=entry?.337:j?.089:.162;
        panel(m,u,d,w+.159,y-.117,y+1.867,0x58767b);
        panel(m,u,d+.035,w,y,y+1.768,(i+j)%6?white:0xddd5c9,(i*3+j)%5===0?4:6);
        m.box(u,d+.094,w+.331,.298,y-.192,y-.092,chalk);
        m.box(u,d+.078,w+.276,.213,y+1.76,y+1.883,pearl);
        if(!entry && j===0)for(const r of pair)m.box(u+r*w/2,d+.098,.085,.144,y-.117,y+1.786,chalk);
      }
    }
    for(const s of pair)m.box(s*(width/2-.29),.11,.18,.21,.096,13.72,light);
    m.box(0,.075,width,.191,9.971,10.079,light);
  });
}
// An unnamed return with an open, walkable forecourt along its east edge.
export function hyesanCourt(m){
  trees(m,[
    [21.126,32.454,6.4],
    [21.199,23.199,6.148],
    [21.085,10.947,6.95],
    [-11.17,22.341,7.74],
    [-18.314,22.106,6.14]
  ]);
  const roof=0xb99e7b;
  shell(m,1.1,-23.2,46,16.4,14.496,cyan,roof);
  shell(m,-13.15,2.275,17.5,34.55,14.469,0x93ccce,roof);
  shell(m,6.8,9.17,22.4,20.76,14.437,cyan,roof);
  shell(m,9.46,30.82,17.08,22.54,14.423,cyan,roof);
  apartmentWall(m,1.1,-31.4,PI,46,12,[2,9]);
  apartmentWall(m,24.1,-23.2,-PI/2,16.4,4,[]);
  apartmentWall(m,9.85,-15,0,28.5,7,[3]);
  apartmentWall(m,-4.4,-8.105,-PI/2,13.79,4,[]);
  apartmentWall(m,6.8,-1.21,PI,22.4,6,[]);
  apartmentWall(m,18,20.44,-PI/2,43.3,11,[1,8]);
  apartmentWall(m,9.46,42.09,0,17.08,5,[]);
  apartmentWall(m,.92,30.82,PI/2,22.54,6,[]);
  apartmentWall(m,-10.49,19.55,0,22.82,6,[3]);
  apartmentWall(m,-21.9,-5.925,PI/2,50.95,13,[3,9]);
  if(!m.near)return;
  for(const [x,z,h] of [[-12.93,-15.5,14.496],[8.41,10.29,14.437],[8.419,35.79,14.423]]){
    m.box(x,z,3.479,2.579,h-.096,h+.694,stone,3);
    m.box(x,z,3.753,2.768,h+.68,h+.829,grey);
    m.rect(x,z,3.55,2.639,h+.829,h-.096);
  }
  seat(m,-1.745,-8.15,-PI/2);
  trough(m,2.74,-3.624,PI,4.2);trough(m,1.936,-12.31,0,3.87);
  seat(m,20.831,14.523,-PI/2);
  seat(m,20.831,26.324,-PI/2);
  trough(m,20.831,19.826,-PI/2,4.681);
}

// Miter the flats at the river bend using paired inner and outer corners.
// Both the upper terraces and the four obstacle polygons meet on that seam.
const corners=[
  [[-45.65,36.033],[-45.24,23.502]],
  [[-14.392,35.687],[-13.84,23.103]],
  [[-5.8,34.196],[-10.67,21.866]],
  [[3.142,24.34],[-8.187,18.199]],
  [[32.717,-50.204],[19.747,-54.471]]
];
// Clothes lines sit just inside the outer rail. Cloth strips have a
// different length, sag and fold. They do not extend into the pavement.
function line(m,x,y,L,seed){
  const width=L*.37;
  const ends=[x-width,x+width];
  for(const u of ends)m.beam([u,y+1.937,.387],[u,y+1.966,1.024],.053,iron);
  m.beam([ends[0],y+1.966,.928],[x,y+1.895,.928],.024,dark);
  m.beam([x,y+1.895,.928],[ends[1],y+1.966,.928],.024,dark);
  for(let j=-1;j<2;j++){
    const c=[0x8eafc3,0xf1e5d0,0xbb795e,0x7b8988,0xe8c986][(j+seed+6)%5];
    const u=x+width*j*.596,w=width*(.136+.075*cos((j+seed)*2));
    const h=y+1.899+.041*Math.abs(j),low=h-.806+.153*sin(seed+j*2.9);
    const a=u-w,b=u+w;
    const centre=[u,low+.031,.89];
    m.face([a-.042,low,.978],centre,[u,h,.936],[a,h,.938],c);
    m.face(centre,[b+.033,low-.018,.971],[b,h,.937],[u,h,.936],tint(c,.91));
    for(const v of [a,b])m.box(v,.933,.032,.047,h-.056,h+.055,bronze);
  }
}
function ledge(m,p,q,back,start,n,bays,gates){
  const w=Math.hypot(p[0]-q[0],p[1]-q[1]),pitch=w/n;
  const a=Math.atan2(q[1]-p[1],q[0]-p[0]);
  m.frame((p[0]+q[0])/2,(p[1]+q[1])/2,a,()=>{
    patch(m,0,.083,w,0,24.195,back?0x96c9ca:cyan,2,n,8);
    m.box(0,.058,w,.191,-.674,.738,grey,5);
    m.box(0,.117,w+.042,.47,24.095,24.503,pearl);
    m.box(0,.078,w+.053,.466,24.479,24.679,grey);
    m.box(0,.084,w,.28,2.847,3.035,chalk);
    const inset=back?.369:1.214;
    if(m.near&&n>4)for(const s of pair){
      const u=s*(w/2-.26);
      m.disc(u,.222,.089,.501,24.274,0x908f80,6);
      m.beam([u,.594,.508],[u,.316,.743],.191,grey,6);
      for(let j=0;j<8;j++)m.box(u,.22,.217,.201,1+j*2.99,1.126+j*2.99,iron);
    }
    for(let i=0;i<n;i++){
      const u=(i+.5-n/2)*pitch;
      const opening=gates.includes(i),bay=bays.includes(i);
      if(opening){
        m.box(u,.246,pitch-.38,.354,-.312,3.324,stone);
        frontDoor(m,u,.408,0,3.52);
      }
      if(!m.near && !bay)continue;
      if(bay){
        const middle=(bays.includes(i-1)?0:-1)+(bays.includes(i+1)?0:1);
        m.box(u+middle*pitch*.03,.238,pitch*.969,.43,3.034,24.103,pearl,12,3.164,3.002);
        for(let j=1;j<8;j++){
          const y=j*3.018;
          const color=(start+i+j)%5===3?0x88bebc:0x69b9bb;
          if(m.near){
            m.box(u,inset*.5,pitch+.012,inset+.046,y-.14,y+.068,chalk);
            m.box(u,inset-.057,pitch+.016,.116,y+.067,y+.83,color);
            m.box(u,inset-.057,pitch+.037,.148,y+.83,y+.943,chalk);
            if(!bays.includes(i-1))m.box(u-pitch/2,.626,.169,1.242,y,y+3.021,pearl);
            if(!bays.includes(i+1))m.box(u+pitch/2,.626,.166,1.242,y,y+3.021,pearl);
            if((i*3+j+start)%11===4)line(m,u,y,pitch,i+j+start);
            else if((i*3+j+start)%10===2){
              m.box(u,inset-.222,1.111,.312,y+.765,y+1.032,clay);
              m.foliage(()=>{
                for(let k=-2;k<=2;k++)m.disc(u+.206*k,inset-.222,.119,y+1.024,y+1.16+.072*cos(k*4),pine,5);
              });
            }
          }else m.box(u,.668,pitch,1.22,y-.116,y+.774,color);
        }
        m.rect(u,.612,pitch,1.316,24.676,2.86);
        m.box(u,.597,pitch,1.276,24.394,24.676,pearl);
        m.loft(u,.597,pitch,1.276,24.676,24.394);
      }
      if(!m.near)continue;
      for(let j=opening?1:0;j<(bay?1:8);j++){
        const y=j*3.018+.823;
        m.box(u,.147,pitch*.689,.228,y-.169,y-.054,chalk);
        if(j<2||!back){
          const g=(i+j*4+start)%7;
          panel(m,u,.172,pitch*.597,y,y+1.585,g===6?0xe5d4bc:white,g===3||g===0?4:6);
        }
      }
    }
  });
}
export function hyesanBend(m){
  trees(m,[
    [-38.412,39.607,7.33],
    [-17.29,39.61,6.914],
    [2.774,40.786,7.46],
    [13.273,24.671,8.42],
    [17.792,12.9,7.915],
    [25.478,-6.97,8.16],
    [30.174,-18.967,7.18],
    [36.641,-35.785,8.02]
  ]);
  const y=24.586;
  const v=([x,z])=>[x,y,z];
  const side=(a,b)=>m.face([a[0],-1.39,a[1]],[b[0],-1.39,b[1]],v(b),v(a),cyan);
  seat(m,-30.287,20.777,PI);
  trough(m,-35.761,20.766,PI,3.748);
  for(let i=0;i<4;i++){
    const [p,r]=corners[i],[q,t]=corners[i+1];
    if(m.near)(m.lofts??=[]).push(m.obstacles.length);
    m.block([p,q,t,r],y,-1.391);
    m.face(v(p),v(q),v(t),v(r),grey,15);
    side(p,q);side(t,r);
    if(i===0){
      side(r,p);
      ledge(m,r,p,true,8,3,[],[]);
      ledge(m,p,q,false,5,9,[1,2,6,7],[]);
      ledge(m,t,r,true,1,9,[],[2,6]);
    }else if(i<3){
      ledge(m,p,q,false,2,2,[],[]);
      ledge(m,t,r,true,2,1,[],[]);
    }else{
      side(q,t);ledge(m,q,t,true,7,4,[],[]);
      ledge(m,p,q,false,4,22,[1,2,4,5,8,9,12,13,16,17,19,20],[6,15]);
      ledge(m,t,r,true,3,21,[],[3,10,17]);
    }
    if(!m.near||i===1||i===2)continue;
    const a=Math.atan2(q[1]-p[1],q[0]-p[0]);
    const n=i?10:4;
    for(let k=0;k<n;k++){
      const t=(k+.59)/n,u=p[0]+(q[0]-p[0])*t,b=p[1]+(q[1]-p[1])*t;
      m.frame(u,b,a,()=>{
        for(const z of k%3===1?[-5.7]:[-2.981,-9.086]){
          const h=25.12+.24*cos(k*4.8+z);
          m.box(0,z,1.896,.94,y-.04,h,stone,5);
          m.box(0,z,2.041,1.096,h-.13,h+.049,grey);
          m.rect(0,z,2.021,1.066,h+.049,y-.041);
          for(const s of pair)m.box(.469*s,z,.483,.44,h,h+.25,clay);
        }
      });
    }
  }
}
