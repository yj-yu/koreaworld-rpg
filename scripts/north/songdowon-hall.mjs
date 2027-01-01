// The theatre doors face +Z across the paved forecourt. Coordinates
// refer to the centre of the mapped theatre polygon, in metres.
import { PI, sin, cos, tint } from './model-kit.mjs';
import { white, pair, panel, patch, roundel, door, edge, shrub } from './sport-kit.mjs';

const facade=0xe6e7df, sill=0xf7f3e7, concrete=0xa9aeac, stone=0xb3aa9c;
const glass=0x344b59, blue=0x438bab, ink=0x243643, ice=0x9acee1, roof=0x87aeb6;
const at=(m,x,z,deg,fn)=>m.frame(x,z,deg*PI/180,fn);
const tile=m=>m.near?3:0;

function mass(m,x,z,w,d,h,c=facade,cap=roof){
  m.box(x,z,w,d,-1.67,h,c,tile(m),7.2,4.1,cap);
  m.rect(x,z,w,d,h);
}
function ledge(m,x,z,w,d,y,h,c,cap=c){
  m.box(x,z,w,d,y,h,c,0,7,4,cap);
  m.loft(x,z,w,d,h,y);
}
function floor(m,x,z,w,d,h,c){
  m.box(x,z,w,d,-.58,h,c,m.near?5:0,6,4.71,c);
  m.tread(x,z,w,d,h);
}
function steps(m,x,z,w,n,h,depth){
  for(let j=0;j<n;j++){
    const v=z+(j+.5)*depth,y=(n-j)*h;
    floor(m,x,v,w,depth,y,j%2?0xafa99e:0xc3beb2);
    if(m.near)panel(m,x,v+depth/2+.018,w,y-.052,y,sill);
  }
}
function windows(m,x,z,w,y,h,bays,c=white,k=1){
  if(!m.near){panel(m,x,z,w,y,y+h,glass);return;}
  patch(m,x,z,w,y,y+h,c,k,bays,1);
  m.box(x,z+.048,w+.17,.173,y-.145,y+.027,concrete);
  m.box(x,z+.091,w+.26,.264,y+h,y+h+.123,sill);
}

// A projected glass room above the recessed doors. Its floor is a
// separate landing so a player can pass below it or land on the roof.
function foyer(m){
  mass(m,6.45,32.32,35.28,15.26,16.24);
  ledge(m,6.45,42.88,35.3,5.89,4.24,16.27,facade);
  m.box(6.45,45.93,32.59,.23,5.14,15.32,blue);
  panel(m,6.45,46.078,32.1,5.36,15.13,m.near?white:0x253840,m.near?2:0);
  ledge(m,6.45,35.18,35.77,21.85,16.26,16.56,sill,roof);
  for(let i=-3;i<=3;i++){
    const x=6.45+i*5.37;
    mass(m,x,44.27,.79,.86,4.24);
    m.box(x,44.27,.86,.91,.51,1.14,blue);
    if(m.near)m.box(x,44.27,.91,.95,.48,.67,concrete);
  }
  floor(m,6.45,42.65,35.63,5.46,.48,0xc6c4bd);
  steps(m,6.45,45.38,35.63,3,.16,.415);
  panel(m,6.45,39.987,31.41,.48,4.19,ink);
  if(!m.near)return;
  for(let i=-3;i<3;i++){
    const x=6.45+(i+.5)*5.37;
    door(m,x,40.084,3.15,.48,3.47,0x818a8a);
    m.box(x,42.59,1.04,.43,4.158,4.24,0xddd4c5);
    m.box(x,42.59,.76,.214,4.129,4.16,white,11);
  }
  for(let i=-9;i<=9;i++){
    const x=6.45+i*1.78;
    m.box(x,46.124,.067,.114,5.31,15.19,i%3?0x404246:ink);
  }
  for(const y of [5.4,8.6,11.8,13.9,15.13])m.box(6.45,46.128,32.21,.11,y-.055,y+.033,ink);
  for(const x of [-7.5,2.7,3.42,19.2]){
    m.box(x,45.74,.14,.18,16.56,16.94,ink);
    m.box(x,45.82,.49,.36,16.82,17.16,glass);
    panel(m,x,46.014,.39,16.86,17.12,white,11);
  }
  for(const s of pair)at(m,6.45+s*17.69,42.1,-s*90,()=>{
    roundel(m,0,.081,11.51,1.04,.11,0xb7925b,7);
  });
}

