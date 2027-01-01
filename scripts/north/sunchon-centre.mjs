// Sunchon Station. +X points south-west along the mapped 61.7 m front,
// +Z faces the forecourt. The platform photograph fixes the colour, end
// wall and rhythm of the parapet. The street entrance is interpreted.
import { TEX, PI, TAU, sin, cos, abs, max, min, round, tint } from './model-kit.mjs';

const white=0xffffff,plaster=0xf5f0df,lime=0xeae8df,cap=0xf9f6e8;
const granite=0xaaa497,pier=0xd5d1c4,blue=0x427695,teal=0x56756c;
const dark=0x42524e,bronze=0x856d4b,iron=0x494e4d,stone=0xb8b5a7;
function region(cell,x,y,w,h) {
  const u=p=>(p-2.304)/251.392,v=p=>1-u(p);
  return [cell,[[u(x),v(y+h)],[u(x+w),v(y+h)],[u(x+w),v(y)],[u(x),v(y)]]];
}
const sign=region(TEX.tower,4,4,172,62),clock=region(TEX.tower,185,4,65,64);
const glass=[region(TEX.tower,66,75,57,130),region(TEX.tower,4,75,59,130)];
const sash=[region(TEX.tower,128,75,62,60),region(TEX.tower,191,75,60,60)];
const door=[region(TEX.tower,191,138,60,68),region(TEX.tower,128,138,62,68)];
const flutes=region(TEX.tower,5,212,117,39),blind=region(TEX.tower,131,212,77,39);
const bulb=region(TEX.tower,216,214,33,36);
const bays=(i,j,w=1,h=1)=>region(TEX.station,4+i*62,4+j*62,w*62,h*62);
const paving=region(TEX.clock,4,4,124,124),sheet=region(TEX.clock,132,4,120,123);
const tiles=region(TEX.clock,4,132,124,72),ashlar=region(TEX.clock,132,132,120,72);
const plinth=region(TEX.clock,4,211,246,40);
function wall(m,x,z,w,y,t,c,map=[]){
  const u=x-w/2,v=x+w/2;
  m.face([u,y,z],[v,y,z],[v,t,z],[u,t,z],c,...map);
}
function top(m,x,z,w,d,y,c,map=[]){
  const u=x-w/2,v=x+w/2,l=z-d/2,r=z+d/2;
  m.face([u,y,r],[v,y,r],[v,y,l],[u,y,l],c,...map);
}
function course(m,x,z,w,y,t,c,tex,split=6){
  const n=max(1,round(w/split));
  for(let j=0;j<n;j++)wall(m,x+w*((j+.5)/n-.5),z,w/n,y,t,c,tex);
}
// Keep the large slabs and roofs at the average colour of their
// detailed tile across the distance switch.
function average(c,r,g,b){
  return round((c>>16)*r/255)<<16|round((c>>8&255)*g/255)<<8|round((c&255)*b/255);
}
function pavement(m,x,z,w,d,c=0xf0e9db,y=.12){
  if(!m.near)c=average(c,211,202,184);
  m.tread(x,z,w,d,y);
  for(const j of [-1,1]){
    wall(m,x,z+j*d/2,w,-.46,y,stone);
    m.frame(x+j*w/2,z,PI/2,()=>wall(m,0,0,d,-.46,y,stone));
  }
  const cols=m.near?max(1,round(w/4.75)):1,rows=m.near?max(1,round(d/4.75)):1;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const u=x+w*((i+.5)/cols-.5),v=z+d*((j+.5)/rows-.5);
    top(m,u,v,w/cols,d/rows,y,c,m.near?paving:[]);
  }
}
function landing(m,x,z,w,d,h,low){
  m.box(x,z,w,d,low,h,granite,0,1,1,pier);
  m.tread(x,z,w,d,h);
}
function stair(m,z,w,n,run=.43,rise=.16){
  for(let j=0;j<n;j++){
    const y=.12+(n-j)*rise;
    landing(m,0,z+(j+.5)*run,w,run,y,.045);
    if(m.near)wall(m,0,z+(j+1)*run+.026,w,y-.07,y-.022,cap);
  }
}
// Closely spaced camera walls keep the overhang visible from underneath
// and allow the whole colonnade to be traversed at ground level.
function soffit(m,x,z,w,d,low,h){
  const n=Math.ceil(w/.97),r=Math.ceil(d/.97);
  for(let i=0;i<n;i++)m.rect(x+w*((i+.5)/n-.5),z,w/n,d,h,low-.56);
  for(let i=0;i<r;i++)m.rect(x,z+d*((i+.5)/r-.5),w,d/r,h,low-.56);
}
function roof(m,w,d,base,height,span,c,tex,trim){
  const p=w/2,q=d/2,k=p-span;
  const a=[-p,base,-q],b=[p,base,-q],e=[-p,base,q],f=[p,base,q];
  const s=[-k,base+height,0],t=[k,base+height,0];
  const n=m.near?max(2,round(w/4)):1;
  for(const j of [-1,1]){
    const baseColour=m.near?c:tex===sheet?average(c,135,154,187):average(c,146,145,135);
    const panel=j===1?baseColour:tint(baseColour,.89);
    for(let i=0;i<n;i++){
      const u=-1+2*i/n,v=-1+2*(i+1)/n;
      m.face([u*p,base,j*q],[v*p,base,j*q],[v*k,base+height,0],[u*k,base+height,0],panel,...(m.near?tex:[]));
    }
  }
  m.tri(a,s,e,tint(c,.87));m.tri(b,f,t,tint(c,.9));
  if(!m.near)return;
  for(const [u,v] of [[a,s],[e,s],[b,t],[f,t],[s,t]])m.beam(u,v,.113,trim);
}
function window(m,x,z,w,y,h,on,wide=false) {
  wall(m,x,z,w,y,y+h,white,(wide?glass:sash)[+on]);
  if(!m.near)return;
  m.box(x,z+.01,w+.17,.22,y-.13,y,cap);
  m.box(x,z-.02,w+.09,.16,y+h,y+h+.092,stone);
}
function pairDoor(m,x,z,w,y,h,lit){
  wall(m,x,z,w,y,y+h,white,door[+lit]);
  if(m.near){
    for(const j of [-1,1]){
      m.box(x+j*w*.5,z+.02,.126,.21,y,y+h+.08,teal);
      m.box(x+.156*j,z+.055,.038,.086,y+1.09,y+1.53,bronze);
    }
    m.box(x,z+.038,w+.22,.25,y+h,y+h+.13,dark);
    wall(m,x,z+.06,.048,y+.02,y+h,teal);
  }
}
function shelterLight(m,x,z,y){
  m.box(x,z,1.31,.38,y-.092,y,iron);
  top(m,x,z,1.17,.31,y-.121,white,bulb);
  wall(m,x,z+.212,1.18,y-.11,y-.032,white,bulb);
}

