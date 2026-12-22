// Sinuiju station district. Coordinates in metres with +Z at the entrance.
import { PI, cos, sin } from './model-kit.mjs';
import { burnish, flap, line, oval, profile, sweep } from './bronze.mjs';
import { pair, panel, white } from './sport-kit.mjs';

const wall=0xe4dbca,limestone=0xd2c5ae,cream=0xf1e9d6,granite=0x898888,step=0xbcb7af;
const stone=0xa39f94,edge=0x726e65,shadow=0x4d4943,walnut=0x744629,oak=0xaa774b;
const iron=0x34545b,glass=0x557980,light=0xabc2be,bronze=0x977244,gold=0xeac278;
const cedar=0x85483a,brick=0xa76448;
function solid(m,x,z,w,d,y,t,c,cap=c){
  m.box(x,z,w,d,y,t,c,0,1,1,cap);
  m.rect(x,z,w,d,t,y);
}
function overhead(m,x,z,w,d,y,t,c,cap=c){
  m.box(x,z,w,d,y,t,c,0,1,1,cap);
  m.loft(x,z,w,d,t,y);
}
function floor(m,x,z,w,d,h,c=step){
  m.box(x,z,w,d,-2.18,h,granite,0,1,1,c);
  m.tread(x,z,w,d,h);
}
function steps(m,x,z,w,n,d){
  for(let i=0;i<n-1;i++){
    const h=(n-i-1)*.15,q=z+d*(i+.5);
    if(!m.near){
      // The next higher step covers the entire back.
      const a=x-w/2,b=x+w/2,c=q-d/2,e=q+d/2;
      m.face([a,h,e],[b,h,e],[b,h,c],[a,h,c],limestone);
      panel(m,x,e,w,-2.18,h,granite);
      for(const u of [a,b])m.face([u,-2.18,c],[u,-2.18,e],[u,h,e],[u,h,c],granite);
      continue;
    }
    floor(m,x,q,w,d,h,limestone);
    m.box(x,q+d*.37,w-.12,.024,h,h+.006,cream);
  }
}
function lintel(m,x,z,w,y,t,c,index){
  m.box(x,z,w,.136,y,t,c);
  panel(m,x,z+.126,w-.088,y+.043,t-.043,white,index);
}
function opening(m,x,z,w,h,y,paint=iron,cell=1){
  panel(m,x,z,w,y,y+h,white,cell);
  if(!m.near)return;
  for(const side of pair)m.box(x+side*w*.5,z,.115,.128,y-.09,y+h+.09,paint);
  m.box(x,z,w+.22,.125,y+h,y+h+.107,paint);
  m.box(x,z+.039,w+.36,.26,y-.12,y,limestone);
  m.box(x,z+.039,.073,.077,y,y+h,paint);
  m.box(x,z+.043,w,.082,y+h*.68,y+h*.68+.064,paint);
}
function entry(m,x,z,w,h,y,c=bronze){
  for(const side of pair){
    m.box(x+side*w*.5,z,.197,.36,y,y+h,c);
    if(!m.near)continue;
    m.frame(x+side*(w*.5-.188),z-.66,side*.087,()=>{
      m.box(0,0,.068,1.26,y,y+h-.366,glass);
      for(const dz of [-.65,0,.65])m.box(0,dz,.114,.075,y,y+h-.35,c);
      for(const [ay,ht]of [[0,.265],[.913,.113],[h-.505,.158]])m.box(0,0,.105,1.345,y+ay,y+ay+ht,c);
      m.box(-side*.133,-.482,.051,.072,y+.832,y+1.352,gold);
    });
  }
  m.box(x,z,w+.2,.361,y+h-.36,y+h,c);
  m.box(x,z+.014,w+.43,.414,y+h,y+h+.158,cream);
  if(m.near){
    panel(m,x,z+.191,w-.13,y+h-.327,y+h-.033,light);
    for(let i=-3;i<=3;i++)m.box(x+w*i/7,z+.204,.054,.055,y+h-.35,y+h,c);
  }
}
function fan(m,x,z,s,flip=1){
  const pot=0x7c4b36;
  m.ring(x,z,.251,.251,s,.332,.332,s+.58,pot,10,shadow);
  m.ring(x,z,.35,.35,s+.47,.351,.351,s+.55,bronze,10,shadow);
  for(let j=0;j<11;j++){
    const a=flip*j*2.39,r=.448+.149*(j%3),h=s+.967+.53*(j%4)/4;
    const A=[x,s+.51,z],B=[x+cos(a)*r*.47,h+.26,z+sin(a)*r*.47],C=[x+cos(a)*r,h,z+sin(a)*r];
    for(const side of pair)m.tri(A,[B[0]-side*sin(a)*.114,B[1]-.068,B[2]+side*cos(a)*.114],C,j%2?0x365e43:0x54784a);
  }
}
const warmStrip=[[.2,.029],[.8,.029],[.8,.061],[.2,.061]];
function lightBox(m,x,z,w,d,y,t){
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  const base=[[a,y,c],[b,y,c],[b,y,e],[a,y,e]];
  m.face(...base,white,11,warmStrip);
  for(let j=0;j<4;j++){
    const p=base[j],q=base[(j+1)%4];
    m.face(q,p,[p[0],t,p[2]],[q[0],t,q[2]],white,11,warmStrip);
  }
}
function interiorWindow(m,x,z,w,y,h,angle){
  m.frame(x,z,angle,()=>{
    opening(m,0,0,w,h,y,teal,10);
    m.box(0,.091,w+.5,.235,y-.138,y-.058,oak);
    for(const side of pair)m.box(side*(w/2+.07),.083,.095,.126,y-.15,y+h+.19,walnut);
  });
}
function shade(m,x,z,w,d,y){
  m.box(x,z,w,d,y-.05,y,shadow);
  lightBox(m,x,z,w-.165,d-.165,y-.185,y-.049);
}
// The base mesh shares the detailed obstacle map. Keep the seating surfaces,
// backs and two supports even while the optional furniture is in flight.
function bench(m,w,d,y,h,t,c){
  const a=w/2,b=d/2;
  m.face([-a,h,b],[a,h,b],[a,h,-b],[-a,h,-b],c);
  panel(m,0,b,w,h-.077,h,c);
  panel(m,0,-b,w,h,t,walnut);
  for(const s of pair){
    const u=.78*a*s;
    m.face([u,y,-b],[u,y,b],[u,h,b],[u,h,-b],iron);
  }
}
function slatBench(m,x,z,y,angle=0){
  m.frame(x,z,angle,()=>{
    m.rect(0,0,2.36,.57,y+.744,y);
    if(!m.near)return bench(m,2.36,.57,y,y+.466,y+.887,oak);
    for(const side of pair){
      m.box(.912*side,0,.112,.48,y,y+.409,granite);
      m.box(.912*side,-.241,.093,.093,y+.373,y+.909,iron);
    }
    for(let i=0;i<4;i++)m.box(0,-.21+i*.145,2.36,.132,y+.4,y+.466,oak);
    for(let i=0;i<2;i++)m.box(0,-.215,2.36,.083,y+.621+i*.146,y+.741+i*.146,oak);
  });
}


