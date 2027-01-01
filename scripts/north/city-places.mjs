// Two public buildings and the tower over the carriageways in front of the museum.
// +Z faces the main entrance. OSM gives the plans. Heights, enclosed rear walls,
// roof details and planting are estimates from the street photographs.
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, cos, sin, abs, max, round, TEX, tint } from './model-kit.mjs';

const sides=[-1,1],white=0xffffff,marble=0xf3f1ea,pearl=0xe5e5df,ivory=0xeee9db;
const stone=0xcecbc3,granite=0xb7b4ac,ash=0x817c75,slate=0x58636b,steel=0x87919a;
const bronze=0x795640,brass=0xc49957,gold=0xf0be51,ink=0x29333a,red=0xaa2137;
const pine=0x345943,leaf=0x5e8243,grass=0x889b54;
const row=(w,n)=>Array.from({length:n},(_,i)=>w*((i+.5)/n-.5));
const uv=(u,v)=>[(u-2.304)/251.392,1-(v-2.304)/251.392];
const tile=(l,t,r,b)=>[uv(l,b),uv(r,b),uv(r,t),uv(l,t)];
const mountains=tile(3.22,3.28,118.44,62.21),fret=tile(125.36,3.17,187.19,62.21);
const flower=tile(192.62,3.22,252.36,62.31),coffers=tile(3.36,69.11,124.28,133.11);
const badge=tile(130.62,69.17,252.36,132.51),tall=tile(3.21,139.12,76.45,251.77);
const shadow=tile(82.59,139.12,137.68,251.77),door=tile(143.32,139.14,198.67,251.77);
const flood=tile(205.59,139.44,252.12,220.46),glow=tile(207.04,228.1,252.52,250.4);
const pair=tile(5,5,251,168);
function panel(m,x,z,w,y,h,c,patch,cell=TEX.screen){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,patch?cell:0,patch);
}
function block(m,x,z,w,d,y,t,c,tex=0){
  m.box(x,z,w,d,y,t,c,m.near?tex:0,2.25,1.52);
  m.rect(x,z,w,d,t,y>1?y:undefined);
}
// A moulding set into a larger wall. Omit the concealed back.
function mould(m,x,z,w,d,y,t,c,cap=c){
  const a=x-w/2,b=x+w/2,v=z-d;
  panel(m,x,z,w,y,t-y,c);
  for(const u of [a,b])m.face([u,y,z],[u,y,v],[u,t,v],[u,t,z],c);
  m.face([a,t,v],[b,t,v],[b,t,z],[a,t,z],cap);
  if(y>.01)m.face([a,y,v],[b,y,v],[b,y,z],[a,y,z],tint(c,.82));
}
function terrace(m,x,z,w,d,y,c=stone,size=1.87){
  const a=x-w/2,b=x+w/2,v=z-d/2,u=z+d/2;
  const p=[[a,y,u],[b,y,u],[b,y,v],[a,y,v]];
  for(let i=0;i<4;i++){
    const l=p[i],r=p[(i+1)%4];
    m.face(l,r,[r[0],y-1.08,r[2]],[l[0],y-1.08,l[2]],granite);
  }
  m.wall(p[0],p[1],p[3],p[2],c,m.near?TEX.paving:0,w/size,d/(size*.62));
  m.tread(x,z,w,d,y);
}
function step(m,x,z,w,d,y,h,c=stone){
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,y,z+d],[a,y,z+d],c);
  panel(m,x,z+d,w,h-.14,y-h+.14,granite);
  for(const u of [a,b])m.face([u,h-.61,z],[u,y,z],[u,y,z+d],[u,h-.61,z+d],granite);
  m.tread(x,z+d/2,w,d,y);
  if(!m.near)return;
  panel(m,x,z+d+.022,w-.017,y-.047,.046,marble);
  for(const u of row(w,max(1,round(w/2.55))))panel(m,x+u,z+d+.023,.032,h+.013,y-h-.048,ash);
}
function lamp(m,x,z,y,h){
  m.rect(x,z,.57,.57,y+h);
  m.box(x,z,.58,.58,y-.27,y+.36,granite);
  m.box(x,z,.212,.212,y+.35,y+h-.55,slate);
  m.box(x,z,.61,.61,y+h-.58,y+h+.12,ivory);
  if(!m.near)return;
  m.box(x,z,.682,.682,y+h+.11,y+h+.211,slate);
  m.box(x,z,.481,.481,y+.33,y+.821,steel);
  for(let j=0;j<4;j++)m.frame(x,z,j*PI/2,()=>panel(m,0,.34,.54,y+h-.519,.588,white,glow));
}
function tree(m,x,z,y,h,k){
  const r=.3*h;
  m.rect(x,z,.52,.52,y+.73*h);
  m.box(x,z,.342,.342,y-.221,y+.69*h,0x675040);
  m.foliage(()=>{
    const crown=(u,v,a,w,b,q,c)=>{
      m.ring(u,v,.46*w,.39*w,a,w,w*.823,b,c,m.near?7:5,null,k);
      m.ring(u,v,w,w*.823,b,.386*w,.341*w,q,tint(c,1.12),m.near?7:5,tint(c,1.19),k);
    };
    crown(x,z,y+h*.473,r,y+h*.724,y+h,leaf);
    if(m.near)for(const s of sides)crown(x+s*r*.67,z+r*.32*s,y+h*.41,r*.608,y+h*.61,y+h*.78,pine);
  });
  if(m.near)for(const s of sides)m.beam([x,y+h*.269,z],[x+r*s*.68,y+h*.51,z+s*r*.31],.141,0x6d5540);
}
function doors(m,x,z,w,y,h,n){
  const a=w/n;
  panel(m,x,z+.061,w,y,h,ink);
  for(const u of row(w,n)){
    panel(m,x+u,z+.113,a-.136,y+.083,h-.194,white,door);
    if(!m.near)continue;
    panel(m,x+u,z+.152,a-.119,y+h*.69,.135,bronze);
    panel(m,x+u,z+.154,.109,y+.09,h-.189,bronze);
    for(const s of sides)m.box(x+u+.164*s,z+.197,.06,.087,y+1.027,y+1.584,brass);
    mould(m,x+u-a/2,z+.216,.114,.218,y+.017,y+h,bronze);
  }
  if(m.near)mould(m,x+w/2,z+.216,.114,.218,y+.017,y+h,bronze);
}
// Rebated stone surround and a set of bronze sashes recessed between the pilasters.
function bay(m,x,z,w,y,h,tallPane=true){
  panel(m,x,z+.042,w,y,h,ink);
  panel(m,x,z+.084,w-.304,y+.147,h-.291,white,tallPane?tall:shadow);
  if(!m.near)return;
  for(const s of sides){
    const u=x+s*w*.5;
    m.face([u,y,z+.035],[u,y,z+.33],[u,y+h,z+.33],[u,y+h,z+.035],granite);
    panel(m,u,z+.34,.163,y,h,ivory);
  }
  mould(m,x,z+.434,w+.482,.5,y-.179,y+.033,stone,marble);
  panel(m,x,z+.13,w+.061,y+h-.29,.315,ash);
}

