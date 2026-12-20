// Kwangbok Street. The two small rental bays have opposite street
// frontages and a separately surveyed one-storey kiosk. Canopy profiles,
// rack spacing, striping and bike counts are estimates from 2019 photos.
// The larger park has a mapped perimeter only. See NORTH_PHOTOS.md.
import {TEX, PI, TAU, cos, sin, tint} from './model-kit.mjs';

const blue=0x1676b7,navy=0x145181,sky=0x84c9e6,porcelain=0xf6f5e8;
const dark=0x233340,steel=0xa8b7bf,mint=0x16855d,lemon=0xf2c122;
const stone=0xa3a59f,rail=0xe8eeed,tyre=0x22242b;
const signs=[-1,1];

// The ribs of the polycarbonate cover meet at the horizontal gutters.
// A strip of reflected sky follows the curvature even at the lower LOD.
function vault(m,x,z,w,d,y,rise,colour){
  const n=m.near?10:4;
  function point(i,v,t=0){
    const a=(i/n-.5)*2.28;
    return [x+w*.5*sin(a)/sin(1.14),y+rise*(cos(a)-cos(1.14))/(1-cos(1.14))+t,z+v];
  }
  for(let j=0;j<n;j++){
    const f=(j+.5)/n;
    const c=tint(colour,.82+.17*sin(PI*f)+(f>.61&&f<.8?.13:0));
    m.face(point(j,d/2),point(j+1,d/2),point(j+1,-d/2),point(j,-d/2),c);
    if(!m.near)continue;
    for(const t of [-.5,-.25,0,.25,.5]){
      const v=d*t;
      m.beam(point(j,v,.015),point(j+1,v,.015),Math.abs(t)===.5?.07:.038,blue);
    }
  }
  if(m.near)for(const side of signs)m.box(x,z+side*d/2,w,.085,y-.06,y+.015,blue);
}

function kiosk(m,x,z) {
  const w=3.72,d=5.5,t=2.46;
  m.rect(x,z,w,d,3.19);
  m.box(x,z,w,d,0,t,porcelain);
  m.box(x,z,w+.04,d+.04,.17,.42,mint);
  m.frame(x,z,PI/2,()=>vault(m,0,0,d+.17,w+.17,t,.78,blue));
  for(const s of signs){
    const u=x+s*w/2;
    m.box(u,z,.054,d-.65,1.06,2.11,0x548695);
    if(!m.near)continue;
    for(let i=-3;i<=3;i++)m.box(u,z+i*.8,.1,.062,1.04,2.16,rail);
    m.box(u,z,.15,d-.42,1,1.09,porcelain);
    m.box(u,z,.11,d-.38,2.07,2.2,steel);
    m.box(u,z,.093,d-.71,1.83,1.87,rail);
    m.box(u,z+1.13,.145,1.15,1.1,2.09,dark);
    m.box(u,z+1.13,.46,1.44,1.02,1.1,0xbac9bd);
    for(let i=0;i<4;i++)m.box(u+s*.087,z-1.75+i*.12,.04,.052,1.25,1.78,0x9dc3ca);
  }
  for(const s of signs){
    const v=z+s*d/2;
    m.box(x-.72,v,.98,.08,0,2.12,0x526975);
    m.box(x+.66,v,1.46,.08,1.11,2.12,0x538096);
    if(!m.near)continue;
    m.box(x-.72,v+s*.054,.83,.06,1.18,1.95,0x8bbac8);
    m.box(x-.39,v+s*.088,.045,.078,.81,1.12,rail);
    m.box(x+.66,v,.055,.12,1.11,2.12,porcelain);
    m.box(x+.66,v,1.68,.21,1.05,1.13,porcelain);
    m.box(x,v,w+.13,.17,t-.21,t,porcelain);
  }
}

function arcade(m,x,z,bays,depth) {
  const w=1.64*bays,y=2.73;
  for(let j=0;j<bays;j++)vault(m,x-w/2+(j+.5)*1.64,z,1.64,depth,y,.56,sky);
  for(const side of signs){
    const v=z+side*(depth*.5-.41);
    m.box(x,v,w+.11,.12,y-.17,y,blue);
    // Line the posts up with the banks. Keep the centre aisle and
    // both fence openings clear of columns at ground level.
    for(const k of [0,2,bays-2,bays]){
      const u=x-w/2+k*1.64;
      m.box(u,v,.12,.12,0,y,blue);
      m.rect(u,v,.18,.18,y);
      if(!m.near)continue;
      m.box(u,v,.32,.32,0,.28,stone);
      m.box(u,v,.2,.2,.28,.33,navy);
      for(const dir of signs)if(k+dir>=0&&k+dir<=bays)
        m.beam([u,y-.71,v],[u+.65*dir,y-.1,v],.063,blue);
      m.beam([u,y-.6,v],[u,y-.08,v-side*.61],.075,blue);
    }
  }
  if(m.near)for(let k=0;k<=bays;k++)
    m.box(x-w/2+k*1.64,z,.083,depth,y-.084,y+.02,blue);
  m.loft(x,z,w,depth,3.3,2.56);
}

