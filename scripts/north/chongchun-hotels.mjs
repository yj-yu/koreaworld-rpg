// The two hotel silhouettes and their entrance courts follow the OpenStreetMap
// building parts. The floor divisions, finishes and garden fittings are
// estimates from the exterior photographs listed in NORTH_PHOTOS.md.
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, DEG, cos, sin, hypot, abs, round, max, min, tint } from './model-kit.mjs';
import { youthBase, lowArc, canopy, eastHall, sosanHigh, sosanGround, sosanSkirt,
  sosanPortico, sosanCap } from './chongchun-plans.mjs';

const white=0xffffff,iron=0x41484b,silver=0xbabbb1,stone=0xd7cabb,walk=0xbdbaaf;
const jade=0x93aaa0,mint=0xb5c7bb,olive=0x768373,brick=0xbd7a62,clay=0xa46754;
const shadow=0x42383a,pair=[-1,1];
const point=([x,z],y)=>[x,y,z];
function roof(m,p,y,col,reverse=false){
  const faces=ShapeUtils.triangulateShape(p.map(([x,z])=>new Vector2(x,z)),[]);
  for(const [i,j,k] of faces)m.tri(point(p[i],y),point(p[reverse?j:k],y),point(p[reverse?k:j],y),col);
}
function side(m,a,b,fn){
  const w=hypot(b[0]-a[0],b[1]-a[1]);
  if(w<.01)return;
  m.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]),()=>fn(w));
}
function sides(m,p,fn){
  const clock=ShapeUtils.isClockWise(p.map(([x,z])=>new Vector2(x,z)));
  for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length];
    side(m,clock?a:b,clock?b:a,w=>fn(w,i,a,b));
  }
}
function panel(m,x,z,w,y,t,color,cell=0){
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],color,cell);
}
function volume(m,p,base,top,c,cell=0,block=true,cover=c){
  sides(m,p,w=>{
    if(!cell){panel(m,0,0,w,base,top,c);return;}
    const scale=cell===5?7.5:6.6;
    windowBand(m,0,0,w,base,top,w*8/scale,8*(top-base)/scale,cell,c);
  });
  roof(m,p,top,cover);
  if(base>0)roof(m,p,base,tint(c,.65),true);
  if(block)m.block(p,top,base>0?base:undefined);
}
function windowBand(m,x,z,width,y,t,cols,rows,cell,paint=white){
  const l=x-width/2,r=x+width/2;
  if(cols!==1){
    m.wall([l,y,z],[r,y,z],[l,t,z],[r,t,z],paint,cell,cols,rows);
    return;
  }
  // Vary the curtain and lamp pattern between the thin vertical strips.
  for(let i=0;i<rows;i+=8){
    const n=min(8,rows-i),a=y+(t-y)*i/rows,b=y+(t-y)*(i+n)/rows;
    const u=((round(x/3.52)*3+37+(i/8)*5)&7)/8;
    m.face([l,a,z],[r,a,z],[r,b,z],[l,b,z],paint,cell,[[u,0],[u+.125,0],[u+.125,n/8],[u,n/8]]);
  }
}
function lights(m,x,z,width,y,h,paint,cell){
  m.box(x,z,width,.11,y,y+h,paint);
  const a=x-width/2,b=x+width/2,r=z+.067;
  m.face([a,y,r],[b,y,r],[b,y+h,r],[a,y+h,r],white,cell,[[0,.04],[1,.04],[1,.119],[0,.119]]);
}
function entrySteps(m,w,d,n,step,rise){
  const top=n*rise;
  m.box(0,d/2,w,d,-.62,top,walk);
  m.tread(0,d/2,w,d,top);
  for(let i=0;i<n;i++){
    const z=d+(i+.5)*step,h=top-i*rise;
    m.box(0,z,w,step,-.57,h,i%2?0xbcb1a6:0xcec4b8);
    m.box(0,z+step*.36,w,.092,h-.048,h+.012,stone);
    m.tread(0,z,w,step,h);
  }
  return top;
}
function door(m,x,z,y,w,h){
  const frame=0x8f999b;
  panel(m,x,z,w,y,y+h,white,12);
  for(const side of [-1,0,1])m.box(x+side*w/2,z+.05,.113,.13,y,y+h,frame);
  for(const s of pair){
    m.box(x+s*w*.249,z+.08,w*.49,.052,y+.22,y+.39,frame);
    m.beam([x+s*.161,y+.84,z+.154],[x+s*.161,y+1.52,z+.154],.043,stone,6);
    for(const u of [.861,1.5])m.box(x+s*.161,z+.102,.046,.12,y+u-.024,y+u+.024,silver);
  }
  m.box(x,z+.047,w+.12,.119,y+h-.122,y+h,iron);
  m.box(x,z+.071,w+.1,.1,y+h*.748,y+h*.748+.104,silver);
  m.box(x,z+.043,w-.1,.07,y+.04,y+.12,iron);
}
function conifer(m,x,z,y,h,r){
  m.disc(x,z,.092,y-.22,y+.84,0x6a513e,7);
  for(let j=0;j<3;j++){
    const k=1-j*.183,dy=y+.23+j*h*.174;
    m.ring(x,z,r*k,r*k,dy,.094,.081,y+h*(.74+.13*j),[0x435537,0x466249,0x506b42][j],9);
  }
}
function coping(m,p,y,c){
  sides(m,p,w=>m.box(0,0,w+.039,.174,y,y+.157,c));
}