// The photograph of the 2016 event shows a metal roof crest on a fan of
// carved stone, six smaller red plaques and two full-height wings of red.
function roofCrest(m){
  m.box(0,97.19,18.71,2.12,44.48,45.22,pearl);
  for(const s of sides){
    for(let j=0;j<4;j++){
      const x=s*(2.57+j*1.61),y=47.87-j*.534;
      m.box(x,97.23,1.81,1.41,45.1,y,marble);
      panel(m,x,98.02,1.744,45.23,y-45.23,white,flower);
      if(m.near)m.beam([x-.964*s,y+.213,98.136],[x+.899*s,y-.341,98.136],.206,ivory);
    }
    m.beam([s*1.04,46.59,97.313],[s*1.862,44.62,95.17],.23,ash);
  }
  const rod=(x,y,u,v,w,z=98.445,c=gold)=>m.beam([x,y,z],[u,v,z],w,c);
  rod(-1.97,45.93,1.656,50.055,.361);
  rod(1.938,45.93,-1.743,49.854,.351,98.228);
  rod(-2.426,48.967,-.987,50.726,.674,98.236);
  rod(0,45.66,0,50.426,.461,98.769,0xffd36a);
  m.tri([-.407,50.33,98.813],[.407,50.33,98.813],[0,51.58,98.813],gold);
  const n=m.near?13:6;
  const p=i=>[1.07+1.124*sin(2.931*i/n),49.433+1.284*cos(2.931*i/n),98.477];
  for(let i=0;i<n;i++)m.beam(p(i),p(i+1),.113+.251*i/n,gold);
}
function pilaster(m,x,z,w,b,t){
  m.box(x,z,w,1.73,b,t,marble);
  if(b<1)m.rect(x,z,w+.427,2.108,t);
  if(!m.near)return;
  m.box(x,z,w+.526,2.116,b,b+.813,stone);
  m.box(x,z,w+.284,1.963,b+.799,b+1.139,pearl);
  m.box(x,z,w+.485,2.167,t-1.338,t-.362,pearl);
  m.box(x,z,w+.837,2.448,t-.378,t+.058,stone);
  m.box(x,z,w+.911,2.527,t-.211,t+.117,ivory);
  panel(m,x,z+1.104,w+.41,t-1.321,.951,white,flower);
  for(const s of sides)panel(m,x+s*(w*.5-.12),z+.914,.039,b+1.169,t-b-2.529,stone);
}
function grille(m,x,z,w,y,h){
  panel(m,x,z+.061,w,y,h,ink);
  const n=max(1,round(h/3.571));
  for(const u of row(h,n))panel(m,x,z+.11,w-.142,y+(h-h/n)/2+u,h/n+.005,white,fret);
  if(!m.near)return;
  for(const s of sides)mould(m,x+s*(w/2-.28),z+.394,.21,.371,y,y+h,pearl);
  for(const u of row(h,n))mould(m,x,z+.382,w-.578,.338,y+h/2+u-.12,y+h/2+u+.134,stone,marble);
}
function aprilDoors(m){
  const z=91.23,w=50.72;
  terrace(m,0,96.54,w+1.132,10.738,.124,pearl);
  for(const x of row(w,8)){
    pilaster(m,x,98.637,1.124,.112,6.493);
    if(m.near)panel(m,x,99.619,.283,1.737,2.756,white,flood);
  }
  for(const x of row(44.38,7)){
    doors(m,x,z,5.139,.149,4.341,2);
    panel(m,x,z+.135,5.252,4.571,1.456,white,shadow);
    if(m.near){
      mould(m,x,z+.24,5.641,.228,4.416,4.589,brass);
      for(const s of sides)mould(m,x+s*2.718,z+.334,.239,.363,.131,6.072,stone);
    }
  }
  block(m,0,95.94,w+3.38,9.572,6.442,8.487,pearl);
  m.box(0,96.1,54.772,9.959,8.311,8.771,marble);
  m.box(0,96.064,54.463,10.005,6.386,6.711,stone);
  if(!m.near)return;
  panel(m,0,100.804,52.66,6.765,1.455,ivory,coffers);
  for(const x of row(w,8)){
    m.box(x,95.846,.44,9.603,6.217,6.572,stone);
    for(const u of [93.593,97.316]){
      const v=x+3.17;
      m.face([v-.661,6.312,u-.25],[v+.661,6.312,u-.25],[v+.661,6.312,u+.25],[v-.661,6.312,u+.25],white,TEX.screen,glow);
    }
  }
  for(const s of sides)for(let j=0;j<4;j++){
    // Fixed folds, with the lower edges lifted away from the stone fascia.
    const x=s*(10.682+j*4.435),z=99.82,h=13.325-.55*j;
    m.box(x,z,.068,.068,8.729,h,steel);
    const p=(k,b)=>[x+s*k*.46,h-.23-b*(1.379-.074*j)-k*.067,z+.222*sin(k*1.771)];
    for(let i=0;i<4;i++)m.face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),i%2?red:0xbb2435);
  }
}
function aprilFront(m){
  // Ground plan: central recessed entrance and a lower wall on each side.
  aprilDoors(m);
  for(const s of sides){
    block(m,40.843*s,93.148,30.553,4.176,-.817,8.336,pearl,TEX.stone);
    m.box(40.843*s,93.355,30.989,4.632,7.376,8.507,ivory);
    block(m,s*38.297,97.151,18.974,4.991,-.928,7.548,stone);
    mould(m,s*38.297,99.861,18.632,.398,.354,6.84,granite);
    panel(m,s*38.297,99.91,17.866,.725,5.704,white,mountains);
    if(m.near){
      mould(m,s*38.297,99.998,19.14,.613,.16,.697,stone,marble);
      mould(m,s*38.297,99.928,18.913,.614,6.512,6.789,pearl);
      for(const u of row(18.82,10))panel(m,s*38.297+u,99.936,.037,.749,5.728,granite);
    }
    m.box(s*38.237,97.489,19.266,5.545,7.106,8.313,ivory);
    for(const x of [50.38,53.84])bay(m,s*x,95.245,2.227,.547,5.985,false);
  }
  m.rect(0,95.372,95.268,8.378,44.521,8.29);
  m.box(0,94.558,112.04,7.102,8.294,42.454,pearl,m.near?TEX.stone:0,1.836,1.258);
  // A recessed rectangular stone pattern fills each corner below the eaves.
  for(const s of sides){
    const x=s*51.831;
    mould(m,x,98.581,6.487,.671,8.343,39.871,stone);
    if(m.near){
      panel(m,x,98.632,6.211,8.421,31.297,pearl);
      for(const u of row(5.878,5))panel(m,x+u,98.681,.042,8.421,31.219,granite);
      for(let j=0;j<23;j++){
        const y=8.94+j*1.312;
        panel(m,x,98.694,6.144,y,.074,granite);
        panel(m,x,98.69,6.147,y-.053,.052,marble);
      }
      for(const k of sides)mould(m,x+3.305*k,98.878,.414,.853,8.381,39.691,ivory);
    }
    m.box(x,98.051,8.98,3.102,39.314,41.31,stone);
    m.box(x,97.911,9.541,4.364,41.296,43.604,pearl);
    m.box(x,97.991,9.836,4.619,43.591,44.656,marble);
    m.box(x,98.151,10.023,4.374,44.613,44.921,slate);
  }
  // Stone grilles break up the red and glazed bays.
  const pitch=6.063;
  for(let i=-7;i<=7;i++){
    const x=i*pitch,u=abs(i),w=pitch-1.176;
    if(u>=6){
      mould(m,x,98.663,w,.682,8.487,32.918,red);
      panel(m,x,98.71,w-.027,22.195,5.006,white,badge);
      if(m.near)for(const s of sides)panel(m,x+s*(w/2-.097),98.728,.061,8.588,24.211,0xc1474a);
    }else if(u===5){
      grille(m,x,98.332,w-.417,8.759,16.392);
      grille(m,x,98.332,w-.417,27.579,5.138);
    }else{
      const h=u<2?10.763:15.739;
      bay(m,x,98.145,w-.71,9.145,h,true);
      if(u>=2){
        mould(m,x,98.627,w,.853,27.518,32.742,red);
        panel(m,x,98.691,w-.082,27.674,4.923,white,badge);
      }
    }
    if(m.near){
      mould(m,x,98.739,w+.258,.686,33.887,34.264,ivory);
      panel(m,x,98.299,w+.155,35.972,2.957,white,coffers);
    }
  }
  for(const [i,x] of row(pitch*16,16).entries()){
    const u=abs(x);
    if(u<6.4)pilaster(m,x,98.754,1.3,8.473,19.979);
    else pilaster(m,x,98.754,1.3,8.473,36.124);
    if(u<6.4)pilaster(m,x,98.754,1.306,33.613,36.123);
    if(m.near){
      m.box(x,98.874,1.197,2.022,36.075,42.512,pearl);
      m.box(x,99.492,1.421,2.868,40.451,41.397,stone);
      m.box(x,99.625,1.223,2.999,41.211,41.718,marble);
      if(i===0||i===15)m.box(x,98.799,1.62,2.802,8.475,34.992,ivory);
    }
  }
  // The framed pair uses the shared static artwork. Both frames map to a single patch.
  const w=16.832;
  m.box(0,98.855,w,2.139,19.763,34.451,pearl);
  m.box(0,99.517,13.454,1.256,22.03,31.563,granite);
  panel(m,0,100.179,12.842,22.589,8.463,white,pair,TEX.rim);
  if(m.near){
    for(const s of sides){
      mould(m,s*6.526,100.254,.166,.133,22.255,31.278,ivory);
      mould(m,s*3.342,100.172,5.827,.342,21.193,21.719,stone,pearl);
    }
    for(const y of [22.353,31.218])mould(m,0,100.261,13.148,.171,y-.074,y+.074,marble);
  }
  m.box(0,98.917,96.376,3.463,39.675,41.075,stone);
  m.box(0,99.204,97.584,3.861,41.019,43.95,pearl);
  m.box(0,99.331,98.172,4.241,43.772,44.782,marble);
  m.box(0,99.19,98.31,4.661,44.794,45.034,slate);
  roofCrest(m);
}

