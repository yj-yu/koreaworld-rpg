// Three modern cultural and commercial buildings in Pyongyang, in metres.
// +Z faces Sungri Street, the health complex forecourt and the hill approach.
import { PI, TAU, sin, cos, hypot, abs, min, max, round, mix, TEX, tint } from './model-kit.mjs';

const both=[-1,1],white=0xffffff,ivory=0xf6f1dd,stone=0xd7cdb9,granite=0xb2a99b;
const aluminium=0xcaccc4,grey=0x817c73,ash=0x9f9787,graphite=0x4e5155,iron=0x364147;
const bronze=0x764633,gilt=0xe5bb6d,red=0xb13227,coral=0xe6a284;
const spruce=0x327458,turquoise=0x6a9181,glass=0x506772,night=0x263644;
const hedge=0x547247,grass=0x889651;
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const bays=(w,n)=>list(n,i=>w*((i+.5)/n-.5));
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const store=patch(3,3,164,28),banner=patch(173,2.5,79.7,28.6),frieze=patch(3,57.6,129,8.1);
const show=[patch(3,69,61,54),patch(68,69,63,54)],lamp=patch(239,37,12,27);
const roundel=patch(137,70,52,52),grille=patch(195,70,57,53),etched=patch(124,128,128,46);
const flower=patch(137,36,46,30),book=patch(3,127,116,47);
const redLamp=patch(189,39,15,22),amberLamp=patch(215,39,15,22);
const pane=list(5,i=>patch(51*i+2.5,180,45.9,72.5));
function panel(m,x,z,w,y,h,c,map){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],
    c,map?TEX.tower:0,map??undefined);
}
function along(m,[x,z],[u,v],f){
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>f(hypot(u-x,v-z)));
}
function walk(m,x,z,w,d,top,c=stone,y=-.36){
  m.box(x,z,w,d,y,top,c);
  m.tread(x,z,w,d,top);
}
function paving(m,x,z,w,d,y,c=stone,tile=1.12){
  if(m.near)m.wall([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],
    c,TEX.paving,w/tile,d/(tile*.78));
}
// The high edge of each flight is at z. Keep a separate, flat tread where
// each riser ends, including where a landing meets the adjoining pavement.
function flight(m,x,z,w,d,bottom,top,count,c=stone){
  for(let i=0;i<count;i++){
    const t=top-(top-bottom)*i/count,v=z+d*(i+.5)/count;
    walk(m,x,v,w,d/count,t,c,bottom-.269);
    if(m.near){
      panel(m,x,v+d/(2*count)+.019,w-.02,t-.055,.036,tint(c,1.139));
      for(const u of bays(w,max(1,round(w/1.61))))panel(m,x+u,v+d/(2*count)+.018,.033,t-.131,.106,ash);
    }
  }
}
function stem(m,x,z,r,y,t,c,block=true){
  if(m.near)m.disc(x,z,r,y,t,c,12);
  else m.box(x,z,1.884*r,1.884*r,y,t,c);
  if(block)m.rect(x,z,2*r,2*r,t,y>1?y:undefined);
}
function faceBlock(m,x,z,w,d,y,h,c){
  m.box(x,z,w,d,y,y+h,c);
  m.rect(x,z,w,d,y+h,y>1?y:undefined);
}
function shell(m,ring,y,t,c,cap=c){
  const point=(p,h)=>[p[0],h,p[1]];
  const center=ring.reduce(([u,v],[x,z])=>[u+x/ring.length,v+z/ring.length],[0,0]);
  for(let i=0;i<ring.length;i++){
    const p=ring[i],q=ring[(i+1)%ring.length];
    m.face(point(p,y),point(q,y),point(q,t),point(p,t),c);
    m.tri(point(center,t),point(p,t),point(q,t),cap);
    if(y>0)m.tri(point(center,y),point(p,y),point(q,y),tint(c,.721));
  }
}
function bevel(x,z,w,d,k){
  const a=x-w/2,b=x+w/2,f=z-d/2,g=z+d/2;
  return [[a+k,g],[b-k,g],[b,g-k],[b,f+k],[b-k,f],[a+k,f],[a,f+k],[a,g-k]];
}
function entrance(m,x,z,w,y,h,n){
  if(!m.near){
    panel(m,x,z+.225,w,y,h,glass);
    return;
  }
  m.box(x,z,w,.174,y,y+h,night);
  const width=(w-.238)/n;
  for(const u of bays(w-.238,n)){
    panel(m,x+u,z+.117,width-.092,y+.071,h*.743,glass);
    panel(m,x+u,z+.119,width-.092,y+h*.793,h*.173,0x49595d);
    if(!m.near)continue;
    m.box(x+u-width/2,z+.128,.093,.113,y+.041,y+h-.031,aluminium);
    m.box(x+u,z+.142,width-.019,.077,y+.03,y+.216,grey);
    m.box(x+u,z+.157,width-.023,.088,y+h*.747,y+h*.798,ash);
    panel(m,x+u,z+.162,width-.178,y+.272,h*.648,0x768b93,etched);
    m.box(x+u+width*.34,z+.227,.043,.131,y+.814,y+1.519,gilt);
  }
  for(const s of both)m.box(x+s*(w-.117)/2,z+.036,.188,.31,y,y+h+.102,aluminium);
  m.box(x,z+.141,w+.078,.28,y+h-.038,y+h+.133,ivory);
}
function yardLight(m,x,z,y,h=3.246){
  stem(m,x,z,.132,y-.182,y+.351,granite);
  m.box(x,z,.097,.096,y+.291,y+h,iron);
  m.rect(x,z,.161,.164,y+h);
  m.box(x,z,.318,.322,y+h-.161,y+h+.321,ivory);
  m.ring(x,z,.354,.354,y+h+.318,.092,.092,y+h+.543,iron,6);
  if(m.near)for(let i=0;i<4;i++)m.frame(x,z,i*PI*.5,()=>{
    panel(m,0,.183,.23,y+h-.098,.368,white,lamp);
    m.box(0,.173,.334,.061,y+h+.162,y+h+.211,iron);
  });
}
function greenCrown(m,x,y,z,w,h,d,c,n=7){
  const p=(i,t)=>{
    const a=i*TAU/n,r=.938+.089*sin(a*3+x+z);
    return [x+r*w*cos(a),y+h*(t+.077*sin(a*2.27)),z+r*d*sin(a)];
  };
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=p(i,-.441),b=p(j,-.441),q=p(j,.346),u=p(i,.346);
    m.tri([x-.065*w,y+h,z+.078*d],q,u,tint(c,1.043+.086*sin(i*7.24)));
    m.face(a,b,q,u,c);
    m.tri([x+.184*w,y-h,z-.062*d],a,b,tint(c,.828));
  }
}
function tree(m,x,z,y,h,w,seed=0){
  const p=[x,y-.431,z],q=[x-.091*w,y+.498*h,z+.086*w],c=0x6a5441;
  m.beam(p,q,.059*h,c,6);
  m.rect(x,z,.072*h,.072*h,y+.5*h);
  if(!m.near){
    greenCrown(m,x,y+.579*h,z,w,.265*h,w,hedge,7);
    greenCrown(m,x,y+.823*h,z,.642*w,.189*h,.676*w,0x658043,6);
    return;
  }
  for(let j=0;j<6;j++){
    const a=j*2.399+seed,r=(.561-.048*j)*w;
    const u=x+r*sin(a),v=z+r*cos(a),k=y+h*(.5+.063*j);
    if(m.near){
      const b=mix(q,p,.078*(j%4));
      m.beam(b,[u,k,v],.031*h,c,5);
    }
    greenCrown(m,u,k,v,.573*w,h*.179,.569*w,[0x658043,0x43683d,0x547848][j%3],m.near?8:5);
  }
  greenCrown(m,x,y+.88*h,z,.499*w,.142*h,.477*w,hedge,m.near?7:5);
}
function shrub(m,x,z,y,w,h=.673,d=w,c=hedge){
  greenCrown(m,x,y+.77*h,z,w,h,d,c,m.near?8:6);
  m.rect(x,z,w*1.56,d*1.54,y+h*1.531);
}
function conifer(m,x,z,y,h,w){
  stem(m,x,z,.153,y-.476,y+.4*h,0x684f38);
  if(!m.near){
    m.ring(x,z,w,w,y+h*.168,.102,.107,y+h*1.029,0x386047,6,null);
    return;
  }
  for(let k=0;k<5;k++){
    const r=w*(1-.151*k),t=y+h*(.186+k*.122);
    m.ring(x,z,r,r,t,.132,.13,t+.346*h,k%2?0x386047:0x426548,9,null,k*.241);
    for(let j=0;j<7;j++){
      const a=j*TAU/7+k*.238;
      const v=(u,b,d)=>[x+r*u*sin(a+d),t+b*r,z+r*u*cos(a+d)];
      const c=j%2?0x385f42:0x477354;
      m.tri(v(1.106,-.094,0),v(.657,.149,-.533),v(.287,.473,0),c);
      m.tri(v(1.106,-.094,0),v(.287,.473,0),v(.773,.082,.387),tint(c,.814));
    }
  }
}

// Department Store No. 1. The footprint is a wedge, 59 m across at the
// glazed south entrance and just 44 m across at the opposite end.
const east=x=>28.786-.06818*x,west=x=>-23.501+.09512*x;
function storeOutline(inset){
  const a=-43.173+inset,b=49.914-inset,k=.971;
  const u=east(a)-inset,v=east(b)-inset,p=west(a)+inset,q=west(b)+inset;
  return [[a+k,u],[b-k,v],[b,v-k],[b,q+k],[b-k,q],[a+k,p],[a,p+k],[a,u-k]];
}
function storeBand(m,w,y,h,seed){
  // The two long elevations have low strip windows, separated into wide
  // bays. The last storey recedes behind a broad metal-edged parapet.
  const n=max(1,round(w/9.21)),d=w/n;
  for(const [i,x] of bays(w,n).entries()){
    const k=sin(4.14*i+seed);
    panel(m,x,.043,d-.721,y,h,tint(0x52646b,1+.134*k));
    if(!m.near)continue;
    for(let j=0;j<5;j++){
      const u=x+(j-2)*(d-.742)/5,t=(d-.742)/5;
      if((i*3+j*7+seed)%19===0)panel(m,u,.074,t-.044,y+.045,h-.08,0xa88f73,pane[4]);
      m.box(u-t/2,.109,.072,.118,y+.019,y+h-.026,j%2?aluminium:ash);
      if((i+j+seed)%9===0)panel(m,u,.074,t-.132,y+h*.536,h*.402,0x879395);
    }
    m.box(x,.129,d-.493,.277,y-.067,y+.052,ivory);
    m.box(x,.112,d-.558,.254,y+h-.048,y+h+.086,aluminium);
    m.box(x-d/2,.066,.696,.116,y-.011,y+h+.017,0xccc8bd);
  }
}
function storeArcade(m,w,front){
  const n=10,d=(w-2.46)/n;
  const wall=-2.239;
  for(let i=0;i<=n;i++){
    const x=d*(i-n/2);
    faceBlock(m,x,-.318,.964,.887,.122,9.332,0x515354);
    if(!m.near)continue;
    m.box(x,-.304,1.022,.955,.121,.424,0x696c6a);
    m.box(x,-.327,1.069,.964,9.177,9.582,graphite);
    const signs=front?i===4||i===8:i===2||i===6;
    if(signs)panel(m,x,.179,.556,1.185,.874,0xd7c49e);
    for(let j=0;j<6;j++)panel(m,x,.154,.914,.918+1.342*j,.028,0x3c4040);
  }
  for(let i=0;i<n;i++){
    const x=d*(i+.5-n*.5);
    if(i===2||i===7)entrance(m,x,wall,d-.817,.18,4.289,6);
    else{
      const quiet=front?i===1||i===6:i===1||i===4||i===6||i===8;
      if(quiet)panel(m,x,wall+.065,d-.302,.377,4.124,0x9aa3a6,etched);
      else panel(m,x,wall+.065,d-.302,.377,4.124,0xd6d3cd,show[(i+(front?1:0))%2]);
      if(m.near){
        m.box(x,wall+.068,d-.039,.112,.164,.513,granite);
        for(const u of bays(d-.15,4))m.box(x+u,wall+.126,.068,.134,.43,4.561,aluminium);
        m.box(x,wall+.237,d-.058,.334,4.382,4.544,aluminium);
      }
    }
    if(m.near)panel(m,x,wall+.084,d-.224,6.411,2.381,0xb0c1bd,etched);
  }
  m.box(0,-1.537,w,2.384,4.68,6.257,aluminium);
  panel(m,0,-.319,w-.023,4.879,.931,0x555d61);
  if(m.near){
    for(const x of bays(w,10))panel(m,x,-.291,w/10,4.837,.361,white,frieze);
    m.box(0,-.317,w+.049,.373,5.933,6.176,spruce);
    m.box(0,-.356,w+.032,.166,6.172,6.297,ivory);
  }
  if(front)return;
  // The blank screen and inlaid medallion are visible from the square.
  m.box(5.252,-.078,4.331,.501,5.528,8.943,ash);
  panel(m,5.252,.208,4.021,5.717,3.097,0x272d30);
  m.box(31.227,-.02,3.337,.469,.14,9.315,grey);
  panel(m,31.227,.262,2.519,5.121,2.517,ivory,roundel);
  m.rect(31.227,-.021,3.339,.469,9.322);
}

