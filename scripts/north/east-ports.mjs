// Wonsan. The station opens onto the old forecourt. Both hotels face
// the coast (+Z), with the tramway at the outer edge of each forecourt.
import { PI, TAU, DEG, cos, sin, max, min, abs, tint, TEX } from './model-kit.mjs';

const both=[-1,1],white=0xf6f1e4,cream=0xe7ddc8,iron=0x343639,stone=0xbeb6a7;
const trim=0xf9e8c9,wood=0x725441,bronze=0xc6985e;
function patch(x,y,w,h){
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const stationName=patch(4,3,84,30),sash=patch(2.6,39,35,67),tickets=patch(44,38,118,69);
const gull=patch(96,3,157,30),tower=patch(3,116,158,33),windowBay=patch(169,37,84,74);
const balcony=patch(168,117,85,33),glass=patch(2.6,156,188,59),doors=patch(196,156,57,60);
const amber=patch(8,225,96,14),cool=patch(8,246,96,7);
const uplight=patch(116,224,61,29),cornice=patch(187,224,65,29);
function panel(m,x,z,w,y,t,uv,c=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,TEX.station,uv);
}
function carpet(m,x,z,w,d,h,c,gap=0){
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2;
  m.face([a,h,r],[b,h,r],[b,h,l],[a,h,l],c);
  if(!gap||!m.near)return;
  const line=tint(c,.78);
  for(let v=a+gap;v<b-.05;v+=gap)
    m.face([v-.022,h+.021,r],[v+.022,h+.021,r],[v+.022,h+.021,l],[v-.022,h+.021,l],line);
  for(let v=l+gap;v<r-.05;v+=gap)
    m.face([a,h+.021,v+.022],[b,h+.021,v+.022],[b,h+.021,v-.022],[a,h+.021,v-.022],line);
}
function solid(m,x,z,w,d,y,h,c,tex,bay,floor){
  m.box(x,z,w,d,y,h,c,tex,bay,floor);
  m.rect(x,z,w,d,h,y>0?y:undefined);
}
function slab(m,x,z,w,d,h,c=stone){
  m.box(x,z,w,d,-.53,h,c);
  m.tread(x,z,w,d,h);
}
function steps(m,x,z,w,h,n,dir=1,d=.44){
  for(let i=0;i<n;i++){
    const v=z+dir*(i+.5)*d,y=h*(1-(i+1)/n);
    slab(m,x,v,w,d,y,i%2?0xbab2a4:0xc9bfb0);
    if(m.near)carpet(m,x,v+dir*(d/2-.08),w,.095,y+.016,white);
  }
}
function bush(m,x,z,r){
  m.ring(x,z,r*.66,r*.58,-.34,r,r*.81,.54*r,0x435a36,8,null);
  m.ring(x,z,r,r*.81,.54*r,.43*r,.37*r,1.05*r,0x61793f,8,0x758e4e);
  m.rect(x,z,r*1.45,r*1.33,r);
}

// A short hip roof with a ridge and sheet-metal eaves. The round roof
// vents are separate dormers, so they remain visible at an oblique angle.
function hip(m,x,z,w,d,y,h,c){
  const a=w*.5,b=d*.5,f=a-b*.86;
  const p=[[x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b]];
  const l=[x-f,y+h,z],r=[x+f,y+h,z];
  m.face(p[0],p[1],r,l,c,TEX.tile);
  m.face(p[2],p[3],l,r,c,TEX.tile);
  m.tri(p[1],p[2],r,tint(c,.93));
  m.tri(p[3],p[0],l,tint(c,.86));
  m.box(x,z,w-.045,d-.04,y-.21,y-.028,tint(c,.69));
  m.box(x,z,2*f+.27,.25,y+h-.08,y+h+.13,tint(c,1.08));
  if(!m.near)return;
  for(let i=0;i<4;i++)m.beam(p[i],i===0||i===3?l:r,.17,tint(c,1.09));
  for(const s of both){
    m.beam([x-a,y-.11,z+s*b],[x+a,y-.11,z+s*b],.122,cream);
    for(let i=-Math.floor(a/.51);i<=Math.floor(a/.51);i++){
      const u=i*.51,k=min(1,(a-abs(u))/(a-f));
      if(k>.12)m.beam([x+u,y,z+s*b],[x+u,y+h*k,z+s*b*(1-k)],.066,tint(c,.87));
    }
  }
}
function axial(m,axis,x,y,z,r,length,color,n=12){
  const p=(i,t)=>{
    const a=i*TAU/n,u=r*cos(a),v=r*sin(a);
    return axis==='x'?[x+t,y+u,z+v]:[x+u,y+v,z+t];
  };
  for(let i=0;i<n;i++){
    const a=p(i,-length/2),b=p(i+1,-length/2),c=p(i+1,length/2),d=p(i,length/2);
    m.face(a,b,c,d,color);
    m.tri(axis==='x'?[x-length/2,y,z]:[x,y,z-length/2],b,a,color);
    m.tri(axis==='x'?[x+length/2,y,z]:[x,y,z+length/2],d,c,color);
  }
}
function dormer(m,x){
  const n=m.near?18:8;
  axial(m,'z',x,6.52,3.59,.62,1.65,0x97836d,m.near?12:6);
  axial(m,'z',x,6.52,4.42,.589,.22,cream,n);
  axial(m,'z',x,6.52,4.55,.495,.108,0x403931,n);
  if(m.near)for(let i=-3;i<=3;i++){
    m.box(x,4.61,Math.sqrt(.231-i*i*.0144)*2,.096,6.49+i*.12,6.55+i*.12,0x968c7b);
  }
}
function bench(m,x,z,width,floor=.32){
  if(m.near){
    for(let i=0;i<4;i++){
      m.box(x,z-.2+i*.128,width,.104,floor+.384,floor+.466,wood);
      m.box(x,z-.26-i*.026,width,.08,floor+.53+i*.13,floor+.63+i*.13,wood);
    }
    for(const u of both){
      const q=x+u*(width/2-.36);
      m.box(q,z,.125,.48,floor,floor+.4,iron);
      m.beam([q,floor+.34,z-.26],[q,floor+1.01,z-.36],.085,iron);
    }
  }
  m.rect(x,z,width,.65,floor+1.01);
}
function ticketHall(m){
  const wall=0xe5c89b;
  slab(m,0,0,33.4,12.8,.32,0xb2a68e);
  slab(m,6.4,8.42,5.56,4.04,.32,0xc1b7a0);
  steps(m,6.4,10.44,5.56,.32,2);
  steps(m,6.4,-6.4,5.6,.32,2,-1);
  solid(m,-9.64,0,13.32,11.8,.31,4.99,wall);
  solid(m,13.76,0,5.08,11.8,.31,4.99,wall);
  for(const s of both){
    const z=s*5.73;
    solid(m,.96,z,7.88,.34,.32,4.99,wall);
    solid(m,9.56,z,3.34,.34,.32,4.99,wall);
    m.box(6.4,z,3.02,.35,3.41,4.99,wall);
    m.rect(6.4,z,3,.35,4.99,3.41);
    m.box(6.4,z,3.09,.42,3.22,3.49,0x605947);
    for(const x of [4.96,7.84]){
      solid(m,x,z,.2,.46,.32,3.22,0x585344);
      if(m.near)m.box(x,z,.28,.53,.32,.68,0x958779);
    }
    for(let j=0;j<19;j++){
      const x=(j-9)*1.72;
      if(x>4.42&&x<8.24)continue;
      const door=j===7;
      panel(m,x,s*5.934,door?1.02:.95,door?.35:1.34,3.58,sash,door?0x91ae8d:0xffffff);
      if(m.near)m.box(x,s*5.958,1.065,.158,door?.33:1.21,door?.47:1.34,0x957053);
    }
    m.box(0,s*6.11,34,.276,4.04,4.22,0x705f48);
    const e=s*8.37;
    m.face([-17.62,3.95,e],[17.62,3.95,e],[17.62,4.29,s*5.68],[-17.62,4.29,s*5.68],0x88795f,TEX.tile);
    m.box(0,e,35.29,.22,3.79,3.98,0xc4b392);
    for(const x of [-15.98,-12.19,-8.4,-4.61,-.82,2.97,9.83,12.91,15.97]){
      solid(m,x,s*8.04,.164,.164,-.32,3.94,0x6a624d);
      if(m.near){
        m.box(x,s*8.04,.272,.262,-.19,.36,0xb8afa2);
        m.beam([x,3.32,s*8.04],[x,3.96,s*7.23],.1,wood);
      }
    }
  }
  m.box(0,0,33.08,12.26,4.64,5.02,0xc2ad91);
  hip(m,0,0,35.1,14.04,5.16,2.64,0x958068);
  for(const x of [-8.45,-1.03,6.39])dormer(m,x);
  if(m.near){
    for(const x of [-11.14,-3.71,3.71,11.14])m.disc(x,0,.044,7.79,8.67,iron,5);
    carpet(m,4.11,0,14.11,11.16,.346,0x9f9785,1.38);
    for(const u of [-2.94,11.18]){
      m.box(u,0,.14,11.26,.318,.62,0x6b5643);
      m.box(u,0,.19,11.26,3.73,3.89,0x947f67);
      for(const z of [-3.6,-1.87,-.15,1.57,3.29])m.box(u,z,.095,1.59,.65,1.13,0xa89476);
    }
    for(const s of both){
      m.box(.97,s*5.51,7.83,.066,.317,.476,wood);
      m.box(9.58,s*5.51,3.22,.066,.317,.476,wood);
      for(const x of [5.18,7.62]){
        m.box(x,s*5.98,.279,.13,.4,3.21,0x605345);
        panel(m,x,s*6.09,.242,1.23,2.98,sash,0x8d9693);
      }
      panel(m,6.4,s*6.04,2.74,2.96,3.26,glass,0xabb09a);
      for(const x of [-1.72,0,1.72,3.44,8.6,10.32]){
        if(s===1&&x<4)continue;
        panel(m,x,s*5.513,.91,1.32,3.56,sash);
      }
    }
    m.frame(1.04,5.54,PI,()=>panel(m,0,0,5.44,1.202,3.72,tickets));
    m.box(1.04,5.527,5.44,.057,.481,1.223,0xeee9df);
    m.box(1.04,5.32,5.65,.54,1.22,1.34,wood);
    m.rect(1.04,5.36,5.65,.56,1.34);
    for(const x of [-.64,9.37])for(const z of [-2.69,.46])bench(m,x,z,x<0?3.17:2.58);
    for(const u of [1.71,7.34])for(const v of [-3.05,2.85]){
      m.disc(u,v,.055,4.14,4.67,wood,6);
      m.ring(u,v,.29,.29,4.04,.09,.09,4.26,0xe5bd89,8);
      m.face([u-.166,4.02,v-.16],[u+.166,4.02,v-.16],[u+.166,4.02,v+.16],[u-.166,4.02,v+.16],cream,TEX.station,amber);
    }
  }
  // The gable and two square posts follow the offset porch on the map.
  for(const s of both){
    const x=6.4+s*2.34;
    solid(m,x,9.94,.331,.346,.32,4.12,0x696047);
    m.box(x,9.94,.435,.448,.32,.68,stone);
    m.box(x,9.94,.48,.496,3.72,4.02,wood);
    m.face([6.4,5.63,10.68],[6.4+s*3.13,4.05,10.68],[6.4+s*3.13,4.05,5.7],[6.4,5.63,5.7],0x79634e,TEX.tile);
    m.beam([6.4,5.65,10.68],[6.4+s*3.13,4.06,10.68],.204,0xe7ddc2);
    if(m.near)m.beam([6.4,5.47,10.48],[6.4+s*2.84,4.02,10.48],.18,wood);
  }
  m.box(6.4,8.06,5.58,4.65,3.8,4.083,0xe2c99c);
  m.tri([3.49,4.05,10.4],[9.31,4.05,10.4],[6.4,5.56,10.4],0xe2c99c);
  panel(m,6.4,10.445,1.89,4.135,4.79,stationName);
}

