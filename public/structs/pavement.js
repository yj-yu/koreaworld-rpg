import patches from './bank-heights.js';
import {lowerPaths} from './bank-paths.js';
import {bare,kerbOf,withKerb} from '../traffic-ext/road-marks/kerb-code.js';

// Store the signed difference between the rendered and collision
// surfaces. Interpolate before taking the higher of the two. A lift on
// the low bank should stop where the simulation terrain rises above it.
function bankSurface(road,ranges,tiles,base,flip,kerbBands) {
  let wet;
  for(const t of tiles) {
    const key=t.tx*65536+t.tz,patch=patches[key];
    if(!patch || t.n!==105 || t.cell!==10)continue;
    const [rise,centres]=patch;
    const offset=new Float32Array(t.heights.length),middle=new Map();
    const axis=new Int8Array(offset.length);
    // Delta indices are in terrain vertex order, including the halo.
    // Only four cells touch a changed vertex. Cache the original diagonal
    // for these cells too, so zero means the whole cell is unchanged.
    const mark=i=>{ if(!axis[i])axis[i]=flip(t.heights,t.cover,i,105)?1:-1; };
    let q=0;
    for(let j=0;j<rise.length;j++) {
      const d=rise[j];
      q+=abs(d);
      offset[q]=d>0?.25:rise[++j]*.01;
      mark(q);mark(q-1);mark(q-105);mark(q-106);
    }
    q=0;
    for(let j=0;j<centres.length;j+=2) {
      q+=centres[j];
      middle.set(q,centres[j+1]*.01);
      mark(q);
    }
    (wet ||= new Map()).set(key,{t,offset,middle,axis});
  }
  if(!wet)return;
  function gap(x,z) {
    const b=wet.get(floor(x/1000)*65536+floor(z/1000));
    if(!b)return 0;
    const {t,offset:h,middle,axis}=b;
    const X=(x-t.x0)/10,Z=(z-t.z0)/10,i=floor(X),j=floor(Z),q=j*105+i,u=X-i,v=Z-j;
    if(!axis[q])return 0;
    if(t.fine?.has(floor(x/50)*2048+floor(z/50))){
      // The fine surface already replaces the dry bank. The elevated
      // lake at Guam Park retains its independent 10m water datum.
      if(x>=-11100&&x<=-10990&&z>=-140&&z<=-50)return 10-base(x,z);
      return 0;
    }
    const a=h[q],c=h[q+105],d=h[q+106],e=h[q+1],peak=middle.get(q);
    const y=axis[q]>0
      ? (u>v?a+(e-a)*u+(d-e)*v:a+(d-c)*u+(c-a)*v)
      : (u+v<=1?a+(e-a)*u+(c-a)*v:d+(c-d)*(1-u)+(e-d)*(1-v));
    // The centre weight tapers to zero on all four edges.
    return peak ? y+peak*2*min(u,v,1-u,1-v) : y;
  }
  const {pos:p,bs}=road,side=new Int8Array(road.detail.length);
  let radius=bs[3]**2;
  const lift=(k,y)=>{
    p[k+1]+=y;
    radius=max(radius,(p[k]-bs[0])**2+(p[k+1]-bs[1])**2+(p[k+2]-bs[2])**2);
  };
  for(let i=0;i<ranges.length;i+=3)for(let k=3*ranges[i];k<3*ranges[i+1];k+=3) {
    const y=gap(p[k],p[k+2]);
    side[k/3]=y>.02?1:y<-.02?-1:0;
    if(!(y>0))continue;
    lift(k,y);
    // Both straight and curved walks emit their paired kerb bands
    // directly after the paving. Move the profile with the inner edge
    // (u=0), never the outside of the walk or a separate bridge deck.
    const v=k/3;
    if(ranges[i+2]<=.15 || road.detail[v]!==1 || road.uv[2*v]!==0)continue;
    const end=ranges[i+1],n=end-ranges[i],last=end+n*kerbBands;
    if(n%2 || last>(ranges[i+3]??road.detail.length))continue;
    for(let row=end+((v-ranges[i])&~1);row<last;row+=n) {
      if(road.detail[row]!==-1 || road.detail[row+1]!==-1)break;
      lift(3*row,y);
      lift(3*row+3,y);
    }
  }
  bs[3]=Math.sqrt(radius);
  return {raw:base,side,gap,sample:(x,z)=>base(x,z)+max(0,gap(x,z)),
    split:(t,q)=>wet.get(t.tx*65536+t.tz)?.middle.has(q)};
}