// The side photograph shows three runs of glazing. The middle one stands
// forward by just over five metres and is cut into a deep upper gallery.
function aprilSide(m,s){
  for(const [z,w,n,centre] of [[64.436,58.795,9,false],[.552,68.784,10,true],[-61.475,55.281,8,false]]){
    m.frame(56.089*s,z,-s*PI/2,()=>{
      const back=centre?3.83:0;
      const f=centre?5.346:.92;
      if(centre){
        block(m,0,1.873,w,3.941,-1.307,43.19,pearl,TEX.stone);
        m.rect(0,4.59,w,1.713,44.084,7.15);
        for(const x of row(w,10)){
          if(abs(x)<11.4)doors(m,x,3.881,4.62,.188,4.302,2);
          else bay(m,x,3.884,3.741,.816,4.721,false);
        }
        terrace(m,0,5.838,27.013,4.124,.136,pearl);
        m.box(0,4.363,w,3.335,6.781,7.717,stone);
      }else{
        if(m.near)for(const u of row(w,n))bay(m,u,.071,3.459,.546,5.32,false);
        m.box(0,.222,w,.812,6.243,6.916,stone);
      }
      const stride=w/n;
      for(const [i,x] of row(w,n).entries()){
        if(centre&&(i<2||i>n-3)){
          grille(m,x,back+.164,stride-2.045,8.181,15.553);
          grille(m,x,back+.164,stride-2.045,26.341,6.178);
        }else{
          bay(m,x,back+.075,stride-2.372,7.642,16.371);
          bay(m,x,back+.075,stride-2.461,26.247,6.318,false);
        }
        if(m.near){
          panel(m,x,back+.157,stride-1.421,36.087,2.602,white,coffers);
          mould(m,x,back+.522,stride-.133,.58,24.922,25.325,stone,marble);
        }
      }
      for(const x of row(stride*(n+1),n+1)){
        pilaster(m,x,f-.175,centre?1.452:1.173,centre?7.679:.021,36.233);
        if(!m.near)continue;
        m.box(x,f-.207,1.199,1.511,36.153,41.71,pearl);
        m.box(x,f+.423,1.314,3.86,40.735,41.666,marble);
      }
      m.box(0,f-.616,w+1.615,4.623,39.534,41.291,stone);
      m.box(0,f-.43,w+2.173,4.861,41.267,43.876,pearl);
      m.box(0,f-.487,w+2.458,5.347,43.706,44.668,marble);
      m.box(0,f-.457,w+2.612,5.559,44.597,44.879,slate);
    });
  }
}
function aprilBack(m){
  block(m,-.248,-93.855,54.885,24.561,-1.116,31.119,pearl,TEX.stone);
  m.box(-.248,-93.69,56.991,26.245,30.328,31.819,marble);
  m.box(-.248,-93.69,57.315,26.75,31.779,32.048,slate);
  m.frame(-.248,-106.136,PI,()=>{
    for(const x of row(52.371,9)){
      if(abs(x)<9.911)doors(m,x,.062,4.739,.095,4.532,2);
      else bay(m,x,.091,3.671,.675,4.141,false);
      bay(m,x,.083,3.289,7.178,14.272);
      if(m.near)panel(m,x,.148,4.387,23.648,4.562,white,fret);
    }
    m.box(0,.728,54.974,2.494,5.571,6.397,marble);
    m.rect(0,.728,54.974,2.494,6.397,5.571);
    if(m.near)for(const x of row(52.371*10/9,10))mould(m,x,.873,.98,1.137,6.302,30.561,ivory);
  });
  for(const s of sides){
    block(m,44.613*s,-85.392,22.897,7.271,-1.037,42.717,pearl,TEX.stone);
    m.frame(44.603*s,-89.036,PI,()=>{
      for(const x of row(20.588,3)){
        bay(m,x,.118,3.97,7.326,16.092);
        bay(m,x,.118,3.892,25.787,6.411,false);
        if(m.near)bay(m,x,.106,3.584,.519,5.04,false);
      }
      for(const x of row(20.588*4/3,4))pilaster(m,x,.416,1.327,0,36.224);
    });
    if(m.near)m.frame(27.442*s-.248,-94.129,-s*PI/2,()=>{
      for(const x of row(21.832,4))bay(m,x,.058,2.811,8.083,15.871);
    });
    m.box(44.613*s,-85.547,25.715,11.514,41.781,44.593,marble);
    m.box(44.613*s,-85.547,25.853,11.815,44.584,44.793,slate);
  }
}
function aprilRoof(m){
  m.box(0,7.714,112.845,174.712,42.276,44.436,stone);
  m.box(0,7.72,112.383,174.711,44.35,44.699,steel);
  m.box(0,6.138,79.362,146.449,44.504,47.431,pearl);
  m.box(0,6.138,81.869,148.392,46.367,47.668,marble);
  m.box(0,6.138,75.931,143.271,47.542,50.277,ink);
  m.box(0,6.138,79.435,146.511,50.131,51.356,ivory);
  m.box(0,6.138,79.661,146.915,51.244,51.471,0xbebfc0);
  for(const s of sides){
    for(const [x,z,w,n,a] of [[0,6.138+71.661*s,75.93,13,s>0?0:PI],[38.032*s,6.138,143.382,24,-s*PI/2]]){
      m.frame(x,z,a,()=>{
        for(const u of row(w,n)){
          if(m.near){
            panel(m,u,.078,w/n-.459,47.672,2.422,white,shadow);
            m.box(u,.149,.53,1.193,47.514,50.374,marble);
          }else panel(m,u,.12,.371,47.6,2.515,pearl);
        }
        m.box(0,.278,w,.317,48.699,48.876,stone);
      });
    }
  }
}

