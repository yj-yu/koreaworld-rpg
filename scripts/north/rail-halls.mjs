// Passenger halls in the northwest and on the east coast. +Z faces the
// platforms at Jongju and Unjon, and the town square at Chongjin.
// Original procedural fittings. All unmeasured heights and rear bays are estimates.
import { PI, TAU, sin, cos, tint, TEX } from './model-kit.mjs';

const sides=[-1,1], chalk=0xf3f0e6, stone=0xbab8b1, grey=0x898a85;
const shade=0x656d6d, steel=0x45545a, glass=0x283947, ochre=0xb38350;
const ink=0x903930, cream=0xe5dfd0, plaster=0xe2ded2, cornice=0xd7d2c3;
function uv(x,y,w,h) {
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const paired=uv(4,4,137,90), jongju=uv(148,4,104,41), unjon=uv(148,52,104,41);
const chongjin=uv(4,101,157,38), jongjuTown=uv(4,146,157,35), unjonTown=uv(4,188,94,28);
const clock=uv(168,101,84,80), scroll=uv(4,223,125,29), fret=uv(105,188,69,28);
const timetable=uv(181,188,29,64), rosette=uv(136,223,38,29);
const panes=[uv(216,188,16,64),uv(237,188,16,64)];

// Paint only the visible face for flush trim. Projecting casings and sills
// use real returns so a person walking beside the facade can see their depth.
function plane(m,x,z,w,y,t,color,patch) {
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],color,patch?TEX.clock:0,patch);
}
function tablet(m,x,z,w,y,t,patch,rim=stone) {
  m.box(x,z+.048,w+.16,.21,y-.08,t+.08,rim);
  plane(m,x,z+.195,w,y,t,0xffffff,patch);
}
function pictures(m,x,z,w,y,t) {
  // The platform fronts at Jongju and Unjon and the square at Chongjin.
  tablet(m,x,z,w,y,t,paired,cream);
  if(!m.near)return;
  for(const s of sides) {
    m.box(x+s*(w*.5+.06),z+.182,.106,.15,y-.08,t+.08,stone);
    m.box(x,z+.202,w+.31,.21,(s>0?t:y)-.065,(s>0?t:y)+.06,cream);
  }
  m.box(x,z+.194,.108,.116,y,t,chalk);
}
function sash(m,x,z,w,y,h,c=chalk,light=false,tall=false) {
  const u=x-w*.5,v=x+w*.5,t=y+h;
  plane(m,x,z+.037,w+.23,y-.122,t+.116,shade);
  plane(m,x,z+.082,w,y,t,0xffffff,panes[+light]);
  if(!m.near)return;
  for(const a of [u,x,v])plane(m,a,z+.136,a===x?.076:.113,y-.054,t+.068,c);
  for(const b of (tall?[.25,.5,.74]:[.74]))
    plane(m,x,z+.145,w,y+h*b-.048,y+h*b+.043,c);
  m.box(x,z+.098,w+.35,.379,y-.184,y-.034,c);
  for(const a of [u,v])m.box(a,z+.079,.113,.214,y-.064,t+.09,c);
  m.box(x,z+.064,w+.234,.245,t-.034,t+.102,c);
}
function hinged(m,x,z,w,y,h,wood=false) {
  const t=y+h,edge=wood?ochre:cornice;
  plane(m,x,z+.05,w+.31,y,t+.18,shade);
  for(const s of sides) {
    const u=x+s*w*.25;
    m.box(u,z+.082,w*.49,.12,y,t,edge);
    plane(m,u,z+.177,w*.42,y+h*.34,t-.163,0xffffff,panes[0]);
    if(!m.near)continue;
    plane(m,u,z+.185,w*.39,y+.148,y+h*.31,tint(edge,.79));
    plane(m,u,z+.212,w*.343,y+.187,y+h*.286,edge);
    for(const a of [u-w*.21,u+w*.21])plane(m,a,z+.224,.054,y+h*.32,t-.085,edge);
    m.box(x+s*.102,z+.255,.061,.119,y+.856,y+1.233,wood?steel:ochre);
  }
  m.box(x,z+.055,w+.34,.282,t,t+.18,stone);
}
function eave(m,x,z,w,d,y,c=chalk) {
  m.box(x,z,w,d,y-.26,y,c,0,1,1,grey);
  if(m.near)m.box(x,z,w-.21,d-.19,y-.382,y-.262,tint(c,.76));
}
function landing(m,x,z,w,d,top,c=stone,base=-.64) {
  if(!m.near)m.box(x,z,w,d,base,top,c);
  if(m.near) {
    const p=(i,j)=>[x+i*w*.5,top,z+j*d*.5];
    m.wall(p(-1,1),p(1,1),p(-1,-1),p(1,-1),c,TEX.paving,w/1.28,d/1.18);
    for(const s of sides) {
      const a=p(s,-1),b=p(s,1),q=p(-s,s),r=p(s,s);
      for(const [u,v] of [[a,b],[q,r]])
        m.face([u[0],base,u[2]],[v[0],base,v[2]],v,u,c);
    }
  }
  m.tread(x,z,w,d,top);
}
// Each tier wraps around the landing on three or four sides for lateral
// approaches. Narrow flights terminate against the terminal wall.
function steps(m,x,z,w,d,start,n,wrap=false) {
  for(let i=1;i<=n;i++) {
    const r=(n-i)*.413,D=d+r+i*.024+(wrap?r:0);
    landing(m,x,z+d+r-D*.5,w+r*2,D,start+.16*i,i===n?0xd3cfc2:0xc5c0b4);
  }
}
function hedge(m,x,z,r,b,h,c) {
  const n=m.near?9:6,rb=r*.84;
  m.ring(x,z,rb,rb,b,r,r,b+h*.45,c,n,null,.18);
  m.ring(x,z,r,r,b+h*.45,r*.82,r*.82,b+h*.88,tint(c,1.09),n,null,.18);
  m.ring(x,z,r*.82,r*.82,b+h*.88,r*.42,r*.42,b+h,tint(c,1.24),n,tint(c,1.3),.18);
}
function planter(m,x,z,w,d,h=.62) {
  m.box(x,z,w,d,-.32,h,chalk,0,1,1,0x71644e);
  m.rect(x,z,w+.142,d+.142,Math.max(.76,h+.19));
  if(m.near)for(const s of sides) {
    m.box(x,z+s*d*.5,w+.15,.148,h-.143,h+.094,chalk);
    m.box(x+s*w*.5,z,.142,d-.164,h-.154,h+.094,chalk);
  }
}
function rail(m,x,z,w) {
  m.box(x,z,w,.19,.12,.29,grey);
  m.box(x,z,w,.112,1.19,1.285,steel);
  m.rect(x,z,w,.195,1.295);
  const n=Math.ceil(w/(m.near?.31:1.71));
  for(let i=0;i<=n;i++)m.box(x+w*(i/n-.5),z,.074,.085,.27,1.21,steel);
}
function bench(m,x,z) {
  m.box(x,z,2.04,.54,.52,.66,0x855839);
  m.box(x,z-.236,2.029,.092,.81,1.19,0x9d7247);
  m.rect(x,z,2.05,.58,1.2);
  for(const s of sides)m.box(x+s*.828,z-.144,.093,.18,.115,1.152,steel);
  if(m.near) {
    for(const y of [.943,1.072])plane(m,x,z-.164,2.034,y,y+.03,0x523b2b);
    for(const d of [-.08,.08])m.box(x,z+d,2.038,.03,.638,.682,0x60432e);
  }
}
function billboard(m,x,z,w,y,h,color) {
  // Match the two untranscribed bands, with separate folded metal frames.
  m.box(x,z,w,.206,y,y+h,color);
  if(!m.near)return;
  for(const b of [y,y+h])m.box(x,z+.096,w+.121,.095,b-.04,b+.04,cornice);
  for(const s of sides)m.box(x+s*w*.5,z+.083,.123,.136,y,y+h,grey);
}
function notice(m,x,z,y,w,h) {
  if(!m.near)return;
  tablet(m,x,z,w,y,y+h,timetable,0xb5ae9c);
}