// Eleven glazed strips face each way. The two diagonal stair cylinders
// rise two metres above the roof, leaving a different last bay on each side.
function youthTower(m){
  const x=-19.49,z=-13.98;
  m.box(x,z,43.12,13.86,11.6,107,jade,0,0,0,0x778883);
  // The walkable roof has the width of the slab. The recessed window
  // wall projects farther on both long faces.
  m.loft(x,z,43.12,13.86,107,11.6);
  for(const s of pair){
    m.frame(x-s*1.495,z+s*6.93,s===1?0:PI,()=>{
      if(!m.near){
        windowBand(m,0,.22,38.72,13,104,11,27,2);
        return;
      }
      m.rect(0,.64,40.31,1.358,107,12.45);
      for(let i=-5;i<=5;i++){
        const a=i*3.52;
        windowBand(m,a,.064,1.789,12.5,104,1,27,1);
        m.box(a,.708,1.766,1.286,104,107.01,mint,3);
        for(let j=1;j<27;j++){
          const h=12.5+91.5*j/27;
          panel(m,a,.156,1.809,h-.078,h+.085,0x534d4d);
          m.face([a-.905,h-.078,.161],[a+.905,h-.078,.161],
            [a+.905,h-.078,.037],[a-.905,h-.078,.037],0x3d3837);
        }
      }
      for(let i=-5;i<=6;i++){
        const a=i*3.52-1.76;
        m.box(a,.661,1.752,1.325,12.45,107,jade,3,3,6);
        m.box(a-.798,1.345,.108,.09,12.45,107,mint);
        m.box(a+.798,1.333,.08,.086,12.45,107,0x6c8a81);
        for(const y of [71,101])for(const k of pair){
          const dx=a+k*.836,h=y===71?74.5:107;
          m.frame(dx,1.55,-k*.64,()=>{
            m.box(0,.04,.32,1.126,y,h,mint,3);
            m.box(0,.573,.363,.116,y-.064,h,0x889d91);
          });
        }
        m.disc(a,.567,.068,107,107.63,silver,6);
      }
    });
  }
  for(const s of pair){
    const cx=x+s*21.316,cz=z+s*8.596;
    m.disc(cx,cz,4.425,11.9,109,0x97b1a4,m.near?42:14);
    if(!m.near)continue;
    const hull=Array.from({length:16},(_,i)=>[cx+4.425*cos(i*PI/8),cz+4.425*sin(i*PI/8)]);
    m.block(hull,109,11.9);
    m.loft(cx,cz,6.18,6.18,109,108.71);
    m.disc(cx,cz,4.444,108.62,109,0xb0c5b8,42);
    m.frame(cx,cz,s===1?-.752:PI-.752,()=>{
      windowBand(m,0,4.467,2.974,14.21,104,2,26,1);
      for(const k of pair)m.box(k*1.552,4.18,.261,.84,13,109,jade);
      for(const h of [71,101])m.box(0,4.482,3.18,.134,h,h+2.94,jade);
    });
  }
  if(m.near){
    for(const k of pair)m.box(x,z+k*6.278,42.03,.241,106.93,107.47,mint);
    for(let i=0;i<6;i++){
      m.box(x+5.6*(i-2.5),z,2.8,3.42,107,107.431,silver);
      m.disc(x+5.6*(i-2.5),z,.865,107.4,107.49,iron,10);
    }
  }
}

