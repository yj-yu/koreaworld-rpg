// Songdowon International Children's Camp. Local outlines from OSM
// w718369128 and footpath w718369127, in the same frame as the pond.
// The radial ribs follow the aerial silhouette. The height, screened
// bays, glazed doors, roosts and interior planting are interpretations.
import { PI, TAU, cos, sin, round, hypot, mix, tint } from './model-kit.mjs';

const shell=[
  [227.17,276.47],[231.66,277.88],[236.38,278.08],[241.02,277.09],[245.29,274.94],
  [248.91,271.78],[251.65,267.81],[245.19,263.18],[246.73,259.49],[246.95,255.51],
  [245.80,251.74],[243.44,248.62],[240.14,246.54],[236.32,245.75],[232.43,246.34],
  [228.02,242.11],[223.94,244.61],[220.58,248.06],[218.17,252.24],[216.87,256.86],
  [216.74,261.66],[217.82,266.29],[220.03,270.48],[223.21,273.94]
];

const center=[235.28,258.87], chalk=0xe3ece2, rib=0x88b6ae, rail=0x62837c;
const frame=0x395453, curb=0xa5aaa1, sill=0xd2ccbc, earth=0x998969;
const pair=(q,i)=>[q[(i+q.length)%q.length],q[(i+1)%q.length]];
const at=([x,z],y)=>[x,y,z];
const point=(p,f,y)=>at(mix(center,p,f),y);
function strip(m,a,b,h,t,c) {
  m.face(at(a,h),at(b,h),at(b,t),at(a,t),c);
}

// The two arcs of the crescent have different radii. Each roof rib
// climbs from the surveyed perimeter to a circular ventilation cap.
function canopy(m,outline) {
  const top=p=>{
    const a=Math.atan2(p[1]-center[1],p[0]-center[0]);
    return [center[0]+2.35*cos(a),8.87,center[1]+2.35*sin(a)];
  };
  const section=(p,t)=>{
    const base=point(p,1.018,4.92);
    const q=mix(base,top(p),t);
    q[1]+=.85*Math.sin(t*PI);
    return q;
  };
  const n=m.near?5:2;
  for(let i=0;i<outline.length;i++) {
    const [p,q]=pair(outline,i);
    const a=section(p,0),b=section(q,0);
    const edge=([x,y,z])=>[x,y-.36,z];
    m.face(a,b,edge(b),edge(a),rib);
    m.face(point(p,1,4.56),point(q,1,4.56),edge(b),edge(a),frame);
    for(let j=0;j<n;j++){
      const p0=section(p,j/n),p1=section(p,(j+1)/n);
      const q0=section(q,j/n),q1=section(q,(j+1)/n);
      m.face(p0,q0,q1,p1,tint(i%3===1?0xc3dad2:0xd7e5d9,.95+.048*sin(i*4.7+j*.27)));
      if(m.near)m.beam(p0,p1,.135,i%2?rib:chalk);
    }
    if(m.near) {
      const truss=point(p,1,4.37);
      m.beam(truss,point(p,.19,7.51),.13,rail);
      for(let k=1;k<5;k++) {
        const low=mix(truss,point(p,.19,7.51),k/5);
        m.beam(low,section(p,k/5),.066,rib);
        m.beam(low,section(p,(k+1)/5),.054,rib);
      }
    }
    m.tri(at(center,8.88),top(p),top(q),frame);
  }
  const [x,z]=center;
  m.disc(x,z,2.38,8.84,9.52,frame,16);
  if(m.near)for(let j=0;j<3;j++){
    const y=8.98+j*.166;
    m.ring(x,z,2.49,2.49,y,2.39,2.39,y+.077,rail,20,null);
  }
  m.ring(x,z,2.86,2.86,9.48,.46,.46,9.93,chalk,20);
  m.disc(x,z,.5,9.9,10,rail,12);
}