// Rounded heads consist of a glazed fan, recessed reveal and curved
// archivolt. At the main opening only the transom is glazed.
function lunette(m,x,z,y,r,border,c) {
  const n=m.near?16:8;
  const pt=(j,d,h)=>[x+d*cos(j*PI/n),y+d*sin(j*PI/n),z+h];
  for(let i=0;i<n;i++) {
    m.tri([x,y,z+.058],pt(i,r,.058),pt(i+1,r,.058),glass);
    m.face(pt(i,r,.173),pt(i,r+border,.173),pt(i+1,r+border,.173),pt(i+1,r,.173),c);
    if(m.near) {
      for(const R of [r,r+border])
        m.face(pt(i,R,.041),pt(i,R,.174),pt(i+1,R,.174),pt(i+1,R,.041),
          R===r?shade:tint(c,.81));
      if(i>0 && !(i%4))m.beam([x,y,z+.116],pt(i,r,.114),.063,steel);
    }
  }
}
function archedBay(m,x,z) {
  const blue=0x547186;
  plane(m,x,z+.056,1.476,1.34,4.56,0xffffff,panes[0]);
  lunette(m,x,z,4.56,.738,.166,chalk);
  for(const s of sides)m.box(x+s*.819,z+.077,.166,.191,1.23,4.56,chalk);
  m.box(x,z+.068,1.72,.277,1.17,1.34,stone);
  plane(m,x,z+.163,1.52,4.49,4.592,blue);
  if(m.near){
    plane(m,x,z+.153,.106,1.32,3.44,blue);
    plane(m,x,z+.161,1.47,3.382,3.484,blue);
    tablet(m,x,z,1.062,6.13,7.002,rosette,cornice);
  }
}
function jongjuWing(m,s) {
  const edge=s>0?26.89:24.53,w=edge-5.18,x=s*(edge+5.18)/2;
  const f=s>0?5.92:5.05,b=s>0?-7.38:-6.65,d=f-b,z=(b+f)*.5;
  const body=0xdcd2bf;
  m.box(x,z,w,d,-1.41,8.28,body);
  m.rect(x,z,w+.382,d+.382,10.07);
  m.box(x,z,w+.159,d+.226,-.251,.784,grey);
  eave(m,x,z,w+.89,d+.84,8.584,stone);
  // A low roof hidden by the stepped parapets on both long faces.
  m.box(x,z,w-.211,d-.143,8.556,8.704,0x897b6d);
  for(const v of sides)m.frame(0,v>0?f:b,v>0?0:PI,()=>{
    const a=s*v,mid=x*v,step=w/7;
    m.box(mid,-.245,w,.493,8.53,9.665,body);
    for(const sign of sides) {
      const u=mid+sign*(w/2-1.91);
      m.box(u,-.246,3.813,.479,9.654,10.206,body);
      m.box(u+sign*1.71,-.247,.437,.58,9.679,10.537,body);
      if(m.near) {
        const t=absval=>mid+sign*(w/2-absval);
        m.beam([t(1.997),9.293,.051],[t(2.929),9.636,.051],.07,grey);
        m.beam([t(1.997),9.293,.051],[t(1.064),9.636,.051],.07,grey);
        m.beam([t(1.997),9.971,.051],[t(2.929),9.636,.051],.07,grey);
        m.beam([t(1.997),9.971,.051],[t(1.064),9.636,.051],.07,grey);
      }
    }
    for(let i=0;i<7;i++){
      const u=a*(5.18+(i+.5)*step);
      if(i<3)archedBay(m,u,0);
      else {
        sash(m,u,0,1.18,5.5,2.10,0x748d99,v<0&&i===4);
        if(i===5 && a<0 && v>0)hinged(m,u,.007,1.337,.142,2.715);
        else sash(m,u,0,1.18,1.42,2.10,0x748d99,v<0&&i===4);
      }
      if(m.near && i>0) {
        m.box(u-a*step*.5,.042,.285,.129,.77,8.05,0xcfc5b3);
        m.box(u-a*step*.5,.081,.354,.211,7.91,8.29,cream);
      }
    }
    if(v>0)billboard(m,mid,.134,w-7.82,8.991,1.223,ink);
    if(m.near) {
      m.box(mid,.041,w,.304,7.977,8.196,cornice);
      for(let i=1;i<=5;i++)m.box(a*(edge-.632*i),-.24,.28,.498,10.142,10.432,body);
    }
  });
  m.frame(s*edge,z,-s*PI/2,()=>{
    for(const u of [-3.63,0,3.63])for(const y of [1.41,5.51])sash(m,u,0,1.24,y,2.04,cream);
    m.box(0,-.176,d,.35,8.581,9.66,body);
  });
}
function passageEnd(m,town) {
  const c=0xded5c5;
  m.box(0,-.44,10.68,.85,8.281,11.145,c);
  for(const s of sides){
    m.box(3.93*s,-.422,2.85,.919,11.13,11.79,c);
    for(const x of [3.071,5.051])m.box(x*s,-.428,.48,.971,11.68,12.02,cornice);
    m.box(1.937*s,.053,.348,.26,.63,4.38,chalk);
    m.box(4.016*s,.012,2.25,.195,.731,8.41,0xe5ddcd);
    for(const y of [1.391,4.672])sash(m,4.016*s,.113,1.126,y,2.075,cream);
    if(m.near){
      for(const x of [2.752,5.16])m.box(x*s,.01,.14,.239,.79,11.14,cornice);
      m.box(4.02*s,.022,2.29,.257,.58,.96,grey);
    }
  }
  if(m.near)for(const y of [7.51,8.78,10.52])plane(m,0,.187,10.43,y,y+.065,0xbcb4a4);
  lunette(m,0,0,4.38,1.764,.349,chalk);
  m.box(0,.13,3.61,.137,4.264,4.397,cornice);
  m.box(0,-.272,6.11,.657,8.35,13.21,c);
  eave(m,0,-.281,6.749,.997,13.428,shade);
  tablet(m,0,.191,town?5.14:2.168,7.038,8.124,town?jongjuTown:jongju);
  if(!town)pictures(m,0,.14,3.911,9.149,11.626);
  else if(m.near) {
    m.box(0,.065,4.841,.234,9.063,11.58,0xc9c3b6);
    tablet(m,0,.202,1.942,9.53,11.12,rosette);
  }
  if(!m.near)return;
  for(const s of sides) {
    // The doors are folded back to the sides of the mapped through path.
    m.frame(s*1.796,-.613,s*PI/2,()=>{
      m.box(0,0,1.196,.102,.642,3.146,cream);
      plane(m,0,.068,1.014,1.62,2.985,0xffffff,panes[0]);
      plane(m,0,.078,.064,1.609,2.996,cornice);
      m.box(.421,.119,.063,.112,1.53,1.94,ochre);
    });
  }
  for(const s of [-1,0,1])plane(m,s*1.156,.042,1.068,3.28,4.237,glass);
  m.box(0,.01,3.62,.194,3.097,3.272,cornice);
}
export function jongjuStation(m) {
  landing(m,0,4.4,59.2,53.2,.12,0xc6c1b5);
  m.frame(-1.31,0,0,()=>{
    for(const s of sides)jongjuWing(m,s);
    const front=8.365,back=-9.86,depth=front-back,z=(front+back)*.5;
    // Keep a 3.52 m open route on the axis of the recorded footway.
    for(const s of sides) {
      m.box(3.495*s,z,3.47,depth,-1.34,8.61,0xded5c5);
      m.rect(3.495*s,z,3.877,depth+.602,12.023);
    }
    m.box(0,z,3.529,depth,3.124,8.61,cream);
    m.rect(0,z,3.525,depth,13.432,3.1);
    m.box(0,z,10.387,depth-.85,8.56,10.732,0xd3cbbb);
    m.box(0,z,5.91,depth-1.102,10.65,12.916,0xc5bdad,0,1,1,grey);
    landing(m,0,z,3.610,depth+.07,.60,0xd0c9b9);
    m.frame(0,front,0,()=>{passageEnd(m,false);steps(m,0,-.024,5.61,1.79,.12,3);});
    m.frame(0,back,PI,()=>{passageEnd(m,true);steps(m,0,-.024,5.63,1.75,.12,3);});
    if(m.near) {
      for(const s of sides)m.frame(1.749*s,z,s*PI/2,()=>{
        plane(m,0,.027,depth-.92,.61,1.233,0x88867a);
        for(const a of [-5.17,0,5.17]) {
          plane(m,a,.035,3.998,1.274,2.72,0xc7bca4);
          for(const u of [-1.134,0,1.134])notice(m,a+u,.05,1.33,.935,1.285);
        }
      });
      for(const a of [-6,-2,2,6]) {
        m.box(0,z+a,3.54,.184,2.9,3.155,stone);
        plane(m,0,z+a+.12,.681,2.94,3.102,chalk);
        m.box(0,z+a,1.44,.27,2.81,2.914,chalk);
      }
    }
    // The rows of clipped trees and the gate sit short of the east-west walk.
    for(const s of sides) {
      const w=s>0?20.75:19.3;
      rail(m,s*(4.14+w*.5),15.602,w);
      m.box(s*4.009,15.584,1.108,1.246,-.201,2.157,0xc2bdb1);
      m.box(s*4.009,15.584,1.245,1.342,2.134,2.313,grey);
      m.rect(s*4.009,15.584,1.24,1.34,2.321);
      planter(m,s*(5.38+w*.45),12.526,w*.902,4.322,.385);
      for(const u of [7.61,14.76,21.68]) {
        const h=u<10?4.917:u<19?5.471:5.752;
        m.disc(s*u,12.063,.168,.366,1.684,0x635243,7);
        hedge(m,s*u,12.063,1.94,1.323,h-1.322,0x304832);
        m.rect(s*u,12.063,3.15,3.47,h);
      }
      m.rect(s*14.52,13.62,18.47,1.69,1.191);
      if(m.near)for(let j=0;j<11;j++)hedge(m,s*(6.12+j*1.68),13.62,.837,.381,.804,j%3?0x435633:0x566637);
      bench(m,s*18.48,-10.92);
    }
  });
}

