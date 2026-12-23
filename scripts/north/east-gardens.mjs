// Stone groups, paired ornamental pools and the lower river walk.
// The reference frame is centred on the Juche Tower. X follows the bank
// downstream, Z points west to the river and Y is relative to the upper plaza.
import { PI, TAU, sin, cos, abs, max, hypot, TEX, tint } from './model-kit.mjs';
import { eastEdge, eastFront, eastLevel } from '../../public/app-ext/north-land.js';
import { leaflessWood } from './leafless-wood.mjs';
import { terraceLamps } from './terrace-lamps.mjs';
import { carvedGroups } from './park-carvings.mjs';

const sides=[-1,1];
const level=eastLevel-10.5;
const stone=0xbbb6aa,cap=0xe6dfcf,dark=0x635f5b,bed=0x807872,trim=0xc4c1ba;
const path=0xcac4b9,shadow=0xa5a199,jade=0x5c8480;
function pave(m,x,z,w,d,y,c=path,u=3.16,v=2.57){
  const l=x-w/2,r=x+w/2,t=z-d/2,b=z+d/2;
  m.wall([l,y,b],[r,y,b],[l,y,t],[r,y,t],c,TEX.paving,m.near?w/u:1,m.near?d/v:1);
  m.tread(x,z,w,d,y);
}

function riverLight(m,x,z,h){
  m.box(x,z,.57,.57,h-.36,h+.7,stone);
  m.box(x,z,.18,.18,h+.7,h+4.72,dark);
  m.rect(x,z,.57,.57,h+4.92);
  for(const s of sides) {
    const x1=x+s*.63;
    m.beam([x,h+4.22,z],[x1,h+4.59,z],.108,dark);
    m.ring(x1,z,.19,.19,h+4.61,.245,.245,h+5.03,0xf1eddf,m.near?7:4);
    if(m.near)m.disc(x1,z,.258,h+5.03,h+5.1,dark,8);
  }
}

// The large flight at the foot of the tower ends in shorter nosings at
// the sides. Start each lower run at the corresponding last riser.
function plazaFoot(m) {
  for(const [a,b,n,start] of [
    [-43.13,-37.214,4,-4.121],[-37.214,-29.413,3,-4.007],
    [-29.413,-22.184,2,-3.829],[-22.184,-14.55,1,-3.688],
    [-14.55,17.67,0,-3.584],[17.67,26.443,1,-3.678],
    [26.443,35.716,2,-3.826],[35.716,43.13,3,-3.961],
  ]){
    const top=123.44+n*.438,count=12-n,run=(129-top)/count;
    for(let i=0;i<count;i++){
      const y=start+(level-start)*(i+1)/(count+1),z=top+run*(i+.5);
      m.tread((a+b)/2,z,b-a,run,y);
      if(m.near){
        const t=top+run*i;
        m.face([a,y,t],[a,y,t+run],[b,y,t+run],[b,y,t],i%2?0xbeb6a6:0xc8c0b4);
        m.face([a,y,t+run],[b,y,t+run],[b,level-.15,t+run],[a,level-.15,t+run],shadow);
      }
    }
    if(!m.near){
      m.face([a,start,top],[a,level,129],[b,level,129],[b,start,top],stone);
      m.face([a,start,top],[b,start,top],[b,-3.44,123],[a,-3.44,123],cap);
    }
  }
}

function edgeRail(m,length){
  if(!m.near){
    m.box(0,0,length,.2,level+.74,level+.97,cap);
    return;
  }
  m.box(0,0,length,.24,level+.81,level+.95,cap);
  m.box(0,0,length,.18,level+.21,level+.29,trim);
  const n=Math.max(1,Math.round(length/2.82)),step=length/n;
  for(let i=0;i<n;i++){
    const x=(i+.5)*step-length*.5;
    m.box(x,0,.18,.21,level+.12,level+.84,trim);
    for(const sign of sides) {
      m.beam([x-step*.49,level+.55,0],[x,level+.55+sign*.285,0],.075,trim);
      m.beam([x,level+.55+sign*.285,0],[x+step*.49,level+.55,0],.075,trim);
    }
  }
}
function lowQuay(m){
  plazaFoot(m);
  for(let i=1;i<eastEdge.length;i++){
    const [a,t]=eastEdge[i-1],[b,v]=eastEdge[i];
    if(b>a){
      const horizontal=m.near?(b-a)/3.6:1,depth=m.near?((t+v)/2-129)/2.8:1;
      m.wall([a,level,t],[b,level,v],[a,level,129],[b,level,129],path,TEX.paving,horizontal,depth);
      m.face([a,level,129],[b,level,129],[b,level-1,129],[a,level-1,129],shadow);
    }
    const length=hypot(b-a,v-t);
    m.frame((a+b)/2,(t+v)/2,Math.atan2(v-t,b-a),()=>{
      m.box(0,-.17,length,.34,-9.64,level-.035,stone,TEX.stone,m.near?1.95:35,.59);
      m.box(0,-.162,length,.52,level-.15,level+.14,cap);
      m.rect(0,-.18,length,.32,level+.94);
      m.frame(0,-.18,0,()=>edgeRail(m,length));
      if(length<20 || (a>=-102.7 && b<=101))return;
      const spans=Math.max(1,Math.round(length/29.8));
      for(let j=0;j<spans;j++)riverLight(m,length*((j+.5)/spans-.5),-1.28,level);
    });
  }
}

