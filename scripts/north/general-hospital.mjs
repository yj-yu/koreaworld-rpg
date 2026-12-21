// Pyongyang General Hospital. +X follows the long axis toward Munsu Street.
// Origin and rotation come from the hospital grounds. Tower corners and
// the offset between wards follow the mapped parts of w828201005.
import { PI, sin, cos } from './model-kit.mjs';
import { white, steel, dark, pair, panel, patch, edge, stairs, door, rail, roundel } from './sport-kit.mjs';

const stone=0xebedeb, sill=0xb6babb, dusk=0x454f55, green=0x357053, pale=0xced3d0;
const wardRoof=72.4,crown=79.72,terrace=20.58,atrium=30.35;
function slab(m,x,z,w,d,y,c,cell=0){
  const a=x-w/2,b=x+w/2,p=z+d/2,q=z-d/2;
  m.face([a,y,p],[b,y,p],[b,y,q],[a,y,q],c,cell);
}
function solid(m,x,z,w,d,top,cell=3,low=-.47,c=white){
  m.box(x,z,w,d,low,top,m.near?c:stone,m.near?cell:0,4.2,3.6,sill);
  if(w>=3 && d>=3)m.loft(x,z,w,d,top,low);
  else m.rect(x,z,w,d,top,low>0?low:undefined);
}
function roof(m,x,z,w,d,y){
  m.box(x,z,w+.3,d+.3,y-.24,y,stone);
  if(!m.near)return;
  slab(m,x,z,w,d,y+.035,white,5);
  for(const s of pair){
    m.box(x,z+s*(d/2-.13),w,.26,y,y+.31,white);
    m.box(x+s*(w/2-.13),z,.26,d,y,y+.31,white);
  }
}
function ribbon(m,x,z,w,y,t,rows,cell=1){
  if(m.near)patch(m,x,z,w,y,t,white,cell,w/3.27,rows);
  else panel(m,x,z,w,y,t,0x919999);
}
function gallery(m){
  // This high level link spans the court between the inner walls. Leave
  // both the garden and the lower roofs intact under it.
  const x=137.67,z=10.04,w=5.56,d=34.2,y=53.6,t=60.42;
  solid(m,x,z,w,d,t,0,y,dusk);
  for(const sign of pair){
    m.frame(x+sign*w*.5,z,-sign*PI/2,()=>{
      if(!m.near)return;
      for(let j=0;j<7;j++){
        const u=(j-3)*4.7;
        panel(m,u,.05,4.65,y+.67,t-.79,white,12);
        m.beam([u-2.31,y+.67,.148],[u+2.31,t-.79,.148],.22,pale);
        m.beam([u+2.31,y+.67,.148],[u-2.31,t-.79,.148],.22,pale);
        m.box(u-2.32,.114,.15,.22,y+.61,t-.72,steel);
      }
      m.box(0,.218,d,.28,56.87,57.14,steel);
    });
  }
  m.box(x,z,w+.65,d,y,y+.68,stone);
  m.box(x,z,w+.65,d,t-.83,t,stone);
  if(m.near){
    for(const s of pair)m.frame(x+s*3.13,z,-s*PI/2,()=>panel(m,0,.032,d,t-.62,t-.38,white,7));
    for(let i=0;i<10;i++)m.box(x,z-15.21+i*3.38,w,.084,t,t+.059,steel);
  }
}
// The number is at the narrow east end of each slab. The cross is on a
// dark panel on both long faces, above a narrow stack of service windows.
function wardEnd(m,x,z,num,outer){
  m.frame(x,z,-PI/2,()=>{
    const k=-outer;
    if(!m.near){
      panel(m,0,.13,2.8,terrace-.2,wardRoof-.6,dusk);
      panel(m,k*4.22,.15,5.38,54.56,60.21,green);
      return;
    }
    panel(m,0,.04,23.95,terrace,wardRoof-.16,white,15);
    m.box(0,.14,3.41,.28,terrace,wardRoof-.18,dusk);
    patch(m,0,.304,3.34,terrace,wardRoof-.49,white,6,2,15);
    m.box(0,.367,.26,.21,terrace,wardRoof-.29,white);
    for(const s of pair){
      m.box(s*1.88,.18,.26,.36,terrace,wardRoof-.16,stone);
      m.box(s*11.76,.18,.32,.42,terrace,wardRoof-.16,stone);
      for(let i=0;i<14;i++){
        const y=terrace+i*3.59;
        m.box(s*6.82,.08,9.53,.12,y,y+.057,sill);
      }
    }
    m.box(k*4.94,.25,5.87,.5,54.02,60.6,dusk);
    panel(m,k*4.94,.543,5.66,54.15,60.44,white,num===1?8:9);
  });
}
function wardFace(m,x,z,sign){
  m.frame(x,z,sign<0?PI:0,()=>{
    if(!m.near){
      for(let i=0;i<15;i++)panel(m,-5.03*sign,.08,54.63,17+i*3.61,18.78+i*3.61,dusk);
      panel(m,28.5*sign,.114,4.62,54.32,59.51,0xb74737);
      return;
    }
    const u=sign*28.88;
    ribbon(m,-5.17*sign,.06,54.21,14.41,70.61,16);
    // Real projecting white sills break across the vertical end return.
    for(let i=0;i<16;i++){
      const y=14.41+i*3.5125;
      m.box(-5.17*sign,.174,54.34,.34,y,y+.27,stone);
    }
    m.box(u-.96*sign,.211,11.89,.407,12.6,wardRoof,white,3);
    for(let j=0;j<4;j++){
      const a=u+(j-2.44)*1.22*sign;
      ribbon(m,a,.432,.83,terrace,wardRoof-.48,14,6);
      m.box(a-.6*sign,.476,.33,.48,terrace,wardRoof-.32,white);
    }
    m.box(u-.86*sign,.735,8.67,.79,52.67,61.46,dusk);
    panel(m,u-.86*sign,1.17,6.17,54.67,61.02,white,10);
    m.box(u-.86*sign,1.189,7.93,.11,53.07,54.31,green);
    panel(m,u-.86*sign,1.272,7.68,53.11,54.28,white,11);
    const v=33.83*sign;
    panel(m,v,.484,1.76,terrace,wardRoof-.2,dark);
    for(let i=0;i<14;i++){
      const y=terrace+i*3.59;
      m.box(v,.65,1.91,.59,y,y+.33,white);
      panel(m,v,.527,.89,y+.57,y+3.01,white,7);
      for(const j of pair)m.box(v+j*.73,.761,.106,.45,y+.28,y+3.58,steel);
    }
    m.box(34.71*sign,.567,.58,.8,terrace,wardRoof-.36,stone);
  });
}
function ward(m,x,z,num){
  const outer=num===1?-1:1;
  solid(m,x,z,69.2,24.53,wardRoof);
  for(const sign of pair)wardFace(m,x,z+12.27*sign,sign);
  wardEnd(m,x+34.6,z,num,outer);
  if(m.near)m.frame(x-34.6,z,PI/2,()=>ribbon(m,0,.06,20.17,30.36,70.58,11,2));
  roof(m,x,z,69.45,24.62,wardRoof);
  const lo=wardRoof+.06;
  function top(x,z,w,d){
    m.box(x,z,w,d,crown-.79,crown,white);
    m.loft(x,z,w,d,crown,crown-.79);
    if(m.near){
      slab(m,x,z,w,d,crown+.035,white,5);
      for(const s of pair)m.frame(x,z+s*d/2,s>0?0:PI,()=>panel(m,0,.035,w,crown-.58,crown-.36,white,7));
    }
  }
  // The roof shelter and its diagonal return form a fork, open on the
  // long sides. The crown stands two levels above the numbered wards.
  top(x-9.52,z,51.31,12.98);
  m.frame(x+22.35,z+outer*3.16,outer*.69,()=>top(0,0,23.25,10.87));
  for(let i=0;i<=8;i++){
    const a=x-33.33+i*6.01;
    for(const s of pair){
      solid(m,a,z+s*5.47,.76,.79,crown-.79,0,lo,white);
      if(m.near)m.frame(a,z+s*5.889,s>0?0:PI,()=>panel(m,0,0,.64,lo,crown-.86,white,15));
    }
  }
  solid(m,x+25.12,z+outer*5.73,10.75,6.5,crown-.79,3,lo,white);
  solid(m,x-9.6,z,43.65,6.23,crown-1.41,2,lo);
  if(!m.near)return;
  for(let i=0;i<9;i++){
    const u=x-29.5+i*4.82,v=z-outer*8.12;
    solid(m,u,v,3.85,2.74,lo+1.22,0,lo,steel);
    for(const s of pair){
      m.disc(u+s*.982,v,.8,lo+1.22,lo+1.31,dark,10);
      m.disc(u+s*.982,v,.23,lo+1.31,lo+1.34,sill,6);
    }
  }
}