// Two flights separated by real service lanes. No paved collider is laid
// over those lanes. The wide flight follows the sloping grade of the square.
function aprilApproach(m){
  const x=4.72,w=64.22;
  terrace(m,x,110.192,82.66,1.668,-.129,pearl);
  for(let i=0;i<3;i++)step(m,x,111.026+1.107*i,82.66,1.107,-.129-.108*i,-.237-.108*i);
  terrace(m,x,115.659,82.66,2.624,-.453,pearl);
  terrace(m,x,126.806,78.16,2.388,-.731,ivory);
  let z=128;
  for(let i=0;i<30;i++){
    const d=i%6===0?2.22:.9,y=-.731-i*.163;
    step(m,x,z,w,d,y,y-.163,i%6?stone:pearl);
    z+=d;
  }
  terrace(m,x,164.81,76.137,6.42,-5.621,ivory);
  terrace(m,.92,186.074,112.421,36.108,-5.687,stone,2.32);
  for(const s of sides){
    const u=x+s*(w*.5+.823);
    block(m,u,144.624,1.561,33.178,-7.014,-5.462,granite);
    for(let i=0;i<5;i++){
      const y=-.694-i*.978,v=131.361+6.72*i;
      block(m,u,v,1.62,6.736,y-1.968,y+.184,stone);
      m.box(u,v,1.87,6.832,y+.145,y+.339,marble);
      const l=u+s*10.026;
      block(m,l,v,17.934,6.682,y-1.843,y-.216,granite);
      m.box(l,v,17.721,6.559,y-.244,y-.065,grass);
      block(m,l,v-.981,16.38,2.982,y-.074,y+.561,pine);
      if(m.near){
        m.box(l,v-.981,15.739,2.481,y+.495,y+.846,leaf);
        for(const q of row(15.36,12))m.ring(l+q,v+1.543,.563,.349,y-.146,.526,.281,y+.396,i%2?0xc17871:0xcd9470,5);
      }
      if(i%2===0)lamp(m,u,v-.016,y+.313,5.32);
      tree(m,l+s*(i%2?1.292:-2.318),v+.637,y-.043,6.41+i*.571,i*.877);
    }
    for(const i of [0,1,2,3,4]){
      const z=172.45+7.14*i,p=.92+50.736*s;
      block(m,p,z,6.14,6.983,-6.749,-5.143,granite);
      m.box(p,z,6.379,7.038,-5.221,-5.058,pearl);
      m.box(p,z,5.991,6.657,-5.075,-4.937,grass);
      tree(m,p,z,-4.946,7.271+1.446*sin(3.773*i),.567*i);
      if(i%2===0)lamp(m,p-4.608*s,z,-5.721,6.718);
    }
    for(const j of [0,3,4]){
      const p=-.749+64.443*s,v=-57.253+j*35.729;
      block(m,p,v,4.909,16.391,-.915,.537,granite);
      m.box(p,v,4.682,16.162,.515,.672,grass);
      for(const k of sides)tree(m,p,v+4.354*k,.669,8.361+1.094*sin(j+k),j);
    }
    for(const p of [15,32,39.741]){
      const u=.92+s*p;
      if(m.near)m.face([u-.133,-5.637,168.26],[u+.133,-5.637,168.26],[u+.133,-5.637,204.048],[u-.133,-5.637,204.048],granite);
    }
    for(const i of [0,1,2]){
      const u=s*(49.89+6.428*i);
      lamp(m,u,99.771,-.058,4.67);
    }
  }
}
export function aprilHall(m){
  m.frame(-.76,.04,0,()=>{
    block(m,0,4.706,112.178,173.048,-1.117,42.472,pearl,TEX.stone);
    aprilFront(m);
    for(const s of sides)aprilSide(m,s);
    aprilBack(m);
    aprilRoof(m);
  });
  aprilApproach(m);
}

