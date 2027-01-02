// The worker closes only the kerb facing traffic. The other rim and
// ribbon ends are open, even where a pavement meets lower paving. Close
// exposed dry edges downwards only. This is an estimated section profile,
// never an extension of the original footprint or a new walking surface.
import { decodeSurfaceTile,sampleTri } from '../../../src/streamer.js';
import { decodeChunk } from '../../../src/chunk-decode.js';
import { gridIndex,segD } from '../../../src/street-props.js';
import { CURB,ROAD_Y,WORKER_TABLES } from '../../../src/worker-tables.js';

const surfaces=new WeakMap();
function grids(job) {
  return [job.demBuf,...job.extraDemBufs??[]].filter(Boolean).map(b=>{
    if(!surfaces.has(b)) surfaces.set(b,decodeSurfaceTile(b));
    return surfaces.get(b);
  });
}
function gap(tiles,x,y,z) {
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  for(const g of tiles) if(g.tx===tx && g.tz===tz) {
    const {x0,z0,cell,n,heights,cover}=g;
    if(cover[Math.round((x-x0)/cell)+Math.round((z-z0)/cell)*n]===3) return NaN;
    return y-sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
  }
  return NaN;
}

// A minor trail normally fades into the bank. Close just the crossing
// where the endpoint of an ordinary marked approach lands on its axis.
// The endpoint and its entire width must fit, with no bridge, tunnel,
// layer or continuation flags. All neighbour buffers belong to this job.
function pathContact(job,ways) {
  const paths=[];
  for(const r of ways) if(r.c===7 && !r.f && !r.ys && !r.bridge && Math.abs(r.w-2.6)<.001) {
    for(let i=1;i<r.pts.length;i++) {
      const [x,z]=r.pts[i-1],[u,v]=r.pts[i],len=Math.hypot(u-x,v-z);
      if(len<5) continue;
      paths.push({x,z,u,v,len,a:(u-x)/len,b:(v-z)/len,half:r.w*.5});
    }
  }
  if(!paths.length) return;
  const at=gridIndex(paths,p=>[Math.min(p.x,p.u)-.25,Math.min(p.z,p.v)-.25,
    Math.max(p.x,p.u)+.25,Math.max(p.z,p.v)+.25]);
  const join=[];
  function end(x,z,u,v,r) {
    const dx=u-x,dz=v-z,n=Math.hypot(dx,dz);
    if(n<=.01) return;
    for(const p of at(x,z)) {
      if(segD(x,z,p.x,p.z,p.u,p.v)>.25 || Math.abs(dx*p.a+dz*p.b)>.1*n) continue;
      const t=(x-p.x)*p.a+(z-p.z)*p.b;
      if(Math.min(t,p.len-t)<r.w*.5) continue;
      join.push({...p,t,reach:r.w*.5+WORKER_TABLES[17][5][r.c]});
    }
  }
  const street=r=>r.c>=1 && r.c<=4 && r.w>=5 && !r.flags && !r.f && !r.ys && !r.bridge;
  for(const r of ways) if(street(r) && r.pts?.length>=2) {
    const a=r.pts[0],b=r.pts[1],c=r.pts.at(-1),d=r.pts.at(-2);
    end(a[0],a[1],b[0],b[1],r);
    end(c[0],c[1],d[0],d[1],r);
  }
  for(const bytes of job.nbBufs??[]) for(const r of decodeChunk(bytes,true).roads) {
    if(!street(r)) continue;
    const q=r.pts,n=q.length;
    if(n<4) continue;
    end(q[0],q[1],q[2],q[3],r);
    end(q[n-2],q[n-1],q[n-4],q[n-3],r);
  }
  if(!join.length) return;
  // Require the actual fitted boundary at both ends of this panel.
  // A nearby parallel footway cannot donate its edge.
  return (x,z,u,v)=>join.some(p=>{
    const d1=(x-p.x)*p.b-(z-p.z)*p.a,d2=(u-p.x)*p.b-(v-p.z)*p.a;
    if(d1*d2<0 || Math.abs(Math.abs(d1)-p.half)>.06 || Math.abs(Math.abs(d2)-p.half)>.06) return false;
    return Math.abs(((x+u)*.5-p.x)*p.a+((z+v)*.5-p.z)*p.b-p.t)<=p.reach;
  });
}