// Chongjin. The outer piers and the splayed shoulders stand proud of the
// clock recess. The 2014 street view shows two rows of wing windows.
function chongjinWing(m,s) {
  const sand=0xc3c2bc,moss=0x908a82;
  const a=6.08,w=24.32,d=16.72,x=s*(a+w/2),step=w/8;
  m.box(x,0,w,d,-1.53,8.021,sand);
  m.rect(x,0,w+.368,d+.581,10.173);
  m.box(x,0,w+.119,d+.142,-.34,1.168,moss);
  eave(m,x,0,w+.694,d+.784,8.323,stone);
  m.box(x,0,w-.342,d-.351,8.319,8.556,0x79776a);
  for(const v of sides)m.frame(0,v*d/2,v>0?0:PI,()=>{
    const mid=x*v,h=s*v;
    m.box(mid,-.18,w,.364,8.224,9.858,cornice);
    m.box(mid,-.182,w+.261,.674,9.841,10.151,shade);
    m.box(mid,.025,w+.287,.648,8.509,8.657,cream);
    // Painted band between two narrow coping courses. The inscriptions
    // are intentionally omitted. Their wording and date are uncertain.
    if(v>0)billboard(m,mid,.066,w-.981,8.712,1.014,0xe6e4d9);
    else {
      // The platform side has warm render, contrasting white bands
      // and a darker base course below the ground floor windows.
      plane(m,mid,.014,w,1.199,8.18,0xdb9177);
      plane(m,mid,.049,w,3.612,3.944,cream);
      plane(m,mid,.031,w,3.944,4.09,0xab6a5a);
      for(const d of sides)m.box(mid+d*(w/2-.173),.088,.28,.257,1.167,8.22,cream);
    }
    for(let i=0;i<8;i++) {
      const u=h*(a+(i+.5)*step);
      if(v===1) {
        // The October 2014 view shows a solid spandrel across
        // each bay. The glazed openings do not run floor to floor.
        for(const y of [1.304,5.234]){
          sash(m,u,0,1.418,y,2.156,0xc5c6c1,i===1||i===6,true);
          if(m.near){
            m.box(u,.121,1.833,.269,y-.132,y-.017,cream);
            m.box(u,.081,1.862,.17,y+2.193,y+2.321,0xd3d2c8);
          }
        }
      }else {
        if(i%4===1)hinged(m,u,0,1.958,.295,2.829);
        else sash(m,u,0,1.346,1.275,2.275,0xb7b9b2,i===4);
        sash(m,u,0,1.42,5.432,2.104,cream,i===5);
      }
      if(!m.near)continue;
      for(const side of sides) {
        const line=u+side*.94;
        m.box(line,.098,.206,.263,1.11,7.808,0xc7c5b6);
        m.box(line,.122,.39,.34,7.566,7.859,plaster);
      }
      m.box(u,.133,2.952,.217,.34,1.09,v>0?0xaaa9a1:i%2?0x83776f:0x8b7d75);
      m.box(u,.117,3.012,.29,1.117,1.224,cornice);
    }
    if(m.near)for(const u of [mid-w/2+.177,mid+w/2-.177]) {
      m.box(u,.116,.388,.456,.421,7.899,cream);
      m.box(u,.108,.531,.541,7.572,8.173,stone);
      m.box(u,.061,.387,.36,8.314,10.355,stone);
    }
  });
  m.frame(s*30.4,0,-s*PI/2,()=>{
    for(const u of [-5.76,-1.92,1.92,5.76])sash(m,u,0,1.273,1.444,5.917,0xbcbcb1,false,true);
    m.box(0,-.196,d,.414,8.3,9.891,cornice);
    m.box(0,-.241,d+.328,.619,9.854,10.136,shade);
  });
}
function chongjinDoor(m,front) {
  const trim=0xf0eadb;
  m.box(0,.01,4.86,.411,.889,4.773,stone);
  plane(m,0,.237,4.45,.916,4.628,shade);
  for(const s of sides) {
    hinged(m,s*1.066,.275,1.845,.933,2.413);
    m.box(s*2.397,.037,.229,.686,.83,4.975,trim);
    plane(m,s*1.049,.299,2.001,3.572,4.596,glass);
    if(m.near) {
      plane(m,s*1.049,.345,.078,3.572,4.596,cornice);
      m.box(s*3.653,.087,.968,.334,-.124,1.27,0x91a299);
      notice(m,3.34*s,.077,1.697,.754,1.381);
    }
  }
  m.box(0,.107,5.074,.515,4.72,4.96,cream);
  // One square-framed dial on the photographed town face.
  if(front) {
    m.box(0,.042,4.963,.245,5.621,13.146,0x535e60);
    for(let i=-3;i<=3;i++) {
      plane(m,i*.669,.198,.527,5.748,13.115,i%2?0x364348:0x445053);
      if(m.near)m.box(i*.669+.309,.205,.097,.16,5.774,13.159,0xb3b9b0);
    }
    m.box(0,.239,4.329,.308,6.653,8.381,stone);
    tablet(m,0,.446,4.046,6.844,8.229,chongjin,cream);
    m.box(0,.303,3.48,.335,8.924,12.589,shade);
    tablet(m,0,.503,3.124,9.178,12.441,clock,stone);
  } else {
    for(const s of [-1,0,1])sash(m,s*1.54,0,1.037,8.109,4.094,plaster,s===0,true);
    tablet(m,0,.179,4.685,6.267,7.761,chongjin);
  }
  for(const s of sides) {
    m.box(s*2.589,.317,.465,.851,5.491,13.175,trim);
    sash(m,s*3.889,0,1.581,7.101,5.532,0xc0c3b9,false,true);
    m.box(s*5.379,.21,1.517,.62,5.443,13.126,plaster);
    if(m.near) {
      m.box(s*5.612,.171,.913,.533,.22,5.044,plaster);
      m.box(s*5.539,.293,1.12,.458,.175,1.14,0x98aba1);
      m.box(s*5.53,.296,1.18,.513,1.137,1.317,stone);
      m.box(s*3.89,.06,1.981,.284,6.823,7.023,stone);
      m.box(s*4.875,.623,.112,.798,5.723,6.08,steel);
      m.box(s*4.875,.922,.431,.401,5.97,6.244,cream);
    }
  }
  m.box(0,.168,12.297,.684,12.993,16.116,plaster);
  m.box(0,.155,7.531,.687,16.069,18.016,plaster);
  m.box(0,.129,7.768,.715,17.961,18.219,0xc3c1b8);
  for(const s of sides) {
    m.box(s*5.932,.151,.49,.76,16.067,16.563,plaster);
    m.box(s*3.537,.147,.585,.844,18.117,18.497,plaster);
    if(m.near)for(let j=0;j<4;j++)
      plane(m,s*4.571,.545,2.834,13.511+j*.666,13.563+j*.666,stone);
  }
  if(front) {
    // The paired panel faces the square above the clock. The opposite
    // face is outside this photograph.
    pictures(m,0,.643,4.047,13.958,16.526);
  }
}
function chongjinCanopy(m) {
  // The town entrance cantilevers over the upper landing and side returns.
  eave(m,0,11.478,13.922,4.014,5.531,cream);
  m.rect(0,11.478,13.922,4.014,5.535,5.121);
  if(!m.near)return;
  m.box(0,13.486,13.97,.13,5.308,5.54,stone);
  for(const i of [-2,-1,0,1,2]) {
    const x=i*2.611;
    m.box(x,11.687,.217,3.471,4.991,5.171,stone);
    m.box(x,12.157,1.098,.357,4.935,5.019,chalk);
  }
  for(const s of sides) {
    m.beam([s*5.424,5.627,10.197],[s*5.424,5.721,13.039],.113,steel);
    m.beam([s*5.424,6.657,10.197],[s*5.424,5.681,13.039],.084,steel);
    m.box(s*5.424,13.039,.196,.196,5.502,5.785,steel);
  }
}
function platformWalk(m) {
  // Inferred shelter, clear passage between the hall and the line of posts.
  m.frame(0,0,PI,()=>{
    eave(m,0,11.966,57.936,7.634,4.862,stone);
    m.rect(0,11.966,57.946,7.631,4.864,4.073);
    landing(m,0,11.96,58.3,7.64,.28,0xcac6bb);
    steps(m,0,9.721,11.706,1.73,.28,4,true);
    for(let i=-5;i<=5;i++) {
      const x=i*5.421;
      m.box(x,14.438,.393,.461,.124,4.623,cream);
      m.box(x,14.438,.649,.662,.198,.889,0x798982);
      m.rect(x,14.438,.652,.679,4.662);
      if(m.near) {
        m.box(x,14.438,.696,.866,4.078,4.258,cornice);
        m.box(x,12.11,.292,6.945,4.244,4.527,plaster);
        m.beam([x,3.371,14.438],[x,4.267,13.31],.121,shade);
        m.beam([x,3.371,14.438],[x,4.267,15.438],.121,shade);
        if(i<5)m.box(x+2.71,12.414,1.621,.346,4.376,4.515,chalk);
      }
    }
    m.box(0,14.431,57.711,.318,4.253,4.471,stone);
  });
}
export function chongjinStation(m) {
  landing(m,0,4.037,69.02,43.343,.12,0xc8c4b9);
  for(const s of sides)chongjinWing(m,s);
  m.box(0,0,12.26,19.543,-1.486,15.528,0xdad5c8);
  m.rect(0,0,12.413,20.59,18.493);
  m.box(0,0,7.216,18.991,15.461,17.481,plaster,0,1,1,shade);
  m.box(0,0,11.821,19.123,15.501,15.671,0x958d7f);
  for(const s of sides)m.frame(0,s*9.771,s>0?0:PI,()=>chongjinDoor(m,s>0));
  chongjinCanopy(m);
  steps(m,0,9.744,12.448,3.487,.12,5,true);
  platformWalk(m);
  for(const s of sides) {
    bench(m,17.542*s,12.116);
    bench(m,22.656*s,12.116);
    if(m.near) {
      const x=20.113*s;
      m.box(x,12.122,.445,.454,.12,1.006,0x507069);
      m.box(x,12.122,.519,.521,.962,1.093,cream);
      m.box(x,12.364,.297,.073,.716,.888,0x272c2c);
      m.rect(x,12.132,.531,.532,1.099);
    }
  }
}

