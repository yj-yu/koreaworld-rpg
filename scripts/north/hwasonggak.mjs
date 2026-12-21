// Hwasonggak on the Hapjang. Local +Z faces the main entrance.
// The measured outside ring and its courtyard are broken into wings
// so that the covered dining room has a real passage on either side.
import { PI, TAU, sin, cos } from './model-kit.mjs';
import { pair, white, panel, octagonDeck, shrub } from './sport-kit.mjs';

const pearl=0xf6f0de, plaster=0xf5dfce, stone=0xd2c7b5, coral=0xddaa92;
const deep=0x234949, copper=0x4d988c, blue=0x1e5474, rail=0xe8ede5;
const leaf=0x89c3b2, tile=0x268982, cream=0xf1ddbb, jade=0x3b6c62;
const gold=0xd2ad68, oak=0x946248, brass=0x9c7741, rim=0xcbc7b9;
const ink=0x282d36, silver=0xc2cbcb, rose=0xe7374a, bark=0x654130;
const floor=1.384,upper=8.124,eaves=14.041;
function pier(m,x,z,w,d,y,t,c){
  m.box(x,z,w,d,y,t,c);
  m.rect(x,z,w,d,t,y);
}
function slab(m,x,z,w,d,y,t,c,top=c){
  m.box(x,z,w,d,y,t,c,0,1,1,top);
  m.loft(x,z,w,d,t,y);
}
function solid(m,x,z,w,d,h,c=coral,top=pearl){
  m.box(x,z,w,d,-1,h,c,0,1,1,top);
  m.rect(x,z,w,d,h);
  m.loft(x,z,w,d,h,h-.417);
}
const down=([x,y,z],d)=>[x,y-d,z];
// The short hip stops at the foot of the gable, leaving a vertical
// triangular end between the two tiled slopes. Lift the corners and
// ridge ends separately, with a concave section between eaves and top.
function gable(m,x,z,w,d,y,h,large=false){
  m.frame(x,z,0,()=>{
    const a=w/2,b=d/2,hip=Math.min(a*.46,b*.45),join=.416;
    const lift=Math.min(1.17,h*.207);
    const span=t=>a-hip*Math.min(t/join,1);
    const height=(u,t)=>y+h*(.338*t+.662*t*t)+lift*(u**6)*((1-t)**3+.286*t**5);
    const face=(s,u,t)=>[u*span(t),height(u,t),s*b*(1-t)];
    const end=(s,u,t)=>[s*span(t),height(u,t),u*b*(1-t)];
    const rows=!m.near?[0,join,1]:large?[0,.193,join,.642,.821,1]:[0,join,.718,1];
    function slope(fn,s,side,n){
      const limit=side?(m.near&&large?2:1):rows.length-1;
      for(let i=0;i<n;i++){
        const u=i*2/n-1,v=(i+1)*2/n-1;
        const a=fn(s,u,0),b=fn(s,v,0);
        const flip=side?s>0:s<0;
        const quad=(a,b,c,d,col,k)=>flip?m.face(b,a,d,c,col,k):m.face(a,b,c,d,col,k);
        for(let j=0;j<limit;j++){
          const p=rows[j],q=rows[j+1];
          quad(fn(s,u,p),fn(s,v,p),fn(s,v,q),fn(s,u,q),m.near?white:tile,m.near?1:0);
        }
        const low=large?.831:.626;
        if(m.near||large)quad(down(a,low),down(b,low),b,a,m.near?white:pearl,m.near?2:0);
        if(!m.near)continue;
        const inner=([x,y,z])=>[x*.74,y-low-.17,z*.73];
        quad(inner(a),inner(b),down(b,low),down(a,low),jade);
        if(large){
          if(i%2===0)m.beam(down(a,low-.045),inner(a),.139,pearl);
          m.beam(a,b,.162,pearl);
        }
      }
    }
    for(const s of pair){
      slope(face,s,false,m.near?(large?18:8):(large?6:4));
      slope(end,s,true,m.near?(large?10:6):(large?4:2));
      const left=end(s,-1,join),right=end(s,1,join);
      // The two upper rakes abut a plaster tympanum.
      const foot=[s*span(join),height(0,join)-.182,0];
      for(const sign of pair){
        let p=face(sign,s,join);
        for(const t of rows){
          if(t<=join)continue;
          const q=face(sign,s,t);
          if(s*sign>0)m.tri(p,q,foot,plaster);
          else m.tri(q,p,foot,plaster);
          if(m.near&&large)m.beam(p,q,.372,pearl);
          p=q;
        }
        if(!m.near)continue;
        let r=face(sign,s,0);
        for(const t of rows){
          if(!t||t>join)continue;
          const t1=face(sign,s,t);
          m.beam(r,t1,.293,leaf);
          r=t1;
        }
      }
      if(!m.near)continue;
      m.beam(left,right,.271,pearl);
      const tip=face(1,s,1);
      m.beam(tip,[tip[0]+s*.433,tip[1]+.439,0],.27,jade);
      if(large){
        const r=span(join)+.063;
        m.frame(s*r,0,-s*PI/2,()=>{
          const base=height(0,join)+.23,half=b*.464;
          m.tri([-half,base,.081],[half,base,.081],[0,y+.936*h,.081],
            white,3,[[0,0],[1,0],[.5,1]]);
          m.box(0,.132,2*half,.116,base-.213,base+.025,pearl);
        });
      }
    }
    if(!m.near)return;
    const steps=large?10:4;
    for(let i=0;i<steps;i++)m.beam(face(1,i*2/steps-1,1),face(1,(i+1)*2/steps-1,1),large?.419:.322,pearl);
    m.box(0,0,w*.802,d*.73,y-1.063,y+.188,deep);
    // The roof can be reached by flight. A narrow ledge at each height
    // follows the tile profile, above the open floor below.
    const n=large?22:13;
    for(let i=0;i<n;i++){
      const t=i/n,s=(i+1)/n;
      m.loft(0,0,2*span(t),d*(1-t),height(0,s),height(0,t)-.267);
    }
  });
}

