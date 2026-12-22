// The two stations use different axes. Local +Z is uphill at the valley.
// Keep the cars, their grips and the return wheel clear of each roof.
import { PI, cos, sin } from './model-kit.mjs';
import { pair, panel, white } from './sport-kit.mjs';
import { cableways } from '../../public/app-ext/north-masik-cable.js';
export { masikLodge } from './taehwa-lodge.mjs';

const slate=0x344147,wood=0x80533a, cedar=0xb17748, rim=0xeae1c7;
const snow=0xf2f1e8,rock=0x8b857a,steel=0x949a9f,rail=0xc3cacc;
const red=0xb5372a,vinyl=0xc84a35,blue=0x304d65,roof=0x4c5e6c;
const deck=.6;

function solid(m,x,z,w,d,y,t,c){
  m.box(x,z,w,d,y,t,c);
  m.rect(x,z,w,d,t,y);
}
function slab(m,x,z,w,d,y,t,c,top=c){
  m.box(x,z,w,d,y,t,c,0,1,1,top);
  m.loft(x,z,w,d,t,y);
}
function paving(m,x,z,w,d,y=deck){
  m.box(x,z,w,d,Math.min(y-1.6,-3.18),y,rock,0,1,1,0xcfc7b4);
  m.tread(x,z,w,d,y);
}
function stairs(m,x,z,w){
  for(let j=0;j<3;j++){
    const h=(3-j)*.15;
    m.box(x,z+.18+j*.36,w,.36,-.77,h,rock,0,1,1,rim);
    m.tread(x,z+.18+j*.36,w,.36,h);
  }
}
// A setback in the railing marks each loading bay. The fixed fence
// leaves the apron passable without walking through a moving cabin.
function guard(m,x,z,len,y,paint=red){
  m.rect(x,z,.088,len,y+1.02,y);
  if(!m.near){
    m.box(x,z,.105,len,y+.9,y+1.058,paint);
    const n=Math.ceil(len/4.5);
    for(let j=0;j<=n;j++)m.box(x,z+len*(j/n-.5),.091,.091,y,y+1.02,rail);
    return;
  }
  const count=Math.ceil(len/1.841);
  for(let i=0;i<=count;i++){
    m.box(x,z-len/2+i*len/count,.083,.084,y,y+1.024,rail);
  }
  m.box(x,z,.105,len+.035,y+.94,y+1.058,paint);
  m.box(x,z,.072,len,y+.42,y+.491,rail);
}
function feet(m,chair){
  const {stops}=cableways.find(r=>r.key===m.site.key);
  for(let i=0;i<stops.length;i++){
    if(!chair && (i<2||i>=stops.length-2))continue;
    const [x,z,b,h]=stops[i];
    const terminal=i===0||i===stops.length-1;
    const w=terminal ? .96 : 1.4;
    m.rect(x,z,w,w,h-m.site.y,b-m.site.y-2.8);
  }
}
// The sheave is at z=0. The two grips turn at a 2.39 m radius.
// This canopy ends where the line begins climbing out of the valley.
function machinery(m,long){
  const z0=long?-5.89:-6.87,z1=long?28.79:14.19;
  const d=z1-z0,z=z0+d/2;
  const width=11.56,half=width/2;
  m.box(0,z,width,d,5.786,7.224,steel);
  m.loft(0,z,width,d,7.692,5.786);
  m.loft(0,z,5.139,d-.84,8.161,7.687);
  m.box(0,z,width+.23,d+.21,7.224,7.368,slate);
  m.box(0,z,width-.31,d-.33,7.368,7.692,roof);
  m.box(0,z,4.977,d-.95,7.692,8.028,steel);
  m.box(0,z,5.139,d-.84,8.028,8.161,slate);
  // The painted end extends to the point where the outer guide begins.
  m.rect(0,z1/2-1.82,7.006,z1+3.64,4.59,deck);
  for(const s of pair){
    const side=s*3.83;
    guard(m,side,z,d-.18,deck);
    m.box(s*3.621,z,.19,d,deck+.006,deck+.035,0xe7b14a);
    for(let k=0;k<(long?5:3);k++){
      const a=z0+1.22+(d-2.44)*k/(long?4:2);
      solid(m,s*4.117,a,.38,.4,deck,5.8,steel);
      m.box(s*4.11,a,.587,.608,deck,2.097,vinyl);
      if(!m.near)continue;
      for(const u of pair)m.beam([s*4.117,4.13,a],[s*4.117,5.71,a+u*1.23],.15,steel);
      m.beam([s*4.117,4.31,a],[s*5.562,5.711,a],.136,steel);
      m.box(s*4.117,a,.66,2.623,5.63,5.787,steel);
      m.box(s*4.117,a,.619,.638,1.81,1.912,snow);
    }
    if(!m.near)continue;
    m.frame(side,z,s<0?PI/2:-PI/2,()=>{
      for(let j=-1;j<=1;j++){
        const at=d*.262*j;
        m.box(at,.065,1.041,.074,.916,1.484,vinyl);
        panel(m,at,.124,.96,.965,1.426,white,6);
      }
    });
    m.frame(s*half,z,s<0?PI/2:-PI/2,()=>{
      const n=long?20:12;
      for(let i=0;i<n;i++){
        const a=d*((i+.5)/n-.5);
        panel(m,a,.032,d/n-.059,5.978,7.079,white,1);
        m.box(a,.135,1.031,.18,7.369,7.707,rail);
      }
    });
    for(const y of [5.91,7.103])m.box(s*half,z,.169,d+.037,y,y+.084,rim);
    for(const a of [-2,-1,0,1,2]){
      m.box(s*2.381,z+a*d*.195,.992,.295,5.38,5.79,slate);
      m.box(s*2.381,z+a*d*.195,.733,.248,5.28,5.387,steel);
    }
  }
  for(const s of pair)m.frame(0,s>0?z1:z0,s>0?0:PI,()=>{
    if(s<0)m.frame(0,0,PI/2,()=>guard(m,0,0,7.66,deck));
    m.box(0,.046,7.17,.1,5.932,7.134,blue);
    if(m.near){
      panel(m,0,.13,6.93,6.002,7.068,white,long?2:3);
      for(const side of pair){
        for(let j=0;j<4;j++)m.box(side*4.56,.06,1.677,.13,6.07+j*.244,6.175+j*.244,slate);
        m.box(side*2.079,-.63,.21,.79,5.49,5.793,rail);
      }
    }
  });
  m.box(0,0,1.305,1.304,5.57,5.79,slate);
  m.box(0,(z1+.64)/2,.966,z1-.64,5.36,5.79,steel);
}

