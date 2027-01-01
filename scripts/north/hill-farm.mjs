// Two perpendicular wings fitted to five repeated eight-corner
// footprints west of Chongsan-ri hall. See NORTH_PHOTOS.md#farm-homes.
import { gardens } from './farm-gardens.mjs';
import { PI, cos, sin, tint } from './model-kit.mjs';

const white=0xffffff, trim=0xe4e2d9, plaster=0xe6dfcf, iron=0x48565e;
const coal=0x2d3539, brick=0x8f7059, foot=0x86786a, timber=0x564738;
const tile=0xba5044, blue=0x437691, both=[-1,1];
// Local origin, floor, number of risers, roof tag and plaster estimate.
// Each main door faces downhill. Locations follow ways 1075612524 to 28.
const homes=[
  [40.94,2.06,-1.72,4,blue,0xd2dccc],
  [0,0,.46,5,tile,0xead7ab],
  [-34.42,-1.22,2.075,6,tile,0xd5deae],
  [-33.61,-28.34,.61,3,tile,0xe7d4be],
  [1.22,-27.58,-.07,3,tile,0xd0d9ae],
];
function panel(m,x,z,w,b,t,kind){
  const a=x-w/2,d=x+w/2;
  m.face([a,b,z],[d,b,z],[d,t,z],[a,t,z],white,kind);
}
function windowBay(m,x,z,w,y,kind=7,project=false){
  const h=w>2?1.8:1.61,d=project?.33:.07;
  if(project)m.box(x,z+d/2,w+.17,d,y-.08,y+h+.11,plaster);
  panel(m,x,z+d+.028,w,y,y+h,kind);
  if(!m.near)return;
  m.box(x,z+d+.01,w+.21,.22,y-.095,y,trim);
  if(!project)return;
  for(const s of both)m.box(x+s*(w/2+.044),z+d,.08,.14,y,y+h+.09,trim);
  m.box(x,z+d,w+.22,.19,y+h,y+h+.1,trim);
  for(const s of both)m.box(x+s*w*.24,z+d+.03,.043,.08,y+.014,y+h-.03,trim);
}
function rail(m,x,z,w,y){
  if(!m.near)return;
  for(const s of both)m.beam([x+s*w/2,y,z],[x+s*w/2,y+.63,z+.29],.044,iron);
  for(const d of [.18,.63])m.box(x,z+.29,w+.06,.048,y+d,y+d+.05,iron);
  for(let j=0;j<=8;j++)m.box(x+w*(j/8-.5),z+.29,.041,.045,y+.12,y+.63,0x577688);
}
// Gabled clay or painted sheet roofs. The lower wing's chimney has
// an open cap. Its axis meets the second ridge at a right angle.
function gable(m,x,z,w,d,ridge,rise,c,wall,stack){
  const a=w*.5+.42,b=d*.5+.40,e=ridge-rise;
  m.frame(x,z,0,()=>{
    for(const s of both){
      const u=s*w/2;
      m.tri([u,e,-d/2],[u,e,d/2],[u,ridge,0],wall);
      if(m.near)for(const k of both)
        m.box(u+s*.02,.28*k,.062,.235,ridge-.99,ridge-.4,coal);
      const A=[-a,ridge,0],B=[a,ridge,0],C=[a,e,b*s],D=[-a,e,b*s];
      if(m.near){
        const n=Math.max(2,Math.round(2*a/2.64));
        const k=Math.max(1,Math.round(b/2.22));
        m.wall(D,C,A,B,c,1,n*8,k*8);
        m.beam(A,D,.14,iron);m.beam(B,C,.14,iron);
        m.beam(C,D,.13,tint(c,.75));
        for(let j=0;j<16;j++){
          const u=(a-.31)*(j/7.5-1);
          m.beam([u,e-.09,s*b],[u,e+.15,s*(b-.61)],.083,timber);
        }
      }else m.face(A,B,C,D,tint(c,.88));
    }
    m.beam([-a,ridge,0],[a,ridge,0],m.near?.17:.20,tint(c,1.04),m.near?7:4);
    if(stack){
      const u=-2.71,v=-1.81;
      m.box(u,v,.48,.56,ridge-1.39,ridge+.39,0xac9479);
      m.box(u,v,.49,.57,ridge+.39,ridge+.62,coal);
      m.box(u,v,.67,.69,ridge+.62,ridge+.74,brick);
      if(m.near)for(const k of both)m.box(u+.18*k,v,.10,.58,ridge+.36,ridge+.66,brick);
    }
  });
}
function stoop(m,y,n,wall){
  const x=-1.77,z=4.32,w=1.86;
  function step(v,d,top){
    m.box(x,v,w,d,y-1.79,top-.042,foot);
    m.box(x,v,w+.042,d+.025,top-.07,top,0xc5b9a6);
    m.tread(x,v,w,d+.012,top);
  }
  step(z+.49,1,y);
  for(let i=1;i<=n;i++)step(z+.98+(i-.5)*.333,.336,y-.159*i);
  panel(m,x,z+.034,1.38,y,y+2.24,8);
  m.box(x,z+.35,1.89,.87,y+2.33,y+2.47,wall);
  if(!m.near)return;
  for(const s of both){
    m.box(x+s*.76,z+.06,.12,.22,y+.017,y+2.31,trim);
    m.box(x+s*.094,z+.087,.038,.049,y+.72,y+1.02,iron);
    m.beam([x+s*.72,y+2.05,z+.03],[x+s*.72,y+2.34,z+.67],.065,iron);
  }
}
function aerial(m,y,u){
  m.disc(u,5.84,.034,y+7.18,y+10.33,iron,5);
  m.beam([u-.38,y+10.16,5.84],[u+.88,y+10.16,5.84],.037,iron);
  for(let j=0;j<5;j++)m.beam([u-.33+j*.29,y+10.14,5.34+j*.065],
    [u-.33+j*.29,y+10.14,6.34-j*.065],.039,iron);
  m.beam([u,y+9.32,5.84],[u+.76,y+6.81,7.38],.024,coal);
}
function house(m,[x,z,y,n,roof,wall],i){
  m.frame(x,z,-PI/2,()=>{
    const e=y+6.13,t=y+6.90,light=tint(wall,1.05);
    // Keep the two open corners of the outline for pedestrians.
    function wing(x,z,w,d,h){
      m.box(x,z,w,d,y-1.92,y,foot);
      m.box(x,z,w,d,y,h,wall,2,3,3);
      m.rect(x,z,w,d,h);
      if(!m.near)return;
      m.box(x,z,w+.09,d+.09,y-.08,y+.033,light);
      m.box(x,z,w+.068,d+.068,y+3.04,y+3.098,tint(wall,.76));
      m.box(x,z,w+.08,d+.08,h-.23,h-.15,light);
    }
    wing(-1.835,-1.51,10.19,11.66,e);
    wing(3.17,1.875,7.52,10.93,t);
    gable(m,-1.835,-1.51,10.19,11.66,y+8.59,2.55,roof,wall,true);
    m.frame(3.17,1.875,PI/2,()=>gable(m,0,0,10.93,7.52,y+8.72,1.96,roof,wall,false));
    stoop(m,y,n,wall);
    for(let j=0;j<2;j++){
      const b=y+.81+j*3.14;
      windowBay(m,-4.86,4.33,3.37,b,3+(i+j)%4,true);
      if(j)windowBay(m,-1.74,4.33,1.77,b,4+(i%2),true);
      windowBay(m,4.86,7.34,3.55,b+.24,3+(i+2*j+1)%4,true);
      windowBay(m,1.36,7.34,1.48,b+.28,7);
      rail(m,1.36,7.42,1.36,b+.23);
      m.frame(-6.94,-1.51,PI/2,()=>{
        for(const k of [-3.6,.47,3.93])windowBay(m,k,0,1.41,b,k>3?5:7);
      });
      m.frame(6.94,1.875,-PI/2,()=>{
        windowBay(m,-3.42,0,1.8,b+.14,7);
        windowBay(m,.28,0,2.64,b+.14,i%2?5:3,true);
        windowBay(m,3.74,0,1.21,b+.14,7);
      });
      m.frame(-1.835,-7.35,PI,()=>{
        for(const k of [-3.54,-.82,2.67])windowBay(m,k,0,1.54,b,k>0?5:7);
      });
      m.frame(5.07,-3.59,PI,()=>windowBay(m,0,0,1.49,b,7));
    }
    if(!m.near)return;
    if(i!==2)aerial(m,y,i%2===0?2.14:4.65);
    for(const u of [1.32,4.56])m.box(u,7.39,.71,.06,y-.55,y-.18,coal);
    for(const [u,v,h]of [[-6.76,4.52,e],[6.78,7.58,t],[-6.66,-7.56,e]]){
      m.disc(u,v,.06,y-.32,h-.05,0x73817e,5);
      m.beam([u,y-.32,v],[u,y-.48,v+.23*Math.sign(v)],.125,iron);
      for(const b of [y+.5,y+3.17,y+5.75])m.box(u,v,.15,.15,b,b+.065,iron);
    }
  });
}

export function chongsanHomes(m){
  gardens(m,homes);
  homes.forEach((row,i)=>house(m,row,i));
}
