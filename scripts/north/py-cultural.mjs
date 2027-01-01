// Mansudae Art Theatre, fountain gardens and Assembly Hall, Pyongyang.
// Each local +z faces the forecourt. Setbacks and ponds are simplified
// from OSM r8356671, w425990807, w594304308 and w178775905-10. Heights are estimates.
// All sculpture, mosaic work and ornament below are original geometry.
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, TEX, abs, cos, max, min, mix, round, sin, tint } from './model-kit.mjs';

const both=[-1,1], ivory=0xf4efe4, marble=0xe7e6e0, limestone=0xd6cbb9, dark=0x383e42;
const shadow=0x707275, grey=0xb9b6ab, brass=0xc8a063, pearl=0xfff9df, blue=0x435763;
const nrange=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];

function wall(m,x,z,w,y,h,c,tex=0,cols=1,rows=1){
  m.wall([x-w/2,y,z],[x+w/2,y,z],[x-w/2,y+h,z],[x+w/2,y+h,z],c,tex,cols,rows);
}
function stone(m,x,z,w,d,y,h,color=marble){
  m.box(x,z,w,d,y,h,color,TEX.stone,m.near?3.64:12,m.near?2.13:9);
}
function mass(m,l,r,b,f,h,color=limestone,base=-2){
  const x=(l+r)/2,z=(b+f)/2;
  stone(m,x,z,r-l,f-b,base,h,color);
  m.rect(x,z,r-l,f-b,h,base>0?base:undefined);
}
function floor(m,x,z,w,d,h,c=marble,low=-.55){
  m.box(x,z,w,d,low,h,c);
  if(m.near){
    const [a,b,q,p]=rect(x,z,w,d).map(([u,v])=>[u,h+.027,v]);
    m.wall(a,b,p,q,c,TEX.paving,w/1.43,d/1.16);
    m.tread(x,z,w,d,h+.027);
  }
}
function stair(m,x,z,w,d,y,h,n,c=marble) {
  const r=(h-y)/n,t=d/n;
  const l=x-w/2,b=x+w/2;
  if(!m.near){
    m.face([l,h,z],[b,h,z],[b,y,z+d],[l,y,z+d],c);
    return;
  }
  for(let i=0;i<n;i++) {
    const a=h-r*i,v=z+t*i;
    m.face([l,a,v],[b,a,v],[b,a,v+t],[l,a,v+t],i%2?c:tint(c,.97));
    m.face([l,a,v+t],[b,a,v+t],[b,a-r,v+t],[l,a-r,v+t],tint(c,.74));
    m.tread(x,v+t/2,w,t,a);
  }
  for(const u of [l,b]){
    m.tri([u,h,z],[u,y,z+d],[u,y,z],grey);
    m.beam([u,h+.07,z],[u,y+.07,z+d],.25,ivory);
  }
}
function discXY(m,x,y,z,w,h,c,n=16){
  const p=i=>[x+w*cos(i*TAU/n),y+h*sin(i*TAU/n),z];
  for(let i=0;i<n;i++)m.tri([x,y,z],p(i),p(i+1),c);
}
function star(m,x,y,z,r,c) {
  const p=i=>[x+r*(i%2 ? .383 : 1)*sin(PI*i/5),y+r*(i%2 ? .383 : 1)*cos(PI*i/5),z];
  for(let i=0;i<10;i++)m.tri([x,y,z],p(i),p(i+1),c);
}
function door(m,x,z,w,y,h,colour=0x99653e){
  wall(m,x,z,w,y,h,dark);
  for(const s of both){
    const u=x+s*w*.235;
    wall(m,u,z+.04,w*.45,y+.07,h-.17,colour);
    wall(m,u,z+.083,w*.38,y+.21,h-.45,tint(colour,1.16));
    m.box(x+s*.13,z+.116,.06,.08,y+.81,y+1.35,brass);
  }
}
function frameSides(m,x,z,w,d,fn) {
  for(let i=0;i<4;i++)m.frame(x,z,i*PI/2,()=>fn(i,i%2?d:w,(i%2?w:d)/2));
}
function shrub(m,x,z,r,h,c) {
  m.ring(x,z,r*.78,r*.55,-.21,r,r*.71,h*.41,tint(c,.87),7,null);
  m.ring(x,z,r,r*.71,h*.41,r*.7,r*.53,h*.87,c,7,null);
  m.ring(x,z,r*.7,r*.53,h*.87,r*.25,r*.18,h,tint(c,1.1),7,c);
  m.rect(x,z,r*1.42,r,h*.86);
}

function tree(m,x,z,h,c) {
  m.beam([x,-.2,z],[x+.16,h*.77,z],.25,0x5d5344,5);
  m.rect(x,z,.32,.32,h*.76);
  for(let j=0;j<3;j++) {
    const a=j*2.37+x,r=h*(.194-j*.023),u=x+.58*r*cos(a),v=z+.64*r*sin(a);
    const y=h*(.36+.18*j);
    m.ring(u,v,r,r*.88,y,r*.41,r*.47,y+h*.33,tint(c,.92+.08*j),6,c,a);
  }
}
function lawn(m,x,z,w,d) {
  m.box(x,z,w,d,-.41,.066,0x80905a);
  m.tread(x,z,w,d,.066);
  for(const s of both)m.box(x,z+s*d/2,w,.21,-.23,.11,limestone);
  for(const s of both)m.box(x+s*w/2,z,.21,d,-.23,.11,limestone);
}

// The west auditorium's six vertical grille bays, paired solid cheeks,
// projecting corner piers and an open rigging bridge above the fly tower.
// Commons 57298721 and 99262736 show the parapet both at an angle and head on.
function flyTower(m) {
  const x=-53.2,z=-24.3,w=40.5,d=37.8;
  stone(m,x,z,w,d,21.3,50.55,limestone);
  m.box(x,z,w+.68,d+.68,49.46,49.88,ivory);
  frameSides(m,x,z,w,d,(side,span,f)=>{
    const front=side%2===0, n=front?6:8, width=front?22.18:span-5.28;
    const pitch=width/n;
    if(front)for(const s of both){
      const u=s*15.45;
      wall(m,u,f+.09,7.77,23.4,24.34,0x908379,TEX.stone,5,16);
      if(m.near) {
        for(const y of [26.65,47.22])wall(m,u,f+.127,7.8,y,.21,ivory);
        for(const a of both)wall(m,u+a*2.47,f+.14,.16,23.4,24.45,ivory);
      }
    }
    wall(m,0,f+.046,width,23.5,24.1,front?0xb48977:grey);
    for(let i=0;i<=n;i++){
      const u=(i-n/2)*pitch;
      m.box(u,f+.38,.61,.82,22.69,50.64,ivory);
      if(!m.near||i===n)continue;
      const v=u+pitch/2;
      for(let j=0;j<7;j++){
        const y=24.55+3.6*j;
        wall(m,v,f+.13,pitch-.48,y-.18,1.28,0x524d4a);
        wall(m,v,f+.182,pitch-.63,y+.04,.77,0x808c8e,TEX.glass,4,1);
        wall(m,v,f+.23,pitch-.63,y+.32,.087,ivory);
        for(const s of both)wall(m,v+s*pitch*.16,f+.24,.075,y+.04,.77,ivory);
      }
    }
    for(const s of both){
      const u=s*(span/2-1.03);
      m.box(u,f+.41,.61,.95,21.74,51.37,ivory);
      m.box(u-s*2.3,f-.74,4.41,1.94,50.46,57.64,limestone);
      if(m.near){
        wall(m,u-s*2.3,f+.28,2.96,51.46,5.29,0xa0968c);
        wall(m,u-s*2.3,f+.33,2.28,52.52,1.44,blue,TEX.glass,2,1);
        for(const t of both)m.box(u-s*2.3+t*2.07,f+.19,.31,.67,50.15,57.8,ivory);
      }
    }
    m.box(0,f-.66,span-7.94,.95,54,54.46,shadow);
    if(m.near){
      for(const y of [53.55,55.2,55.94])m.box(0,f-.12,span-7.8,.13,y,y+.11,dark);
      for(let i=-4;i<=4;i++)m.box(i*(span-9.48)/8,f-.16,.117,.15,50.47,56.07,dark);
    }
  });
}

