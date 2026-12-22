// Where the words 버스전용 are painted on the central bus lanes. The city's own layout is not public, so one set about every
// 60 m is an estimate. hd-paint.js lays each set on the road like an arrow, and the road shader draws the letters.
const {abs,hypot,floor,max,min,round}=Math;
export const WORD=[.8,4.8]; // half width across and half length along the lane

// 버, 스, 전, 용 as strokes of road paint, in metres from the middle of a letter as the driver sees it. A bar is its centre and
// half size, a leg runs down from one point to another, a ring is its centre and radii. The road shader is written from this
// list (scripts/patches/road-age.mjs), and the PC build cuts the same shapes out of its road mesh.
export const LETTERS=[
  {bars:[[-.6,0,.085,.95],[-.02,0,.085,.95],[-.31,.08,.3,.12],[-.31,-.83,.3,.12],[.62,0,.09,1.15],[.38,.1,.2,.12]]},
  {legs:[[0,1.1,-.62,-.05],[0,1.1,.62,-.05]],bars:[[0,-.75,.74,.13]]},
  {bars:[[-.26,1,.44,.12],[.62,.45,.09,.7],[.4,.5,.2,.11],[-.52,-.7,.09,.4],[.06,-1,.67,.13]],legs:[[-.26,1,-.66,-.02],[-.26,1,.16,-.02]]},
  {rings:[[0,.78,.46,.3],[0,-.78,.46,.3]],bars:[[-.24,.2,.085,.22],[.24,.2,.085,.22],[0,-.1,.74,.12]]},
];
const PEN=.1; // half the width of a leg or a ring

// The same strokes as convex outlines, in the texture coordinates of a set: metres to the left, and up the lane.
export function wordShapes() {
  const shapes=[];
  for(const [n,{bars=[],legs=[],rings=[]}] of LETTERS.entries()) {
    const add=points=>shapes.push(points.map(([x,y])=>[-x,((3-n)*2.9+1.2+y)/1.16]));
    for(const [x,y,w,h] of bars)add([[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]]);
    for(const [a,b,c,d] of legs)add([[c-PEN,d],[c+PEN,d],[a+PEN,b],[a-PEN,b]]);
    for(const [x,y,w,h] of rings) {
      const at=(k,side)=>{
        const t=Math.PI*k/8, c=Math.cos(t), s=Math.sin(t), l=1+side*PEN/(h+(w-h)*abs(c));
        return [x+c*l*w,y+s*l*h];
      };
      for(let k=0;k<16;k++)add([at(k,-1),at(k,1),at(k+1,1),at(k+1,-1)]);
    }
  }
  return shapes;
}
const EVERY=60, CROSSING=14, END=7;

// The bus lane of one cross-section, from its left edge as the driver sees it to its middle,
// and whether that comes from a yellow line shared with the opposing carriageway. This follows the road shader:
// `code` is the material number, `red` and `blue` are the paint attributes of a vertex, `hw` is half the width.
export function busLane(code,red,blue,hw) {
  const flags=floor(code+.5)%16, one=flags&1, tag=round((code-floor(code+.5))*32);
  if((flags&6)===4 || flags&8)return null;
  let median=0, gap=0, extra=0, shared=false;
  if(red<0) {
    let bits=floor(-4*red);
    const bus=bits>=131072;
    if(bus)bits-=131072;
    const key=floor(bits/512);
    if(bus) {
      const band=floor((key-1)/9);
      gap=3+(key-1)%9;
      gap+=max(0,gap-7)+max(0,gap-8)+(gap>=11?1:0);
      extra=.5*(band-13+max(0,band-20));
      median=.05*(10+gap);
    } else if(key)median=.05*(key-1-floor(bits/256)%2);
    shared=!!one && median>=.49;
  }
  if(shared && gap)return [max(3,gap)*.05+median-extra+1.575,true];
  if(!(flags&2) || hw<6.5)return null;
  const count=(span,pitch)=>tag>0 && tag<11 ? tag : max(1,floor(span/pitch+.35));
  if(shared)return [median-extra+1.575,true];
  if(one)return [.5+.5*(max(.17,median)+(2*hw-1)/count(2*hw-1,3.2)),false];
  const island=(floor(blue+.5)>>5)&1 ? 0 : median, side=max(2.2,hw-.5-island);
  return [hw+.5*(max(.33,median)+side/count(side,3.15)),false];
}