// Rectangular pools flank the monument. The back of each pool holds
// a narrow shallow tray. A sill separates the spillway from a line
// of jets which arc over the lower basin towards the river.
function upperPool(m,s){
  const north=s<0,x=north?-123.28:122.96,z=north?54.485:57.076;
  const w=north?76.21:76.17,d=north?21.49:21.81;
  const half=w/2,edge=d/2,dam=5.08-edge;
  m.frame(x,z,.01116,()=>{
    m.box(0,0,w,d,-1,.285,stone,TEX.stone,m.near?1.64:25,1,cap);
    m.rect(0,0,w,d,1.32);
    m.box(0,-edge+2.57,w-.245,5.14,.21,1.36,stone,TEX.stone,m.near?1.66:25,.64,cap);
    m.box(0,-edge+2.57,w-.92,4.39,1.355,1.397,jade);
    m.box(0,2.428,w-.72,d-5.68,.274,.322,jade);
    for(const sign of sides) {
      m.box(sign*(half-.21),2.52,.42,d-5.04,.26,.55,stone,TEX.stone,2,1,cap);
      m.box(sign*(half-.332),-edge+2.5,.52,4.96,1.31,1.51,cap);
      m.box(0,sign*(edge-.217),w-.86,.432,.264,sign>0?.55:1.5,trim,TEX.stone,2,1,cap);
    }
    m.box(0,dam+.77,w-.66,1.56,.32,.35,0xb8d8d0);
    m.box(0,dam+2.57,w-.72,.71,.264,.654,trim,TEX.stone,2.08,.42,cap);
    m.box(0,dam+3.39,w-.88,.08,.319,.41,0x5f4941);
    m.face([-half+.65,1.396,dam-.349],[half-.65,1.396,dam-.349],
      [half-.65,.34,dam+.45],[-half+.65,.34,dam+.45],0xaecfc8);
    if(!m.near)return;
    // The 24 nozzle locations differ slightly from the pool axes.
    for(let i=0;i<12;i++){
      const u=6.061*(i-5.5)+(north?-.165:.185),v=-edge+2.47-u*.00617;
      m.disc(u,v,.29,1.39,1.475,bed,9);
      m.disc(u,v,.136,1.47,1.53,dark,7);
      m.box(u,dam+3.37,.27,.343,.32,.465,bed);
      m.beam([u,.42,dam+3.37],[u,.641,dam+3.61],.147,dark);
      m.disc(u,dam+1.19,.27,.345,.4,0xf7deb3,8);
    }
    // Light broken up by eddies underneath the lip.
    for(let i=0;i<92;i++){
      const u=(i-45.5)*.803,drop=.4+sin(i*19.4)*.052;
      m.face([u-.179,1.39,dam-.335],[u+.132,1.39,dam-.335],
        [u+.194,drop,dam+.466],[u-.275,drop,dam+.466],i%3?0xe0eeea:0xc2dfd7);
      const a=.23+.156*sin(i*6.96),b=1.032+.46*cos(i*2.75);
      m.tri([u-.54,.369,dam+b],[u,.369,dam+b+a],[u+.65,.369,dam+b+.09],0xe7f2ee);
    }
  });
}

function riverPumps(m) {
  // Both river jets sit above the 2.50 m river surface.
  for(const [x,z] of [[-251.367,335.778],[277.74,356.94]]){
    m.ring(x,z,3.54,3.54,-9.3,3.34,3.34,-7.33,dark,m.near?24:12,trim);
    m.ring(x,z,1.75,1.75,-7.34,1.39,1.39,-6.54,dark,10,bed);
    m.disc(x,z,.82,-6.57,-6.22,0x525356,9);
    if(m.near)for(let i=0;i<16;i++){
      const a=i*TAU/16;
      m.disc(x+cos(a)*2.82,z+sin(a)*2.82,.105,-7.35,-7.12,0x7b6d5e,6);
    }
    m.rect(x,z,5.52,5.52,-6.55);
  }
}