// Long wooden side wall and recessed counters below the eaves.
function windows(m,x,z,w,y,t,n,angle,cell=4){
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    const k=w/n;
    for(let i=0;i<n;i++){
      const a=k*(i+.5-n/2);
      panel(m,a,.046,k-.15,y,t,white,cell);
      m.box(a-k/2,.103,.128,.186,y-.076,t+.062,wood);
    }
    m.box(0,.081,w+.162,.282,y-.114,y+.024,cedar);
    m.box(0,.058,w+.246,.226,t-.017,t+.184,rim);
  });
}
function counter(m,x,z,sign){
  m.frame(x,z,PI,()=>{
    m.box(0,0,3.153,.628,deck,3.73,wood);
    m.rect(0,.237,3.151,.93,3.73);
    if(!m.near)return;
    panel(m,0,.348,2.694,1.632,3.097,white,4);
    panel(m,0,.354,2.883,.759,1.511,white,10);
    m.box(0,.567,2.893,.609,1.582,1.724,cedar);
    for(const s of pair){
      m.box(.913*s,.455,.068,.14,1.706,3.09,rail);
      m.box(.29*s,.439,.05,.128,1.71,2.505,rail);
      m.box(.857*s,.534,.482,.281,1.717,1.826,slate);
    }
    m.box(0,.403,2.663,.164,3.122,3.664,red);
    panel(m,0,.514,2.561,3.162,3.623,white,sign);
  });
}
// Jagged strips of stone at street level give way to cedar boarding.
function face(m,x,z,w,d,h){
  solid(m,x,z,w,d,-3.53,h,cedar);
  m.box(x,z,w+.083,d+.067,.11,1.339,rock);
  m.box(x,z,w+.177,d+.183,1.297,1.458,rim);
  m.box(x,z,w+.236,d+.249,3.718,3.969,wood);
  m.box(x,z,w+.13,d+.14,4.064,4.183,rim);
  windows(m,x,z+d/2,w-.68,1.673,3.27,Math.floor(w/2.2),0);
  windows(m,x,z+d/2,w-.58,4.783,6.463,Math.floor(w/2.2),0);
  windows(m,x,z-d/2,w-.58,4.783,6.463,Math.floor(w/2.2),PI);
  for(const s of pair){
    windows(m,x+s*w/2,z,d-.65,4.783,6.463,Math.floor(d/2.33),-s*PI/2);
    windows(m,x+s*w/2,z,d-.75,1.692,3.334,Math.floor(d/2.33),-s*PI/2);
    m.box(x+s*(w/2-.085),z,.271,d+.38,.6,6.94,wood);
  }
}
function hip(m,x,z,w,d,y,h){
  const a=w/2,b=d/2,t=y+h,spine=Math.max(1,b-a*.59);
  m.frame(x,z,0,()=>{
    slab(m,0,0,w,d,y-.261,y,wood);
    // Narrow nested terraces follow both slopes of the hip.
    const count=Math.ceil(h/.18);
    for(let i=1;i<=count;i++){
      const f=(i-.5)/count;
      m.loft(0,0,w*(1-f),d-2*(b-spine)*f,y+h*i/count,y+h*(i-1)/count-.02);
    }
    for(const s of pair){
      const u=[s*a,y,-b],v=[s*a,y,b],p=[0,t,-spine],q=[0,t,spine];
      if(s>0)m.face(u,p,q,v,roof);
      else m.face(u,v,q,p,roof);
      const end=[0,t,s*spine];
      m.tri([-s*a,y,s*b],[s*a,y,s*b],end,blue);
      m.beam([-a,y,s*b],[a,y,s*b],.17,rim);
      m.beam([s*a,y,-b],[s*a,y,b],.17,rim);
      m.beam([s*a,y,-b],p,.131,steel);
      m.beam([s*a,y,b],q,.131,steel);
      if(m.near)for(let j=-10;j<=10;j++){
        const r=j/11;
        m.beam([s*a,y,r*b],[0,t,r*spine],.049,0x394954);
      }
    }
    m.beam([0,t,-spine],[0,t,spine],.192,steel);
  });
}
function skis(m,x,z){
  m.frame(x,z,0,()=>{
    m.rect(0,0,3.91,.77,2.56,deck);
    m.box(0,0,3.94,.81,deck,.792,slate);
    for(const s of pair)m.box(1.867*s,0,.125,.588,.771,1.838,rock);
    m.box(0,0,3.848,.072,1.659,1.773,cedar);
    if(!m.near){
      for(let i=0;i<10;i++)m.box((i-4.5)*.352,.127,.274,.08,.79,2.37+.088*(i%4),[red,blue,rim][i%3]);
      return;
    }
    for(let i=0;i<10;i++){
      const c=[red,blue,0xd39d3e,rim,slate][i%5],h=2.37+.088*(i%4);
      for(const s of pair){
        const a=(i-4.5)*.352+s*.077;
        m.box(a,.127,.12,.07,.79,h,c);
        m.box(a,.18,.084,.067,1.316,1.603,slate);
        m.box(a,.153,.126,.052,h-.25,h-.151,snow);
        m.beam([a,h,.127],[a,h+.119,.192],.096,c);
      }
    }
  });
}