// Three heights step down from the plant room to the two outer wings.
// The western entry has a kink where the western drive turns north.
function wardWing(m){
  solid(m,24.36,6.85,110.2,32.56,atrium,2);
  solid(m,12.48,7.14,12.31,46.62,atrium-.3,2);
  solid(m,21.32,-23.05,103.71,13.95,23.44,2);
  solid(m,88.1,6.3,17.67,6.87,19.62,1);
  solid(m,101.12,6.3,9.57,6.87,12.53,1);
  solid(m,46.16,40.06,153.7,18.38,terrace,1);
  solid(m,-56.24,10.42,51.52,79.34,terrace,1);
  solid(m,-88.85,12.19,13.93,75.45,terrace,3);
  roof(m,-63.28,10.47,64.66,79.12,terrace);
  roof(m,24.36,6.85,110.56,32.73,atrium);
  roof(m,21.31,-23.02,103.67,14.11,23.44);
  roof(m,46.16,40.06,153.7,18.42,terrace);
  m.frame(-95.88,10.42,PI/2,()=>westEntry(m));
  m.frame(-103.6,-23.32,.768,()=>{
    solid(m,0,0,31.92,15.63,terrace,2);
    roof(m,0,0,31.92,15.63,terrace);
  });
  m.frame(-94.45,46.41,-.365,()=>{
    solid(m,0,0,18.02,10.93,terrace,2);
    roof(m,0,0,18.02,10.93,terrace);
  });
  for(const x of [-25.3,12.48,49.28,83.56]){
    solid(m,x,27,10.07,8.36,17.02,2);
    solid(m,x,40.14,10.17,19.36,terrace+.75,6);
    if(m.near){
      for(const s of pair)m.box(x+5.1*s,50,.35,1,.17,terrace+1.3,white,3);
      m.box(x,50.07,11.2,1,terrace,terrace+1.3,white);
    }
  }
  if(m.near){
    for(const s of pair){
      for(let i=0;i<3;i++){
        const x=-17.43+i*35.22,z=6.85+s*11;
        solid(m,x,z,17,4.95,atrium+1.94,3,atrium);
        m.box(x,z,17.28,5.26,atrium+1.87,atrium+2.16,pale);
        m.frame(x,z+s*2.53,s===1?0:PI,()=>{
          for(let r=-3;r<=3;r++)panel(m,r*2.36,0,2.19,atrium+.46,atrium+1.74,white,12);
        });
      }
      for(let i=0;i<6;i++){
        const x=-25+i*18,z=6.86+s*5.1;
        solid(m,x,z,8.14,3.46,atrium+.94,0,atrium,pale);
        for(let j=-1;j<=1;j++)m.disc(x+2.47*j,z,1.03,atrium+.93,atrium+1.06,dusk,10);
      }
      for(let i=0;i<5;i++)m.box(23,6.48+s*(1+i*.53),106,.42,atrium+.1,atrium+.49,steel);
    }
    for(const [x,w] of [[-54.4,49.7],[-6.61,25.4],[31.4,24.98],[67.97,26.93],[102.5,36.8]]){
      for(let i=0;i<5;i++)m.box(x,49.91,w,1.29,3.98+i*3.74,4.21+i*3.74,white);
    }
    for(let j=-3;j<=3;j++)m.box(-90.37,9.85+j*8.64,6.63,6.74,terrace,terrace+.36,sill,3);
    // The helicopter marking is visible from the air. No flight service.
    slab(m,-57.11,8.63,32.58,32.58,terrace+.39,white,13);
    for(let i=0;i<12;i++){
      const a=PI*i/6;
      m.disc(-57.11+13.74*cos(a),8.63+13.74*sin(a),.15,terrace+.4,terrace+.57,0xfebf77,6);
    }
    for(let i=0;i<6;i++){
      const x=-77.4+i*8.67;
      solid(m,x,39.12,6.55,7.75,terrace+1,0,terrace,pale);
      slab(m,x,39.12,5.97,7.27,terrace+1.032,white,6);
    }
  }
  m.box(-57.11,8.63,33.14,33.14,terrace,terrace+.36,dusk);
  m.loft(-57.11,8.63,33.14,33.14,terrace+.36,terrace);
}
function portal(m,width,y=0){
  if(m.near){
    panel(m,0,.11,width,y+.1,y+4.94,white,4);
    for(let i=-1;i<=1;i++)door(m,i*3.39,.24,3.17,y,3.49,dusk);
    for(const s of pair){
      const x=s*(width*.25+2.59);
      m.box(x,.13,width/2-5.12,.52,y,y+.41,steel,3);
      m.box(x,.24,.19,.31,y+.17,y+5.48,sill);
    }
    m.box(0,.19,width,.43,y+4.91,y+5.17,pale);
  }
}
function westEntry(m){
  m.box(7.43,3.48,50.16,7.12,7.44,8.55,stone);
  m.loft(7.43,3.48,50.16,7.12,8.55,7.44);
  if(!m.near)return;
  ribbon(m,8.21,.057,50.11,8.57,19.66,3,6);
  slab(m,8.23,3.18,46.14,5.88,8.581,white,5);
  for(const x of [-15.43,-7.52,22.67,30.48]){
    solid(m,x,5.48,1.05,1.1,7.49,3);
    for(const s of pair)m.beam([x,4.83,5.48],[x+s*2.34,7.41,5.48],.52,stone);
  }
  for(let i=0;i<=14;i++){
    const x=7.3+(i-7)*3.212;
    m.box(x,3.49,.19,6.95,7.09,7.44,pale);
    slab(m,x+1.51,4.18,1.69,.42,7.412,white,7);
  }
  m.frame(7.41,0,0,()=>{
    stairs(m,0,.11,25.13,2.77,4,.42,.171);
    portal(m,24.29,.684);
    m.box(0,.38,17.42,.82,6.02,7.32,dusk);
    panel(m,0,.83,17.29,6.07,7.27,white,11);
    for(const s of pair)m.frame(s*8.85,2.58,PI/2,()=>rail(m,0,0,4.53,.49));
  });
}