function stationSide(m,platform) {
  const colour=platform?lime:plaster;
  const base=platform?.16:.12;
  if(m.near){
    course(m,0,.042,61.61,.055,.79,0x887f71,plinth);
    m.box(0,.03,61.76,.17,.77,.88,pier);
    m.box(0,.02,61.84,.18,4.38,4.52,pier);
    m.box(0,.06,61.93,.21,8.02,8.23,cap);
  }
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const x=side*(9.43+3.27*i);
      const pilaster=i===4||i===0;
      if(!platform&&i===4) {
        pairDoor(m,x,.095,1.94,base,2.96,side<0);
        if(m.near){
          m.box(x,.62,2.99,1.32,3.35,3.55,pier);
          soffit(m,x,.62,2.96,1.32,3.35,3.56);
          m.box(x,1.211,3.03,.17,3.41,3.59,teal);
          for(const j of [-1,1])m.beam([x+j*1.19,3.52,1.11],[x+j*1.19,4.07,.03],.052,iron);
        }
      }else window(m,x,.092,1.76,1.16,2.24,(i+side)%4===0);
      window(m,x,.092,1.76,5.29,1.88,(i+side)%5===2);
      if(m.near&&pilaster){
        m.box(x-side*1.59,.044,.39,.28,.82,8.14,colour);
        m.box(x-side*1.59,.08,.54,.34,7.86,8.15,cap);
      }
    }
    for(const x of [22.82,30.64]){
      m.box(x*side,.012,.39,.44,8.12,10.68,cap);
      if(m.near){
        m.box(side*x,.023,.52,.51,10.61,10.73,pier);
        m.box(side*x,.088,.38,.34,10.58,10.63,stone);
      }
    }
    if(m.near)for(const x of [18.86,30.26]){
      m.box(side*x,.156,.104,.115,.47,9.29,0x81928e);
      m.beam([x*side,.48,.16],[x*side,.29,.37],.113,0x6c7775);
    }
  }
  m.box(0,.005,61.7,.31,9.84,10.28,plaster);
  m.box(0,.014,61.8,.37,10.24,10.36,cap);
  if(m.near){
    m.box(0,.072,61.9,.29,9.69,9.85,pier);
    m.box(0,.071,61.93,.43,9.57,9.68,cap);
  }
  if(platform){
    for(let i=-2;i<=2;i++){
      const x=i*2.93;
      if(abs(i)<2)pairDoor(m,x,.09,2.38,.158,3.31,i!==1);
      else window(m,x,.09,1.86,.99,2.52,false);
      window(m,x,.096,2.19,4.85,2.91,i===-1);
    }
    wall(m,0,.24,7.97,8.28,10.21,white,sign);
    m.box(0,1.23,15.97,2.69,3.82,4.06,pier,0,1,1,blue);
    soffit(m,0,1.23,16,2.68,3.62,4.08);
    if(m.near){
      for(const x of [-7.36,-4.39,-1.45,1.45,4.39,7.36]) {
        m.beam([x,4.76,.02],[x,4.04,2.09],.069,iron);
        m.box(x,1.03,.129,2.33,3.67,3.84,teal);
      }
      for(let i=-1;i<=1;i++)shelterLight(m,i*3.19,1.33,3.82);
      m.box(0,2.54,16.15,.11,3.76,4.07,teal);
    }
    return;
  }
  // The front porch is visible from either side of the T junction.
  // Leave three unobstructed gaps from the steps to the entrance.
  landing(m,0,1.87,16.74,3.84,.76,.065);
  stair(m,3.79,16.74,4);
  for(const j of [-1,0,1]){
    pairDoor(m,j*4.12,.075,2.73,.762,2.94,j===0);
    wall(m,j*4.12,.081,3.02,3.88,4.39,white,flutes);
    window(m,j*4.12,.084,3.06,5.17,3.16,j!==1,true);
    if(m.near){
      for(const s of [-1,1])m.box(j*4.12+1.6*s,.118,.18,.43,5.11,8.61,pier);
      shelterLight(m,j*4.12,1.9,4.46);
    }
  }
  for(const s of [-1,1]){
    m.box(7.35*s,.08,1.83,.61,.75,10.34,colour);
    m.rect(7.36*s,.08,1.84,.66,10.44);
    m.box(7.53*s,1.23,.79,2.57,.76,10.68,plaster);
    m.rect(7.53*s,1.23,.83,2.65,10.69);
    m.box(7.55*s,1.22,1.12,2.74,10.53,10.82,cap);
    m.box(7.55*s,2.16,.98,.68,10.72,11.04,cap);
    if(m.near){
      wall(m,7.53*s,2.546,.29,5.31,10.05,0xddd4c1,flutes);
      m.box(8.012*s,2.43,.49,5.13,.69,.975,granite);
      m.rect(8.012*s,2.43,.53,5.13,.975);
      const x=8.012*s;
      m.beam([x,1.71,1.8],[x,1.71,3.79],.081,bronze);
      m.beam([x,1.71,3.79],[x,1.07,5.43],.081,bronze);
      for(const [z,y] of [[2.71,1.71],[3.79,1.71],[5.43,1.07]]){
        m.beam([x,z>5?.19:.87,z],[x,y,z],.074,teal);
      }
    }
  }
  for(const x of [-6.18,-2.06,2.06,6.18]){
    m.box(x,2.94,.56,.66,.76,4.56,cap);
    m.rect(x,2.94,.83,.91,4.57);
    if(m.near){
      m.box(x,2.94,.81,.91,.751,1.33,stone);
      m.box(x,2.94,.85,.93,.747,.89,granite);
      m.box(x,2.94,.75,.83,1.3,1.43,pier);
      for(const i of [-1,1])wall(m,x,2.94+i*.367,.22,1.53,4.1,0xd9d4c3);
      m.box(x,.138,.48,.38,1.01,4.46,plaster);
      m.box(x,2.94,.76,.81,4.12,4.29,pier);
      m.box(x,2.94,.95,.95,4.29,4.52,cap);
      m.box(x,1.76,.37,3.46,4.24,4.46,pier);
    }
  }
  m.box(0,1.896,16.24,3.97,4.45,4.92,plaster,0,1,1,0x727d80);
  soffit(m,0,1.89,16.28,4.03,4.16,5.08);
  m.box(0,3.86,16.43,.19,4.81,5.01,cap);
  if(m.near) {
    m.box(0,3.87,16.31,.13,4.42,4.52,teal);
    course(m,0,3.93,16.31,4.53,4.8,white,flutes,3.6);
  }
  m.box(0,.44,14.48,1.09,8.47,10.93,plaster);
  m.rect(0,.44,14.48,1.09,10.98,8.38);
  m.box(0,.57,14.69,1.3,10.84,11.09,pier);
  m.box(0,.59,15,1.39,11.04,11.21,cap);
  m.box(0,.99,7.98,.26,8.54,10.82,pier);
  wall(m,0,1.141,7.81,8.56,10.81,white,sign);
  if(m.near) {
    for(const j of [-1,1]) {
      wall(m,j*5.52,1.022,2.1,8.97,10.41,0xe0dabe,flutes);
      m.box(j*4.19,1.01,.18,.28,8.54,10.84,pier);
    }
    // A double-sided clock hangs from a short bracket under the canopy.
    m.frame(5.66,.43,PI/2,()=>{
      m.box(.87,0,1.04,.21,3.21,4.22,dark);
      m.rect(.87,0,1.09,.32,4.49,2.87);
      m.box(.87,0,.104,.12,4.19,4.48,teal);
      for(const j of [-1,1])m.frame(.87,j*.14,j===1?0:PI,()=>wall(m,0,0,.98,3.23,4.2,white,clock));
    });
  }
}
function station(m) {
  m.box(0,0,61.67,13.32,-.52,9.89,plaster);
  m.rect(0,.09,61.82,13.91,10.5);
  for(const s of [-1,1]){
    m.frame(0,6.66*s,s===1?0:PI,()=>stationSide(m,s<0));
    m.frame(30.83*s,0,-s*PI/2,()=>{
      m.box(0,0,13.33,.19,9.8,10.18,plaster);
      m.box(0,0,13.38,.28,10.13,10.26,cap);
      m.box(0,-.026,13.26,.19,10.25,10.436,0x3f80b0);
      m.box(0,.072,.78,.32,9.54,10.64,cap);
      if(m.near){
        m.box(0,.12,.97,.42,10.51,10.67,pier);
        m.box(0,.169,1.17,.376,10.29,10.39,cap);
        course(m,0,.065,13.32,.08,.79,0x857e6d,plinth);
        wall(m,0,.121,13.31,9.24,9.35,0xc0b9a8);
      }
    });
  }
  roof(m,61.55,13.14,9.853,.64,2.18,0x90bed7,sheet,blue);
}