// Keep asphalt shoulders and feathered path borders intact. Finish the
// ends of marked roads and the outside and ends of raised pavement.
// Count each topological edge once. Source ribbon diagonals and internal
// cross rows have two incident triangles. Kerbs, paint, ramps, bridge
// decks, packed projected markings and unseen collision faces are not tops.
function boundary({idx,detail:d,uv,col,norm,pos:p},touch) {
  const edges=new Map(),n=d.length;
  const row=i=>{
    if(norm[3*i+1]<.99 || uv[2*i]>99 || uv[2*i]<-8) return false;
    if(d[i]>=10) {
      const code=Math.floor(-4*col[3*i]);
      return !(d[i]&8) && !(code>=256 && code<512);
    }
    return d[i]===1 || (touch && Math.abs(d[i]-.052)<.00001);
  };
  function edge(a,b,c) {
    if(d[a]<1) {
      if(uv[2*a]!==uv[2*b] || Math.abs(Math.abs(uv[2*a])-.26)>.001 ||
         !touch(p[3*a],p[3*a+2],p[3*b],p[3*b+2])) return;
    } else if(uv[2*a+1]!==uv[2*b+1]) {
      if(d[a]!==1) return;
      // sidewalk-corners.js narrows the outer edge around buildings.
      // The inner vertex has u=0 and is on one of the two exact rows.
      if(uv[2*a]!==uv[2*b]) {
        if(!(uv[2*a]>0 && uv[2*b]>0 && uv[2*c]===0)) return;
        const i=uv[2*a+1]===uv[2*c+1] ? a : uv[2*b+1]===uv[2*c+1] ? b : -1;
        if(i<0 || Math.abs(Math.hypot(p[3*i]-p[3*c],p[3*i+2]-p[3*c+2])-uv[2*i])>.06) return;
      }
    }
    const key=a<b ? a*n+b : b*n+a;
    if(edges.has(key)) edges.delete(key);
    else edges.set(key,[a,b,c]);
  }
  for(let j=0;j<idx.length;j+=3) {
    const a=idx[j],b=idx[j+1],c=idx[j+2];
    if(row(a)&&row(b)&&row(c)) {edge(a,b,c);edge(b,c,a);edge(c,a,b);}
  }
  return edges;
}

// A linear top can cross the DEM's grid lines and either of its two
// diagonals. Enclose the lowest point with one vertical quad and leave
// the two original top vertices byte-identical.
function depth(tiles,x,y,z,dx,dy,dz,d0,d1) {
  const cell=tiles[0].cell;
  let h=Math.max(d0,d1,gap(tiles,x+dx*.5,y+dy*.5,z+dz*.5));
  function crossings(a,b) {
    const high=Math.max(a,a+b);
    for(let s=(Math.floor(Math.min(a,a+b)/cell)+1)*cell;s<high;s+=cell) {
      const t=(s-a)/b;
      h=Math.max(h,gap(tiles,x+t*dx,y+t*dy,z+t*dz));
    }
  }
  crossings(x,dx);crossings(z,dz);crossings(x+z,dx+dz);crossings(x-z,dx-dz);
  return h+.006;
}