// Pyongyang Metro Museum. The corner in the street view has a plain shaft,
// two thin dark recesses and an inset metal disc above a shallow V.
function wheel(m,x,z,y,r){
  const n=m.near?22:10;
  const p=(t,a,d)=>[x+r*a*cos(TAU*t/n),y+r*a*sin(TAU*t/n),z+d];
  for(let i=0;i<n;i++){
    m.face(p(i,1,.098),p(i+1,1,.098),p(i+1,.786,.148),p(i,.786,.148),slate);
    m.tri([x,y,z+.128],p(i,.785,.12),p(i+1,.785,.12),granite);
    if(m.near)m.face(p(i,1,.098),p(i+1,1,.098),p(i+1,1,0),p(i,1,0),ash);
  }
  for(const s of sides){
    m.beam([x,y-1.864*r,z+.118],[x+s*1.487*r,y-.653*r,z+.118],.197*r,slate);
    m.beam([x,y-.341*r,z+.184],[x+s*.406*r,y+.317*r,z+.184],.136*r,ash);
    m.beam([x+s*.432*r,y+.318*r,z+.184],[x+s*.511*r,y-.431*r,z+.184],.156*r,ash);
  }
}
function museumWing(m,x,z,w,b,t){
  const count=max(1,round(w/5.8));
  for(const u of row(w,count)){
    const p=u+x;
    panel(m,p,z+.035,w/count-.169,b,t-b,pearl);
    for(const s of sides){
      const a=p+s*.681;
      panel(m,a,z+.074,.752,b-.056,t-b+.092,ink);
      panel(m,a,z+.122,.594,b+.106,t-b-.148,0x613f33,shadow);
      if(m.near){
        mould(m,a-.362,z+.229,.079,.216,b-.044,t+.013,bronze);
        mould(m,a+.358,z+.229,.083,.218,b-.045,t+.011,bronze);
        panel(m,a,z+.199,.753,t-.701,.694,ink);
      }
    }
  }
}
function museumFront(m){
  // Local centre of the 71.33 m frontage between the corner fins.
  const w=71.33,x=1.032;
  m.frame(x,0,0,()=>{
    block(m,0,10.123,w,2.079,-.827,18.082,ivory,TEX.stone);
    museumWing(m,0,11.211,w,12.179,17.047);
    for(const s of sides){
      const a=s*37.95;
      block(m,a,12.019,4.828,6.047,-.836,13.64,pearl,TEX.stone);
      block(m,a,10.147,4.817,2.208,13.572,17.477,ivory);
      m.box(a,12.178,4.998,6.074,13.293,13.686,marble);
      for(const k of sides){
        mould(m,a+1.512*k,15.234,.363,.359,.136,13.643,ink);
        mould(m,a+2.018*k,15.369,.662,.52,.108,13.677,marble);
      }
      wheel(m,a,15.187,10.869,.661);
      const center=25.591*s;
      block(m,center,12.387,20.619,2.776,-.887,11.103,pearl,TEX.stone);
      block(m,center,12.515,20.525,3.081,6.481,11.615,stone);
      m.box(center,12.655,20.66,3.113,6.454,6.86,marble);
      m.box(center,12.685,20.68,3.191,11.409,11.845,marble);
      for(const u of row(20.534,4)){
        const v=center+u;
        bay(m,v,13.811,3.648,1.159,4.826,false);
        if(!m.near)continue;
        mould(m,v-2.474,14.028,.434,.31,.448,6.462,bronze);
        panel(m,v,14.109,5.093,6.889,4.492,tint(pearl,u<0 ? .988 : .975));
      }
      mould(m,center,14.072,20.709,.539,.033,.764,granite,marble);
    }
    // The stair and covered landing stay clear of the drive at Z=37.18.
    terrace(m,0,13.721,30.531,5.247,1.349,marble);
    for(let j=0;j<7;j++)step(m,0,16.3445+j*.557,30.532,.557,1.349-.17*j,1.179-.17*j);
    terrace(m,0,24.214,33.154,7.947,.159,pearl);
    for(const s of sides){
      block(m,14.953*s,13.514,.829,4.748,-.318,7.278,marble);
      block(m,14.973*s,17.889,.788,3.263,-.416,1.563,stone);
      m.box(14.973*s,17.939,.846,3.333,1.528,1.718,marble);
    }
    for(const v of row(28.92,5)){
      doors(m,v,11.181,4.563,1.379,3.86,2);
      panel(m,v,11.271,4.734,5.342,1.061,white,shadow);
    }
    for(const v of row(23.17,4)){
      block(m,v,14.224,.732,1.951,1.317,6.632,granite);
      m.box(v,14.611,.583,1.28,1.537,6.379,pearl);
      if(m.near){
        panel(m,v,15.291,.21,1.933,4.239,white,flood);
        m.box(v,14.213,.948,2.217,1.301,1.689,stone);
      }
    }
    block(m,0,13.1,30.925,4.203,6.51,11.672,granite);
    m.box(0,13.252,31.131,4.454,6.398,6.988,marble);
    m.box(0,13.197,31.325,4.546,11.221,11.914,marble);
    panel(m,0,15.267,29.979,7.186,3.79,pearl);
    wheel(m,0,15.346,9.596,1.152);
    if(m.near){
      for(const s of sides){
        for(const y of [8.782,9.147,9.503])mould(m,6.784*s,15.42,8.029,.186,y,y+.146,brass);
        for(const u of row(10.89,6)){
          const x=8.335*s+u;
          panel(m,x,15.323,.044,7.255,3.591,stone);
        }
      }
      for(const u of row(29.25,5))m.face([u-1.061,6.336,13.211],[u+1.061,6.336,13.211],
        [u+1.061,6.336,13.774],[u-1.061,6.336,13.774],white,TEX.screen,glow);
    }
  });
}
function museumBody(m){
  block(m,1.037,-1.722,87.016,21.798,-.896,18.127,pearl,TEX.stone);
  block(m,-.42,-13.973,38.919,3.116,-.826,17.266,stone,TEX.stone);
  block(m,-.903,-19.708,23.155,8.979,-.641,13.113,granite,TEX.stone);
  block(m,-46.047,6.603,7.243,5.514,-.614,14.72,pearl,TEX.stone);
  block(m,42.575,9.398,4.354,.512,-.799,17.429,ivory);
  // Plain end walls with a deep perimeter reveal and shallow recessed joints.
  for(const s of sides){
    const x=1.037+s*43.49;
    if(s>0)m.frame(x,-1.694,-s*PI/2,()=>{
      mould(m,0,.244,20.781,.351,.312,16.987,slate);
      mould(m,0,.429,19.452,.251,.153,16.497,pearl,ivory);
      if(m.near){
        for(const u of row(19.277,4))mould(m,u,.537,4.682,.164,.397,16.344,marble);
        mould(m,0,.592,20.018,.341,.231,1.181,granite,stone);
        for(const u of [-10.626,10.632])mould(m,u,.483,.618,.61,.321,17.051,marble);
      }
    });
    m.frame(1.037+s*31.409,-12.619,PI,()=>{
      m.box(0,.121,24.065,.496,11.469,12.177,marble);
      museumWing(m,0,.083,23.91,12.152,16.816);
      for(const u of row(22.313,4)){
        bay(m,u,.061,3.044,6.981,3.52,false);
        if(m.near)bay(m,u,.072,2.773,1.483,3.712);
      }
    });
    m.frame(-.93+s*11.574,-19.68,-s*PI/2,()=>{
      for(const u of row(7.445,2))bay(m,u,.038,2.412,6.639,3.425,false);
    });
  }
  m.box(.831,-.828,88.337,25.196,16.778,17.327,slate);
  m.box(.831,-.788,89.026,25.761,17.242,18.641,marble);
  m.box(.831,-.767,89.156,25.978,18.613,18.824,stone);
  m.box(.633,-.875,65.717,19.523,18.768,21.446,pearl);
  for(const s of sides)m.frame(.633,-.875+9.77*s,s>0?0:PI,()=>museumWing(m,0,.121,64.121,18.817,21.361));
  m.box(.633,-.875,67.044,20.973,21.293,22.519,marble);
  m.box(.633,-.875,67.101,21.22,22.473,22.684,0xc6c2b9);
  m.box(-.403,-13.712,39.972,4.927,16.978,17.698,ivory);
  m.box(-.903,-19.676,23.478,9.174,12.681,13.573,stone);
}
function museumGardens(m){
  for(const s of sides){
    const p=1.02+24.917*s;
    terrace(m,p,18.707,16.68,6.46,.15,stone);
    block(m,p,25.16,13.862,4.071,-1.18,.517,stone);
    m.box(p,25.16,14.019,4.222,.48,.683,marble);
    m.box(p,25.16,13.558,3.734,.64,.738,grass);
    for(const u of [-4.154,4.154])tree(m,p+u,25.37,.711,5.926+s*.928,u);
    if(m.near)for(const u of row(11.03,12)){
      m.ring(p+u,26.533,.43,.322,.669,.47,.341,1.061,leaf,6);
      m.ring(p+u,26.533,.407,.281,1.061,.214,.144,1.299,0xcb8182,6);
    }
    for(const u of [17.017,32.728]){
      lamp(m,1.02+s*u,21.221,.079,4.58);
      lamp(m,1.02+s*u,28.454,-.177,4.58);
    }
  }
}