// Stone balusters have a square foot, a narrow waist and a projecting
// cap. Leave the clear space between the two rails open to the street.
function marble(m,x,z,w,y,turn=0){
  m.frame(x,z,turn,()=>{
    m.box(0,0,w,.298,y,y+.232,pearl);
    m.box(0,0,w,.224,y+.963,y+1.091,pearl);
    m.rect(0,0,w,.281,y+1.107,y-.13);
    if(!m.near)return;
    const n=Math.max(1,Math.round(w/1.708));
    for(let j=0;j<=n;j++){
      const u=(j/n-.5)*w;
      m.box(u,0,.238,.247,y+.219,y+1.178,rail);
      if(j%3===0||j===n)m.box(u,0,.312,.319,y+1.144,y+1.259,pearl);
    }
    for(let j=0;j<n;j++){
      const u=((j+.5)/n-.5)*w;
      const a=u-.311,b=u+.311;
      for(const s of pair){
        const z=s*.069;
        const x=s>0?a:b,t=s>0?b:a;
        m.face([x,y+.23,z],[t,y+.23,z],[t,y+.97,z],[x,y+.97,z],white,12);
      }
    }
  });
}
function column(m,x,z,y,t,w=.721){
  pier(m,x,z,w,w,y,t,plaster);
  if(!m.near)return;
  for(const [bottom,h,d,c]of [[y,.184,.246,pearl],[y+.188,.322,.162,stone],
    [t-.804,.161,.173,leaf],[t-.649,.291,.447,jade],[t-.332,.332,.793,copper]]){
    m.box(x,z,w+d,w+d,bottom,bottom+h,c);
  }
  for(const s of pair){
    m.beam([x,t-.814,z],[x+s*.946,t-.063,z],.143,pearl);
    m.beam([x,t-.814,z],[x,t-.063,z+s*.907],.152,pearl);
    m.box(x,z+s*w*.5,.217,.064,y+.56,t-1.077,cream);
  }
}

function bays(m,x,z,w,y,t,n,rot=0){
  m.frame(x,z,rot,()=>{
    const b=w/n;
    m.box(0,0,w,.418,y,t,coral);
    m.rect(0,0,w,.418,t,y);
    if(!m.near){
      panel(m,0,.301,w-.616,y+1.09,t-1.083,deep);
      return;
    }
    for(let i=0;i<n;i++){
      const a=(i-(n-1)*.5)*b;
      const clear=b-.74;
      panel(m,a,.284,clear,y+1.102,t-1.121,white,i%5<2?4:5);
      if(t>12){
        for(const s of pair)m.box(a+s*clear/2,.307,.183,.203,y+.904,t-.958,pearl);
      }
      m.box(a,.336,clear+.315,.264,y+.887,y+1.119,pearl);
    }
    m.box(0,.338,w,.327,t-.531,t-.279,jade);
    panel(m,0,.574,w-.173,t-.48,t-.354,pearl,7);
  });
}