// The two entry wings are separated at grade. Their glazed concourse
// bends inward over the walk to the doors. Above it is a roof garden.
function eastFront(m){
  // North face reaches past the end of ward one. Keep the innermost
  // edge of the ward exposed to the central court.
  solid(m,168.46,-14.21,47.55,33.99,terrace);
  solid(m,110.75,-1.53,68.34,8.73,terrace,2);
  solid(m,124.52,15.14,42.73,24.34,terrace,2);
  solid(m,168.41,26.16,47.57,7.69,terrace,3);
  solid(m,158.88,12.74,26.45,19.47,terrace,3);
  // Slight returns at each side of the east wall.
  for(const z of [-22.39,-15.41,-8.43]){
    m.frame(192.3,z,-PI/2,()=>{
      if(m.near){
        patch(m,0,.032,5.42,4.3,18.82,white,6,3,4);
        for(const s of pair)m.box(2.91*s,.224,.37,.44,4.14,19.13,sill);
      }else panel(m,0,.046,5.42,4.3,18.82,dusk);
    });
  }
  m.frame(168.36,-31.24,PI,()=>{
    ribbon(m,-8.61,0,24.5,1.81,18.5,4,2);
    if(m.near){
      panel(m,-15.29,.054,6.84,11.44,18.41,white,14);
      for(let i=0;i<13;i++){
        const x=4.41+i*1.53;
        for(let j=0;j<11;j++)m.box(x,.02,.41,.14,1.96+j*1.61,2.26+j*1.61,dusk);
      }
    }
  });
  roof(m,168.39,-14.12,47.88,34.09,terrace);
  m.frame(172.13,12.71,-PI/2,()=>{
    if(m.near){
      stairs(m,0,.1,18.26,3.56,3,.423,.171);
      portal(m,18.33,.513);
      for(let i=0;i<5;i++)m.box(-7.28+i*3.67,8.99,.28,15.18,8.6,8.84,dusk);
    }
  });
  const front=z=>192.05-3.21*sin(PI*(z-2.86)/19.67);
  for(let j=0;j<12;j++){
    const a=2.86+j*19.67/12,b=a+19.67/12;
    const x=front(a),u=front(b);
    const A=[171.94,terrace,a],B=[x,terrace,a],C=[u,terrace,b],D=[171.94,terrace,b];
    m.face(D,C,B,A,sill);
    m.face(...[A,B,C,D].map(([q,,r])=>[q,8.84,r]),dusk);
    const w=(x+u)/2-171.94;
    m.loft(171.94+w/2,(a+b)/2,w,b-a+.01,terrace,8.84);
    edge(m,[u,b],[x,a],w=>{
      panel(m,0,0,w,8.84,terrace,white,m.near?12:0);
      if(m.near){
        m.box(-w/2,.047,.097,.15,8.84,terrace,pale);
        for(let i=0;i<=3;i++)m.box(0,.06,w+.07,.28,8.84+i*3.62,9.61+i*3.62,white,3);
      }
    });
  }
  // East desk and the two canopies. The round ends are over a drive.
  solid(m,195.45,34.45,8.48,24.04,5.67);
  m.frame(199.71,34.46,-PI/2,()=>{
    if(!m.near)return;
    stairs(m,0,0,22.82,1.93,2,.47,.14);
    portal(m,22.01,.28);
    m.box(0,.52,22.71,.83,3.43,5.48,green);
    panel(m,0,.99,20.45,3.55,5.36,white,11);
    panel(m,-10.72,.97,1.91,3.54,5.41,white,10);
  });
  if(m.near){
    m.frame(195.34,46.53,0,()=>ribbon(m,0,.024,7.02,.75,4.61,1,6));
    for(const s of pair){
      m.frame(192.23,36+s*6,-PI/2,()=>{
        for(let j=0;j<4;j++)panel(m,-4.5+j*3,.07,2.84,6.16,18.75,white,6);
      });
    }
  }
  for(const [x,z,d,r,s] of [[195.25,-15.86,37.62,3.08,-1],[205.81,39.99,35.46,3.58,1]]){
    const a=z+s*d*.5;
    solid(m,x,z,r*2,d,6.28,0,5.58,stone);
    m.disc(x,a,r,5.58,6.28,stone,20);
    m.loft(x,a+s*r*.34,r*1.74,r*.69,6.28,5.58);
    m.loft(x,a+s*r*.796,r*1.13,r*.31,6.28,5.58);
    if(m.near){
      for(let i=0;i<7;i++){
        const b=z-d*.43+i*d*.14;
        slab(m,x,b,r,1.02,5.546,white,7);
        m.box(x,b,r*1.9,.077,5.43,5.59,sill);
      }
      for(const j of [-.36,0,.36]){
        const v=z+j*d;
        if(s===1 && j!==-.36)continue;
        solid(m,x,v,.44,.58,5.59,0,0,sill);
        for(const l of pair)m.beam([x,4.18,v],[x+2.1*l,5.54,v],.236,steel);
      }
    }
  }
  solid(m,202.14,27.67,19.86,10.77,6.31,0,5.61,stone);
  if(m.near){
    for(const z of [-4,-10.39,-17.2,-24.41]){
      m.frame(192.26,z,-PI/2,()=>{
        door(m,0,.12,3.38,.04,3.29);
        panel(m,0,.16,4.61,3.44,4.12,white,4);
      });
    }
  }
}
function garden(m){
  if(!m.near)return;
  const y=terrace+.045;
  slab(m,164.69,8.4,47.69,24.65,y,white,5);
  for(const [x,z,w,d] of [[173.1,2.84,14.2,4.52],[150.76,13.06,4.36,9.93],[170.59,19.33,18.35,4.73],[184.33,11.4,4.54,11.63]]){
    m.box(x,z,w+.36,d+.36,y,y+.38,sill,3);
    m.turf(()=>slab(m,x,z,w,d,y+.41,0x5e873e));
    m.rect(x,z,w+.36,d+.36,y+.4,y-.09);
    for(let i=0;i<5;i++){
      const a=x+(i-2)*Math.max(0,w-4)*.218+sin(i*3.45),b=z+(i-2)*Math.max(0,d-4)*.218+cos(i*2.82);
      const h=.57+.16*(i%3);
      m.ring(a,b,.88,.8,y+.4,1.13,1.14,y+h,0x446330,7,null);
      m.ring(a,b,1.13,1.14,y+h,.61,.61,y+h+.67,0x5b7d3c,7);
      m.rect(a,b,1.72,1.71,y+h+.62,y+.32);
    }
  }
  solid(m,160.04,4.31,8.32,6.76,terrace+3.87,2,y);
  roof(m,160.04,4.31,8.33,6.76,terrace+3.87);
  m.frame(164.26,4.31,-PI/2,()=>door(m,0,0,3.05,y,2.84));
  for(const s of pair){
    for(let i=0;i<3;i++){
      const x=159.5+i*8,z=12.24+4.09*s;
      for(const k of pair)m.box(x+k*1.65,z,.26,.46,y,y+.46,steel);
      for(let j=-1;j<=1;j++)m.box(x,z+j*.19,4.17,.169,y+.44,y+.57,0x895831);
      m.rect(x,z,4.17,.54,y+.57,y-.09);
    }
  }
  for(let j=0;j<19;j++)solid(m,146.32+j*2.12,-19.02,1.75,13.75,y+.35,0,y,pale);
}