// The long portico faces the station. The closed blocks around the
// second, wider light well follow the two inner rings of relation 2900164.
// The cases, bridge study, garden and routes through the hall are estimates.
const hall=1.05,axis=-3.55,pitch=3.39;
function portico(m){
  floor(m,axis,37.4,96.06,9.7,hall,0xd0c6b8);
  steps(m,axis,42.25,80,7,.395);
  for(const side of pair){
    solid(m,axis+side*40.46,43.446,.94,2.392,-.49,hall+.122,stone,cream);
    solid(m,axis+side*43.27,40.62,4.83,3.26,hall,hall+.472,granite,cream);
  }
  overhead(m,axis,37.31,97.18,9.19,13.73,14.558,wall,limestone);
  m.box(axis,37.21,98.52,10.11,14.572,15.35,limestone);
  m.box(axis,37.36,99.13,10.59,15.35,15.724,cream,0,1,1,edge);
  m.box(axis,34.49,96.68,12.03,15.724,15.941,granite);
  if(m.near)m.loft(axis,37.36,99.13,10.59,15.941,14.56);
  for(let j=0;j<28;j++){
    const x=axis+(j-13.5)*pitch;
    const c=j<2||j>=26?1.048:.856;
    if(!m.near){
      // Both ends meet stone, so omit the buried caps.
      m.beam([x,hall,39.12],[x,13.73,39.12],c,cream);
      continue;
    }
    solid(m,x,39.12,c,c,hall,13.73,cream);
    m.box(x,39.12,c+.359,c+.359,hall,hall+.204,stone);
    m.box(x,39.12,c+.207,c+.207,hall+.204,hall+.424,limestone);
    m.box(x,39.12,c+.136,c+.136,13.071,13.48,limestone);
    m.box(x,39.12,c+.546,c+.546,13.48,13.73,cream);
    for(const side of pair)m.box(x+side*c*.353,39.122+c*.5,.043,.027,hall+.478,12.987,limestone);
    for(const z of [36.92,39.54,42.05]){
      m.box(x,z,1.211,.582,14.56,14.955,shadow);
      m.box(x,z+.299,1.309,.09,14.951,15.081,cream);
    }
    m.box(x,37.14,.386,8.2,13.525,13.73,limestone);
    if(j%2)shade(m,x-pitch*.5,36.95,1.26,1.26,13.72);
  }
  for(const side of pair)solid(m,axis+side*pitch*13.5,35.42,1,1,hall,13.73,wall);
  if(!m.near)return;
  for(const y of [13.81,14.458,15.194,15.382])m.box(axis,42.28,98.42,.19,y,y+.055,cream);
  for(let j=0;j<=27;j++)m.box(axis+(j-13.5)*pitch,37.538,.044,9.42,hall,hall+.006,granite);
  for(let j=0;j<=4;j++)m.box(axis,33.58+j*1.92,95,.036,hall,hall+.008,stone);
}
function mapTable(m,x,z){
  m.frame(x,z,0,()=>{
    // The river model has two separate truss faces, cross bracing,
    // tapered piers, a strip of waterfront and a short rake of coaches.
    solid(m,0,0,6.34,2.81,hall,hall+.704,walnut,oak);
    if(!m.near)return;
    m.box(0,0,6.463,2.939,hall+.694,hall+.766,bronze);
    m.box(0,0,6.25,2.76,hall+.765,hall+.778,0x658c94);
    for(const s of pair){
      m.box(s*2.63,0,.98,2.749,hall+.777,hall+.851,0x899863);
      m.box(s*2.616,0,.994,.483,hall+.85,hall+.916,granite);
      m.box(0,s*1.095,4,.026,hall+.779,hall+.78,0xb4c7c4);
      for(const u of [2.335,2.763,2.969])for(const a of pair){
        const t=hall+.952+(u-2.31)*.28;
        m.box(s*u,a*.786,.15,.283,hall+.851,t,cream,0,1,1,brick);
      }
    }
    for(let i=-2;i<=2;i++){
      const xx=1.091*i;
      m.box(xx,0,.125,.486,hall+.775,hall+.986,stone);
      m.box(xx,0,.166,.538,hall+.986,hall+1.018,limestone);
    }
    m.box(0,0,4.585,.381,hall+1.018,hall+1.052,iron);
    for(const s of pair){
      const Z=s*.171;
      m.box(0,Z,4.4,.036,hall+1.294,hall+1.327,iron);
      for(let i=0;i<17;i++){
        const X=(i-8)*.27275;
        m.box(X,Z,.029,.032,hall+1.05,hall+1.301,iron);
        if(i===16)break;
        m.beam([X,hall+(i%2?1.307:1.05),Z],[X+.27275,hall+(i%2?1.05:1.307),Z],.02,iron);
      }
    }
    for(let j=0;j<3;j++){
      const X=-1.285+j*.621;
      m.box(X,0,.58,.135,hall+1.052,hall+1.197,j===0?cedar:0x37664d,0,1,1,cream);
      m.box(X,.069,.524,.007,hall+1.139,hall+1.179,light);
    }
    lintel(m,0,1.421,1.741,hall+.254,hall+.586,walnut,5);
  });
}
function display(m,x,z,turn){
  m.frame(x,z,turn,()=>{
    solid(m,0,0,2.165,.92,hall,hall+.916,walnut,cream);
    if(!m.near)return;
    m.box(0,.455,1.927,.026,hall+.13,hall+.818,oak);
    for(const s of pair)for(const d of pair)m.box(s*1.038,d*.432,.045,.046,hall+.915,hall+1.873,bronze);
    m.box(0,0,2.157,.958,hall+1.855,hall+1.945,bronze,0,1,1,walnut);
    m.box(0,0,1.978,.786,hall+1.821,hall+1.854,0xffedcc);
    for(let j=0;j<3;j++){
      const a=j*.666-.666,h=hall+1.08+.121*j;
      m.ring(a,0,.164,.124,hall+.923,.18,.143,h,0x60857e,12);
      m.ring(a,0,.18,.143,h,.071,.071,h+.111,0x8aaba3,12);
      m.ring(a,0,.071,.071,h+.111,.082,.082,h+.207,0x547570,12,shadow);
      m.box(a,.299,.231,.099,hall+.918,hall+.956,cream);
    }
  });
}


function shipTable(m,x,z){
  m.frame(x,z,0,()=>{
    solid(m,0,0,5.383,2.771,hall,hall+.713,walnut,oak);
    if(!m.near)return;
    m.box(0,0,5.476,2.901,hall+.714,hall+.798,bronze);
    m.box(0,0,5.35,2.78,hall+.799,hall+.82,0x65939a);
    const keel=hall+.819;
    for(let j=-1;j<=1;j++)m.ring(0,0,2.04+j*.14,.39+j*.04,keel+(j+1)*.097,2.18+j*.14,.43+j*.04,keel+(j+2)*.097,j<0?brick:iron,20,cream);
    m.box(-.28,0,2.631,.622,keel+.29,keel+.56,cream);
    m.box(-.28,0,2.392,.638,keel+.402,keel+.518,iron);
    m.box(-.28,0,2.712,.812,keel+.56,keel+.616,cream);
    m.box(.57,0,.57,.419,keel+.616,keel+.878,cream);
    m.box(.57,0,.58,.433,keel+.749,keel+.846,glass);
    m.box(.57,0,.642,.501,keel+.879,keel+.917,brick);
    for(const s of pair){
      m.disc(-.651,s*.181,.085,keel+.61,keel+.894,brick,9);
      m.disc(-.651,s*.181,.086,keel+.894,keel+.976,iron,9);
      for(let j=-5;j<5;j++)m.box(-.159+.252*j,s*.323,.02,.017,keel+.388,keel+.541,cream);
    }
    for(const u of [-1.81,1.45])m.disc(u,0,.029,keel+.266,keel+1.191,bronze,6);
    lintel(m,0,1.427,1.741,hall+.254,hall+.586,walnut,9);
  });
}

