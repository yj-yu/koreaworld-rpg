// Ryugyong General Ophthalmic Hospital. Local +Z faces the forecourt.
// Four mapped footprints. The 2018 and 2019 views constrain the front,
// outer end, gallery rhythm and colour. The heights are estimates.
import { PI, TAU, sin, cos, abs, tint } from './model-kit.mjs';
import {
  white, steel, dark, pair, panel, patch, door, sconce, shrub
} from './sport-kit.mjs';

const tile=0xf3f4f2,blue=0x263d90,navy=0x192d56,roof=0x909592;
function stone(m,x,z,w,d,y,t,c=tile,cap=roof){
  m.box(x,z,w,d,y,t,c,m.near?3:0,.84,.79,cap);
}
function panes(m,x,z,w,y,t){
  if(m.near)patch(m,x,z,w,y,t,white,2,Math.round(w/1.32),8);
  else panel(m,x,z,w,y,t,0x2f506d);
}
// Fold the cladding around a projecting floor rather than stopping it at
// the sill. The cap at either end follows the radius of the return.
function roll(m,x,z,w,y,r,side,c){
  const a=x-w/2,b=x+w/2,n=m.near?8:2;
  const p=(u,i)=>[u,y+side*r*sin(i*PI/(2*n)),z+r*(cos(i*PI/(2*n))-1)];
  for(let i=0;i<n;i++){
    const k=tint(c,side<0?.99-.32*i/n:1-.08*i/n);
    m.wall(p(a,i),p(b,i),p(a,i+1),p(b,i+1),k,m.near?3:0,w/.84,1);
    for(const u of [a,b])m.tri([u,y,z-r],p(u,i),p(u,i+1),k);
  }
}

// The front tiles turn into two deep reveals on either side of the
// continuous strip. Keep the joints horizontal as the height varies.
function lens(m){
  const mid=13.72,depth=17.25,width=36.12,centre=-1.12;
  panel(m,centre,16.97,width,9.77,17.67,white,1);
  for(const s of pair){
    const h=x=>mid+s*(.69+2.92*Math.max(0,1-(x/10.72)**2));
    const end=mid+s*4.62,n=m.near?44:12;
    for(let i=0;i<n;i++){
      const a=width*(i/n-.5),b=width*((i+1)/n-.5);
      const x=centre+a,u=centre+b,y=h(a),v=h(b);
      const p=[x,y,depth],q=[u,v,depth];
      const uv=(f,t)=>[f,abs(t-end)/6.32];
      const low=(i%8)/8,high=low+.125;
      m.face(p,q,[u,end,depth],[x,end,depth],tile,m.near?3:0,
        [uv(low,y),uv(high,v),uv(high,end),uv(low,end)]);
      m.face(p,q,[u,v,16.95],[x,y,16.95],s>0?navy:steel);
      if(m.near){
        m.face([x,y,17.29],[u,v,17.29],[u,v+s*.1,17.29],[x,y+s*.1,17.29],navy);
        m.face([x,y+s*.1,17.29],[u,v+s*.1,17.29],[u,v+s*.1,depth],[x,y+s*.1,depth],steel);
      }
    }
    if(m.near){
      const x=centre+s*width/2;
      m.face([x,mid-.7,16.91],[x,mid+.7,16.91],[x,mid+.7,depth],[x,mid-.7,depth],steel);
    }
  }
  roll(m,centre,depth,width,9.1,.95,-1,tile);
  roll(m,centre,depth,width,18.34,.94,1,tile);
  if(m.near){
    for(let i=0;i<=32;i++){
      const x=width*(i/32-.5),h=.72+2.92*Math.max(0,1-(x/10.72)**2);
      m.box(centre+x,17.02,.055,.085,mid-h,mid+h,navy);
    }
    panel(m,12.62,17.35,5.52,14.84,18.05,white,12);
  }
}