// In the opening photographs the rounded covers wrap around both ends
// of the forecourt. Follow the surface trace only, keeping it passable.
function driveCover(m,x,z,sign){
  const r=12.34,span=3.62,n=m.near?24:10,k=m.near?8:4;
  const base=t=>Math.PI*t/n;
  function at(i,j,h=0){
    const t=base(i),b=j*PI/k,a=r+span*cos(b);
    return [x+a*cos(t),4.87+sin(b)*1.55+h,z+sign*a*sin(t)];
  }
  for(let i=0;i<n;i++){
    const a=i+1;
    for(let j=0;j<k;j++){
      const u=at(i,j),v=at(a,j),w=at(a,j+1),p=at(i,j+1);
      const c=j===0||j===k-1?0x789394:0xa2b9b8;
      if(sign>0)m.face(p,w,v,u,c);
      else m.face(u,v,w,p,c);
      if(m.near && !(i%2)){
        m.beam(at(i,j,.032),at(i,j+1,.032),.138,stone);
        if(i===0)m.beam(at(n,j,.032),at(n,j+1,.032),.138,stone);
      }
    }
    for(const j of [0,k]){
      m.beam(at(i,j),at(a,j),.42,pale);
      if(!m.near)continue;
      if(i%3===1){
        const [u,h,v]=at(i,j);
        // Leave the open ends and the lateral drives free of pillars.
        if(sign>0&&v<58.22)continue;
        solid(m,u,v,.22,.22,h,0,0,steel);
        solid(m,u,v,.52,.52,.41,0,0,dusk);
        for(const b of pair)m.beam([u,3.27,v],at(i+b,j),.138,steel);
      }
      if(i%2===1){
        const [u,h,v]=at(i,k/2,-.077);
        m.box(u,v,.89,.89,h-.22,h,white);
        slab(m,u,v,.78,.78,h-.25,white,7);
      }
    }
  }
  const run=sign<0?9.72:13.07;
  for(let j=0;j<k;j++){
    const a=at(0,j),b=at(0,j+1);
    const ahead=([u,h,v])=>[u,h,v-sign*run];
    m.face(a,b,ahead(b),ahead(a),j===0||j===k-1?0x789394:0xa2b9b8);
    if(!m.near)continue;
    for(let i=1;i<=5;i++){
      const part=([u,h,v])=>[u,h+.028,v-sign*run*i/5];
      m.beam(part(a),part(b),.11,white);
    }
  }
  for(const j of [0,k]){
    const [u,h,v]=at(0,j);
    m.beam([u,h,v],[u,h,v-sign*run],.42,pale);
    if(m.near)for(const i of [.42,.956]){
      const b=v-sign*run*i;
      solid(m,u,b,.21,.21,h,0,0,sill);
      solid(m,u,b,.51,.51,.46,0,0,dusk);
    }
  }
}
function lantern(m,x,z,angle){
  m.frame(x,z,angle,()=>{
    m.disc(0,0,.29,-.15,.46,dusk,8);
    m.ring(0,0,.156,.156,.46,.071,.071,7.91,steel,7);
    m.rect(0,0,.42,.42,7.91);
    for(const s of pair){
      m.beam([0,7.01,0],[s*.71,7.83,0],.14,steel);
      m.box(s*.83,0,.87,.49,7.79,7.99,dusk);
      slab(m,s*.83,0,.74,.38,7.76,white,7);
    }
  });
}
function forecourt(m){
  driveCover(m,232.25,-31.24,-1);
  driveCover(m,232.25,56.64,1);
  if(!m.near)return;
  for(const x of [214.06,227.3,237.8,251.54]){
    for(const z of [-18.28,44.71])lantern(m,x,z,0);
  }
  for(const [x,z,n] of [[223.64,-18.1,7],[223.64,23.55,8],[237.81,23.01,7],[237.81,-24,6]]){
    for(let i=0;i<=n;i++){
      const b=z+i*2.66;
      slab(m,x,b,5.26,.124,.126,white);
      if(i<n)slab(m,x+2.59,b+1.33,.097,2.67,.119,white);
    }
  }
  for(const z of [2.85,22.55]){
    for(let i=0;i<6;i++)slab(m,217.39+i*1.83,z,.89,.135,.114,sill);
  }
  for(const [x,z,w,d] of [[182.12,12.71,19.99,18.89],[196.48,12.71,9.21,18.89],[204.29,34.52,8.94,23.92],[-101.19,18.03,10.64,43.39]]){
    m.box(x,z,w,d,-.39,.054,white,5,4.62,3.2,stone);
    m.tread(x,z,w,d,.054);
    slab(m,x,z,w,d,.077,white,5);
    for(let i=0;i<3;i++)slab(m,x,z+(i-1)*4.21,w,.124,.097,steel);
  }
  for(const [x,z] of [[181.04,5.92],[181.04,19.39],[198.12,5.89],[198.12,19.21]]){
    m.disc(x,z,.81,.11,.19,steel,10);
    m.ring(x,z,.57,.59,.19,.92,.92,.94,pale,12);
    m.disc(x,z,.94,.92,1,stone,12);
    m.disc(x,z,.77,1,1.05,0x504539,10);
    m.rect(x,z,1.62,1.62,1.61);
    for(let i=0;i<12;i++){
      const a=.538*i,u=x+.54*cos(a),v=z+.54*sin(a),t=1.17+.164*sin(i);
      m.ring(u,v,.21,.16,t-.11,.27,.22,t+.17,0x548048,6);
      m.ring(u,v,.153,.15,t+.11,.188,.17,t+.29,i%4===0?0xf9e7dd:0xcb3b46,6);
    }
  }
}


