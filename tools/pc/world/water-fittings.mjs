// Presentation-only. The same regional wood and iron as the promenade
// boards and bench brackets. Material sizes and spacing here are estimates.
import { make } from '../../../public/props/promenades.js';
import { isBldg,pip,run } from '../../../src/street-props.js';

function materials() {
  const row={x:0,z:0,tx:1,tz:0,nx:0,nz:1};
  const samples=new Map([['0,0',[{...row,k:'deck',width:2.6,step:.2,board:0},{...row,k:'bench'}]]]);
  const parts=make({isBldg,pip,run}).place({tx:0,tz:0,bAt:()=>[],rd:()=>false,H:()=>0,samples});
  if(parts.length!==5 || parts[0].rise!==0 || parts.at(-1).s[1]!==.42)
    throw Error('Changed promenade finish');
  return {wood:parts[0].col,iron:parts.at(-1).col};
}
let colours;
function normal(a,b,c) {
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  const r=[y*w-z*v,z*u-x*w,x*v-y*u],n=Math.hypot(...r);
  if(!(n>1e-8)) throw Error('Collapsed walk fitting');
  return r.map(f=>f/n);
}

// Retain the worker's exact surface, UVs, normals and triangulation.
// Only the selected indices receive separate material vertices. Add the
// edge in local metres, after subtracting the distant tile origin.
export function finishWalk(part,local,tops,profile,stats) {
  const {wood,iron}=colours??=materials();
  const {idx,detail,uv}=part,base=detail.length;
  const add={pos:[],norm:[],uv:[],col:[],detail:[],idx:[]};
  const faces=Uint32Array.from(idx),copies=new Map(),edges=new Set();
  let straps=0,sideLength=0;
  const vertex=(p,n,c,t,u,v)=>{
    const j=base+add.detail.length;
    add.pos.push(...p);add.norm.push(...n);add.col.push(...c);
    add.detail.push(t);add.uv.push(u,v);
    return j;
  };
  const copy=i=>{
    if(!copies.has(i)) copies.set(i,vertex(local.subarray(3*i,3*i+3),part.norm.subarray(3*i,3*i+3),
      wood,-16,uv[2*i],uv[2*i+1]));
    return copies.get(i);
  };
  const quad=(a,b,c,d,tag,tint,expected,st)=>{
    let n=normal(a,b,c);
    const reverse=n[0]*expected[0]+n[1]*expected[1]+n[2]*expected[2]<0;
    if(reverse) n=n.map(x=>-x);
    const points=[a,b,c,d],ids=[];
    for(let j=0;j<4;j++)
      ids.push(vertex(points[j],n,tint,tag,st[j][0]*.2,st[j][1]*.2));
    const [i,j,k,l]=ids;
    if(reverse) add.idx.push(i,k,j,i,l,k);
    else add.idx.push(i,j,k,i,k,l);
  };
  const edge=(a,b,c)=>{
    if(Math.abs(Math.abs(uv[2*a])-.26)>.0003 || Math.abs(uv[2*b]-uv[2*a])>.0003) return;
    if(uv[2*a+1]>uv[2*b+1]) [a,b]=[b,a];
    const s=5*uv[2*a+1],t=5*uv[2*b+1];
    if(t-s<.02) return;
    const x=local[3*a],y=local[3*a+1],z=local[3*a+2];
    const dx=local[3*b]-x,dy=local[3*b+1]-y,dz=local[3*b+2]-z;
    const len=Math.hypot(dx,dz);
    if(len<.02 || Math.abs(dy)>.45*len) return;
    const id=[x,y,z,local[3*b],local[3*b+1],local[3*b+2]].join(',');
    if(edges.has(id)) return;
    const knots=profile(a,b);
    if(!knots) return;
    edges.add(id);
    sideLength+=len;
    const sign=(local[3*c]-x)*dz-(local[3*c+2]-z)*dx>0?-1:1;
    const nx=sign*dz/len,nz=-sign*dx/len,out=[nx,0,nz],along=[dx,0,dz];
    const point=(k,h=0,d=0)=>[x+k*dx+nx*d,y+k*dy-h,z+k*dz+nz*d];
    // The lower edge actually reaches the water. No foundation, piers
    // or end wall across the flow, and no lip above the physical walk.
    let bottom=Infinity;
    for(let i=1;i<knots.length;i++) {
      const [u,H]=knots[i-1],[v,G]=knots[i];
      const l=s+(t-s)*u,r=s+(t-s)*v,h=H+.005,g=G+.005;
      bottom=Math.min(bottom,h,g);
      quad(point(u),point(v),point(v,g),point(u,h),-17,wood,out,[[0,l],[0,r],[g,r],[h,l]]);
    }
    bottom-=.008;
    // One shallow U-shaped iron strap at each 2.5 m station, phase locked
    // to the existing longitudinal coordinate. Keep joint ends clear.
    const end=.075/len;
    for(let m=Math.ceil(s/2.5);m*2.5<t;m++) {
      const k=(m*2.5-s)/(t-s);
      if(k<=end || k>=1-end) continue;
      if(bottom<.032) continue;
      const a=k-end,b=k+end,w=.018;
      const A=point(a,.004),B=point(b,.004),C=point(b,bottom),D=point(a,bottom);
      const E=point(a,.004,w),F=point(b,.004,w),G=point(b,bottom,w),H=point(a,bottom,w);
      const face=(p,q,r,s,n,u,v)=>quad(p,q,r,s,-18,iron,n,[[0,0],[u,0],[u,v],[0,v]]);
      face(E,F,G,H,out,.15,bottom-.004);
      face(A,B,F,E,[0,1,0],.15,w);
      face(D,H,G,C,[0,-1,0],w,.15);
      face(B,C,G,F,along,bottom-.004,w);
      face(A,E,H,D,along.map(x=>-x),w,bottom-.004);
      straps++;
    }
  };
  for(const i of tops) {
    for(let j=0;j<3;j++) {
      faces[i+j]=copy(idx[i+j]);
      edge(idx[i+j],idx[i+(j+1)%3],idx[i+(j+2)%3]);
    }
  }
  const extend=(start,extra,Type=Float32Array)=>{
    const a=new Type(start.length+extra.length);
    a.set(start);a.set(extra,start.length);
    return a;
  };
  const picture={...part,pos:extend(local,add.pos),idx:extend(faces,add.idx,Uint32Array)};
  for(const key of ['norm','uv','col','detail']) picture[key]=extend(part[key],add[key]);
  if(stats) Object.assign(stats,{tops:tops.length,edges:edges.size,sideLength,straps,
    vertices:add.detail.length,triangles:add.idx.length/3});
  return picture;
}