function halls(m){
  // Three open bays interrupt the tall, deeply recessed facade.
  floor(m,axis,25.2,37.2,16.25,hall);
  floor(m,axis,13.1,60.58,8.39,hall,0xc6b9a2);
  for(const side of pair){
    const x=axis+side*33.244;
    solid(m,x,25.33,29.44,16.42,-.934,13.77,wall);
    solid(m,axis+side*17.068,33.144,3.162,.705,hall,6.418,wall);
    solid(m,axis+side*6.78,33.144,9.675,.705,hall,6.418,wall);
    solid(m,axis+side*10.29,17.52,16.63,.67,hall,6.418,limestone);
    solid(m,axis+side*38.948,13.135,18.03,8.54,-.532,13.77,wall);
    for(const i of [6,7,8,9,10,11,12,13]){
      const X=axis+side*pitch*i;
      opening(m,X,33.561,1.951,3.681,1.92);
    }
    if(m.near){
      for(let j=0;j<6;j++){
        const z=19.24+j*2.45;
        m.frame(axis+side*18.497,z,side*PI*.5,()=>{
          lintel(m,0,0,2.056,hall+.921,hall+3.218,walnut,6+j%3);
        });
      }
    }
    for(const j of [5.805,10.071])display(m,axis+j*side,29.941,PI);
    for(const j of [5,14])slatBench(m,axis+j*side,19.33,hall);
    if(m.near){
      for(const j of [2.42,10.88,16.53])fan(m,axis+j*side,32.342,hall,side);
      for(const j of [2.5,15])fan(m,axis+j*side,18.31,hall,side);
      for(let j=0;j<8;j++)m.box(axis+side*(j+.5)*2.195,25.13,.018,15.3,hall,hall+.009,stone);
      for(let j=0;j<7;j++)shade(m,axis+side*8.839,19.087+j*2.16,1.75,1.12,6.413);
      for(const r of [-1,1])m.box(axis+side*11.97+r*.063,25.26,.093,14.87,hall,hall+.009,cedar);
    }
  }
  overhead(m,axis,25.403,37.28,16.282,6.418,13.76,wall);
  overhead(m,axis,33.124,31.107,.813,4.606,6.418,limestone);
  overhead(m,axis,17.532,6.21,.697,4.606,6.418,wall);
  for(let j=-13;j<=13;j++)opening(m,axis+j*pitch,33.566,2.038,4.315,7.375);
  for(const j of [-4,0,4])entry(m,axis+j*pitch,33.338,3.551,3.551,hall);
  entry(m,axis,17.468,3.69,3.551,hall);
  m.box(axis,33.994,35.082,1.44,6.111,6.438,cream);
  m.box(axis,33.798,94.33,.533,6.438,6.692,limestone);
  lintel(m,axis,34.547,14.88,4.691,6.104,bronze,2);
  mapTable(m,axis-7.294,25.206);
  shipTable(m,axis+7.294,25.206);
  if(m.near){
    for(let j=-4;j<=4;j++)m.box(axis,25.315+j*1.882,36,.034,hall,hall+.007,granite);
    for(let j=-2;j<=2;j++)shade(m,axis,25.371+j*3.18,2.26,1.26,6.417);
    for(const s of pair){
      lintel(m,axis+9.891*s,17.879,8.521,hall+1,hall+4.053,walnut,s<0?6:7);
      lintel(m,axis+6.781*s,33.542,6.254,hall+.45,hall+3.136,bronze,s<0?7:8);
    }
    for(let i=-6;i<=6;i++)if(Math.abs(i)>2)m.box(axis+i*6.8,33.85,.232,.58,1.06,4.53,cream);
  }
}
function juniper(m,x,z,h,a=1){
  m.disc(x,z,.147,h,h+1.61,walnut,7);
  for(let k=0;k<3;k++)m.ring(x,z,(1-k*.206)*a,(1-k*.206)*a,h+.5+k*.848,.082,.089,h+2.19+k*.934,[0x30564a,0x3b6857,0x496e59][k],9);
}
function courts(m){
  solid(m,-10.171,.287,30.023,17.506,-.721,13.768,wall);
  solid(m,-38.48,-.145,27.48,18.288,-.71,13.766,wall);
  solid(m,30.187,.302,27.206,17.509,-.753,13.769,wall);
  floor(m,10.823,.214,12.142,17.942,hall);
  overhead(m,10.82,.384,12.112,17.393,6.2,13.766,wall);
  for(const z of [-8.047,8.552]){
    for(const s of pair)solid(m,10.817+s*3.968,z,4.203,.712,hall,6.211,wall);
    entry(m,10.817,z,3.425,3.476,hall);
  }
  solid(m,9.56,-40.05,66.29,18.61,-.894,13.78,limestone);
  solid(m,-14.536,-19.945,17.375,23.69,-.675,13.79,wall);
  solid(m,34.109,-19.831,17.842,23.78,-.569,13.79,wall);
  floor(m,9.726,-19.603,31.12,22.713,hall,0xccc1aa);
  // Two openings in the roof. They have distinct floors and walls,
  // and there is no collision surface across either opening.
  for(const [x,z,w,d] of [
    [axis,25.312,96.214,16.626],[axis-38.952,12.967,18.121,8.555],[axis+38.95,12.967,18.117,8.556],
    [-4.484,.216,96.335,17.645],[-14.682,-19.544,17.56,23.496],[34.275,-19.523,18.061,23.487],[9.457,-40.156,66.967,18.816]
  ]){
    overhead(m,x,z,w,d,13.753,14.09,edge,brick);
    m.box(x,z,w-.413,d-.416,14.091,14.433,cedar,0,1,1,brick);
    if(m.near)m.loft(x,z,w-.413,d-.416,14.433,14.091);
  }
  for(let i=0;i<15;i++)opening(m,9.56+(i-7)*4.18,-49.368,2.36,3.523,7.584);
  for(const side of pair){
    const xx=side<0?-51.85:44.048;
    m.frame(xx,3.12,-side*PI/2,()=>{
      for(let i=0;i<11;i++)opening(m,(i-5)*3.88,.114,2.092,3.86,7.071);
    });
    if(!m.near)continue;
    for(const j of [0,1]){
      const y=hall+.936+j*5.862;
      for(let i=0;i<7;i++)opening(m,9.64+(i-3)*4.278,-30.736,1.906,3.57,y);
      for(let i=0;i<6;i++){
        m.frame(9.726+side*15.447,-19.714+(i-2.5)*3.53,side*PI/2,()=>{
          opening(m,0,.127,1.832,3.262,y);
        });
      }
    }
  }
  for(const side of pair){
    const x=9.63+side*8.85;
    solid(m,x,-18.968,5.827,12.627,hall,hall+.378,limestone,0x798550);
    if(m.near)for(const j of [-1,0,1])juniper(m,x,-18.94+4.019*j,hall+.398,j?.84:1.24);
    slatBench(m,x-side*3.878,-19.403,hall,-side*PI*.5);
    if(!m.near)continue;
    for(let j=0;j<6;j++)opening(m,axis+side*(j+1)*4.02,9.086,1.707,3.15,hall+6.42);
    fan(m,10.817+side*2.484,-8.919,hall,side);
    if(side===1)for(const j of [-1,1])lintel(m,10.817+j*3.923,8.943,3.054,hall+.77,hall+3.544,bronze,j<0?6:8);
  }
  if(m.near)for(let j=0;j<4;j++)shade(m,10.868,-6.36+j*4.17,1.381,1.31,6.154);
  for(const u of [-25.591,-14.56,18.491]){
    solid(m,u,13.352,5.416,2.18,hall,hall+.4,stone,0x728252);
    if(m.near)for(const j of [-1,1])juniper(m,u+j*1.45,13.352,hall+.421,.83);
  }
}
export function sinuijuMuseum(m){
  portico(m);
  halls(m);
  courts(m);
}