// Four guide wheels, six 1.75 m drivers and a single trailing axle.
// Park the 22.06 m engine and tender ahead of a preserved blue coach.
const soot=0x262832,ruby=0xc53528;
function runningGear(m,x,r,s,driver=false){
  const n=driver?20:10,y=r+.147,z=s*.81;
  axial(m,'z',x,y,z,r,.196,iron,n);
  const v=(i,f)=>[x+r*f*cos(TAU*i/n),y+r*f*sin(TAU*i/n),z+s*.113];
  for(let i=0;i<n;i++){
    m.face(v(i,1),v(i+1,1),v(i+1,.943),v(i,.943),0xd3cec6);
    if(driver){
      m.face(v(i,.945),v(i+1,.945),v(i+1,.823),v(i,.823),i<10?0x813b31:ruby);
      m.face(v(i-.253,.237),v(i+.253,.237),v(i+.11,.826),v(i-.11,.826),0x626163);
    }
  }
  axial(m,'z',x,y,z+s*.14,r*.235,.11,0x8c8377,8);
}
function steamTrain(m){
  m.rect(5.11,0,41.8,4.16,4.44);
  // Opaque in the gallery. Keep the full train only within walking range.
  if(!m.near)return;
  for(let i=0;i<57;i++)m.box(-15.33+i*.73,0,.24,2.39,-.08,.07,0x6f5a4a);
  for(const s of both){
    m.box(5.1,s*.718,41.72,.106,.04,.153,0x86847f);
    for(const x of [-14.17,-12.88,-4.56,-2.33,-1.12,4.34,5.55,8.8,10.17,22.65,24.02])runningGear(m,x,.492,s);
    for(const x of [-10.58,-8.59,-6.6])runningGear(m,x,.875,s,true);
    const z=1.079*s;
    m.box(-8.59,z,4.06,.126,.701,.873,0xeee6cc);
    m.box(-8.59,z+.073*s,4.035,.064,.748,.829,ruby);
    m.beam([-12.52,1.06,z],[-10.59,.782,z],.13,0xad9381);
    for(const x of [-10.58,-8.59,-6.6]){
      axial(m,'z',x,.785,z+.058*s,.143,.184,cream,11);
      axial(m,'z',x,.785,z+.156*s,.063,.06,iron,7);
    }
    m.box(-12.57,z,1.29,.526,.77,1.52,iron);
    m.box(-9.37,s*1.254,10.51,.384,1.791,1.931,soot);
    m.box(-9.37,s*1.434,10.54,.068,1.846,1.918,cream);
    // Feed pipes, handles and the handrail running outside the boiler.
    m.beam([-14.43,2.98,s*1.117],[-5.5,3.16,s*1.117],.077,0x171b21,6);
    m.beam([-13.52,3.428,s*.844],[-5.51,3.428,s*.844],.057,0xb4aba0);
    for(const x of [-13.39,-11.53,-9.34,-7.41,-5.77]){
      m.beam([x,3.42,s*.735],[x,3.42,s*.928],.088,bronze);
      m.beam([x,3.042,s*.938],[x,3.042,s*1.155],.07,iron);
    }
    for(const x of [-11.25,-10.39,-7.43]){
      m.disc(x,s*.99,.237,1.89,2.58,iron,8);
      m.disc(x,s*.99,.251,2.46,2.57,0x9b9184,8);
      m.disc(x,s*.99,.124,2.56,2.77,0x15191d,7);
      m.beam([x,2.76,s*.99],[x+.167,3.003,s*1.116],.067,iron);
      m.beam([x-.131,2.28,s*1.129],[x-.29,2.28,s*1.19],.059,bronze);
      m.beam([x-.29,2.28,s*1.19],[x-.29,1.942,s*1.23],.054,bronze);
    }
  }
  m.box(-9.42,0,12.4,1.216,1.092,2.11,soot);
  axial(m,'x',-9.78,2.724,0,1.031,9.48,0x36383f,20);
  for(const x of [-13.08,-11.66,-9.49,-7.97,-6.18])axial(m,'x',x,2.724,0,1.053,.084,0xcd8753,20);
  for(const x of [-11.54,-8.64]){
    m.disc(x,0,.424,3.38,3.988,soot,10);
    m.ring(x,0,.419,.419,3.947,.26,.26,4.069,iron,10);
  }
  m.ring(-13.72,0,.228,.228,3.59,.322,.322,4.21,soot,12);
  m.disc(-13.72,0,.353,4.18,4.25,iron,12);
  m.disc(-7.12,0,.12,3.71,3.935,bronze,8);
  for(const [x,r,d,c]of [[-14.56,.949,.24,iron],[-14.72,.798,.145,soot],[-14.82,.223,.156,bronze]])
    axial(m,'x',x,2.72,0,r,d,c,18);
  axial(m,'x',-14.59,3.88,0,.235,.4,soot,10);
  axial(m,'x',-14.81,3.88,0,.174,.09,0xffe9a0,10);
  m.box(-15.254,0,.334,2.812,.868,1.447,ruby);
  m.box(-4.63,0,2.53,2.95,1.39,3.888,soot);
  m.box(-4.643,0,2.86,3.12,3.89,4.138,iron);
  m.box(1.852,0,9.791,2.764,1.154,3.146,soot);
  m.box(1.853,0,9.96,2.95,3.112,3.246,iron);
  for(const s of both){
    panel(m,-4.57,s*1.492,1.64,2.476,3.56,glass);
    m.box(-4.57,s*1.517,.11,.106,2.49,3.6,0x554b44);
    m.box(1.826,s*1.387,9.698,.051,2.94,3.027,0x847e74);
    m.box(5.7,s*.72,2.81,.2,1.18,2.01,soot);
  }
  for(let i=0;i<18;i++){
    const x=-2.28+.412*i;
    m.ring(x,.35*sin(4*i),.66,.77,3.13,.29,.3,3.49+.091*cos(i),soot,6);
  }
  for(const x of [9.49,23.34]){
    m.box(x,0,3.19,2.01,.67,1.071,iron);
    m.box(x,0,2.75,1.48,.41,.83,soot);
  }
  m.box(16.31,0,7.68,1.69,.56,1.092,0x353841);
  m.box(16.37,0,18.27,2.89,1.011,3.699,0x283b51);
  axial(m,'x',6.68,1.61,0,.305,1.19,iron,8);
  // Arch the coach roof to the cornice, then finish each end.
  const cap=(x,i)=>[x,3.676+.448*sin(PI*i/10),1.528*cos(PI*i/10)];
  for(let i=0;i<10;i++){
    m.face(cap(7.18,i),cap(25.56,i),cap(25.56,i+1),cap(7.18,i+1),i===0||i===9?0x4a6177:0x35495e);
    for(const x of [7.18,25.56])m.tri([x,3.675,0],cap(x,i),cap(x,i+1),soot);
  }
  for(const s of both){
    m.box(16.37,s*1.444,18.288,.067,2.029,2.121,0xc75041);
    m.box(16.37,s*1.445,18.29,.08,3.54,3.583,0xb3b5b2);
    for(let j=0;j<12;j++){
      const x=8.76+j*1.38;
      m.box(x,s*1.473,1.156,.078,2.229,3.535,0x192331);
      panel(m,x,1.531*s,1.01,2.33,3.42,patch(10,164,28,45),0x8b8174);
    }
    const z=2.03*s;
    for(let j=0;j<=16;j++){
      const x=-15.47+2.57*j;
      m.disc(x,z,.051,.04,.878,bronze,6);
      m.disc(x,z,.098,.849,.959,cream,7);
      if(j===16)break;
      const p=i=>[x+2.57*i,.783-.71*i*(1-i),z];
      for(let k=0;k<4;k++)m.beam(p(k*.25),p((k+1)*.25),.048,0xd8984a);
    }
  }
}
function gallery(m){
  slab(m,5.1,0,45.8,10.5,0,0xe4ded2);
  m.box(5.1,0,45.82,10.6,5.426,5.764,0xeae3d5);
  hip(m,5.1,0,46.8,11.2,5.8,.92,0x767875);
  for(const s of both){
    solid(m,5.1+22.73*s,0,.34,10.51,0,5.43,cream);
    const z=5.088*s;
    const wall=(l,r)=>solid(m,(l+r)/2,z,r-l,.32,0,5.43,0xe4ddcd);
    wall(-17.44,-14.51);wall(-11.38,4.76);wall(8.04,21.3);wall(24.44,27.64);
    for(const x of [-12.945,6.4,22.87]){
      m.box(x,z,3.31,.33,3.541,5.428,cream);
      m.rect(x,z,3.31,.33,5.43,3.54);
      m.box(x,s*5.37,3.86,.98,3.383,3.56,stone);
      for(const t of both)solid(m,x+t*1.56,s*5.106,.196,.432,0,3.44,0x79685a);
    }
    if(m.near)for(const x of [-16.18,-9.86,-7.24,-4.62,-2,.62,3.24,9.48,12.04,14.6,17.16,19.72,26.04]){
      panel(m,x,s*5.269,1.73,3.21,4.58,sash);
      m.box(x,s*5.274,1.95,.192,3.131,3.235,stone);
      m.box(x,s*4.911,2.042,.064,.599,4.361,0xc9a698);
      m.box(x,s*4.862,1.916,.047,.677,4.273,0xebe4dd);
      m.box(x-1.124,s*4.805,.186,.24,.006,5.39,0xf0e8df);
      m.face([x-.52,5.404,s*3.72],[x+.52,5.404,s*3.72],[x+.52,5.404,s*2.91],[x-.52,5.404,s*2.91],white,TEX.station,cool);
    }
    if(m.near){
      // Recessed edge lighting and reddish stone strips frame each aisle.
      m.face([-17.31,5.392,s*4.35],[27.49,5.392,s*4.35],[27.49,5.392,s*4.486],[-17.31,5.392,s*4.486],white,TEX.station,cool);
      carpet(m,5.1,4.681*s,44.66,.44,.036,0xa27b69);
    }
    carpet(m,5.1,2.11*s,41.92,.509,.037,0x946557);
  }
  steamTrain(m);
}
function courtyardInn(m){
  // Return wings of the adjacent two-storey inn face a short open yard.
  const plaster=0xe7dfc9;
  solid(m,8.48,0,6.97,13.06,-.46,7.03,plaster,TEX.stone,1.2,.63);
  m.frame(8.48,0,PI/2,()=>hip(m,0,0,14.11,8.18,7.12,1.22,0x70685d));
  for(const s of both){
    solid(m,-3.44,s*4.58,16.93,4.02,-.39,3.24,plaster);
    hip(m,-3.44,s*4.58,17.6,5.398,3.37,.875,0x676866);
    slab(m,-3.488,s*2.165,16.81,.849,.04,0x8b755e);
    m.box(-3.49,s*2.089,16.89,.165,2.852,3.172,wood);
    for(let j=0;j<5;j++){
      const x=-10.14+3.33*j;
      panel(m,x,s*2.53,1.18,.12,2.62,sash);
      m.box(x,s*2.51,1.34,.247,.07,.167,wood);
      if(!m.near)continue;
      const u=x-1.584;
      solid(m,u,s*1.955,.168,.16,.103,3.172,0x534331);
      m.box(u,s*1.955,.307,.291,.037,.31,stone);
      m.box(u,s*2.51,.212,.145,.07,3.11,wood);
      panel(m,x,s*6.628,1.112,.93,2.61,sash);
    }
  }
  if(m.near){
    slab(m,-3.8,0,16.35,3.455,-.08,0xb2a688);
    for(const s of both)m.box(3.81,s*1.24,2.292,.422,-.31,.035,stone);
    m.frame(4.952,0,PI/2,()=>panel(m,0,0,1.83,.026,2.75,sash));
  }
  m.frame(11.98,0,-PI*.5,()=>{
    for(const x of [-4.6,-1.68,1.68,4.6])for(const y of [.99,4.33])panel(m,x,.026,.99,y,y+1.83,sash);
    panel(m,0,.043,1.38,.08,2.59,sash,0xc49572);
    m.box(0,.51,2.69,1.36,2.88,3.12,stone);
  });
  slab(m,12.67,0,1.39,2.26,0,0xc3bba9);
}
export function oldWonsanStation(m){
  carpet(m,1.06,.98,42.72,53.35,-.114,0xc8c0ac,1.4);
  carpet(m,24,-7.63,12.77,36.11,-.094,0xbdb4a2,1.4);
  carpet(m,-35.86,28.16,32.81,17.76,-.094,0xd2c5aa,1.4);
  carpet(m,22,21.4,20,14,-.081,0x89a157);
  carpet(m,-14.7,30.95,12,6.48,-.09,0x8da568);
  for(const [x,z,r]of [[22.7,17.9,1.05],[28.6,21,.76],[26.1,24,.84]]){
    m.disc(x,z,.186*r,-.31,3.24*r,wood,7);
    m.ring(x,z,1.79*r,1.55*r,2.43*r,2.23*r,2.13*r,4.31*r,0x526c44,8);
    m.ring(x,z,2.21*r,2.09*r,4.28*r,.81*r,.54*r,5.91*r,0x69834b,8);
    m.rect(x,z,.38*r,.38*r,3.31*r);
  }
  ticketHall(m);
  m.frame(0,-18.7,0,()=>gallery(m));
  m.frame(-37.33,28.25,1.8*DEG,()=>courtyardInn(m));
  for(const [x,z,r]of [[-16,30.1,1.2],[-19,30.2,.93],[16,20.8,.93],[18,20.53,1.13],[23.1,18.55,1.41]]){
    bush(m,x,z,r);
  }
  if(m.near){
    m.box(-13.7,29.6,3.52,1.34,-.31,.25,stone,TEX.stone,.74,.38);
    m.rect(-13.7,29.6,3.52,1.34,1.88);
    m.ring(-13.7,29.6,1.44,.43,.26,1.21,.3,1.89,0xa9a397,7);
  }
}