// Low block, rear laboratories and the vertical fins on the street end.
function clinic(m){
  stone(m,0,-.42,40.6,32.9,-1.47,8.16,0xaaaead);
  m.rect(0,-.42,40.6,32.9,8.16);
  stone(m,0,-.28,40.64,33.16,8.16,19.28,tile,0x969fa7);
  m.loft(0,-.28,40.64,33.16,19.28,8.16);
  m.loft(-1.12,16.78,36.12,.96,19.28,8.16);
  lens(m);
  for(const s of pair){
    const x=-1.12+s*18.06;
    for(const [y,t] of [[9.1,13.03],[14.41,18.34]]){
      m.face([x,y,16.3],[x,y,17.25],[x,t,17.25],[x,t,16.3],tile);
    }
  }
  m.box(-1.12,16.48,36.12,.48,9.1,18.34,0x254769);
  for(let j=0;j<2;j++){
    const y=.52+4.02*j;
    panes(m,0,16.09,40.47,y,y+2.92);
    if(m.near){
      for(let i=-4;i<=4;i++)stone(m,i*4.49,16.18,.34,.29,y-.54,y+3.1,0x858d95);
      m.box(0,16.21,40.58,.49,y+2.92,y+3.24,0xaaa9a3);
    }
  }
  if(m.near){
    m.box(0,16.16,40.45,.3,-.81,.6,0x5b6366,3);
    m.box(2.14,16.33,9.73,.59,-.4,6.63,0xdfe3df,3,.79,.79);
    for(const x of [-.67,2.14,4.95])door(m,x,16.68,2.56,.06,3.1);
    m.box(2.14,16.7,8.67,.35,3.18,3.67,navy);
    panel(m,2.14,16.92,8.51,3.21,3.64,white,13);
    for(const x of [-2.37,6.65])sconce(m,x,16.76,1.79);
    m.box(2.14,17.17,9.98,1.16,-.47,.09,0xb9b8ab,5,.77,.77);
    m.tread(2.14,17.17,9.98,1.16,.09);
  }
  m.rect(2.14,16.44,9.73,.88,6.63);
  // The taller band faces the side road. A narrow open bay separates
  // the end from the wraparound white panel at the front.
  m.frame(20.32,0,-PI/2,()=>{
    for(let i=0;i<2;i++)panes(m,.43,.044,32.72,.43+i*4.05,3.49+i*4.05);
    panes(m,0,.056,30.71,8.54,18.9);
    if(!m.near)return;
    for(let j=0;j<3;j++){
      const y=8.59+j*3.48;
      panes(m,.35,.12,30.04,y,y+2.87);
      m.box(.37,.3,30.04,.55,y+2.9,y+3.38,navy);
    }
    for(let j=0;j<=14;j++){
      const x=-14.66+j*2.13;
      stone(m,x,.41,.72,.79,9.21,18.22,tile,tile);
      for(const s of pair)roll(m,x,.805,.72,s>0?18.22:9.21,.8,s,tile);
    }
    stone(m,.43,.19,32.9,.47,7.78,8.42,steel);
  });
  stone(m,8.42,-23.90,23.57,14.22,-1.69,7.78,0xc7c9c5);
  m.loft(8.42,-23.90,23.57,14.22,7.78,-1.69);
  m.frame(8.42,-31.01,PI,()=>{
    for(const h of [.01,4.1])panes(m,0,.084,22.65,h,h+2.84);
    if(!m.near)return;
    for(let i=-3;i<=3;i++)stone(m,i*3.23,.16,.35,.27,-1.6,7.78,0xb1b9b6);
    m.box(0,.18,23.52,.42,3.03,3.89,0xa9afad,3);
  });
  m.frame(0,-16.86,PI,()=>{
    panel(m,0,.052,23,10.26,16.09,white,6);
    panes(m,0,.064,23,16.16,18.82);
    if(m.near){
      panel(m,0,.15,5.74,11.1,15.4,white,12);
      for(const s of pair){
        const x=s*15.22;
        panes(m,x,.079,7.44,12.93,14.34);
        stone(m,x,.36,7.44,.71,8.78,12.87);
        stone(m,x,.36,7.44,.71,14.42,18.94);
      }
    }
  });
  if(!m.near)return;
  m.frame(20.22,-23.92,-PI/2,()=>{
    for(const h of [0,3.78])panes(m,0,.079,13.63,h,h+3);
    for(let i=-3;i<=3;i++)m.box(i*1.82,.23,.32,.45,-1.29,7.75,0xb3b9b5);
  });
  m.frame(-3.37,-23.92,PI/2,()=>panes(m,0,.051,12.73,3.47,6.98));
  for(let i=0;i<3;i++)panes(m,16.46,16.445,7.44,8.68+3.45*i,11.33+3.45*i);
}