export function masikBase(m){
  feet(m,false);
  paving(m,.15,-.71,15.18,41.07);
  paving(m,-13.499,-9.035,12.118,29.051);
  paving(m,-6.462,-22.402,2.01,2.316);
  m.frame(-1.345,-21.245,PI,()=>stairs(m,0,0,11.582));
  stairs(m,.04,19.825,12.25);
  m.frame(.28,-13.11,0,()=>machinery(m,true));
  face(m,-13.446,-7.38,11.4,24.68,7.17);
  hip(m,-13.446,-7.38,12.88,27.277,7.27,2.66);
  m.frame(-13.5,-23.56,PI,()=>stairs(m,0,0,11.86));
  slab(m,-13.416,-21.556,12.779,4.308,3.88,4.223,wood,roof);
  for(const s of pair){
    solid(m,-13.41+s*5.547,-23.231,.361,.382,deck,3.94,wood);
    m.box(-13.41+s*5.547,-23.231,.628,.633,deck,1.55,rock);
  }
  for(let i=0;i<3;i++)counter(m,-16.94+3.493*i,-19.996,5);
  m.frame(-13.417,-21.19,PI,()=>{
    m.box(0,0,9.792,.553,4.433,5.784,wood);
    if(m.near)panel(m,0,.323,9.647,4.501,5.723,white,7);
    for(const s of pair)m.box(s*3.629,-.658,.164,1.671,4.219,4.99,wood);
  });
  skis(m,-16.581,-22.119);
}