function departmentEnd(m,south){
  const w=south?24.317:18.492,d=south?8.375:2.683;
  const k=w/2;
  // Recessed entrance, flanking wall returns, and the short overhanging
  // balcony. The largest curtain wall faces south down the cross street.
  faceBlock(m,0,-(d+1.813)/2,w,d-1.813,-.612,31.519,ivory);
  for(const s of both){
    faceBlock(m,s*(k-1.445),-.848,2.896,1.953,-.342,9.016,0xbfc2bd);
    faceBlock(m,s*w*.232,-.649,.736,1.333,.135,8.508,graphite);
    if(m.near){
      for(let j=0;j<8;j++)panel(m,s*(k-1.455),.158,2.798,.521+j*.559,.124,grey);
      m.box(s*w*.231,-.577,.756,1.373,.147,.498,granite);
    }
  }
  entrance(m,0,-1.694,w*.403,.178,4.389,south?6:4);
  m.rect(0,-1.677,w*.415,.316,4.588);
  m.box(0,-.547,w+.91,3.255,4.714,6.387,ivory);
  panel(m,0,1.123,w+.889,5.081,.877,0x777b79);
  if(m.near){
    m.box(0,.983,w+1.034,.417,6.085,6.364,spruce);
    for(const x of bays(w+.787,3))panel(m,x,1.154,(w+.787)/3,4.849,.352,white,frieze);
    for(const x of bays(w-2.08,7)){
      panel(m,x,-1.595,(w-2.11)/7-.184,6.506,2.136,glass);
    }
  }
  const q=bevel(0,-1.017,w,2.424,1.034);
  shell(m,q,8.653,30.647,0xdedcd6);
  shell(m,q.map(([x,z])=>[x*.989,z-.037]),10.533,29.014,0x6c8587);
  const span=w-2.086;
  if(south){
    panel(m,0,.225,13.323,8.678,1.831,white,store);
    m.box(0,-.044,8.786,.226,6.506,8.562,0x79261d);
    panel(m,0,.113,8.662,6.549,1.985,white,banner);
  }
  for(const [a,b] of [[q[0],q[1]],[q[1],q[2]],[q[7],q[0]]]){
    along(m,a,b,d=>{
      const n=d>4?(south?7:5):1;
      for(const [i,x] of bays(d,n).entries()){
        panel(m,x,.04,d/n-.048,10.586,18.369,i%3?0x537079:0x60808b);
        if(!m.near)continue;
        for(let k=0;k<5;k++){
          const y=10.607+k*3.655;
          panel(m,x,.077,d/n-.209,y+.033,3.453,0x728988,etched);
          panel(m,x,.114,d/n-.217,y+2.757,.719,0x3d545c);
          for(const dz of [2.697,3.415])m.box(x,.178,d/n-.113,.134,y+dz,y+dz+.074,aluminium);
        }
      }
      if(m.near)for(let i=0;i<=n;i++){
        const x=d*(i/n-.5);
        const r=n>1&&(i===2||i===n-2)?.291:.141;
        m.box(x,.137,r,.231,10.526,29.094,aluminium);
        panel(m,x,.273,r*.57,10.622,18.285,ivory);
      }
    });
  }
  m.box(0,-1.491,span+.683,2.633,30.565,32.681,ivory);
  if(m.near)for(let i=0;i<4;i++){
    panel(m,0,.226,w-2.243,29.216+i*.39,.034,0xb6b6ad);
  }
}
function rooftop(m,x,z,y,w,d,h){
  const plate=bevel(x,z,w,d,1.33);
  shell(m,bevel(x,z,w-2.841,d-2.825,.827),y,y+h-1.134,0xe5e0d9);
  for(const s of both)m.frame(x,z,s<0?PI:0,()=>{
    panel(m,0,d/2-1.356,w-5.223,y+1.195,h-2.747,0x39484e);
    if(m.near)for(const u of bays(w-4.892,max(2,round(w/3.782)))){
      m.box(u,d/2-.914,.378,.941,y+.824,y+h-.915,ivory);
    }
  });
  for(const s of both)m.frame(x,z,s*PI/2,()=>{
    panel(m,0,w/2-1.361,d-3.994,y+1.217,h-2.544,0x283844);
    if(m.near)for(const u of bays(d-4.084,7)){
      m.box(u,w/2-1.286,.073,.203,y+1.247,y+h-1.202,iron);
    }
  });
  shell(m,plate,y,y+1.276,0xe6e1db);
  shell(m,plate,y+h-1.414,y+h,0xe8e3db,0x89958c);
  if(m.near){
    shell(m,bevel(x,z,w+.123,d+.109,1.384),y+h-.227,y+h-.044,spruce);
    shell(m,bevel(x,z,w+.149,d+.121,1.358),y+1.134,y+1.348,turquoise);
  }
}
function pediment(m,x,z,y,w,d){
  // Shallow stepped gables cap the two rooftop stair towers.
  m.box(x,z,w,d,y-2.403,y+.641,0xdcd5cd);
  for(const s of both)m.frame(x,z,s===1?0:PI,()=>{
    const v=d/2+.026;
    m.tri([-w/2,y+.62,v],[w/2,y+.62,v],[0,y+2.921,v],0xc1b8ad);
    for(const k of both){
      const a=[0,y+2.932,v],b=[w*.371*k,y+1.126,v],c=[w*.51*k,y+1.119,v];
      for(const [h,r,color] of [[0,.421,ivory],[.242,.223,turquoise]]){
        const lift=([x,y,z])=>[x,y+h,z];
        m.beam(lift(a),lift(b),r,color);m.beam(lift(b),lift(c),r,color);
      }
    }
    m.box(0,v,w*.972,.346,y+.389,y+.657,ivory);
  });
  for(const s of both)m.face([x,y+2.915,z+d/2],[x+w*.501*s,y+.619,z+d/2],
    [x+w*.501*s,y+.619,z-d/2],[x,y+2.915,z-d/2],0x738776);
  m.beam([x,y+3.077,z-d/2],[x,y+3.077,z+d/2],.314,turquoise);
  // The ridge has short upturned finials on the two end faces.
  for(const s of both)m.disc(x,z+s*d/2,.153,y+3.012,y+3.573,graphite,6);
}

export function storeOne(m){
  const ring=storeOutline(.283);
  const ground=storeOutline(2.549);
  shell(m,ground,-.811,9.576,0x45545a);m.block(ground,9.576);
  shell(m,ring,9.403,27.632,0xd9d9d2);
  shell(m,storeOutline(1.829),27.339,30.497,0xb9b8b3);
  const bands=[[9.354,11.992],[14.418,17.149],[19.544,22.228],[24.707,27.296],[30.233,32.661]];
  for(const [y,t] of bands){
    shell(m,storeOutline(y>30?-.227:.052),y,t,0xebe9e2,y>30?0x939c98:ivory);
    if(m.near){
      const k=y>30?-.337:-.021;
      shell(m,storeOutline(k),t-.161,t-.031,y>30?spruce:0xb2b1ab);
    }
  }
  const outer=storeOutline(0);
  for(const [a,b] of [[0,1],[4,5]]){
    along(m,outer[a],outer[b],w=>{
      walk(m,0,.825,w+3.812,7.438,.151,granite);
      paving(m,0,.841,w+3.781,7.391,.176,0xcdc7b8,1.39);
      storeArcade(m,w,a===0);
      m.rect(0,-2.164,w-.491,.367,4.65);
    });
    along(m,ring[a],ring[b],w=>{
      for(const [i,y] of [12.001,17.145,22.231].entries())storeBand(m,w,y,2.407,i*7+a);
      if(m.near){
        for(let j=0;j<4;j++)for(const x of bays(w,round(w/2.04))){
          panel(m,x,.289,.031,bands[j][0]+.158,bands[j][1]-bands[j][0]-.412,0xc6c6be);
        }
      }
    });
    const back=storeOutline(1.829);
    along(m,back[a],back[b],w=>{
      for(const x of bays(w,20))panel(m,x,.072,2.496,27.615,2.106,white,pane[1]);
    });
  }
  for(const [a,b] of [[2,3],[6,7]]){
    along(m,ring[a],ring[b],w=>{
      const south=a===6;
      for(const s of both){
        const width=south?15.696:11.415;
        m.frame(s*(w/2-width/2),0,0,()=>{
          for(const y of [12.001,17.145,22.231])storeBand(m,width,y,2.395,3);
          panel(m,0,-1.492,width-.338,27.46,2.134,glass);
          m.box(0,-1.307,width,1.84,4.71,6.303,ivory);
          if(m.near)for(const x of bays(width,2)){
            panel(m,x,-.356,width/2-.102,4.895,.769,white,frieze);
            panel(m,x,-2.184,width/2-.343,.511,3.662,0xd2ccc2,x>0?etched:show[0]);
          }
        });
      }
    });
  }
  for(const s of both)m.frame(s<0?-51.063:52.119,s<0?1.04:2.762,s<0?PI/2:-PI/2,()=>{
    walk(m,0,-1.857,s<0?36.042:31.132,11.987,.113,granite);
    paving(m,0,-1.857,s<0?36.031:31.119,11.93,.142,0xc8c1b5,.947);
    departmentEnd(m,s<0);
  });
  rooftop(m,-37.718,1.073,31.891,27.697,24.814,5.217);
  rooftop(m,-37.718,1.073,36.889,27.738,24.912,4.702);
  rooftop(m,24.109,2.824,32.539,31.534,18.742,3.491);
  pediment(m,-42.956,1.073,42.012,11.469,17.136);
  pediment(m,43.516,2.777,36.144,11.031,14.921);
  if(m.near){
    m.box(0,0,7.239,5.17,32.521,33.648,0xc4c1ad);
    for(const x of bays(6.04,4))m.disc(x,0,.48,33.601,34.055,aluminium,9);
    for(const x of [-50.11,-47.328,-28.221])m.disc(x,-5.89,.061,41.353,44.623,grey,6);
  }
  // Keep the street setbacks and the mapped subway stair on the corner clear.
  for(const x of [-31.747,-14.235,6.796,27.901,43.581]){
    const z=east(x)+6.514;
    tree(m,x,z,.012,7.312+.743*cos(x),3.262+.52*sin(x),x);
    m.box(x,z,2.01,1.634,-.211,.123,granite);
    m.box(x,z,1.745,1.427,.104,.183,0x736352);
  }
  for(const x of [-29.754,-9.131,11.763,33.121])yardLight(m,x,west(x)-6.061,.037,4.219);
  for(const s of both)for(let i=0;i<8;i++){
    const z=s*(4.167+2.617*i);
    m.box(-63.298,z,.148,.194,-.217,.526,0xb9bbad);
    m.rect(-63.298,z,.156,.193,.562);
    if(m.near)m.box(-63.298,z,.164,.204,.374,.424,white);
  }
}