// The OSM tower outline runs along Z. Each opening is a true tunnel along
// X, with a continuous elliptical shoulder, lintel, reveals and soffit.
const deck=-4.84,mid=-.663,depth=7.34;
const outer=y=>23.618-.489*(y+.35);
function archLine(s,n){
  const a=[[1.633,-.35],[1.633,5.687]];
  for(let i=1;i<=n;i++){
    const k=i*PI/(2*n);
    a.push([3.972-2.339*cos(k),5.687+2.732*sin(k)]);
  }
  for(let i=0;i<=n;i++){
    const k=(n-i)*1.263/n;
    a.push([16.031+2.639*cos(k),5.364+3.055*sin(k)]);
  }
  a.push([20.602,-.35]);
  return a.map(([z,y])=>[mid+z*s,y]);
}
function throughArch(m){
  const n=m.near?8:3;
  const [a,b]=sides.map(s=>archLine(s,n));
  const h=12.967,u=outer(h),outline=[[-outer(-.35),-.35],...a.slice().reverse(),...b,
    [outer(-.35),-.35],[u,h],[-u,h]];
  const triangles=ShapeUtils.triangulateShape(outline.map(r=>new Vector2(...r)),[]);
  const p=(x,[z,y])=>[x,deck+y,z];
  const lit=([z,y])=>uv(228.6+z*.969,220.23-(y+.35)*5.952);
  for(let i=0;i<outline.length;i++){
    const q=outline[i],r=outline[(i+1)%outline.length];
    m.face(p(-depth,q),p(depth,q),p(depth,r),p(-depth,r),i%3?stone:pearl);
  }
  for(const s of sides){
    const x=s*depth;
    for(const tri of triangles){
      const data=tri.map(i=>outline[i]);
      m.tri(...data.map(k=>p(x,k)),marble,TEX.screen,data.map(lit));
    }
    const point=(q,f)=>p(x+f*s,q);
    for(const arc of [a,b]){
      for(let j=1;j<arc.length;j++){
        const [z1,y1]=arc[j-1],[z2,y2]=arc[j],sign=z1>mid?1:-1;
        const t=Math.atan2(y2-y1,sign*(z2-z1));
        const dz=-.273*sign*sin(t),dy=.273*cos(t);
        const pieces=m.near?max(1,round(Math.hypot(z2-z1,y2-y1)/.645)):1;
        for(let k=0;k<pieces;k++){
          const q=(v,d)=>[z1+(z2-z1)*v/pieces+dz*d,y1+(y2-y1)*v/pieces+dy*d];
          const c=(j+k)%2?stone:ivory;
          m.face(point(q(k,0),.112),point(q(k+1,0),.112),point(q(k+1,1),.112),point(q(k,1),.112),c);
          if(m.near)m.face(point(q(k,1),.116),point(q(k+1,1),.116),point(q(k+1,1),0),point(q(k,1),0),granite);
        }
      }
    }
    m.frame(x,mid,-s*PI/2,()=>{
      relief(m,(u,y,w)=>[u,deck+y,w],9.339,1.927);
      if(m.near){
        for(const y of [9.227,10.453,11.668,12.768]){
          const r=outer(y)-.731;
          for(const k of sides)panel(m,k*(r+2.061)/2,.041,r-2.086,deck+y,.035,stone);
        }
        for(const k of sides)for(let j=0;j<5;j++)panel(m,k*(3+2.89*j),.043,.029,deck+8.781,4.098,stone);
      }
    });
    const z=mid+s*1.633;
    m.frame(0,z,s>0?0:PI,()=>{
      panel(m,.011,.038,1.426,deck+.134,2.455,ink);
      panel(m,.013,.069,1.172,deck+.215,2.312,steel);
      if(m.near){
        mould(m,0,.158,1.684,.16,deck+2.547,deck+2.712,pearl);
        panel(m,.405,.121,.129,deck+1.282,.238,brass);
      }
    });
    if(m.near)for(const x of [-4.922,0,4.922]){
      const u=mid+s*9.678,y=deck+8.329;
      m.face([x-.18,y,u-2.317],[x+.18,y,u-2.317],[x+.18,y,u+2.317],[x-.18,y,u+2.317],white,TEX.screen,glow);
    }
    const base=mid+s*20.319,edge=s*23.96;
    m.rect(0,(base+edge)*.5,2*depth,abs(edge-base),deck+5.344);
  }
  // Keep both 14.8 m traffic corridors open through the entire depth.
  m.rect(0,mid,2*depth,3.291,deck+h);
  for(const s of sides)m.rect(0,s*11.158,2*depth,18.953,deck+h,deck+5.318);
}
// Two layers of overlapping petals and the central boss. The mapping callback
// also places the relief on the sloping end walls without distorting its profile.
function relief(m,project,y,r){
  const tip=(i,q,d)=>project(r*q*cos(i),y+r*q*sin(i),d*r);
  const petals=m.near?11:8;
  for(let j=0;j<petals;j++){
    const a=TAU*j/petals,b=TAU*(j+1)/petals;
    m.face(tip(a,.809,-.046),tip(b,.809,-.046),tip(b,.809,.09),tip(a,.809,.09),granite);
    m.tri(tip(a,.809,.09),tip(b,.809,.09),tip(0,0,.13),stone);
  }
  for(let k=0;k<(m.near?2:1);k++)for(let j=0;j<petals;j++){
    const a=TAU*(j+.5*k)/petals,l=PI/petals,f=k ? .684 : 1;
    const center=tip(a,.55*f,.167+.084*k);
    const contour=[tip(a-l,.337*f,.078+.079*k),tip(a-l,.761*f,.046+.106*k),
      tip(a-.571*l,.971*f,.061+.112*k),tip(a+.571*l,.971*f,.061+.112*k),
      tip(a+l,.761*f,.046+.106*k),tip(a+l,.337*f,.078+.079*k)];
    for(let i=0;i<contour.length;i++){
      m.tri(center,contour[i],contour[(i+1)%contour.length],i<2?granite:i<4?marble:pearl,
        TEX.screen,i<2?tile(209,144,217,163):tile(225,158,231,189));
    }
  }
  const n=m.near?16:8;
  for(let i=0;i<n;i++)m.tri(tip(0,0,.337),tip(i*TAU/n,.353,.154),tip((i+1)*TAU/n,.353,.154),ivory,TEX.screen,flood);
}
function towerEnds(m){
  for(const s of sides){
    const at=(x,y,d)=>[x,deck+y,s*(outer(y)+d)];
    const plate=(x,w,y,t,d,c)=>{
      m.face(at(x-w/2,y,d),at(x+w/2,y,d),at(x+w/2,t,d),at(x-w/2,t,d),c);
      if(!m.near)return;
      for(const u of [x-w/2,x+w/2])m.face(at(u,y,0),at(u,y,d),at(u,t,d),at(u,t,0),granite);
      m.face(at(x-w/2,t,0),at(x+w/2,t,0),at(x+w/2,t,d),at(x-w/2,t,d),marble);
    };
    plate(0,12.536,.163,12.343,.137,marble);
    plate(0,10.738,.19,9.381,.208,stone);
    plate(0,10.357,.17,9.246,.294,pearl);
    relief(m,(x,y,d)=>at(x,y,.327+d),4.629,2.632);
    if(!m.near)continue;
    for(const k of sides){
      const x=k*5.282;
      m.beam(at(x,.14,.379),at(x,7.802,.379),.392,granite,6);
      for(let i=0;i<8;i++){
        const p=j=>at(k*(3.648+1.634*cos(j*PI/16)),7.809+1.647*sin(j*PI/16),.387);
        m.beam(p(i),p(i+1),.393,i%2?stone:ash,6);
      }
      m.beam(at(k*3.65,9.458,.39),at(.216*k,9.458,.39),.406,granite,6);
      for(let i=0;i<4;i++){
        const a=i*.905;
        m.beam(at(.562*k,2.397,.486),at((1.122+a)*k,4.693+.143*i,.513),.204,stone);
      }
      relief(m,(x,y,d)=>at(k*2.473+x,y,.411+d),5.738,.939);
    }
    plate(0,3.604,1.239,1.685,.448,stone);
    plate(0,2.992,1.612,1.986,.523,ivory);
    plate(0,1.452,9.103,12.337,.627,granite);
    plate(0,.986,9.142,12.054,.689,marble);
    for(let j=0;j<6;j++)plate(0,1.182,9.251+j*.411,9.316+j*.411,.763,stone);
  }
}