// Eight mapped levels, recessed galleries facing the return of the L
// and staggered balconies to each side of the narrow entrance tower.
function wards(m){
  stone(m,-29.5,4.31,18.36,42.52,-1.68,32.35,0xd2d4d0);
  m.rect(-29.5,4.31,18.36,42.52,32.35);
  stone(m,-29.69,-18.13,9.62,2.5,-1.62,32.35,0xcececb);
  m.loft(-29.69,-18.13,9.62,2.5,32.35,-1.62);
  stone(m,-29.32,25.94,9.4,2.16,-1.42,32.35);
  m.loft(-29.32,25.94,9.4,2.16,32.35,-1.42);
  m.box(-29.32,27.54,6.18,3.36,-1.24,34.26,blue,6,.84,.78,navy);
  m.loft(-29.32,27.54,6.18,3.36,34.26,-1.24);
  for(const s of pair){
    const x=-29.32+s*3.81;
    m.frame(x,28.12,-s*.58,()=>{
      m.box(0,0,2.02,.82,-1.24,34.22,blue);
      m.rect(0,0,2.02,.82,34.22);
    });
    const u=-29.48+s*7.09;
    panes(m,u,25.65,3.84,4.1,30.72);
  }
  panel(m,-29.32,29.39,3.48,16.99,26.45,white,8);
  panel(m,-29.32,29.39,3.48,7.53,16.99,white,9);
  panel(m,-29.32,29.4,4.11,26.71,31.23,white,10);
  m.box(-29.5,4.2,18.89,43.31,31.51,32.35,tile,0,3,3,0x988775);
  m.loft(-29.5,4.2,18.89,43.31,32.35,31.51);
  for(const s of pair)m.frame(-29.5+s*9.18,4.25,-s*PI/2,()=>{
    for(let j=0;j<8;j++){
      const h=.39+3.89*j;
      panes(m,0,.068,40.91,h,h+3.04);
      if(!m.near||s===1&&j<5||j===7)continue;
      m.box(0,.485,41.47,.94,h+3,h+3.3,0x858c91);
      m.box(0,.92,41.47,.16,h+3.26,h+4.19,0xbfc4c3,3,.84,.78);
      m.box(0,.93,41.61,.23,h+4.15,h+4.26,steel);
      m.loft(0,.5,41.47,1.04,h+3.31,h+2.99);
      m.rect(0,.92,41.48,.19,h+4.26,h+3.24);
    }
    if(!m.near)return;
    for(const a of pair){
      stone(m,a*19.16,.62,3.6,1.42,5.32,30.34);
      for(const j of pair)roll(m,a*19.16,1.33,3.6,j>0?30.34:5.32,1.23,j,tile);
    }
    m.box(-15.4,.84,3.55,1.04,4.2,30.82,navy);
    panes(m,-15.4,1.43,3.15,4.61,30.54);
  });
  if(!m.near)return;
  for(const s of pair){
    for(const i of [1.82,2.73]){
      m.box(-29.32+s*i,29.32,.097,.183,1.01,27.42,tile);
      m.beam([-29.32+s*i,27.4,29.32],[-29.32+s*(i+.39),28.31,29.32],.085,tile);
    }
    for(const end of pair){
      const a=-29.5+s*6.91,v=end>0?25.58:-16.96;
      m.frame(a,v,end===1?0:PI,()=>{
        for(let j=0;j<7;j++){
          const y=4.27+3.82*j;
          if(end<0)panes(m,0,.064,4.32,y-3.53,y-.48);
          m.box(0,.73,4.12,1.67,y-.29,y,0x929798);
          stone(m,0,1.46,4.06,.176,y,y+.92,0xd8dad4);
          m.box(0,1.49,4.14,.21,y+.93,y+1.01,steel);
          for(const i of pair)stone(m,i*1.97,.72,.15,1.5,y,y+.96);
          m.loft(0,.73,4.12,1.67,y,y-.29);
          m.rect(0,1.48,4.12,.21,y+1,y-.04);
        }
      });
    }
  }
  m.box(-29.32,28.71,6.41,1.31,-.64,1.16,0x696f68,3);
  m.rect(-29.32,28.71,6.41,1.31,1.16);
}

