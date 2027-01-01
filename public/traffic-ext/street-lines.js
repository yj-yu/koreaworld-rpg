// Surveyed B2 lines on an asymmetric two-way street. Project the yellow
// line independently of the asphalt midpoint. The auxiliary lane may
// start on the centre line and then taper to a full lane at a stop.
import {simplifyStroke,paintStroke} from './guide-curves.js';
const {abs,ceil,hypot,min,max}=Math;
const yellow=[.70,.44,.03],blue=[.055,.28,.65];
export const DIVIDER_MASK=4|8|16;
export const FORECOURT_SPAN=24;
export const KERBED_STREET=true;
export const BUS_DASH=3;

function sameDivider([a,b,A,B],paths) {
  const x=(a+A)/2,z=(b+B)/2,dx=A-a,dz=B-b;
  for(const row of paths) {
    if(row[0]<200)continue;
    for(let j=3;j<row.length;j+=2) {
      const u=row[j]-row[j-2],v=row[j+1]-row[j-1],l=hypot(u,v);
      if(abs(dx*u+dz*v)<.95*hypot(dx,dz)*l)continue;
      const X=x-row[j],Z=z-row[j+1],t=(X*u+Z*v)/l;
      if(t<=.1 && t>=-l-.1 && abs(X*v-Z*u)<.45*l)return true;
    }
  }
  return false;
}

// Intersect the centre of a stripe with the two expanded slabs of a
// stop or walking strip. Clipping on sample boundaries leaves visible
// gaps and short fragments, particularly after a shallow turn.
function cuts(x,z,dx,dz,length,boxes,yellow,bus) {
  const result=[];
  for(const [X,Z,u,v,w,h,kind] of boxes) {
    const a=x-X,b=z-Z;
    if(abs(a)>w+h+length+.2 || abs(b)>w+h+length+.2)continue;
    const s=a*u+b*v,t=a*v-b*u,r=dx*u+dz*v,q=dx*v-dz*u;
    // A B2 530 can end on a continuous B2 501. Test the intercept
    // with the bar axis before adding clearance. The 8 cm tolerance
    // is half a stripe. Keep cutting through the interior of a bar,
    // all pedestrian bands and the ends of white lane dividers.
    if(yellow && !bus && kind==='stop' && abs(r)>.96 && abs(t-s*q/r)>=w-.08)continue;
    // The short bus stop is set back from the general stop. Leave
    // its full 45 cm clear even where a longitudinal line shares an
    // endpoint, then resume immediately beyond the opposite edge.
    const extent=bus && kind==='stop'?.225+.08*abs(q):h+.1;
    let lo=0,hi=length;
    if(abs(r)<1e-7) {
      if(abs(s)>extent)continue;
    } else {
      lo=max(lo,-s/r-extent/abs(r));
      hi=min(hi,-s/r+extent/abs(r));
    }
    if(abs(q)<1e-7) {
      if(abs(t)>w+.1)continue;
    } else {
      lo=max(lo,-t/q-(w+.1)/abs(q));
      hi=min(hi,-t/q+(w+.1)/abs(q));
    }
    if(hi>lo)result.push([lo,hi]);
  }
  return result.sort((a,b)=>a[0]-b[0]);
}