// A white one-storey range with a shallow grey roof appears on the
// platform side of the 2013 photograph. Length and setback are estimates.
function range(m) {
  m.frame(55.48,-6.47,PI,()=>{
    m.box(0,0,29.24,11.92,-.52,2.96,plaster);
    m.rect(0,0,29.53,12.24,3.72);
    m.rect(0,0,30.57,13.28,3.71,2.32);
    m.box(0,0,30.26,12.96,2.92,3.15,0x456671);
    roof(m,30.49,13.17,3.15,2.14,6.31,0xdcdbc9,tiles,0x838478);
    for(let i=0;i<4;i++){
      // On the exposed end, one doorway and four closely spaced windows
      // set the pitch. The train obscures the rest of this facade.
      const end=i%2===1,w=end?11.9:29.21,n=end?4:i===0?14:11;
      const x=i===1?-14.62:i===3?14.62:0;
      const z=i===0?5.96:i===2?-5.96:0;
      m.frame(x,z,i*PI/2,()=>{
        for(let j=0;j<n;j++){
          const u=(j+.5-n/2)*w/n;
          if(!end&&j===(i?4:1)){
            pairDoor(m,u,.052,i===0?1.09:1.51,.117,2.33,i===0);
            if(m.near){
              m.box(u,.39,2.03,.91,2.62,2.75,teal);
              soffit(m,u,.38,2.05,.93,2.62,2.77);
            }
          }else window(m,u,.062,i===0?.91:1.17,1.21,i===0?1.06:1.15,j===5);
        }
        if(m.near){
          for(const s of [-1,1]){
            m.box(s*(w*.5-.44),.09,.102,.12,.32,3.09,teal);
            m.box(s*(w*.5-.44),.14,.22,.18,2.64,3.02,pier);
          }
          wall(m,0,.035,w,.04,.44,0x626860);
        }
      });
    }
  });
}
function smallBlock(m,x,z,a,w,d,west) {
  const floors=west?3:2,step=west?3.17:3.83,h=step*floors+.39;
  const c=west?0xf3dfb8:0xb9d8c5,trim=west?0x936b46:0x476e69;
  m.frame(x,z,a,()=>{
    m.box(0,0,w,d,-.5,h,c);
    m.rect(0,0,w+.3,d+.27,h+.64);
    for(let i=0;i<4;i++){
      const end=i%2,b=end?d:w,n=end?3:5;
      const x=i===1?-w/2:i===3?w/2:0;
      const z=i===0?d/2:i===2?-d/2:0;
      m.frame(x,z,i*PI/2,()=>{
        for(let j=0;j<n;j++){
          const u=(j+.5-n*.5)*b/n;
          if(i===0&&j===2){
            pairDoor(m,0,.087,2.01,.122,2.53,true);
            m.box(0,.47,2.82,1.02,2.78,2.91,trim);
            soffit(m,0,.46,2.85,1.04,2.78,2.93);
          }else if(i===0&&(j===1||j===4)){
            wall(m,u,.063,c===0xf3dfb8?2.46:2.58,.38,2.66,white,j===4?blind:sash[0]);
            if(m.near)m.box(u,.086,2.63,.23,.19,.39,stone);
          }else window(m,u,.076,1.62,1,1.51,i+j===1);
          for(let r=1;r<floors;r++){
            const y=step*r+.98;
            window(m,u,.086,1.6,y,west?1.53:1.79,(j+r+i)%6===1);
          }
          if(m.near&&i===0) {
            m.box(u,.1,2.14,.22,2.71,2.83,plaster);
          }
        }
        if(m.near){
          for(let k=1;k<floors;k++)m.box(0,.015,b+.14,.2,step*k+.16,step*k+.265,cap);
          course(m,0,.04,b,.06,.43,0x897666,plinth);
          for(const q of [-1,1])wall(m,q*(b*.5-.21),.051,.29,.43,h,0xd7d6c9);
        }
      });
    }
    m.box(0,0,w+.75,d+.81,h-.14,h+.12,trim);
    roof(m,w+.86,d+.88,h+.12,west?1.31:1.39,3.41,west?0x979589:0xa5aba4,tiles,dark);
    if(m.near){
      m.box(w*.25,-1.3,.64,.75,h+.6,h+1.57,pier);
      m.box(w*.25,-1.3,.76,.89,h+1.54,h+1.69,iron);
    }
  });
}
// Rows of pale walk-ups with the recessed balconies and darkly painted
// plinths seen in the local street photograph. Each block follows its
// own measured bearing. Small passages between blocks stay clear.
function attic(m,w,d,h,seed) {
  m.box(0,0,w+.54,d+.65,h-.16,h+.08,0x72756a);
  const ridge=h+.08+(seed?1.31:1.47);
  roof(m,w+.64,d+.8,h+.08,ridge-h-.08,3.62,seed===1?0xb0a694:0x99948c,tiles,0x746c65);
  if(!m.near)return;
  const n=round(w/7.25);
  for(let i=0;i<n;i++){
    const x=w*((i+.5)/n-.5);
    m.box(x,-1.44,.76,.59,h+.56,ridge-.02,pier);
    m.box(x,-1.44,.88,.68,ridge-.05,ridge+.035,dark);
  }
}
function recess(m,x,w,y,h,j,c) {
  const rail=0xd8dcce;
  wall(m,x,-.704,w,y,y+h,c,bays(j%2,2,2));
  for(const s of [-1,1]){
    const u=x+s*w/2;
    m.face([u,y,0],[u,y,-.71],[u,y+h,-.71],[u,y+h,0],0x93725e);
  }
  const a=x-w/2,b=x+w/2;
  m.face([a,y+h,0],[b,y+h,0],[b,y+h,-.71],[a,y+h,-.71],0x94816f);
  m.box(x,-.31,w,.81,y,y+.115,tint(c,.91));
  m.box(x,.01,w,.166,y+.11,y+.897,tint(c,.91));
  m.box(x,.04,w+.061,.232,y+.88,y+.985,rail);
  if(j%5===2){
    m.box(x-.25,-.14,.66,.22,y+.981,y+1.155,0x9e6249);
    for(const u of [-.45,-.23,-.1]){
      m.foliage(()=>crown(m,x+u,-.16,.153,y+1.14,.23,u+j,0x68834f,5));
    }
  }
}
function flatBays(m,x,w,n,y,h,seed,c) {
  // At most four columns per UV patch. Every wall retains the same
  // sill and header heights at the detail switch.
  for(let i=0;i<n;i+=4){
    const cols=min(n-i,4),l=x+w*((i+cols*.5)/n-.5);
    wall(m,l,.047,w*cols/n,y,y+h,c,bays(0,seed%2,cols));
  }
}
function walkup(m,x,z,a,w,d,seed){
  m.frame(x,z,a,()=>{
    const floors=seed?3:4,n=seed===1?14:17,h=[12.055,9.57,9.91][seed];
    const c=[0xf6efe3,0xcbe0d3,0xf4e3d6][seed];
    const band=[0xa57764,0x739695,0x9f8572][seed];
    const ground=3.36,step=(h-ground)/(floors-1),bay=w/n;
    m.box(0,-.397,w,d-.794,-.59,h,c);
    m.rect(0,0,w+.11,d+.45,h+.34);
    m.frame(0,d*.5,0,()=>{
      wall(m,0,-.01,w,-.4,0.39,0x856c5a);
      for(let j=0;j<n;j++){
        const u=(j+.5-n*.5)*bay,entry=j===2||j===n-4;
        const t=j+seed;
        if(entry) {
          wall(m,u,-.045,bay,.02,ground,c,bays(2,3));
          if(m.near){
            m.box(u,.414,bay+.12,1.08,2.87,3.02,band);
            soffit(m,u,.414,bay+.12,1.08,2.87,3.04);
            m.box(u,.052,2.11,.24,.122,.19,pier);
            for(const s of [-1,1])m.box(u+s*1.18,.013,.11,.117,.165,2.87,pier);
          }
        }else{
          wall(m,u,.016,bay,.38,ground,tint(c,.945),t%6?bays(t%2,0):bays(3,3));
        }
      }
      for(let r=1;r<floors;r++) {
        const y=ground+(r-1)*step;
        if(!m.near){
          flatBays(m,0,w,n,y,step,r+seed,c);
          continue;
        }
        for(let j=0;j<n;j++){
          const u=(j+.5-n*.5)*bay;
          if(j===1||j===6||j===n-4){
            recess(m,u+bay/2,bay*2,y,step,j*2+r,c);
            j++;continue;
          }
          wall(m,u,.008,bay,y,y+step,c,bays((j+seed)%4,r%2));
          if((j+seed)%3===1)m.box(u,.041,bay*.63,.16,y+step*.224,y+step*.26,cap);
        }
      }
      if(m.near){
        m.box(0,.034,w+.11,.22,ground-.156,ground+.049,cap);
        for(const x of [-w/2+.36,w/2-.37]){
          m.box(x,.129,.093,.11,.43,h-.1,iron);
          m.box(x,.15,.18,.21,h-.72,h-.37,teal);
        }
      }
    });
    m.frame(0,-d/2,PI,()=>{
      flatBays(m,0,w,n,.23,ground-.23,seed,c);
      for(let r=1;r<floors;r++)flatBays(m,0,w,n,ground+(r-1)*step,step,r+seed,c);
      if(m.near)for(let j=0;j<2;j++) {
        const u=(j-.5)*w*.55;
        m.box(u,.11,2.4,.33,.12,2.83,band);
        wall(m,u,.315,1.76,.13,2.48,white,door[0]);
        m.box(u,.28,2.53,.57,2.76,2.96,stone);
        m.rect(u,.209,2.54,.62,2.96);
      }
    });
    for(const i of [-1,1]){
      m.frame(i*w/2,0,-i*PI/2,()=>{
        wall(m,0,.004,d,-.16,.36,band);
        flatBays(m,0,d,3,.36,ground-.36,seed,c);
        for(let j=1;j<floors;j++)flatBays(m,0,d,3,ground+(j-1)*step,step,seed+j,c);
        if(m.near)for(const q of [-1,1]){
          wall(m,q*(d*.5-.31),.095,.37,.32,h,0xe6e7dd);
        }
      });
    }
    attic(m,w,d,h,seed);
  });
}
function neighbourhood(m){
  // Two separate side buildings border the station pavement. The south
  // one is inset by 4.25 m to clear the simulated carriageway and its kerb.
  smallBlock(m,-73.55,20.79,-.073,13.53,8.05,true);
  smallBlock(m,49.94,20.65,-.006,14.77,10.85,false);
  walkup(m,-67.84,67.49,PI-.014,47.1,9.29,0);
  walkup(m,-34.48,88.16,-PI/2-.085,38.46,11.03,1);
  walkup(m,67.83,88.98,PI/2-.098,48.01,9.18,2);
}

