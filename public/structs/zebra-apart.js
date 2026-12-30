// Zebras at a junction are estimated for each street by itself. Where two streets meet at a sharp angle, their zebras can
// lie across each other. Move one of the two back along its own street until both are clear, the way they are painted in
// reality. A surveyed zebra never moves. Runs last in the worker, on the finished mesh of a near tile.
import {hypot} from '../lib/hyp.js';
const {abs,floor,min,max}=Math;
const DEPTH=1.8, STEP=.25, FAR=8, GAP=.4, HIT=.3;

// How far two zebras (centre x z, across u v, half width w) reach into each other. Below zero they are apart.
function axis(a,b,dx,dz,x,z) {
  // Keep the projection sum in paint order, including near the gap limit.
  const reach=abs(a.u*x+a.v*z)*a.w+abs(a.u*z-a.v*x)*DEPTH+
              abs(b.u*x+b.v*z)*b.w+abs(b.u*z-b.v*x)*DEPTH;
  return reach-abs(dx*x+dz*z);
}
export function overlap(a,b) {
  const dx=b.x-a.x,dz=b.z-a.z;
  return min(axis(a,b,dx,dz,a.u,a.v),axis(a,b,dx,dz,-a.v,a.u),
             axis(a,b,dx,dz,b.u,b.v),axis(a,b,dx,dz,-b.v,b.u));
}

// Most pairs on a tile are on different streets. Even rotated, a pad
// fits inside a square of half-size w + DEPTH. Allow for the clearance
// check too by expanding both half-extents of one rectangle by GAP.
function close(a,b) {
  const reach=abs(a.w)+abs(b.w)+2*(DEPTH+GAP);
  return abs(a.x-b.x)<=reach && abs(a.z-b.z)<=reach && abs(a.y-b.y)<1.5;
}
const crossing=(a,b,limit)=>close(a,b) && abs(a.u*b.u+a.v*b.v)<.97 && overlap(a,b)>limit;

// Pads of the worker, laid down as rows of 3 or 5 vertices, first those at the junction.
function estimates({pos:p,uv,detail:d},first,end) {
  const pads=[];
  for(let i=first;i<end;i++) {
    if(d[i]!==2 || uv[2*i+1]!==0 || !(uv[2*i]<0))continue;
    let n=1;
    while(n<6 && i+n<end && d[i+n]===2 && uv[2*(i+n)+1]===0)n++;
    const k=i+(n>>1),t=k+3*n;
    let last=i+4*n;
    if(n!==3 && n!==5 || last>end)continue;
    // Pieces that carry the bars on to a curved kerb follow their pad.
    while(last<end && d[last]===2 && uv[2*last+1]!==0)last++;
    const len=hypot(p[3*t]-p[3*k],p[3*t+2]-p[3*k+2]);
    if(len>0) {
      const s=(p[3*t]-p[3*k])/len,c=(p[3*t+2]-p[3*k+2])/len,dy=(p[3*t+1]-p[3*k+1])/len;
      pads.push({i,wings:i+4*n,last,len,s,c,dy,u:c,v:-s,w:-uv[2*i],x:p[3*k]+DEPTH*s,z:p[3*k+2]+DEPTH*c,y:p[3*k+1]+DEPTH*dy,faces:[]});
    }
    i=last-1;
  }
  return pads;
}

// Surveyed zebras: read the frame of each from its triangles.
function survey({pos:p,uv,col,detail:d,idx},cutEnd) {
  const seen=new Map();
  for(let m=0;m<idx.length;m+=3) {
    const i=idx[m];
    if(i<cutEnd || d[i]!==2 || col[3*i+2]<0)continue;
    const j=idx[m+1],k=idx[m+2],a=uv[2*j]-uv[2*i],b=uv[2*j+1]-uv[2*i+1],e=uv[2*k]-uv[2*i],f=uv[2*k+1]-uv[2*i+1],det=a*f-b*e;
    if(abs(det)<.001)continue;
    const at=n=>{const q=p[3*j+n]-p[3*i+n],r=p[3*k+n]-p[3*i+n];return [(q*f-r*b)/det,(r*a-q*e)/det];};
    const [ux,vx]=at(0),[uz,vz]=at(2),l=hypot(ux,uz);
    if(abs(l-1)>.05)continue;
    const x=p[3*i]-uv[2*i]*ux+(DEPTH-uv[2*i+1])*vx,z=p[3*i+2]-uv[2*i]*uz+(DEPTH-uv[2*i+1])*vz,w=30*col[3*i];
    const key=Math.round(2*x)+','+Math.round(2*z)+','+Math.round(8*abs(ux));
    if(!seen.has(key))seen.set(key,{x,z,u:ux/l,v:uz/l,w,y:p[3*i+1]});
  }
  return [...seen.values()];
}