function enclosure(m) {
  for(let i=0;i<shell.length;i++){
    const [p,q]=pair(shell,i);
    const open=i!==8 && i!==11 && i!==21;
    const len=hypot(q[0]-p[0],q[1]-p[1]);
    const pos=(t,y,f=1)=>point(mix(p,q,t),f,y);
    const base=open?.62:.12;
    strip(m,p,q,-.42,base,sill);
    strip(m,p,q,4.3,4.56,chalk);
    m.tri(at(center,.14),point(p,1,.14),point(q,1,.14),i%2?earth:0x938768);
    if(!m.near) {
      strip(m,p,q,base,4.3,open?0x587676:0x375358);
      continue;
    }
    m.beam(at(p,.03),at(p,4.56),.2,chalk,6);
    m.beam(at(p,base),at(q,base),.126,rail);
    if(!open){
      // A pair of recessed doors with a header and two brass handles.
      strip(m,p,q,base,4.3,0x526968);
      for(const t of [.125,.489,.512,.875])m.beam(pos(t,base,1.007),pos(t,2.53,1.007),.088,frame);
      for(const y of [.22,1.01,2.53,4.1])m.beam(pos(0,y,1.007),pos(1,y,1.007),.092,rail);
      for(const [l,r] of [[.148,.474],[.526,.852]]) {
        const p=(t,y)=>pos(t,y,1.003);
        m.face(p(l,1.07),p(r,1.07),p(r,2.46),p(l,2.46),0x354f4c);
        m.face(p(l,.3),p(r,.3),p(r,.93),p(l,.93),0x668783);
        m.tri(p(l,2.35),p(r,2.35),p(r,1.87),0x57716f);
        m.face(p(l,3.24),p(r,3.24),p(r,4),p(l,4),0x9cbbb9);
      }
      for(const t of [.456,.544])m.beam(pos(t,1.11,1.013),pos(t,1.62,1.013),.06,0xbda66d);
      for(const t of [.15,.85])m.beam(pos(t,2.58),pos(t,3.04,1.047),.094,rib);
      m.face(pos(.02,3.11),pos(.98,3.11),pos(.98,3.04,1.057),pos(.02,3.04,1.057),rib);
      continue;
    }
    // Fine battens are narrow, two-sided sheets, supported by three rails.
    // Keep gaps open to the birds and branches behind the screen.
    const n=round(len/.276);
    for(let k=1;k<n;k++){
      const t=k/n;
      if(k%5===0)m.beam(pos(t,base),pos(t,4.3),.072,rail);
      else {
        const d=.016/len;
        m.face(pos(t-d,base),pos(t+d,base),pos(t+d,4.3),pos(t-d,4.3),frame);
      }
    }
    for(const y of [1.38,2.44,3.57]){
      m.face(pos(0,y,1.002),pos(1,y,1.002),pos(1,y+.044,1.002),pos(0,y+.044,1.002),rail);
    }
    for(const t of [.08,.92])m.beam(pos(t,4.29),pos(t,5.17,.86),.094,rail);
  }
  m.block(shell,5.01);
  m.block(shell.map(p=>mix(center,p,.82)),8.9,4.96);
}

function perch(m,x,y,z,rot,i) {
  const belly=i%3===0?0xb46e41:0xd3d1ad,wing=i%3===0?0x4e5340:0x587778;
  m.frame(x,z,rot,()=>{
    for(const s of [-1,1])m.beam([.02,y,s*.037],[.05,y+.115,s*.037],.04,0x896443);
    m.ring(0,0,.095,.063,y+.077,.196,.098,y+.16,belly,7,null);
    m.ring(0,0,.196,.098,y+.16,.117,.056,y+.24,wing,7);
    m.ring(.137,0,.082,.074,y+.188,.074,.064,y+.299,wing,7,null);
    m.ring(.137,0,.076,.064,y+.299,.031,.029,y+.343,wing,7);
    for(const s of [-1,1]){
      m.tri([.097,y+.201,s*.114],[.03,y+.273,s*.061],[-.239,y+.17,s*.06],tint(wing,.74));
      m.tri([.2,y+.248,s*.05],[.2,y+.288,0],[.32,y+.253,0],0xe1a14e);
      m.tri([.139,y+.294,s*.071],[.17,y+.301,s*.071],[.154,y+.271,s*.076],0x282623);
    }
    m.face([-.097,y+.202,-.047],[-.097,y+.202,.047],[-.35,y+.135,.068],[-.35,y+.135,-.068],wing);
  });
}

// Low vegetation and perches soften the view through the open metalwork.
function garden(m) {
  m.disc(...center,4.7,.08,.47,curb,20);
  m.disc(...center,4.56,.46,.53,0x737e48,20);
  for(let j=0;j<14;j++){
    const angle=j*TAU/14;
    const e=angle+.19*sin(2.12*j);
    const u=cos(e),v=sin(e);
    const R=4.7+.36*cos(j*6.55);
    const x=center[0]+R*u,z=center[1]+R*v;
    const a=[x,.07,z],b=[x+.55*v,2.81+.35*cos(j*2.13),z-.55*u];
    m.beam(a,b,.2,0x806344,5);
    m.beam(b,[b[0]+.67*u,b[1]+1.82,b[2]+.67*v],.13,0x7c6a4a);
    const length=1.36+.43*sin(j*1.35);
    m.beam([b[0]-v*length,b[1],b[2]+u*length],[b[0]+v*length,b[1],b[2]-u*length],.095,0x89634b);
    perch(m,b[0]+.64*v,b[1]+.037,b[2]-.64*u,-e+.37*j,j);
    if(j%3===0)perch(m,b[0]-.57*v,b[1]+.037,b[2]+.57*u,-e+PI,j+1);
    for(let i=0;i<12;i++) {
      const f=i*TAU/12,h=1.16+.43*sin(3.43*i+j);
      const tip=[x+1.36*cos(f),h,z+1.36*sin(f)];
      const q=[x+.55*cos(f),h*.81,z+.55*sin(f)];
      const r=[q[0]-.19*sin(f),q[1]-.08,q[2]+.19*cos(f)];
      m.tri(a,q,r,0x506437);
      m.tri(r,q,tip,0x819453);
    }
  }
}

export function aviary(m) {
  canopy(m,shell);
  enclosure(m);
  // The existing pedestrian network already draws the 2.1 m loop.
  if(m.near)garden(m);
}