// Rounded, closely trimmed trees follow the city street photograph.
// Slender poplars at the side have a distinct silhouette in both seasons.
function crown(m,x,z,r,y,h,seed,c,n) {
  const peak=[x+r*.13,y+h,z+r*.08],low=[x,y,z];
  const node=(i,t)=>{
    const k=i%n,a=TAU*k/n+seed*1.366;
    const d=r*(t?.746:1)*(.92+.121*cos(2.38*k+seed));
    return [x+d*cos(a)+t*r*.11,y+h*((t?.731:.302)+.064*sin(4*k+seed)),z+d*sin(a)];
  };
  for(let j=0;j<n;j++){
    const a=node(j,0),b=node(j+1,0);
    m.tri(a,b,low,tint(c,.71));
    if(!m.near){m.tri(b,a,peak,c);continue;}
    const u=node(j,1),v=node(j+1,1);
    m.face(a,b,v,u,tint(c,.94+.106*sin(1.45*j+seed)));
    m.tri(v,u,peak,tint(c,1.09));
  }
}
function shadeTree(m,x,z,seed,poplar=false) {
  const y=poplar?4.8+sin(seed)*.29:3.75+.31*sin(seed*4);
  const h=poplar?11.08+1.31*sin(seed*2):6.34+.57*cos(seed*1.04);
  const r=poplar?1.43+.16*cos(seed):1.74+.22*sin(seed*4.27);
  const wood=seed%2?0x635950:0x66564b;
  m.beam([x,.04,z],[x,y+.38,z],poplar?.275:.206,wood);
  m.rect(x,z,.32,.32,y+.39);
  // Keep the camera below the low trimmed crowns when looking upward.
  m.rect(x,z,r*2.38,r*2.38,h,y-1.08);
  m.rect(x,z,r*1.071,r*1.071,h,y-.88);
  const c=[0x658045,0x6d834d,0x5c7340,0x758c4e,0x637749][seed%5];
  if(m.near){
    for(let j=0;j<4;j++){
      const a=seed+j*PI*.5;
      const l=[x,y-.17-j*.078,z];
      const q=[x+r*.39*cos(a),y+(poplar?1.17:.49),z+r*.39*sin(a)];
      const t=[x+r*.65*cos(a+.33),y+(poplar?2.54:1.19),z+r*.65*sin(a+.33)];
      const u=[x+r*.52*cos(a-.57),y+(poplar?3.21:.98),z+r*.52*sin(a-.57)];
      m.beam(l,q,.104,wood,3);m.beam(q,t,.073,wood,3);m.beam(q,u,.052,wood,3);
    }
  }
  m.foliage(()=>{
    crown(m,x,z,r*(m.near?1:1.19),y-.42,h-y+.42,seed,c,m.near?8:5);
    if(!m.near)return;
    for(let j=0;j<3;j++){
      const a=seed+j*TAU/3;
      crown(m,x+r*.651*cos(a),z+r*.651*sin(a),r*.529,y-.23,(h-y)*(.72+j*.068),seed+j,tint(c,.89+.09*j),5);
    }
  });
}
function flowerBed(m,x,z,w,d,seed,slim=false) {
  m.box(x,z,w,d,-.43,.64,stone,0,1,1,cap);
  m.turf(()=>top(m,x,z,w-.35,d-.35,.668,seed%3?0x8b914d:0x77934d));
  m.rect(x,z,w,d,slim?1.59:1.13);
  const n=round(max(w,d)/(slim?3.65:6.48));
  for(let i=0;i<n;i++){
    const k=(i+.5)/n-.5;
    const u=x+(w>d?w*k:0),v=z+(w>d?0:d*k);
    if(slim)crown(m,u,v,.86,.66,.94,seed+i,0x657942,m.near?6:4);
    else shadeTree(m,u,v,i+seed,seed%2===1);
  }
  if(!m.near)return;
  const a=w>d?w:d;
  for(const side of [-1,1]) {
    if(w>d)course(m,x,z+side*(d*.5+.026),w,.11,.594,white,plinth,4.7);
    else m.frame(x+side*(w*.5+.026),z,PI/2,()=>course(m,0,0,d,.11,.594,white,plinth,4.7));
  }
  for(let i=0;i<round(a/2.17);i++){
    const t=(i+.5)/round(a/2.17)-.5;
    const u=x+(w>d?w*t:.66*cos(seed+i)),v=z+(w>d?.66*sin(seed-i):d*t);
    m.foliage(()=>crown(m,u,v,.511,.668,.491+.08*cos(i),i,seed%2?0x878e42:0x757f3f,5));
  }
}
function bench(m,x,z,angle=0){
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    for(const i of [-1,1]){
      m.box(.841*i,0,.19,.49,.113,.497,granite);
      m.beam([.85*i,.44,-.19],[.85*i,1.11,-.28],.084,dark);
    }
    for(let j=0;j<3;j++)m.box(0,-.149+j*.179,2.16,.145,.488,.569,0x956647);
    m.box(0,-.231,2.16,.095,.784,1.028,0x875e42);
    m.rect(0,0,2.14,.56,1.08);
  });
}
function light(m,x,z,angle) {
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    m.disc(0,0,.157,.07,.91,0x677376,6);
    m.beam([0,.9,0],[0,7.18,0],.118,0xabb6ad);
    m.rect(0,0,.32,.32,7.33);
    m.beam([0,6.94,0],[0,7.74,1.02],.127,0xc2c9c1);
    m.beam([0,7.74,1.02],[0,7.83,1.95],.117,0xbbc2b5);
    m.beam([0,6.51,0],[0,7.65,.98],.062,teal);
    m.box(0,2.11,.42,.93,7.62,7.87,dark);
    top(m,0,2.11,.34,.81,7.589,white,bulb);
    wall(m,0,2.59,.34,7.585,7.673,white,bulb);
    m.box(0,-.36,.115,.75,4.74,4.84,0xb4b9ac);
    m.ring(0,-.69,.227,.227,4.52,.112,.112,4.78,teal,6);
    top(m,0,-.69,.307,.307,4.488,white,bulb);
  });
}
// A few parked city bicycles echo the platform scene. A rack or a
// flowerbed keeps the wheel tips away from the pedestrian route.
function cycle(m,x,z,angle,c,base=.12) {
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    const y=base+.348;
    for(const u of [-.53,.53]){
      const point=(j,r)=>[u+cos(TAU*j/12)*r,y+r*sin(TAU*j/12),0];
      for(let i=0;i<12;i++){
        const A=point(i,.35),B=point(i+1,.35);
        m.face(A,B,point(i+1,.307),point(i,.307),iron);
        m.face([A[0],A[1],-.025],[A[0],A[1],.025],[B[0],B[1],.025],[B[0],B[1],-.025],0x2c3330);
        if(i%4===1)m.beam([u,y,0],point(i,.307),.023,stone,3);
      }
    }
    const bar=(a,b,d,f,w=.049)=>m.beam([a,y+b,0],[d,y+f,0],w,c);
    bar(-.53,0,-.092,-.048);bar(-.53,0,-.21,.426);
    bar(-.09,-.052,-.22,.554,.055);bar(-.088,-.042,.414,.374,.054);
    bar(-.189,.368,.41,.446);bar(.53,0,.347,.62,.055);
    m.beam([.35,y+.617,-.248],[.35,y+.617,.248],.047,dark);
    m.box(-.212,0,.244,.157,y+.487,y+.55,0x403632);
    m.beam([-.1,y-.041,0],[-.216,base,.239],.046,iron,3);
    m.box(-.581,0,.452,.146,y+.374,y+.423,dark);
    m.rect(0,0,1.69,.474,y+.679);
  });
}
function forecourt(m) {
  // The main through road runs across the front at z about 36.7. The
  // sidewalk follows its right bend. Neither branch is masked or moved.
  pavement(m,0,17.66,79.2,22.68);
  pavement(m,-64.08,21.45,48.96,15.1,0xe9dfcd);
  pavement(m,56.81,20.33,34.42,16.34,0xeae4d7);
  pavement(m,17.5,-13.03,113.16,13.52,0xd7d2cc,.16);
  for(const j of [-1,1])pavement(m,35.16*j,.025,8.88,12.6,0xdad3ca,.13);
  pavement(m,55.82,7.59,32.36,9.14,0xdfd5c8);
  flowerBed(m,-48.61,19.03,22.55,5.16,3);
  flowerBed(m,-29.52,13.2,10.74,2.88,2,true);
  flowerBed(m,28.81,13.4,10.42,2.86,6,true);
  for(const x of [-86.18,-35.12,36.29,66.72]){
    shadeTree(m,x,x>60?19.01:13.98,x<0?7:3,x===-86.18);
  }
  if(!m.near)return;
  for(const j of [-1,1]){
    top(m,0,20.3+j*4.48,78.94,.19,.14,0xc6bba4);
    top(m,8.52*j,11.27,.146,9.51,.143,0xb2a78e);
    for(let i=1;i<=3;i++)top(m,(8.49+i*7.49)*j,20.31,.12,8.87,.141,0xab9f87);
    for(const x of [10.18,18.25]){
      bench(m,j*x,9.12);
    }
  }
  for(const x of [-83.54,-54.62,-27.26,24.46,40.32,65.92]){
    light(m,x,x>39?26.71:27.11,0);
  }
  for(const x of [-49.42,-40.21])bench(m,x,22.53);
  for(const x of [51.24,65.4])bench(m,x,5.33);
  for(const x of [-23.1,23.1])bench(m,x,-8.06,PI);
  for(const z of [-17.8,-16.4])top(m,17.5,z,113,.173,.182,0xb8af99);
  for(let i=0;i<17;i++)top(m,-35+i*6.59,-13,.074,12.88,.188,0xaea494);
  for(let i=0;i<4;i++){
    cycle(m,61.36+i*1.22,-13.83,1.13,[0x375448,0x605446,0x507378,0x474442][i],.16);
  }
  for(const x of [60.86,65.67])m.beam([x,.16,-13.17],[x,.946,-13.17],.063,dark);
  m.beam([60.84,.924,-13.17],[65.7,.924,-13.17],.066,dark);
  for(let i=0;i<2;i++)cycle(m,-32.24+i*1.32,15.68,1.19,i?teal:iron);
}