function theatre(m){
  // Keep the service lane behind the fly tower free up to the stands.
  mass(m,8,-7.96,50.06,65.38,15.31);
  mass(m,8,-6.2,44.8,56.09,18.21,ice);
  mass(m,8,-21.9,38.6,25.41,22.87,facade);
  ledge(m,8,-21.9,39.36,26.06,22.82,23.31,sill);
  ledge(m,8,-21.9,38.23,24.91,23.28,23.39,roof);
  ledge(m,8,-6.2,45.64,56.85,18.18,18.56,facade,roof);
  for(const s of pair)at(m,8+s*25.08,-7.96,-s*90,()=>{
    for(const y of [1.43,5.61,9.72])windows(m,0,.018,62.64,y,2.21,25);
    ledge(m,0,.28,65.52,1.13,13.11,13.79,sill);
    ledge(m,0,.37,65.66,1.21,14.94,15.37,facade);
    if(!m.near)return;
    for(let j=-5;j<=5;j++)m.box(j*5.51,.284,.31,.43,-.26,13.15,j%2?facade:ice);
    for(const z of [-26.39,0,26.39])m.box(z,-2.72,1.81,1.94,15.1,18.71,sill);
  });
  at(m,8,-40.71,180,()=>{
    for(const y of [1.47,5.63,9.81])for(const s of pair)windows(m,15.84*s,0,14.56,y,2.32,6);
    panel(m,0,.043,14.92,.1,8.72,concrete);
    for(const s of pair)panel(m,s*3.3,.067,6.42,.11,6.91,m.near?white:glass,m.near?8:0);
    ledge(m,0,.64,16.71,1.61,8.65,9.11,facade);
    if(m.near)for(const s of pair)m.box(3.32*s,.13,.16,.24,.11,7.03,ink);
  });
  foyer(m);
}

// The blue tiled world map is drawn in the regional paint module.
function atlasWing(m){
  mass(m,-27.99,32.27,33.56,13.65,10.33);
  mass(m,-37.21,6.38,15.11,37.93,9.23);
  ledge(m,-28.04,32.13,34.13,14.35,10.19,10.66,sill,roof);
  ledge(m,-37.21,6.38,15.74,38.52,9.18,9.59,sill,roof);
  panel(m,-27.4,39.126,26.83,1.13,9.4,m.near?white:facade,m.near?6:0);
  m.box(-28,39.168,33.41,.16,-.17,.48,concrete);
  at(m,-44.82,12.85,90,()=>{
    for(const y of [1.59,5.72])windows(m,0,0,48.13,y,2.22,18);
  });
  at(m,-29.62,6.4,-90,()=>{
    for(const y of [1.38,5.74])windows(m,0,0,34.11,y,2.19,14);
    ledge(m,-8.13,1.2,6.42,2.73,3.78,4.09,facade);
    door(m,-8.13,.07,3.51,.22,3.39);
    floor(m,-8.13,.95,5.94,1.98,.22,stone);
    steps(m,-8.13,1.94,5.94,1,.11,.53);
  });
}

