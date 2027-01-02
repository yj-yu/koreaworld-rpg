import { heightAt as colliderHeight } from '../../../src/streamer.js';

// Keep the original track and platform data intact. A long ground-level
// platform is a single, inferred level in railways.js, based on the first
// nearby rail. A real walkway or lane can run inside its retaining walls.
// Cut the occupied passage from that structure only, in the PC mesh.
// Presentation allowances in metres for the outer body, standing camera
// and vehicle envelope. These are not surveyed clearances or colliders.
const body=.46,walk=3.45,drive=4.65;
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function hull(points) {
  const side=()=>{
    const h=[];
    for(const p of points) {
      while(h.length>1 && cross(h.at(-2),h.at(-1),p)<=0) h.pop();
      h.push(p);
    }
    return h.slice(0,-1);
  };
  points.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
  const first=side();
  points.reverse();
  return first.concat(side());
}
function near(area,x0,x1,z0,z1) {
  return area.x0<=x1 && area.x1>=x0 && area.z0<=z1 && area.z1>=z0;
}
function intersects(poly,points) {
  let a=poly.at(-1);
  for(const b of poly) {
    if(points.every(c=>cross(a,b,c)<0)) return false;
    a=b;
  }
  return true;
}
function sweep(p,idx,i) {
  const points=[];
  for(let j=0;j<3;j++) {
    const n=3*idx[i+j],u=p[n],v=p[n+2];
    for(const dx of [-body,body]) for(const dz of [-body,body]) points.push([u+dx,v+dz]);
  }
  const poly=hull(points),planes=[];
  let a=poly.at(-1);
  for(const b of poly) {
    const x=b[1]-a[1],z=a[0]-b[0];
    planes.push([-x,0,-z,x*a[0]+z*a[1]]);
    a=b;
  }
  return {poly,planes};
}
function roadCuts(banks,slabs) {
  // Each triangle comes from ChunkCollider.hasRoad, never the estimated
  // width of a map line. Ignore painted stripes and vertical kerb faces.
  for(const mesh of banks) {
    const {idx,pos:p,norm,detail}=mesh;
    for(let i=0;i<idx.length;i+=3) {
      const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2],kind=detail?.[idx[i]]??0;
      if(kind>=3 && kind<=5 || norm[a+1]+norm[b+1]+norm[c+1]<=1.35) continue;
      if(kind<0) {
        // ChunkCollider also accepts broad ground-level ancillary faces
        // such as a sloping station approach. Exclude walls and parapets.
        const length=(u,v)=>(p[u]-p[v])**2+(p[u+2]-p[v+2])**2;
        if(Math.min(length(a,b),length(b,c),length(c,a))<=.15 ||
           Math.max(p[a+1],p[b+1],p[c+1])>=colliderHeight((p[a]+p[b]+p[c])/3,(p[a+2]+p[b+2]+p[c+2])/3)+.95) continue;
      }
      const x0=Math.min(p[a],p[b],p[c])-body,x1=Math.max(p[a],p[b],p[c])+body;
      const z0=Math.min(p[a+2],p[b+2],p[c+2])-body,z1=Math.max(p[a+2],p[b+2],p[c+2])+body;
      // Cut the complete shared face before either kilometre is cropped.
      const lo=Math.min(p[a+1],p[b+1],p[c+1])-.2;
      const hi=Math.max(p[a+1],p[b+1],p[c+1])+(kind!==0 && kind<=2?walk:drive);
      let cut;
      for(const slab of slabs) {
        if(!near(slab,x0,x1,z0,z1) || lo>slab.y+4.7) continue;
        cut??=sweep(p,idx,i);
        if(!intersects(slab.hull,cut.poly) || !intersects(cut.poly,slab.hull)) continue;
        // For an underpass leave the original upper slab and wall. A
        // conflicting low platform also owns its fascia and screen above.
        const ceiling=hi<slab.y-.15?hi:Math.max(hi,slab.y+2.05);
        const planes=[[0,1,0,-lo],[0,-1,0,ceiling],...cut.planes];
        slab.cuts.push({x0,x1,z0,z1,lo,hi:ceiling,planes});
      }
    }
  }
}

function split(poly,[x,y,z,d],outside) {
  const inside=[],rest=[];
  const side=p=>p[0]*x+p[1]*y+p[2]*z+d;
  let a=poly.at(-1),s=side(a),away=false;
  for(const b of poly) {
    const t=side(b);
    if((s<0 && t>0) || (s>0 && t<0)) {
      const r=s/(s-t),p=a.map((v,j)=>v+(b[j]-v)*r);
      inside.push(p);
      if(outside) rest.push(p);
    }
    if(t>=0) inside.push(b);
    else away=true;
    if(outside && t<=0) rest.push(b);
    a=b;s=t;
  }
  if(away && rest.length>2) outside.push(rest);
  return inside;
}
function intersect(poly,planes,outside) {
  for(const plane of planes) {
    poly=split(poly,plane,outside);
    if(poly.length<3) return false;
  }
  return true;
}
function difference(polys,planes) {
  const result=[];
  for(const poly of polys) {
    if(intersect(poly,planes)) intersect(poly,planes,result);
    else result.push(poly);
  }
  return result;
}

export function platformPassages(rows,ox,oz,banks,stats) {
  if(!rows?.length) return;
  const slabs=[];
  for(const row of rows) {
    if(row.elev || !near(row,ox,ox+1000,oz,oz+1000)) continue;
    const ring=[];
    for(let i=0;i<row.f.length;i+=2) ring.push([row.f[i],row.f[i+1]]);
    slabs.push({...row,hull:hull(ring),cuts:[]});
  }
  if(!slabs.length) return;
  // Use identical world coordinates and plane ordering in both owners.
  roadCuts(banks,slabs);
  const active=slabs.filter(s=>s.cuts.length);
  stats.passagePlatforms=active.length;
  stats.passageCuts=active.reduce((a,s)=>a+s.cuts.length,0);
  stats.passageFaces=0;
  if(!active.length) return;
  return (i,x0,x1,z0,z1,a,b,c,triangle)=>{
    for(const s of active) {
      if(i<s.start || i>=s.end) continue;
      let polys;
      x0+=ox;x1+=ox;z0+=oz;z1+=oz;
      const lo=Math.min(a,b,c),hi=Math.max(a,b,c);
      for(const cut of s.cuts) {
        if(hi<cut.lo || lo>cut.hi || !near(cut,x0,x1,z0,z1)) continue;
        if(!polys) {
          const q=triangle();
          for(const v of q) {v[0]+=ox;v[2]+=oz;}
          polys=[q];
        }
        polys=difference(polys,cut.planes);
        if(!polys.length) break;
      }
      if(polys) {
        stats.passageFaces++;
        for(const poly of polys) for(let j=0;j<poly.length;j++) {
          const v=poly[j].slice();v[0]-=ox;v[2]-=oz;poly[j]=v;
        }
      }
      return polys;
    }
  };
}