// A shallow, original mosaic on the same recessed bay as the actual mural.
// Broad coloured shapes suggest the sun, hills, banners and a stage ensemble.
function mural(m){
  const w=21.6;
  wall(m,0,0,w,2.96,9.98,0xd8b893);
  if(!m.near)return;
  for(const s of both){
    const x=s*(w/2+3.35);
    wall(m,x,.04,6.33,2.98,9.96,0xa19583);
    for(const a of both)for(let i=-4;i<=4;i++){
      const b=i*1.71,l=max(-3.12,b-4.92),r=min(3.12,b+4.92);
      m.beam([x+l,7.98+(l-b)*a,.12],[x+r,7.98+(r-b)*a,.12],.08,ivory);
    }
  }
  discXY(m,-6.57,9.42,.064,2.99,2.99,0xd78d3f,20);
  for(let i=0;i<12;i++) {
    const x=-10.79+i*1.79;
    m.tri([x,6.66,.106],[x+.9,8.5+sin(i*2.91),.106],[x+1.79,6.66,.106],0xbb7f62);
  }
  wall(m,0,.138,w,2.99,3.74,0xb68675);
  m.face([-1,11.9,.15],[1.41,12.66,.15],[3.3,11.54,.15],[-.81,10.37,.15],0xb53523);
  m.face([3.3,11.54,.15],[4.18,11.74,.15],[4.95,10.36,.15],[.27,10.06,.15],0xc5402a);
  for(let i=0;i<17;i++){
    const x=(i-8)*1.13,h=i===8?6.61:2.61+1.67*cos(x*.58)**2,y=3.06+.35*cos(i*.71)**2;
    const c=[0x7c433d,0x3d5961,0x90412c,0xe6d6b5,0x466956][i%5];
    discXY(m,x,y+h,.19,.26,.37,0xe2b18a,7);
    m.face([x-.46,y,.16],[x+.44,y,.16],[x+.29,y+h-.32,.16],[x-.29,y+h-.32,.16],c);
    for(const s of both)m.beam([x,y+h-.53,.21],[x+s*.56,y+h-.91+.92*sin(x+s),.21],.157,c);
  }
}

function theatre(m) {
  // The auditorium is set back from the long two-storey colonnade.
  // The two low links either side of the open courtyard remain separate.
  mass(m,-90.1,23.65,-40.74,54.18,19.72);
  mass(m,-93.58,-23.04,-58.77,-40.74,15.02);
  mass(m,7.06,23.19,-44.06,-40.74,15.84);
  for(const [l,b,f] of [[-96.36,-10.26,6.49],[-96.05,40.12,55.91]]){
    // OSM traces the projecting upper block. Recess the ground course
    // beside the street so the full road width remains usable.
    mass(m,-94.05,-90.1,b,f,6.12);
    mass(m,l,-90.1,b,f,17.31,limestone,6.12);
  }
  mass(m,23.65,62.51,-8.09,4.74,16.86);
  mass(m,23.65,62.51,44.04,55.17,17.74);
  mass(m,62.51,94.52,-11.95,55.31,18.46);
  mass(m,94.52,101.36,-9.98,55.26,16.8);
  mass(m,101.36,112.67,6.77,41.16,13.34);
  stone(m,-31.32,4.7,104.41,98.34,19.59,23.09);
  stone(m,-3.98,-28.4,22.94,22.44,22.16,30.4,0xc5a695);
  stone(m,78.24,13.92,24.6,43.74,18.23,30.28,ivory);
  flyTower(m);
  // The raised front terrace, central porch and two visible flights.
  floor(m,-30.75,59.1,115.9,9.74,2.29,limestone);
  floor(m,2.18,67.68,20.33,7.42,2.29,limestone);
  stair(m,2.18,71.39,11.42,6.44,.06,2.32,14);
  stair(m,-50.76,63.97,72.37,4.69,.07,2.32,14);
  // Boxed balcony rails and shadows between the long stone bands.
  for(const [x,w,z,y] of [[-30.5,119.9,62,13.5],[-30.5,122.6,62.9,19.72],[-31.3,108,54.38,23.09],[62.72,74.3,57.88,13.5],[62.72,74.75,58.66,18.43]]){
    m.box(x,z-4.99,w,10,y-.62,y+.31,ivory);
    if(m.near){
      m.box(x,z-.03,w,.23,y+.29,y+.55,marble);
      wall(m,x,z+.051,w,y-.62,.18,shadow);
      m.box(x,z-.31,w-.7,.7,y-.94,y-.62,grey);
    }
  }
  for(const [left,right,n,z,top] of [[-88.14,27.05,22,60.4,19.32],[27.05,97.54,14,56.24,17.99]]){
    const pitch=(right-left)/n;
    wall(m,(left+right)/2,z-.32,right-left,14.07,top-14.06,0xb0aaa1,TEX.office,n*2,1);
    for(let i=0;i<=n;i++){
      const x=left+i*pitch;
      m.box(x,z,.79,1.06,z>57?1.94:-.18,top,ivory);
      m.rect(x,z,.79,1.06,top);
      if(i===n||!m.near)continue;
      const u=x+pitch*.5;
      // Recessed glazing behind a continuous lintel, with an opaque mural bay.
      if(u< -77.82||u> -41.3){
        const face=z>57?z-1.44:z-.52;
        wall(m,u,face,pitch,2.31,10.64,0xcac5b8,TEX.glass,3,2);
        wall(m,u,face+.11,pitch,10.11,.55,limestone);
        wall(m,u,face+.16,.18,2.31,10.52,marble);
      }
      for(const s of both)wall(m,u+s*pitch*.41,z+.08,.27,14.08,top-14.08,grey,TEX.tile,1,10);
      m.box(u,z+.79,pitch,.36,top-.44,top-.24,grey);
    }
    m.box((left+right)/2,z-1.56,right-left,3.6,12.48,13.08,limestone);
  }
  m.frame(-59.35,60.99,0,()=>mural(m));
  m.rect(-59.35,60.96,35.17,.5,13.1);
  m.rect(-30.54,59.07,115.84,.29,12.6);
  m.rect(62.3,56.03,72.89,.64,13.48);
  stone(m,62.3,55.68,71,1.01,-.91,2.28,marble);
  m.box(2.2,65.79,22.01,13,11.43,12.45,ivory);
  for(const s of both){
    const x=2.2+s*9.65;
    m.box(x,69.1,1.33,1.48,2.29,11.5,marble);
    m.rect(x,69.1,1.33,1.48,11.5);
  }
  if(!m.near)return;
  for(let k=-2;k<=2;k++)door(m,2.24+2.51*k,59.71,2.17,2.3,4.16,0x775948);
  for(let i=0;i<25;i++){
    const x=(i-12)*4.08-31.32;
    wall(m,x,53.97,3.81,20.49,1.86,grey,TEX.glass,2,1);
  }
  for(const s of both){
    // High narrow vertical fins return down the smaller north tower.
    for(let i=0;i<8;i++) {
      const z=13.92+(i-3.5)*5.43;
      m.box(78.24+s*12.33,z,.54,.77,18.28,30.96,marble);
    }
    m.box(78.24+s*11.28,35.88,1.01,.82,18.28,31.24,ivory);
    m.box(-3.98+s*10.56,-17.04,.62,.82,23.09,31.06,ivory);
  }
  for(const x of [-3.98,78.24]){
    const z=x<0?-17.01:35.89;
    wall(m,x,z,19.26,24.1,4.34,0xd9c6b5,TEX.office,7,2);
    m.box(x,z+.08,19.69,.25,28.48,28.84,ivory);
  }
  // Repeated narrow bays on the long rear and side abutments.
  for(const [x,z,a,w,h] of [[-90.11,23.2,PI/2,31.6,15.4],[-58.33,-58.85,PI,66.1,14.3],
    [112.76,23.96,-PI/2,33.4,12.91],[78.5,-12.05,PI,25,15.32]]){
    m.frame(x,z,a,()=>{
      wall(m,0,.06,w,4.17,h-5.22,grey,TEX.office,w/4.3,3);
      m.box(0,.07,w+.7,.88,h-.68,h-.27,ivory);
    });
  }
  lawn(m,-33.97,76.29,41.7,13.14);
  lawn(m,81.19,82.12,60.88,26.79);
  lawn(m,-77,76.42,22.3,12.38);
  for(let j=0;j<11;j++)tree(m,-45+3.31*j,73.42+sin(j),7.19+cos(j)*1.06,0x516945);
  for(let j=0;j<6;j++)tree(m,57.6+9.56*j,88.42+2.27*sin(j),6.53+cos(j)*1.11,0x556e44);
  for(const x of [-70.11,-54.36,-39.15,-23.91,-11.8,21.43,26.95,65.38,87.19,105.51]){
    shrub(m,x,79.73+2.14*sin(x),2.84,1.6,0x44583b);
  }
}