// The street photograph from 2015 supplies the mast, parapet sign and
// windows above the canopy. Both faces of the fabric follow the same folds.
function youthHeader(m){
  for(let i=-2;i<=2;i++){
    const x=i*3.56;
    panel(m,x,.103,3.19,7.52,10.39,white,4);
    m.box(x,.135,3.32,.36,7.424,7.567,olive);
    m.box(x-1.763,.066,.31,.298,7.211,10.45,0x819789,3);
  }
  m.box(.26,.148,11.294,.21,10.788,13.122,0xbebbb4);
  m.face([-5.317,10.876,.3],[5.833,10.876,.3],[5.833,13.041,.3],[-5.317,13.041,.3],white,15,
    [[0,.204],[1,.204],[1,.529],[0,.529]]);
  for(const x of [-4.03,-1.24,1.55,4.34])m.box(x,.134,.091,.136,10.48,10.84,iron);
  const pole=1.117;
  m.disc(pole,-1.18,.058,13,18.68,silver,8);
  m.disc(pole,-1.18,.11,18.68,18.822,0xb39557,8);
  const at=(u,v)=>[pole+3.23*u,18.616-v*1.648-u*.36-.13*sin(u*5.61),-1.18+.23*sin(9*u+.621*v)];
  for(let j=0;j<14;j++){
    const a=j/14,b=(j+1)/14;
    m.face(at(a,1),at(b,1),at(b,0),at(a,0),j%4?white:0xe1e5e1,15,
      [[a,.564],[b,.564],[b,.994],[a,.994]]);
  }
}
// The splayed porch sits over a flight of pale stone steps. The pair
// of piers is set in from the eave and slightly off-centre, as mapped.
function youthDoor(m){
  volume(m,canopy,4.5,7,0xc3cbcb,0);
  side(m,canopy[6],canopy[5],w=>{
    m.box(0,.058,w+.082,.186,4.46,5.038,0x487353);
    panel(m,0,.1,w,5.04,7.029,white,8);
  });
  if(!m.near)return;
  sides(m,canopy,w=>{
    m.box(0,.029,w+.037,.13,4.45,4.99,0x4e704f);
    m.box(0,.074,w+.036,.09,6.95,7.068,silver);
  });
  m.frame(-14.365,26.685,46.81*DEG,()=>{
    youthHeader(m);
    const h=entrySteps(m,10.28,8.28,6,.343,.155);
    m.box(0,.131,18.29,.36,-.59,4.54,0xdcdacd,13,3.15,2.75);
    m.box(0,.36,7.94,.33,h,4.51,0x9f9b90,13,3,3);
    for(let k=-1;k<=1;k++)door(m,k*2.26,.65,h,2.199,3.13);
    m.box(0,.581,6.922,.183,4.084,4.49,iron);
    m.box(0,2.66,6.872,1.316,h,h+.041,0x706758);
    m.box(0,3.176,6.711,.083,h+.035,h+.058,0xab9377);
    for(const x of [-6.65,-5.9,5.9,6.65]){
      m.box(x,.36,.21,.174,2.83,3.71,iron);
      m.disc(x,.54,.126,2.91,3.63,0xdfd4b5,8);
      panel(m,x,.687,.17,2.93,3.61,white,11);
      for(const y of [2.81,3.66])m.disc(x,.54,.152,y,y+.092,iron,8);
    }
    for(const x of [-5.67,6.2]){
      const s=Math.sign(x);
      m.box(x,7.22,1.25,2.1,-.54,8,0x91897f,13,2,2.5);
      m.box(x,7.22,1.39,2.22,.14,.99,0x7b766a);
      m.box(x,7.22,1.41,2.28,.97,1.074,stone);
      m.rect(x,7.22,1.39,2.18,8);
      for(let j=-1;j<=1;j++)m.box(x+j*.395,8.31,.287,.203,1.07,7.95,j?0xaea59c:0x938e82,13,1.2,2.35);
      m.box(x,8.08,1.31,.61,7.919,8.087,stone);
      const f=x+s*.338;
      m.box(f,9.28,1.983,1.99,-.63,.87,0xaa9e8a,13,3.2,2);
      m.box(f,9.28,2.034,2.04,.853,.963,stone);
      m.box(f,9.28,1.792,1.81,.928,1.01,0x615544);
      m.rect(f,9.28,1.992,2,.99);
      for(let i=0;i<3;i++)conifer(m,f+cos(i*TAU/3)*.48,9.32+.45*sin(i*TAU/3),.97,1.1+.135*i,.588);
      conifer(m,x+s*1.74,6.07,0,3.36,.84);
      m.rect(x+s*1.74,6.07,.496,.496,3.36);
    }
    // A recessed coffer, translucent lamp strips and a row of downlights.
    m.box(0,4.62,5.22,2.612,4.388,4.52,0x565f5e);
    for(const s of pair){
      m.box(0,4.62+s*1.148,4.87,.12,4.337,4.403,white,11);
      for(let k=0;k<5;k++)m.box(s*4.12,1.2+k*1.91,.39,.39,4.375,4.54,white,15);
    }
  });
}
function drum(m,x,z,r,h,y=-6){
  const n=m.near?32:14;
  m.disc(x,z,r,y,h,jade,n);
  m.block(Array.from({length:n},(_,i)=>[x+r*cos(i*TAU/n),z+r*sin(i*TAU/n)]),h);
  if(!m.near)return;
  for(const [a,b] of [[1.2,4.4],[6,8.7],[h-3.83,h-.831]]){
    m.ring(x,z,r+.072,r+.072,a,r+.072,r+.072,b,white,n,null,0,4,8);
    m.disc(x,z,r+.224,a-.163,a+.073,olive,n);
  }
  for(let j=0;j<n;j++){
    const a=j*TAU/n;
    m.frame(x+r*cos(a),z+r*sin(a),a-PI*.5,()=>{
      m.box(0,.073,.28,.39,0,h,jade);
    });
  }
  m.disc(x,z,r+.216,h-.48,h+.02,mint,n);
}
function youthPodium(m){
  volume(m,youthBase,-8,13,jade,m.near?3:0,true,0x899b90);
  volume(m,eastHall,-6,14,mint,m.near?3:0);
  volume(m,lowArc,-7,15,jade,m.near?3:0);
  drum(m,13.23,38.52,7.55,14);
  drum(m,-4.52,17.27,11.96,15);
  m.ring(-4.52,17.27,12.078,12.078,15,.33,.33,18,olive,m.near?32:14);
  m.box(-48.51,1.65,10.75,10,3.5,13.2,jade,3);
  m.rect(-48.51,1.65,10.75,10,13.2,3.5);
  if(!m.near)return;
  for(const x of [-52.99,-44.1]){
    m.box(x,5.39,1.44,1.69,-3,4.3,0xaab8a1,13,1,1);
    m.rect(x,5.39,1.44,1.69,4.3);
  }
  door(m,-48.47,-3.122,.1,3.73,3.255);
  for(const p of [youthBase,eastHall,lowArc]){
    const h=p===youthBase?13:p===eastHall?14:15;
    coping(m,p,h,mint);
    sides(m,p,(w,i)=>{
      if(w<2.23||p===youthBase&&[30,31].includes(i))return;
      const n=max(1,round(w/2.492));
      const fins=w>12;
      for(const [a,b] of [[.7,4.43],[5.47,8.26],[9.32,h-.635]]){
        for(let j=0;j<n;j++){
          const x=w*((j+.5)/n-.5);
          panel(m,x,.078,w/n-.17,a,b,white,4);
        }
        m.box(0,.123,w+.04,.224,a-.163,a+.018,olive);
      }
      for(let j=0;j<=n;j++){
        const x=w*(j/n-.5);
        m.box(x,.163,fins?.564:.3,fins?.966:.542,-1.51,h+.36,jade,3,2.2,2.02);
        if(fins){
          m.box(x,.672,.273,.224,-1.51,h+.34,0x7a9486,3,2,1.55);
          m.frame(x,.84,.52,()=>m.box(0,0,.253,.682,8.54,h+.653,mint));
        }
      }
    });
  }
  for(const s of pair)m.box(26+s*6.87,24.68,5.27,8.24,13,13.98,olive);
}
export function chongnyonHotel(m){
  youthPodium(m);
  youthTower(m);
  youthDoor(m);
  if(m.near)youthBeds(m);
}