// The L-shaped inn is just south of the station. The station photograph
// looks the other way. Windows, floor count and furnishings are estimates.
const innAxis=7.62,terracotta=0xaa6245,plaster=0xf1d6ac,base=0xc28069;
function hotelRoof(m,x,z,w,d,y){
  const a=w*.5,b=d*.5,t=y+1.961;
  const lf=[x-a,y,z+b],rf=[x+a,y,z+b],lr=[x-a,y,z-b],rr=[x+a,y,z-b];
  const L=[x-a+b*.739,t,z],R=[x+a-b*.739,t,z];
  m.face(lf,rf,R,L,terracotta);
  m.face(rr,lr,L,R,brick);
  m.tri(lr,lf,L,cedar);
  m.tri(rf,rr,R,cedar);
  m.beam(L,R,.166,brick);
  if(m.near){
    for(const side of pair){
      for(let i=-a+.28;i<a;i+=.942){
        const q=Math.max(-a+b*.739,Math.min(a-b*.739,i));
        m.beam([x+i,y+.003,z+b*side],[x+q,t,z],.038,0xbe785a);
      }
    }
    for(const f of [lf,lr])m.beam(f,L,.136,brick);
    for(const f of [rf,rr])m.beam(f,R,.136,brick);
    const n=Math.ceil(b/.34),d=b/n;
    for(let j=0;j<n;j++){
      const rise=(j+.5)/n;
      for(const side of pair)m.loft(x,z+side*(b-(j+.5)*d),w-1.478*(j+.5)*d,d,t-1.961*(1-rise),y-.112);
    }
  }
}
function innTop(m){
  const x=innAxis;
  solid(m,x,6.347,60.784,13.813,4.793,16.287,plaster);
  solid(m,-18.065,-15.432,11.552,29.602,-1.451,16.284,plaster);
  for(const [y,h,c] of [[4.677,.31,wall],[8.612,.14,base],[12.371,.14,base],[16.058,.171,wall]]){
    m.box(x,6.396,61.258,14.24,y,y+h,c);
    m.box(-18.067,-15.143,11.991,30.655,y,y+h,c);
  }
  overhead(m,x,6.421,62.235,15.075,16.288,16.648,cream);
  overhead(m,-18.334,-15.99,12.551,29.73,16.284,16.644,cream);
  hotelRoof(m,x,6.32,62.56,15.42,16.643);
  m.frame(-18.21,-15.628,PI*.5,()=>hotelRoof(m,0,0,30.4,12.934,16.648));
  for(const side of pair){
    m.frame(x,6.347,side<0?PI:0,()=>{
      for(let k=0;k<3;k++)for(let j=-8;j<=8;j++){
        const u=j*3.472;
        if(side<0&&j>=6)continue;
        opening(m,u,6.933,2.108,2.138,5.864+3.778*k,cream,(j*3+k)%4===1?1:10);
      }
      if(m.near){
        for(let j=-8;j<=8;j+=4)m.box(j*3.472+1.441,6.975,.29,.279,5.087,16.054,cream);
        for(let j=-7;j<=7;j+=7){
          m.box(j*3.472,7.047,.109,.117,4.603,16.153,granite);
          for(let k=1;k<=3;k++)m.box(j*3.472,7.084,.133,.178,4.54+3.362*k,4.614+3.362*k,iron);
        }
      }
    });
    m.frame(-18.065+5.776*side,-15.414,-side*PI/2,()=>{
      for(let i=-3;i<=3;i++)for(let j=0;j<4;j++)
        opening(m,i*3.677,.022,1.855,2.023,1.675+j*3.909,cream,10);
    });
    m.frame(x+30.392*side,6.341,-side*PI/2,()=>{
      for(let k=0;k<3;k++)for(let j=-1;j<=1;j++)opening(m,j*3.475,.021,2.026,2.124,5.876+k*3.778,cream,10);
    });
  }
  for(let k=0;k<4;k++)for(const s of pair)m.frame(-18.06,-30.255,PI,()=>opening(m,s*2.664,0,1.963,2.157,1.59+k*3.9,cream,10));
}
function luggage(m,x,z,y,turn,c){
  m.frame(x,z,turn,()=>{
    m.box(0,0,.531,.287,y+.042,y+.71,c);
    for(const s of pair){
      m.box(s*.17,.004,.059,.309,y+.049,y+.715,walnut);
      m.box(s*.16,0,.066,.154,y,y+.059,iron);
      m.box(s*.098,0,.033,.041,y+.701,y+.792,bronze);
      m.box(s*.174,.16,.046,.018,y+.509,y+.601,gold);
    }
    m.box(0,0,.232,.051,y+.784,y+.827,iron);
    m.box(0,.152,.122,.017,y+.219,y+.308,cream);
  });
}
function desk(m){
  solid(m,innAxis,3.981,7.43,1.031,.6,1.584,walnut);
  m.box(innAxis,3.976,7.643,1.227,1.584,1.718,cream);
  if(!m.near){
    for(let i=0;i<5;i++)m.box(1.626+i*.65,3.634+i%2*.41,.604,.492,.6,1.32,i%2?iron:cedar);
    return;
  }
  for(let j=-9;j<=9;j++)m.box(innAxis+.369*j,4.511,.31,.072,.677,1.474,j%2?oak:0x925f38);
  for(const s of pair){
    m.frame(innAxis+s*2.65,4.056,s*.185,()=>{
      m.box(0,0,.591,.331,1.718,1.769,iron);
      m.box(0,0,.133,.088,1.769,1.952,iron);
      m.box(0,0,.584,.054,1.945,2.293,shadow);
      panel(m,0,-.031,.512,1.968,2.262,light);
    });
  }
  for(let j=0;j<3;j++){
    const x=innAxis-1.391+.31*j;
    m.box(x,4.067,.229,.372,1.716,1.763,cedar);
    m.box(x,4.069,.202,.349,1.763,1.777,cream);
    for(let k=0;k<4;k++)m.box(x,4.131-k*.036,.179,.014,1.777,1.79,stone);
  }
  m.disc(8.322,4.19,.13,1.718,1.751,iron,12);
  m.ring(8.322,4.19,.115,.115,1.752,.047,.047,1.851,gold,14);
  m.disc(8.322,4.19,.036,1.85,1.894,gold,9);
  lintel(m,innAxis,.198,2.347,3.224,4.133,walnut,12);
  for(const s of pair){
    const x=innAxis+3.044*s;
    m.box(x,.297,3.24,.212,1.591,3.792,walnut);
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      const u=x+(i-3.5)*.39,h=1.664+j*.526;
      m.box(u,.406,.348,.03,h,h+.48,shadow);
      if((i+6*j)%5===2)continue;
      m.box(u,.437,.035,.027,h+.164,h+.413,bronze);
      m.box(u,.46,.114,.046,h+.081,h+.27,gold);
      m.box(u,.488,.081,.014,h+.149,h+.221,cream);
    }
  }
  for(let i=0;i<5;i++)luggage(m,1.626+i*.65,3.634+i%2*.41,.6,.16*i,[cedar,iron,oak,0x355677,0x9d7039][i]);
  m.rect(2.93,3.782,3.467,1.078,1.32,.6);
}
function breakfast(m,x,z){
  m.frame(x,z,0,()=>{
    solid(m,0,0,1.522,.944,1.342,1.434,oak,wall);
    if(!m.near){
      for(const s of pair){
        m.frame(0,.89*s,s<0?0:PI,()=>bench(m,.641,.56,.6,1.132,1.583,0x566c52));
        const u=s*.62;
        m.face([u,.6,-.36],[u,.6,.36],[u,1.342,.36],[u,1.342,-.36],walnut);
      }
      return;
    }
    for(const s of pair){
      for(const d of pair){
        m.box(s*.62,d*.349,.088,.08,.6,1.341,walnut);
        m.box(s*.234,d*1.036,.073,.076,.6,1.012,walnut);
        m.box(s*.234,d*.718,.068,.078,.6,1.01,walnut);
      }
      solid(m,0,s*.89,.641,.56,1,1.132,0x566c52);
      m.box(0,s*1.125,.62,.106,1.09,1.583,walnut);
      m.disc(0,s*.26,.163,1.436,1.457,cream,13);
      m.ring(0,s*.26,.082,.082,1.458,.117,.117,1.547,0xd3dad5,11,0x674423);
      for(let j=0;j<2;j++)m.box(.213+.031*j,s*.26,.016,.309,1.434,1.454,walnut);
      m.disc(-.323,s*.291,.055,1.433,1.554,cream,10);
    }
    m.rect(0,0,1.54,2.28,1.454,.6);
  });
}
function innHall(m){
  floor(m,innAxis,6.36,60.764,13.704,.6,0xc8bba2);
  solid(m,-16.058,6.331,13.341,13.722,-1.14,4.786,plaster);
  solid(m,32.026,6.321,11.972,13.737,-1.1,4.789,plaster);
  solid(m,8.703,-.078,36.994,.501,.6,4.793,wall);
  for(const s of pair){
    solid(m,innAxis+9.584*s,12.884,15.376,.517,.6,4.793,wall);
    solid(m,innAxis+5.685*s,3.198,.368,6.656,.6,4.792,wall);
    solid(m,innAxis+5.685*s,11.896,.368,2.168,.6,4.792,wall);
    overhead(m,innAxis+5.685*s,8.586,.367,4.396,3.673,4.79,wall);
    for(let j=2;j<=8;j++)opening(m,innAxis+s*3.472*j,13.243,2.33,2.348,1.432,cream,10);
    for(let j=1;j<=3;j++)slatBench(m,innAxis+s*(j*3.217+5.063),11.582,.6,PI);
  }
  solid(m,25.474,12.861,1.409,.524,.6,4.792,wall);
  entry(m,innAxis,13.114,3.411,3.44,.6,iron);
  overhead(m,innAxis,12.883,4,.518,4.021,4.81,plaster);
  floor(m,innAxis,15.228,15.183,4.416,.6);
  steps(m,innAxis,17.436,12.5,4,.375);
  overhead(m,innAxis,15.442,15.412,5.742,4.142,4.715,plaster,base);
  m.box(innAxis,18.299,15.5,.18,4.251,4.39,base);
  for(const s of pair)solid(m,innAxis+6.314*s,16.622,.418,.448,.6,4.14,cream);
  lintel(m,innAxis,18.333,11.727,4.572,6.144,iron,3);
  desk(m);
  if(!m.near)return innTables(m);
  m.frame(13.048,8.692,PI/2,()=>lintel(m,0,.026,2.756,3.678,4.59,cedar,13));
  for(const s of pair){
    fan(m,innAxis+2.797*s,12.08,.6,s);
    fan(m,innAxis+4.712*s,15.398,.6,s);
    for(let j=0;j<6;j++)m.box(innAxis+s*(j+1)*2.673,6.473,.028,12.337,.6,.621,stone);
  }
  for(let j=-3;j<=4;j++)for(const z of [3.943,8.712])shade(m,innAxis+j*4.036,z,1.961,1.149,4.773);
  for(const j of [-4,-3,-2,2,3,4]){
    interiorWindow(m,innAxis+j*3.472,12.561,2.329,1.434,2.344,PI);
    if(j>0)interiorWindow(m,innAxis+j*3.472,.218,2.148,1.425,2.333,0);
  }
  for(const s of pair)m.frame(s<0?-9.322:25.984,6.362,s*PI/2,()=>{
    m.box(0,0,12.983,.103,.599,1.184,oak);
    m.box(0,.051,13.018,.081,1.176,1.258,walnut);
    for(const j of [-1,1])lintel(m,j*3.156,.049,4.979,1.683,4.119,walnut,j<0?7:8);
  });
  for(let j=1;j<6;j++)m.box(innAxis,j*2.231,33.982,.024,.6,.619,stone);
  innTables(m);
}
function innTables(m){
  for(const x of [15.538,19.557,23.542])for(const z of [2.311,5.596])breakfast(m,x,z);
  slatBench(m,-5.263,2.12,.6);
  slatBench(m,-5.263,5.736,.6,PI);
  solid(m,-5.263,3.836,2.144,.719,.6,1.085,oak);
  lintel(m,-5.303,.253,6.529,1.694,3.992,walnut,6);
}
export function sinuijuInn(m){
  innTop(m);
  innHall(m);
}