// Flag and cast emblem above the central axis. The nested outlines,
// bronze medallion and ribbons read as relief against the pale cornice.
function pediment(m){
  m.box(0,0,14.64,2.06,27.12,27.97,ivory);
  m.box(0,0,9.24,1.73,27.82,28.73,marble);
  m.beam([0,27.2,0],[0,40.6,0],.16,shadow);
  discXY(m,0,30.56,.94,2.44,2.72,ivory,24);
  discXY(m,0,30.56,1.03,2.04,2.3,0x8d5033,24);
  const p=(u,v)=>[u*5.16,40.14-v*2.54-.42*u+.15*sin(7*u),.29*sin(8*u)];
  const bands=[0,.147,.201,.799,.853,1];
  for(let i=0;i<6;i++){
    for(let j=0;j<5;j++){
      const a=i/6,b=(i+1)/6,c=bands[j],d=bands[j+1];
      m.face(p(a,c),p(b,c),p(b,d),p(a,d),[0x2c4e93,ivory,0xc32639,ivory,0x2c4e93][j]);
    }
  }
  discXY(m,1.56,38.86,.37,.61,.61,ivory);
  star(m,1.56,38.86,.413,.56,0xb52a37);
  if(!m.near)return;
  star(m,0,32.04,1.16,.48,brass);
  for(const s of both){
    m.tri([0,31.66,1.13],[1.69*s,30.16,1.13],[0,30.16,1.13],0xb79657);
    for(let j=0;j<4;j++)m.beam([s*(1.7+j*.74),28.61,1.14],[s*(3.1+j*.71),27.95,1.14],.28,marble);
    for(let k=0;k<9;k++){
      const t=k*PI/11;
      m.beam([s*1.77*sin(t),30.52-2*cos(t),1.2],[s*1.89*sin(t+.21),30.51-2.09*cos(t+.21),1.2],.17,brass);
    }
  }
  for(let i=-3;i<=3;i++)wall(m,i*.33,1.16,.22,29.36,.65,0xb98b50);
}