// The three wings use 7, 6 and 6 bays. The rounded crowns have three
// bands of deeply shaded windows over the straight balcony fronts.
function crown(m,x,r){
  const n=10,base=81,top=97.5;
  const pt=(i,h,d=r)=>[x+sin(i*PI/n)*d,h,.052+cos(i*PI/n)*d];
  for(let i=-n/2;i<n/2;i++){
    m.face(pt(i,base),pt(i+1,base),pt(i+1,top),pt(i,top),brick,5);
    m.tri([x,top,.052],pt(i,top),pt(i+1,top),clay);
    m.tri([x,base,.052],pt(i+1,base),pt(i,base),shadow);
  }
  for(let j=0;j<3;j++){
    const y=82.19+3.02*j;
    for(let i=-2;i<2;i++){
      m.face(pt(i,y,r+.055),pt(i+1,y,r+.055),pt(i+1,y+1.71,r+.055),pt(i,y+1.71,r+.055),white,12);
      for(const h of [y-.09,y+1.72]){
        m.face(pt(i,h,r+.086),pt(i+1,h,r+.086),pt(i+1,h+.085,r+.086),pt(i,h+.085,r+.086),clay);
      }
    }
  }
}
function balconies(m,n){
  const pitch=3.743;
  windowBand(m,0,.074,n*pitch,13,81,n,21,m.near?6:7);
  if(!m.near){
    windowBand(m,0,.077,n*pitch,81,91,n,3,7);
    return;
  }
  m.rect(0,.82,n*pitch+.26,1.645,97.5,13);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*pitch;
    crown(m,x,1.699);
    for(let j=0;j<21;j++){
      const y=13+j*68/21;
      // Both ends sit in the adjacent vertical partitions.
      // Close the visible faces only, keeping the slots between floors.
      const w=pitch-.247,l=x-w/2,r=x+w/2;
      const flat=(z,d,h,c)=>m.face([l,h,z],[r,h,z],[r,h,d],[l,h,d],c);
      panel(m,x,1.5,w,y,y+.164,clay);
      flat(0,1.5,y,0x744d46);
      flat(1.5,0,y+.164,0x866758);
      panel(m,x,1.544,w,y+.151,y+1.244,brick,5);
      panel(m,x,1.348,w,y+.151,y+1.244,clay);
      panel(m,x,1.583,w,y+1.196,y+1.298,0xd6977b);
      flat(1.583,1.33,y+1.298,0xe3ac90);
    }
  }
  for(let j=0;j<=n;j++){
    const x=(j-n*.5)*pitch;
    m.box(x,.824,.291,1.701,12.7,97.783,brick,5,1,4.2);
    m.box(x,1.713,.171,.212,12.92,97.922,0xd5957b);
    m.disc(x,1.213,.051,97.662,98.61,iron,6);
  }
}
function sosanTower(m){
  volume(m,sosanHigh,-6,97,brick,m.near?5:0,true,0x96685d);
  volume(m,sosanCap,96.8,103,clay,m.near?5:0,false);
  if(m.near){
    // The collision index accepts four-sided landing areas. Split
    // each flat hexagon along its long diagonal, leaving the bays out.
    const deck=(p,y,low)=>{
      for(const k of [0,3]){
        (m.lofts??=[]).push(m.obstacles.length);
        m.block([0,1,2,3].map(i=>p[(k+i)%6]),y,low);
      }
    };
    deck([0,1,10,11,20,21].map(i=>sosanHigh[i]),97,96.64);
    deck(sosanCap,103,96.8);
  }
  for(const [a,b,n] of [[1,0,7],[11,10,6],[21,20,6]]){
    side(m,sosanHigh[a],sosanHigh[b],()=>balconies(m,n));
  }
  for(const [i,j] of [[6,5],[16,15],[26,25]]){
    side(m,sosanHigh[i],sosanHigh[j],w=>{
      windowBand(m,0,.084,w,6,84,1,24,1);
      if(!m.near)return;
      for(const s of pair){
        m.box(s*(w/2+.417),.76,.846,1.747,84,96.99,brick,5);
        m.box(s*(w/2+.17),.13,.28,.379,8,84,clay,5);
      }
      for(let i=0;i<3;i++){
        m.box(0,.9,w+.17,1.714,84+i*4.34,84.45+i*4.34,brick,5);
        panel(m,0,.09,w,84.42+i*4.34,88.24+i*4.34,white,12);
      }
    });
  }
  if(!m.near)return;
  coping(m,sosanHigh,97,0xb07566);
  for(let j=0;j<3;j++)m.frame(-9.4,5.1,TAU*j/3,()=>{
    m.box(0,-9.03,5.01,2.9,97,98.54,0x897974);
    for(const s of pair){
      m.disc(s*1.19,-9.03,1.028,98.51,98.74,iron,12);
      m.box(s*1.19,-9.03,.123,1.85,98.74,98.79,silver);
    }
    m.box(0,-4.02,3.12,.68,102.78,103.23,0xc6a187);
  });
}