// The service drive runs across the entrance under the blue blades.
// Separate the two outer piers, the overhead slab and the low name stone.
function canopy(m){
  const mid=2.14;
  m.box(mid,20.22,9.86,7.88,4.32,4.94,blue,0,3,3,0x465fa3);
  m.loft(mid,20.22,9.86,7.88,4.94,4.32);
  for(const s of pair){
    const a=mid+s*4.51;
    stone(m,a,24.05,.85,.78,-.67,4.32);
    m.rect(a,24.05,.85,.78,4.46);
    m.box(a,20.08,.87,7.14,4.16,5.13,tile);
    if(m.near)roll(m,a,24.44,.87,4.31,.82,1,tile);
  }
  if(!m.near)return;
  for(let i=-5;i<=5;i++){
    const u=mid+i*.783;
    m.box(u,19.94,.27,6.91,4.18,5.17,0x284496);
    roll(m,u,24.46,.27,4.16,1.03,1,0x3953a3);
    m.box(u,23.96,.27,.99,4.11,4.21,navy);
    for(const v of [18.56,21.91])m.face([u-.09,4.15,v-.52],[u+.09,4.15,v-.52],
      [u+.09,4.15,v+.52],[u-.09,4.15,v+.52],white,7);
  }
  // Stone plinth inside the turning loop. Leave both returns clear
  // all the way to the doors.
  m.box(mid,26.21,4.06,1.27,-.54,.22,0x73746d,3);
  m.box(mid,26.21,3.68,.77,.21,1.88,dark);
  m.box(mid,26.21,3.78,.84,1.85,1.94,0x373d3f);
  panel(m,mid,26.663,3.45,.25,1.85,white,11);
  m.rect(mid,26.21,4.06,1.27,1.96);
  for(const side of pair){
    m.box(mid+side*1.45,26.97,.39,.25,-.31,.34,0x3c464d);
    panel(m,mid+side*1.45,27.12,.31,.16,.3,white,7);
    m.rect(mid+side*1.45,26.97,.39,.27,.34);
  }
}

// The warmer roof over the wards and the cooler low block are suggested
// by two 10 m colour composites. Panel seams and low vents are estimates.
function roofDetail(m){
  if(!m.near)return;
  function surround(x,z,w,d,h,c){
    m.frame(x,z,0,()=>{
      for(const s of pair){
        const beam=(a,b,l,k)=>{
          m.box(a,b,l,k,h-.065,h+.31,c);
          m.box(a,b,l+.062,k+.062,h+.305,h+.37,tile);
          m.rect(a,b,l+.06,k+.06,h+.37,h-.09);
        };
        beam(s*(w-.21)/2,0,.21,d);
        beam(0,s*(d-.21)/2,w-.42,.21);
      }
      for(let i=1;i<d/3.86;i++){
        const v=i*3.86-d/2;
        m.face([.16-w/2,h+.033,v],[w/2-.16,h+.033,v],
          [w/2-.16,h+.033,v+.047],[.16-w/2,h+.033,v+.047],tint(c,.74));
      }
    });
  }
  surround(0,-.28,40.61,33.11,19.28,0xa4a9ab);
  surround(-29.5,4.2,18.85,43.28,32.35,0xa39480);
  surround(8.42,-23.91,23.55,14.13,7.78,0x929997);
  for(const [x,z,h] of [[-12.31,-9.84,19.28],[12.34,-9.84,19.28],[-33.94,14.68,32.35]]){
    m.box(x,z,3.9,1.79,h,h+.2,0x505559);
    m.box(x,z,3.69,1.61,h+.2,h+1.13,steel,3);
    for(const s of pair){
      m.disc(x+s*.89,z,.652,h+1.12,h+1.22,dark,12);
      for(let j=-3;j<=3;j++)m.box(x+s*.89,z+.145*j,1.14,.041,h+1.219,h+1.278,steel);
    }
    m.loft(x,z,3.89,1.77,h+1.25,h-.024);
  }
}