// The main front has 21 tall glazed openings between four projecting
// corner blocks. Five middle openings have doors and carved overpanels.
function colonnade(m,n,w,front) {
  const pitch=w/n, sill=3.26;
  wall(m,0,0,w,sill,19.98,shadow);
  if(!front){
    stone(m,0,.96,w,2.31,-.82,sill,marble);
    m.rect(0,.96,w,2.31,23.6);
  }
  for(let i=0;i<=n;i++){
    const x=(i-n/2)*pitch;
    if(m.near)m.box(x,1.04,front?1.26:.98,2.24,sill,23.59,marble);
    else wall(m,x,2.16,1.22,sill,20.33,marble);
    if(i===n||!m.near)continue;
    const u=x+pitch/2, doorBay=front&&abs(i-(n-1)/2)<=2;
    wall(m,u,.05,pitch-.96,sill,14.02,0xb6adb0,TEX.glass,1,4);
    for(const h of [8.95,13.37])wall(m,u,.12,pitch-.96,h,.149,grey);
    wall(m,u,.21,pitch-.83,17.09,5.94,0xb9babc,TEX.stone,3,6);
    wall(m,u,.27,pitch-1.17,18.76,3.45,0x848487);
    wall(m,u,.31,pitch-1.41,18.91,3.14,0xd6d8d8);
    if(front){
      const r=.93;
      m.face([u-r,20.48,.383],[u,21.62,.383],[u+r,20.48,.383],[u,19.33,.383],0xb1b1b5);
      discXY(m,u,20.48,.441,.68,.72,marble,8);
    }
    if(doorBay){
      door(m,u,.59,pitch-.63,sill,4.33);
      stone(m,u,1.34,pitch-1.02,2.59,7.55,9.34,marble);
      wall(m,u,2.65,pitch-1.48,7.72,1.41,0xd3d5d2,TEX.tile,3,2);
    }
  }
  stone(m,0,1,w+.42,2.76,23.41,27.28,marble);
  m.box(0,1.79,w+.63,1.94,23.56,24.01,ivory);
  if(m.near){
    m.box(0,1.82,w+.28,2.11,17.27,17.7,ivory);
    wall(m,0,2.44,w,26.69,.13,grey);
  }
}
function corner(m){
  stone(m,0,0,13.9,12.9,-1,29.22,marble);
  m.rect(0,0,13.9,12.9,29.22);
  m.box(0,0,11.42,10.75,29.21,30.59,limestone);
  for(const s of both)m.box(s*5.46,0,1.91,13.74,1.6,29.84,marble);
  if(!m.near)return;
  for(const s of both)m.frame(0,0,s>0?0:PI,()=>{
    wall(m,0,6.49,8.67,3.25,19.98,0x959797);
    wall(m,0,6.54,7.91,3.28,15.27,0xf2efe9,TEX.tile,7,17);
    for(let j=0;j<10;j++)wall(m,0,6.61,7.91,4.19+j*1.46,.12,0xb4aeaa);
    wall(m,0,6.58,7.91,18.77,4.24,marble);
    for(const t of both)m.beam([4.01*t,19.44,6.66],[-4.01*t,22.41,6.66],.12,grey);
    discXY(m,0,20.91,6.77,1.33,1.41,grey);
    discXY(m,0,20.91,6.82,1.12,1.2,ivory);
    m.box(0,6.57,9.57,.66,23.31,24.03,ivory);
  });
  frameSides(m,0,0,13.91,12.92,(side,w,d)=>{
    if(side%2)wall(m,0,d+.02,7.89,4.12,17.42,0xe5e4e0,TEX.tile,7,17);
    for(const s of both)m.box(s*(w/2-.4),d,.67,.37,3.24,29.77,ivory);
  });
}
function northAnnex(m){
  // Recessed connector and three-door hall beside the principal block.
  mass(m,30.84,77.57,31.29,59.1,14.36,marble);
  mass(m,45.07,62.39,20.58,31.29,12.28);
  mass(m,30.84,45.04,-56.16,-40.46,11.51);
  // The mapped covered driveway remains open beneath the rear portico.
  mass(m,45.04,63.14,-63.24,-33.21,15.73,marble,6.16);
  for(const x of [46.7,60.87])for(const z of [-59.8,-47.8,-36.6]){
    m.box(x,z,1.62,1.8,-.34,6.26,marble);
    m.rect(x,z,1.62,1.8,6.26);
  }
  mass(m,76.82,114.02,29.24,78.27,18.61,marble);
  m.box(54.83,60.12,45.33,5.07,9.22,15.76,ivory);
  wall(m,55.01,59.22,44,1.17,8.12,blue,TEX.glass,10,2);
  for(let i=0;i<=10;i++){
    const x=33.31+4.31*i;
    m.box(x,61.04,1.49,2.09,-.13,9.44,marble);
    m.rect(x,61.04,1.49,2.09,9.44);
    if(m.near)wall(m,x,62.71,1.87,12.01,.92,grey,TEX.tile,2,1);
  }
  floor(m,95.43,81.6,36.18,6.61,.87,marble);
  stair(m,95.43,84.9,24.72,2.78,.068,.9,6);
  stone(m,95.43,80.6,27.73,6.44,8.33,9.16,ivory);
  stone(m,95.43,80.54,28.42,6.46,14.96,18.61,ivory);
  for(const s of both){
    const x=95.43+s*14.31;
    m.box(x,80.76,2.17,6.42,-.28,20.29,marble);
    m.rect(x,80.76,2.17,6.42,20.29);
    m.box(x+s*2.28,78.78,1.46,2.28,-.28,19.72,marble);
  }
  if(!m.near)return;
  wall(m,95.43,79.03,25.93,.92,13.98,0x8d8c86,TEX.stone,8,5);
  m.rect(95.43,78.98,26.08,1.44,15.2);
  for(let i=-1;i<=1;i++)door(m,95.43+i*4.46,79.48,4.15,.91,6.46,0x9e6948);
  for(let i=-2;i<=2;i++){
    const x=95.43+i*4.91;
    wall(m,x,79.31,4.08,10.56,3.7,0x5b5d60);
    wall(m,x,79.39,3.14,11.04,2.72,grey,TEX.tile,4,3);
  }
  for(const s of both)m.box(95.43+s*10,81.4,1.54,4.22,.89,15.33,marble);
  for(const x of [37.2,42.6,48.1,53.5,58.93,64.1,69.2])shrub(m,x,67.15,1.63,1.81,0x46603d);
}

export function assembly(m) {
  const x=-27.74;
  mass(m,-86.35,30.82,-82.38,73.71,27.24,marble);
  mass(m,-38.5,-17.28,-95.11,-82.38,5.96,marble);
  mass(m,-38.5,-17.28,-99.97,-82.38,17.83,marble,5.96);
  // The upper volume is recessed on all four sides, behind the tall
  // entrance cornice. Narrow stone ribs break up the skyline.
  stone(m,x,-10.09,87.02,112.75,27.19,31.24,limestone);
  if(m.near)frameSides(m,x,-10.09,87.02,112.75,(side,w,d)=>{
    const count=round(w/2.17);
    for(let i=0;i<count;i++)m.box((i+.5-count/2)*w/count,d,.39,.52,27.14,31.48,ivory);
  });
  for(const s of both){
    for(const t of both)m.frame(x+s*54.39,t>0?72.79:-81.7,0,()=>corner(m));
    m.frame(x,s>0?73.74:-82.51,s>0?0:PI,()=>colonnade(m,21,94.87,s>0));
    m.frame(x+s*58.66,-4.53,-s*PI/2,()=>colonnade(m,31,141.58,false));
  }
  m.frame(x,74.17,0,()=>pediment(m));
  northAnnex(m);
  floor(m,x,84.51,119.18,21.62,3.23,marble);
  stair(m,x,95.32,28.73,8.4,.07,3.26,20);
  m.rect(x,74.95,94.98,2.69,27.4);
  if(m.near) {
    floor(m,x,100.98,119.18,9.93,.047,limestone);
    floor(m,95.43,96.37,31.2,17.14,.043,grey);
    lawn(m,58.5,68.22,31.4,9.18);
    lawn(m,-62.31,128.96,39.34,9.01);
    lawn(m,28.57,130.44,77.19,7.6);
    for(const a of [-80.11,-59.9,-46.14,14.44,26.88,50.85,62.2])tree(m,a,131.68,4.31+sin(a)*.57,0x536b38);
    for(const a of [-79.46,-41.68,-13.68,22.24]) {
      m.beam([a,.02,104.47],[a,4.32,104.47],.085,shadow);
      m.beam([a-.46,3.99,104.47],[a+.46,3.99,104.47],.095,shadow);
      for(const s of both)m.ring(a+s*.4,104.47,.23,.22,4.04,.26,.23,4.55,pearl,6);
      m.rect(a,104.47,.18,.18,4.53);
    }
  }
  for(const s of both){
    const u=x+s*37;
    stone(m,u,95.32,44.85,1.21,-.32,3.67,marble);
    m.rect(u,95.32,44.85,1.21,3.67);
    if(!m.near)continue;
    // The terrace face has a shallow carved stone relief.
    for(let i=0;i<18;i++) {
      const v=u+(i-8.5)*2.45;
      m.face([v-1.19,.78,96.02],[v,1.71,96.13],[v+1.19,.78,96.02],[v,2.85,96.23],i%2?0xc7c5c0:0xd1d0cb);
    }
    for(let i=0;i<6;i++)shrub(m,x+s*(23+8*i),129+3.1*sin(i+s),2.21+1.16*cos(i)*cos(i),1.68+sin(i)*.38,0x435b32);
  }
}