function sosanDoor(m){
  volume(m,sosanPortico,5,13,brick,m.near?5:0,true,clay);
  side(m,sosanPortico[2],sosanPortico[1],w=>{
    panel(m,0,.067,w+.08,5.27,12.971,white,9);
  });
  if(!m.near)return;
  sides(m,sosanPortico,w=>{
    m.box(0,0,w+.068,.343,4.698,5.304,0x665343);
    lights(m,0,.178,w+.059,4.719,.284,0xd4b879,15);
    m.box(0,.036,w+.104,.11,12.86,13.132,clay);
  });
  m.frame(-8.83,-33.42,-173*DEG,()=>{
    const h=entrySteps(m,10.83,.67,4,.32,.16);
    m.box(0,.09,17,.178,-.46,5.11,0x54483f,13,3,2.34);
    for(let j=-3;j<=3;j++){
      const x=2.026*j;
      panel(m,x,.232,2.01,h,4.678,white,12);
      m.box(x-.97,.312,.115,.128,h,4.694,iron);
    }
    door(m,-2.63,.392,h,2.141,3.12);
    m.box(-.067,.396,6.761,.396,3.782,4.579,iron);
    // Curved metal and glass revolving doorway, flanked by a painted panel.
    const r=1.164;
    m.frame(.38,.26,0,()=>{
      for(let i=-7;i<7;i++){
        const a=i*PI/14,b=(i+1)*PI/14;
        const p=(a,y)=>[r*sin(a),y,r*cos(a)];
        const trim=abs(i+.5)<3.2?silver:0xcbb69d;
        const u=(i+7)/14,v=(i+8)/14;
        m.face(p(a,h),p(b,h),p(b,3.73),p(a,3.73),i%3?white:0xc7dbe4,12,[[u,0],[v,0],[v,1],[u,1]]);
        if(i%3===0)m.beam(p(a,h),p(a,3.73),.083,trim);
        for(const [y,d] of [[h,.119],[1.686,.09],[3.496,.208]]){
          const band=(a,y)=>[(r+.043)*sin(a),y,(r+.043)*cos(a)];
          m.face(band(a,y),band(b,y),band(b,y+d),band(a,y+d),y===1.686?0x803831:trim);
        }
      }
      m.disc(0,0,1.251,3.704,3.891,0xc4bca4,28);
      m.disc(0,0,1.15,h,h+.049,silver,28);
    });
    m.box(3.591,.49,3.532,.18,h,3.556,0xac916a);
    panel(m,3.591,.634,3.366,h+.184,3.483,white,10);
    for(const [x,z,a] of [[-5.06,7.76,-.602],[6.11,7.71,.508]]){
      m.frame(x,z,a,()=>{
        m.box(0,0,1.36,2.86,-.5,5.023,0x706456,13,2,2.84);
        for(const y of [.33,4.487])m.box(0,0,1.455,2.939,y,y+.26,0x50463d);
        m.rect(0,0,1.46,2.93,5.1);
      });
    }
    for(let i=-2;i<=2;i++)for(let j=0;j<4;j++){
      m.box(i*1.9,j*2+2.33,.49,.54,4.879,5.053,0xd1b785,11);
    }
  });
}
function sosanPodium(m){
  volume(m,sosanGround,-7,5,clay,m.near?5:0);
  volume(m,sosanSkirt,5,13,brick,m.near?5:0,true,0x996953);
  if(!m.near)return;
  coping(m,sosanSkirt,13,0xd28a70);
  for(const p of [sosanGround,sosanSkirt]){
    const upper=p===sosanSkirt;
    sides(m,p,(w,i)=>{
      // Skip interior walls common to the podium and guest rooms.
      if(w<1.66||upper&&(i>=45||i===18)||!upper&&(i>1&&i<24||i===49))return;
      const y=upper?7.074:.791,t=upper?10.906:4.539;
      const cols=max(1,round(w/4.687));
      for(let j=0;j<cols;j++){
        const x=w*((j+.5)/cols-.5);
        panel(m,x,.077,w/cols-.06,y,t,white,upper?14:4);
        m.box(x-w/(2*cols),.114,.133,.206,y,t,shadow);
      }
      const r=upper?clay:0x665346;
      m.box(0,.108,w+.082,.276,t-.064,t+.147,r);
      m.box(0,.14,w+.083,.41,y-.28,y+.064,r);
      m.box(0,.112,w+.07,.131,y+(t-y)*.754,y+(t-y)*.754+.153,shadow);
      if(upper)m.box(0,.127,w+.042,.37,4.916,5.307,clay);
    });
  }
  for(const x of [16.3,22.8,29.3])m.box(x,-6.31,4.44,6.32,13,14.28,0x8c7773);
  for(const x of [-45.79,45.41]){
    const z=x<0?-21.76:-7.5;
    m.disc(x,z,5.27,13,13.722,0x89675d,22);
    for(let j=0;j<12;j++){
      const i=TAU*j/12;
      m.beam([x,14.48,z],[x+5.32*cos(i),13.64,z+5.32*sin(i)],.15,0xbba899);
    }
  }
}