export function roadEdges(job,chunk,stats) {
  if(job.lod!=='near' || !job.demBuf || !chunk.road?.detail || !chunk.roadSegs?.length) return;
  const {pos:p,detail:d,uv}=chunk.road;
  const tiles=grids(job),levels=new Map();
  function height(i) {
    let h=levels.get(i);
    if(h===undefined) {
      h=gap(tiles,p[i*3],p[i*3+1],p[i*3+2]);
      levels.set(i,h);
    }
    return h;
  }
  const spans=[],ends=new Map(),posts=[];
  for(const [a,b,c] of boundary(chunk.road,pathContact(job,chunk.roadSegs)).values()) {
    const h=height(a),g=height(b);
    // Accept only the worker's ground offsets, with a small allowance for
    // quantised world coordinates. The raised walk has its own inner kerb.
    if(!(Math.min(h,g)>ROAD_Y[8]-.025 && Math.max(h,g)<ROAD_Y[0]+.16)) continue;
    const walk=d[a]===1;
    if(d[a]<1 && Math.max(Math.abs(h-ROAD_Y[7]),Math.abs(g-ROAD_Y[7]))>.026) continue;
    if(walk && Math.min(h,g)>.16 && uv[2*a]===0 && uv[2*b]===0) continue;
    if(walk && Math.max(h,g)<.16 && uv[2*a+1]!==uv[2*b+1]) continue;
    const x=p[3*a],y=p[3*a+1],z=p[3*a+2];
    const dx=p[3*b]-x,dy=p[3*b+1]-y,dz=p[3*b+2]-z,len=Math.hypot(dx,dz);
    if(!(len>.04 && len<=20 && Math.abs(dy)<.7*len)) continue;
    const section=depth(tiles,x,y,z,dx,dy,dz,h,g);
    if(!(section<.48)) continue;
    const side=dz*(p[3*c]-x)-dx*(p[3*c+2]-z);
    if(Math.abs(side)<.00001) continue;
    const nx=dz*(side>0?-1:1)/len,nz=-dx*(side>0?-1:1)/len;
    const u=uv[2*a+1]*(walk?1:5),v=uv[2*b+1]*(walk?1:5);
    function post(i,arc) {
      // Share the pair along a smooth run. Split at a corner so the
      // original sharp edge and the cut stone joint both survive.
      const prev=u!==v?ends.get(i):undefined;
      if(prev!==undefined) {
        const r=posts[prev];
        if(r.nx*nx+r.nz*nz>.96) {r.h=Math.max(r.h,section);return prev;}
      }
      const id=posts.length;
      if(u!==v) ends.set(i,id);
      posts.push({i,arc,nx,nz,h:section,walk});
      return id;
    }
    spans.push([post(a,u),post(b,u===v?u+len:v),side>0]);
  }
  if(!spans.length) return;
  if(stats) Object.assign(stats,{spans:spans.length,vertices:posts.length*2});
  return (part,local)=>{
    const out={...part},n=part.detail.length,m=part.idx.length;
    for(const [k,size] of [['pos',3],['norm',3],['uv',2],['col',3],['detail',1],['idx',0]]) {
      const base=k==='pos'?local:part[k];
      out[k]=size ? new Float32Array(base.length+2*size*posts.length) :
        new Uint32Array(m+6*spans.length);
      out[k].set(base);
    }
    for(let j=0;j<posts.length;j++) {
      const {i,nx,nz,h,walk,arc}=posts[j];
      for(let q=0;q<2;q++) {
        const k=n+2*j+q;
        out.pos[3*k]=local[3*i];
        out.pos[3*k+1]=local[3*i+1]-h*q;
        out.pos[3*k+2]=local[3*i+2];
        out.norm[3*k]=nx;out.norm[3*k+2]=nz;
        out.uv[2*k]=q;
        out.uv[2*k+1]=arc;
        out.detail[k]=-1;
        for(let l=0;l<3;l++) out.col[3*k+l]=walk ? CURB[l]*(.76+.1*Math.abs(nx)) :
          d[i]<1 ? chunk.road.col[3*i+l] : .115+.004*l;
      }
    }
    for(let j=0;j<spans.length;j++) {
      const [left,right,reverse]=spans[j];
      const a=n+2*left,b=n+2*right,k=m+6*j;
      out.idx[k]=out.idx[k+3]=a;
      out.idx[k+1]=reverse?b+1:b;out.idx[k+2]=reverse?b:b+1;
      out.idx[k+4]=reverse?a+1:b+1;out.idx[k+5]=reverse?b+1:a+1;
    }
    return out;
  };
}