// Five independent water outlines from the park survey. The main pool
// is split on the two edges of its pedestrian bridge (OSM w265619974).
const dancersPool=[
  [-85,154.2],[-85.2,184.9],[-82.6,188.8],[-82.7,200.1],[-70.3,200.4],[-69.3,196.5],
  [-67.4,194.5],[-65.1,194],[-33.4,194],[-29.8,190.9],[-28,183.1],[-28.6,174.8],[-22.3,174.4],
  [-21.4,158.2],[-27.7,158.4],[-28,155],[-36.7,155],[-46.5,150.6],[-52.4,149.3],[-60.7,149.1],
  [-69,151.1],[-74.6,153.8]
];
const northPool=[[28.5,150.7],[27.7,164.8],[47,164.1],[51.2,169.4],[51.1,181.1],
  [49.2,181.3],[49.2,186.4],[63.6,186],[63.7,166.3],[61.3,166.3],[59.8,157.9],[57.5,155.1],[52.6,152.5],[47,152.6],[47.1,150.8]];
const mainPool=[
  [-15.8,173],[-15.6,179.3],[-13.6,181.9],[-12.4,186.8],[-13.6,191.8],[-16.7,195.4],
  [-21,197.2],[-20.7,202.1],[-42.3,201.6],[-42.9,217.5],[-39.5,221.5],[-38.3,226.2],
  [-39.7,231.5],[-43.2,235.3],[-43.3,249.4],[-13.5,249.7],[-13.6,239.6],[21.1,239],
  [29.2,235.8],[37.6,230.9],[43.6,222.8],[46.9,216.3],[48.4,208.8],[47.9,191.1],
  [43.7,191.1],[43.2,180.7],[28.1,180.8],[23.6,177.5],[22.7,174.7],[22.8,173]
];
function basin(m,outline,y,water=0x578b91) {
  const p=outline.map(([x,z])=>[x,y,z]);
  const tris=ShapeUtils.triangulateShape(outline.map(([x,z])=>new Vector2(x,z)),[]);
  for(const [a,b,c] of tris)m.tri(p[a],p[b],p[c],water);
  if(!m.near)return;
  for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length];
    m.face([a[0],y-.39,a[2]],[b[0],y-.39,b[2]],b,a,grey);
    m.beam(a,b,.46,marble);
  }
  // Keep pedestrians on the paved walk. Bridge decks have their own treads.
  m.block(outline,y+.76);
}
function spray(m,x,z,r,y,h,n){
  const base=[x,y,z];
  for(let i=0;i<n;i++){
    const a=i*TAU/n, height=h*(1-.38*abs(sin(5*i))**4);
    const reach=r*(.76+.34*cos(i*7));
    const p=t=>[x+reach*cos(a)*t*t,y+height*t,z+reach*sin(a)*t*t];
    const w=max(.04,.012*h*(1-.48*sin(i)));
    const c=i%2?0xd0e5e9:0xa5cdd7;
    let last=base;
    for(const t of [.39,.71,1]){
      const b=p(t),offset=max(.046,w*t);
      m.face([last[0]-w,last[1],last[2]],[last[0]+w,last[1],last[2]],
        [b[0]+offset,b[1],b[2]],[b[0]-offset,b[1],b[2]],c);
      m.face([last[0],last[1],last[2]-w],[last[0],last[1],last[2]+w],
        [b[0],b[1],b[2]+offset],[b[0],b[1],b[2]-offset],c);
      last=b;
    }
  }
}
function arc(m,x,z,y,a,reach,h){
  const p=t=>[x+cos(a)*reach*t,y+4*h*t*(1-t),z+sin(a)*reach*t];
  for(let i=0;i<6;i++){
    const f=p(i/6),g=p((i+1)/6),w=.045;
    m.face([f[0]-w,f[1],f[2]-w],[f[0]+w,f[1],f[2]+w],
      [g[0]+w,g[1],g[2]+w],[g[0]-w,g[1],g[2]-w],i<3?0xc4e1e7:0x9fc2c8);
  }
}
function ripple(m,x,z,r,y){
  const p=(i,q)=>[x+q*cos(TAU*i/16),y,z+q*sin(TAU*i/16)];
  for(let i=0;i<16;i++)m.face(p(i,r),p(i+1,r),p(i+1,r+.076),p(i,r+.076),0x98c4ca);
}

// Figures are faceted in the round. The gathered skirts taper to offset
// waists and each sash hangs between two raised endpoints in its own plane.
const white=0xfaf8ef;
function dancer(m,base,h,pose,lean) {
  const raised=pose===2;
  if(!m.near){
    m.ring(0,0,.13*h,.1*h,base,.071*h,.055*h,base+.91*h,white,5,null);
    return;
  }
  const shape=[[0,.144,.097],[.58,.062,.053],[.755,.092,.062],[.818,.044,.041],[.864,.038,.032],
    [.888,.058,.063],[.963,.061,.058],[1,.028,.031]];
  const ring=(i,k)=>{
    const [y,w,d]=shape[k],a=i*TAU/8;
    return [h*(w*cos(a)+lean*y),base+h*y,h*(d*sin(a)+.031*y*y)];
  };
  for(let j=1;j<shape.length;j++)for(let i=0;i<8;i++){
    m.face(ring(i,j-1),ring(i+1,j-1),ring(i+1,j),ring(i,j),j<3&&i%2?0xe8e6df:white);
    if(j===7)m.tri(ring(i,j),ring(i+1,j),[h*lean,base+h*1.016,.032*h],white);
  }
  // A small knot at the nape, behind the oval of the head.
  m.ring(lean*h,-.033*h,.037*h,.035*h,base+.917*h,.03*h,.027*h,base+.976*h,white,6);
  // Alternating lit pleats on the front of each flared skirt.
  for(const x of [-.075,.016,.074])m.tri([(lean*.58+x*.36)*h,base+h*.58,.066*h],
    [x*h,base+.021*h,.096*h],[(x+.028)*h,base+.024*h,.097*h],0xeeeae0);
  for(const s of both){
    const p=(x,y,z)=>[(x*s+lean*y)*h,base+y*h,z*h];
    const shoulder=p(.076,.744,.021);
    const elbow=raised?p(.189,.919,.043):pose?p(.14,.617,.067):p(.27,.71,.06);
    const wrist=raised?p(.157,1.142,.016):pose?p(-.016,.662,.125):p(.51,.756,.092);
    m.beam(shoulder,elbow,.066*h,white,5);
    m.beam(elbow,wrist,.044*h,white,5);
    if(pose)continue;
    // A double fold in the cloth between elbow and hand.
    const cloth=(t,f)=>{
      const [x,y,z]=mix(shoulder,wrist,t);
      return [x,y-h*(sin(PI*t)*.089+f*(.08+.118*sin(PI*t))),z+.017*h*sin(PI*t+f*PI)];
    };
    for(let j=0;j<4;j++)for(const t of [0,.5]){
      const a=j/4,b=(j+1)/4;
      m.face(cloth(a,t),cloth(b,t),cloth(b,t+.5),cloth(a,t+.5),t?white:0xe7e5da);
    }
  }
}