// Warm limestone at street level, recessed, darker verandas above it.
// Width and depth may be swapped at a wing without reversing the eaves.
function zinc(m,x,z,w,d,y,rise,c=0xb6babc){
  if(w<d)return m.frame(x,z,PI/2,()=>zinc(m,0,0,d,w,y,rise,c));
  const l=x-w/2,b=x+w/2,p=z-d/2,q=z+d/2;
  const a=[l,y,q],e=[b,y,q],f=[b,y,p],g=[l,y,p];
  const u=[l+d*.397,y+rise,z],v=[b-d*.397,y+rise,z];
  m.box(x,z,w-.28,d-.24,y-.5,y-.064,0xe3dcca);
  const bars=m.near?Math.ceil(w/1.1):8;
  m.wall(a,e,u,v,c,TEX.tile,bars,2);
  m.wall(f,g,v,u,c,TEX.tile,bars,2);
  m.tri(e,f,v,c,TEX.tile);m.tri(g,a,u,c,TEX.tile);
  m.box(x,z,v[0]-u[0]+.32,.35,y+rise-.11,y+rise+.15,0xe8e5dd);
  if(!m.near)return;
  for(const [i,j]of [[a,u],[g,u],[e,v],[f,v]])m.beam(i,j,.223,white);
  for(const s of both){
    m.box(x,z+s*d*.5,w,.176,y-.31,y-.01,white);
    m.box(x+s*w*.5,z,.199,d,y-.31,y-.016,white);
  }
}
function frontRail(m,x,z,w,y,h,n){
  const d=w/n;
  m.box(x,z,w,.258,y+h-.13,y+h,white);
  if(m.near){
    for(let i=0;i<n;i++)panel(m,x-w/2+d*(i+.5),z,d+.009,y+.01,y+h-.082,balcony);
    for(let i=0;i<=n;i++){
      const u=x-w/2+d*i;
      m.box(u,z,.355,.387,y,y+h+.057,0xe7dfd4);
      m.box(u,z,.453,.488,y+h+.029,y+h+.133,white);
    }
  }else m.box(x,z,w,.207,y,y+h-.096,0xdbd4c6);
  m.rect(x,z,w,.343,y+h,y-.02);
}
function arch(m,x,z,w,y,h,d){
  // Segmented architrave and deep soffit above a clear span.
  const steps=m.near?12:5;
  const xy=(i,r,b=0)=>{
    const t=i/steps*2-1;
    return [x+t*w/2,y+h*(1-t*t)+r,z-b];
  };
  const top=i=>[xy(i,0)[0],y+h+.56,z-.195];
  for(let i=0;i<steps;i++){
    const a=xy(i,0),b=xy(i+1,0);
    m.face(a,b,xy(i+1,.31),xy(i,.31),i%2?white:0xeae5d9);
    m.face(xy(i,0,d),xy(i+1,0,d),b,a,0xdbd1bc);
    m.face(xy(i,.23,.195),xy(i+1,.23,.195),top(i+1),top(i),0xaba497);
    if(m.near)m.face(xy(i,.284),xy(i+1,.284),xy(i+1,.39),xy(i,.39),cream);
  }
}
function gullLobby(m){
  slab(m,0,46.79,22.04,15.16,.32,0xc8bfab);
  steps(m,0,54.37,22.04,.32,2);
  carpet(m,0,46.85,11.22,15,.35,0xcaad8d,2.82);
  m.box(0,46.78,22.17,15.52,5.08,6.49,0xada79b,TEX.stone,1.57,.65);
  m.rect(0,46.78,22.1,15.52,6.5,4.03);
  m.box(0,46.78,22.74,15.86,6.44,6.68,white);
  m.box(0,53.72,11.23,1.81,4.91,6.98,0xb6ab99);
  m.box(0,53.69,11.59,2.02,6.97,7.28,white);
  m.box(0,54.68,7.08,.26,5.16,6.81,0x544a3f);
  panel(m,0,54.83,6.99,5.206,6.726,gull);
  for(const s of both){
    for(const x of [5.426,10.365])for(const z of [40.95,47.22,53.53]){
      solid(m,x*s,z,1.125,1.322,.32,5.55,0xb9b2a3,m.near?TEX.stone:0,1.16,.355);
      if(m.near){
        m.box(x*s,z,1.36,1.5,.31,.63,0x948a7a);
        m.box(x*s,z,1.29,1.471,4.61,4.88,cream);
          if(z>53)panel(m,x*s,z+.686,1.113,.608,4.63,uplight);
          panel(m,x*s,z+.727,.38,.61,.88,cool);
      }
    }
    arch(m,7.89*s,54.37,4.12,4.01,.609,1.03);
    if(m.near){
      for(const z of [42.11,49.02]){
        const x=s*9.107;
        m.ring(x,z,.49,.49,.34,.64,.64,1.06,0xb59e7e,8);
        m.ring(x,z,.6,.6,1.04,.36,.36,2.18,0x527243,7);
        m.rect(x,z,1.12,1.12,2.17);
      }
      for(const x of [4.51,6.3]){
        m.disc(s*x,52.15,.223,.32,4.97,0xd4b586,8);
        m.disc(s*x,52.15,.351,.31,.77,stone,8);
        m.rect(s*x,52.15,.47,.47,4.97);
      }
    }
  }
  arch(m,0,54.54,9.96,4.06,.52,1.14);
  m.box(0,39.214,21.87,.577,4.4,5.278,0xc1b198);
  if(m.near){
    panel(m,0,39.537,19.76,4.62,4.818,amber);
    for(const x of [-5.46,5.46])m.box(x,46.74,.53,14.38,4.815,5.231,0xb99f76);
    for(const z of [43.68,49.31]){
      m.disc(0,z,.94,4.664,5.017,bronze,12);
      m.face([-.54,4.63,z+.51],[.54,4.63,z+.51],[.54,4.63,z-.51],[-.54,4.63,z-.51],cream,TEX.station,amber);
    }
  }
  for(let j=-2;j<=2;j++)panel(m,j*2.17,39.269,2.167,.333,4.376,doors);
  for(let j=-2;j<=2;j++){
    const z=46+j*2.74;
    m.face([-4.61,5.03,z+.18],[4.61,5.03,z+.18],[4.61,5.03,z-.18],[-4.61,5.03,z-.18],trim,TEX.station,amber);
  }
}
function lodge(m,x,front,w,d,floors,n,centre=false){
  const z=front-d/2,H=4.78,step=3.79,h=H+step*floors;
  const clay=centre?0xbd9374:0xc39575;
  solid(m,x,z,w,d,H-.021,h,clay,TEX.office,4.41,step);
  zinc(m,x,z+.86,w+3.49,d+4.89,h+.72,centre?2.94:2.46);
  const v=front+2.56,bay=w/n;
  m.rect(x,front+1.36,w+.68,2.886,h,H-.026);
  if(m.near)for(const s of both){
    const bays=Math.round(d/4.8),span=d/bays;
    m.frame(x+w*.5*s,z,-s*PI/2,()=>{
      for(let j=0;j<floors;j++)for(let i=0;i<bays;i++){
        const u=span*(i+.5)-d*.5,y=H+step*j;
        panel(m,u,.067,span-.047,y+.271,y+3.718,windowBay,0xd6a585);
      }
      for(let j=-1;j<=1;j++)m.box(j*(d/2-.37),.062,.296,.418,H,h,cream);
    });
  }
  for(let j=0;j<floors;j++){
    const y=H+j*step;
    m.box(x,front+.72,w+2.04,4.16,y,y+.268,trim);
    for(let i=0;i<n;i++){
      const u=x-w/2+bay*(i+.5);
      panel(m,u,front+.056,bay-.43,y+.35,y+3.608,windowBay,0xdaaf89);
      if(m.near)panel(m,u,v,bay-.08,y+.26,y+1.22,balcony);
    }
    if(m.near){
      m.box(x,front+2.446,w+.72,.321,y+1.125,y+1.273,white);
      m.box(x,z-d/2-.161,w+.22,.491,y+.063,y+.282,cream);
      for(const s of both)m.box(x+s*w/2,z,.419,d+.17,y+.089,y+.291,white);
    }
    if(j===floors-1||!m.near){
      m.box(x,v,w+.74,.285,y+step-.61,y+step-.177,white);
    }
  }
  for(let i=0;i<=n;i++){
    const u=x-w/2+bay*i;
    m.box(u,v-.09,.516,.582,H,h+.27,white);
    if(m.near){
      const p=i===0?-1:i===n?1:0;
      m.box(u+(p||1)*.376,v-.223,.203,.231,H,h-.49,0xe6d4b9);
      m.box(u,v-.07,.861,.806,h-.77,h-.347,cream);
      panel(m,u,v+.239,.478,h-1.941,h-.736,cornice);
      if(i<n)arch(m,u+bay/2,v+.104,bay-.31,h-1.18,.48,.51);
    }
  }
  m.box(x,front+1.37,w+1.27,3.8,h-.31,h+.34,0xe8deca);
  panel(m,x,v+.755,w+.73,h-.087,h+.152,amber);
  if(centre){
    m.disc(x,z+.7,.152,h+3.49,h+5.29,iron,7);
    m.disc(x,z+.7,.21,h+5.24,h+5.54,0xd0b670,7);
  }
}
function terraceStair(m,x){
  const w=5.57,h=4.78,z=31.6,n=27,d=.465,r=n*d;
  if(m.near){
    for(let i=0;i<n;i++){
      const v=z+(i+.5)*d,y=h*(n-i-1)/n;
      slab(m,x,v,w,d,y,i%2?0xc6c0b5:0xd6d0c5);
      carpet(m,x,v+.167,w,.11,y+.017,white);
    }
  }else m.face([x-w/2,0,z+r],[x+w/2,0,z+r],[x+w/2,h,z],[x-w/2,h,z],cream);
  for(const s of both){
    const u=x+s*w*.5,a=[u,h+1.06,z],b=[u,1.06,z+r];
    m.beam(a,b,.301,white);
    m.rect(u,z+r/2,.328,r,h+1.06);
    for(const k of both){
      const q=u+k*.16;
      m.face([q,-.23,z],[q,-.23,z+r],[q,.98,z+r],[q,h+.98,z],0xc9c1b5);
    }
    for(let i=0;i<=(m.near?4:1);i++){
      const t=i/(m.near?4:1),y=1.06+h*(1-t),v=z+r*t;
      m.box(u,v,.62,.58,y-1.36,y+.11,stone);
      m.box(u,v,.7,.663,y+.1,y+.231,white);
    }
  }
}
function terraceHotel(m){
  // The lower arcade, both outside wings and the forecourt porch occupy
  // different depths. The cut-outs at each side of the stairs stay open.
  const h=4.78;
  m.box(0,6.58,26,65.24,-.47,h,0xc4bcb0,TEX.stone,2.31,.83);
  m.rect(0,6.58,26,65.24,h);
  m.tread(0,24.7,26,29,h);
  if(m.near)carpet(m,0,29.59,25.52,18.61,h+.023,0xd9cfc2,3.8);
  frontRail(m,0,38.88,25.76,h,1.12,7);
  for(const s of both){
    const side=s*44.3;
    m.box(s*16.2,2.8,6.418,57.6,-.46,h,0xc7bfae,TEX.stone,2.46,.79);
    m.box(side,9.46,49.84,53.12,-.46,h,0xc7bfb0,TEX.stone,2.31,.83);
    m.tread(s*16.2,20.9,6.4,21.4,h);
    m.tread(side,23.11,49.8,25.82,h);
    if(m.near)carpet(m,side,30.79,48.87,9.62,h+.024,0xcac3b6,3.8);
    m.rect(side,-3.45,49.8,27.3,h);
    m.rect(s*16.2,-7.91,6.4,36.22,h);
    solid(m,s*59.48,-22.02,39.61,9.96,-.35,h,stone);
    solid(m,s*76.57,-7.92,14.745,37.86,-.43,9.13,cream,TEX.office,4.15,4.51);
    zinc(m,s*76.57,-7.92,15.89,39.3,9.52,1.82);
    terraceStair(m,s*16.2);
    frontRail(m,side,35.86,49.25,h,1.13,13);
    m.frame(s*69.03,23.01,PI/2,()=>frontRail(m,0,0,25.56,h,1.13,7));
    m.frame(s*19.57,33.7,PI/2,()=>frontRail(m,0,0,4.37,h,1.13,2));
    m.frame(s*12.84,35.2,PI/2,()=>frontRail(m,0,0,7.25,h,1.11,2));
    const n=12,d=49.8/n;
    for(let i=0;i<n;i++){
      const u=side-24.9+d*(i+.5);
      panel(m,u,36.08,d-.016,.177,4.66,windowBay);
      if(m.near){
        m.box(u-d*.5,36.19,.51,.804,-.23,4.73,0xc5beae,TEX.stone,1,.594);
        m.box(u-d*.5,36.19,.822,1.01,4.17,4.46,white);
        panel(m,u-d*.5,36.618,.492,.184,4.165,uplight);
        panel(m,u-d*.5,36.64,.351,.055,.215,cool);
      }
    }
    m.box(side,36.245,50.13,.93,4.465,4.777,white);
    lodge(m,s*54,24.09,25.54,48.02,3,5);
    lodge(m,s*29.03,9.97,21.57,26.14,3,5);
    // Edge of the accessible balcony beside the wings.
    m.frame(s*67.05,16.8,PI/2,()=>frontRail(m,0,0,13.11,h,1.13,3));
    frontRail(m,s*68.19,10.38,2.01,h,1.13,1);
    frontRail(m,s*40.48,10.39,1.39,h,1.14,1);
  }
  lodge(m,0,17.03,36.22,42.16,4,8,true);
  gullLobby(m);
}