function plinth(m,x,z,w,d,h){
  m.box(x,z,w,d,-.93,h,stone,0,1,1,pearl);
  m.tread(x,z,w,d,h);
}
function portal(m,x,z,w,top=5.79){
  const offset=w/2-.411;
  for(const s of pair){
    pier(m,x+s*offset,z,.773,.728,floor,top,cream);
    m.box(x+s*offset,z,.949,.961,top-.221,top+.222,pearl);
    m.frame(x+s*(offset-.36),z,PI/2,()=>{
      m.box(-.927,0,2.053,.112,floor+.01,top-.06,oak);
      if(!m.near)return;
      for(const side of pair){
        panel(m,-.927,side*.108,1.869,floor+.443,top-.463,white,6);
        m.box(.047,side*.162,.07,.095,floor+1.1,floor+1.987,gold);
      }
      m.rect(-.927,0,2.053,.171,top);
    });
  }
  slab(m,x,z,w+.872,.931,top,top+.643,pearl);
}

// A single room on the entrance floor. The glazed side bays and the
// stair landing open into a straight passage to the inner court.
function diningShell(m){
  const a=26.133,b=7.02,c=32.37;
  const y=floor,t=7.79;
  plinth(m,0,(c+b)/2,2*a,c-b,y);
  slab(m,0,(c+b)/2,2*a,c-b,t,upper,pearl);
  for(const s of pair){
    bays(m,s*a,19.694,c-b,y,t,6,-s*PI/2);
    bays(m,s*15.141,c,21.934,y,t,5);
    bays(m,s*15.141,b,21.934,y,t,5,PI);
    for(const z of [b,c])pier(m,s*3.798,z,.879,.65,y,t,plaster);
    for(const x of [7.895,19.745]){
      for(const z of [12.132,24.878])column(m,s*x,z,y,t,1.076);
    }
  }
  m.frame(0,c,PI,()=>portal(m,0,0,6.978,6.32));
  portal(m,0,b,6.978,6.32);
  for(const z of [b,c])slab(m,0,z,8.202,.531,6.801,t,coral);
  if(!m.near)return;
  for(const x of [-20.76,-12.133,-4.13,4.13,12.133,20.76]){
    for(const z of [10.37,16.32,22.27,28.22]){
      m.box(x,z,2.596,.926,t-.165,t,brass);
      m.face([x-1.22,t-.199,z-.401],[x+1.22,t-.199,z-.401],
        [x+1.22,t-.199,z+.401],[x-1.22,t-.199,z+.401],white,7);
    }
  }
}

function bowl(m,x,z,y,served){
  m.ring(x,z,.072,.072,y,.157,.157,y+.129,silver,10,served?0x6b482e:0x856137);
  m.disc(x,z,.163,y+.127,y+.144,rim,10);
  m.disc(x,z,.149,y+.141,y+.154,served?0x6e4c36:0xc26c4c,10);
  if(!served)return;
  m.ring(x,z,.119,.118,y+.152,.048,.049,y+.201,0xb38f60,8,cream);
  m.box(x-.019,z+.019,.149,.039,y+.176,y+.209,0x698545);
  m.disc(x+.028,z-.011,.046,y+.192,y+.218,pearl,7);
  m.disc(x+.028,z-.011,.026,y+.217,y+.223,0xefba55,6);
}
function chair(m,x,z,s){
  const h=floor;
  m.box(x,z,.521,.503,h+.384,h+.491,blue);
  m.box(x,z+s*.244,.519,.099,h+.452,h+.999,pearl);
  for(const d of pair){
    const u=d*.215,q=z+s*.244+d*.052;
    m.face([x-u,h+.523,q],[x+u,h+.523,q],[x+u,h+.96,q],[x-u,h+.96,q],blue);
    const a=x+d*.203;
    for(const k of pair){
      const v=k*.177;
      m.face([a,h,z+v],[a,h,z-v],[a,h+.394,z-v],[a,h+.394,z+v],pearl);
    }
  }
}