// The western basin aligns with the fly tower. Commons 131774045 and
// 99262742 establish the positions of the figures and their facing.
function dancers(m) {
  m.disc(0,0,7.29,.18,1.14,0xb49e7b,24);
  m.disc(0,0,6.53,1.14,2.81,0xcdbb9d,28);
  m.disc(0,0,6.62,2.81,2.99,limestone,28);
  m.disc(0,0,1.87,2.99,5.26,0xbcab90,12);
  m.rect(0,0,13,12,6.84);
  m.rect(0,0,3.78,3.78,13.4);
  for(const s of both){
    m.frame(s*10.42,0,-s*.12,()=>{
      stone(m,0,0,11.21,5.64,.11,1.49,0xd3c4a9);
      m.rect(0,0,11,5.43,5.2);
      for(let i=-1;i<=1;i++){
        m.frame(i*3.64,1.14,.06*i,()=>dancer(m,1.49,3.61,0,-s*.093));
        m.frame(i*3.64-.84*s,-1.12,PI+.09*i,()=>dancer(m,1.49,3.53,0,s*.031));
      }
    });
    for(const v of both)for(let j=0;j<2;j++){
      m.frame(s*(4.81-j*1.58),v*(1.4+j*.5),s*.5+(v>0?0:PI),()=>dancer(m,2.99,3.84-.27*j,1,s*.046));
    }
  }
  if(m.near)for(const s of both){
    // The two shorter figures kneel before the drum. Their shared
    // fabric rises from the spread hems to the figures on the crown.
    m.frame(1.53*s,3.27,-s*.89,()=>dancer(m,2.99,2.58,1,-.13));
    for(let i=0;i<5;i++){
      const point=(t,u)=>[s*(1.7-.86*t+.6*u),4.11+2.27*t-.65*sin(PI*t)+.31*u,3.25-2.21*t+.24*sin(t*PI)];
      m.face(point(i/5,0),point((i+1)/5,0),point((i+1)/5,1),point(i/5,1),white);
    }
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2;
    m.frame(-1.13*sin(a),1.13*cos(a),a,()=>{
      const h=4.12, y=5.26;
      dancer(m,y,h,2,0);
      // Narrow billowing streamers meet above the four raised figures.
      for(const s of both){
        const at=(t,u)=>[s*(.157*h+.29*sin(t*PI)-.43*t)+u*(.044+.14*sin(t*PI)),
          y+1.142*h+3.37*sin(t*PI*.71)-.12*u*u,.016*h-1.33*t*t+.081*cos(2.41*t)*u];
        const n=m.near?7:3;
        for(let j=0;j<n;j++)for(const u of [-1,0]){
          const p=j/n,q=(j+1)/n;
          m.face(at(p,u),at(p,u+1),at(q,u+1),at(q,u),u?white:0xe4e5df);
        }
      }
    });
  }
  if(!m.near)return;
  for(const s of both){
    for(let i=0;i<5;i++)arc(m,s*(19+i*.69),-5+.7*i,.21,-s*.91+PI*(s>0?1:0),3.2,2.68+.29*i);
    for(const u of [4.62,12.45]){
      spray(m,u*s,11.56,.55,.21,1.39,4);
      ripple(m,u*s,11.56,1.04,.262);
    }
  }
}