function square(m) {
  // Preserve the narrow lane between the ends of the two north blocks
  // and the long walk from each row of apartments to the intersection.
  pavement(m,-43.9,52.2,98.56,15.6,0xe3d8c8);
  pavement(m,-68.04,61.38,47.8,2.76,0xe3d8c8);
  pavement(m,-44.68,67.1,4.04,14.2,0xe4dbca);
  pavement(m,-18.48,63.61,47.92,7.22,0xe2d9c8);
  pavement(m,-9.76,74.63,30.48,14.82,0xe2d9c8);
  pavement(m,-20.72,94.31,10.78,24.54,0xe2d9c8);
  pavement(m,48.75,51.86,50.9,14.02,0xe1d8c4);
  pavement(m,41.94,61.59,35.34,5.44,0xe1d8c4);
  pavement(m,56.32,87.4,7.88,46.18,0xe1d8c4);
  pavement(m,28.81,87.4,7.34,46.18,0xe1d8c4);
  for(const x of [-87.33,-77.86,-68.39,-58.92,-49.45,-39.98,-30.51,-21.04,-4.62,32.12,41.61,51.14,60.61,70.08]){
    const z=x<0?46.14:46.56;
    shadeTree(m,x,z,round(abs(x)*2));
    if(!m.near)continue;
    m.box(x,z,1.29,1.29,.112,.186,pier);
    m.turf(()=>top(m,x,z,1,1,.208,0x767e46));
  }
  flowerBed(m,-32.21,56.13,12.15,2.65,4);
  flowerBed(m,-8.18,71.26,17.13,3.71,7);
  flowerBed(m,-.48,55.84,4.83,4.61,6,true);
  flowerBed(m,40.69,80.85,13.81,31.82,5);
  flowerBed(m,43.2,57.78,16.56,2.84,2,true);
  if(!m.near)return;
  for(const x of [-83.18,-50.83,-24.31,1.03,27.09,55.29]){
    light(m,x,46.83,PI);
  }
  for(const x of [-28.74,-35.66])bench(m,x,54.04,PI);
  for(const x of [36.38,43.45,49.91])bench(m,x,55.64,PI);
  for(const z of [72.81,81.38,94.44])bench(m,33.07,z,PI/2);
  for(const x of [-79.4,-74.81,-58.35])cycle(m,x,60.46,-.67,iron);
  light(m,26.49,73.24,PI/2);
  light(m,28.69,102.38,PI/2);
  top(m,-43.91,45.02,97.9,.19,.14,cap);
  top(m,48.74,45.39,50.81,.19,.14,cap);
  for(let i=0;i<14;i++)top(m,-90.69+i*7.13,52.11,.078,14.22,.154,0xb8ad98);
}
export function sunchon(m) {
  forecourt(m);
  square(m);
  range(m);
  station(m);
  neighbourhood(m);
}