// A white pergola follows footway w718188213 across a sloping garden.
// The middle remains open, with wooden seats facing each other in pairs.
function sosanGarden(m){
  if(!m.near)return;
  const concrete=0xe0dfd9,base=x=>-3.79-.046*x;
  const a=2.157,b=1.316;
  const pt=(x,t,r=a)=>[x,base(x)+b+r*sin(t),r*cos(t)];
  const floor=(x,z,h)=>[x,base(x)+h,z];
  function paving(x,w,z,d,h,col){
    m.face(floor(x-w/2,z+d/2,h),floor(x+w/2,z+d/2,h),
      floor(x+w/2,z-d/2,h),floor(x-w/2,z-d/2,h),col);
  }
  function bench(x,z){
    const y=base(x)+.48;
    for(let i=-2;i<=2;i++)m.box(x,z+.119*i,2.53,.088,y-.086,y,i%2?0x794a38:0x694132);
    for(const s of pair){
      const u=x+s*.92;
      m.box(u,z,.11,.468,y-.165,y-.068,iron);
      m.box(u,z,.106,.209,base(u)-.18,y-.126,iron);
      m.box(u,z,.415,.372,base(u)-.09,base(u)+.081,0x888579);
    }
    m.rect(x,z,2.533,.57,y);
  }
  paving(0,36.18,0,2.05,.103,0x968d86);
  for(let i=-15;i<=15;i++){
    paving(i*1.157,1.09,0,1.838,.137,i%2?0xbab5aa:0xb1aca3);
    paving(i*1.157,.831,0,1.342,.166,i%2?0xcac4bc:0xc0bbb1);
  }
  // The three LED colours share a single cell in the emissive map.
  for(let k=-4;k<=4;k++){
    const x=k*4.25;
    const tx=.6875+((k+4)%3)/8;
    const uv=[[tx,.5],[tx,.5],[tx,.5],[tx,.5]];
    const r=a+.17,q=a-.107,u=x-.154,v=x+.154;
    for(let j=0;j<18;j++){
      const t=PI*j/18,f=t+PI/18;
      m.face(pt(u,t,q),pt(u,f,q),pt(u,f,r),pt(u,t,r),concrete);
      m.face(pt(v,t,r),pt(v,f,r),pt(v,f,q),pt(v,t,q),concrete);
      m.face(pt(u,t,q),pt(v,t,q),pt(v,f,q),pt(u,f,q),0xc6c7bf);
      m.face(pt(v,t,r),pt(u,t,r),pt(u,f,r),pt(v,f,r),0xaeaca5);
      for(const [d,l] of [[u-.036,u+.009],[v-.009,v+.036]]){
        m.face(pt(d,t,q-.057),pt(l,t,q-.057),pt(l,f,q-.057),pt(d,f,q-.057),white,11,uv);
      }
      for(const dx of [u-.036,v+.036]){
        m.face(pt(dx,t,q-.033),pt(dx,f,q-.033),pt(dx,f,q+.012),pt(dx,t,q+.012),white,11,uv);
      }
    }
    for(const s of pair){
      const h=base(x);
      m.box(x,s*(a+.032),.308,.28,h-.06,h+b+.03,concrete);
      m.box(x,s*(a+.032),.398,.446,h-.39,h+.667,0xc9c7c1);
      m.box(x,s*(a+.032),.438,.491,h+.641,h+.729,concrete);
      m.rect(x,s*(a+.032),.4,.462,h+b);
      if(k<4)bench(x+2.118,s*1.593);
    }
  }
  for(const s of pair){
    for(const h of [.622,1.218])m.beam(floor(-17,s*a,h),floor(17,s*a,h),.053,silver);
  }
  for(let j=1;j<=11;j++)m.beam(pt(-17,PI*j/12),pt(17,PI*j/12),.051,olive);
  let rand=727;
  const rnd=()=>((rand=(Math.imul(rand,1664525)+1013904223)>>>0)/4294967296);
  for(let j=-4;j<=4;j++){
    const x=j*4.25;
    for(const s of pair){
      if(j===4&&s===1||j===-4&&s===-1)continue;
      const rear=s===1?0:PI;
      let last=floor(x+.324,s*(a+.236),-.17);
      const extent=6+3*rnd();
      for(let i=0;i<extent;i++){
        const t=rear+s*(i*.228-.245),w=x+.547*sin(i*1.86+j)+.24;
        const p=pt(w,t,a+.18+rnd()*.118);
        m.beam(last,p,.058+rnd()*.041,0x524832);
        last=p;
        m.foliage(()=>{
          for(let k=0;k<6;k++){
            const v=w+(rnd()-.5)*2.17,g=t+.186*rnd(),r=a+.24+rnd()*.188;
            const color=[0x486035,0x577237,0x426335,0x638042,0x596f3c][Math.floor(rnd()*5)];
            const a1=pt(v-.353,g,r),a2=pt(v+.318,g,r+.058);
            const b1=pt(v,g-.115,r+.052),b2=pt(v+.07,g+.139,r-.14);
            const c=pt(v,g,r-.261);
            m.tri(a1,b1,c,color);m.tri(b1,a2,c,tint(color,1.14));
            m.tri(a2,b2,c,color);m.tri(b2,a1,c,tint(color,.92));
          }
        });
      }
    }
  }
}
export function sosanHotel(m){
  sosanPodium(m);
  sosanTower(m);
  sosanDoor(m);
  if(m.near)sosanBeds(m);
  m.frame(32,-96.18,3.85*DEG,()=>sosanGarden(m));
}