function beside({r,P,x0,z0,x1,z1},x,z) {
  if(x<x0 || x>x1 || z<z0 || z>z1)return false;
  const reach=r.w*.5+1;
  for(let i=1;i<P.length;i++) {
    const [a,b]=P[i-1],dx=P[i][0]-a,dz=P[i][1]-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    if(hypot(x-a-t*dx,z-b-t*dz)<reach)return true;
  }
  return false;
}

export function busWords(ribbons,{pos,col,uv,detail},crossings=[],arrows=[]) {
  const words=[], pads=[];
  // Estimated crossings are already part of the mesh, as material 2.
  for(let i=0;i<detail.length;i++)if(detail[i]===2)pads.push(pos[3*i],pos[3*i+2]);
  const near=(x,z,u,v)=>{
    for(let i=0;i<pads.length;i+=2) {
      const a=pads[i]-x, b=pads[i+1]-z;
      if(abs(a*u+b*v)<9 && abs(a*v-b*u)<16)return true;
    }
    return false;
  };
  for(const {r,P,n,start} of ribbons) {
    if(!r.u || P.length<3)continue;
    const along=[0];
    for(let i=1;i<P.length;i++)along.push(along[i-1]+hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
    const length=along.at(-1);
    // A two-way road has a bus lane on either side of its yellow line.
    for(const way of r.o?[1]:[1,-1])for(let i=1;i<P.length-1;i++) {
      const s=along[i];
      if(s<END || length-s<END)continue;
      const right=start+n*i, left=right+n-1, mid=right+(n>>1);
      // The green channel falls within 18 m of a junction.
      if(!(col[3*mid+1]>.99))continue;
      // A narrowed road keeps its number and carries the loss as a fraction. The texture runs unevenly where the median moved.
      const code=detail[mid], full=floor(floor(code+.5)/16)*.1, hw=full-.5*max(0,64*(code-floor(code+.5)-.375));
      const lane=busLane(code,col[3*mid],col[3*mid+2],hw);
      if(!lane)continue;
      const at=way<0 ? 2*hw-lane[0] : lane[0];
      const U=(at-hw)*full/hw*.2;
      let k=left;
      while(k>right+1 && uv[2*k-2]<U)k--;
      const a=3*k, b=a-3, t=(U-uv[2*k])/(uv[2*k-2]-uv[2*k]);
      if(!(t>=0 && t<=1))continue;
      const x=pos[a]+(pos[b]-pos[a])*t, z=pos[a+2]+(pos[b+2]-pos[a+2])*t;
      const dx=P[i+1][0]-P[i-1][0], dz=P[i+1][1]-P[i-1][1], d=way*hypot(dx,dz);
      const u=dx/d, v=dz/d;
      // Without a shared line the lane is only known where no other road lies over it.
      if(!lane[1] && ribbons.some(o=>o.r!==r && beside(o,x,z)))continue;
      if(words.some(w=>hypot(w[0]-x,w[1]-z)<EVERY && w[2]*u+w[3]*v>.5))continue;
      if(crossings.some(q=>q && abs((q[0]-x)*u+(q[1]-z)*v)<CROSSING && abs((q[0]-x)*v-(q[1]-z)*u)<q[4]+3) || near(x,z,u,v))continue;
      if(arrows.some(q=>abs((q[0]-x)*u+(q[1]-z)*v)<8 && abs((q[0]-x)*v-(q[1]-z)*u)<1.6))continue;
      words.push([x,z,u,v,...WORD]);
    }
  }
  return words;
}