// Tree and shrub centres from OSM in the monument frame. Species,
// sizes and crown forms are estimates based on the park photographs.
const trees=[
  [80.0,-61.0],[-92.3,-59.7],[-84.4,-59.4],[88.1,-58.9],[-118.4,-58.0],[135.8,-57.9],
  [-135.1,-57.5],[-125.1,-57.4],[-145.3,-57.0],[-109.2,-56.6],[96.7,-56.3],[103.7,-56.2],
  [-129.2,-56.0],[-155.1,-55.5],[-101.9,-55.0],[80.5,-54.8],[150.9,-54.1],[115.1,-54.0],
  [-96.1,-53.6],[-139.9,-53.1],[159.6,-52.8],[-88.2,-52.7],[-135.5,-51.4],[-126.3,-50.7],
  [-168.6,-50.7],[-81.4,-50.6],[-108.8,-50.5],[-132.2,-50.4],[144.3,-50.3],[-115.8,-50.2],
  [-92.2,-50.0],[-102.1,-50.0],[-149.6,-49.9],[80.8,-49.8],[-158.7,-49.5],[124.8,-49.0],
  [-143.2,-48.7],[132.3,-48.7],[114.3,-48.0],[142.9,-47.6],[155.5,-47.0],[97.6,-46.9],
  [-155.6,-41.4],[-120.5,-40.7],[-158.4,-40.6],[-126.5,-40.5],[-90.4,-40.2],[-94.4,-40.0],
  [-86.1,-39.9],[-166.0,-39.8],[-129.9,-38.9],[-117.5,-38.9],[-151.2,-38.7],[86.1,-38.5],
  [90.4,-38.5],[-97.6,-38.4],[120.5,-38.2],[-161.6,-38.1],[123.4,-37.9],[151.2,-37.9],
  [-81.6,-37.8],[96.0,-37.7],[156.8,-37.3],[78.9,-37.3],[114.9,-36.5],[146.5,-35.7],
  [160.6,-35.6],[128.8,-35.6],[166.0,-35.5],[-166.3,93.3],[-127.0,94.2],[-89.8,96.4],
  [92.5,100.7],[125.5,101.7],[163.2,102.5],[-166.3,105.4],[-155.1,105.8],[-137.4,106.4],
  [-118.4,106.9],[-98.6,107.8],[94.0,113.3],[108.8,114.1],[138.2,114.5],[155.0,115.1],
  [165.8,115.2],
];
const bushes=[
  [-160.0,-4.8],[-153.6,-4.7],[-126.6,-4.5],[-120.3,-4.5],[-93.8,-4.4],[-87.4,-4.3],
  [86.6,-2.8],[93.0,-2.7],[125.6,-2.5],[119.3,-2.5],[-159.9,1.7],[-153.6,1.8],
  [-126.6,2.0],[-120.3,2.0],[-93.7,2.1],[-87.4,2.2],[86.6,3.7],[93.0,3.8],
  [119.3,4.0],[125.7,4.0],[-171.1,23.8],[-146.1,24.0],[-134.9,24.2],[-113.3,24.6],
  [-102.2,24.8],[-77.1,25.0],[133.6,25.8],[99.6,25.9],[169.3,25.9],[75.9,26.0],
  [111.6,26.0],[144.3,26.0],[-149.4,27.4],[-167.2,27.5],[-158.6,27.6],[-131.0,27.9],
  [-124.0,27.9],[-116.7,27.9],[-80.4,28.4],[-98.2,28.5],[-89.7,28.6],[94.8,29.9],
  [116.2,29.9],[122.3,29.9],[128.7,29.9],[164.5,29.9],[148.5,29.9],[80.1,30.0],
  [86.6,30.0],[156.3,30.0],[-171.2,31.3],[-146.1,31.7],[-135.0,31.7],[-113.3,32.2],
  [-102.3,32.3],[-77.1,32.6],[133.8,33.6],[99.8,33.7],[111.6,33.7],[144.3,33.7],
  [169.5,33.7],[75.9,33.8],[-141.9,74.5],[-92.2,75.3],[-152.6,75.3],[-105.2,75.8],
  [104.5,76.6],[93.2,76.8],[140.5,77.0],[153.0,77.1],[78.8,77.1],[-153.0,79.3],
  [116.9,79.4],[128.2,79.7],[104.3,79.7],[-141.6,79.7],[93.0,79.8],[-92.7,79.8],
  [-129.2,79.9],[152.2,80.0],[-116.5,80.0],[-105.7,80.1],[140.2,80.3],[-79.9,83.6],
  [-85.9,85.6],[81.8,87.6],[162.9,89.6],[-145.0,93.1],
];
const hedges=[
  [-166.6,41.2],[-80.5,42.0],[79.5,43.3],[-166.6,43.5],[165.8,43.8],[-80.5,44.2],
  [79.5,45.7],[-166.6,45.8],[165.8,46.0],[-80.4,46.5],[79.5,47.8],[-166.5,48.0],
  [165.8,48.3],[-80.4,48.8],[79.6,50.2],[-166.5,50.3],[165.8,50.5],[-80.3,51.0],
  [79.6,52.4],[-166.4,52.5],[165.8,52.8],[-80.3,53.3],[79.7,54.7],[165.9,55.2],
  [-159.1,76.9],[-147.0,77.0],[-134.7,77.2],[-123.5,77.3],[-111.2,77.3],[-99.2,77.5],
  [-86.9,77.7],[86.8,78.7],[98.6,79.0],[110.7,79.2],[122.7,79.3],[158.3,79.6],
  [134.2,79.6],[146.1,79.9],
];