// Changgwangwon. Three very different sections surround the garden.
// Coordinates follow the mapped radiused hall, pool court and lap pool.
const alabaster=0xe5dbbd,cream=0xf0e7cf,ochre=0xb39f7f,plaster=0xd5c9ac;
function rotunda(m){
  const cx=-85.653,cz=18.033,n=64,d=TAU/n;
  const pt=i=>[cx+34.136*sin(i*d),cz+34.136*cos(i*d)];
  m.block(list(n,pt),22.323);
  m.frame(cx,cz,0,()=>{
    const layer=(r,b,y,c,t=null)=>m.ring(0,0,r,r,b,r,r,y,c,n,t,d*.5);
    layer(33.512,-1.783,22.08,alabaster,ash);
    layer(33.726,-1.73,1.077,granite);
    layer(33.976,4.995,5.636,ivory);
    layer(33.918,21.531,22.205,cream,plaster);
    if(m.near){
      layer(33.928,4.838,5.036,grey);
      layer(33.702,17.616,17.79,ochre);
      layer(33.678,18.995,19.185,ivory);
      layer(34.11,21.324,21.561,ochre);
      layer(33.226,22.181,22.362,granite,0xaea999);
      m.ring(0,0,27.813,27.813,22.223,18.752,18.752,22.762,0xc8c4b7,48);
      m.disc(0,0,5.295,22.736,23.446,ash,24);
      m.ring(0,0,5.338,5.338,23.421,2.962,2.962,24.042,glass,24);
    }
    for(let i=0;i<n;i++)m.frame(0,0,-i*d,()=>{
      const visible=i>2&&i<n-2;
      if(visible&&!m.near)panel(m,0,33.534,1.953,1.77,2.194,white,pane[(i*4+3)%5]);
      for(let j=0;j<3;j++){
        const y=6.207+3.907*j;
        panel(m,0,33.517,1.148,y,2.037,white,pane[(j*2+i)%5]);
        if(m.near){
          panel(m,0,33.498,1.301,y-.081,2.229,ochre);
          m.box(0,33.671,1.234,.449,y-.099,y+.014,cream);
        }
      }
      // A second angular frame keeps the rhythm of the projecting piers
      // exactly halfway between adjacent window axes.
      m.frame(0,0,-d*.5,()=>{
        m.box(0,33.656,1.417,.997,5.428,22.635,cream);
        if(!m.near)return;
        panel(m,0,34.193,1.073,5.683,16.677,alabaster);
        panel(m,0,34.218,.953,5.867,16.309,cream);
        m.box(0,34.083,1.453,.329,5.494,5.8,ivory);
        m.box(0,34.041,1.472,.321,22.317,22.682,ivory);
        if(visible)m.box(0,33.493,.513,.893,1.016,5.004,plaster);
      });
      if(!m.near)return;
      panel(m,0,33.582,1.714,18.566,.478,white,grille);
      panel(m,0,33.582,1.671,19.226,.181,ochre);
      panel(m,0,33.545,1.344,16.512,.075,cream);
      panel(m,0,33.545,1.344,12.523,.075,cream);
      panel(m,0,33.545,1.344,8.644,.075,cream);
      m.frame(0,0,-d*.5,()=>panel(m,0,34.225,1.147,17.981,1.231,white,roundel));
      if(visible){
        m.box(0,33.512,2.321,.161,1.612,4.186,cream);
        panel(m,0,33.624,1.953,1.77,2.194,white,pane[(i*4+3)%5]);
        panel(m,0,33.732,.734,.383,.402,graphite);
        m.box(0,33.649,2.366,.522,4.074,4.215,ivory);
        m.box(0,33.666,2.299,.453,1.592,1.693,ivory);
      }
    });
    // Weather hood over the central five bays, open to the side at grade.
    walk(m,0,34.936,16.81,6.277,.513);
    paving(m,0,34.944,16.775,6.196,.54,0xd5c8ae);
    flight(m,0,38.074,16.809,1.862,.012,.513,3);
    for(const s of both){
      faceBlock(m,s*8.633,35.447,.514,8.757,-.202,.951,granite);
      m.box(s*8.633,35.463,.619,8.81,.693,.856,cream);
      for(const x of [3.77,7.074]){
        stem(m,x*s,36.432,.484,.448,5.383,alabaster);
        if(m.near){
          m.disc(x*s,36.432,.596,.464,.817,granite,12);
          m.disc(x*s,36.432,.557,4.743,5.147,plaster,12);
        }
      }
    }
    for(const u of [-5.502,0,5.502])entrance(m,u,33.681,5.374,.512,3.881,4);
    faceBlock(m,0,33.113,16.58,1.067,.502,4.521,iron);
    m.box(0,34.696,17.77,6.921,4.83,5.607,cream);
    m.box(0,34.744,17.921,7.018,5.447,5.734,plaster);
    if(m.near){
      panel(m,0,38.191,17.391,4.93,.453,white,frieze);
      for(const u of bays(13.6,4))m.box(u,36.544,.62,.52,4.743,4.892,ivory);
    }
  });
  // Stair tower. Thin slots at the cap and a recessed dark return all
  // the way down to the low foyer break up the two projecting cheeks.
  m.frame(-56.742,18.224,0,()=>{
    faceBlock(m,0,0,13.476,14.376,-.675,27.777,plaster);
    m.box(-2.683,0,8.127,14.617,26.881,29.43,alabaster);
    m.box(3.711,0,5.873,13.813,26.755,27.735,cream);
    faceBlock(m,5.775,0,4.834,12.137,-.737,27.739,ochre);
    for(const s of both){
      m.frame(0,s*7.312,s<0?PI:0,()=>{
        panel(m,-2.672*s,.034,7.867,27.241,1.833,alabaster);
        for(const u of bays(5.347,5))panel(m,-2.631*s+u,.067,.419,27.739,.86,iron);
        m.box(4.676*s,-.163,1.997,.682,-.172,27.869,cream);
        if(m.near){
          for(let k=0;k<20;k++)panel(m,-.149,.031,12.889,6.711+.985*k,.046,ochre);
          panel(m,1.496*s,.047,1.087,16.042,11.177,ash);
        }
      });
      m.box(7.942,s*5.221,.682,2.809,.358,27.221,plaster);
    }
    m.frame(8.231,0,-PI/2,()=>{
      panel(m,0,.023,9.446,6.422,18.784,plaster);
      panel(m,0,.069,7.251,24.864,1.16,white,grille);
      if(m.near)for(let k=0;k<14;k++)panel(m,0,.053,8.963,9.851+k*1.056,.074,ochre);
    });
  });
}