// White rails, with a lower runner at the accessible gate.
function fence(m,x,z,length,angle=0){
  m.frame(x,z,angle,()=>{
    const n=Math.ceil(length/1.35);
    m.box(0,0,length,.066,.79,.86,rail);
    m.rect(0,0,length,.098,.86);
    if(m.near)m.box(0,0,length,.046,.44,.49,steel);
    for(let i=0;i<=n;i++) {
      const u=length*(i/n-.5);
      m.box(u,0,.085,.085,0,.94,rail);
      if(m.near)m.box(u,0,.11,.11,.91,.96,steel);
    }
  });
}

// Shared bikes face the lock at the centre of the stand. The narrow tyres
// remain open in profile. The 2 cm packing grid sets the minimum spoke size.
function rental(m,variant) {
  const green=variant%3?0x14945d:0x1aa36b;
  const tube=(a,b,w=.052,c=green)=>m.beam(a,b,w,c,4);
  const bottom=[0,.3,.91],seat=[0,.83,1.06],fork=[0,.83,.57];
  for(const z of [.47,1.47]){
    const rear=z>1;
    function pt(i,r,x=0){
      const a=TAU*i/14;
      return [x,.316+r*cos(a),z+r*sin(a)];
    }
    for(let j=0;j<14;j++){
      m.face(pt(j,.316,.029),pt(j+1,.316,.029),pt(j+1,.316,-.029),pt(j,.316,-.029),tyre);
      for(const s of signs)m.face(pt(j,.316,.029*s),pt(j,.269,.029*s),pt(j+1,.269,.029*s),pt(j+1,.316,.029*s),tyre);
    }
    for(let j=0;j<7;j++){
      m.face(pt(j,.274),pt(j+.15,.274),pt(j+7,.274),pt(j+7.15,.274),steel);
    }
    for(let j=-3;j<3;j++)
      m.face(pt(j,.36,.06),pt(j+1,.36,.06),pt(j+1,.36,-.06),pt(j,.36,-.06),lemon);
    if(rear){
      for(const s of signs){
        m.face([s*.063,.34,z],pt(-3,.355,s*.063),pt(0,.355,s*.063),pt(2,.355,s*.063),lemon);
        tube([s*.07,.32,z],seat,.036);
        tube([s*.07,.32,z],bottom,.036);
      }
    }else tube([0,.316,z],fork);
  }
  tube(bottom,seat,.068);
  tube(fork,[0,.41,.95],.083);
  tube(fork,[0,1.06,.59],.036,steel);
  tube([0,.69,1.03],[0,.91,1.07],.04,steel);
  tube([-.29,1.07,.6],[.29,1.07,.6],.037,steel);
  m.box(0,1.055,.183,.23,.89,.966,dark);
  for(const s of signs)tube([s*.29,1.07,.6],[s*.29,1.028,.744],.052,dark);
  m.box(0,.406,.32,.247,.76,.796,steel);
  for(const i of signs){
    m.box(.156*i,.406,.032,.255,.89,.92,steel);
    m.box(0,.406+i*.11,.32,.03,.89,.92,steel);
    for(const j of signs)
      tube([i*.148,.784,.406+j*.105],[i*.156,.895,.406+j*.115],.028,steel);
  }
  m.box(0,1.78,.074,.04,.46,.52,0xb74a38);
}

function bank(m,x,z,n,occupied,turn=0) {
  const w=n*.66;
  m.frame(x,z,turn,()=>{
    m.box(0,0,w,.23,.82,1.02,rail);
    m.rect(0,0,w,.24,1.03);
    for(const s of signs)m.box(s*(w/2-.09),0,.18,.22,0,.97,mint);
    if(!m.near){
      if(occupied.length){
        m.box(0,.7,w-.11,1.19,.16,.53,greenShade);
        m.box(0,1.27,w-.11,.27,.35,.67,lemon);
      }
      return;
    }
    for(let i=0;i<n;i++){
      const u=.66*(i-(n-1)/2);
      m.box(u,0,.155,.29,.03,.83,mint);
      m.box(u,.135,.26,.085,.852,.978,0x128259);
      m.box(u+.081,.184,.051,.03,.903,.93,0xccef9b);
      for(const side of signs)m.box(u+.095*side,.27,.045,.55,.02,.19,steel);
      if(occupied.includes(i)){
        m.frame(u,0,0,()=>rental(m,i));
        m.rect(u,1,.52,1.64,1.07);
      }
    }
  });
}
const greenShade=0x248269;