// The later street views show a stepped plinth above the two arches.
// The narrow shaft curves outwards as it reaches the lowest course.
const start=17.631,end=92.5;
function radius(y){
  const h=(y-start)/(end-start);
  return 2.716+.268*(1-h)+2.112*Math.exp(-18*h);
}
function spire(m){
  for(let i=0;i<3;i++){
    const w=15.061-1.944*i,d=32.113-i*5.637,y=deck+12.916+i*1.578;
    m.box(0,0,w,d,y,y+1.47,marble);
    m.box(0,0,w+.079,d+.127,y+1.421,y+1.608,slate);
    if(m.near){
      for(const s of sides)m.frame(0,0,-s*PI/2,()=>panel(m,0,w/2+.041,d-.164,y+.163,1.017,ivory,flood));
    }
  }
  const shaft=m.near?[start,18.469,19.235,20.335,21.327,22.724,24.304,26.413,29.33,32.618,37.628,44.171,56.402,74.867,end]:
    [start,20.493,24.516,31.689,49.362,end];
  for(let s=0;s<4;s++)m.frame(0,0,s*PI/2,()=>{
    const main=s%2;
    const p=(u,y,d=0)=>[u*radius(y),deck+y,radius(y)+d];
    for(let j=1;j<shaft.length;j++){
      const a=shaft[j-1],b=shaft[j];
      const band=(x,u,d,c,patch)=>m.face(p(x,a,d),p(u,a,d),p(u,b,d),p(x,b,d),c,patch?TEX.screen:0,patch);
      band(-1,1,0,main?marble:stone,main?flood:undefined);
      if(m.near){
        for(const k of sides){
          band(k*.837,k*.887,.047,slate);
          band(k*.896,k*.982,.097,pearl);
          m.face(p(k*.886,a,.032),p(k*.886,a,.109),p(k*.886,b,.109),p(k*.886,b,.032),ash);
        }
        if(!main)band(-.213,.213,.041,ivory,coffers);
      }
    }
    if(!main||!m.near)return;
    // The vertical bronze inscription is reduced to an abstract relief band.
    // Its branches follow the taper, with no names or literal text.
    for(let j=0;j<27;j++){
      const y=19.337+2.622*j,d=.289+.063*cos(j*3.141);
      const u=(x,h)=>p(x,y+h,.266);
      const c=j%3?0x955134:0xac6638;
      m.beam(u(.013,.106),u(-.033,1.917),.218,c);
      m.beam(u(-d,.867),u(.009,.453),.23,c);
      m.beam(u(-.017,1.082),u(d,1.631),.217,c);
      m.beam(u(-.041,1.636),u(-d*.81,2.062),.192,brass);
    }
  });
  m.box(0,0,5.463,5.463,deck+end-.174,deck+end,pearl);
}
function streetTower(m){
  m.frame(52.835,83.228,-1.27*PI/180,()=>{
    throughArch(m);
    towerEnds(m);
    spire(m);
    for(const s of sides){
      const z=24.776*s;
      block(m,0,z,16.108,1.491,deck-.978,deck+.196,stone);
      m.box(0,z,15.973,1.314,deck+.171,deck+.259,grass);
      for(const x of row(15.348,13)){
        if(m.near){
          m.ring(x,z,.451,.361,deck+.228,.543,.467,deck+.745,pine,8);
          m.ring(x,z,.543,.467,deck+.745,.301,.247,deck+.978,leaf,8);
        }
      }
      for(const k of sides){
        const q=k*8.489;
        block(m,q,22.37*s,1.127,4.664,deck-.854,deck+.283,pine);
        if(m.near)for(const v of row(3.82,4))m.ring(q,22.37*s+v,.538,.472,deck+.238,.392,.364,deck+.947,leaf,7);
      }
    }
  });
}
export function metroMuseum(m){
  museumBody(m);
  museumFront(m);
  museumGardens(m);
  streetTower(m);
}