// Portable fan gun on a wheeled frame. The nozzle looks over the ridge.
function fan(m,x,z,a){
  m.frame(x,z,a,()=>{
    m.rect(0,0,1.98,2.06,2.715);
    m.box(0,0,1.407,1.918,.281,.493,steel);
    m.box(0,0,.85,1.267,.49,.926,0xe28a2a);
    for(const s of pair){
      m.box(s*.719,0,.163,.303,.414,1.987,vinyl);
      for(const t of pair){
        m.beam([s*.8,.32,t*.662],[s*1.016,.32,t*.662],.621,slate,m.near?12:6);
        if(m.near)m.box(s*1.026,.32,t*.662,.046,.248,.242,steel);
      }
    }
    const circle=(r,b,k)=>[r*cos(k*PI/12),1.946+.29*b+r*sin(k*PI/12),b];
    const step=m.near?1:3;
    for(let i=0;i<24;i+=step){
      const surf=(r,p,t,q,c)=>m.face(circle(r,p,i),circle(r,p,i+step),circle(t,q,i+step),circle(t,q,i),c);
      surf(.511,-.83,.67,.677,0xf18c28);
      surf(.67,.677,.536,.731,vinyl);
      surf(.54,.731,.297,.201,slate);
      surf(.511,-.836,.089,-.836,steel);
      if(m.near&&i%3===0)m.beam(circle(.568,.736,i),circle(.569,.851,i),.061,rim);
    }
    m.beam([0,1.921,-.031],[0,2.056,.283],.616,slate,16);
    m.beam([0,1.781,-.583],[0,2.096,.581],.201,steel,8);
  });
}

// The smaller chair line arrives on the open side of the summit deck.
function chairApron(m){
  m.frame(25.91,10.94,1.379,()=>{
    for(const s of pair){
      m.frame(s*4.412,-3.116,0,()=>{
        guard(m,0,0,9.456,.02,red);
        for(let i=0;i<4;i++){
          m.box(0,-4.722+i*3.151,.273,.261,-.931,1.139,steel);
          m.box(0,-4.722+i*3.151,.427,.432,.016,.805,vinyl);
        }
      });
    }
    m.frame(0,3.978,PI/2,()=>guard(m,0,0,8.822,.013));
    // Include the turn under the chair wheel. A three metre walk
    // around it leaves a view over the slope from both sides.
    m.rect(0,-1.655,6.76,10.404,2.34);
  });
}

