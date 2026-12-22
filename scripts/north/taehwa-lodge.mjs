// Taehwa Peak. The hexagonal plan follows w1266587669.
// The counters, the stair and the open centre are estimated.
import { PI, sin, cos, tint } from './model-kit.mjs';
import { pair, panel, white } from './sport-kit.mjs';

const R=17.45, side=R*cos(PI/6);
const floor=.6, above=4.74, wall=8.901;
const cedar=0xb87a48,oak=0x8a5334,beam=0x663c2b,brick=0x9e5439;
const cream=0xecd9af,ceramic=0xeee6d2,warm=0xd1a074,copper=0x915032;
const dark=0x382e2a,metal=0x9e9f94,steel=0x6f7672,gold=0xc7954f;
const blue=0x354d61,glass=0x91b6bb,stone=0xa49985,red=0xaf382e;

function board(m,x,z,w,d,y,c=oak){
  m.box(x,z,w,d,y-.124,y,c);
}
function post(m,x,z,w,d,y,t,c){
  m.box(x,z,w,d,y,t,c);
  m.rect(x,z,w,d,t,y);
}
function strut(m,x,z){
  m.rect(x,z,.74,.74,wall,floor);
  if(!m.near){
    // The floor and ceiling close the column ends.
    m.ring(x,z,.406,.406,floor,.406,.406,wall,cream,6,null);
    return;
  }
  const n=14;
  m.disc(x,z,.406,floor,wall,cream,n);
  for(const y of [floor,above]){
    m.disc(x,z,.484,y,y+.266,oak,n);
    m.disc(x,z,.463,y+.267,y+.356,gold,n);
    m.disc(x,z,.462,y+3.46,y+3.577,cedar,n);
    m.disc(x,z,.541,y+3.571,y+3.775,beam,n);
  }
}
// The two tapered halves use the same diagonal for the visible floor
// and the contact calculation. Split the gallery around the stairwell.
function trapezoid(m,x1,x2,x3,x4,z1,z2,y,t,paint,top,base=false){
  const p=[[x1,z1],[x2,z1],[x3,z2],[x4,z2]];
  const lo=p.map(([x,z])=>[x,y,z]),hi=p.map(([x,z])=>[x,t,z]);
  m.face(...hi.toReversed(),top);
  if(!base)m.face(...lo,tint(paint,.78));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(lo[i],hi[i],hi[j],lo[j],paint);
  }
  if(!m.near)return;
  if(base)m.incline(p,t,t);
  else {
    (m.lofts??=[]).push(m.obstacles.length);
    m.block(p,t,y);
  }
}
function deck(m,y){
  const base=y===floor;
  const line=(z1,z2,l1,r1,l2,r2)=>trapezoid(m,l1,r1,r2,l2,z1,z2,
    base?-5:y-.41,y,base?stone:oak,base?0xb78159:0xc09065,base);
  if(y>above){
    line(-side,0,-R/2,R/2,-R,R);
    line(0,side,-R,R,-R/2,R/2);
    return;
  }
  const low=-5.22,high=5.22,cut=R-high/Math.sqrt(3);
  line(-side,low,-R/2,R/2,-cut,cut);
  line(high,side,-cut,cut,-R/2,R/2);
  const stop=base?7.72:-4.63;
  line(low,0,-cut,stop,-R,stop);
  line(0,high,-R,stop,-cut,stop);
  if(!base)line(low,high,4.63,7.72,4.63,7.72);
  line(low,0,10.98,cut,10.98,R);
  line(0,high,10.98,R,10.98,cut);
}