function inkLoop(m,x,z,y,w,h,k,c){
  const n=m.near?16:9;
  const rim=(i,d=0,b=0)=>[x+sin(TAU*i/n)*(w/2-d),y+cos(TAU*i/n)*(h/2-d),z+b];
  for(let i=0;i<n;i++){
    m.face(rim(i),rim(i+1),rim(i+1,k),rim(i,k),white,TEX.tower,redLamp);
    if(m.near){
      m.face(rim(i),rim(i+1),rim(i+1,0,-.14),rim(i,0,-.14),tint(c,.715));
      m.face(rim(i,k),rim(i+1,k),rim(i+1,k,-.14),rim(i,k,-.14),tint(c,.66));
    }
  }
}
// The three large roof letters stand free of a backing board.
function bathLetters(m){
  const glyph=(x,s)=>{
    const stroke=(...pts)=>{
      for(let i=2;i<pts.length;i+=2){
        const p=j=>[x+pts[j],11.305+pts[j+1],27.336];
        const a=p(i-2),b=p(i);
        m.beam(a,b,.263,red,4);
        const dx=b[0]-a[0],dy=b[1]-a[1],r=.12/hypot(dx,dy);
        const point=([x,y,z],s)=>[x-s*dy*r,y+s*dx*r,z+.154];
        m.face(point(a,-1),point(b,-1),point(b,1),point(a,1),white,TEX.tower,redLamp);
      }
    };
    const loop=(u,v,w,h)=>inkLoop(m,x+u,27.469,11.305+v,w,h,.244,red);
    if(m.near){
      for(const a of both){
        m.box(x+a*.912,27.102,.109,.115,10.235,14.287,grey);
        m.beam([x+a*.912,13.922,27.106],[x+a*.912,10.417,24.324],.087,grey,4);
      }
    }
    if(s===0){
      stroke(-1.014,3.328,-.494,3.244);
      stroke(-1.717,2.952,.197,2.952);
      stroke(-.689,2.93,-1.15,2.248,-1.727,1.774);
      stroke(-.818,2.59,.135,1.937);
      stroke(.697,3.507,.697,1.327);
      stroke(.649,2.403,1.439,2.403);
      loop(-.076,.687,2.056,1.157);
    }else if(s===1){
      stroke(-1.703,3.184,.029,3.184,-.119,2.189);
      stroke(-.872,2.54,-.872,1.855);
      stroke(-1.899,1.819,.543,1.89);
      stroke(.796,3.495,.796,1.303);
      stroke(.731,2.434,1.461,2.434);
      loop(-.071,.676,2.068,1.149);
    }else{
      loop(-.656,2.804,1.506,1.084);
      stroke(-1.877,1.947,.758,2.04);
      stroke(-.626,2.009,-.626,1.175);
      stroke(.29,1.466,1.317,1.466);
      stroke(1.231,3.612,1.231,.87);
      stroke(-1.024,.886,-1.024,.138,1.412,.138);
    }
  };
  for(const u of [11.417,12.974])m.box(-2.476,27.048,30.511,.112,u,u+.074,iron);
  for(let i=0;i<3;i++)glyph(-2.416+(i-1)*8.825,i);
}
function bathCourt(m){
  // The small open-air pool sits in an actual hole in the OSMap relation.
  m.box(-1.957,6.168,23.27,11.798,-.685,.557,stone);
  for(let i=0;i<2;i++){
    const z=i?.732:11.996;
    m.frame(-1.952,z,i?0:PI,()=>{
      for(const x of bays(22.704,8)){
        panel(m,x,.051,2.407,1.001,3.177,i?0x89877e:glass);
        panel(m,x,.068,1.413,3.119,.484,night);
        if(m.near){
          m.box(x+1.268,.096,.318,.552,4.912,10.074,alabaster);
          panel(m,x,.054,1.872,5.878,1.919,white,pane[1]);
          panel(m,x,.069,1.128,8.419,.944,white,roundel);
        }
      }
      m.box(0,.101,23.113,.537,4.239,4.845,plaster);
    });
    m.frame(i?-13.586:9.617,6.289,i?-PI*.5:PI*.5,()=>{
      for(const x of bays(10.621,5)){
        panel(m,x,.229,2.053,.944,2.951,white,pane[2]);
        m.box(x,.232,2.118,.392,3.972,4.379,ivory);
      }
    });
  }
  m.box(-1.936,6.293,18.362,8.126,.478,.661,0x74bccd);
  if(m.near){
    for(const x of [-11.221,7.365])m.box(x,6.217,.433,8.911,.579,1.618,0x9ac8d9);
    for(const z of [2.011,10.573])m.box(-1.933,z,18.475,.478,.488,1.61,0xb0dfeb);
    for(const x of [-2.346,-1.537]){
      m.box(x,9.402,.076,.087,.632,2.298,aluminium);
      m.beam([x,2.244,9.414],[x,2.071,11.014],.084,aluminium,4);
    }
    for(let j=0;j<5;j++)m.box(-1.941,9.391,.822,.082,.685+j*.284,.754+j*.284,aluminium);
  }
}
function bathFoyer(m){
  // Left and right spans of the connecting vestibule. The front terrace
  // has a roof, but all the gaps between columns remain open to pedestrians.
  for(const [x,z,w,d,y] of [[-2.473,-8.188,62.861,17.802,10.073],
    [-4.201,-19.752,41.912,5.554,8.76],[-23.781,6.362,20.268,11.429,10.092],
    [19.321,6.362,19.476,11.459,10.102],[-2.478,18.139,95.684,12.242,9.358]]){
    faceBlock(m,x,z,w,d,-.883,y+.883,plaster);
    m.box(x,z,w+.166,d+.151,y-.408,y+.096,cream);
    if(m.near)m.box(x,z,w-.905,d-.882,y+.068,y+.254,granite);
  }
  for(const s of both){
    const x=-2.47+s*38.921;
    m.box(x,11.472,20.763,1.378,-.722,9.298,alabaster);
    m.rect(x,11.472,20.789,1.405,9.307);
    m.frame(x+s*4.309,19.632,0,()=>{
      m.box(0,0,14.716,17.692,-.73,7.626,plaster);
      m.rect(0,0,14.716,17.692,7.626);
      for(const a of bays(12.78,4))panel(m,a,8.927,2.119,1.338,4.429,white,pane[0]);
    });
    // Small projecting lobbies either side of the main entry.
    const u=-2.46+s*32.527,e=s<0?31.581:32.177;
    m.frame(u,e,0,()=>{
      faceBlock(m,0,-6.376,13.498,6.431,-.774,9.056,alabaster);
      m.box(0,-4.766,13.619,9.548,6.196,8.412,plaster);
      panel(m,0,.038,13.463,6.622,1.443,cream);
      m.box(0,-4.683,13.849,9.881,8.157,8.562,ivory);
      m.box(0,-4.678,13.759,9.827,6.078,6.282,ivory);
      walk(m,0,-.779,14.047,5.817,.45);
      flight(m,0,2.126,14.021,1.698,.016,.45,3);
      entrance(m,0,-3.096,6.124,.451,3.847,4);
      for(const s of both){
        m.box(s*5.188,-.806,.799,1.177,.383,6.289,cream);
        m.rect(s*5.188,-.806,.799,1.177,6.289);
        panel(m,s*4.832,-3.084,2.912,.924,3.612,white,pane[1]);
        if(m.near){
          m.box(s*5.188,-.813,.943,1.363,.413,.782,granite);
          m.box(s*5.188,-.722,.925,1.291,5.861,6.13,alabaster);
          panel(m,s*5.182,-.193,.506,1.159,4.142,alabaster);
        }
      }
    });
    if(m.near){
      if(s===1)for(const x of bays(39.551,9))panel(m,-4.213+x,-22.611,2.351,4.331,2.466,white,pane[4]);
      m.frame(-2.477+s*31.433,-4.417,s<0?PI/2:-PI/2,()=>{
        for(const x of bays(28.51,8))panel(m,x,.036,1.514,6.481,2.401,white,pane[0]);
      });
    }
  }
  // The thin fascia hides a deeper concrete beam over exposed columns.
  m.box(-2.47,20.222,52.274,16.568,8.654,10.378,alabaster);
  m.box(-2.47,20.601,52.486,16.162,10.096,10.526,ivory);
  m.box(-2.47,20.572,52.468,16.187,8.553,8.972,ivory);
  m.box(-2.47,25.442,52.269,5.823,7.371,8.606,plaster);
  m.box(-2.47,26.08,52.301,5.205,7.135,7.518,cream);
  m.rect(-2.47,25.871,52.129,5.061,10.516,7.134);
  panel(m,-2.47,28.551,51.949,9.366,.34,ochre);
  walk(m,-2.45,27.859,51.936,8.147,.765,0xd3c5ac);
  paving(m,-2.45,27.881,51.893,8.078,.791,0xe6ddc4,1.518);
  flight(m,-2.45,31.931,51.908,3.013,.04,.765,5);
  for(const [i,u] of bays(50.258,12).entries()){
    const x=-2.477+u;
    m.box(x,27.341,1.016,1.67,.727,7.192,cream);
    m.rect(x,27.341,1.016,1.67,7.192);
    if(m.near){
      m.box(x,27.338,1.178,1.852,.757,1.107,ash);
      m.box(x,27.337,1.185,1.859,6.728,7.167,alabaster);
      panel(m,x,28.207,.705,1.299,5.202,alabaster);
      panel(m,x,28.231,.58,1.413,4.953,cream);
      panel(m,x,28.262,.417,2.772,.874,white,lamp);
      panel(m,x,28.243,.517,2.683,1.036,bronze);
    }
    if(i===11)continue;
    const q=x+2.094;
    if(i%2===1){
      panel(m,q,24.304,3.573,1.276,3.672,white,pane[(i+1)%5]);
      if(m.near)m.box(q,24.378,3.702,.356,1.181,1.332,granite);
    }else entrance(m,q,24.379,3.878,.776,4.202,3);
    panel(m,q,24.348,3.712,5.368,1.354,white,etched);
    if(m.near)m.box(q,28.197,4.175,.651,7.506,7.799,ivory);
  }
  if(m.near)for(const u of bays(50.819,8))panel(m,-2.473+u,28.719,6.282,8.649,.318,white,frieze);
  bathCourt(m);
  bathLetters(m);
}

function swimFacade(m,w,n,end){
  const bay=w/n;
  for(const [i,x] of bays(w,n).entries()){
    panel(m,x,.042,bay-.964,6.941,4.978,white,pane[(i+1)%5]);
    panel(m,x,.056,bay-1.241,14.568,1.51,plaster);
    if(m.near){
      m.box(x,.135,bay-1.141,.332,6.468,6.923,cream);
      m.box(x,.126,bay-1.124,.353,12.077,12.399,ivory);
      panel(m,x,.103,bay-1.823,14.973,.824,white,grille);
      panel(m,x,.083,bay-.782,17.031,.37,ochre);
      for(const u of bays(bay-1.06,3))m.box(x+u,.151,.091,.204,6.906,11.995,aluminium);
      for(const s of both)m.box(x+s*(bay-1.236)*.5,.164,.244,.374,14.459,16.113,cream);
      m.box(x,.173,bay-1.191,.432,15.935,16.248,ivory);
    }
    if(!end){
      panel(m,x,.021,bay-1.087,1.553,3.905,white,pane[i%5]);
      if(m.near)m.box(x,.139,bay-.866,.492,1.341,1.562,alabaster);
    }
  }
  for(let i=1;i<n;i++){
    const x=(i/n-.5)*w;
    m.box(x,.384,.748,1.149,.942,18.61,cream);
    if(m.near){
      m.box(x,.646,.387,.695,6.771,18.78,ivory);
      m.box(x,.382,.911,1.32,5.874,6.569,plaster);
    }
  }
  for(const [y,h,c] of [[5.7,.521,alabaster],[12.586,.942,cream],[16.631,.451,ivory],[17.779,.564,cream]]){
    m.box(0,.196,w,.773,y,y+h,c);
  }
}
function swimArena(m){
  m.frame(68.48,2.553,0,()=>{
    faceBlock(m,0,0,44.83,96.517,-1.567,19.664,alabaster);
    m.box(0,0,45.203,97.214,17.697,18.513,cream);
    m.box(0,0,42.412,94.39,18.499,18.634,ash);
    // Shallow concrete barrel roof over the competition pool.
    const n=m.near?12:7;
    const p=(i,s)=>[20.923*(i/n*2-1),18.592+1.329*sin(PI*i/n),46.729*s];
    for(let i=0;i<n;i++){
      m.face(p(i,-1),p(i,1),p(i+1,1),p(i+1,-1),0xbdbbae);
      for(const s of both)m.tri([0,18.562,46.729*s],p(i,s),p(i+1,s),granite);
    }
    if(m.near)for(const x of [-19.218,19.218])for(const z of bays(81.73,8)){
      m.box(x,z,1.033,7.93,18.557,19.027,ochre);
      m.box(x,z,1.116,7.996,18.999,19.218,0xd5d5be);
    }
    for(const s of both){
      // Bent gable returns end in prominent full-height round shafts.
      for(const b of both){
        stem(m,b*19.841,s*48.511,1.768,-.892,19.122,cream);
        if(m.near){
          m.disc(b*19.841,s*48.511,1.839,17.618,18.056,alabaster,12);
          m.disc(b*19.841,s*48.511,1.855,18.876,19.197,ivory,12);
        }
      }
      m.frame(s*22.435,0,-s*PI/2,()=>swimFacade(m,94.348,17,false));
      m.frame(0,s*48.269,s<0?PI:0,()=>{
        swimFacade(m,38.811,7,true);
        faceBlock(m,0,-.074,37.893,3.111,-.572,5.925,plaster);
        for(const x of bays(35.922,9)){
          panel(m,x,1.519,3.522,1.11,3.897,white,pane[0]);
        }
        m.box(0,.132,37.999,3.723,5.242,5.801,cream);
      });
    }
    m.frame(-.65,53.063,0,()=>{
      walk(m,0,-.533,36.113,6.051,.461);
      flight(m,0,2.492,36.075,2.29,.032,.461,3);
      m.box(0,-2.851,36.328,6.128,5.114,5.957,alabaster);
      m.box(0,-2.808,36.58,6.236,5.771,6.116,cream);
      for(const [i,u] of bays(34.136,10).entries()){
        stem(m,u,-.61,.378,.445,5.237,plaster);
        if(m.near){
          m.disc(u,-.61,.457,.423,.884,granite,10);
          m.disc(u,-.61,.435,4.671,5.181,cream,10);
          panel(m,u,.344,3.251,5.328,.314,white,frieze);
        }
        if(i===2||i===6){
          const x=u+2.177;
          entrance(m,x,-3.048,5.025,.464,3.773,4);
          m.rect(x,-3.216,5.123,.491,4.312);
        }
      }
    });
    faceBlock(m,0,-52.723,17.38,10.313,-1.83,8.238,plaster);
    m.box(0,-52.698,17.621,10.713,6.197,6.72,cream);
    m.frame(0,-57.917,PI,()=>{
      for(const u of bays(16.842,5))panel(m,u,.051,2.116,3.415,1.933,white,pane[0]);
      entrance(m,0,.144,3.52,.052,3.018,2);
    });
  });
  faceBlock(m,98.403,2.193,14.101,22.973,-.724,10.191,alabaster);
  m.box(98.412,2.202,14.613,23.307,9.373,9.762,ivory);
  faceBlock(m,109.429,1.842,8.227,13.364,-.811,6.274,plaster);
  m.box(109.422,1.84,8.714,13.781,5.194,5.709,cream);
  m.frame(113.584,1.823,-PI/2,()=>{
    entrance(m,0,.104,5.319,.057,3.282,4);
    for(const u of [-4.861,4.861])panel(m,u,.067,2.443,1.672,1.864,white,pane[4]);
  });
  for(const s of both)m.frame(98.823,2.201+s*11.548,s<0?PI:0,()=>{
    for(const x of bays(11.332,4))for(const y of [1.446,5.549])panel(m,x,.054,1.886,y,2.114,white,pane[3]);
  });
}
// Low bedding strips and the lamps frame the routes to all three doors.
// The parallel service drive and the paths leading down to the shore stay clear.
function bathWalks(m){
  for(const [x,z,w,d] of [[-41.917,48.36,22.943,17.593],[31.837,48.562,14.221,17.738],
    [-105.417,53.16,8.931,4.31],[100.14,42.42,9.336,15.67]]){
    m.box(x,z,w,d,-.893,.253,granite);
    m.box(x,z,w-.566,d-.573,.216,.309,grass);
    m.rect(x,z,w,d,.309);
    for(const u of bays(w-1.411,round(w/3.2))){
      shrub(m,x+u,z+d*.357,.33,1.525,.542,1.057,hedge);
      if(m.near)for(const s of both)greenCrown(m,x+u+s*.346,.761,z+d*.413,.259,.187,.231,s<0?0xe1ac77:0xe37c62,5);
    }
    if(d>6)for(const u of bays(w-3.21,round(w/6.9)))conifer(m,x+u,z-d*.123,.28,3.728+.391*sin(u+z),1.279);
  }
  walk(m,-2.472,46.421,51.886,22.919,.109,0xd5c9b6);
  paving(m,-2.472,46.429,51.859,22.878,.135,0xdbd5c8,1.764);
  for(const u of [-26.628,-21.422,16.439,21.653]){
    m.box(u,45.671,.278,21.478,.117,.146,granite);
    if(m.near)m.box(u+1.203,48.342,.112,16.16,.126,.154,grey);
  }
  for(const [u,v] of [[-96.433,58.353],[-74.671,58.414],[-30.845,38.697],[-28.601,57.693],
    [24.641,38.834],[23.81,57.693],[48.514,58.474],[86.998,58.547]])yardLight(m,u,v,.013,4.643);
}
export function changgwang(m){
  rotunda(m);
  bathFoyer(m);
  swimArena(m);
  bathWalks(m);
  lotusPool(m);
}