export function masikPeak(m){
  feet(m,true);
  // Match the last two cable guides across the change in local frames.
  paving(m,1.188,.041,23.023,28.24);
  m.frame(7.323,-.892,PI+.0874,()=>machinery(m,false));
  face(m,-6.112,-1.36,7.988,19.23,7.112);
  hip(m,-6.112,-1.36,9.475,21.15,7.251,2.637);
  m.box(-11.811,2.903,3.363,8.37,-4.17,5.63,wood);
  m.rect(-11.811,2.903,3.363,8.37,5.63);
  windows(m,-13.49,2.903,7.692,1.764,4.437,4,PI/2);
  slab(m,-11.972,2.939,3.971,9.03,5.578,5.889,rim,roof);
  m.frame(12.699,2.05,-PI/2,()=>stairs(m,0,0,19.813));
  m.frame(-.336,-14.079,PI,()=>stairs(m,0,0,6.794));
  chairApron(m);
  fan(m,18.436,-6.392,2.95);
  gallery(m);
}

// A covered walk on OSM roof w1266591308. The last landing meets the
// north-west door of the hexagon. The 2.7 m difference comes from the
// two local terrain pads, not a surveyed stair count.
function gallery(m){
  paving(m,.755,17.501,8.53,6.684);
  slab(m,.783,17.316,9.24,7.312,4.728,5.144,wood,roof);
  for(const s of pair){
    for(const z of [14.626,20.423]){
      // The uphill corner opens onto the descending stair.
      if(s>0&&z>20)continue;
      const x=.758+s*3.925;
      solid(m,x,z,.273,.281,deck,4.729,cedar);
    }
  }
  guard(m,-3.162,17.42,6.27,deck,wood);
  m.frame(16.694,26.578,PI/6-5.182*PI/180,()=>{
    const last=-2.1;
    // Overlap the final sill by a hand's width to cover centimetre
    // rounding at the joint between the two model spaces.
    paving(m,-13.8,0,6.6,4.773);
    paving(m,-1.611,0,3.418,4.773,last);
    for(let i=0;i<14;i++){
      const x=-10.5+.24+i*.48,y=deck-(i+1)*.18;
      paving(m,x,0,.48,4.773,y);
      if(m.near)m.box(x+.147,0,.097,4.638,y+.001,y+.03,rim);
    }
    paving(m,-3.55,0,.46,4.773,last);
    // Both ends have level ceilings, with a pitched section between.
    const sections=[[-16.85,deck],[-10.5,deck],[-3.3,last],[.21,last]];
    for(let i=0;i<3;i++){
      const [x,y]=sections[i],[u,v]=sections[i+1];
      const upper=(d,z)=>[x,y+4.614+d,z],lower=(d,z)=>[u,v+4.614+d,z],a=2.73;
      m.face(upper(0,a),lower(0,a),lower(0,-a),upper(0,-a),roof);
      m.face(upper(-.31,-a),lower(-.31,-a),lower(-.31,a),upper(-.31,a),cedar);
      if(i===1){
        for(let j=0;j<12;j++)m.loft(x+.3+.6*j,0,.6,5.46,y+4.614-.225*j,y+4.021-.225*j);
      }else m.loft((x+u)/2,0,u-x,5.46,y+4.614,y+4.304);
      for(const s of pair){
        m.beam(upper(-.137,s*a),lower(-.137,s*a),.338,wood);
        if(i===0&&s<0)continue;
        const p=s*2.269;
        m.rect((x+u)/2,p,u-x,.173,y+1.012,v-.23);
        m.beam([x,y+1.069,p],[u,v+1.069,p],.119,wood);
        if(m.near)for(const b of [.24,.472,.706])m.beam([x,y+b,p],[u,v+b,p],.065,cedar);
      }
    }
    for(const [x,y] of [[-15.16,.6],[-10.5,.6],[-6.94,-.75],[-3.31,-2.1],[-.41,-2.1]]){
      for(const s of pair){
        if(s<0 && x< -11)continue;
        solid(m,x,s*2.254,.187,.212,y-.209,y+4.375,wood);
        if(m.near)m.box(x,s*2.254,.275,.292,y+.836,y+1.122,rim);
      }
      if(m.near){
        m.box(x,0,.24,5.391,y+4.087,y+4.325,wood);
        m.box(x,0,.464,.627,y+3.916,y+4.096,steel);
        m.box(x,0,.421,.562,y+3.84,y+3.933,0xffedb1);
      }
    }
  });
}