// The park has two parallel paths. A low undulating white border follows
// the beach, with regular breaks for access from either side.
function along(m,a,b,fn){
  const x=b[0]-a[0],z=b[1]-a[1];
  m.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(z,x),()=>fn(Math.hypot(x,z)));
}
function promenade(m,path){
  const normals=[];
  for(let i=1;i<path.length;i++){
    const dx=path[i][0]-path[i-1][0],dz=path[i][1]-path[i-1][1],l=Math.hypot(dx,dz);
    normals.push([-dz/l,dx/l]);
  }
  // Miter the lane lines so they continue around the curved apron.
  const cross=path.map(([x,z],i)=>{
    const [a,b]=normals[max(0,i-1)],[c,d]=normals[min(i,normals.length-1)];
    const q=1+a*c+b*d;
    return (t,h)=>[x+(a+c)*t/q,h,z+(b+d)*t/q];
  });
  for(let k=1;k<path.length;k++){
    const l=cross[k-1],r=cross[k];
    const stripe=(u,v,y,c)=>m.face(l(v,y),r(v,y),r(u,y),l(u,y),c);
    // Keep the existing 2.1 m OSM footway as the centre strip. The grid
    // below it is 4 cm above the beach, the mapped path is at 7.5 cm.
    if(m.near){
      const w=Math.hypot(path[k][0]-path[k-1][0],path[k][1]-path[k-1][1]);
      m.wall(l(5.37,-.113),r(5.37,-.113),l(-5.37,-.113),r(-5.37,-.113),0xd3cfc3,TEX.paving,w/.94,15);
    }else stripe(-5.37,5.37,-.113,0xc8bbae);
    stripe(-5.29,-2.59,-.078,0x9c605c);
    if(!m.near)continue;
    stripe(-3.997,-3.887,-.054,cream);
    along(m,path[k-1],path[k],w=>{
      const count=max(1,Math.floor((w-3)/5.11)),d=(w-3)/count;
      for(let i=0;i<count;i++){
        if(i%5===3)continue;
        const a=i*d-w/2+1.5;
        const pt=(j,s,t)=>[a+d*j/6,.04+.79*sin(PI*j/6)**2+t,5.11+s*.161];
        for(let j=0;j<6;j++){
          for(const s of both)m.face(pt(j,s,-.25),pt(j+1,s,-.25),pt(j+1,s,0),pt(j,s,0),0xe1ded1);
          m.face(pt(j,1,0),pt(j+1,1,0),pt(j+1,-1,0),pt(j,-1,0),white);
        }
        const end=j=>m.face(pt(j,1,-.25),pt(j,-1,-.25),pt(j,-1,0),pt(j,1,0),cream);
        if(i===0||i%5===4)end(0);
        if(i===count-1||i%5===2)end(6);
        // The troughs are ankle high, only the raised span blocks a walker.
        m.rect(a+d/2,5.11,d*.708,.324,.83);
      }
    });
  }
}
function pine(m,x,z,r){
  if(m.near)m.box(x,z,.21*r,.227*r,-.41,3.95*r,0x775645);
  m.rect(x,z,.25*r,.26*r,3.95*r);
  if(!m.near){
    m.face([x-.165,-.35,z],[x+.165,-.35,z],[x+.117,2.53*r,z],[x-.117,2.53*r,z],wood);
    m.face([x,-.35,z-.165],[x,-.35,z+.165],[x,2.53*r,z+.117],[x,2.53*r,z-.117],wood);
    m.ring(x,z,1.97*r,1.99*r,2.09*r,.81*r,.86*r,4.88*r,0x516842,5);
    return;
  }
  const shift=x*.23+z*.6;
  for(let i=0;i<4;i++){
    const a=shift+i*2.63,t=(2.61+i*.497)*r;
    const u=x+(1.32-i*.305)*r*cos(a),v=z+(1.32-i*.305)*r*sin(a);
    m.beam([x,t-r,z],[u,t,v],.149*r,0x6e5544);
    // Flattened windward pine boughs with lighter, uneven top growth.
    const spread=1.34-i*.076;
    const tip=[u+r*.16,t+.829*r,v+r*.047],root=[u,t-.25*r,v];
    const p=(j,h)=>{
      const q=a+j*PI/3,w=r*spread*(.98+.105*sin(3*q))*(h?.595:1);
      return [u+w*cos(q),t+r*(h?.595:0)+.113*r*sin(q*2),v+.83*w*sin(q)];
    };
    for(let j=0;j<6;j++){
      const b=p(j,0),c=p(j+1,0),d=p(j+1,1),e=p(j,1);
      m.tri(root,b,c,0x304939);
      m.face(b,c,d,e,i%2?0x455f44:0x4c6a43);
      m.tri(tip,d,e,i%2?0x637c47:0x6f8550);
    }
  }
}
function lantern(m,x,z){
  if(!m.near)return;
  m.box(x,z,.344,.36,-.39,.81,iron);
  m.box(x,z,.149,.15,.78,6.42,iron);
  m.rect(x,z,.334,.35,6.42);
  for(const s of both){
    m.beam([x,5.96,z],[x+s*1.27,7.19,z],.094,iron);
    m.beam([x+s*1.27,7.19,z],[x+s*2.06,7.33,z],.096,iron);
    m.box(x+s*2.01,z,.682,.25,7.19,7.367,iron);
    for(const t of both)panel(m,x+s*2.01,z+t*.154,.61,7.15,7.27,amber);
  }
}
function bandstand(m){
  // The mapped core stays at (3.4,136.45). Its estimated colonnade is
  // set inland so both paths round the apron clear of the corner steps.
  slab(m,0,0,40.16,33.69,0,0xc3b7a3);
  slab(m,0,0,38.71,32.21,.16,0xdbd5c8);
  m.frame(1.4,10.45,0,()=>{
    solid(m,0,0,16.17,8.223,.15,4.31,cream,TEX.office,3.93,4.21);
    if(m.near)for(const s of both){
      panel(m,0,s*4.16,4.5,.32,3.53,doors);
      for(const t of both)panel(m,t*5.11,s*4.16,4.38,.78,3.66,glass);
    }
  });
  m.box(0,0,38.07,31.8,4.228,4.67,white);
  m.rect(0,0,38.07,31.8,8.95,4.228);
  m.box(0,.337,32.73,26.25,4.66,8.898,0x758894,TEX.glass,1.89,4.27);
  zinc(m,0,0,41,33.04,9.12,3.34,0x697682);
  for(const s of both){
    const z=s*15.34;
    for(let i=-4;i<4;i++){
      const x=(i+.5)*5.232;
      solid(m,x,z,.547,.59,.15,8.904,white);
      if(m.near){
        m.box(x,z,.82,.88,.13,.58,stone);
        m.box(x,z,.868,.883,3.87,4.247,cream);
      }
    }
    frontRail(m,0,z+s*.349,36.75,4.65,.993,8);
    for(let i=-2;i<=2;i++)solid(m,s*18.31,i*5.12,.57,.61,.15,8.81,cream);
    m.frame(s*18.38,0,PI/2,()=>frontRail(m,0,0,30.41,4.658,1.0,6));
    if(m.near){
      for(const [u,v,a,n]of [[0,.337+13.16*s,s>0?0:PI,6],[16.41*s,.337,-s*PI/2,5]]){
        m.frame(u,v,a,()=>{
          for(let j=0;j<n;j++)panel(m,(j-(n-1)/2)*5.218,0,5.063,4.805,8.449,glass,0x979ca1);
        });
      }
      for(const v of [-6.51,6.51])bench(m,s*14.61,v,3.24,.16);
      for(const u of [-11.31,0,11.31])panel(m,u,z+s*.58,10.23,4.27,4.43,amber);
    }
  }
}
export function kalmaSeagull(m){
  carpet(m,2,49.22,148.18,56.1,-.121,0xb8ae9f,4.92);
  carpet(m,2,65.41,42.73,23.12,-.08,0xc2b3a2,3.63);
  m.frame(2,0,0,()=>terraceHotel(m));
  const path=[[-344.03,117.938],[-133.1,116.18],[-45.6,115.6],[-38.9,129.8],[-30.3,140.9],[-20.5,150.1],
    [-5.9,154.8],[10.9,155],[26.8,147.4],[38.8,135.9],[50.2,114.8],[117,115.84]];
  if(m.near){
    for(let j=2;j<path.length-1;j++){
      const [x,z]=path[j-1],[u,v]=path[j];
      m.tri([2,-.143,99.3],[x,-.143,z],[u,-.143,v],0xc8b8aa);
    }
    carpet(m,2.1,106,93.42,15.31,-.114,0xcabdb1,2.8);
    for(const s of both){
      for(let j=0;j<6;j++){
        const x=2+s*(19+.81*j);
        m.disc(x,52.1,.061,-.26,8.95,0xc9c9bd,6);
        m.disc(x,52.1,.12,8.84,9.14,bronze,6);
      }
      m.rect(2+21.02*s,52.1,4.26,.174,8.9);
    }
  }
  promenade(m,path);
  if(m.near)for(let j=0;j<7;j++){
    const x=-142.4-j*29.56;
    pine(m,x,104.37+.29*j,.854+.155*sin(j*3.67));
    if(j%2===0)lantern(m,x+3.15,107.24+.29*j);
  }
  m.frame(2,126,0,()=>bandstand(m));
  for(const s of both){
    for(const x of [32.2,61.3])lantern(m,2+s*x,70.65);
    for(const x of [43.51,52.49,61.53]){
      carpet(m,2+s*x,55.71,7.78,15.34,-.063,0x819c58);
      pine(m,2+s*x,58.18,1.08+.12*sin(x*s));
      if(m.near)bush(m,2+s*x,49.77,.935);
      if(m.near)bush(m,2+s*(x+.88),61.94,1.107);
    }
    carpet(m,2+s*82.3,103.7,56.57,11.64,-.086,0x879c5f);
    for(let j=0;j<6;j++){
      const x=2+s*(56.03+10.13*j);
      pine(m,x,102.75+1.05*cos(j),.85+.24*sin(j+1.4*s));
      if(j%3===0)lantern(m,x+2.77,105.87);
    }
  }
}