function gardenLamp(m,x,z,y) {
  m.beam([x,y,z],[x,y+10.62,z],.19,grey,6);
  m.disc(x,z,.36,y,y+1.53,shadow,8);
  m.rect(x,z,.58,.58,y+1.54);
  for(let j=0;j<4;j++){
    const n=[8,6,4,1][j],r=[1.91,1.42,.85,0][j],t=y+7.16+j*1.14;
    for(let k=0;k<n;k++){
      const a=TAU*k/n+.44*j,u=x+r*cos(a),v=z+r*sin(a);
      if(n>1)m.beam([x,t-1.07,z],[u,t,v],.079,brass);
      m.ring(u,v,.28,.28,t,.36,.36,t+.44,0xf1d198,5,pearl);
    }
  }
}
// Crops in the same hand-painted atlas as the east-coast cascades.
// This pack uses the normal grade, with no new image or material pass.
function patchAt(x,y,w,h){
  const at=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [at(x,y+h),at(x+w,y+h),at(x+w,y),at(x,y)];
}
const drop=[TEX.dorm,102,132,31,120];
const flow=patchAt(...drop.slice(1)),quartz=patchAt(4,132,92,120),pool=patchAt(186,132,66,42);
const noise=t=>sin(t*12.127+sin(17.373*t)*9.371);
function cascadeStone(m,x,z,w,d,top,col,id,flat=false) {
  const n=m.near?9:6;
  // Irregular terraces, overhangs and angled cleavage planes. Leave the
  // centre of the flat shelf level for the feet of the wedding guests.
  const ring=(r,h,phase)=>{
    const a=[];
    for(let j=0;j<n;j++){
      const t=TAU*j/n+id*1.77+.061*phase;
      const k=r*(1+.12*noise(j+id)+.068*noise(1.4*id+j+phase));
      const y=h<0?h:h*top*(1+(flat?0:.068*noise(id+j*3))*sin(phase));
      a.push([x+w*(k*cos(t)+.031*phase),y,z+d*k*sin(t)]);
    }
    return a;
  };
  const tiers=[ring(1,-.12,0)];
  if(m.near)tiers.push(ring(1.02,.36,1),ring(.86,.52,2),ring(.9,.81,3));
  const rim=ring(flat?.82:.53,1,4);
  tiers.push(rim);
  for(let j=0;j<n;j++){
    const k=(j+1)%n,brightness=1+.13*noise(j+id*2);
    for(let i=1;i<tiers.length;i++){
      const a=tiers[i-1],b=tiers[i];
      const shade=brightness*(m.near?[0,.65,1.02,.89,1.08][i]:.87);
      m.face(a[k],a[j],b[j],b[k],tint(col,shade),m.near?TEX.dorm:0,quartz);
    }
    m.tri(rim[k],rim[j],[x,top,z],tint(col,flat?1.03:1.1),m.near?TEX.dorm:0,quartz);
  }
}
function curtain(m,x,z,width,y,level,seed){
  // Broken curtains drop over a dark sill. Each narrow thread has its
  // own lateral offset, thickness and impact ripple.
  m.box(x+.26,z,.51,width+.21,level,y-.06,0x494236);
  m.box(x+.19,z,.54,width+.27,y-.22,y-.021,0x675c49);
  const n=m.near?Math.ceil(width*6.6):4;
  if(m.near)m.jet=drop;
  for(let i=0;i<n;i++){
    const k=seed+1.93*i,a=noise(k);
    const r=width/n*(.26+.19*a);
    const u=z-width*.5+width*(i+.5)/n;
    const base=x-.07-.032*noise(k+1);
    let last;
    for(const [t,v,s] of [[-.014,0,.93],[.057,-.133,1.23],[.58,-.294,.89],[1,-.451,1.17]]){
      const b=base+v+t*.097*a,h=y-(y-level)*t;
      const e=s*r,mid=u+.04*t*noise(3*k);
      const pair=[[b,h,mid-e],[b,h,mid+e]];
      if(last)m.face(pair[0],pair[1],last[1],last[0],a<0?0xc0ded9:0xe9f5f2,
        m.near?TEX.dorm:0,flow);
      last=pair;
    }
    if(!m.near)continue;
    const q=last[0];
    m.tri([q[0]-.24,level+.031,u-.1],[q[0],level+.08,u+.19],[q[0]+.07,level+.035,u-.13],0xc9d8c6);
    for(let j=0;j<3;j++){
      const X=q[0]-.29*abs(noise(k+j)),Y=level+.09+.18*abs(noise(j*2+k)),Z=u+.16*noise(j+k+6);
      m.tri([X,Y,Z-.018],[X+.03,Y-.05,Z+.018],[X+.05,Y+.042,Z],0xe5f5ec);
    }
  }
}
function grotto(m,x,z,n) {
  const edge=-51.32;
  // Keep both the walk between the lamp standards and the camera lane
  // clear. The shallow lower basin sits above the old grading slab.
  m.rect(-48.17,224.95,6.18,47.65,.94);
  m.box(edge,224.95,.27,47.7,.128,.39,0x918a78);
  for(const end of [201.16,248.74])m.box(-48.2,end,6.3,.27,.128,.39,0x918a78);
  for(let j=0;j<16;j++){
    const a=201.16+j*2.974,b=a+2.976;
    m.face([edge,.191,b],[-44.94,.191,b],[-44.94,.191,a],[edge,.191,a],
      j%2?0x667862:0x627967,m.near?TEX.dorm:0,pool);
    if(!m.near)continue;
    m.box(edge,(a+b)/2,.333,b-a-.026,.348,.45,0xb7af95,TEX.stone);
    for(let i=0;i<14;i++){
      const u=-50.94+2.62*abs(noise(j*11+i)),v=a+.12+2.67*abs(noise(j*4.6+i));
      m.tri([u,.212,v-.101],[u+.24,.21,v+.074],[u+.148,.21,v-.094],i%3?0x73836d:0x9fa89a);
    }
  }
  for(let i=0;i<n;i++){
    const u=x+.79*cos(3.13*i),v=z+2.84*i;
    const h=3.94+sin(i*1.66)*1.11+1.47*cos(i*.71);
    const c=[0xa49b87,0x8d7966,0xb6a991,0x968d81][i%4];
    cascadeStone(m,u,v,2.69,2.67,h,c,i+17);
    m.rect(u,v,3.89,3.7,h);
    if(i%3===1){
      curtain(m,-47.65,v,3.29,i===4?2.94:2.03+.42*cos(i),i===4?.81:.239,3.6*i);
      if(!m.near)continue;
      if(i===4)curtain(m,-48.14,v+.16,1.97,.81,.23,20);
      continue;
    }
    if(!m.near)continue;
    cascadeStone(m,x-2.28,v,1.64,1.27,h*.83,c,i+41);
    const side=i%2?-1:1;
    for(let k=0;k<3;k++){
      const a=v+side*(k-.92)*.74,b=-48.9+.45*noise(i*.39+k);
      const y=.43+.18*k+.36*abs(noise(i+2*k));
      cascadeStone(m,b,a,.96,.78,y,c,k*5+i);
    }
    // Rounded foliage, trailing stems and narrow leaves confined to the
    // wet bank, away from the front of the picture.
    const j=i*4+11;
    for(let k=0;k<4;k++){
      const a=v+.76*noise(j+k),b=-47.68-.57*abs(noise(k+j*3));
      const h0=.93+1.31*abs(noise(j*.85+k));
      const leaf=[0x445f33,0x627633,0x4c6a41,0x364d2c][k];
      shrub(m,b,a,.61+.37*abs(noise(i+j+k)),h0,leaf);
      for(let l=0;l<10;l++){
        const c=b-.53-.17*noise(l+j),d=a+.72*noise(k+1.8*l);
        const t=h0*(.72+.23*noise(i+l));
        m.tri([c,t,d-.062],[c,t,d+.08],[c-.43,t-.21-.48*abs(noise(l+3*k)),d+.21*noise(j+l)],tint(leaf,1.17));
      }
    }
  }
}
// Rocks framing the small waterfall used for souvenir portraits. The
// lower promenade stays open all the way between the lamp standards.
function poolEdge(m) {
  const x=-49.72,z=216.28;
  cascadeStone(m,x,z,1.51,2.16,.58,0xafa694,81,true);
  m.rect(x,z,3.03,4.41,.81);
  if(!m.near)return;
  const slate=[0x8c8676,0x938f83,0x6a635e,0xb1a998];
  for(const side of both)for(let j=0;j<7;j++){
    const u=x+.24+.38*cos(j*2.92+side),v=z+side*(2.08+j*.53);
    const r=.71+.19*cos(j*1.74),h=.48+.16*sin(j*2.45+side);
    cascadeStone(m,u,v,r,.72,h,slate[(j+1)%4],j+11*side);
  }
  for(let j=0;j<4;j++){
    const v=z-1.56+.96*j,u=x-1.081+.099*cos(7*j);
    cascadeStone(m,u,v,.43,.638,.34+.06*sin(5*j),slate[j],j+119);
  }
  // The shallow sill leaves a dark line of wet stone under the white water.
  m.ring(-48.01,z,.52,2.29,.15,.43,1.99,.79,0x544e45,9,0x675e50);
  for(let j=0;j<16;j++){
    const a=TAU*j/16;
    const u=-48.36-.44*cos(a),v=z+1.73*sin(a);
    m.ring(u,v,.11,.16,.76,.12,.09,.81+.08*sin(11*a),0xacc6c4,5,0xc9dad4);
  }
}

