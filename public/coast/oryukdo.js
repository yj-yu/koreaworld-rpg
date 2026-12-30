// Oryukdo light station, Busan. The project's existing GLB has a 27.5 m
// mast and a lamp centred 24.29 m above its foot. The published focal
// plane is 53 m. Keep that datum through every terrain refinement.
import { at, hidden, model } from './steel.js';
import { gulRock } from './gulseom.js';
import { grid } from './rock.js';
export { bindRock } from './rock.js';
import { C, S, X, Z, top, sections } from './deungdaeseom.js';

const { min, max, hypot, round, sin, cos, PI, ceil } = Math;
const F = { x:X, z:Z, u:C, v:S };
const world = (u,v) => at(F,u,v);
const point = (u,v,y) => [X+C*u-S*v,y,Z+S*u+C*v];
const midway = (a,b,s) => a+(b-a)*s;
const stone=0x918674, white=0xe6e5d9, concrete=0xaaa597, dark=0x595553;
const paint = [
  [0x49463f,0x413e38,0x393634,0x555249,0x35322d],
  [0x71695c,0x797363,0x69685d,0x8b826f,0x5c584a],
  [0x9a8f79,0xaea28b,0x8d816e,0x807767,0x9e9479],
  [0xc7b99e,0xb7a68b,0x988d76,0xb1a084,0x827a6a],
];

// A hard face above the western channel. Broad, broken shelves face the
// sea to the east. Join consecutive ribs even at the two notches.
function cliff({face,solid}) {
  let previous, prev;
  const bands=[0,.068,.17,.26,.33,.376,.48,.53,.634,.74,.77,.875,.946,1];
  // Two broken ribs either side of the channel visible from the boat.
  // The split recedes towards water level and the lower shelves.
  const crown=[0,.18,.27,.45,.57,.61,.67,.72,.87,1];
  const grain=[0,.41,.6,.55,.78,-.09,-1.2,.02,.46,0];
  const wave=(i,j)=>sin(i*89.23+j*18.92)*cos(i*17.73+j*47.67);
  for (const [i,[v,l,r,a,b,h]] of sections.entries()) {
    const row=[];
    const front=max(0,min((v-10)/14,(39-v)/9,1));
    const west=max(0,min((v+48)/29,(33-v)/13,1));
    for(const side of [-1,1]) {
      const part=[];
      for (let j=0;j<bands.length;j++) {
        const t=bands[j];
        // Dark wave-cut bases, ochre seams and pale dry faces.
        const x0=side<0?l:r, x1=side<0?a:b;
        const bump=sin(t*PI);
        const s=t+bump*(.04*sin(t*23)+.02*wave(i,j));
        const tongue=side<0?west*.68:min(1,(42-v)*.05);
        const ridge=.68*sin(27*t+i*.63)+.72*wave(i+9,j)+.39*sin(3*i);
        const u=midway(x0,x1,s)+side*tongue*bump*ridge;
        const z=v+.72*bump*wave(i+2,j);
        const y=midway(-1.6,h,t)+(1.1*wave(i,j)+.61*cos(14*t+i))*bump;
        part.push(point(u,z,y));
      }
      if (side>0) {
        for (let k=1;k+1<crown.length;k++) {
          const t=crown[k];
          const chip=grain[k]*(2.82+.36*sin(i*1.9))+.41*wave(i,k);
          const dv=front*(1.16+chip);
          const y=h+.11*wave(i,t)+front*(.35+chip*.46);
          row.push(point(midway(a,b,t),v+dv,y));
        }
        part.reverse();
      }
      row.push(...part);
    }
    if(previous){
      for(let j=1;j<row.length;j++){
        const a=previous[j-1],b=row[j-1],c=row[j],d=previous[j];
        const y=(a[1]+b[1]+c[1]+d[1])/4;
        const slot=v>12 && j>=19 && j<=20;
        const palette=paint[y<1.8?0:slot?1:y<5.7?1:y>21?3:2];
        const q=round(19+8*wave(i,j)+3*sin(i+j));
        face(a,b,c,c,palette[q%5]);
        face(a,c,d,d,palette[(q+(i+j)%3)%5]);
      }
      // Three tapered supports per rib. Slopes across u are shared by
      // cameras and feet. Stay inside the chipped visual edge.
      const [w,L,R,A,B,H]=prev;
      const shelf=(u0,u1,U0,U1,y0,y1)=>{
        const p=solid([world(U0,w),world(U1,w),world(u1,v),world(u0,v)],-2,max(y0,y1));
        p.walkableRoof=true;
        if(y0!==y1) p.rise=[(U0+u0)*.5,y0,(U1+u1)*.5,y1];
      };
      const y=min(h,H)-.31;
      shelf(l,a,L,A,-.85,y);
      shelf(a,b,A,B,y,y);
      shelf(b,r,B,R,y,-.85);
    }
    prev=sections[i];
    previous=row;
  }
}