// The stepped lawns form six crosses. A trimmed central hedge and four
// smaller flowerbeds face the stone groups across the paved walkway.
function parterre(m,x,z){
  m.frame(x,z,.008,()=>{
    const r=8.35;
    for(let i=-2;i<=2;i++){
      const a=abs(i),w=2*(r-a*1.427),d=i===0?11.19:1.478,t=Math.sign(i)*(5.595+(a-.5)*1.478);
      m.box(0,t,w,d,.065,.241,trim);
      m.box(0,t,w-.42,d-(a===2?.42:0),.233,.284,0x68864a);
      m.rect(0,t,w,d,.284);
    }
    m.box(0,0,5.57,5.73,.26,.818,0x375c38);
    m.box(0,0,5.34,5.47,.798,.928,0x547c45);
    if(m.near){
      for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
        m.box(0,4.29,5.7,1.3,.269,.35,0x674f3a);
        m.box(0,4.29,5.65,1.24,.357,.46,0x445d32);
        m.foliage(()=>{
          for(let j=0;j<10;j++){
            const t=(j-4.5)*.558;
            m.ring(t,4.26+.116*sin(i+j),.3,.39,.407,.24,.34,.655+.065*cos(i+j*7),
              j%3?0xb94342:0xd8895d,5,j%3?0xcd5652:0xf0c091);
          }
        });
      });
    }
  });
}
function canopy(m,x,z,y,w,h,c,n){
  const a=TAU/n;
  const p=(i,t,r)=>[x+w*r*cos((i+.18*t)*a),y+h*(t+.061*sin(i*2.84)),z+w*r*sin((i+.18*t)*a)];
  for(let i=0;i<n;i++){
    const j=i+1,A=p(i,.42,1),B=p(j,.42,1);
    m.tri([x,y,z],A,B,tint(c,.8));
    if(!m.near)m.tri([x,y+h,z],B,A,c);
    else{
      const C=p(j,.795,.78),D=p(i,.795,.78);
      m.face(B,A,D,C,tint(c,.97+.066*sin(i*11.9)));
      m.tri([x,y+h,z],C,D,tint(c,1.12));
    }
  }
}

// Vary the taper and the length of low branches along the water walk.
// Small tips catch the light above the shaded underside of each bough.
function evergreen(m,x,z,y,w,h,c,k){
  const count=m.near?6:3,n=m.near?12:6;
  const low=z>80?.215:.126;
  for(let j=0;j<count;j++){
    const f=j/count,head=j===count-1;
    const height=y+h*(low+.724*f);
    const tip=y+h*(head?1:low+.724*f+.252+(m.near?0:.136));
    const r=w*(.95-.724*f+.073*sin(j*29+k));
    const top=[x+.08*w*sin(k),tip,z+.063*w*cos(k)];
    const base=[x,height-h*.032,z];
    const points=[];
    for(let i=0;i<n;i++){
      const a=TAU*i/n+j*.41+k*.81;
      const reach=r*(.98+.135*cos(i*16+k+j)+(m.near?(i%2?.086:-.145):0));
      points.push([x+reach*cos(a),height+h*(.024*sin(j+2.365*i)-.013*cos(i)),z+reach*sin(a)]);
    }
    const mid=tint(c,1+.146*f),shade=tint(mid,.84);
    for(let i=0;i<n;i++){
      const a=points[i],b=points[(i+1)%n];
      m.tri(b,a,top,tint(mid,1+.088*sin(i+j*2+k)));
      if(!m.near)continue;
      m.tri(a,b,base,shade);
      if(i%2&&j<5){
        const q=[x+(b[0]-x)*.83+(a[0]-x)*.49,b[1]-.021*h,z+(b[2]-z)*.83+(a[2]-z)*.49];
        const t=[a[0]*.76+x*.24,a[1]+.071*h,a[2]*.76+z*.24];
        m.tri(q,t,b,tint(mid,1.119));
        m.tri(q,b,a,shade);
      }
    }
  }
}