// The four lawn outlines, the street trees and the eight shrubs beside
// Sosan are mapped. Heights, clipping and evergreen colours are estimates.
function border(m,outline){
  m.turf(()=>{
    roof(m,outline,.181,0x819f51);
    sides(m,outline,w=>panel(m,0,0,w,-.34,.18,0x607844));
  });
  sides(m,outline,w=>m.box(0,0,w+.078,.109,-.46,.216,0xa9a292));
}
function shrub(m,x,z,y,r,t,seed){
  const n=8;
  const point=(i,w,h)=>{
    const a=i*TAU/n+.281*seed;
    const u=w*r*(1+.144*sin(i*2.816+2.34*seed));
    return [x+u*cos(a),y+t*(h+.041*cos(i*7.215+seed)),z+u*sin(a)];
  };
  const tint0=tint(0x526734,.858+.204*sin(seed*.67));
  for(let i=0;i<n;i++){
    const a=point(i,.605,.025),b=point(i+1,.605,.025);
    const c=point(i,1,.427),d=point(i+1,1,.427);
    const e=point(i,.802,.828),f=point(i+1,.802,.828);
    m.face(a,b,d,c,tint(tint0,.79));
    m.face(c,d,f,e,tint(tint0,1+.117*cos(i)));
    m.tri(e,f,[x,y+t,z],tint(tint0,1.212));
  }
}
function youthBeds(m){
  // Paired strips beside the steps, w1279186422 and w1279186423.
  border(m,[[-37.65,21.63],[-30.13,29.6],[-28.48,28.02],[-33.27,22.94],[-36.95,21.46]]);
  border(m,[[-11.3,49.62],[-18.81,41.66],[-17.16,40.07],[-12.37,45.15],[-11.09,48.93]]);
  for(const [x,z] of [[-35.38,22.94],[-12.467,47.254],[-31.39,26.72],[-16.148,43.298]]){
    shrub(m,x,z,.178,.939,.864,x);
  }
}
function sosanBeds(m){
  // w1279114030 and w1279114031 border the split in the service lane.
  border(m,[[2.96,-40.31],[19.04,-41.32],[16.12,-43.96],[3.04,-44.62],
    [.67,-48.92],[-.47,-49.33],[0,-46.35]]);
  border(m,[[-17.27,-42.52],[-32.97,-46.62],[-29.71,-48.66],[-16.72,-46.78],
    [-13.76,-50.56],[-12.58,-50.76],[-13.46,-47.91]]);
  for(const [x,z] of [[-18.9,-44.56],[-22.36,-45.36],[-25.81,-46.16],[-29.25,-46.96],
    [15.43,-42.33],[11.91,-42.27],[8.38,-42.19],[4.86,-42.13]]){
    const r=1.203+.083*cos(x);
    shrub(m,x,z,.194,r,1.319+.116*cos(z),z);
    m.rect(x,z,1.33,1.41,1.32);
  }
  const trees=[[-14.61,-48.12],[1.19,-46.01],[-32.19,-38.87],[-29.8,-38.13],
    [-27.42,-37.4],[-25.03,-36.67],[-22.65,-35.95],[8.03,-32.65],
    [10.47,-32.88],[12.93,-33.1],[15.39,-33.33],[17.86,-33.56]];
  for(const [i,[x,z]] of trees.entries()){
    const h=i<2?3.236:3.54+.51*sin(3.415*i);
    conifer(m,x,z,i<2?.16:0,h,1.069+.137*sin(i*13));
    m.rect(x,z,.698,.698,h);
    if(i>1)m.disc(x,z,.68,-.37,.113,0x665f51,10);
  }
}