// Ulmilbong. Keep the curtain wall plumb and move the two interruptions
// in the balcony lips by one bay at each level. The exposed blue bands
// then spiral continuously around the shaft when seen from either shore.
function glassDrum(m,y,r,h,c,n=24){
  const p=(i,t)=>[r*cos(TAU*i/n),t,r*sin(TAU*i/n)];
  for(let i=0;i<n;i++){
    const uv=patch(3+47*(i%4),156,46,59);
    m.face(p(i+1,y),p(i,y),p(i,y+h),p(i+1,y+h),c,TEX.station,uv);
  }
}
function skyRoom(m,h){
  const n=m.near?36:12;
  m.ring(0,0,18.19,18.19,h-.16,20.36,20.36,h+.49,0xb9c8c9,n,null);
  m.ring(0,0,20.36,20.36,h+.49,20.3,20.3,h+1.54,white,n,0xbfc4c5);
  glassDrum(m,h+1.39,11.88,3.47,0xbfd8ed,n);
  m.ring(0,0,12.03,12.03,h+4.77,11.39,11.39,h+5.61,cream,n);
  m.ring(0,0,7.05,7.05,h+5.41,7.73,7.73,h+7.03,0x889aa5,n,null);
  m.ring(0,0,7.73,7.73,h+7.03,10.62,10.62,h+8.16,white,n);
  glassDrum(m,h+8.15,10.38,3.15,0x9eb1cb,n);
  const profile=m.near?[[10.61,11.12],[10.93,11.71],[9.74,13.36],[7.42,14.67],[4.25,15.36],[1.29,15.62]]
    :[[10.61,11.12],[10.93,11.71],[7.42,14.67],[1.29,15.62]];
  for(let i=1;i<profile.length;i++){
    const [r,y]=profile[i-1],[d,t]=profile[i];
    m.ring(0,0,r,r,h+y,d,d,h+t,i<2?white:0xcbd3d5,n,i===profile.length-1?0xb5bec5:null);
  }
  for(const s of both){
    m.beam([s*16.03,h+1.41,0],[s*18.26,h+11.27,.21],.39,0xdfdcd5);
    if(!m.near)continue;
    m.disc(s*17.42,1.38,.128,h+1.5,h+12.22,0xd1d1ce,7);
    m.box(s*17.47,1.38,.59,.63,h+11.38,h+12.02,0x688498);
  }
  if(m.near)for(let i=0;i<16;i++){
    const x=cos(i*PI/8),z=sin(i*PI/8);
    m.beam([x*11.53,h+1.61,z*11.53],[x*15.52,h+4.74,z*15.52],.185,trim);
  }
}
function spiral(m){
  const near=m.near,n=near?36:18,levels=27,H=12.36,step=3.34,r=17.36;
  const p=(i,y,q)=>[q*cos(i*TAU/n),y,q*sin(i*TAU/n)];
  const plates=[0,1,2,3].map(i=>patch(3+47*i,157,46.1,56.9));
  for(let j=0;j<levels;j++){
    const y=H+step*j,t=y+step;
    for(let i=0;i<n;i++){
      const k=(i*(near?1:2)+j+2)%18,cut=k<3;
      const v=i+1,uv=plates[(i+j)%4];
      m.face(p(v,y,r),p(i,y,r),p(i,t,r),p(v,t,r),cut?0x97b8d6:0xe1f0f8,TEX.station,uv);
      if(cut)continue;
      const edge=19.32,rim=19.05;
      const a=p(i,y,edge),b=p(v,y,edge),c=p(v,y+.375,edge),d=p(i,y+.375,edge);
      if(!near){
        m.face(b,a,p(i,y+.57,edge),p(v,y+.57,edge),0xfaf3df);
        continue;
      }
      m.face(b,a,d,c,white,TEX.station,cool);
      m.face(p(i,y,r),p(v,y,r),b,a,0x8d9aa4);
      m.face(c,d,p(i,y+.375,r),p(v,y+.375,r),0xb4b7b5);
      m.face(p(v,y+.379,rim),p(i,y+.379,rim),p(i,y+1.26,rim),p(v,y+1.26,rim),0xb9cdd4,TEX.station,uv);
      if(k===3||k===n/2-1){
        const l=k===3?i:v;
        m.face(p(l,y,r),p(l,y,edge),p(l,y+1.29,edge),p(l,y+1.29,r),white);
        m.face(p(v,y+.399,rim+.021),p(i,y+.399,rim+.021),p(i,y+.683,rim+.021),p(v,y+.683,rim+.021),trim,TEX.station,amber);
      }
    }
  }
  skyRoom(m,H+levels*step);
}
function porteCochere(m){
  slab(m,0,48.64,30.81,11.53,.48,0xcfbfaa);
  steps(m,0,54.405,30.81,.48,3);
  carpet(m,0,48.7,18.4,11.28,.506,0xe5d9be,1.62);
  for(let i=-2;i<3;i++){
    const x=i*2.48;
    m.box(x,42.969,2.523,.34,.47,4.84,0xba9d71);
    panel(m,x,43.175,2.43,.526,4.76,doors);
  }
  m.rect(0,42.94,12.47,.48,4.87);
  for(const s of both){
    for(const z of [46.42,51.25]){
      const x=s*(z>50?10.42:12.89);
      m.ring(x,z,.552,.552,.474,.724,.724,5.66,cream,10);
      m.rect(x,z,1.13,1.13,5.66);
      if(m.near){
        m.disc(x,z,.636,.472,1.04,bronze,10);
        m.disc(x,z,.81,5.09,5.378,bronze,10);
      }
    }
    if(!m.near)continue;
    for(let j=0;j<4;j++){
      const x=s*(13.88-j*.167),z=48.13+j*1.262;
      m.ring(x,z,.341,.318,.483,.487,.488,1.07,0x958b79,7);
      m.ring(x,z,.457,.46,1.08,.323,.35,1.87+.166*sin(j),0x749155,7);
    }
    m.rect(s*13.64,50.03,1.36,4.76,1.975);
  }
  const n=m.near?32:16;
  m.ring(0,47.78,16.35,7.97,5.43,17.09,8.63,5.936,0xb9a584,n);
  m.ring(0,47.78,17.09,8.63,5.94,17.06,8.63,6.62,white,n,null);
  m.ring(0,47.78,15.81,7.868,6.581,15.3,7.41,7.191,0xbcc5cc,n);
  m.rect(0,48,31.65,16.21,7.19,5.4);
  m.box(0,55.227,10.98,1.112,5.83,8.72,0xd4bb93);
  panel(m,0,55.825,10.76,5.972,8.579,tower);
  if(m.near)for(const z of [45.32,48.18,51.04,53.9]){
    m.face([-8,5.379,z+.178],[8,5.379,z+.178],[8,5.379,z-.178],[-8,5.379,z-.178],trim,TEX.station,amber);
  }
}
function podium(m){
  const pearl=0xe5dbcd;
  solid(m,-5.831,24.574,93.13,36.605,-.49,10.57,0xabb4c0,TEX.glass,1.97,5.01);
  solid(m,-29.351,-10.503,43.816,33.629,-.42,11.94,pearl,TEX.office,3.6,3.95);
  solid(m,-5.864,-4.117,3.253,20.849,-.36,10.34,stone,TEX.panel,1.44,1.13);
  solid(m,-54.226,7.889,4.47,35.576,-.36,8.68,pearl,TEX.office,4.56,4.15);
  solid(m,32.86,-7.304,12.79,27.18,-.49,8.88,0xb4b0a1,TEX.office,3.19,4.47);
  // The rear return stops short of the 2.48 m tram mast offset.
  solid(m,48.51,-26.68,36.413,11.637,-.45,7.08,pearl,TEX.panel,2.63,1.22);
  m.box(-5.81,24.631,94.94,38.432,10.42,11.334,white);
  m.box(48.48,-26.72,37.08,11.96,7.064,7.409,white);
  m.box(32.851,-7.16,13.96,27.28,8.827,9.31,cream);
  m.box(-28.33,3.816,45.96,60.827,11.251,12.36,0xd2d1c9);
  for(const s of both){
    const x=40.73*s-5.762;
    m.box(x,42.701,10.48,1.094,-.433,10.568,pearl,TEX.stone,2.1,.78);
    m.box(x,43.304,10.36,.299,5.311,9.222,0x657f91,TEX.glass,1.47,4.38);
    m.box(x,43.441,9.798,.336,.228,4.328,0x8b96a1,TEX.glass,2.8,4);
    m.box(x,43.47,11.42,1.06,4.475,4.933,white);
    if(m.near)for(let i=-4;i<=4;i++)
      m.box(x+i*1.133,43.714,.164,.31,4.85,9.684,white);
  }
  if(m.near)for(const [a,b,n] of [[-40.97,-29.31,4],[-11.41,29.72,14]]){
    const d=(b-a)/n;
    for(let i=0;i<=n;i++){
      const x=a+i*d;
      m.box(x,43.032,.236,.565,.027,10.353,0xe4d9be);
      if(i<n){
        const u=x+.5*d;
        panel(m,u,42.935,d-.017,.41,4.561,i%4===0?doors:glass,0xedf2f4);
        panel(m,u,42.93,d-.066,4.989,10.14,patch(7+i%4*36,157,43,60));
      }
    }
  }
  m.rect(-5.796,43.101,93.16,.509,10.395);
  m.box(-5.802,43.195,93.48,.569,4.56,5.049,cream);
  if(m.near){
    panel(m,-5.83,43.501,93.18,4.73,4.901,amber);
    panel(m,-5.83,43.882,94.07,10.63,10.849,cool);
  }
  m.frame(-20.36,0,0,()=>porteCochere(m));
  m.frame(-28.26,3.78,0,()=>spiral(m));
}