// Public statuary in two scales, carved from stepped cross-sections. Hands,
// books, folds and instruments distinguish the figures without facial detail.
function relief(m,x,z,y,h,pose,c,skirt=false){
  if(!m.near){
    m.ring(x,z,h*.139,h*.099,y,h*.102,h*.075,y+h*.824,c,6);
    m.disc(x,z,h*.079,y+h*.82,y+h,c,5);
    return;
  }
  const q=([a,b,d])=>[x+a*h,y+b*h,z+d*h];
  const course=(levels,color,n=7)=>{
    const point=(k,i)=>{
      const [a,b,d,w,e]=levels[k];
      return q([a+w*sin(i*TAU/n),b,d+e*cos(i*TAU/n)]);
    };
    for(let k=1;k<levels.length;k++)for(let i=0;i<n;i++){
      m.face(point(k-1,i),point(k-1,i+1),point(k,i+1),point(k,i),color);
    }
    const last=levels.length-1;
    for(let i=0;i<n;i++)m.tri(q(levels[last]),point(last,i),point(last,i+1),color);
  };
  const drape=tint(c,.932),fold=tint(c,.771);
  const arm=(p,r,k,w=.061)=>{
    m.beam(q(p),q(r),h*(w+.019),c,6);
    m.beam(q(r),q(k),h*w,c,5);
    const [a,b,d]=q(k);
    m.disc(a,d,h*.031,b-.036*h,b+.035*h,c,5);
  };
  for(const s of both){
    const u=s*.104,v=s*.047;
    m.beam(q([u,.047,v]),q([s*.092,.334,v*.677]),h*(skirt?.066:.103),drape,5);
    if(!skirt)m.beam(q([s*.092,.277,v*.677]),q([.063*s,.553,0]),h*.123,drape,6);
    m.box(x+u*h,z+(v+.036)*h,h*.103,h*.173,y-.012*h,y+.071*h,fold);
  }
  if(skirt)course([[0,.275,-.009,.181,.136],[0,.568,0,.097,.093]],drape);
  course([[0,.481,0,.113,.088],[0,.603,.001,.092,.079],[0,.712,.003,.122,.084],
    [0,.791,.001,.143,.074],[0,.833,.004,.071,.056]],c,8);
  course([[0,.807,0,.048,.041],[0,.859,.026,.062,.077],[0,.917,.021,.081,.087],
    [0,.969,.013,.072,.078],[0,1,-.011,.041,.049]],c,7);
  course([[0,.928,-.038,.083,.067],[0,.984,-.017,.063,.074],[0,1.013,-.017,.034,.041]],drape,6);
  if(c!==ivory){
    const collar=([a,b,d])=>q([a,b,d]);
    m.tri(collar([-.068,.832,.065]),collar([.068,.832,.065]),collar([0,.67,.095]),drape);
  }
  const L=[-.123,.769,.002],R=[.123,.769,.002];
  if(pose===1){
    arm(L,[-.229,.892,.077],[-.319,1.095,.139]);
    arm(R,[.204,.842,.045],[.297,.868,.227]);
  }else if(pose===2){
    arm(L,[-.19,.617,.09],[-.223,.449,.163]);
    arm(R,[.204,.621,.083],[.24,.474,.145]);
  }else if(pose===3){
    arm(L,[-.193,.689,.149],[.027,.889,.261]);
    arm(R,[.213,.791,.117],[.109,.938,.372]);
    m.beam(q([0,.899,.076]),q([.17,.976,.452]),h*.042,drape,5);
    m.beam(q([.14,.962,.428]),q([.176,.984,.487]),h*.117,c,7);
  }else if(pose===4){
    arm(L,[-.166,.721,.164],[-.238,.822,.248]);
    arm(R,[.22,.711,.127],[.187,.619,.259]);
    m.beam(q([.062,.838,.113]),q([-.237,.826,.246]),h*.089,drape,6);
    m.beam(q([.191,.611,.258]),q([-.218,.974,.226]),h*.029,c,4);
  }else if(pose===5){
    arm(L,[-.171,.589,.074],[-.102,.707,.202]);
    arm(R,[.163,.578,.059],[.112,.682,.198]);
    m.box(x,z+.218*h,.279*h,.044*h,y+.64*h,y+.789*h,drape);
  }else{
    arm(L,[-.194,.721,.105],[-.23,.834,.194]);
    arm(R,[.197,.739,.114],[.27,.851,.247]);
  }
}
function waterBird(m,y,stag){
  const c=ivory,h=y+.72;
  const beam=(a,b,w)=>m.beam([a[0],h+a[1],a[2]],[b[0],h+b[1],b[2]],w,c,6);
  for(const k of both){
    if(stag){
      beam([k*.234,.196,-.624],[k*.241,-.763,-.739],.119);
      beam([k*.17,.221,.469],[k*.18,-.761,.437],.107);
      beam([k*.059,1.41,.735],[k*.269,1.794,.475],.085);
      beam([k*.202,1.659,.563],[k*.383,1.662,.664],.069);
    }else{
      beam([k*.097,-.102,-.077],[k*.111,-.772,.043],.081);
      m.tri([0,h,-.566],[k*1.042,h+.303,-.831],[0,h+.266,.326],c);
      m.tri([k*.132,h+.088,.313],[k*.987,h+.286,-.732],[k*.614,h+.697,-.771],stone);
    }
  }
  m.ring(0,0,.239,.803,h-.129,.306,.877,h+.341,c,8);
  m.ring(0,-.084,.303,.812,h+.317,.163,.522,h+.47,c,8);
  beam([0,.186,.472],[0,1.282,.748],stag?.299:.152);
  beam([0,1.329,.667],[0,1.294,1.138],stag?.287:.156);
  if(!stag)beam([0,1.308,.992],[0,1.164,1.577],.083);
}
function lotusPool(m){
  // The early brochure shows the jets in operation, later images a much
  // calmer pond. Preserve the game's lake and add only plinths and plants.
  const y=-4.87;
  m.frame(73.149,166.465,0,()=>{
    const n=m.near?30:16;
    m.disc(0,0,4.567,y-2.132,y+.386,granite,n);
    m.rect(0,0,8.233,8.27,y+2.993);
    m.ring(0,0,4.133,4.133,y+.334,4.883,4.883,y+1.366,cream,n);
    m.disc(0,0,4.912,y+1.339,y+1.551,ivory,n);
    m.ring(0,0,2.171,2.171,y+1.541,3.251,3.251,y+2.611,ivory,n);
    m.disc(0,0,2.061,y+2.577,y+2.972,cream,n);
    if(m.near)for(let i=0;i<n;i++)m.frame(0,0,i*TAU/n,()=>{
      m.beam([0,y+.377,4.207],[0,y+1.371,4.899],.258,ivory,5);
      m.tri([-.287,y+1.565,2.391],[.291,y+1.565,2.387],[0,y+2.954,3.453],cream);
    });
    for(let i=0;i<3;i++)m.frame(0,0,i*TAU/3+.377,()=>{
      relief(m,0,.736,y+2.964,3.332+i*.193,1,ivory);
    });
    for(let i=0;i<4;i++)m.frame(0,0,.205+i*PI/2,()=>{
      const r=19.453,l=y+(i===1?.49:0);
      m.disc(0,r,1.597,y-2.152,l+.642,granite,m.near?16:8);
      m.disc(0,r,1.686,l+.601,l+.795,ivory,m.near?16:8);
      m.rect(0,r,2.847,2.849,l+2.746);
      m.frame(0,r,PI,()=>waterBird(m,l+.791,i%2===0));
    });
  });
  if(!m.near)return;
  for(const [x,z,b,w,d] of [[38.391,158.163,y+.5,11.513,15.251],[89.482,141.46,y,13.241,6.17],
    [106.335,164.403,y,9.669,12.257],[31.961,186.917,y+.5,9.554,10.526]]){
    for(let j=0;j<65;j++){
      const a=j*2.399,r=.957*Math.sqrt((j+.5)/65),u=x+w*r*sin(a),v=z+d*r*cos(a);
      const radius=.544+.327*cos(j*5.301);
      const p=i=>[u+radius*sin(i+3.111*a),b+.114+.071*sin(i*2-j),v+radius*cos(i+3.111*a)];
      const color=j%3===1?0x376851:0x456847;
      for(let i=0;i<6;i++)m.tri([u,b+.05,v],p(i),p(i+1),color);
      if(j%7===2){
        m.beam([u,b-.331,v],[u,b+.476,v-.142],.061,hedge,4);
        m.ring(u,v-.143,.057,.058,b+.382,.197,.193,b+.653,0xf6c7be,6,0xffefd1);
      }
    }
  }
}