function bridge(m) {
  floor(m,3.6,171.16,44.8,3.49,2.65,marble,1.99);
  for(const s of both){
    const z=171.16+s*1.61;
    m.box(3.6,z,44.76,.21,3.58,3.78,ivory);
    m.box(3.6,z,44.76,.2,3.08,3.23,ivory);
    m.rect(3.6,z,44.76,.24,3.79);
    for(let i=0;i<=14;i++){
      const x=-18.8+i*3.2;
      m.box(x,z,.32,.36,2.68,3.88,marble);
      if(m.near)m.box(x,z,.43,.41,3.88,3.98,ivory);
    }
  }
}


function parapet(m,a,b,z,y) {
  m.box((a+b)/2,z,b-a,.24,y+.9,y+1.11,ivory);
  m.box((a+b)/2,z,b-a,.18,y+.38,y+.55,marble);
  m.rect((a+b)/2,z,b-a,.26,y+1.11);
  const n=Math.ceil((b-a)/4.12);
  for(let i=0;i<=n;i++){
    const x=a+(b-a)*i/n;
    m.box(x,z,.37,.37,y,y+1.18,marble);
    m.box(x,z,.43,.44,y+1.18,y+1.28,ivory);
  }
}

// The upper jet pool and footbridge are one terrace above the sculpture.
// Its west and south stairs land on the paths between the five basins.
function fountains(m) {
  const deck=2.19, y=2.32;
  floor(m,22.94,169.32,88.12,50.64,deck,limestone);
  floor(m,16.44,196.57,75.12,5.86,deck,limestone);
  floor(m,4.46,225.98,99.08,52.96,deck,limestone);
  stair(m,4.8,252.46,15.68,6.26,.06,deck+.03,14);
  m.frame(54,205.46,-PI/2,()=>stair(m,0,0,8.31,6.11,.06,deck+.03,14));
  m.frame(3.62,144,PI,()=>stair(m,0,0,13.68,6.42,.06,deck+.03,14));
  m.frame(-21.12,186.3,PI/2,()=>stair(m,0,0,10.41,5.86,.06,deck+.03,14));
  floor(m,-56.32,235.71,22.36,76.1,.103,limestone);
  floor(m,-56.32,196.04,22.36,3.23,.103,limestone);
  basin(m,dancersPool,.21,0x63898b);
  basin(m,northPool,y);
  basin(m,mainPool,y);
  basin(m,[[-16.2,157.5],[-15.8,169.3],[22.97,169.3],[23.3,157.7]],y);
  basin(m,[[-107,207.8],[-107.7,268],[-69.8,268.9],[-69.1,208.7]],.16,0x4f7e83);
  basin(m,[[-42.7,256.8],[-42.2,272.1],[-33.6,271.8],[-34,275.8],[-15.9,275.4],
    [-16.7,267.1],[-14.8,264.1],[-18.7,260.5],[-27.1,256.8]],.18);
  m.frame(-56.7,173.41,0,()=>dancers(m));
  bridge(m);
  grotto(m,-44.48,204.92,16);
  poolEdge(m);
  spray(m,6,211,2.04,y,26.72,m.near?21:6);
  if(!m.near)return;
  parapet(m,-20.96,-3.47,144.12,deck);
  parapet(m,10.83,66.79,144.12,deck);
  parapet(m,-42.21,-3.36,252.26,deck);
  parapet(m,13.03,53.73,252.26,deck);
  parapet(m,54.08,66.77,193.48,deck);
  m.frame(0,0,PI/2,()=>{
    parapet(m,144.48,180.76,20.89,deck);
    parapet(m,191.83,199.27,20.89,deck);
    parapet(m,144.48,193.17,-66.8,deck);
    parapet(m,193.88,200.98,-53.81,deck);
    parapet(m,210.09,251.93,-53.81,deck);
  });
  for(const u of [-19.34,26.54])floor(m,u,171.16,1.08,3.13,2.39,marble,2.16);
  for(let i=0;i<24;i++){
    const a=TAU*i/24;
    arc(m,6+19*cos(a),211+19*sin(a),y,a+PI,6.3,3.58);
    if(i%2===0)spray(m,6+15*cos(a),211+15*sin(a),.56,y,2.78,3);
  }
  for(const r of [2.13,3.4,5.8,15.3,18.97])ripple(m,6,211,r,y+.036);
  // Detached droplets break up the edge of the high plume.
  for(let i=0;i<121;i++){
    const a=i*2.39996,t=.31+.68*((i*17)%29)/29,r=.84+1.91*t+.57*cos(7*i);
    const x=6+cos(a)*r,z=211+sin(a)*r,h=y+t*26.72;
    m.tri([x-.048,h,z-.057],[x,h+.24,z],[x+.095,h-.18,z+.07],0xe4eff0);
  }
  // The globe fountain is visible from the footbridge.
  m.disc(27.2,200.1,.14,y,6.38,shadow,6);
  for(let i=0;i<48;i++){
    const t=(i+.5)/24-1,a=i*2.39996,r=1.86*Math.sqrt(1-t*t);
    const p=[27.2+cos(a)*r,6.38+1.86*t,200.1+sin(a)*r];
    m.beam([27.2,6.38,200.1],p,.066,i%2?grey:0x9dc3cd);
    m.tri(p,[p[0]-.081,p[1]+.14,p[2]],[p[0]+.092,p[1]+.11,p[2]-.11],pearl);
  }
  for(let i=0;i<8;i++){
    spray(m,-100.3,214+i*6.88,.31,.31,1.39,3);
    spray(m,-75.63,214+i*6.88,.31,.31,1.48,3);
    if(i<6)arc(m,34.21+3.52*i,155.96,y,PI/2,5.31,2.27);
  }
  for(let i=0;i<3;i++){
    const x=-97.84+9.13*i;
    m.box(x,238,.66,58.39,.12,.48,limestone);
    m.box(x-.42,238,.23,58.36,.15,.52,0x9dbec2);
  }
  for(const [x,z,h] of [[-78.36,189,0],[-32.54,189,0],[-65,210,0],[-65,259,0],[-47.74,259,0],[47.18,176.5,deck]])gardenLamp(m,x,z,h);
  for(let i=0;i<7;i++){
    const x=i*6.7-79.4;
    if(i%2)tree(m,x-2.03,132.68,6.54+sin(i),0x4e663f);
    shrub(m,x,139.64+3*sin(i),2.4,3.22+cos(i),0x4c6337);
  }
  for(let i=0;i<3;i++){
    const x=-65.7,z=220.34+i*12.31;
    stone(m,x,z,.82,3.64,.42,.57,marble);
    for(const t of both)m.box(x,z+t*1.18,.72,.26,.12,.43,grey);
    m.rect(x,z,.82,3.64,.64);
  }
}
export function mansuArt(m) {
  theatre(m);
}

// The theatre and park share an axis and one pair of grading pads. Give
// the park its own mapped centre and lower promenade approach while
// retaining the historic alignment of the five pools with the stage.
export function mansuFountainPark(m) {
  m.frame(9.198654,-189.803802,0,()=>fountains(m));
}