function supper(m,x,z,served,rosebud){
  const h=floor+.813;
  // Contacts are live before the detail stream arrives. Show the tabletop,
  // support and both rows of seats in the base mesh as well.
  if(!m.near){
    const a=x-1.606,b=x+1.606,u=z-.686,v=z+.686;
    m.face([a,h,v],[b,h,v],[b,h,u],[a,h,u],white);
    m.face([x,floor,u],[x,floor,v],[x,h,v],[x,h,u],pearl);
    for(const s of pair)panel(m,x,z+s*1.091,2.503,floor,floor+.999,blue);
    return;
  }
  m.box(x,z,3.212,1.372,h-.113,h,pearl,0,1,1,white);
  m.rect(x,z,3.264,2.602,h+.288);
  for(const s of pair){
    for(const d of pair){
      m.box(x+s*1.375,z+d*.493,.156,.164,floor,h-.109,pearl);
      if(served)m.box(x+s*1.375,z+d*.493,.196,.184,floor+.179,floor+.24,stone);
    }
    for(let j=-1;j<=1;j++){
      const u=x+j*.991,v=z+s*.847;
      chair(m,u,v,s);
      if(!served)continue;
      bowl(m,u,z+s*.439,h,true);
      m.disc(u+.302,z+s*.248,.057,h,h+.147,white,7);
      for(let k=0;k<2;k++)m.box(u-.329+k*.035,z+s*.407,.021,.305,h,h+.023,silver);
    }
    if(served)bowl(m,x+s*.916,z,h,false);
  }
  if(!rosebud)return;
  m.ring(x,z,.123,.123,h,.073,.073,h+.243,white,8);
  m.beam([x,h+.21,z],[x-.068,h+.507,z],.032,0x328041);
  m.ring(x-.068,z,.067,.067,h+.415,.112,.11,h+.543,rose,7,0xce1e49);
}

function dining(m){
  // Four rows leave a cross-aisle through the room and a clear route
  // between the two entrance doors. Two tables have a complete setting.
  for(const s of pair){
    for(const x of [6.981,14.467,21.651]){
      for(const z of [9.946,15.593,21.367,27.953]){
        supper(m,x*s,z,x<7&&z===21.367,(z===15.593||z===21.367)&&x<20);
      }
    }
    if(!m.near)continue;
    m.frame(0,0,-s*PI/2,()=>{
      for(const z of [13.146,25.635]){
        const x=-s*z;
        panel(m,x,-25.713,10.156,floor+.962,6.698,white,8);
        for(const a of pair){
          m.box(x+a*5.087,-25.684,.113,.176,floor+.915,6.813,gold);
          m.box(x,-25.677,10.317,.183,4.473+a*2.217,4.608+a*2.217,brass);
        }
      }
    });
  }
  if(!m.near)return;
  m.box(7.484,21.367,.249,.141,2.182,2.269,ink);
  m.box(7.484,21.367,.227,.077,2.247,2.493,ink);
  panel(m,7.484,21.443,.213,2.28,2.478,white,9);
}

// Broad landing and side terraces below the portico. The stair at the
// end of the main hall faces the inner court.
function porch(m){
  plinth(m,0,36.873,19.892,9.16,floor);
  for(const s of pair){
    plinth(m,s*23.718,33.95,27.544,3.798,floor);
    marble(m,s*23.593,35.738,26.979,floor);
    marble(m,s*9.823,38.532,5.802,floor,PI/2);
    for(const x of [3.826,8.868])column(m,x*s,40.537,floor,6.274,.922);
    for(const x of [12.736,18.843,24.952,31.062,36.89]){
      column(m,s*x,34.696,floor,6.771,.547);
    }
  }
  plinth(m,0,41.86,19.86,.88,floor);
  for(let i=0;i<8;i++){
    const y=floor-i*.165,z=42.288+(i+.5)*.436;
    plinth(m,0,z,19.86,.436,y);
    if(m.near)m.box(0,z+.191,19.86,.089,y-.057,y+.006,pearl);
  }
  slab(m,0,40.694,20.26,1.217,6.248,7.381,copper);
  slab(m,0,37.56,20.616,9.74,6.641,7.218,plaster);
  if(m.near){
    for(const s of pair)for(const d of [1,2]){
      panel(m,6.237*s,41.377,4.225,6.221+d*.421,6.559+d*.421,white,10);
    }
    m.box(0,43.543,7.156,.389,4.943,6.548,gold);
    for(const s of pair){
      m.box(s*3.701,43.512,.169,.324,4.806,6.793,jade);
      m.box(s*2.338,43.511,.183,.205,6.541,7.177,oak);
      m.beam([s*3.573,5.169,43.495],[s*4.835,6.434,43.495],.19,leaf);
    }
    panel(m,0,43.828,6.941,4.983,6.461,white,11);
    m.loft(0,43.51,7.29,.471,6.548,4.943);
  }
  gable(m,0,38.086,23.891,11.387,7.244,2.119);
}