// Schoolchildren's Palace. Its hill axis, not the modern palace on
// Kwangbok Street. The eastern approach climbs almost ten metres.
const chalk=0xe4d8c9,peach=0xd69c7e,cornice=0x8b4734,terracotta=0x90493e;
const center=5.508,porch=3.817;
function schoolRow(m,w,n,y,row,central=false){
  const bay=w/n;
  for(const [i,x] of bays(w,n).entries()){
    const k=(i*7+row*3+round(w))%5;
    panel(m,x,.086,bay*.581,y,2.258,white,pane[central?0:k]);
    if(central&&row<3){
      panel(m,x,.068,bay*.583,y+2.251,1.792,white,flower);
      if(m.near)for(const a of both){
        const u=x+a*bay*.108;
        m.face([u-.275,y+2.819,.104],[u+.237,y+2.791,.104],
          [u+.159,y+2.932,.179],[u-.144,y+3.119,.174],0xf4e8cf);
      }
    }
    if(!m.near)continue;
    m.box(x,.086,bay*.635,.249,y-.123,y+.024,ivory);
    panel(m,x,.051,bay*.612,y-.057,2.443,grey);
    if(!central){
      for(const s of both)panel(m,x+bay*s*.334,.044,.341,y-.217,2.736,cream);
      panel(m,x,.042,bay*.766,y+2.357,.258,ivory);
      if(k===4&&(i+row)%2===0){
        m.box(x-.709,.289,.786,.446,y-.044,y+.474,0xbdb9ac);
        panel(m,x-.709,.541,.651,y+.028,.362,white,grille);
      }
    }
  }
}
function academy(m,w,n,central=false){
  const t=central?25.746:25.357,bay=w/n;
  for(let i=0;i<4;i++)schoolRow(m,w,n,8.977+4.039*i,i,central);
  for(const [i,x] of list(n+1,i=>w*(i/n-.5)).entries()){
    const a=central?.618:.291;
    m.box(x,.17,a,.416,central?8.504:3.532,t-.306,cream);
    if(!m.near)continue;
    for(const s of both){
      panel(m,x+s*a*.404,.412,.049,8.572,15.818,alabaster);
      if(central)panel(m,x+s*(a*.5+.16),.074,.206,8.761,14.631,ivory);
    }
    if(!central&&i%5===1){
      m.box(x+.308,.212,.093,.099,3.929,24.367,ash);
      m.box(x+.307,.225,.199,.194,23.759,24.166,grey);
    }
  }
  for(const [x,z,y,h,d,c] of [[0,.201,23.561,.42,.607,chalk],
    [0,.007,24.091,t-24.653,.244,peach],[0,.37,t-.643,.263,1.04,cornice],[0,.39,t-.401,.555,1.208,ivory]]){
    m.box(x,z,w+.411,d,y,y+h,c);
  }
  if(central)return;
  schoolRow(m,w,n,4.945,1);
  m.box(0,.152,w,.519,3.796,4.174,granite);
  for(const [i,x] of bays(w,n).entries()){
    if(!m.near)continue;
    panel(m,x,.104,bay*.514,.971,1.818,white,pane[i%3]);
    panel(m,x,.125,bay*.584,2.989,.239,plaster);
    for(const a of [-.28,0,.28])panel(m,x+a*bay,.159,.04,.611,2.273,grey);
  }
}
function openLoggia(m,w,d,n,y,h){
  // Full-depth open corner gallery with recessed rooms behind it.
  m.box(0,0,w-4.013,d-4.162,y-.119,y+h-.213,chalk);
  for(const s of both){
    m.frame(0,s*d*.5,s<0?PI:0,()=>{
      for(const x of bays(w-4.922,n-1))panel(m,x,-2.036,w*.569/n,y+.339,h*.742,white,pane[2]);
      for(const x of list(n,i=>(w-1.12)*(i/(n-1)-.5))){
        if(m.near)m.disc(x,-.513,.317,y-.128,y+h+.049,cream,10);
        else panel(m,x,-.252,.63,y-.127,h+.161,cream);
        if(m.near){
          m.disc(x,-.513,.392,y-.119,y+.303,granite,10);
          m.disc(x,-.513,.381,y+h-.359,y+h,ivory,10);
        }
      }
      m.box(0,-.521,w-.264,.713,y+h-.61,y+h-.037,peach);
    });
    m.frame(s*w*.5,0,s<0?PI/2:-PI/2,()=>{
      for(const u of bays(d-5.413,max(1,round((d-4.512)/4.233)))){
        if(m.near)m.disc(u,-.523,.326,y-.112,y+h+.026,cream,10);
        else panel(m,u,-.244,.62,y-.127,h+.156,cream);
        if(m.near)panel(m,u,-1.949,2.263,y+.456,h*.674,white,pane[0]);
      }
      m.box(0,-.417,d-1.547,.484,y+h-.582,y+h-.129,coral);
    });
  }
  m.box(0,0,w+.795,d+.827,y+h-.245,y+h+.129,cornice);
  m.box(0,0,w+.988,d+.937,y+h+.014,y+h+.467,ivory);
  m.box(0,0,w-.327,d-.436,y+h+.431,y+h+.551,ash);
  if(m.near)for(const x of bays(w,24))m.box(x,d*.5+.272,.207,.351,y+h-.334,y+h-.191,aluminium);
}
function emblem(m){
  // A splayed, curved book. Separate wings and the raised five-pointed
  // star cast a narrow shadow over the hand-drawn title.
  const n=m.near?20:10;
  const pos=(i,t)=>{
    const u=2*i/n-1;
    return [u*(3.269+1.148*t),30.564+2.854*t+.512*sin(abs(u)*PI)-.328*abs(u),28.417-.941*u*u];
  };
  for(let i=0;i<n;i++){
    const a=pos(i,0),b=pos(i+1,0),c=pos(i+1,1),d=pos(i,1);
    m.face(a,b,c,d,white,TEX.tower,[mix(book[0],book[1],i/n),mix(book[0],book[1],(i+1)/n),
      mix(book[3],book[2],(i+1)/n),mix(book[3],book[2],i/n)]);
    m.face(a,b,[b[0],b[1]-.334,b[2]-.312],[a[0],a[1]-.334,a[2]-.312],night);
    if(m.near){
      m.beam(a,b,.062,aluminium,4);
      m.beam(c,d,.064,aluminium,4);
    }
  }
  // Curved outer petals. Adjacent strips have different depths and hues.
  function blade(dx,z,b,w,h,s,c){
    const n=m.near?7:4;
    const p=(i,k)=>{
      const t=i/n,r=w*Math.sqrt(1-t*t)*(.554+.532*sin(PI*t));
      return [dx+s*t+r*k,b+h*t,z+(1-abs(k))*.176];
    };
    const light=c>0xc00000?amberLamp:redLamp;
    for(let i=0;i<n;i++)for(const k of both){
      const color=k<0?white:0xdcd5c3;
      if(i===n-1)m.tri(p(i,0),p(i,k),p(n,0),color,TEX.tower,light);
      else m.face(p(i,0),p(i,k),p(i+1,k),p(i+1,0),color,TEX.tower,light);
    }
  }
  for(const s of both)blade(s*1.142,27.679,33.52,1.219,4.683,.211*s,0x972326);
  blade(0,27.937,33.494,1.173,5.474,.053,0xaa2927);
  for(const s of both){
    blade(s*1.064,28.107,33.426,.486,2.131,s*.398,0xd7892e);
    blade(s*.603,28.284,33.442,.418,2.479,s*.182,0xe6a12f);
  }
  blade(0,28.405,33.413,.687,2.928,.023,0xf3c34d);
  const star=(i,r,z)=>[r*sin(i*PI/5)*(i%2?.418:1),33.426+r*cos(i*PI/5)*(i%2?.418:1),z];
  for(let i=0;i<10;i++){
    m.tri([0,33.426,29.117],star(i,.681,28.752),star(i+1,.681,28.752),i%2?red:0xe64732);
    m.face(star(i,.681,28.745),star(i+1,.681,28.745),star(i+1,.811,28.637),star(i,.811,28.637),gilt);
  }
  for(const u of [-2.411,-1.237,1.237,2.411]){
    m.box(u,27.623,.089,.093,29.335,31.296,iron);
    if(m.near)m.beam([u,31.225,27.589],[u,29.394,25.899],.073,grey);
  }
}
function porchStairs(m,x,dir){
  const first=30.368,d=5.004,w=3.604;
  walk(m,x,29.681,w,1.377,porch,granite);
  if(!m.near){
    m.face([x-w/2,porch,first],[x+w/2,porch,first],[x+w/2,.087,first+d],[x-w/2,.087,first+d],granite);
    for(const s of both){
      const u=x+s*(w/2+.165);
      m.tri([u,.057,first],[u,porch+.377,first],[u,.31,first+d],granite);
      m.beam([u,porch+.416,first],[u,.352,first+d],.376,chalk);
    }
    return;
  }
  flight(m,x,first,w,d,.002,porch,26,granite);
  for(const s of both){
    const u=x+s*(w/2+.165);
    for(let j=0;j<13;j++){
      const t=porch-(porch-.002)*j/13,z=first+d*(j+.5)/13;
      m.box(u,z,.297,d/13,-.451,t+.438,granite);
      m.rect(u,z,.297,d/13,t+.466);
      m.box(u,z,.351,d/13,t+.371,t+.541,chalk);
    }
    if(s===dir){
      m.box(u,29.676,.31,1.392,.105,porch+.44,stone);
      m.rect(u,29.676,.31,1.392,porch+.44);
    }
  }
}
function porchDeck(m){
  const w=20.642,bay=3.982;
  // The passage on the footpath has separate footing below and above.
  walk(m,0,22.471,3.893,26.398,.116,granite,-.588);
  paving(m,0,22.47,3.858,26.337,.141,0xc9bba4,1.073);
  m.box(0,22.392,4.336,13.483,3.006,4.367,chalk);
  m.rect(0,22.392,4.336,13.483,4.368,3.006);
  m.box(0,32.086,w,6.219,3.163,porch,granite);
  for(const s of both){
    const x=s*(.936+w*.25);
    m.tread(x,32.086,w*.5-1.872,6.22,porch);
    faceBlock(m,x,31.816,w*.5-1.872,5.974,-.728,3.941,graphite);
    // Rear return of the passage is framed with stone, with small lamps
    // set high enough to allow a clear view into the courtyard beyond.
    m.box(s*1.872,25.489,.236,18.627,-.613,3.161,ash);
    m.rect(s*1.872,25.489,.236,18.627,3.18);
    if(m.near){
      m.box(s*1.832,25.483,.231,18.611,.11,.589,granite);
      for(const z of [17.576,21.812,26.048,30.284,33.694]){
        m.frame(s*1.761,z,s<0?-PI/2:PI/2,()=>{
          m.box(0,.007,.587,.191,2.158,2.612,graphite);
          panel(m,0,.126,.438,2.241,.293,white,lamp);
          panel(m,0,.052,.063,.513,1.478,grey);
        });
      }
    }
  }
  m.loft(0,32.086,3.775,6.219,porch,3.163);
  for(const [i,u] of bays(bay*5,5).entries()){
    if(i!==2){
      panel(m,u,34.889,3.647,.247,2.918,white,pane[2]);
      if(m.near)for(const x of [-1.104,0,1.104])m.box(u+x,34.954,.073,.151,.164,3.133,iron);
    }
    // Five low arches with a darker reveal below the upper landing.
    const n=m.near?8:3;
    for(let j=0;j<n;j++){
      const edge=k=>{
        const t=k/n;
        return [u+3.693*(t-.5),2.553+.522*sin(PI*t),35.236];
      };
      const a=edge(j),b=edge(j+1);
      m.face(a,b,[b[0],3.612,b[2]],[a[0],3.612,a[2]],stone);
      m.face(a,b,[b[0],b[1],34.778],[a[0],a[1],34.778],ash);
      if(m.near)m.beam(a,b,.102,ivory,4);
    }
    if(i===2)m.rect(0,34.993,3.73,.501,3.319,2.545);
    if(i%2===1)entrance(m,u,29.211,3.283,porch,3.469,3);
    else panel(m,u,29.157,2.53,4.276,2.824,white,pane[2]);
  }
  for(const u of list(6,i=>bay*(i-2.5))){
    m.box(u,34.781,.608,1.03,-.337,3.611,chalk);
    m.rect(u,34.781,.608,1.03,3.648);
    stem(m,u,33.924,.374,porch,8.531,chalk);
    if(!m.near)continue;
    m.disc(u,33.924,.462,porch-.062,porch+.311,granite,12);
    m.disc(u,33.924,.42,7.755,8.189,ivory,12);
    for(const y of [.591,1.674,2.688])panel(m,u,35.344,.601,y,.054,ash);
  }
  m.box(0,34.873,w+.151,1.041,3.309,3.668,chalk);
  m.box(0,34.731,w-.096,.467,3.698,4.072,stone);
  m.box(0,34.783,w-.076,.228,4.488,4.727,chalk);
  m.rect(0,34.753,w-.062,.446,4.721,3.793);
  for(const u of bays(w-.177,18))m.box(u,34.758,.207,.191,4.023,4.526,granite);
  m.box(0,31.941,23.551,6.793,8.029,8.731,chalk);
  m.box(0,31.974,23.745,7.089,8.442,8.907,ivory);
  m.rect(0,31.964,23.537,6.931,8.936,8.029);
  if(m.near){
    for(const u of bays(20.131,5)){
      m.box(u,31.942,1.154,1.186,7.947,8.064,stone);
      m.face([u-.444,7.911,31.491],[u+.444,7.911,31.491],
        [u+.444,7.911,32.389],[u-.444,7.911,32.389],white,TEX.tower,lamp);
    }
  }
  for(const s of both){
    walk(m,s*10.48,29.668,.442,1.39,porch,granite);
    porchStairs(m,s*12.431,s);
  }
}