function fence(m,x,z,len,y,a=0){
  m.frame(x,z,a,()=>{
    m.rect(0,0,len,.114,y+1.181,y-.12);
    if(!m.near){
      panel(m,0,0,len,y+.15,y+1.176,beam);
      return;
    }
    const n=Math.ceil(len/.378);
    for(let i=0;i<=n;i++){
      m.box(-len/2+len*i/n,0,.063,.065,y,y+1.118,i%4?oak:cedar);
    }
    m.box(0,0,len+.053,.179,y+1.017,y+1.176,beam);
    m.box(0,0,len,.105,y+.211,y+.309,cedar);
  });
}
function stairwell(m){
  const w=3.26,pitch=10.44/23;
  for(let i=0;i<23;i++){
    const z=5.22-pitch*(i+.5),t=floor+(i+1)*.18;
    if(!m.near){
      // Only the step and riser face the room. Continuous sides close the stringers.
      const a=z-pitch/2,b=z+pitch/2;
      m.face([7.72,t,b],[10.98,t,b],[10.98,t,a],[7.72,t,a],0xd5a979);
      panel(m,9.35,b,w,t-.18,t,oak);
      continue;
    }
    m.box(9.35,z,w,pitch,-.11,t,oak,0,1,1,0xd5a979);
    m.tread(9.35,z,w,pitch,t);
    m.box(9.35,z+.135,w-.341,.059,t+.006,t+.027,gold);
  }
  for(const s of pair){
    const x=9.35+s*1.613;
    m.rect(x,0,.127,10.441,above+1.196,floor);
    if(!m.near){
      m.face([x,floor,5.22],[x,floor,-5.22],[x,above+1.12,-5.22],[x,floor+1.12,5.22],beam);
      continue;
    }
    for(const h of [.26,1.117])m.beam([x,floor+h,5.22],[x,above+h,-5.22],.117,beam);
    for(let i=0;i<=23;i++){
      const z=5.22-pitch*i,t=floor+i*.18;
      m.box(x,z,.084,.093,t-.138,t+1.137,cedar);
    }
  }
  fence(m,9.35,5.298,3.23,above);
  for(const s of pair){
    fence(m,0,s*5.28,9.447,above);
    fence(m,s*4.691,0,10.552,above,PI/2);
  }
}
function stepDoors(m){
  for(let i=0;i<3;i++){
    const z=side+(i+.5)*.384,y=.45-.15*i;
    m.box(0,z,6.1,.384,-1.18,y,stone,0,1,1,cream);
    m.tread(0,z,6.1,.384,y);
  }
  for(const s of pair)post(m,s*2.75,side-.71,.173,1.331,floor,3.93,cedar);
}

function galleryWindows(m,k){
  const door=k===1?0:k===3?-5.19:null;
  const radius=side-.24,w=R/2;
  // Low timber rail, open view, then clerestory panes below the roof.
  for(const v of [floor,above]){
    const passage=v===floor&&door!==null;
    const intervals=passage?[[-w,door-2.235],[door+2.235,w]]:[[-w,w]];
    for(const [u,b] of intervals){
      const a=(u+b)/2,len=b-u;
      const n=Math.max(1,Math.round(len/2.462)),pitch=len/n;
      // The low sill blocks walking and keeps the mountain view open.
      if(!m.near){
        m.box(a,radius,len,.45,v,v+.868,oak,0,1,1,cedar);
        continue;
      }
      post(m,a,radius,len,.238,v,v+.736,oak);
      m.box(a,radius,len,.45,v+.711,v+.868,cedar);
      for(let i=0;i<n;i++){
        const x=a+pitch*(i+.5-n/2);
        if(k!==3 || !passage || x>0){
          panel(m,x,radius+.146,pitch-.039,v+.067,v+.656,white,9);
        }
        m.box(x-pitch/2,radius,.133,.207,v+.86,v+3.56,beam);
        m.box(x,radius,.076,.146,v+.862,v+3.58,cedar);
        panel(m,x,radius+.041,pitch-.067,v+2.946,v+3.546,white,4);
        if(i%2===0)m.box(x-.05,radius-.39,.29,.51,v+.867,v+1.073,ceramic);
      }
      m.box(a,radius,len,.19,v+2.813,v+2.949,oak);
    }
    if(passage){
      for(const s of pair){
        const x=door+2.267*s;
        post(m,x,radius,.322,.396,v,v+3.732,beam);
        m.box(x,radius,.451,.509,v,v+.412,stone);
      }
      m.box(door,radius,4.652,.392,v+3.117,v+3.65,beam);
      if(m.near && k===1){
        m.box(door,radius+.27,6.824,.332,v+3.007,v+3.966,beam);
        panel(m,door,radius+.471,6.691,v+3.068,v+3.91,white,8);
      }
    }
    if(!m.near){
      m.box(0,radius+.227,2*w+.468,.824,v+3.54,v+4.046,beam,0,1,1,cream);
      continue;
    }
    m.box(0,radius,2*w,.443,v+3.54,v+3.777,cedar);
    m.box(0,radius+.423,2*w+.413,.356,v+3.651,v+3.908,beam);
    m.box(0,radius+.421,2*w+.468,.394,v+3.902,v+4.046,cream);
  }
  post(m,R/2-.169,side-.268,.471,.461,floor,wall,beam);
}