// Estimated maintenance access, from the boat landing to the two white
// supports. Individual flights touch the same level as the next platform.
const route=[
  [4.65,40.4,2.27],[13.42,36.6,6.56],[6.1,33.45,9.99],
  [14.9,29.45,13.94],[5.6,25.6,17.72],[13.25,21.6,21.31],
  [4.96,17.4,24.83],[9.47,10.2,26.77],[4.625,10.2,top],
];

export function samples(){return [];}

// When the lantern file takes longer than the arrival, the survey itself
// already contains the island. Use the very same triangles while waiting.
export function shore(THREE, x, z) {
  const kit=model(THREE,x,z);
  gulRock(kit,X,Z);
  const {mesh}=kit.finish();
  // Match the vertical origin and Float32 rounding of placed-model.js.
  const p=mesh.geometry.attributes.position.array;
  for(let i=1;i<p.length;i+=3) p[i]-=top;
  mesh.geometry.boundingSphere.center.y-=top;
  mesh.position.y=top;
  return {mesh,rock:grid(mesh.geometry)};
}

export function build({THREE,x,z}) {
  const kit=model(THREE,x,z);
  const {block,solid,face}=kit;
  gulRock(kit,X,Z);
  const firstCliff=kit.corners;
  cliff(kit);
  function platform(f,s,t,l,r,low,high,color){
    block(f,s,t,l,r,low,high,color,false,l,r,false,hidden.bottom);
    const slab=solid([at(f,s,l),at(f,t,l),at(f,t,r),at(f,s,r)],low,high);
    slab.walkableRoof=true;
  }
  // A stone foundation follows the ridge. The overhang and the landing
  // between its two piers are open. Use the actual model's room bounds.
  platform(F,-5.58,5.58,-11.6,11.6,25.1,top,concrete);
  const wall=(a,b,c,d,y,h)=>solid([world(a,c),world(b,c),world(b,d),world(a,d)],y,h);
  wall(-4.2,4.2,-10,2,top,top+7.56);
  for (const u of [-2.73,2.73]) wall(u-.615,u+.615,6.99,8.31,top,top+7.56);
  wall(-3.95,3.95,1.8,4.2,top+3.63,top+3.96);
  wall(-4.45,4.45,-10.3,10.7,top+7.55,top+8.2);
  wall(-4.2,4.2,-10,7.75,top+8.2,top+12);
  function roundWall(u,v,r,low,high) {
    const pts=Array.from({length:16},(_,i)=>world(u+r*cos(i*PI/8),v+r*sin(i*PI/8)));
    solid(pts,top+low,top+high);
  }
  roundWall(0,-2.36,1.95,12,22.62);
  roundWall(0,-2.36,3,22.62,23.35);
  roundWall(0,-2.36,1.25,23.35,25.42);

  // The keeper's room on the service landing. Its canopy and small
  // recessed panes sit under the existing balcony. This door stays shut.
  const ink=0x31586b, alu=0x9aabad;
  const detail=(s,t,a,b,y,h,color)=>block(F,s,t,a,b,top+y,top+h,color,
    false,a,b,false,hidden.left);
  detail(-4.17,4.17,1.98,2.06,0,.17,concrete);
  detail(-1.02,1.02,1.98,2.15,.015,2.52,alu);
  detail(-.91,.91,2.13,2.18,.02,2.38,ink);
  for (const m of [-1,1]) {
    const a=m*.454,b=m*2.38;
    detail(a-.361,a+.361,2.17,2.21,.83,2.24,0x638da2);
    detail(a-.364,a+.364,2.20,2.23,1.54,1.59,white);
    detail(a*.25-.033,a*.25+.033,2.17,2.27,.92,1.31,alu);
    detail(b-.57,b+.57,1.98,2.053,1.04,2.33,alu);
    detail(b-.51,b+.51,2.04,2.071,1.10,2.26,ink);
    detail(b-.03,b+.03,2.065,2.10,1.075,2.28,white);
    detail(b-.65,b+.65,2,2.19,1.01,1.09,white);
  }
  detail(-1.31,1.31,1.99,2.85,2.53,2.64,white);
  detail(-1.32,1.32,2.79,2.88,2.55,2.69,ink);
  detail(-.42,.42,2,2.105,2.98,3.13,0xe9dda6);
  for (const u of [-3.94,3.94]) detail(u-.07,u+.07,2,2.15,.2,3.6,alu);
  // The white rim stops a walker, except at the opening to the stairs.
  for (const v of [-11.54,11.54]) wall(-5.52,5.52,v-.041,v+.041,top,top+1.08);
  wall(-5.54,-5.44,-11.54,11.54,top,top+1.08);
  wall(5.44,5.54,-11.54,8.87,top,top+1.08);

  // Horizontal rails follow the actual pitch between step nosings.
  function rail(f,a,b,w,first,last,bar=white) {
    const uprights=max(1,ceil((b-a)/1.76));
    const p=(s,u,h)=>[f.x+f.u*s-f.v*u,h,f.z+f.v*s+f.u*u];
    for(let i=0;i<=uprights;i++) {
      const d=i/uprights, s=midway(a,b,d), y=midway(first,last,d);
      block(f,s-.026,s+.026,w-.027,w+.027,y-.19,y+1.03,bar,false,w-.027,w+.027,true);
      if (i && first!==last) {
        const d=(i-1)/uprights, prev=midway(a,b,d);
        // Keep the route and the water beneath it clear. Only the space
        // between two adjacent uprights blocks movement on a flight.
        solid([at(f,prev,w-.026),at(f,s,w-.026),at(f,s,w+.026),at(f,prev,w+.026)],
          midway(first,last,d)-.14,y+1.07);
      }
    }
    for (const h of [.49,1.05]) {
      const r=h>.5?.032:.022,A=first+h,B=last+h;
      face(p(a,w-r,A-r),p(a,w-r,A+r),p(b,w-r,B+r),p(b,w-r,B-r),bar);
      face(p(a,w-r,A+r),p(a,w+r,A+r),p(b,w+r,B+r),p(b,w-r,B+r),bar);
      face(p(a,w+r,A-r),p(b,w+r,B-r),p(b,w+r,B+r),p(a,w+r,A+r),bar);
    }
  }
  for(const s of [-1,1]){
    const e=s<0?11.54:8.87;
    rail(F,-5.49,5.49,s*11.54,top,top);
    const f={...F,u:-S,v:C};
    rail(f,-11.53,e,-s*5.49,top,top);
  }

  // Concrete landing, dark columns, mooring bollards and paired side fenders.
  const deck=route[0][2];
  platform(F,1.7,7.55,39.45,46.85,deck-.68,deck,dark);
  for(const u of [2.2,4.5,7.06])for(const v of [40,43.4,46.42]){
    block(F,u-.33,u+.33,v-.32,v+.32,-1.9,deck-.66,stone);
    if(v>45&&u!==4.5){
      block(F,u-.12,u+.12,v-.11,v+.11,deck,deck+.31,dark);
      block(F,u-.19,u+.19,v-.17,v+.17,deck+.31,deck+.39,0xba8137);
    }
  }
  for(const u of [1.62,7.61])for(const v of [41.34,43.85,45.94])
    block(F,u-.13,u+.13,v-.18,v+.18,.21,deck-.05,0x333534);
  for(let i=0;i<13;i++) {
    const t=46.85+.32*i,y=deck-(i+1)*.175;
    platform(F,3.84,5.42,t,t+.32,-.4,y,concrete);
  }

  for(const [i,[u,v,y]] of route.entries()){
    if(i>0&&i<route.length-1){
      const shape=Array.from({length:10},(_,j)=>[u+1.59*cos(.2*j*PI),v+1.59*sin(.2*j*PI)]);
      solid(shape.map(([a,b])=>world(a,b)),y-.52,y).walkableRoof=true;
      for(let j=0;j<shape.length;j++){
        const a=shape[j],b=shape[(j+1)%shape.length];
        face(point(u,v,y),point(...b,y),point(...a,y),point(...a,y),concrete);
        face(point(...a,y-.54),point(...a,y),point(...b,y),point(...b,y-.54),stone);
      }
      // On each turn only enclose the outer arc. Both flights leave
      // the other side. The final turn also opens towards the platform.
      const outward=i%2===1?0:5;
      for (let j=-2;j<2;j++) {
        const k=(j+outward+10)%10;
        const a=shape[k],b=shape[(k+1)%10];
        const [x,z]=world(...a),[X,Z]=world(...b),d=hypot(X-x,Z-z);
        const f={x,z,u:(X-x)/d,v:(Z-z)/d};
        rail(f,0,d,-.006,y,y);
        solid([at(f,0,-.04),at(f,d,-.04),at(f,d,.04),at(f,0,.04)],y,y+1.08);
      }
      block(F,u-.37,u+.37,v-.37,v+.37,-1.6,y-.45,stone);
    }
    if(i===route.length-1) break;
    const [a,b,h]=route[i+1],d=hypot(a-u,b-v);
    const f={x:X+C*u-S*v,z:Z+S*u+C*v,u:(C*(a-u)-S*(b-v))/d,v:(S*(a-u)+C*(b-v))/d};
    const start=i ? 1.345 : .31, end=d-(i===route.length-2 ? .92 : 1.35), n=ceil((h-y)/.183);
    const w=.82;
    const p=(s,u,h)=>[f.x+f.u*s-f.v*u,h,f.z+f.v*s+f.u*u];
    const step=(h-y)/n;
    for(let j=0;j<n;j++) {
      const s=midway(start,end,j/n), t=midway(start,end,(j+1)/n);
      const k=y+step*(j+1);
      const A=p(s,-w,k),B=p(s,w,k),D=p(t,-w,k),E=p(t,w,k);
      face(A,B,E,D,j%4===2?0xbcb39e:0xada592);
      face(A,p(s,-w,k-step),p(s,w,k-step),B,stone);
      for(const q of [-w,w])face(p(s,q,k-.61),p(s,q,k),p(t,q,k),p(t,q,k-.61),concrete);
      solid([at(f,s,-w),at(f,t,-w),at(f,t,w),at(f,s,w)],k-.61,k).walkableRoof=true;
    }
    face(p(start,-w,y-.43),p(end,-w,h-.43),p(end,w,h-.43),p(start,w,y-.43),dark);
    for (const q of [-.795,.795]) rail(f,start,end,q,y+.075,h+.075);
    for(let j=1;j<=2;j++){
      const s=midway(start,end,j/3),k=midway(y,h,j/3);
      block(f,s-.18,s+.18,-.32,.32,-1.6,k-.32,stone);
    }
  }
  const built=kit.finish();
  built.mesh.position.y=top;
  const s=(X-x)*S-(Z-z)*C, a=(X-x)*C+(Z-z)*S;
  const fill=[s-11.6,s+11.6,a-5.58,a+5.58];
  return {...built,rock:grid(built.mesh.geometry,firstCliff),fill,axis:[C,S],angle:-Math.atan2(S,C),at:[X-x,top,Z-z],
    url:new URL('../models/heroes/busan-oryukdo-lighthouse.glb',import.meta.url).href};
}