export function separateZebras(road,first,end,cutEnd) {
  const {pos:p,uv,detail:d,idx}=road,pads=estimates(road,first,end);
  if(!pads.length)return 0;
  const owner=new Map();
  for(const pad of pads)for(let i=pad.i;i<pad.last;i++)owner.set(i,pad);
  // Where the ground cut a face, its pieces can start at a new vertex. Their marking coordinates still name the pad.
  const cut=i=>{
    let best,off=1;
    for(const pad of pads) {
      const x=p[3*i]-pad.x,z=p[3*i+2]-pad.z,u=uv[2*i];
      if(abs(x*pad.s+z*pad.c+DEPTH-uv[2*i+1])>.05)continue;
      const e=abs(x*pad.u+z*pad.v-u)/(1+abs(u));
      if(e<.15 && e<off) {off=e;best=pad;}
    }
    return best;
  };
  for(let m=0;m<idx.length;m+=3)if(d[idx[m]]===2 && idx[m]>=first && idx[m]<cutEnd)
    (idx[m]<end ? owner.get(idx[m]) : cut(idx[m]))?.faces.push(m);
  // A pad that a survey replaced has no faces left.
  const live=pads.filter(pad=>pad.faces.length),all=live.concat(survey(road,cutEnd)),drop=new Set();
  let moved=0;
  const faces=near=>{
    const list=[],R=near.w+near.len+FAR+2;
    for(let m=0;m<idx.length;m+=3) {
      const a=3*idx[m],code=d[idx[m]];
      if(code!==0 && code!==1 && code<10)continue;
      if(abs(p[a]-near.x)>R+60 || abs(p[a+2]-near.z)>R+60)continue;
      const b=3*idx[m+1],c=3*idx[m+2];
      const x0=min(p[a],p[b],p[c]),x1=max(p[a],p[b],p[c]);
      const z0=min(p[a+2],p[b+2],p[c+2]),z1=max(p[a+2],p[b+2],p[c+2]);
      if(!(x1>near.x-R && x0<near.x+R && z1>near.z-R && z0<near.z+R))continue;
      // Up to two barycentric weights may be -1e-6 at a shared edge.
      // Keep that fringe in the box, with room for roundoff on thin faces.
      const margin=3e-6*max(1,x1-x0,z1-z0);
      list.push({a,b,c,code,x0:x0-margin,x1:x1+margin,z0:z0-margin,z1:z1+margin});
    }
    // Height of the top carriageway face at a point, near the given height.
    return (x,z,y,open)=>{
      let top,walk;
      for(let i=0;i<list.length;i++) {
        const face=list[i];
        if(x<face.x0 || x>face.x1 || z<face.z0 || z>face.z1)continue;
        const {a,b,c,code}=face;
        if(code===1 && !open)continue;
        const bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2],det=bx*cz-bz*cx;
        const q=((x-p[a])*cz-(z-p[a+2])*cx)/det,r=(bx*(z-p[a+2])-bz*(x-p[a]))/det;
        if(!(q>=-1e-6 && r>=-1e-6 && q+r<=1.000001))continue;
        const h=p[a+1]*(1-q-r)+p[b+1]*q+p[c+1]*r;
        if(abs(h-y)>=1)continue;
        if(code===1)walk=true;
        else if(!(top>=h))top=h;
      }
      return walk ? undefined : top;
    };
  };
  const shifted=(pad,t)=>({...pad,x:pad.x+t*pad.s,z:pad.z+t*pad.c,y:pad.y+t*pad.dy});
  // Shortest way back along the street that clears every other zebra and stays on the carriageway.
  function way(pad) {
    const height=pad.height||=faces(pad);
    for(let t=STEP;t<=FAR;t+=STEP) {
      const to=shifted(pad,t);
      if(all.some(q=>{
        if(q===pad || drop.has(q) || !close(to,q))return false;
        const depth=overlap(to,q);
        return abs(to.u*q.u+to.v*q.v)<.97 && depth>-GAP ||
               depth>0 && depth>overlap(pad,q);
      }))continue;
      const on=(u,v)=>height(to.x+u*pad.u+v*pad.s,to.z+u*pad.v+v*pad.c,to.y+v*pad.dy)!=null;
      if([-.85,0,.85].every(u=>on(u*pad.w,-DEPTH) && on(u*pad.w,DEPTH) && on(u*pad.w,pad.len-DEPTH)))return t;
    }
  }
  function move(pad,t) {
    const {height,s,c,dy}=pad,vertices=new Set();
    for(const m of pad.faces)for(let k=0;k<3;k++)vertices.add(idx[m+k]);
    for(const i of vertices) {
      const x=p[3*i],y=p[3*i+1],z=p[3*i+2],from=height(x,z,y),to=height(x+t*s,z+t*c,y+t*dy);
      p[3*i]=x+t*s;
      p[3*i+2]=z+t*c;
      p[3*i+1]=from!=null && to!=null ? y+to-from : y+t*dy;
    }
    Object.assign(pad,{...shifted(pad,t),height:undefined});
    moved++;
  }
  for(let round=0;round<2;round++)for(const a of live)for(const b of all) {
    if(a===b || drop.has(a) || drop.has(b) || !crossing(a,b,HIT))continue;
    const choice=[a,b].filter(q=>q.faces).map(pad=>[way(pad),pad]).filter(([t])=>t).sort((q,r)=>q[0]-r[0] || q[1].w-r[1].w)[0];
    if(choice)move(choice[1],choice[0]);
    // No room on either street: keep the zebra of the wider one.
    else if(round)drop.add(b.faces && b.w<a.w ? b : a);
  }
  // The bars that carry on to a curved kerb may still run across the zebra of the other street. Leave those out.
  const gone=new Set([...drop].flatMap(pad=>pad.faces));
  let trimmed=0;
  for(const a of live)if(a.last>a.wings && !drop.has(a))for(const side of [-1,1]) {
    let wide=0;
    for(let i=a.wings;i<a.last;i++)wide=max(wide,side*((p[3*i]-a.x)*a.u+(p[3*i+2]-a.z)*a.v));
    const w=(wide-a.w)/2,at={...a,w,x:a.x+side*(a.w+w)*a.u,z:a.z+side*(a.w+w)*a.v};
    if(!(w>.1))continue;
    const hit=all.find(b=>b!==a && !drop.has(b) && crossing(at,b,0) && meets(a,at,b));
    if(!hit)continue;
    for(const m of a.faces)if([0,1,2].every(k=>side*((p[3*idx[m+k]]-a.x)*a.u+(p[3*idx[m+k]+2]-a.z)*a.v)>a.w-.6) &&
        (idx[m]>=a.wings && idx[m]<a.last || idx[m]>=end))gone.add(m);
    trimmed++;
  }
  // Under the pavement the bars are hidden and disturb nobody.
  function meets(a,at,b) {
    const height=a.height||=faces(a);
    let n=0;
    for(let s=-at.w+.2;s<at.w;s+=.4)for(let v=-1.6;v<=1.6;v+=.4) {
      const x=at.x+s*a.u+v*a.s,z=at.z+s*a.v+v*a.c,X=x-b.x,Z=z-b.z;
      if(abs(X*b.u+Z*b.v)<b.w && abs(X*b.v-Z*b.u)<DEPTH && height(x,z,a.y+v*a.dy,true)!=null)n++;
    }
    return n>1;
  }
  if(gone.size) {
    const rest=new idx.constructor(idx.length-3*gone.size);
    let n=0;
    for(let m=0;m<idx.length;m+=3)if(!gone.has(m)) {
      rest[n++]=idx[m];
      rest[n++]=idx[m+1];
      rest[n++]=idx[m+2];
    }
    road.idx=rest;
  }
  return {moved,trimmed,dropped:drop.size};
}