// A line diagram on a freestanding tariff board. No price, timetable
// or opening hours can be inferred from the photograph.
function panel(m,x,z) {
  m.box(x,z,.86,.18,0,2.02,steel);
  m.rect(x,z,.86,.18,2.02);
  if(!m.near)return;
  for(const side of signs) {
    const face=(v,y,t,w,c,u=0)=>m.box(x+u,z+side*v,w,.038,y,t,c);
    face(.102,.26,1.89,.76,porcelain);
    face(.14,1.62,1.87,.74,navy);
    for(const u of [-.18,.18]){
      for(let i=0;i<12;i++){
        const p=j=>[x+u+.117*cos(j*PI/6),1.25+.117*sin(j*PI/6),z+side*.153];
        m.beam(p(i),p(i+1),.03,greenShade);
      }
    }
    const bar=(a,b,c,d)=>m.beam([x+a,b,z+side*.166],[x+c,d,z+side*.166],.037,mint);
    bar(-.18,1.25,-.087,1.44);bar(-.18,1.25,.02,1.25);
    bar(-.087,1.44,.02,1.25);bar(.02,1.25,.122,1.436);bar(.18,1.25,.126,1.49);
    for(let i=0;i<4;i++)face(.14,.55+i*.124,.588+i*.124,i%3?.56:.35,steel,i%3?0:-.105);
  }
}

function platform(m,w,d) {
  m.box(0,0,w,d,-.82,0,stone,TEX.stone);
  m.tread(0,0,w,d,0);
  if(!m.near)return;
  // The two raised aluminium edge strips stop short of the entries.
  for(const s of signs){
    m.box(0,s*(d/2-.12),w-.16,.075,0,.018,0xc6ced0);
    m.box(s*(w/2-.12),0,.075,d-.18,0,.018,0xc6ced0);
  }
}

function stop(m,west) {
  platform(m,13.57,5.58);
  kiosk(m,-4.875,0);
  arcade(m,1.84,0,6,5.47);
  // Two racks separated by a walk-through opening. The fence gates
  // leave clear approaches on both sides of the through aisle.
  for(const s of signs)for(const t of signs)fence(m,1.84+t*2.845,2.65*s,3.87);
  fence(m,6.67,0,4.58,PI/2);
  bank(m,-.94,0,5,west?[0,1,3,4]:[0,2]);
  bank(m,4.59,0,5,west?[0,2,4]:[0,1,2,3,4]);
  panel(m,west?.67:3.05,-1.55);
  if(m.near){
    // The white kerb is interrupted at the accessible entrance.
    for(const u of [-1.03,4.72])m.box(u,-2.64,3.88,.13,0,.08,rail);
    for(const u of [1.16,2.52])m.box(u,0,.075,5.14,0,.02,porcelain);
  }
}
export const kwangbokWest=m=>stop(m,true);
export const kwangbokEast=m=>stop(m,false);

export function kwangbokPark(m) {
  platform(m,25.38,10.52);
  kiosk(m,-10.68,-2.37);
  arcade(m,-3.83,-2.37,6,5.46);
  arcade(m,7.5,-2.37,6,5.46);
  bank(m,-6.45,-2.65,5,[0,2,3,4]);
  bank(m,-1.16,-2.65,6,[0,1,4]);
  bank(m,4.83,-2.65,6,[0,3,4,5]);
  bank(m,10.08,-2.65,6,[0,1,2,4,5]);
  bank(m,-5.96,4.29,8,[1,3,4,5,7],PI);
  bank(m,8.85,4.29,8,[0,1,2,6],PI);
  panel(m,.89,3.7);
  for(const s of signs){
    fence(m,12.5*s,0,10,PI/2);
    fence(m,7.76*s,5.07,9.47);
  }
  fence(m,1.8,-5.14,20.91);
  if(m.near){
    for(let k=0;k<9;k++)m.box(-8.5+k*2.26,1.43,1.12,.075,0,.02,porcelain);
    for(const s of signs){
      const u=1.89*s;
      m.disc(u,4.86,.11,0,.91,blue,9);
      m.disc(u,4.86,.115,.67,.76,rail,9);
      m.rect(u,4.86,.24,.24,.91);
    }
  }
}