function cap(m){
  deck(m,wall);
  m.ring(0,0,18.391,18.391,wall,18.391,18.391,9.17,beam,6,oak);
  m.ring(0,0,18.334,18.334,9.171,4.15,4.15,12.383,copper,6,brick);
  m.ring(0,0,4.01,4.01,12.381,4.01,4.01,13.254,blue,6,blue);
  m.ring(0,0,4.536,4.536,13.263,1.514,1.514,14.231,copper,6,beam);
  for(let i=0;i<6;i++)m.frame(0,0,PI/3*i,()=>{
    m.beam([18.362,9.222,0],[4.14,12.435,0],.121,cream);
    if(!m.near)return;
    const c=cos(PI/6);
    m.frame(0,0,-PI/3,()=>{
      for(let k=-10;k<=10;k++){
        const f=(k+.5)/22;
        m.beam([18.273*f,9.216,18.334*c],[4.132*f,12.426,4.15*c],.052,0x703828);
      }
      panel(m,0,4.014*c+.025,3.73,12.517,13.166,white,4);
    });
  });
  // Shallow tiers under the hip give a supported landing surface.
  for(const [r,h,low] of [[17.96,9.18,8.84],[15.23,9.858,9.11],[11.547,10.707,9.85],
    [7.945,11.511,10.67],[4.183,13.267,11.51],[2.511,14.231,13.24]]){
    for(const s of pair){
      if(!m.near)continue;
      (m.lofts??=[]).push(m.obstacles.length);
      m.block([[-r,0],[r,0],[r/2,s*r*.866],[-r/2,s*r*.866]],h,low);
    }
  }
}

function ceiling(m){
  if(!m.near)return;
  for(let i=0;i<6;i++){
    m.frame(0,0,i*PI/3,()=>{
      m.box(11.84,0,10.871,.401,4.073,4.344,beam);
      m.box(8.62,0,17.072,.431,8.214,8.54,beam);
      m.box(8.62,0,17.071,.563,8.368,8.499,oak);
    });
    m.frame(0,0,i*PI/3-PI/3,()=>{
      for(const y of [above,wall]){
        const r=y===above?11.21:10.65;
        if(i===1&&y===above)continue;
        m.disc(0,r,.606,y-.608,y-.401,beam,12);
        m.ring(0,r,.412,.412,y-.744,.518,.518,y-.576,0xffe0a3,12);
        m.face([-.404,y-.758,r-.404],[.404,y-.758,r-.404],[.404,y-.758,r+.404],[-.404,y-.758,r+.404],white,11);
      }
    });
  }
  for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    m.beam([.25,8.411,0],[1.587,7.37,0],.064,gold);
    m.box(1.677,0,.289,.226,7.032,7.301,gold);
    m.ring(1.677,0,.346,.346,7.27,.307,.307,7.832,0xffe8ad,8);
    m.beam([1.672,7.154,0],[1.184,7.154,1.184],.083,gold);
  });
  m.disc(0,0,.33,7.16,8.54,beam,12);
  m.disc(0,0,.483,7,7.23,gold,12);
}