// Paired window ribbons link the hall to the lookout. The lower
// passage at the other end opens to the back lane and inner yard.
function ribbons(m,x,z,w,quarter=0,rows=2){
  at(m,x,z,quarter,()=>{
    for(let j=0;j<rows;j++){
      const y=1.23+4.05*j;
      windows(m,0,.051,w,y,2.31,Math.round(w/2.29));
      for(const h of [y-.25,y+2.31])m.box(0,.132,w+.33,.312,h,h+.174,j?blue:facade);
      if(m.near){
        const n=Math.round(w/4.58);
        for(let i=1;i<n;i++)m.box((i/n-.5)*w,.152,.32,.37,y-.19,y+2.37,i%2?ice:facade);
      }
    }
  });
}
function gallery(m){
  mass(m,35.34,31.57,22.4,14.83,9.27);
  mass(m,54.03,21.81,15.12,70.65,9.29);
  mass(m,55.15,79.15,19.81,44.05,9.31);
  ribbons(m,35.31,39.03,20.99);
  ribbons(m,46.42,48.25,15.76,90);
  ribbons(m,46.42,5.13,33.8,90);
  ribbons(m,45.18,79,42.01,90);
  ribbons(m,61.64,28.55,51.64,-90);
  ribbons(m,65.12,78.91,40.25,-90);
  for(const [x,z,w,d] of [[35.31,31.41,23.16,15.87],[53.98,21.8,16.38,71.47],[55.19,79.19,20.84,45.14]]){
    ledge(m,x,z,w,d,9.21,9.66,sill,roof);
    if(m.near){
      m.box(x,z+d/2-.19,w,.29,9.66,9.92,concrete);
      m.box(x-w/2+.17,z,.28,d-.25,9.66,9.92,facade);
    }
  }
  at(m,45.05,56.93,90,()=>{
    mass(m,0,-1.6,5.73,4.74,11.68,sill);
    panel(m,0,.81,2.17,.5,8.58,blue);
    panel(m,0,.853,1.49,.56,8.45,glass);
    panel(m,0,.86,1.9,9.11,10.97,m.near?white:0xc7994b,m.near?7:0);
    for(const y of [2.3,4.4,6.46])m.box(0,.91,1.81,.11,y,y+.093,ice);
  });
  // Lettering is a place name. The shape and outline follow the
  // separate letters standing above the roof in the square view.
  if(m.near)at(m,45.24,79.62,90,()=>{
    for(let i=-7;i<=7;i++)m.box(i*2.12,-.52,.089,.098,9.66,11.21,concrete);
    m.box(0,-.48,30,.08,10.33,10.42,concrete);
    panel(m,0,-.38,30.66,9.98,11.81,white,9);
  });
  lookout(m);
  service(m);
}

function lookout(m){
  const x=55.06,z=107.61;
  mass(m,x,z,19.77,12.96,14.11);
  mass(m,x+6.66,z+2.43,5.61,7.77,20.42,blue);
  for(const s of pair){
    const u=x+s*5.94;
    mass(m,u,113.84,.98,1.23,18.77,sill);
  }
  ribbons(m,45.13,z,9.83,90,3);
  for(const y of [4.75,9.16])windows(m,x,114.15,9.53,y,2.39,3);
  ledge(m,x,z,20.86,14.28,13.91,14.48,facade);
  for(const s of pair)for(const v of pair){
    const u=x+s*8.59,w=z+v*5.62;
    m.box(u,w,.81,.81,14.43,18.77,sill);
    m.rect(u,w,.81,.81,18.77,14.27);
  }
  ledge(m,x,z,20.97,14.57,18.69,19.49,facade,roof);
  m.box(x,114.97,20.96,.16,18.81,19.02,ice);
  roundel(m,x,115.17,19.47,1.24,.27,0xae883f,m.near?7:0,m.near?22:8);
  for(const s of pair)at(m,x+s*10.51,z,-s*90,()=>{
    panel(m,0,.044,14.38,18.87,19.11,blue);
    m.box(0,-.19,14,.24,14.42,15.13,facade);
    if(!m.near)return;
    m.box(0,-.18,14.25,.08,15.47,15.55,glass);
    for(let i=-6;i<=6;i++)m.box(i*1.09,-.19,.044,.063,15.09,15.51,glass);
    m.rect(0,-.19,14,.24,15.55,14.41);
  });
  m.box(x,114.12,20.63,.28,14.46,15.26,facade);
  m.rect(x,114.12,20.63,.28,15.26,14.36);
}

function service(m){
  mass(m,94.56,43.13,24.1,88.97,10.12);
  mass(m,88.26,97.36,10.56,19.7,10.15);
  mass(m,84.06,-8.12,44.94,13.58,9.07);
  ribbons(m,84.03,-14.96,41.47,180);
  ribbons(m,106.66,43.08,85.19,-90);
  ribbons(m,82.44,45.81,79.43,90);
  for(const [x,z,w,d]of [[94.56,43.19,24.83,89.51],[88.26,97.42,11.03,20.24]]){
    ledge(m,x,z,w,d,10.1,10.56,sill);
    m.box(x,z,w-.65,d-.67,10.55,10.59,roof);
  }
  at(m,82.48,26.64,90,()=>{
    ledge(m,0,1.25,7.19,2.95,3.78,4.21,ice);
    door(m,0,.221,3.74,.27,3.39);
    floor(m,0,1,6.57,2.18,.27,concrete);
    steps(m,0,2.09,6.57,1,.135,.49);
  });
}