function upperHall(m){
  // Recess the upper floor behind a stone balcony. The glazing lines up
  // with the brackets underneath the painted frieze.
  slab(m,0,18.327,52.63,28.113,7.737,upper,stone,pearl);
  slab(m,0,17.428,46.228,21.563,upper,eaves-.089,coral,deep);
  for(const s of pair){
    m.frame(0,17.428,s<0?PI:0,()=>{
      bays(m,0,10.903,46.197,upper,eaves-.334,9);
      for(let i=-5;i<=5;i++){
        const x=i*4.714;
        if(m.near)column(m,x,11.356,upper,eaves-.276,.58);
      }
      marble(m,0,13.759,49.756,upper);
      if(!m.near)return;
      m.box(0,11.783,48.63,1.74,eaves-1.144,eaves-.213,leaf);
      for(let i=-5;i<=5;i++)panel(m,i*4.338,12.692,4.319,eaves-1.096,eaves-.28,white,10);
    });
    bays(m,s*23.186,17.428,21.434,upper,eaves-.34,4,-s*PI/2);
    marble(m,s*24.79,17.428,27.717,upper,PI/2);
  }
  gable(m,0,17.428,56.82,29.786,eaves,6.143,true);
}

function court(m){
  // The rear service road is on higher ground. Step up before the
  // surrounding roofs, without introducing a threshold in either door.
  plinth(m,3.126,1.179,54.437,11.825,floor);
  plinth(m,3.126,-7.834,54.437,6.202,1.543);
  plinth(m,3.126,-17.137,54.437,12.411,1.711);
  for(const s of pair){
    const x=s*15.26;
    solid(m,x,-13.066,8.619,6.376,2.184,stone,0x555f37);
    if(!m.near)continue;
    for(const dz of pair)for(const dx of pair)shrub(m,x+dx*2.318,-13.06+dz*1.296,2.204,1.143,dx+dz);
    marble(m,x,-16.104,9.114,1.709);
    m.box(x,-13.062,3.916,1.579,2.164,2.264,jade);
    m.face([x-1.835,2.277,-12.388],[x+1.835,2.277,-12.388],
      [x+1.835,2.277,-13.736],[x-1.835,2.277,-13.736],white,15);
  }
}

function wings(m){
  // Glazed wings wrap the north and west of the shallow entrance
  // terrace. The break on the rear wall preserves the service court.
  for(const s of pair){
    const a=s<0?-34.679:34.574, w=s<0?17.014:16.713;
    solid(m,a,19.21,w,29.182,6.727);
    bays(m,a,33.91,w,1.411,6.712,4);
    if(m.near)bays(m,a+s*(w/2+.114),19.21,28.88,1.446,6.684,6,-s*PI/2);
    gable(m,a,28.479,w+6.322,14.15,7.036,2.697);
    m.frame(a,14.972,PI/2,()=>gable(m,0,0,25.781,w+3.122,7.039,3.213));
  }
  for(const [x,z,w,d,h]of [
    [-36.92,-19.67,23.69,53.11,8.446],[41.477,-15.004,15.413,45.563,7.462],
    [32.311,1.734,3.982,18.966,6.545],
    [6.62,-30.837,62.47,14.538,7.486],[-50.812,-19.674,5.389,21.74,5.936],
    [44.359,31.147,17.618,16.736,5.846],[51.342,-20.281,6.345,39.433,6.69]
  ]){
    solid(m,x,z,w,d,h);
    const turn=w<d;
    m.frame(x,z,turn?PI/2:0,()=>{
      const l=Math.max(w,d),b=Math.min(w,d);
      gable(m,0,0,l+2.992,b+3.693,h+.279,Math.min(b*.215,3.297));
      if(!m.near)return;
      for(const side of pair){
        bays(m,side*(l/2+.106),0,b-.364,1.684,h,Math.max(1,Math.round(b/4.477)),-side*PI/2);
      }
      for(const s of pair){
        m.frame(0,0,s<0?PI:0,()=>bays(m,0,b/2+.111,l-.379,1.642,h,Math.max(2,Math.round(l/4.677))));
      }
    });
  }
}

