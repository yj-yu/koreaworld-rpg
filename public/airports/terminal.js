import {checkpoint} from './checkpoint.js';
import {checkInKiosk,kioskX,kioskZ} from './kiosk.js';
import {lounge} from './lounge.js';
import {bridgeFloor,aircraftSleeve} from './bridge-detail.js';
import {hallHalf,elbow,jetX,sill,floorAt} from './boarding.js';

// Measurements are relative to the signed entrance, in metres. Keep the
// walking strip, the stepped floor and the jet's sill on the same datum.
export function terminalInterior(stand,{box,pt,label,lightbox,trim,panes,light,sleeve,security,barrier}) {
  const {t}=stand, d=t.door, H=hallHalf;
  const b=(x,z,w,l,y,h,c,m,solid)=>box(t,d+x,z,w,l,y,h,c,m,solid);
  const board=(text,x,z,y,w,h)=>{
    const p=(u,v)=>pt(t,d+x+u,z,y+v);
    b(x,z-.08,w,.12,y,h,0x142736);
    label(text,[p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h)],true);
  };
  const metal=0xa7b7bf, navy=0x203953, gold=0xf3c34b, white=0xe3e6e1;
  // Lower check-in hall and upper waiting lounge.
  b(0,12.5,H*2,13,0,.12,0xbbbebb);
  b(0,-12.5,H*2,13,0,sill,0xb8b8b0,trim,true);
  b(0,0,H*2,38,7.68,.24,white);
  for(let i=1-H;i<H;i++) {
    for(const side of [-1,1])b(i,side*12.5,.018,13,side===1 ? .122 : sill+.002,.004,0x969b9e);
  }
  for(let i=7;i<=18;i++)for(const side of [-1,1])
    b(0,i*side,H*2,.018,side===1 ? .122 : sill+.002,.004,0x969b9e);
  for(let i=-18;i<=18;i++)b(0,i,H*2,.055,7.6,.1,0x65737c);
  for(const x of [-.75,.75])for(let z=-16;z<18;z+=3)
    b(x,z,.26,1.88,7.54,.1,0xfff4d7,light);
  for(let i=0;i<20;i++) {
    const z=6-(i+.5)*.6,y=floorAt(z);
    b(0,z,4.9,.6,0,y,0x767f88);
    b(0,z+.265,4.9,.065,y,.012,0xe8d2a2);
  }
  for(const side of [-1,1]) {
    const x=side*2.43;
    b(side*(H-.05),0,.13,38,0,7.8,0xcad1d4,trim,true);
    b(side*6.75,0,8.5,12,0,sill,0xd1cec6);
    for(let i=0;i<14;i++) {
      const x=side*(2.7+i*.61);
      b(x,6.04,.53,.12,0,sill,i%2?0xaa8966:0xb09376);
    }
    b(side*6.75,18.63,8.5,.14,0,4.1,0x6997aa,panes,true);
    b(side*6.75,18.84,8.5,.14,0,3.9,0x8eb8cb,panes);
    for(const i of [2.48,4.6,6.7,8.8,10.91])b(side*i,18.92,.105,.16,0,4,metal);
    b(side*6.25,-18.5,9.5,.14,sill,4.35,0x85a6b3,panes,true);
    const p=(z,y)=>pt(t,d+x,z,floorAt(z)+y);
    trim.quad(p(-6,.96),p(6,.96),p(6,1.06),p(-6,1.06),metal);
    for(let z=-6;z<=6;z+=1.5)b(x,z,.08,.08,floorAt(z)-.12,1.17,metal);
    for(const z of [8,12,16]) {
      b(side*9.55,z,2.35,3.6,.12,1.04,navy);
      b(side*9.55,z,2.55,3.68,1.15,.08,white);
      b(side*9.35,z,.09,1.25,1.24,.72,0x204e62);
      b(side*9.4,z,.14,.23,1.2,.87,metal);
      b(side*9.28,z,.072,1.08,1.32,.55,0x3d8495,light);
      b(side*8.34,z,.07,3.53,.25,.05,0x67cdda,light);
      b(side*9.8,z,.28,2.7,4.9,.08,0xece6d8,light);
      b(side*4.6,z,.06,2.9,.13,.012,0x969996);
    }
    // Glazed gate bays, timber-lined piers and suspended light coves.
    for(const x of [1.62,3.93,6.23,8.53,10.85]){
      b(side*x,-18.37,.12,.23,sill,4.25,0x485764);
      b(side*x,-18.2,.07,.08,sill,4.19,metal);
    }
    for(const h of [.18,1.08,3.38])b(side*6.25,-18.37,9.5,.17,sill+h,.075,0x526273);
    for(let z=-18;z<=18;z+=6){
      b(side*10.56,z,.71,.73,0,7.63,navy);
      for(let i=-2;i<=2;i++)b(side*10.17,z+i*.148,.1,.12,.1,7.35,0xb68c63);
      for(const y of [.2,3.64,7.1])b(side*10.5,z,.83,.84,y,.11,metal);
    }
    b(side*7.82,0,6.29,37.85,7.16,.5,0x39444c);
    for(let i=0;i<24;i++)
      b(side*(4.79+i*.25),0,.17,37.8,7.02,.26,i%3===0?0xb68355:0xd6ae82);
    b(side*4.65,0,.085,37.9,7.13,.185,0xfff0c6,light);
    for(const z of [-16,-12,-8,8,12,16])
      b(side*7.84,z,5.43,.12,6.99,.07,0xfff0c6,light);
    // Stair cheek panels with continuous rail and illuminated step edges.
    const rail=(w,z,h)=>pt(t,d+side*w,z,floorAt(z)+h);
    for(const [w,y,h,c,m] of [[2.39,.04,.89,0x47839b,panes],[2.36,.1,.055,0xffde9a,light],[2.39,.97,.1,0x293b4b,trim]])
      m.quad(rail(w,6,y),rail(w,-6,y),rail(w,-6,y+h),rail(w,6,y+h),c);
    // Recessed joints and handrail brackets follow the slope up to the landing.
    for(let i=-5;i<=5;i++){
      const y=floorAt(i);
      b(side*2.49,i,.024,.024,y,sill-y,0x969798);
      b(side*2.38,i,.13,.08,y+.87,.085,metal);
    }
    for(let i=1;i<=4;i++){
      const y=.12+i*.67,z=6-12*(y-.12)/(sill-.12);
      b(side*2.49,(6+z)/2,.024,6-z,y,.022,0xafb1ab);
    }
    // Framed airport artwork between the timber piers behind the seating.
    const panel=(z,y)=>pt(t,d+side*10.74,-9+side*z,sill+y);
    b(side*10.82,-9,.13,4.86,sill+1.38,1.34,navy);
    lightbox([panel(-2.34,1.46),panel(2.34,1.46),panel(2.34,2.63),panel(-2.34,2.63)]);
    b(side*10.73,-9,.14,4.85,sill+2.7,.055,0xfff1cd,light);
    // Paired rows of airport seating on common steel beams.
    for(const x of [7.45,8.66]){
      const back=x===7.45?1:-1;
      b(side*x,-11.46,.14,7.91,sill+.24,.14,0x72808a);
      for(let i=0;i<10;i++){
        const z=-15.06+i*.8, fabric=i%5===0?0x337784:navy;
        b(side*x,z,.59,.71,sill+.4,.12,fabric);
        b(side*(x+back*.3),z,.105,.71,sill+.49,.63,fabric);
        b(side*(x+back*.3),z,.13,.71,sill+1.12,.043,metal);
        b(side*x,z-.38,.52,.043,sill+.65,.047,metal);
        if(i%3===0){
          b(side*x,z,.125,.15,sill,.4,metal);
          b(side*x,z,.81,.15,sill+.012,.06,0x526273);
        }
      }
    }
    // A check-in station at the queue entrance and a bag-drop
    // terminal at the far end of the belt.
    checkInKiosk(side,{b,pt:(x,k,y)=>pt(t,d+x,k,y),trim,light,label});
    {
      const x=7.14;
      b(side*x,11.35,.79,.68,.12,.18,0x526273);
      b(side*x,11.35,.64,.53,.26,1.47,white);
      b(side*x,11.64,.6,.08,1.12,.59,navy);
      b(side*x,11.69,.52,.03,1.18,.46,0x328eaa,light);
      for(let i=0;i<3;i++)b(side*x,11.713,.37,.019,1.28+i*.088,.03,0xd8ffff,light);
      b(side*x,11.72,.6,.32,.98,.07,metal);
      b(side*x,11.624,.33,.06,.81,.065,navy);
    }
    for(const x of [kioskX,4.83]){
      const end=x===kioskX?kioskZ-.27:16.44;
      for(const z of [13.64,15.04,16.44]){
        if(z>end)continue;
        b(side*x,z,.36,.36,.12,.047,0x40515d);
        b(side*x,z,.057,.057,.16,.91,metal);
      }
      b(side*x,(13.64+end)/2,.031,end-13.64,.93,.082,navy);
    }
    // Gate desk fascia, boarding-pass reader and amber lane markers.
    for(let i=0;i<8;i++)b(side*(1.63+i*.17),-14.31,.12,.047,sill+.07,.63,0xae7950);
    b(side*1.36,-14.86,.29,.53,sill,.98,metal);
    b(side*1.36,-14.86,.31,.52,sill+.98,.06,navy);
    b(side*1.36,-14.76,.23,.19,sill+1.04,.018,0x62e3cf,light);
    b(side*1.07,-11.23,.055,6.2,sill+.012,.008,gold);
    b(side*2.25,-15,1.35,1.32,sill,1.2,navy);
    b(side*2.25,-15,.15,.14,sill+1.2,.63,metal);
    b(side*2.25,-15,.78,.12,sill+1.62,.48,0x30556c);
    b(side*2.25,-14.93,.66,.018,sill+1.67,.38,0x3b889d,light);
    b(side*2.25,-14.32,1.23,.04,sill+.89,.08,0x49dfb3,light);
    b(side*2.25,-15,1.44,1.4,sill+1.2,.08,white);
    for(let i=-17;i<=17;i+=3)b(side*3.2,i,.22,2.6,7.55,.1,0xfff5e5,light);
    for(const z of [7,9,11,13,15,17])b(side*1.92,z,.065,1.95,.125,.01,0x80878a);
  }
  for(const z of [5.6,-15.4])for(const side of [-1,1])
    b(side*1.97,z,.055,.055,z<0?6.88:5.62,z<0 ? .8 : 2.02,metal);
  b(0,18.72,H*2,.32,3.94,3.9,0x40566c);
  b(0,-18.5,3.05,.3,sill+2.82,1.56,metal);
  board('출발   Departures   ↑',0,18.93,4.02,5,1.16);
  board('↑   탑승구   Gates',0,5.6,4.45,5,1.24);
  b(0,-15.4,5.28,.22,sill+2.16,1.39,navy);
  checkpoint(stand,{b,trim,panes,light,security});
  lounge(stand,{b,pt,trim,panes,light,label});
  for(const side of [-1,1]) {
    b(side*.73,-16.88,1.39,.12,sill,1.19,navy,barrier);
    b(side*.73,-16.79,1.39,.05,sill+1.06,.09,0xe58148,barrier);
  }
  for(let i=0;i<11;i++)b(0,17.4-i,.42,.89,.126,.014,gold);
  // Telescoping glazed sections, vertical window frames and apron supports.
  const mid=(elbow-1.5-18.5)/2, len=-elbow-17;
  b(0,mid,3.25,len,sill-.32,.32,0x626f7a);
  b(0,mid,3.28,len,sill+2.68,.26,white);
  b(0,mid,2.86,len,sill,.014,0x49556a);
  for(const side of [-1,1]) {
    const x=side*1.52;
    const end=side<0?elbow+1.48:elbow-1.5, center=(end-18.5)/2, span=-end-18.5;
    b(x,center,.16,span,sill,.75,metal);
    b(x,center,.08,span,sill+.75,1.98,0x89bfc8,panes);
    b(x*.9,center,.09,span,sill+.97,.1,white);
    b(side*.96,center,.07,span,sill+.02,.01,gold);
    for(let z=-18.6;z>=end;z-=2)b(x,z,.19,.14,sill,2.74,white);
  }
  const bridgePoint=(x,z,h)=>pt(t,d+x,z,sill+h);
  // Flush diffusers need only the visible face.
  for(let z=-20;z>elbow;z-=3) {
    const p=(x,dz)=>bridgePoint(x,z+dz,2.67);
    light.quad(p(-.14,-.79),p(.14,-.79),p(.14,.79),p(-.14,.79),0xfff6de);
  }
  // Keep right in either direction. Repeat both routes along the glass
  // span, leaving the turn clear for the markings at the aircraft end.
  for(let z=-22;z>elbow+4;z-=6) {
    for(const dir of [-1,1]) {
      const p=(x,dz)=>bridgePoint(x-.46*dir,z+dz*dir,.026);
      const color=dir<0?0xf6bd47:0x65e0bf;
      for(const side of [-1,1]) {
        const edge=side*.29;
        const a=p(0,.13),b=p(0,.24),c=p(edge,-.08),d=p(edge,-.19);
        if(side===dir)trim.quad(a,b,c,d,color);
        else trim.quad(d,c,b,a,color);
      }
    }
  }
  bridgeFloor(trim,bridgePoint,elbow);
  for(const z of [-30,-45,-57]) {
    b(0,z,.85,.92,0,sill-.3,metal,trim,true);
    for(const side of [-1,1])b(side*1.63,z,.25,.45,sill-.39,3.4,0xa2aab5);
    b(0,z,3.51,.45,sill+2.66,.39,0xa2aab5);
    b(0,z,3.51,.45,sill-.39,.38,0xa2aab5);
  }
  b(0,elbow-1.5,3.26,.16,sill,2.72,navy);
  board('←   탑승   Aircraft',0,elbow-1.38,sill+1.18,2.83,.74);
  // Face the return trip, from the aircraft door and from the glass tunnel.
  const exit=(x,z,y,dx,dz)=>{
    const p=(u,v)=>pt(t,d+x+dx*u,z+dz*u,sill+y+v);
    label('나가는 곳   Exit',[p(-1,0),p(1,0),p(1,.54),p(-1,.54)],true);
  };
  b(1.45,elbow,.09,2.4,sill+1.1,.62,navy);
  exit(1.39,elbow,1.14,0,1.16);
  // Keep the return sign below the tunnel ceiling and above head height.
  b(0,-18.62,2.68,.12,sill+2.04,.64,navy);
  exit(0,-18.70,2.09,-1.3,0);
  aircraftSleeve(sleeve,bridgePoint,b,elbow,jetX,sill);
}