// Plain alleys have one pair of vertices across the road. Use the
// longitudinal grade through the row centres, even on banked terrain.
// A normal from a face derivative switched the anti-slip finish at the
// diagonal of a quad when just one wheel track climbed a slope.
// The same normals light both halves. No new attributes or height reads.
export function alleyNormals({pos:p, norm:n, uv, detail}, ranges) {
  for (let k=0; k<ranges.length; k+=3) {
    const first=ranges[k], end=ranges[k+1];
    if (detail[first]!==0 || end-first<4 || (end-first)%2) continue;
    // Skip wider strips, junction fans and paths with their own paint.
    if (uv[2*first]<=0 || uv[2*first]!==-uv[2*first+2] || uv[2*first+1]!==uv[2*first+3]) continue;
    for (let i=first; i<end; i+=2) {
      const a=3*max(first,i-2), b=3*min(end-2,i+2);
      const dx=(p[b]-p[a])+(p[b+3]-p[a+3]);
      const dy=(p[b+1]-p[a+1])+(p[b+4]-p[a+4]);
      const dz=(p[b+2]-p[a+2])+(p[b+5]-p[a+5]);
      const run2=dx*dx+dz*dz;
      if (run2<.04 || !dy) continue;
      const s=1/Math.sqrt(run2*(run2+dy*dy)), j=3*i;
      n[j]=n[j+3]=-dx*dy*s;
      n[j+1]=n[j+4]=run2*s;
      n[j+2]=n[j+5]=-dz*dy*s;
    }
  }
}

// The terrain and the road are separate piecewise linear meshes. When a
// ground triangle spans a crest or a dip, match the relevant grid edges.
// Keep original vertex indices for sidewalks, road paint and deck sampling.
const {min,max,abs,floor,fround}=Math;
const axes=[[1,0],[0,1],[1,1],[1,-1]];