export function streetLines(hd,{start,end,paths,replace,open,axis,support,kerbs,dashZ,bearing,cut,dividers:fit},detail,col,out,limit,surface,avoid,bands,seen,pos,phaseAt) {
  if(cut && !phaseAt)return;
  const boxes=avoid.concat((hd.bumps||[]).filter(Boolean));
  for(const {x,z,u,v,w,h} of bands)boxes.push([x,z,u,v,w,h]);
  // At the tip of a new turn pocket the yellow line has priority.
  const dividers=boxes.slice();
  for(const path of paths)if(path[0]<200)for(let j=3;j<path.length;j+=2) {
    const x=path[j-2],z=path[j-1],dx=path[j]-x,dz=path[j+1]-z,l=hypot(dx,dz);
    if(!l)return;
    dividers.push([x+dx/2,z+dz/2,dx/l,dz/l,.12,l/2]);
  }
  const strips=[];
  // Consecutive survey sections can share a long level stretch. Check
  // every 65 cm with the same 9 mm height and 23 mm plan limits, but
  // keep up to eight 3 m rows together on those dense blocks.
  const span=hd.undivided?.length>1 ? (hd.station?.verge?.[3]?.west?FORECOURT_SPAN:12) : 6;
  let count=0;
  for(const path of paths) {
    const type=path[0],stripsAt=strips.length;
    let points=[],s=0;
    function flush() {
      if(points.length>=2 && points.at(-1).s-points[0].s>.3) {
        points=simplifyStroke(points,span);
        strips.push({type,points});
        count+=points.length*2;
      }
      points=[];
    }
    for(let j=3;j<path.length;j+=2) {
      const a=path[j-2],b=path[j-1],dx=path[j]-a,dz=path[j+1]-b,l=hypot(dx,dz);
      if(!(l>0 && l<=25))return;
      const u=dx/l,v=dz/l;
      const intervals=cuts(a,b,u,v,l,type<200?boxes:dividers,type===111,cut);
      intervals.push([l,l]);
      let from=0;
      for(const [lo,hi] of intervals) {
        const n=ceil((lo-from)/.65);
        if(n>0)for(let k=points.length?1:0;k<=n;k++) {
          const dist=from+(lo-from)*k/n,x=a+u*dist,z=b+v*dist;
          let y=surface(x,z);
          // A common survey cut is stored to centimetres, while the
          // road node is rounded to a decimetre. At an outer endpoint
          // only, borrow the grade up to 3 cm back along this stroke.
          // Keep XZ and dash phase identical across the two tiles.
          if(y===undefined && bearing && l>.1) {
            const step=j===3 && dist===0 ? .03 : j===path.length-2 && dist===l ? -.03 : 0;
            if(step)y=surface(x+u*step,z+v*step);
          }
          const t=s+dist,prev=points.at(-1);
          if(y==null || prev && abs(y-prev.y)>.06+.23*(t-prev.s))return;
          points.push({x,y,z,s:t});
        }
        if(lo<l)flush();
        from=max(from,hi);
      }
      s+=l;
    }
    flush();
    if(strips.length===stripsAt || out.detail.length+count>limit)return;
    if(cut && type%10===2) {
      // Match the actual lane texture at the outer seam. Reverse the
      // 3 m painted part of the 8 m cycle on the inbound carriageway.
      // A common transverse coordinate keeps the dash ends in rows.
      const [x,z,u,v]=cut;
      const distance=(a,b)=>(a-x)*u+(b-z)*v;
      const [a,b]=abs(distance(path[1],path[2]))<.02?path.slice(1,3):path.slice(-2);
      if(abs(distance(a,b))>=.02)return;
      const phase=phaseAt(a,b);
      if(!Number.isFinite(phase))return;
      const shift=(a-x)*v>(b-z)*u?BUS_DASH-phase:phase;
      for(let k=stripsAt;k<strips.length;k++)for(const q of strips[k].points)
        q.s=distance(q.x,q.z)+shift;
    }
    // The next tile starts at dash phase zero. Fit a whole number of
    // periods up to the seam, preserving the measured lateral path.
    if(fit?.join && type===212 && s>8) {
      const scale=8*Math.round(s/8)/s;
      if(abs(scale-1)>.12)return;
      for(let i=stripsAt;i<strips.length;i++)for(const p of strips[i].points)p.s*=scale;
    }
  }
  // A fitted bus approach owns just the three repeating white divider
  // slots. Keep its red surfacing, blue bus lines and yellow centreline.
  // Other fits still replace the centre and dividers together.
  const mask=fit?DIVIDER_MASK:(128<<8)|(64<<16);
  for(const [a,b] of replace||[[start,end]])for(let i=3*a;i<3*b;i+=3) {
    if(!cut)col[i+2]|=mask;
    else {
      // A sloping cut across two bus carriageways has no common row.
      // Interpolate the signed clearance to the same transverse slice
      // on both meshes. The bus surface and kerb are left untouched.
      const [x,z,u,v]=cut,d=(x-pos[i])*u+(z-pos[i+2])*v;
      if(d< -6)continue;
      const c=col[i+2]|0,s=max(c>>16,min(127,64+Math.round(d*8)));
      col[i+2]=(c&255)|(max(c>>8&255,128)<<8)|(s<<16);
    }
  }
  // The measured 515 follows the outer row of the two northbound
  // ribbons and wraps the refuge. Suppress only that drawn edge.
  if(kerbs)for(const [a,b] of kerbs)for(let i=3*a;i<3*b;i+=9) {
    const c=col[i];
    col[i]=c<0?c-.25*(128&~Math.floor(-4*c)):-c-32;
  }
  // Where a measured 505 reaches the outside of the through arm,
  // retire the estimated kerb stripe on that side only.
  if(fit?.edge)for(let i=start;i<end;i+=5) {
    const x=pos[3*(i+2)];
    if(x>=fit.edge[0] && x<=fit.edge[1]) {
      const c=col[3*i];
      col[3*i]=c<0?c-.25*(128&~Math.floor(-4*c)):-c-32;
    }
  }
  // Drop only the former inside edge where the fitted strip now
  // carries surveyed 504 and 505 lines. Keep both kerbs intact.
  if(open) {
    // After every measured stripe has landed, clear its procedural
    // counterpart on both carriageways. Use the existing two signed
    // margins at 8 steps/m. Keep the red surfacing and the outer lanes.
    const [a,b,A,B]=axis,len=hypot(A-a,B-b),u=(A-a)/len,v=(B-b)/len;
    for(const [from,to] of support)for(let i=3*from;i<3*to;i+=3) {
      const x=pos[i]-a,z=pos[i+2]-b,t=x*u+z*v,q=z*u-x*v;
      const s=min(t,len-t),m=min(4.6+q,5.35-q);
      if(s< -6 || m< -11)continue;
      const c=col[i+2]|0;
      const h=max(c>>8&255,128+ceil(8*m));
      const l=max(c>>16,min(127,64+ceil(8*s)));
      col[i+2]=(c&255)|(h<<8)|(l<<16);
    }
    for(const k of open) {
      const red=col[3*k];
      col[3*k]=red<0?red-.25*(128&~Math.floor(-4*red)):-red-32;
    }
  }
  for(const row of hd.lanes||[])if(row?.[4]===503 && sameDivider(row,paths))seen.add(row);
  for(const {type,points} of strips) {
    if(dashZ!=null && type===212)for(const point of points)point.s=point.z-dashZ;
    // Measure from the same cross-section on both sides of a seam.
    // A northing alone shrinks the period on a diagonal road.
    if(bearing && type===212) {
      const [x,z,u,v]=bearing;
      for(const point of points)point.s=(point.x-x)*u+(point.z-z)*v;
    }
    paintStroke(out,detail.length,points,.08,type%10===2?4:3,type<200?yellow:type>=300?blue:undefined);
  }
  return true;
}