function groves(m){
  // The public path descends to the quay behind the basin.
  const grade=z=>z>78?max(-5.26,-.15-(z-78)*.116):z>60?-.13:z< -43?-.08:.066;
  for(const [i,[x,z]] of trees.entries()){
    const t=(1+sin(i*57.45+z))*.5,y=grade(z),ever=i%4===0||z>90&&i%3;
    const h=(z< -44?9.5:z>90?6.6:6.15)+3.66*t,w=h*(.224+.046*cos(i*4));
    m.rect(x,z,.45,.45,y+h*.725);
    if(!ever){
      leaflessWood(m,[x,y-.27,z],[x+.157*cos(i),y+h*.716,z+.15*sin(i)],h,w,i,.435,0x675340,true);
    }else if(m.near)m.ring(x,z,.255,.255,y-.645,.146,.146,y+h*.56,0x655341,5);
    const c=tint(ever?0x46664a:0x507d3f,.83+.3*t);
    if(ever)evergreen(m,x,z,y,w,h,c,i);
    else m.foliage(()=>{
      canopy(m,x,z,y+h*.38,w,h*.636,c,m.near?8:5);
      if(m.near)for(let j=0;j<2;j++){
        const a=j*PI+i;
        canopy(m,x+w*.722*cos(a),z+w*.702*sin(a),y+h*.272,w*.701,h*.487,c,6);
      }
    });
  }
  for(const [x,z] of hedges){
    const y=grade(z),side=z<60,d=side?2.024:4.18,w=side?8.345:4.16;
    m.box(x,z,w,d,y-.65,y+.62,0x3f6540);
    if(m.near)m.box(x,z,w-.241,d-.167,y+.605,y+.753,0x577a42);
    m.rect(x,z,w,d,y+.71);
  }
  if(!m.near)return;
  for(const [i,[x,z]] of bushes.entries()){
    const w=z>34.5?1.28:z<20?.426:.783;
    canopy(m,x,z,grade(z)+(z>60?-.56:.16),w,w*1.41,tint(0x406837,1.02+.21*sin(i)),7);
    if(z>60)m.rect(x,z,w*1.32,w*1.32,grade(z)+w);
  }
}

function lawns(m,s){
  const rows=s<0?
    [[-89.7,28.62,26.38],[-124.3,28.11,23.46],[-158.59,27.68,26.64]]:
    [[87.87,30,25.52],[122.73,29.94,23.65],[156.82,29.8,26.46]];
  for(const [x,z,w] of rows){
    m.box(x,z,w,9.09,.067,.246,cap);
    m.box(x,z,w-.48,8.67,.21,.284,0x718b51);
    m.rect(x,z,w,9.09,.284);
  }
  const z=s<0?-38.75:-36.78;
  m.box(s*123,z,94.6,7.08,.076,.267,0x71804e);
  m.rect(s*123,z,94.6,7.08,.267);
  for(const [x,t] of s<0?[[-90.62,-1.16],[-123.5,-1.22],[-156.82,-1.52]]:
    [[89.7,.52],[122.42,.724],[155.39,.808]])parterre(m,x,t);
}

function upperCourt(m,s){
  const mid=s*123;
  // The tower has a separate upper set of steps between X=-57.4 and 57.4.
  const a=57.4,b=181.84,d=b-a;
  const west=s<0?40.65:43.12;
  pave(m,s*(a+b)/2,(-43+west)/2,d,west+43,.06);
  m.box(s*(a+b)/2,(-43+west)/2,d,west+43,-.76,.012,shadow);
  for(const z of [-23.18,-12.86,13.16,22.54]){
    m.box(mid,z,110,.285,.025,.08,z<0?0x9a948e:0xa19891);
  }
  lawns(m,s);
}

export function riverGardens(m){
  m.frame(-89.08,33.6,0,()=>{
    for(const s of sides){
      upperCourt(m,s);
      upperPool(m,s);
    }
    riverPumps(m);
    groves(m);
    lowQuay(m);
    terraceLamps(m,level);
    carvedGroups(m);
  });
}