export function fitPavement(road,ranges,cell,ht,tiles=[],flip,kerbBands=0,pathY) {
  if (!cell || !ranges.length) return;
  const {pos,idx,detail,col,uv,bs}=road, base=detail.length;
  alleyNormals(road,ranges);
  // Keep the original lane and shoulder vertices for junction fittings.
  // Cut only faces that need it, at the actual terrain resolution.
  const coarse=cell, fine=tiles.filter(t=>t.fine);
  const detailed=(x,z)=>fine.some(t=>t.fine.has(floor(x/50)*2048+floor(z/50)));
  let bank=bankSurface(road,ranges,tiles,ht,flip,kerbBands);
  if(bank)ht=bank.sample;
  // Paths on the lowered river bank are fitted to the drawn ground.
  const paths=lowerPaths(road,ranges,pathY,tiles.low,flip,ht,bank?.gap,detailed),stored={ht,tiles,bank};
  const shore=!!bank || tiles.some(t=>t.cover.includes(3)),planes=shore ? 4 : 3;
  const tail=[],newIdx=[],shared=new Map(),slices=[];
  // A strip row contains at most five vertices. One bit per forward
  // neighbour caches shared edges whose endpoint heights were sufficient.
  const offset=ranges[0], clear=new Uint8Array(ranges.at(-2)-offset);
  function diagonal(poly) {
    if (!shore) return 2;
    let x=0,z=0;
    for(const p of poly){x+=p.x;z+=p.z;}
    x/=poly.length;z/=poly.length;
    if(cell===1 && detailed(x,z))return 2;
    for(const t of tiles){
      const i=floor((x-t.x0)/coarse),j=floor((z-t.z0)/coarse);
      if(i>=t.halo && j>=t.halo && i<t.n-1-t.halo && j<t.n-1-t.halo) {
        const q=j*t.n+i;
        if(bank?.split(t,q))return -1;
        return flip(t.heights,t.cover,q,t.n) ? 3 : 2;
      }
    }
    return -1;
  }
  let first=0,cursor=0,dy=0,limit=0;

  // Along an edge the maximum height error is at a terrain break.
  // Preserve small deviations on both sides of an unsplit shared edge.
  function breaks(i,j) {
    const key=min(i,j)-offset, stride=abs(i-j),bit=stride<8 ? 1<<stride : 0;
    if (clear[key]&bit) return false;
    if (bank && bank.side[i]*bank.side[j]<0) return true;
    const a=i*3,b=j*3,x=pos[a],z=pos[a+2],y=pos[a+1],dx=pos[b]-x,dz=pos[b+2]-z,d=pos[b+1]-y;
    for (let k=0;k<planes;k++) {
      const p=k===0 ? x : k===1 ? z : k===2 ? x+z : x-z;
      const l=k===0 ? dx : k===1 ? dz : k===2 ? dx+dz : dx-dz,q=p+l;
      for (let s=(floor(min(p,q)/cell)+1)*cell;s<max(p,q);s+=cell) {
        const t=(s-p)/l,h=ht(x+t*dx,z+t*dz)+dy-(y+t*d);
        if (h>limit || h<-(cell === 1 ? .02 : .12)) return true;
      }
    }
    clear[key]|=bit;
    return false;
  }
  function corner(i,j,k) {
    const a=3*i,b=3*j,c=3*k,x=pos[a],z=pos[a+2],bx=pos[b],bz=pos[b+2],cx=pos[c],cz=pos[c+2];
    const x0=cell*(floor(min(x,bx,cx)/cell)+1),x1=max(x,bx,cx);
    if (x0>=x1) return false;
    const z0=cell*(floor(min(z,bz,cz)/cell)+1),z1=max(z,bz,cz);
    for (let u=x0;u<x1;u+=cell) for (let v=z0;v<z1;v+=cell) {
      const det=(bx-x)*(cz-z)-(cx-x)*(bz-z);
      const p=((u-x)*(cz-z)-(v-z)*(cx-x))/det, q=((v-z)*(bx-x)-(u-x)*(bz-z))/det;
      if (!(p>0 && q>0 && p+q<1)) continue;
      const h=ht(u,v)+dy-(pos[a+1]*(1-p-q)+pos[b+1]*p+pos[c+1]*q);
      if (h>limit || h<-(cell === 1 ? .02 : .12)) return true;
    }
    return false;
  }
  const point=i=>({x:pos[3*i],z:pos[3*i+2],y:pos[3*i+1],id:i,a:i,b:i,t:0});
  function elevation(x,z,old) {
    let ground=ht(x,z);
    // Adjacent tiles carve stream beds from different bank samples.
    // At a shared cut, clear both one-sided limits of the rendered DEM.
    if (shore && tiles.length>1) {
      const X=fround(x),Z=fround(z);
      const west=X%1000===0,north=Z%1000===0;
      if (west) ground=max(ground,ht(X-1e-6,Z),ht(X,Z));
      if (north) ground=max(ground,ht(X,Z-1e-6),ht(X,Z));
      if (west && north) ground=max(ground,ht(X-1e-6,Z-1e-6));
    }
    const h=ground+dy;
    // Preserve the grade of the original strip. A hard switch back to h
    // creates a step where adjacent edges just cross the clearance limit.
    return min(h+(cell === 1 ? .02 : .12),max(h-limit,old));
  }
  function cut(a,b,t) {
    const x=a.x+t*(b.x-a.x),z=a.z+t*(b.z-a.z);
    const lo=min(a.a,b.a),hi=max(a.b,b.b);
    const boundary=(a.b===lo || a.b===hi) && (b.a===lo || b.a===hi) &&
      (a.a===lo || a.a===hi) && (b.b===lo || b.b===hi) && lo>=0;

    if (boundary) {
      const key=lo*base+hi;
      let list=shared.get(key);
      if (list) {
        for (const v of list) if (abs(v.x-x)+abs(v.z-z)<1e-5) return v;
      } else shared.set(key,list=[]);
      const ax=3*lo,bx=3*hi,dx=pos[bx]-pos[ax],dz=pos[bx+2]-pos[ax+2];
      const u=abs(dx)>abs(dz) ? (x-pos[ax])/dx : (z-pos[ax+2])/dz;
      const orig=pos[ax+1]+(pos[bx+1]-pos[ax+1])*u;
      const v={x,z,y:elevation(x,z,orig),id:base+tail.length,a:lo,b:hi,t:u};
      // A stream cell can add 25 cm to dry ground before the grade
      // allowance. Cap only existing cuts on the outside of a raised
      // walk. Keep the inner kerb, the design grade used by later cuts
      // and shared tile borders unchanged. Preserve 12 cm of clearance.
      if(bank && dy>=.19 && detail[lo]===1 && uv[2*lo]>0 && uv[2*hi]>0 &&
         fround(x)%1000!==0 && fround(z)%1000!==0) {
        const ceiling=bank.raw(x,z)+.375;
        if(v.y>ceiling)v.bankY=min(v.y,max(ceiling,bank.sample(x,z)+dy-.07));
      }
      list.push(v);tail.push(v);return v;
    }
    const v={x,z,y:elevation(x,z,a.y+t*(b.y-a.y)),id:base+tail.length,a:-1,b:-1,t,lo:a.id,hi:b.id};
    tail.push(v);return v;
  }
  // Convex pieces, each clipped to one DEM triangle.
  function emit(poly,axis,split=false) {
    let diag=-1;
    for (let k=axis;k<planes;k++) {
      if (k===2) diag=diagonal(poly);
      if (k>=2 && diag>=0 && k!==diag) continue;
      const nx=axes[k][0],nz=axes[k][1];
      let lo=Infinity,hi=-Infinity;
      for (const v of poly) {
        const m=v.x*nx+v.z*nz;
        lo=min(lo,m);hi=max(hi,m);
      }
      const s=(floor((lo+1e-5)/cell)+1)*cell;
      if (s>=hi-1e-5) continue;
      const less=[],more=[];
      let a=poly[poly.length-1],u=a.x*nx+a.z*nz-s;
      for (const b of poly) {
        const v=b.x*nx+b.z*nz-s;
        if ((u>1e-5 && v< -1e-5) || (u< -1e-5 && v>1e-5)) {
          const q=cut(a,b,u/(u-v));
          less.push(q);more.push(q);
        }
        if (v<1e-5) less.push(b);
        if (v> -1e-5) more.push(b);
        a=b;u=v;
      }
      emit(less,k>=2 && diag>=0?planes:k+1);emit(more,k>=2 && diag>=0?planes:k);
      return;
    }
    // Within a clipped face both surfaces are affine. Clip at the
    // line where the visible bank and simulation terrain exchange sides.
    if (bank && !split) {
      let lo=Infinity,hi=-Infinity;
      for(const v of poly) {
        v.gap=bank.gap(v.x,v.z);
        lo=min(lo,v.gap);hi=max(hi,v.gap);
      }
      if (lo<-.02 && hi>.02) {
        const lower=[],upper=[];
        let a=poly[poly.length-1];
        for(const b of poly) {
          if (a.gap*b.gap<0) {
            const q=cut(a,b,a.gap/(a.gap-b.gap));
            lower.push(q);upper.push(q);
          }
          if(b.gap<=0)lower.push(b);
          if(b.gap>=0)upper.push(b);
          a=b;
        }
        emit(lower,planes,true);emit(upper,planes,true);
        return;
      }
    }
    const a=poly[0];
    for (let i=2;i<poly.length;i++) {
      const b=poly[i-1],c=poly[i];
      const ax=fround(a.x),az=fround(a.z);
      if ((fround(b.z)-az)*(fround(c.x)-ax)>(fround(b.x)-ax)*(fround(c.z)-az))
        newIdx.push(a.id,b.id,c.id);
    }
  }

  for (let m=0;m<idx.length;m+=3) {
    const i=idx[m];
    if (i<ranges[first]) continue;
    while (i>=ranges[first+1]) {
      first+=3;
      if (first===ranges.length) break;
    }
    if (first===ranges.length) break;
    if (i<ranges[first]) continue;
    let j=idx[m+1],k=idx[m+2];
    // At national grid coordinates Float32 rounding can reverse a very
    // short sliver even when its double precision source faces up.
    if(paths) {
      if(paths.held[i]|paths.held[j]|paths.held[k])continue;
      const low=paths.starts.has(ranges[first]);
      ht=low?paths.sample:stored.ht;tiles=low?paths.tiles:stored.tiles;bank=low?undefined:stored.bank;
    }
    const a=3*i,b=3*j,c=3*k;
    if ((pos[b+2]-pos[a+2])*(pos[c]-pos[a])<(pos[b]-pos[a])*(pos[c+2]-pos[a+2])) {
      idx[m+1]=k;idx[m+2]=j;
      j=idx[m+1];k=idx[m+2];
    }
    dy=ranges[first+2];
    // A raised strip has room for small folds. Keep a full 12 cm
    // above the terrain at the kerb and avoid splitting flat walks.
    // A pad (det 2) lies 22 mm over the road it is painted on, and that
    // road may sit as far below its own nominal grade as the strip limit
    // allows. Give the pad the same allowance plus 10 mm of the paint gap,
    // so it follows the asphalt instead of standing over it: the Dogok
    // approach had a 9 cm lip where the road sat 8 cm under its grade and
    // the pad was held within 10 mm of the full grade. clearPadFaces lifts
    // a pad that would sink under the asphalt.
    const base=detail[i]===2 ? dy-.022 : dy;
    limit=(base>.15 ? base-.12 : min(.081,base-.032))+(detail[i]===2 ? .01 : 0);
    cell=fine.length && (detailed(pos[i*3],pos[i*3+2]) || detailed(pos[j*3],pos[j*3+2]) ||
      detailed(pos[k*3],pos[k*3+2])) ? 1 : coarse;
    if(cell===1)limit=min(limit,.02);
    if (!breaks(i,j) && !breaks(j,k) && !breaks(k,i) && !corner(i,j,k)) continue;
    const start=newIdx.length;
    emit([point(i),point(j),point(k)],0);
    slices.push(m,start,newIdx.length);
  }
  if (!tail.length) return;
  const size=base+tail.length;
  function grow(old,n) {
    const a=new Float32Array(size*n); a.set(old); return a;
  }
  const p=road.pos=grow(pos,3);
  road.col=grow(col,3);road.uv=grow(uv,2);
  const d=road.detail=grow(detail,1),n=road.norm=grow(road.norm,3);
  let radius=bs[3]**2;
  for (const v of tail) {
    const {x,y,z,id:i,t}=v,l=3*i,a=v.lo??v.a,b=v.hi??v.b;
    const height=v.bankY??y;
    p[l]=x;p[l+1]=height;p[l+2]=z;
    // Keep the grade continuous across triangulation cuts.
    if (d[a]===0 && d[b]===0) {
      for (let j=0;j<3;j++) n[l+j]=n[3*a+j]*(1-t)+n[3*b+j]*t;
    } else n[l+1]=1;
    radius=max(radius,(x-bs[0])**2+(height-bs[1])**2+(z-bs[2])**2);
    d[i]=d[a]*(1-t)+d[b]*t;
  }
  // Keep categorical paint bits discrete. Stop and crossing masks are
  // signed distances, so interpolate the bytes independently. Revisit the
  // same cut points after the survey and the merge tapers edit their rows.
  function refresh() {
    const {col:c,uv:u}=road;
    for(const v of tail) {
      const {id:i,t}=v,l=3*i,a=v.lo??v.a,b=v.hi??v.b;
      for(let j=0;j<2;j++)u[2*i+j]=u[2*a+j]*(1-t)+u[2*b+j]*t;
      const anchor=3*(t<=.5?a:b),kerb=road.detail[i]>=10?kerbOf(c[anchor+2]):0;
      const [ca,cb]=[c[3*a+2],c[3*b+2]].map(v=>road.detail[i]>=10?bare(v):v);
      c[l]=c[anchor];
      c[l+1]=c[3*a+1]*(1-t)+c[3*b+1]*t;
      // A pavement with a cycle track holds its place and width here (footways/worker.js), not paint bits.
      if(road.detail[i]===1 && c[3*a+1]>4) {c[l+2]=ca*(1-t)+cb*t;continue;}
      const blue=t<=.5?ca:cb;
      c[l+2]=ca===cb || (ca<256 && cb<256) ? blue :
        (blue&255) | Math.round((ca>>8&255)*(1-t)+(cb>>8&255)*t)<<8 |
        Math.round((ca>>16)*(1-t)+(cb>>16)*t)<<16;
      if(kerb)c[l+2]=withKerb(c[l+2],kerb);
    }
  }
  refresh();
  const source=new Map();
  bs[3]=Math.sqrt(radius);
  const indices=road.idx=new Uint32Array(idx.length+newIdx.length-slices.length);
  let out=0;
  for(let i=0;i<slices.length;i+=3) {
    const m=slices[i];
    if(m>cursor) {indices.set(idx.subarray(cursor,m),out);out+=m-cursor;}
    // The original triangle carries the across-traffic axis. A clipped
    // triangle may have no equal-V pair and can start past the deck range.
    const row={a:idx[m],b:idx[m+1],f:idx[m+2]};
    for(let j=slices[i+1];j<slices[i+2];j+=3) {
      source.set(out,row);
      indices[out++]=newIdx[j];indices[out++]=newIdx[j+1];indices[out++]=newIdx[j+2];
    }
    cursor=m+3;
  }
  indices.set(idx.subarray(cursor),out);
  return {source,refresh};
}