// Low country station at Unjon. A continuous covered walk separates the
// outer row of white piers from the doors and transomed windows behind them.
function unjonRoof(m) {
  const e=7.115,t=8.409,r=15.064,w=20.223,d=5.489,roof=0x958577;
  for(const s of sides) {
    const a=[-w,e,s*d],b=[w,e,s*d],c=[r,t,0],f=[-r,t,0];
    m.face(a,b,c,f,s>0?roof:0x8c8072);
    m.tri([s*w,e,-d],[s*w,e,d],[s*r,t,0],0x887865);
    m.beam([s*w,e,d],[s*r,t,0],.135,0xb5aa99);
    m.beam([s*w,e,-d],[s*r,t,0],.135,0xb5aa99);
    if(!m.near)continue;
    for(let i=-47;i<=47;i++) {
      const k=i/48;
      m.beam([k*w,e+.011,s*d],[k*r,t+.011,0],.048,0xb4a392);
    }
    for(let i=1;i<9;i++){
      const k=i/9,v=w-k*(w-r),y=e+k*(t-e),z=s*d*(1-k);
      m.beam([-v,y+.027,z],[v,y+.027,z],.036,0x7e6f60);
    }
  }
  m.box(0,0,2*r+.096,.212,t-.081,t+.122,stone);
  eave(m,0,0,40.521,11.054,7.114,0xe6e3dd);
}
function unjonFront(m) {
  const front=5.558,h=0xeceae6;
  m.box(0,front-.324,10.211,.654,4.261,8.989,h);
  m.box(0,front-.295,4.492,.655,6.028,9.951,chalk);
  m.box(0,front+.138,3.667,.471,9.145,9.321,cream);
  pictures(m,0,front+.074,3.021,6.574,8.384);
  tablet(m,0,front+.084,1.873,4.873,5.739,unjon,chalk);
  m.box(0,front+.057,10.277,.398,4.116,4.351,plaster);
  if(m.near) {
    m.box(0,front+.294,.341,.247,4.406,4.583,shade);
    m.box(0,front+.374,.238,.175,4.371,4.49,chalk);
    for(let i=-21;i<=21;i++)m.box(i*.233,front+.269,.158,.108,4.157,4.314,cream);
    for(let i=-5;i<=5;i++)plane(m,i*.391,front+.092,.031,9.453,9.939,0xc1bdb6);
    plane(m,0,front+.102,4.373,9.531,9.563,stone);
  }
  for(const s of sides) {
    const x=4.866*s;
    m.box(x,front-.296,.472,.745,4.347,9.366,chalk);
    if(m.near) {
      for(const u of [2.471,4.289,4.871]) {
        const a=u>4.6?.081:.021;
        for(let j=0;j<13;j++) {
          const y=5.947+j*.236;
          plane(m,s*u,front+a+.046,u>4.6?.365:.322,y,y+.043,0xaaa9a4);
          m.box(s*u,front+a,.318,.111,y+.048,y+.211,chalk);
        }
      }
      for(let j=0;j<7;j++) {
        const u=s*(1.211+j*.483);
        m.beam([u-.227,4.585,front+.054],[u,5.421,front+.054],.041,0xc2c2ba);
        m.beam([u,5.421,front+.054],[u+.214,4.585,front+.054],.055,chalk);
      }
    }
    // A short projecting white strip over the floral relief, left unlettered.
    billboard(m,10.812*s,front+.119,7.621,6.537,1.147,chalk);
    for(let i=0;i<5;i++) {
      const u=s*(5.067+(i+.5)*2.946);
      plane(m,u,front+.018,2.96,4.391,5.112,0xffffff,fret);
      plane(m,u,front+.099,2.934,5.457,6.263,0xffffff,scroll);
      if(!m.near)continue;
      m.box(u,front-.017,2.934,.182,5.203,5.421,0xb9b8b2);
      if(!(i%2)){
        m.box(u,front+.07,.151,.34,5.005,5.353,grey);
        m.box(u,front+.195,.191,.172,4.928,5.151,cream);
      }
    }
    m.box(12.419*s,front-.147,14.691,.318,5.416,6.488,h);
    m.box(12.419*s,front-.213,14.651,.528,6.398,6.587,plaster);
  }
}
function unjonWindows(m) {
  m.box(0,0,39.719,10.931,4.151,6.849,0xe8e3da);
  m.rect(0,0,39.719,10.931,7.438,4.143);
  m.box(0,-1.554,39.764,7.866,-1.2,4.298,0xeee9df);
  m.rect(0,-1.554,40.141,8.482,7.298);
  m.box(0,-1.554,39.881,7.971,-.056,.337,ink);
  m.frame(0,2.379,0,()=>{
    hinged(m,0,.013,2.034,.296,2.571,true);
    if(m.near) {
      plane(m,0,.257,2.314,3.146,3.724,cream);
      plane(m,0,.294,1.932,3.421,3.483,ink);
    }
    for(const s of sides){
      const x=s*3.458;
      sash(m,x,0,1.433,1.195,2.431,chalk);
      m.box(2.047*s,.037,.44,.235,.233,4.183,plaster);
      m.box(2.047*s,.065,.454,.286,.268,.429,ink);
      notice(m,x,.132,s>0?.861:.69,s>0?1.682:1.115,s>0?2.04:1.639);
      for(let i=0;i<5;i++) {
        const u=s*(5.067+(i+.5)*2.946);
        if(i===1&&s<0||i===3&&s>0)
          hinged(m,u,0,1.472,.134,2.725);
        else sash(m,u,0,1.396,1.133,2.463,chalk,i===0||i===4);
      }
    }
  });
  for(const s of sides) {
    m.frame(s*19.882,-1.554,-s*PI/2,()=>{
      for(const u of [-2.393,0,2.393])sash(m,u,0,1.413,1.203,2.435,cream);
      if(m.near)m.box(0,.042,7.832,.155,4.485,4.759,0xbcc0b8);
    });
    for(let i=0;i<=5;i++){
      const u=i===5?19.538:i===0?4.866:5.067+i*2.946;
      const x=s*u,w=i===0?.462:.572;
      m.box(x,5.234,w,.585,.077,4.219,chalk);
      m.box(x,5.234,w+.063,.633,.051,i?.346:.499,ink);
      m.rect(x,5.234,w+.073,.673,4.288);
      if(!m.near)continue;
      if(i===0)for(let j=0;j<11;j++)
        plane(m,x,5.568,w-.067,.919+j*.277,.954+j*.277,0xb1afa7);
      m.box(x,5.234,w+.108,.691,4.069,4.237,plaster);
    }
  }
  if(m.near)for(const u of [-16,-9,-2,2,9,16])
    m.box(u,3.688,.469,.368,4.012,4.168,chalk);
}
function unjonTownEntrance(m) {
  m.frame(0,5.487,0,()=>{
    m.box(0,-.139,9.721,.411,4.339,7.616,chalk);
    eave(m,0,1.185,10.466,2.917,4.08,cream);
    m.rect(0,1.185,10.466,2.917,4.131,3.681);
    tablet(m,0,.149,3.488,5.02,6.181,unjonTown,plaster);
    for(const s of sides) {
      hinged(m,s*1.251,.024,1.982,.291,2.539,true);
      sash(m,s*3.667,0,1.361,1.192,2.326,chalk,true);
      m.box(s*4.585,2.119,.417,.468,.239,3.871,cream);
      m.box(s*4.585,2.119,.524,.557,.174,.473,ink);
      m.rect(s*4.585,2.119,.526,.559,3.924);
      m.box(s*4.654,-.101,.461,.473,4.047,7.941,plaster);
      for(let i=0;i<5;i++) {
        const x=s*(6.496+i*2.92);
        sash(m,x,0,1.325,1.151,2.395,cream,i===3);
        plane(m,x,.043,2.893,4.673,5.327,0xffffff,fret);
      }
    }
    steps(m,0,-.043,10.728,3.863,.12,1);
  });
}
// Multi-stem evergreens beside two low rectangular flower beds, both visible
// in the broad platform view. Keep the open central approach clear.
function unjonGarden(m,s) {
  const x=s*10.72,z=14.739,green=0x35462d;
  const h=s>0?7.281:7.582;
  m.rect(x,z,2.113,2.116,h);
  m.disc(x,z,.765,.105,.263,0x7a7064,9);
  if(m.near) {
    for(let i=0;i<14;i++) {
      const a=i*TAU/14;
      m.disc(x+.83*cos(a),z+.83*sin(a),.153,.108,.319+(i%3)*.042,chalk,5);
    }
  }
  for(let i=0;i<5;i++) {
    const a=i*TAU/5;
    m.beam([x+.185*cos(a),.178,z+.183*sin(a)],
      [x+.972*cos(a),3.548,z+.968*sin(a)],.147,0x55483c,5);
    if(m.near) {
      const r=1.216+.179*(i%3);
      hedge(m,x+r*cos(a),z+r*sin(a),1.155,2.134+(i%3)*.17,2.921+(i%4)*.357,
        tint(green,.79+.06*i));
    }
  }
  const n=m.near?11:7;
  m.ring(x,z,1.673,1.673,2.058,2.376,2.376,3.347,green,n,null,.042);
  m.ring(x,z,2.376,2.376,3.347,1.41,1.41,h-1.286,0x405439,n,null,.042);
  m.ring(x,z,1.41,1.41,h-1.286,.258,.258,h,0x4d5f44,n,0x627b50,.042);
  const bx=s*17.289;
  planter(m,bx,z,6.793,1.682,.54);
  if(m.near){
    for(let i=-6;i<=6;i++){
      const c=i%3?0xa46a54:0xb63830;
      hedge(m,bx+i*.487,z+.142*(i%2),.318,.541,.37+.095*(i%2),i%3?0x616b40:0x65713e);
      m.disc(bx+i*.487,z+.142*(i%2),.147,.841+.095*(i%2),.971+.095*(i%2),c,5);
    }
    m.rect(bx,z,6.921,1.806,1.095);
  }
}
export function unjonStation(m) {
  landing(m,0,3.321,43.106,36.241,.12,0xc0baae);
  // Shallow sill only, so the gallery stays open end to end.
  steps(m,0,2.279,10.211,4.042,.12,1);
  unjonWindows(m);
  unjonFront(m);
  m.frame(0,0,PI,()=>unjonTownEntrance(m));
  unjonRoof(m);
  for(const s of sides)unjonGarden(m,s);
}