function table(m,x,z,y,a){
  m.frame(x,z,a,()=>{
    m.rect(0,0,1.556,2.19,y+1.132,y);
    const pad=y+.736;
    if(!m.near){
      // These are also the walkable room's obstacles when the detail file is absent.
      const top=(z,w,d,h,c)=>m.face([-w,h,z+d],[w,h,z+d],[w,h,z-d],[-w,h,z-d],c);
      top(0,.665,.47,pad,oak);
      panel(m,0,0,.29,y,pad,beam);
      for(const s of pair){
        top(s*.873,.28,.264,y+.48,0x96502c);
        panel(m,0,s*1.093,.574,y,y+1.056,beam);
        panel(m,0,s*.67,.45,y,y+.48,oak);
      }
      return;
    }
    board(m,0,0,1.33,.94,pad);
    m.box(0,0,.164,.16,y,pad-.098,beam);
    m.box(0,0,.987,.51,y,y+.071,beam);
    for(const s of pair){
      board(m,0,s*.873,.559,.528,y+.48,0x96502c);
      m.box(0,s*1.093,.574,.084,y+.42,y+1.056,beam);
      m.box(0,s*1.081,.471,.153,y+.722,y+1.017,oak);
      for(const u of pair)for(const v of pair)m.box(u*.201,s*.871+v*.177,.061,.063,y,y+.393,beam);
      m.ring(s*.223,s*.237,.077,.077,pad,.119,.119,pad+.11,ceramic,8,0x7c4721);
    }
    m.box(0,0,.139,.107,pad,pad+.195,cream);
    m.box(0,0,.122,.054,pad+.187,pad+.235,ceramic);
  });
}
function service(m){
  strut(m,0,0);
  m.rect(0,0,4.309,4.242,1.753,floor);
  if(!m.near){
    m.ring(0,0,1.392,1.392,floor,1.392,1.392,1.619,oak,10,null);
    m.disc(0,0,2.136,1.516,1.678,cedar,12);
    return;
  }
  m.disc(0,0,1.392,floor,1.619,oak,18);
  m.disc(0,0,2.136,1.516,1.678,cedar,24);
  m.disc(0,0,1.365,1.681,2.171,cedar,18);
  m.disc(0,0,1.431,2.146,2.246,warm,18);
  for(let i=0;i<6;i++)m.frame(0,0,i*PI/3,()=>{
    // Stacked bowls, metal chafing dishes and a glass warmer.
    if(i%2){
      for(let j=0;j<3;j++)for(let k=0;k<=j+2;k++){
        const y=1.686+k*.067;
        m.ring((j-1)*.366,1.784,.097,.097,y,.17,.17,y+.088,ceramic,9,cream);
      }
    }else{
      m.box(0,1.741,1.5,.474,1.688,1.809,metal);
      for(let j=-1;j<=1;j++){
        m.box(j*.464,1.739,.415,.412,1.796,1.846,steel);
        m.box(j*.464,1.738,.365,.354,1.838,1.922,metal);
        m.box(j*.464,1.738,.093,.065,1.916,1.986,dark);
      }
      for(const s of pair)m.box(.667*s,1.534,.064,.06,1.806,2.247,metal);
      m.box(0,1.704,1.468,.462,2.235,2.312,glass);
    }
    for(let j=-2;j<=2;j++){
      const c=[0x596642,red,0xbb7c30,0x496c67,0xab4633][j+2];
      const x=j*.201,h=2.483+.087*((j+i+2)%3);
      m.disc(x,1.029,.081,2.247,h,c,6);
      m.disc(x,1.029,.083,2.311,2.429,ceramic,6);
      m.disc(x,1.029,.045,h,h+.108,c,6);
    }
  });
}

export function masikLodge(m){
  for(const level of [floor,above])deck(m,level);
  for(let i=0;i<6;i++)m.frame(0,0,(i-1)*PI/3,()=>galleryWindows(m,i));
  stepDoors(m);
  stairwell(m);
  service(m);
  for(const sx of pair)for(const sz of pair)strut(m,sx*5.065,sz*5.681);
  ceiling(m);
  cap(m);
  // Paired settings face the outside rim. Keep an aisle clear from
  // the valley door to the stairs and to the door from the lift.
  for(let i=0;i<6;i++)m.frame(0,0,(i-1)*PI/3,()=>{
    for(const x of [-5.311,-1.791,1.791,5.311]){
      if((i===0||i===5)&&(Math.abs(x)>4||i===0&&x<0||i===5&&x>0))continue;
      if(i!==1||Math.abs(x)>4){
        if(i!==3||x> -3)table(m,x,12.201,floor,PI/2);
      }
      if(i!==0&&i!==5)table(m,x,12.218,above,PI/2);
    }
  });
}