// The blue-roofed library on the survey, distinct from any new building
// without a confirmed location. The three floors and reading room are a study.
const blue=0x50778b,slate=0x46617b,teal=0x30605d,pale=0xc9d3bf;
function libraryRoof(m){
  const a=25.792,b=9.088,h=11.877,t=13.716;
  const L=[-19.487,t,0],R=[19.487,t,0];
  const lf=[-a,h,b],rf=[a,h,b],lr=[-a,h,-b],rr=[a,h,-b];
  overhead(m,0,0,51.413,17.957,11.477,h,cream);
  m.face(lf,rf,R,L,blue);
  m.face(rr,lr,L,R,blue);
  m.tri(lr,lf,L,slate);
  m.tri(rf,rr,R,slate);
  m.beam(L,R,.159,slate);
  if(!m.near)return;
  for(const s of pair){
    for(let i=-28;i<=28;i++){
      const x=i*.895;
      m.beam([x,h+.022,b*s],[x*.761,t+.011,0],.044,0x7091a0);
    }
    m.beam([-a,h,b*s],L,.12,slate);
    m.beam([a,h,b*s],R,.12,slate);
    for(let i=0;i<30;i++){
      const p=(i+.5)/30;
      m.loft(0,s*b*(1-p),2*a-12.61*p,b/30,h+(t-h)*p,h-.063);
    }
  }
}
// Upright faces for wall bands, partitions and the two sides of each shelf.
// The neighbouring floor/ceiling or the bookcase cap closes the ends.
function sides(m,x,z,w,d,y,t,c,books=false){
  for(const s of pair){
    const a=x-s*w/2,b=x+s*w/2,u=z+s*d/2,v=z-s*d/2;
    m.face([a,y,u],[b,y,u],[b,t,u],[a,t,u],books?white:c,books?11:0,
      books?[[0,.118],[1,.118],[1,1],[0,1]]:undefined);
    m.face([b,y,u],[b,y,v],[b,t,v],[b,t,u],c);
  }
}
function top(m,x,z,w,d,y,c){
  const a=x-w/2,b=x+w/2,u=z+d/2,v=z-d/2;
  m.face([a,y,u],[b,y,u],[b,y,v],[a,y,v],c);
}
function bookcase(m,x,z,y,turn,n=2){
  m.frame(x,z,turn,()=>{
    const w=n*2.14;
    if(!m.near){
      sides(m,0,0,w,.679,y,y+2.058,walnut,true);
      return top(m,0,0,w,.679,y+2.058,oak);
    }
    solid(m,0,0,w,.679,y,y+2.058,walnut,oak);
    for(const s of pair)m.frame(0,0,s===1?0:PI,()=>{
      for(let j=0;j<n;j++){
        const u=(j+.5)*2.14-w/2;
        const a=u-1.037,b=u+1.037,l=y+.158,r=y+1.963;
        m.face([a,l,.382],[b,l,.382],[b,r,.382],[a,r,.382],white,11,
          [[0,.118],[1,.118],[1,1],[0,1]]);
      }
      for(let j=0;j<=n;j++)m.box(j*2.14-w/2,.366,.074,.089,y+.048,y+2.019,oak);
      for(let j=0;j<5;j++)m.box(0,.36,w+.119,.059,y+.101+j*.455,y+.153+j*.455,oak);
    });
  });
}
function spread(m,x,z,y,turn,c){
  m.frame(x,z,turn,()=>{
    for(const s of pair){
      m.box(s*.115,0,.229,.322,y,y+.025,c);
      const l=-.149,r=.149,end=.215*s;
      const crease=y+.093,tip=y+.067;
      m.face([0,crease,l],[end,tip,l],[end,tip,r],[0,crease,r],cream);
      m.face([end,tip,l],[end,y+.025,l],[end,y+.025,r],[end,tip,r],wall);
      for(const v of [l,r])m.face([0,crease,v],[end,tip,v],[end,y+.025,v],[0,y+.025,v],limestone);
      for(let j=0;j<8;j++)m.beam([.031*s,crease-.002,l+.064+.025*j],[.18*s,tip+.005,l+.064+.025*j],.007,iron);
    }
  });
}
function studyTable(m,x,z){
  m.frame(x,z,0,()=>{
    if(!m.near){
      top(m,0,0,3.771,1.271,1.368,0xb48253);
      for(const s of pair){
        const a=s*1.715;
        m.face([a,.6,-1.297],[a,.6,1.297],[a,1.07,1.297],[a,1.07,-1.297],walnut);
        m.face([a,1.07,-.62],[a,1.07,.62],[a,1.368,.62],[a,1.368,-.62],walnut);
        top(m,0,s*1.075,3.45,.569,1.07,oak);
        panel(m,0,s*1.274,3.45,1.07,1.502,walnut);
      }
      return;
    }
    solid(m,0,0,3.771,1.271,1.273,1.368,walnut,0xb48253);
    m.rect(0,0,3.771,2.71,1.38,.6);
    for(const i of [-1,0,1]){
      const a=i*1.19;
      m.disc(a,0,.128,1.368,1.39,bronze,8);
      m.disc(a,0,.032,1.389,1.761,bronze,7);
      lightBox(m,a,0,.456,.201,1.671,1.759);
      m.box(a,0,.494,.232,1.754,1.861,teal);
      for(const s of pair){
        const u=1.075*s;
        for(const p of pair)m.box(a+p*.209,u+.181*s,.069,.076,.6,1.439,walnut);
        m.box(a,u,.562,.569,1.006,1.07,oak);
        m.box(a,u+.199*s,.535,.071,1.225,1.502,walnut);
        m.box(a,u-.192*s,.385,.083,.6,1.006,walnut);
        if(!i||s===i)spread(m,a,s*.383,1.369,.11*s,teal);
      }
    }
    for(const p of pair)for(const s of pair)m.box(p*1.729,s*.503,.112,.115,.6,1.274,walnut);
  });
}
function globe(m,x,z){
  if(!m.near){
    m.beam([x,.6,z],[x,1.45,z],.34,oak);
    m.ring(x,z,.01,.01,1.424,.584,.584,2.02,0x46798b,6,null);
    m.ring(x,z,.584,.584,2.02,.01,.01,2.584,0x46798b,6,null);
    return;
  }
  m.disc(x,z,.538,.6,.728,walnut);
  m.disc(x,z,.18,.724,1.273,oak);
  m.disc(x,z,.535,1.267,1.356,bronze);
  m.rect(x,z,1.09,1.09,2.584,.6);
  const sea=0x46798b,land=0x9da778;
  function point(i,j,r){
    const a=i*PI/18,b=j*PI/15;
    return [x+r*sin(b)*cos(a),2.02+r*cos(b),z+r*sin(b)*sin(a)];
  }
  for(let i=0;i<36;i++){
    for(let j=0;j<15;j++){
      const coast=(i-11)**2/22+(j-4)**2/6<1||(i-9)**2/5+(j-8)**2/9<1||
        (i-17)**2/3+(j-10)**2/2<1||(i-31)**2/11+(j-5)**2/6<1||
        (i-33)**2/4+(j-9)**2/9<1;
      const c=j<1||j>13?cream:coast?land:sea;
      m.face(point(i,j,.578),point(i+1,j,.578),point(i+1,j+1,.578),point(i,j+1,.578),c);
    }
    m.beam(point(i,7.5,.582),point(i+1,7.5,.582),.012,light);
    const a=i*PI/18,b=(i+1)*PI/18;
    m.beam([x+.633*sin(a),2.02+.633*cos(a),z],[x+.633*sin(b),2.02+.633*cos(b),z],.043,bronze);
  }
}
function libraryShell(m){
  floor(m,0,0,50.032,16.73,.6,0xd8c9b3);
  solid(m,0,0,50.028,16.74,4.612,11.478,wall);
  solid(m,0,-8.116,50.03,.51,.6,4.612,pale);
  for(const s of pair){
    solid(m,24.69*s,0,.673,16.73,.6,4.612,pale);
    solid(m,13.555*s,8.078,22.915,.574,.6,4.612,pale);
    for(const [y,h]of [[4.471,.264],[7.902,.183],[11.24,.181]]){
      if(m.near)m.box(s*12.578,0,25.156,17.041,y,y+h,cream);
      else if(s===1)sides(m,0,0,50.312,17.041,y,y+h,cream);
    }
    m.frame(0,0,s<0?PI:0,()=>{
      for(let i=-6;i<=6;i++){
        const x=i*3.815;
        for(let j=0;j<3;j++){
          if(s===1&&Math.abs(i)<2&&j===0)continue;
          opening(m,x,8.418,2.627,2.096,1.509+3.628*j,teal,(j+i)%3?1:10);
        }
        if(m.near)for(const p of pair)m.box(x+1.731*p,8.451,.178,.229,4.738,11.21,limestone);
      }
    });
    m.frame(s*25.066,0,-s*PI/2,()=>{
      for(let i=-1;i<=1;i++)for(let k=0;k<3;k++)
        opening(m,i*4.577,0,2.757,2.064,1.52+3.634*k,teal);
    });
  }
  overhead(m,0,8.061,4.53,.626,4.076,4.623,pale);
  if(m.near)entry(m,0,8.309,3.891,3.547,.6,teal);
  else{
    for(const s of pair){
      const u=1.847*s;
      panel(m,s*1.946,8.489,.197,.6,4.147,teal);
      m.face([u,.6,8.489],[u,.6,8.129],[u,4.147,8.129],[u,4.147,8.489],teal);
    }
    panel(m,0,8.489,4.091,3.787,4.147,teal);
    panel(m,0,8.53,4.321,4.147,4.305,cream);
  }
  floor(m,0,10.363,17.527,4.006,.6);
  steps(m,0,12.366,16.2,4,.414);
  overhead(m,0,10.866,18.076,5.338,4.339,4.834,cream,slate);
  for(const s of pair){
    for(const x of [5.649,7.851]){
      if(!m.near){
        sides(m,x*s,12.003,.493,.494,.6,4.339,cream);
        continue;
      }
      solid(m,x*s,12.003,.493,.494,.6,4.339,cream);
      m.box(x*s,12.003,.682,.683,.6,1.059,stone);
      m.box(x*s,12.003,.641,.649,4.127,4.343,bronze);
    }
    if(m.near)m.box(3.891*s,8.412,1.955,.15,.727,4.316,limestone);
    else panel(m,3.891*s,8.487,1.955,.727,4.316,limestone);
    opening(m,s*3.892,8.503,1.723,2.54,1.33,teal);
  }
  m.box(0,13.487,18.267,.185,4.413,4.528,blue);
  if(m.near)lintel(m,0,13.563,12.388,4.735,6.366,teal,4);
  else panel(m,0,13.689,12.3,4.778,6.323,white,4);
  libraryRoof(m);
}
function readingRoom(m){
  // Two cross aisles lead to the catalogue and the reading tables.
  for(const s of pair){
    const partition=m.near?solid:sides;
    for(const z of [-6.452,6.292])partition(m,6.637*s,z,.421,3.19,.6,4.606,wall);
    partition(m,6.637*s,-.272,.421,2.622,.6,4.606,wall);
    for(const z of [-3.259,2.864]){
      if(!m.near){
        for(const side of pair){
          const u=6.637*s+.212*side;
          m.face([u,3.628,z-1.945],[u,3.628,z+1.945],[u,4.609,z+1.945],[u,4.609,z-1.945],wall);
        }
        top(m,6.637*s,z,.424,3.891,3.628,wall);
        continue;
      }
      overhead(m,6.637*s,z,.424,3.891,3.628,4.609,wall);
      m.frame(6.333*s,z,PI*s/2,()=>lintel(m,0,0,2.465,3.722,4.441,teal,s===1?15:14));
    }
    if(!m.near){
      slatBench(m,s*4.236,10.985,.6,PI/2*s);
      continue;
    }
    for(const x of [3.862,10.345,17.018,22.115])
      for(const z of [-4.964,0,4.961])shade(m,s*x,z,1.652,.792,4.603);
    for(const axis of pair){
      m.box(s*15.51,axis*7.727,17.51,.128,.602,1.184,oak);
      m.box(s*15.51,axis*7.69,17.51,.156,1.184,1.243,teal);
    }
    for(const z of [-4.577,0,4.577])interiorWindow(m,s*24.261,z,2.751,1.511,2.082,s*PI/2);
    for(let j=0;j<4;j++)
      interiorWindow(m,-(j+2.91)*3.815,s*7.682,2.631,1.505,2.1,s>0?PI:0);
    for(let j=1;j<8;j++)m.box(s*3.17*j,0,.034,15.48,.6,.621,stone);
    fan(m,s*4.98,6.699,.6,s);
    slatBench(m,s*4.236,10.985,.6,PI/2*s);
    fan(m,s*6.718,10.596,.6,s);
  }
  for(const x of [-10.634,-15.016,-19.398,-22.631]){
    for(const z of [-4.269,4.27])bookcase(m,x,z,.6,PI/2);
  }
  for(const z of [-7.183,7.177])for(const x of [11.162,19.526])bookcase(m,x,z,.6,0,3);
  for(const x of [11.182,19.566])for(const z of [-3.056,3.067])studyTable(m,x,z);
  if(m.near)for(let j=-3;j<=3;j++)m.box(0,j*2.23,48.57,.029,.6,.619,stone);
  solid(m,0,-2.19,5.549,1.111,.6,1.56,teal,oak);
  if(m.near)catalogue(m);
  bookcase(m,-3.843,-7.236,.6,0);
  bookcase(m,3.843,-7.236,.6,0);
  globe(m,0,-6.041);
  if(m.near)lintel(m,0,-7.773,3.359,2.751,4.09,teal,7);
}
function catalogue(m){
  m.box(0,-1.596,5.413,.118,.942,1.215,oak);
  m.box(0,-2.19,5.871,1.184,1.544,1.665,walnut,0,1,1,cream);
  spread(m,0,-1.978,1.667,.12,teal);
  for(const s of pair){
    for(let k=0;k<5;k++){
      const y=1.668+.085*k;
      m.frame(s*1.707,-2.145,s*.122*k,()=>{
        m.box(0,0,.415,.322,y,y+.073,k%2?cedar:teal);
        m.box(.016,.016,.403,.314,y+.01,y+.066,wall);
      });
    }
  }
}
export function sinuijuReading(m){
  libraryShell(m);
  readingRoom(m);
}