// Narrow wing to the beach. A quadrilateral on each side leaves
// the triangular light well open. Only the central bay spans the lane.
function passage(m){
  mass(m,48.67,126.61,31.92,24.96,5.28);
  ledge(m,70.88,126.61,12.5,24.87,4.39,5.24,facade,roof);
  for(const z of [115.25,137.76]){
    for(const x of [65.37,76.46])mass(m,x,z,.62,.69,4.39,sill);
    m.box(70.92,z,11.27,.28,4.07,4.39,blue);
  }
  ribbons(m,32.64,126.49,21.21,90,1);
  at(m,38.7,114.1,180,()=>{
    ledge(m,0,1.27,11.31,3.17,3.56,3.89,sill);
    floor(m,0,.94,10.98,2.19,.34,concrete);
    steps(m,0,2.04,10.98,2,.17,.52);
    for(const s of pair)door(m,2.16*s,.058,3.31,.34,3.13);
    for(const s of pair)mass(m,4.98*s,2.01,.35,.36,3.59);
  });
  const belt=(corners,h)=>{
    m.block(corners,h);
    const pos=([x,z],y)=>[x,y,z];
    m.face(...corners.map(p=>pos(p,h)),roof);
    for(let i=0;i<4;i++)edge(m,corners[i],corners[(i+1)%4],w=>{
      m.face([-w/2,-1.6,0],[w/2,-1.6,0],[w/2,h,0],[-w/2,h,0],facade);
      if(w>7)windows(m,0,.061,w-1.71,1.29,2.57,Math.round(w/2.68));
    });
  };
  belt([[75.81,169.25],[97.53,169.16],[100.26,113],[77.15,113]],6.21);
  belt([[77.15,113],[100.26,113],[100.57,107.3],[83.41,107.3]],6.17);
  belt([[93.8,107.3],[100.57,107.3],[101.47,88.01],[93.94,88.1]],6.13);
  belt([[37.42,140.7],[64.63,142.07],[64.63,139.04],[32.65,139.16]],5.17);
  ledge(m,70.61,140.83,11.96,3.65,4.39,5.21,facade,roof);
  m.box(70.65,142.32,11.73,.31,4.07,4.39,blue);
  belt([[37.42,140.7],[75.78,184.11],[75.92,161.77],[54.7,141.56]],5.21);
}