function classroomWing(m,x,z,w,d,top,n,faces){
  // Quieter elevations facing the internal court and service lanes.
  faceBlock(m,x,z,w,d,-2.14,top+2.14,chalk);
  m.box(x,z,w+.287,d+.302,top-.788,top-.213,peach);
  m.box(x,z,w+.613,d+.616,top-.286,top+.244,ivory);
  if(m.near)m.box(x,z,w-.646,d-.691,top+.213,top+.313,granite);
  for(const side of faces){
    const b=side%2,nx=b?d:w,count=max(2,round(nx/4.249));
    m.frame(x,z,side*PI*.5,()=>{
      const v=(b?w:d)*.5;
      if(!m.near){
        m.wall([-nx/2,.598,v+.036],[nx/2,.598,v+.036],[-nx/2,top-1.28,v+.036],
          [nx/2,top-1.28,v+.036],0xf3eddd,TEX.office,count,n);
        return;
      }
      for(const [i,u] of bays(nx-.775,count).entries()){
        for(let j=0;j<n;j++){
          const y=.975+j*(top-1.614)/n;
          const wid=nx*.553/count;
          panel(m,u,v+.047,wid,y,2.287,white,pane[(i+j*3)%5]);
          panel(m,u,v+.074,wid+.233,y-.142,.164,ivory);
        }
        if(i%3===2)m.box(u+.383*nx/count,v+.076,.238,.277,.094,top-.74,plaster);
      }
      panel(m,0,v+.031,nx-.026,.054,.577,granite);
      m.box(0,v+.213,nx-.173,.54,3.791,4.116,ivory);
    });
  }
}
function academyTower(m,left){
  const w=left?16.244:18.884,d=left?30.856:29.519,h=left?46.681:25.271;
  const n=left?11:6,front=left?3:4;
  faceBlock(m,0,0,w,d,-1.452,h+1.452,chalk);
  m.box(0,0,w+.37,d+.354,h-.895,h-.546,cornice);
  m.box(0,0,w+.557,d+.592,h-.644,h+.13,ivory);
  for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
    const side=k%2,v=(side?w:d)/2,across=(side?d:w)-(side?4.631:6.754),b=side?7:front;
    panel(m,0,v+.044,across+.326,.234,h-1.144,stone);
    for(const [i,x] of bays(across,b).entries()){
      for(let j=0;j<n;j++){
        const y=1.216+(h-1.49)*j/n;
        panel(m,x,v+.091,across*.824/b,y,2.352,white,pane[(i+j*2)%5]);
        if(m.near){
          panel(m,x,v+.089,across*.896/b,y-.873,.796,peach);
          panel(m,x,v+.123,across*.874/b,y-.112,.124,cream);
        }
      }
    }
    for(const x of list(b+1,i=>across*(i/b-.5))){
      if(m.near)m.box(x,v+.171,.527,.529,.015,h-.802,cream);
      else panel(m,x,v+.413,.524,.019,h-.811,cream);
      if(m.near)panel(m,x,v+.463,.302,.551,h-1.893,alabaster);
    }
    if(!side)for(const s of both){
      const u=s*(across*.25+w*.25);
      panel(m,u,v+.094,(w-across)/2-.654,3.463,h-5.649,0xded3c5);
      if(m.near)for(let j=0;j<n;j++)panel(m,u,v+.124,(w-across)/2-.663,2.042+j*3.958,.062,granite);
    }
  });
  openLoggia(m,w+.51,d+.58,6,h+.035,3.401);
  if(left){
    m.box(-1.126,-.731,6.13,7.324,h+3.631,h+4.952,ash);
    m.box(-1.126,-.731,6.493,7.639,h+4.923,h+5.141,glass);
  }
  m.frame(0,0,left?0:-PI*.5,()=>{
    const v=(left?d:w)*.5;
    m.box(0,v+.227,5.574,.493,.058,3.743,stone);
    entrance(m,0,v+.492,5.36,.064,3.084,4);
    m.box(0,v+.737,6.733,1.717,3.297,3.696,granite);
    m.rect(0,v+.292,5.49,.926,3.704);
  });
}
function mosaic(m){
  // Strips of alternating green, rose and ochre diamonds on the north end.
  m.box(0,0,4.94,.38,4.096,24.375,graphite);
  const n=5;
  for(let i=0;i<n;i++){
    const y=6.238+i*3.995;
    for(const a of both)for(const b of both){
      const c=a===b?i%2?0xcc8989:0x699670:i%2?0x86a078:0xd89797;
      m.tri([0,y,.298],[0,y+b*1.958,.241],[a*2.369,y,.242],c);
      m.tri([a*2.413,y+.077*b,.254],[a*2.413,y+1.956*b,.244],[.172*a,y+1.956*b,.246],tint(c,.711));
    }
    if(m.near){
      m.face([0,y-.874,.324],[.88,y,.318],[0,y+.874,.321],[-.88,y,.318],gilt);
      panel(m,0,.379,1.124, y-.451,.904,white,roundel);
    }
  }
}
function frontSchool(m){
  // Two separate masonry piers let the pedestrian tunnel carry on to
  // the island path. Neither roof nor portico seals the courtyard.
  for(const s of both)faceBlock(m,center+s*6.089,22.383,8.509,13.263,-.869,5.322,granite);
  faceBlock(m,center,22.408,20.665,13.199,3.052,22.513,chalk);
  m.frame(center,29.051,0,()=>academy(m,19.912,5,true));
  m.frame(center,22.445,0,()=>openLoggia(m,21.051,13.694,6,25.794,3.698));
  m.frame(center,0,0,()=>{
    porchDeck(m);
    emblem(m);
    // Inner elevation of the main entrance.
    m.frame(0,15.754,PI,()=>{
      for(let j=0;j<5;j++)schoolRow(m,20.086,5,4.856+4.041*j,j);
      m.box(0,.116,5.047,.425,3.011,3.742,stone);
      for(const s of both){
        m.box(s*2.194,.087,.583,.436,.051,3.68,ivory);
        m.rect(s*2.194,.087,.583,.436,3.68);
      }
    });
  });
  for(const [x,w,n] of [[-26.711,43.867,11],[33.733,35.794,9]]){
    faceBlock(m,x,22.378,w,13.239,-1.14,26.422,chalk);
    m.frame(x,29.018,0,()=>academy(m,w-.297,n));
    m.frame(x,15.722,PI,()=>{
      for(let j=0;j<5;j++)for(const u of bays(w-.381,n)){
        panel(m,u,.039,2.016,4.735+j*4.041,2.327,white,pane[j%3]);
      }
    });
    // Preserve the silhouette and spacing of the rooftop sign carriers.
    // Small motifs replace the identifying text on the wing panels.
    for(const u of bays(w-2.707,n===11?6:5)){
      m.box(x+u,28.248,2.421,.212,25.804,28.623,iron);
      panel(m,x+u,28.388,2.236,25.941,2.531,chalk);
      m.frame(x+u,28.489,0,()=>{
        for(const a of both){
          m.box(a*.854,-.377,.089,.096,25.216,26.173,grey);
          if(m.near)m.beam([a*.854,28.167,-.366],[a*.854,25.183,-1.883],.087,grey,4);
          m.beam([0,26.197,.029],[a*.932,27.192,.029],.302,terracotta,4);
          m.beam([0,28.177,.029],[a*.932,27.192,.029],.302,terracotta,4);
        }
        panel(m,0,.229,1.151,26.844,.756,white,flower);
      });
    }
  }
  classroomWing(m,54.878,20.921,6.587,9.911,24.727,6,[0]);
  m.frame(49.159,29.478,0,()=>mosaic(m));
  m.frame(-56.785,27.069,0,()=>academyTower(m,true));
  m.frame(67.49,21.583,0,()=>academyTower(m,false));
}
function backSchool(m){
  classroomWing(m,-31.553,-35.196,19.921,101.921,20.531,5,[1,2,3]);
  classroomWing(m,-12.29,-93.424,37.723,14.381,16.382,4,[1,2,3]);
  classroomWing(m,-12.24,-81.703,37.599,9.237,20.428,5,[2]);
  classroomWing(m,12.964,-54.752,69.132,44.912,20.536,5,[0,2,3]);
  classroomWing(m,37.356,-8.266,10.625,48.419,20.57,5,[3]);
  classroomWing(m,28.603,-8.415,7.063,33.928,16.314,4,[0,1,2]);
  for(const [x,z,w,d] of [[-26.718,-31.353,6.18,19.87],[-6.743,-54.469,16.593,15.446],
    [17.813,-63.215,24.44,11.229],[37.399,5.114,5.882,8.996]]){
    m.box(x,z,w,d,20.661,22.277,plaster);
    m.box(x,z,w+.366,d+.337,22.213,22.52,granite);
    if(m.near)for(const u of bays(w-.991,round(w/3.783)))panel(m,x+u,z+d/2+.056,1.373,21.149,.676,white,grille);
  }
  // The lower detached hall is joined by two narrower spans. The roof
  // remains below the loggia so the right-hand tower reads from the road.
  classroomWing(m,66.346,41.642,7.039,10.619,12.186,3,[1,3]);
  classroomWing(m,66.541,50.304,21.361,6.793,12.344,3,[1,2,3]);
  m.frame(66.989,70.899,-.014,()=>{
    classroomWing(m,0,0,36.472,34.237,14.695,4,[1,3]);
    m.box(0,0,28.61,30.542,14.592,16.611,granite);
    m.box(0,0,28.852,30.818,16.467,16.958,stone);
    for(const u of bays(34.728,9)){
      m.box(u,17.313,.411,.609,-1.744,13.884,cream);
      if(m.near)panel(m,u,17.647,.261,1.322,11.612,stone);
      for(const y of [2.111,6.128,10.193])panel(m,u+1.379,17.171,1.995,y,2.623,white,pane[1]);
    }
    entrance(m,0,17.796,7.135,-1.17,3.796,5);
    m.rect(0,17.436,7.219,1.087,2.908);
    m.box(0,18.084,9.136,2.92,2.671,3.318,ivory);
  });
}