// The two still bronzes use different silhouettes. They share the original
// bronze surface tools with other monuments. No animated rig or portrait.
const cast=0x975f43,fold=0x6a4130,sun=0xb17c54,darkCast=0x452b22;
function coatStudy(m,long){
  const n=m.near?14:6;
  const origin=m.data.length;
  for(const s of pair){
    const x=s*.537,z=s*(long?.354:-.218);
    profile(m,fold,[[.077,x,z,.317,.28],[.487,x,z,.32,.322],
      [2.27,s*.441,z*.54,.361,.315],[4.59,s*.39,0,.405,.488]],n);
    oval(m,darkCast,x,.206,z+.234,.355,.203,.748,n,m.near?7:3);
    if(m.near){
      oval(m,cast,x,.303,z+.127,.326,.207,.538,12,5);
      sweep(m,sun,[[x,.71,z+.3,.027],[s*.434,2.95,z*.574+.316,.025],[s*.421,3.9,z*.36+.417,.025]],5);
    }
  }
  const drape=(p,a)=>[p[0]+.04*sin(a*7),p[1]+.12*cos(a*2),p[2]+.044*cos(a*11)];
  profile(m,cast,[
    [long?2.64:4.043,0,-.103,long?1.219:1.036,.784,drape],
    [long?3.656:4.289,-.021,-.061,long?1.09:1.01,.686],
    [4.772,-.026,-.078,1.009,.611],[5.604,-.027,-.047,1.02,.668],
    [6.447,0,-.067,1.154,.732],[7.347,0,0,1.184,.635],
    [7.594,0,.014,.552,.43],[7.762,0,.027,.376,.392]
  ],m.near?22:7);
  const handToWaist=long?-1:1;
  for(const s of pair){
    const bent=handToWaist===s;
    const cuff=bent?[s*1.062,5.509,.386]:[s*1.265,4.689,.072];
    sweep(m,cast,[[s*.731,7.207,-.018,.276],[s*1.091,7.061,.021,.421],
      [s*1.258,6.577,-.092,.394],[s*(bent?1.574:1.301),5.99,bent?-.336:-.097,.354],
      [s*(bent?1.362:1.317),5.639,bent?.018:-.06,.342],[...cuff,.284]],n);
    oval(m,sun,cuff[0]-.083*s,cuff[1]-.244,cuff[2]+.118,.205,.409,.246,n,m.near?6:3);
    if(!m.near)continue;
    for(let j=0;j<4;j++){
      const a=cuff[0]-.013*s,b=cuff[1]-.31,d=cuff[2]+.076*j;
      line(m,fold,.034,[[a+s*.102,b,d],[a+s*.104,b-.118,d],[a-s*.003,b-.272,d]],5);
    }
    flap(m,fold,[[s*.539,7.536,.407],[s*1.014,6.981,.439],
      [s*.587,6.529,.664],[s*.076,5.882,.727]],.04);
    flap(m,sun,[[s*.436,7.558,.478],[s*.821,7.017,.591],[s*.473,6.892,.682]],.049);
    line(m,fold,.048,[[s*.356,5.079,.538],[s*.867,5.168,.389]],6);
    if(long)for(let j=1;j<4;j++){
      const a=PI*.17*j,c=sin(a),d=cos(a);
      line(m,fold,.033,[[s*1.164*c,2.816,.739*d-.038],[s*1.071*c,3.571,.659*d-.027],[s*1.003*c,4.76,.624*d-.072]],5);
    }
  }
  profile(m,fold,[[7.529,0,.027,.447,.363],[7.977,0,.069,.409,.402]],n);
  // Only the outline of the head is shown.
  oval(m,cast,0,8.336,.069,.543,.681,.56,n,m.near?9:4);
  profile(m,fold,[[8.432,.005,-.038,.542,.608],[8.73,.018,-.022,.514,.573],[8.966,-.056,-.066,.351,.382],[9.034,-.043,-.073,0,0]],n);
  if(m.near){
    line(m,sun,.038,[[0,4.381,.638],[0,5.523,.667],[0,6.31,.716]],4);
    for(let j=0;j<(long?6:4);j++)oval(m,sun,.151,4.695+j*.366,.647,.064,.064,.051,7,4);
  }
  const scale=long?1.041:.991;
  for(let i=origin;i<m.data.length;i+=6){
    m.data[i]=m.org[0]+(m.data[i]-m.org[0])*scale;
    m.data[i+1]=4.411+m.data[i+1]*scale;
    m.data[i+2]=m.org[1]+(m.data[i+2]-m.org[1])*scale;
  }
}