// A fully clipped stripe can contain a long chain of triangles between
// the two paint edges. Merge successive faces only across their original
// transverse edges. Both the old and new triangles must fit one plane to
// a millimetre, so even their interiors differ by at most 2 mm.
export function compactStripe(out,base,start,first,w) {
  const {detail,idx,uv,pos}=out,n=detail.length-start;
  if(n<6 || idx.length-first!==3*(n-2))return;
  for(let i=start;i<detail.length;i++)
    if(Math.abs(Math.abs(uv[2*i])-w)>1e-6)return;
  const faces=[],v=i=>uv[2*i+1];
  for(let i=first;i<idx.length;i+=3) {
    let a=idx[i]-base,b=idx[i+1]-base,c=idx[i+2]-base;
    // a and b lie along one edge and c on the opposite edge.
    if(uv[2*a]*uv[2*b]<0) {
      if(uv[2*a]*uv[2*c]>0)[c,b]=[b,c];
      else [a,c]=[c,a];
    }
    if(uv[2*a]*uv[2*c]>0 || v(a)===v(b))return;
    if(v(b)<v(a))[a,b]=[b,a];
    faces.push(uv[2*a]<0?[a,c,b,c]:[c,a,c,b]);
  }
  faces.sort((a,b)=>(v(a[0])+v(a[1]))-(v(b[0])+v(b[1])));
  const tris=[];
  let [l,r]=faces[0],L=l,R=r,lo=-Infinity,hi=Infinity;
  function flush() {
    if(l!==L)tris.push(l,L,R);
    if(r!==R)tris.push(l,R,r);
    l=L;r=R;lo=-Infinity;hi=Infinity;
  }
  for(const [a,b,c,d] of faces) {
    if(a!==L || b!==R)return;
    // Intersect the allowed longitudinal gradients, anchored at the
    // two original edge heights. They determine the cross slope.
    const left=a!==c,j=left?c:d;
    let k=left?l:r,s=v(j)-v(k),h=pos[3*j+1]-pos[3*k+1];
    if(!(s>0 && Number.isFinite(h)))return;
    if((h-.001)/s>hi || (h+.001)/s<lo) {
      flush();
      k=left?l:r;s=v(j)-v(k);h=pos[3*j+1]-pos[3*k+1];
    }
    lo=Math.max(lo,(h-.001)/s);
    hi=Math.min(hi,(h+.001)/s);
    L=c;R=d;
  }
  flush();
  if(tris.length>=idx.length-first)return;
  repack(out,base,start,first,tris);
}