// Tiled sweep above the gallery. The ogee of the eaves returns to the
// taller central roof at each side of the signboard.
function canopy(m){
  for(const s of pair){
    const pts=[[36.723,6.79],[35.108,6.983],[33.482,7.401],[31.881,8.139]];
    const a=s<0?-26.917:9.632,b=s<0?-9.632:26.917;
    for(let j=1;j<pts.length;j++){
      const [u,y]=pts[j-1],[v,t]=pts[j];
      for(let i=0;i<6;i++){
        const w=(b-a)/6,x=a+i*w;
        m.face([x,y,u],[x+w,y,u],[x+w,t,v],[x,t,v],m.near?white:tile,m.near?1:0);
        if(m.near&&j===1)panel(m,x+w/2,u+.036,w,y-.627,y,white,2);
      }
      m.loft((a+b)/2,(u+v)/2,b-a,u-v,t,y-.561);
    }
    m.box((a+b)/2,34.118,b-a,5.16,6.132,6.487,jade);
    if(m.near){
      for(let j=0;j<4;j++){
        const w=(b-a)/4;
        panel(m,a+(j+.5)*w,36.821,w,5.869,6.137,white,10);
      }
      m.box((a+b)/2,36.632,b-a,.316,5.834,6.178,pearl);
    }
  }
}
// The octagonal bay is part of the mapped footprint. Its windows,
// timber posts, and the brass finial are inferred from the front wing.
function pavilion(m){
  m.frame(-42.311,39.011,0,()=>{
    const n=8,at=(i,r,y)=>[r*cos((i+.5)*TAU/n),y,r*sin((i+.5)*TAU/n)];
    m.ring(0,0,5.146,5.146,-1,5.146,5.146,5.697,coral,n,pearl,PI/n);
    m.block(Array.from({length:n},(_,i)=>{const [x,,z]=at(i,5.183,0);return [x,z];}),5.698);
    for(let i=0;i<n;i++){
      const a=at(i,6.483,6.537),b=at(i+1,6.483,6.537);
      const c=at(i+1,3.152,7.334),d=at(i,3.152,7.334),tip=[0,9.899,0];
      m.face(b,a,d,c,m.near?white:tile,m.near?1:0);
      m.tri(c,d,tip,m.near?white:tile,m.near?1:0,[[0,0],[1,0],[.5,1]]);
      m.face(down(b,.748),down(a,.748),a,b,m.near?white:pearl,m.near?2:0);
      if(!m.near)continue;
      m.beam(a,d,.263,leaf);
      m.beam(d,tip,.184,pearl);
      const [x,,z]=at(i,5.451,0);
      column(m,x,z,.432,5.913,.471);
      m.frame(0,0,i*PI/4,()=>{
        panel(m,0,4.813,3.451,1.884,4.973,white,4);
        panel(m,0,4.934,3.89,5.111,5.778,white,10);
      });
    }
    m.disc(0,0,.187,9.778,10.533,gold,8);
    if(!m.near)return;
    m.disc(0,0,5.811,5.721,5.986,jade,8);
    for(let j=0;j<16;j++){
      const r=6.483*(1-j/16),next=Math.max(0,r-6.483/16);
      const y=next<3.152?9.899-2.565*next/3.152:7.334-.797*(next-3.152)/3.331;
      octagonDeck(m,0,0,r,y,y-.613);
    }
  });
}

// Inlaid bands mark the central aisle and the two rows of lamps.
function inlay(m){
  for(let j=0;j<5;j++){
    const z=32.336-j*5.042, y=floor+.012;
    m.face([-2.447,y,z],[2.447,y,z],[2.447,y,z-5.042],[-2.447,y,z-5.042],white,13);
  }
  for(const s of pair){
    m.box(s*2.474,19.718,.071,25.219,floor-.038,floor+.013,brass);
    for(const z of [13.084,25.536]){
      const a=s*1.265;
      m.disc(a,z,.046,6.366,7.793,brass,6);
      m.disc(a,z,.614,6.083,6.428,gold,10);
      m.disc(a,z,.448,5.381,6.111,cream,10);
      m.disc(a,z,.51,5.316,5.438,brass,10);
      for(let i=0;i<6;i++)m.frame(a,z,i*PI/3,()=>panel(m,0,.454,.521,5.449,6.039,white,14));
    }
  }
}