// One fictional parked medical van. No licence number or operator is
// known. Keep the vehicle and its mirrors inside a marked bay.
function medicalVan(m){
  const paint=0xf3f1ea,glass=0x273d46,ink=0x27282b,trim=0x485359,stripe=0x3b7f72,red=0xac292b;
  m.frame(223.64,-11.45,-PI/2+.018,()=>{
    m.rect(0,0,1.91,5.04,2.52);
    m.box(0,-.03,1.83,4.84,.39,1.25,paint);
    m.box(0,-.41,1.79,4.02,1.24,2.17,paint);
    if(!m.near)return;
    slab(m,0,0,2.13,5.14,.092,0x675e57);
    slab(m,0,0,1.87,4.91,.131,0x433d37);
    m.box(0,-.03,1.54,4.54,.236,.426,trim);
    m.box(0,-.48,1.73,3.79,2.16,2.26,paint);
    m.box(0,-1.44,1.19,1.17,2.26,2.37,pale);
    for(let i=0;i<8;i++)m.box(0,-1.85+i*.11,.86,.046,2.37,2.4,steel);
    // Cab glass, pitched windscreen and the two wipers.
    m.box(0,1.94,1.75,.87,1.24,1.31,paint);
    for(const s of pair)m.tri([s*.884,1.26,1.54],[s*.862,2.082,1.54],[s*.88,1.26,2.28],paint);
    m.face([-.881,1.287,2.25],[.881,1.287,2.25],[.856,2.073,1.57],[-.856,2.073,1.57],glass);
    m.box(0,1.58,1.75,.119,2.03,2.177,paint);
    m.box(0,2.436,.98,.057,.553,.855,ink);
    for(let j=0;j<=6;j++)m.box(0,2.478,.94,.037,.57+.044*j,.595+.044*j,steel);
    m.box(0,2.403,1.46,.087,1,1.185,stripe);
    m.box(0,2.46,.19,.042,.891,1.25,red);
    m.box(0,2.47,.375,.06,.981,1.155,red);
    m.box(0,1.13,1.23,.34,2.262,2.39,dusk);
    m.box(0,1.134,1.11,.338,2.39,2.51,0x7594a5);
    for(const s of pair){
      m.box(s*.442,1.134,.341,.348,2.39,2.52,0xb52b32);
      m.box(0,s*2.449,1.886,.14,.346,.53,trim);
      m.box(0,s*2.528,.446,.031,.381,.501,0x31506a);
      m.box(s*.723,2.404,.363,.09,.659,.868,0xe7dcbd);
      m.box(s*.849,2.454,.091,.035,.688,.864,0xd68d44);
      m.box(s*.799,-2.463,.142,.069,.66,1.074,red);
      m.box(s*.799,-2.504,.14,.038,.959,1.034,0xe99142);
      m.beam([s*.863,1.262,2.263],[s*.859,2.119,1.568],.08,paint);
      m.beam([s*.35-.28,1.323,2.285],[s*.35+.22,1.406,2.211],.022,ink);
      m.beam([s*.893,1.327,1.773],[s*1.092,1.535,1.839],.046,ink);
      m.box(s*1.095,1.831,.21,.155,1.443,1.713,ink);
      m.box(s*1.094,1.743,.166,.035,1.487,1.686,steel);
      m.frame(s*.91,0,-s*PI/2,()=>{
        const side=v=>-v*s;
        for(const [z,w]of [[-1.78,.996],[-.36,1.65],[1.046,.918]]){
          const x=side(z);
          panel(m,x,.026,w,1.29,2.011,ink);
          panel(m,x,.058,w-.061,1.327,1.971,glass);
          if(z<0)panel(m,x,.085,w-.066,1.327,1.718,0x9eadaf);
        }
        m.tri([side(1.48),1.29,.027],[side(2.17),1.29,.027],[side(1.48),2.01,.027],glass);
        m.beam([side(1.51),2.014,.045],[side(2.19),1.293,.042],.054,paint);
        for(const z of [-1.228,.511,1.85])m.box(side(z),.025,.02,.04,.51,1.254,steel);
        panel(m,0,.066,4.76,.879,1.081,stripe);
        panel(m,0,.081,4.76,1.131,1.17,stripe);
        panel(m,side(-.46),.102,.47,1.369,1.836,white,14);
        for(const z of [.348,.736])m.box(side(z),.084,.191,.05,1.206,1.247,ink);
        for(const z of [-1.54,1.485]){
          const x=side(z);
          roundel(m,x,.05,.36,.371,.269,ink,0,15);
          roundel(m,x,.081,.36,.234,.049,sill,0,13);
          roundel(m,x,.111,.36,.102,.051,trim,0,9);
          for(let i=0;i<7;i++){
            const a=i*PI*2/7;
            roundel(m,x+.166*sin(a),.108,.36+.166*cos(a),.032,.026,dark,0,5);
          }
        }
      });
    }
    m.frame(0,-2.447,PI,()=>{
      for(const s of pair)panel(m,s*.383,.03,.693,1.34,1.978,glass);
      panel(m,0,.043,1.43,.868,1.131,stripe);
      m.box(0,.063,.034,.053,.51,2.136,trim);
      m.box(-.128,.072,.158,.064,1.19,1.253,dark);
    });
  });
}

export function generalHospital(m){
  wardWing(m);
  ward(m,108.73,-18.22,1);
  ward(m,157.54,36.43,2);
  gallery(m);
  eastFront(m);
  garden(m);
  forecourt(m);
  medicalVan(m);
}