// The plaza links the map, theatre steps and dormitory. Leave the
// centre clear all the way from the lake to the stage loading doors.
function court(m){
  floor(m,-.24,76.61,89.99,75.36,.068,0xbebcb5);
  if(m.near){
    const a=-45.23,b=44.73,c=38.94,d=114.28,y=.089;
    m.wall([a,y,d],[b,y,d],[a,y,c],[b,y,c],white,5,13,17);
    for(const x of [-40,-17,4,38.31])line(m,x,76.64,.31,74.89,.11,0x929a97);
    for(const z of [49.9,61.83,77.3,99.12,112.77])line(m,-.19,z,89.51,.268,.114,0x909995);
    for(let j=0;j<36;j++){
      const a=j*10;
      at(m,-10.41,81.21,a,()=>{
        line(m,0,10.98,1.96,.31,.128,0xb18d7e);
      });
    }
  }
  green(m,28.17,88.66,14.4,47.22);
  for(const z of [70.11,104.02])green(m,12.72,z,16.47,9.81);
  if(m.near)for(const s of pair)for(let j=0;j<3;j++)shrub(m,8.37+j*3.94,87.16+s*17.07,.25,1.04+j*.09,s+j);
  for(let i=0;i<7;i++){
    pine(m,32.01+(i%2)*.64,69.4+i*6.55,4.51+(i%3)*1.03,i+.17);
    pine(m,-41.83-(i%2)*.79,41.17+i*4.06,7.07+(i%3)*.73,.95+i);
  }
  green(m,-34.02,90.22,17.81,40.47);
  for(const z of [73,107.21]){
    green(m,-24.83,z,15.3,5.3);
    if(!m.near)continue;
    for(let i=0;i<6;i++)mast(m,-34.56+3.02*i,z,10.41+.12*(i%2));
    light(m,-13.71,z,4.78);
    flowers(m,-26.41,z+1.61);
  }
  if(m.near)for(const z of [67.74,107.14])light(m,2.68,z,4.53);
  bronze(m);
}
function line(m,x,z,w,d,y,c){
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c);
}
function green(m,x,z,w,d){
  m.box(x,z,w,d,-.21,.218,stone);
  m.tread(x,z,w,d,.218);
  m.turf(()=>line(m,x,z,w-.27,d-.27,.24,0x537139));
}
function pine(m,x,z,h,a){
  if(!m.near){
    m.ring(x,z,h*.236,h*.22,.26,.02,.02,h,0x38513a,5,null,a);
    return;
  }
  m.disc(x,z,.157,-.18,h*.81,0x645340,6);
  m.rect(x,z,.36,.36,h);
  const n=4;
  for(let j=0;j<n;j++){
    const u=j/(n-1),y=h*(.21+u*.53);
    const r=h*(.261-.101*u);
    m.ring(x,z,r,r*.94,y,.06,.06,y+h*(.42-.16*u),tint(0x34513c,.83+.21*u+.077*sin(a)),9,null,a+j);
  }
}
function mast(m,x,z,h){
  m.disc(x,z,.174,.17,.61,concrete,8);
  m.disc(x,z,.057,.6,h,0xcecebd,6);
  m.rect(x,z,.28,.28,h);
  if(!m.near)return;
  m.disc(x,z,.091,h-.071,h+.13,0xba5140,8);
  m.beam([x+.029,.69,z],[x+.163,h-.612,z],.017,0x8c9288);
  m.box(x,z,.179,.179,h-.694,h-.55,concrete);
}
function light(m,x,z,h){
  m.disc(x,z,.131,.041,.58,0x427354,8);
  m.disc(x,z,.072,.54,h,0x548c75,7);
  m.rect(x,z,.27,.27,h);
  m.ring(x,z,.068,.068,h-.81,.52,.52,h,0x53976a,8,0xd9eddd);
  m.ring(x,z,.42,.42,h,.08,.08,h+.28,0xccece2,8,white,0,m.near?11:0);
}
function flowers(m,x,z){
  m.box(x,z,18.6,.97,.21,.42,0x7b7154);
  m.rect(x,z,18.6,.97,.58);
  m.foliage(()=>{
    for(let j=0;j<2;j++)for(let i=0;i<38;i++){
      const u=x-8.76+i*.47,v=z-.19+.39*j,h=.66+.11*sin(i*4.714+j);
      const p=[u,h,v+.176],q=[u+.186,h-.064,v],a=[u,h,v-.181],b=[u-.192,h-.046,v];
      m.face(p,q,a,b,i%5===j?0xdf7138:0xf1cf55);
      m.face([u-.221,.38,v+.17],[u+.217,.38,v+.16],q,b,0x698340);
      m.face([u+.221,.38,v-.16],[u-.217,.38,v-.18],b,q,0x566f39);
    }
  });
}

// Original abstract sails in bronze over three courses of pale stone.
function bronze(m){
  at(m,16.31,93.57,90,()=>{
    const metal=0x78513e;
    // Keep the plinth inside the lawn opening between the hedge and the pond paths.
    for(const [w,d,t,c]of [[12.16,6.78,.62,concrete],[11.47,5.98,1.24,stone],[10.68,4.86,2.41,0xc3b8a4],[11.04,5.07,2.68,sill]]){
      m.box(0,0,w,d,.08,t,c,tile(m),4,2,c);
      m.rect(0,0,w,d,t);
    }
    for(let i=-1;i<=1;i++){
      const x=i*2.69,h=6.42-1.67*Math.abs(i),z=i<0?.39:-.22;
      m.beam([x,2.66,z],[x+.21,2.66+h,z],.149,metal,6);
      m.rect(x,z,2.67,1.45,2.66+h);
      for(const s of pair){
        const width=s<0?1.91:1.09,peak=h*(s<0?.93:.71);
        const u=[x+.11,3.03,z],v=[x+s*width,3.38,z],a=[x+.21,peak+2.67,z];
        const b=[x+s*width*.55,peak*.39+3.11,z+s*.64];
        for(const [p,q] of [[u,v],[v,a],[a,u]]){
          m.tri(p,q,b,tint(metal,s>0?1.11:.95));m.tri(p,b,q,0x5d4235);
        }
      }
    }
    if(!m.near)return;
    for(let i=0;i<3;i++){
      for(let j=0;j<22;j++){
        const p=u=>[u*.445-4.895,1.53+i*.236+.196*sin(u*.57+i*.37),2.469];
        m.beam(p(j),p(j+1),.045,i===0?0xa39580:0xe2d9c6);
      }
    }
  });
}
export function songdowonHall(m){
  theatre(m);
  atlasWing(m);
  gallery(m);
  passage(m);
  court(m);
}