// Two separate forecourts. Stop short of the footway, access road
// and cycleway. The edge beds follow the rise across the frontage.
function grounds(m){
  const gray=0xc4beb0;
  if(!m.near){
    m.box(0,66.901,74.36,19.03,-.237,.136,gray);
    return;
  }
  function stonework(x,u,a,b,y,t,tint){
    const p=[x,y,b],q=[u,t,b],r=[x,y,a],v=[u,t,a];
    m.wall(p,q,r,v,tint,13,(u-x)/.732,(b-a)/.597);
    m.face(down(p,.25),down(q,.25),q,p,stone);
    m.face(down(v,.25),down(r,.25),r,v,stone);
    m.face(down(q,.25),down(v,.25),v,q,stone);
    m.face(down(r,.25),down(p,.25),p,r,stone);
    m.incline([[x,a],[x,b],[u,b],[u,a]],y,t);
  }
  const limits=[-38.68,-31.4,-24,-17,-10,10,17,24,31.4,38.68];
  const levels=[.264,.201,.154,.094,.066,.066,.071,.138,.194,.266];
  for(let i=1;i<limits.length;i++){
    const x=limits[i-1],u=limits[i],y=levels[i-1],t=levels[i];
    if(x!==-10)stonework(x,u,35.95,45.273,y,t,0xc4beb2);
    stonework(x,u,57.63,76.716,.132,.132,i===5?0xd4cabb:0xc6c3b7);
    if(x===-10)continue;
    const h=(t+y)/2+.517,z=39.936,w=u-x,a=(x+u)/2;
    m.box(a,z,w-.318,3.576,-.186,h,pearl,0,1,1,0x718354);
    m.rect(a,z,w-.303,3.539,h);
    m.box(a,z,w-.764,2.257,h,h+.446,0x475e39,0,1,1,0x637746);
    for(let j=0;j<9;j++){
      const q=x+.81+j*(w-1.718)/8;
      m.ring(q,z+1.296,.225,.241,h,.366,.309,h+.285,j%2?0xb5526d:0xce4059,5,0xf0bec1);
    }
    if(i%2===0)shrub(m,a-.751,z,h+.13,1.31,i);
  }
  // Expansion joints mark the centre and two short rows for cars.
  for(const s of pair){
    m.box(s*10,67.176,.108,19.046,.127,.161,rim);
    m.box(s*32.55,66.135,1.36,15.266,.103,.336,stone,0,1,1,0x748450);
    m.rect(s*32.55,66.135,1.364,15.27,.336);
    for(const z of [61.334,71.193])shrub(m,s*32.55,z,.304,1.427,z);
    m.box(s*23.672,74.179,13.773,.117,.134,.162,pearl);
    for(let i=0;i<6;i++)m.box(s*(16.818+i*2.74),71.789,.099,4.906,.134,.162,pearl);
  }
}

// The two sets of interior window frames face each other. A cornice
// hides the join between the lower wing roofs and the dining room ceiling.
function lining(m){
  for(const s of pair){
    m.frame(0,s===1?7.02:32.37,s===1?0:PI,()=>{
      for(const side of pair)for(let i=0;i<5;i++){
        const x=side*(6.33+i*4.393);
        panel(m,x,.282,3.011,2.539,6.266,white,s>0?4:5);
        for(const d of pair)m.box(x+d*1.542,.31,.143,.136,2.385,6.394,cream);
        m.box(x,.374,3.44,.216,2.309,2.537,pearl);
        m.box(x,.316,3.468,.179,6.271,6.513,brass);
      }
      m.box(0,.328,51.773,.283,6.777,6.967,cream);
      m.box(0,.291,51.841,.247,7.122,7.454,brass);
    });
    m.box(s*24.561,19.641,3.124,24.744,5.986,7.761,plaster);
    m.box(s*22.995,19.64,.243,24.761,5.89,6.164,brass);
    for(let k=0;k<4;k++){
      m.frame(s*22.813,10.443+6.168*k,s*PI/2,()=>{
        panel(m,0,0,6.134,6.215,6.861,white,10);
      });
    }
  }
}

export function hwasonggak(m){
  wings(m);
  court(m);
  diningShell(m);
  upperHall(m);
  porch(m);
  canopy(m);
  pavilion(m);
  grounds(m);
  dining(m);
  if(m.near){
    inlay(m);
    lining(m);
  }
}