// A clipped marking may have redundant points along a straight edge.
// Remove one point from an open fan of coplanar triangles. Use each
// face once to bound the height change across its entire area.
// Called for one stamp. Its colour, normal and material are constant.
export function compactPaintEdges(out,base,start,first) {
  const {pos,idx,detail,uv}=out,n=detail.length-start;
  if(n<4)return;
  const uses=Array.from({length:n},()=>[]),faces=[],used=[];
  for(let j=first;j<idx.length;j+=3) {
    const tri=[idx[j]-base,idx[j+1]-base,idx[j+2]-base];
    for(const i of tri)uses[i-start].push(faces.length);
    faces.push(tri);
  }
  let changed=false;
  // A point on a straight edge may split two or more faces. Only
  // collapse a single open fan, once per face. A closed fan is an
  // interior vertex and a disconnected one can span separate roads.
  const area=(a,b,c)=>(pos[3*b]-pos[3*a])*(pos[3*c+2]-pos[3*a+2])-
    (pos[3*b+2]-pos[3*a+2])*(pos[3*c]-pos[3*a]);
  for(let i=start;i<detail.length;i++) {
    const row=uses[i-start];
    if(row.length<2 || row.length>6 || row.some(f=>used[f]))continue;
    const next=new Map();
    for(const f of row) {
      const face=faces[f],j=face.indexOf(i);
      next.set(face[(j+1)%3],face[(j+2)%3]);
    }
    if(next.size!==row.length)continue;
    const ends=new Set(next.values());
    const rim=[];
    for(const j of next.keys())if(!ends.has(j))rim.push(j);
    if(rim.length!==1 || ends.size!==row.length)continue;
    for(let k=0;k<row.length && next.has(rim.at(-1));k++)rim.push(next.get(rim.at(-1)));
    if(rim.length!==row.length+1)continue;
    const a=rim[0],end=rim.at(-1);
    const x=pos[3*a],z=pos[3*a+2],dx=pos[3*end]-x,dz=pos[3*end+2]-z;
    const t=((pos[3*i]-x)*dx+(pos[3*i+2]-z)*dz)/(dx*dx+dz*dz);
    if(!(t>0 && t<1) || abs(x+t*dx-pos[3*i])>=1e-6 || abs(z+t*dz-pos[3*i+2])>=1e-6)continue;
    // The old and replacement triangles have the same boundary.
    // Require identical winding and UVs, and limit height error to
    // 0.5 mm across both triangulations, including sloping pavement.
    const m=rim[1],d=area(a,m,end);
    if(abs(d)<1e-7 || row.some(f=>area(...faces[f])*d<=0))continue;
    const tris=[];
    for(let k=2;k<rim.length;k++)tris.push([a,rim[k-1],rim[k]]);
    if(tris.some(face=>area(...face)*d<=0))continue;
    const tol=row.length===2 ? .0005 : .00025;
    function samePlane(j) {
      const s=area(a,j,end)/d,t=area(a,m,j)/d,u=1-s-t;
      return abs(pos[3*j+1]-u*pos[3*a+1]-s*pos[3*m+1]-t*pos[3*end+1])<tol &&
        abs(uv[2*j]-u*uv[2*a]-s*uv[2*m]-t*uv[2*end])<5e-7 &&
        abs(uv[2*j+1]-u*uv[2*a+1]-s*uv[2*m+1]-t*uv[2*end+1])<5e-7;
    }
    if(!samePlane(i) || !rim.every(samePlane))continue;
    for(let j=0;j<row.length;j++) {
      faces[row[j]]=tris[j]||[];
      used[row[j]]=true;
    }
    changed=true;
  }
  if(changed)repack(out,base,start,first,faces.flat());
}

function repack(out,base,start,first,tris) {
  const {pos,idx,detail,uv}=out,n=detail.length-start;
  // Keep each retained vertex exactly, including its dash phase.
  const keep=new Uint32Array(n);
  for(const i of tris)keep[i-start]=1;
  let k=start;
  for(let i=start;i<detail.length;i++)if(keep[i-start]) {
    keep[i-start]=base+k;
    for(let j=0;j<3;j++) {
      pos[3*k+j]=pos[3*i+j];
      out.norm[3*k+j]=out.norm[3*i+j];
      out.col[3*k+j]=out.col[3*i+j];
    }
    detail[k]=detail[i];
    uv[2*k]=uv[2*i];uv[2*k+1]=uv[2*i+1];k++;
  }
  detail.length=k;pos.length=out.norm.length=out.col.length=3*k;
  uv.length=2*k;idx.length=first;
  for(const i of tris)idx.push(keep[i-start]);
}