// The planting strips climb with the 2.3 percent approach. Keep the
// inside edge of each kerb off the service road and the white trunks
// behind the pedestrian route along the east side.
function gardens(m){
  if(!m.near)return;
  const grade=v=>.023*Math.max(0,v-36);
  function lawn(x,z,r,d,k){
    const n=24;
    function at(i,side,h){
      const a=TAU*i/n,w=cos(a),v=sin(a);
      const u=x+(r+side)*Math.sign(w)*Math.sqrt(abs(w))+k*v;
      const b=z+(d+side)*Math.sign(v)*Math.sqrt(abs(v));
      return [u,grade(b)+h,b];
    }
    for(let i=0;i<n;i++){
      const p=at(i,0,.16),q=at(i+1,0,.16);
      const a=at(i,-.142,.16),b=at(i+1,-.142,.16);
      m.face(p,q,b,a,0xc4c5bd);
      m.face(p,q,at(i+1,0,-.37),at(i,0,-.37),0x8b9088);
      m.turf(()=>m.tri([x,grade(z)+.169,z],a,b,0x769047));
    }
  }
  // Narrow central median and two fragments left by the curved paths.
  lawn(4.51,49.8,2.15,11.34,.26);
  lawn(-11.8,50.04,5.55,7.23,.29);
  lawn(23.82,49.44,3.16,12.16,.41);
  lawn(16.64,49.24,1.61,11.88,.36);
  for(const [u,v] of [[-11.82,51.07],[-10.2,53.93],[-8,45.66],
    [-15.39,45.96],[24.12,36.67],[25.64,25.46],[25.82,32.98],[16.78,41.11],
    [16.88,45.11],[16.98,49.1],[17.08,53.09],[17.18,57.09]]){
    const h=grade(v),s=.83+.14*cos(v*7);
    m.disc(u,v,.103,h-.28,h+1,0xe1ded1,6);
    m.disc(u,v,.082,h+1,h+2.87*s,0x544536,5);
    m.rect(u,v,.21,.21,h+2.97*s);
    for(let i=0;i<4;i++){
      const a=i*2.39+u,x=u+.71*s*cos(a),z=v+.71*s*sin(a),top=h+(i===3?3.79:3.25)*s;
      m.beam([u,h+1.23*s,v],[x,top,z],.074,0x514638);
      m.foliage(()=>{
        const c=tint(0x486b34,.91+.143*cos(i+u));
        m.ring(x,z,.19,.21,top-.78*s,.87*s,.81*s,top,c,6,null,a);
        m.ring(x,z,.87*s,.81*s,top,.49*s,.45*s,top+.65*s,tint(c,1.07),6,tint(c,1.23),a);
      });
    }
  }
  for(const [x,z,w,d] of [[-22.3,34.21,5.5,3.02],[-32.26,34.17,4.04,3.32],[-9,39.41,3.13,1.82]]){
    const h=grade(z);
    m.ring(x,z,w,d,-.58,w,d,h+.133,0x8b8b82,22,0xc6c4bc);
    m.turf(()=>m.ring(x,z,w-.11,d-.11,h+.13,w-.128,d-.13,h+.182,0x7b923f,22,0x859e4f));
    m.tread(x,z,w*1.68,d*1.68,h+.166);
    for(let i=0;i<3;i++){
      const u=x+.5*w*(i-1),v=z+d*(i%2?.23:-.23);
      shrub(m,u,v,h+.162,i===1?1.2:.83,x+i);
    }
    m.foliage(()=>{
      for(let i=0;i<26;i++){
        const a=TAU*i/26,u=x+(w-.58)*cos(a),v=z+(d-.51)*sin(a);
        const y=h+.39+.074*sin(21*i);
        m.ring(u,v,.152,.208,h+.152,.36,.216,y,0x516432,5,null,a);
        const c=[0xd44760,0xf8df86,0xf9eadb,0x994868][i%4];
        m.ring(u,v,.26,.19,y-.06,.129,.123,y+.094,c,5,tint(c,1.18),a);
      }
    });
  }
}

export function eyeHospital(m){
  clinic(m);
  wards(m);
  canopy(m);
  roofDetail(m);
  gardens(m);
}