function courtyardPond(m){
  // Local coordinates of the irregular outline. The site grade flattens
  // the coarse DEM under the building, so this water is part of the model.
  const north=[[-5.671,-20.062],[7.473,-20.794],[7.537,-19.042],[12.934,-18.836],[15.477,-17.671]];
  const east=[[14.928,-12.551],[15.824,-9.906],[16.847,-7.846],[19.134,-7.239],[21.141,-3.095],
    [21.609,4.274],[20.82,6.411],[12.209,6.729],[12.049,9.501],[6.103,9.526]];
  const west=[[2.799,9.537],[-1.488,9.554],[-2.13,3.437],[-4.326,2.265],[-7.152,3.378],[-9.47,3.134],
    [-9.613,-14.719],[-8.365,-14.719],[-7.918,-17.512]];
  const surface=.144,water=0x668e94;
  const boundary=[...north,...east,...west];
  const point=([x,z])=>[x,surface,z];
  for(let i=0;i<boundary.length;i++){
    const a=boundary[i],b=boundary[(i+1)%boundary.length];
    if(i===14)continue;
    along(m,a,b,w=>{
      m.box(0,0,w+.092,.221,-.319,.397,granite);
      m.box(0,0,w+.131,.262,.372,.476,stone);
      m.rect(0,0,w+.086,.246,.584);
      if(!m.near)return;
      for(const x of bays(w,max(1,round(w/1.425))))panel(m,x,.137,.038,.165,.297,ash);
    });
  }
  for(const [a,b,d] of [[20,21,22],[20,22,18],[20,18,19],[16,17,15],[14,15,17],[14,17,12],
    [14,12,13],[11,12,10],[10,12,9],[4,5,3],[3,5,2],[1,2,0],[0,2,22],[0,22,23],
    [22,2,18],[18,2,17],[17,2,5],[17,5,6],[17,6,7],[17,7,12],[12,7,9],[9,7,8]]){
    m.tri(point(boundary[a]),point(boundary[b]),point(boundary[d]),water);
  }
  // Central island with the mapped circular path. Leave out exactly one
  // balustrade bay at the footbridge.
  m.frame(2.855,-7.68,-.194,()=>{
    const n=16,d=TAU/n;
    m.disc(0,0,8.461,-.437,.266,granite,32);
    m.disc(0,0,5.716,.209,.428,grass,22);
    for(let j=0;j<4;j++)m.frame(0,0,j*PI/8,()=>m.tread(0,0,7.904,7.902,.428));
    for(let i=0;i<n;i++)m.frame(0,0,d*i,()=>{
      walk(m,0,6.923,3.121,2.451,.301,stone,.222);
      if(i){
        m.box(0,8.263,3.37,.259,.223,.587,granite);
        m.rect(0,8.263,3.356,.279,.617);
        m.box(0,8.287,3.41,.302,.564,.651,chalk);
      }
      if(m.near)panel(m,0,8.18,2.247,.251,.037,ochre);
    });
    for(const x of [-3.618,3.599])shrub(m,x,-.317,.382,1.297,.754,1.635);
    tree(m,0,-.213,.389,8.12,4.017,.955);
  });
  walk(m,4.546,10.164,3.137,1.374,.142,stone);
  m.frame(4.431,4.496,-.025,()=>{
    // End risers are low and flat where the bridge meets the ring walk.
    for(let j=0;j<9;j++){
      const z=j*1.14-4.56,h=.283+.341*sin(PI*j/8);
      walk(m,0,z,3.138,1.141,h,stone,-.317);
      if(m.near)for(const u of [-.91,.915])m.box(u,z,.053,1.127,h-.021,h+.026,granite);
      if(!j)continue;
      for(const s of both){
        m.box(s*1.486,z,.18,1.146,h-.047,h+.193,granite);
        m.rect(s*1.483,z,.197,1.158,h+1.132);
        m.box(s*1.481,z,.192,.194,h+.109,h+1.093,stone);
        m.box(s*1.482,z,.245,.251,h+1.076,h+1.187,ivory);
        if(j>1)for(const y of [.624,1.037]){
          const start=.283+.341*sin(PI*(j-1)/8);
          m.beam([s*1.48,start+y,z-1.14],[s*1.48,h+y,z],.083,iron);
        }
      }
    }
  });
  for(const [x,z] of [[-17.312,5.917],[-16.942,-19.741],[-8.315,-23.973],
    [19.128,-22.016],[20.799,9.751],[-12.531,9.267]])yardLight(m,x,z,.024,3.07);
  for(const [x,z] of [[-11.868,-16.838],[-11.726,-8.223],[-11.627,-.417],[16.396,-23.091]])conifer(m,x,z,.062,5.318,1.815);
}
function bronzeGarden(m){
  m.frame(5.471,55.643,0,()=>{
    walk(m,0,0,16.284,10.792,.169,granite,-.508);
    paving(m,0,0,16.254,10.769,.197,stone,1.118);
    for(const [w,d,a,b,c] of [[11.151,7.11,.133,.331,ash],[8.757,5.281,.29,.64,chalk],
      [6.346,3.537,.63,1.819,granite],[6.519,3.738,1.782,1.996,ivory],[5.433,2.912,1.967,2.11,bronze]]){
      shell(m,bevel(0,0,w,d,.361),a,b,c);
    }
    m.block(bevel(0,0,8.759,5.377,.41),2.072);
    m.rect(0,0,5.618,2.934,6.596);
    const patina=0x825446;
    relief(m,.096,-.338,2.091,4.513,2,patina);
    relief(m,-1.04,.154,2.098,2.582,0,bronze,true);
    relief(m,-1.91,.475,2.104,2.41,5,patina);
    relief(m,1.378,.234,2.108,2.901,0,bronze,true);
    for(const x of [-4.118,4.118]){
      m.box(x,2.618,2.084,.98,.247,.681,granite);
      m.rect(x,2.614,2.106,.996,.956);
      shrub(m,x,2.619,.579,1.126,.42,.643);
    }
    if(m.near)for(let i=0;i<29;i++){
      const x=(i-14)*.301,z=2.317+.15*cos(i*2.297),y=abs(x)>3.023?1.062:.749;
      const c=[0xcc5454,0xeeb169,0xa64251,0xed8279,ivory][i%5];
      greenCrown(m,x,y,z,.213,.142,.182,c,5);
    }
  });
}
function lawnBanks(m){
  for(const s of both){
    const x=s<0?-28.891:32.627,w=s<0?27.983:21.996;
    m.frame(x,29.365,0,()=>{
      const back=3.978,front=.177;
      m.face([-w/2,back,0],[w/2,back,0],[w/2,front,5.68],[-w/2,front,5.68],grass);
      for(const side of both)m.tri([side*w/2,back,0],[side*w/2,-.334,0],[side*w/2,front,5.719],hedge);
      m.box(0,0,w,.183,-.571,back,hedge);
      m.rect(0,2.793,w,5.791,back);
      for(const u of bays(w-3.171,4))shrub(m,u,2.388,1.961,1.879,.971,1.552);
      const u=s*w*.277;
      conifer(m,u,2.121,2.238,7.398,2.677);
      conifer(m,u+s*3.128,2.534,2.049,5.035,1.934);
    });
  }
  for(const [x,z,h,r] of [[-42.161,50.342,10.638,3.418],[-34.877,43.212,7.906,3.401],
    [-32.209,58.169,12.816,4.839],[42.114,47.028,14.576,5.014],[37.014,60.172,12.191,4.819],
    [-51.622,61.77,12.818,4.581],[-66.412,47.53,10.217,4.513]]){
    tree(m,x,z,.011,h,r,x*.761);
    if(m.near)shrub(m,x+1.27,z-1.153,.041,1.441,.819,1.237);
  }
}
function schoolApproach(m){
  // The two drives are about 24 m apart and turn just under two degrees
  // off the building axis. The median steps follow the graded centreline.
  const slope=.09445,step=1.929,drop=slope*step;
  m.frame(3.512,82.541,-.02945,()=>{
    const tread=i=>.114-slope*2.541-i*drop;
    const len=40*step;
    if(m.near)for(let i=0;i<40;i++){
      const z=(i+.5)*step,y=tread(i);
      walk(m,0,z,7.324,step+.003,y,i%2?granite:0xbdb3a3,y-.489);
      for(const s of both){
        m.box(5.969*s,z,4.574,step+.002,y-.54,y-.079,grass);
        m.box(8.164*s,z,.236,step+.003,y-.443,y+.029,stone);
        m.box(3.758*s,z,.367,step+.001,y-.392,y+.279,granite);
        m.box(3.758*s,z,.433,step+.018,y+.251,y+.373,chalk);
        m.rect(3.758*s,z,.417,step+.004,y+.379);
      }
      if(!m.near)continue;
      panel(m,0,z+step*.5+.026,7.313,y-.079,.054,chalk);
      for(const x of bays(7.292,5))m.box(x,z,.034,step-.113,y-.029,y+.019,0x968976);
    }
    if(m.near)walk(m,0,len+.319,7.314,.64,tread(40),stone,tread(40)-.519);
    else{
      for(const [x,w,y,c] of [[0,7.319,.12,granite],[-5.969,4.574,0,grass],[5.969,4.574,0,grass]]){
        const p=(s,j)=>[x+s*w/2,tread(j)+y,j*step];
        m.face(p(-1,0),p(1,0),p(1,40),p(-1,40),c);
      }
      for(const s of both)m.beam([s*3.72,.16,0],[s*3.72,tread(40)+.287,len],.36,stone);
    }
    for(let j=0;j<5;j++){
      const z=(j*8+4.333)*step,y=tread(8*j+4);
      for(const s of both){
        const x=5.239*s;
        if(!m.near){
          m.box(x,z,3.885,2.617,y-.38,y+.617,stone);
          continue;
        }
        m.ring(x,z,2.157,1.571,y-.724,2.157,1.571,y+.41,granite,12);
        m.ring(x,z,2.239,1.658,y+.361,2.236,1.658,y+.514,stone,12);
        m.ring(x,z,2.009,1.422,y+.486,2.009,1.422,y+.547,grass,12);
        m.rect(x,z,4.323,2.831,y+.629);
        shrub(m,x+s*.829,z-.364,y+.542,.664,.421,.751);
        shrub(m,s*7.112,z+4.495,y-.616,.668,.429,.559);
      }
    }
    for(let i=0;i<5;i++){
      const z=4.573+i*13.042,y=-slope*(2.541+z);
      for(const s of both){
        const x=16.685*s;
        m.box(x,z,1.744,1.674,y-.576,y+.263,granite);
        m.box(x,z,1.578,1.44,y+.214,y+.985,ash);
        m.box(x,z,1.65,1.524,y+.919,y+1.114,stone);
        m.rect(x,z,1.768,1.68,y+3.657);
        m.frame(x,z,s*.856,()=>relief(m,0,0,y+1.102,2.386,[5,4,1,3,0][s<0?i:4-i],ivory,i%2===1));
        shrub(m,x+s*1.927,z+1.781,y-.217,.713,.381,.673);
        tree(m,26.718*s,z+1.842,y-.271,12.961+2.251*sin(z),4.702+.424*cos(z),z);
        if(i<4)conifer(m,23.101*s,z+6.781,y-.629,9.931+.777*cos(z),2.817);
      }
    }
  });
}
export function schoolPalace(m){
  frontSchool(m);
  backSchool(m);
  courtyardPond(m);
  bronzeGarden(m);
  lawnBanks(m);
  schoolApproach(m);
}