function wreath(m,x,z,r){
  const center=.895+r;
  m.rect(x,z,2*r+.1,.772,center+r,.899);
  if(!m.near){
    const p=(i,k)=>[x+k*r*sin(i*PI/4),center+k*r*cos(i*PI/4),z];
    for(let i=0;i<8;i++)m.face(p(i,1),p(i,.57),p(i+1,.57),p(i+1,1),i%2?0x417042:0xb4332a);
    return;
  }
  for(let j=0;j<18;j++){
    const a=j*PI/9,dx=sin(a)*r*.851,dy=cos(a)*r*.851;
    oval(m,j%2?0x417042:0x2c5944,x+dx,center+dy,z,r*.244,r*.26,.18,6,3);
    if(j%3===2)continue;
    oval(m,[0xb4332a,0xffbb47,cream,0xdb7757][j%4],x+dx,center+dy,z+.113,r*.164,r*.183,.149,6,4);
  }
  for(const side of pair){
    m.beam([x+side*r*.707,.899,z-.114],[x,center+r,z],.064,oak);
    m.beam([x+side*.112,center-.714*r,z+.144],[x+side*.239,.958,z+.3],.097,cedar);
  }
}
function garden(m){
  const graniteWall=0xc6c6bd;
  // Green band and two pale paved areas visible in both Sentinel passes.
  // Individual trees, flower beds, pedestals and paths are estimates.
  solid(m,0,-4.64,33.176,1.338,-.924,7.192,graniteWall);
  solid(m,0,-4.691,34.104,1.764,7.181,7.631,limestone);
  for(const s of pair){
    solid(m,s*20.979,-4.62,9.741,.849,-.979,5.78,graniteWall);
    solid(m,s*21.113,-4.62,9.91,1.212,5.775,6.145,cream,edge);
    solid(m,s*12.142,-14.217,20.813,11.665,-1.123,.296,stone,0x607e4f);
    solid(m,s*20.077,5.856,10.581,12.544,-1.123,.318,stone,0x5b7647);
    if(m.near){
      for(let i=0;i<4;i++){
        for(const z of [-17.994,-10.629])
          juniper(m,(4.421+i*4.89)*s,z,.312,.874+(i%3)*.321);
      }
      for(const z of [1.917,6.408,10.246]){
        for(const x of [16.716,23.331])juniper(m,x*s,z,.337,1.308);
        m.ring(20.016*s,z,1.37,1.298,.373,.919,.84,1.632,0x366248,10);
      }
      for(let i=0;i<6;i++){
        const x=(i+.5)*2.714*s;
        m.box(x,-3.939,.036,.053,.35,7.113,stone);
        m.box(x,-3.802,1.872,.37,6.474,6.739,limestone);
        m.box(x,-3.802,1.336,.37,6.264,6.474,edge);
      }
    }else{
      // A single apex avoids almost invisible caps on five-sided crowns.
      for(const x of [4.237,14.719,19.487]){
        const p=i=>[s*x+2.217*cos(i*PI*.4),.296,-14.293+2.631*sin(i*PI*.4)];
        for(let i=0;i<5;i++)m.tri(p(i+1),p(i),[s*x,5.291,-14.293],0x335644);
      }
    }
    slatBench(m,19.116*s,13.594,0);
    slatBench(m,24.171*s,13.594,0);
    for(const j of [-1,1])slatBench(m,11.174*s+j*3.143,-21.045,.028,PI);
  }
  if(m.near)for(const y of [.663,3.521,6.314])m.box(0,-3.928,33.125,.095,y,y+.059,stone);
  if(m.near)m.box(0,-3.868,33.005,.253,.034,.651,step);
  for(const s of pair)for(const z of [-18.214,1.784,22.68]){
    const x=26.511*s;
    if(!m.near){
      m.beam([x,0,z],[x,5.14,z],.22,iron);
      m.box(x,z,1.398,.374,5.061,5.439,cream);
      continue;
    }
    solid(m,x,z,.412,.416,0,.481,stone);
    m.disc(x,z,.11,.479,4.968,iron,8);
    for(const i of pair){
      m.beam([x,4.401,z],[x+i*.508,4.986,z],.111,iron);
      m.disc(x+i*.508,z,.162,4.919,5.061,bronze,8);
      lightBox(m,x+i*.508,z,.335,.335,5.063,5.441);
      m.box(x+i*.508,z,.475,.475,5.43,5.538,iron);
    }
  }
}
export function sinuijuSquare(m){
  garden(m);
  floor(m,0,8.912,22.974,11.648,.9,0xb5b0a2);
  steps(m,0,14.736,22.918,6,.526);
  // The low stage is reached from all four edges.
  m.frame(0,3.088,PI,()=>steps(m,0,0,22.913,6,.529));
  for(const s of pair){
    m.frame(s*11.487,8.912,-s*PI/2,()=>steps(m,0,0,11.638,6,.527));
    const x=s*2.541;
    solid(m,x,8.452,4.918,4.833,.898,1.426,limestone);
    solid(m,x,8.452,4.712,4.494,1.408,3.828,0xdedbd0);
    solid(m,x,8.452,4.825,4.806,3.821,4.097,cream);
    solid(m,x,8.452,3.011,3.024,4.078,4.537,fold);
    m.rect(x,8.452,3.024,3.034,s<0?13.822:13.366,4.532);
    if(m.near)m.box(x,10.891,4.753,.058,1.271,1.349,wall);
    if(m.near)for(const j of [-1,0,1])m.box(x+1.377*j,10.709,.047,.049,1.433,3.811,limestone);
    for(const i of [0,1])wreath(m,s*(2.478+3.811*i),12.022,i?.696:.852);
  }
  if(m.near){
    for(let j=-5;j<=5;j++)m.box(j*2.011,8.912,.035,11.567,.901,.919,limestone);
    for(let i=0;i<5;i++)m.box(0,4.113+i*2.275,22.817,.035,.901,.916,limestone);
  }
  const start=m.data.length;
  for(const s of pair)m.frame(s*2.541,8.452,-s*.049,()=>coatStudy(m,s<0));
  burnish(m,start);
}