function parasol(m,x,z,aqua){
  // Only the central pole and the recliners impede movement below the
  // canopy. The open aisle continues between every two rows.
  const roof=aqua?0x56c9cd:0x71b9c5,n=m.near?8:6;
  const p=(i,r,h)=>[x+r*cos(TAU*i/n),h,z+r*sin(TAU*i/n)];
  if(m.near)m.box(x,z,.102,.119,-.47,2.57,cream);
  m.rect(x,z,.148,.146,2.58);
  for(let i=0;i<n;i++){
    const c=i%2?roof:white;
    m.tri([x,2.639,z],p(i+1,1.96,2.092),p(i,1.96,2.092),c);
    if(m.near)m.face(p(i,1.96,2.086),p(i+1,1.96,2.086),p(i+1,1.96,1.945),p(i,1.96,1.945),tint(c,.87));
  }
  if(!m.near)return;
  for(const s of both){
    const u=x+.806*s;
    const p=(a,b,h)=>[u+a,h,z+b];
    carpet(m,u,z+.391,.652,1.45,.148,white);
    carpet(m,u,z+.428,.553,1.271,.174,tint(roof,.94));
    m.face(p(-.331,-.34,.148),p(.331,-.34,.148),p(.331,-.925,.59),p(-.331,-.925,.59),white);
    for(const a of [-.329,.329]){
      m.face(p(a,-.929,.589),p(a,-.34,.149),p(a,-.34,.054),p(a,-.946,.51),cream);
      m.face(p(a,-.352,.15),p(a,1.107,.15),p(a,1.107,.05),p(a,-.352,.05),white);
      for(const b of [-.204,.912])m.face(p(a,b-.046,.07),p(a,b+.046,.07),p(a,b+.11,-.256),p(a,b,-.256),cream);
    }
    m.face(p(-.33,1.114,.147),p(.33,1.114,.147),p(.33,1.114,.048),p(-.33,1.114,.048),white);
    m.rect(u,z+.144,.681,2.01,.59);
  }
}
function cabins(m,x,z){
  solid(m,x,z,28.66,5.73,-.39,3.284,cream);
  m.box(x,z,29.35,6.34,3.24,3.564,white);
  m.box(x,z,28.633,5.726,3.54,3.661,0xb5baa9);
  if(!m.near)return;
  for(const s of both)for(let i=-5;i<=5;i++){
    const u=x+i*2.58;
    panel(m,u,z+2.906*s,1.65,.028,2.654,doors,i%2?0xa9cfc1:0xd7c69d);
    m.box(u,z+2.94*s,1.994,1.014,2.67,2.853,0x58afbc);
    m.box(u-1.25,z+2.77*s,.221,.625,-.24,3.304,white);
  }
}
function myongsasimni(m){
  // Both pieces meet at the same OSM footway, 344 m south of the gull.
  const path=[[-144,121.04],[-121.51,119.38],[-18.39,114.86],[104.01,115.42],[214.73,115.51],[240.18,115.392]];
  promenade(m,path);
  for(const s of both){
    const x=s<0?-82.5:74.4;
    cabins(m,x,129.727);
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      const u=x+(i-2.5)*9.51+j*.54,z=141.58+j*9.27;
      parasol(m,u,z,(i+j)%3!==1);
    }
    for(let j=0;j<6;j++){
      const u=x+(j-2.5)*12.71,z=102.14+.62*sin(j*2.31);
      pine(m,u,z,.83+.19*cos(j*4.13));
      if(j%3===0)lantern(m,u-3.78,z+2.1);
    }
  }
  if(m.near){
    for(const x of [-116.3,-67.13,-42.26,8.06,37.38,65.31,102.77,134.12,165.38,197.7,226.1]){
      pine(m,x,106.26+.46*sin(x),.94+.19*sin(x));
      if(x>113)lantern(m,x+4.51,103.64);
    }
    for(const [x,w]of [[-80,88],[76,108],[183.2,101.7]]){
      carpet(m,x,102.24,w,8.39,-.094,0x8b995a);
      carpet(m,x,102.46,w-2,1.021,-.07,0xc8b891);
    }
  }
}
export function ulmilbongHotel(m){
  carpet(m,-7.8,60.7,101.5,36.26,-.108,0xc8b7a2,4.2);
  carpet(m,-20.31,67.58,23.85,22.26,-.068,0xb9947f,2.81);
  podium(m);
  for(const x of [-46.63,7.2,29.6]){
    const r=x>0?8.16:6.7;
    if(m.near){
      m.disc(x,61.46,r,-.36,.189,stone,14);
      m.disc(x,61.46,r-.29,.156,.305,0x81a256,14);
      m.ring(x,61.46,r,.998*r,.192,r-.17,r-.167,.483,0xbdb4a2,14,null);
    }else m.disc(x,61.46,r,-.36,.375,0x81a256,8);
    m.block(Array.from({length:14},(_,i)=>[x+r*cos(TAU*i/14),61.46+r*sin(TAU*i/14)]),.49);
    pine(m,x,61.46,1.284);
    if(m.near){
      for(let i=0;i<7;i++){
        const a=TAU*i/7;
        bush(m,x+cos(a)*(r-1.371),61.46+sin(a)*(r-1.371),.969);
      }
      for(const s of both){
        const u=x+r*.329*s;
        m.ring(u,61.38,1.566,1.91,.307,1.372,1.56,.578,s>0?0xc5856b:0xcd8d9b,8);
      }
    }
    lantern(m,x,73.73);
  }
  myongsasimni(m);
}
