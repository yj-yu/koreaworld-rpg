// A slip belongs to a through road only at an actual common ground node.
// Test both halves of the through road even if they are part of one path.
// Nearby parallel roads, projected overpasses and full crossings are not
// evidence of a merge. Distances here are in metres on the horizontal plane.
const {abs,min,max,hypot}=Math;

export function roadJoins(ways,nearby,neighbours,dist,turns) {
  const main=new Map(),ramps=new Map();
  const put=(map,r,join)=>{
    if(!map.has(r))map.set(r,[]);
    map.get(r).push(join);
  };
  function match(r,x,z,bx,bz) {
    const L=hypot(bx, bz);
    if(L<.5)return;
    bx/=L; bz/=L;
    const arms=[],exit=(r.f&176)===48 && r.c===1;
    function visit(s,road) {
      if(s[9] || road===r || road?.t || road?.b || road?.c>3 ||
         (exit ? s[4]<3.5 || s[4]*2.06<r.w : s[4]<5 || s[4]*1.9<r.w))return;
      const side=x===s[0] && z===s[1]?1:x===s[2] && z===s[3]?-1:0;
      if(side)arms.push({s,road,side,dx:s[5]*side,dz:s[6]*side});
    }
    for(const s of nearby(x,z))visit(s,ways[s[7]]);
    for(const s of neighbours(x,z))visit(s);
    // A U-turn pocket can share the merge node. Only an unambiguous
    // pair of through arms may claim the main carriageway.
    if(arms.length>2)for(let i=arms.length-1;i>=0;i--)
      if(turns.has(arms[i].road))arms.splice(i,1);
    if(arms.length!==2)return;
    const [a,b]=arms,A=a.road,B=b.road;
    if(A && B && (A.c!==B.c || A.o!==B.o || A.o && a.side===b.side))return;
    const hw=min(a.s[4],b.s[4]);
    if(abs(a.s[4]-b.s[4])>hw*.12 || a.dx*b.dx+a.dz*b.dz>-.96)return;
    const dot=abs(a.dx*bx+a.dz*bz);
    if(!(dot>.52 && dot<.9998))return;
    // Less than half a metre of lateral separation per metre of travel
    // is common. Test the real curves up to the point they separate.
    const range=min(160,(hw+r.w*.5+4)/max(.08,abs(a.dx*bz-a.dz*bx)));
    const join={x,z,range,A,B,r,arms};
    put(ramps,r,join);
    if(A)put(main,A,join);
    if(B && A!==B)put(main,B,join);
  }
  function add(r) {
    if(r.t || r.b || (r.f&192)===64 || r.u || r.v || r.beforeClip || r.w>24 || r.pts.length<2)return;
    const p=r.pts;
    for(const e of [0,1]) {
      const [x,z]=e?p.at(-1):p[0],[X,Z]=e?p.at(-2):p[1];
      match(r,x,z,X-x,Z-z);
    }
  }
  // The painted nose is the space between the two outside traffic lanes,
  // not the triangle between road axes. Walk away from the shared node,
  // measuring the true curved separation at each station.
  function gores() {
    const areas=[];
    for(const [r,joins] of ramps) {
      if(!r.o || r.c>2 || r.w>7)continue;
      for(const join of joins) {
        const {A,B,x,z}=join;
        if(!A || !B || A.u || B.u)continue;
        const motorway=(r.f&176)===48 && !A.c && !B.c && A.o && B.o;
        if(Math.min(A.w,B.w)<(motorway?7:12))continue;
        const p=r.pts[0][0]===x && r.pts[0][1]===z?r.pts:r.pts.slice().reverse();
        const points=[];
        let span=0,prev=0,X0=Infinity,Z0=Infinity,X1=-Infinity,Z1=-Infinity;
        walk:for(let i=1;i<p.length;i++) {
          const [a,b]=p[i-1],u=p[i][0]-a,v=p[i][1]-b,L=hypot(u,v),n=Math.ceil(L/1.35);
          for(let j=1;j<=n;j++) {
            const X=a+u*j/n,Z=b+v*j/n;
            if(hypot(X-x,Z-z)>145)break walk;
            let best=Infinity,half,sx,sz;
            for(const s of nearby(X,Z)) {
              const m=ways[s[7]];
              if(m!==A && m!==B || abs(u*s[5]+v*s[6])<L*.81)continue;
              const dx=X-s[0],dz=Z-s[1],t=dx*s[5]+dz*s[6];
              if(t<-.8 || t>(s[2]-s[0])*s[5]+(s[3]-s[1])*s[6]+.8)continue;
              const d=dz*s[5]-dx*s[6];
              if(abs(d)>=best)continue;
              best=abs(d);half=s[4];
              sx=-s[6]*Math.sign(d);sz=s[5]*Math.sign(d);
            }
            const w=best-half-r.w/2+1.35;
            if(!Number.isFinite(w) || w>6 || w<prev-.22) {
              if(points.length)break walk;
              continue;
            }
            if(w<.04)continue;
            if(!points.length && w>.82)break walk;
            const right=r.w/2-.675,left=right+w;
            const ax=X-sx*left,az=Z-sz*left,bx=X-sx*right,bz=Z-sz*right;
            if(points.length)span+=L/n;
            prev=w;
            points.push([ax,az,bx,bz,w,span]);
            X0=min(X0,ax,bx);Z0=min(Z0,az,bz);
            X1=max(X1,ax,bx);Z1=max(Z1,az,bz);
          }
        }
        if(span>5 && prev>1.65)areas.push([X0,Z0,X1,Z1,points]);
      }
    }
    return areas;
  }
  function distance(x,z,join,branch) {
    const {A,B,r,arms}=join;
    let d=Infinity;
    for(const s of nearby(x,z)) {
      const o=ways[s[7]];
      if(branch ? o!==r : o!==A && o!==B)continue;
      d=min(d,dist(x,z,s[0],s[1],s[2],s[3])-s[4]);
    }
    if(!branch && (!A || !B))for(const {s,road} of arms)if(!road)
      d=min(d,dist(x,z,s[0],s[1],s[2],s[3])-s[4]);
    return d;
  }
  function active(joins,x,z) {
    if(!joins)return;
    for(const j of joins)if((x-j.x)**2+(z-j.z)**2<j.range**2)return j;
  }
  // Address lines and vector tiles sometimes describe one paved street
  // both as a two-way road and as individual narrow carriageways. Only
  // yield a cross-section fully inside a wider, parallel ground road.
  // The neighbouring index contains ground segments only.
  function covered(local,x,z,ux,uz,r) {
    const half=r.w/2;
    function inside(s) {
      if(s[4]<6 || s[4]<half*1.23 || s[9] || abs(ux*s[5]+uz*s[6])<.985)return false;
      const dx=x-s[0],dz=z-s[1],along=dx*s[5]+dz*s[6];
      return along>=0 && along<=(s[2]-s[0])*s[5]+(s[3]-s[1])*s[6] &&
        abs(dx*s[6]-dz*s[5])+half<=s[4]+((r.f&192)===64?.65:.05);
    }
    for(const s of local)if(s[8]<=r.c && inside(s) && !ways[s[7]].o)return true;
    for(const s of neighbours(x,z))if(inside(s))return true;
    return false;
  }
  // Only a confirmed phase-only continuation can taper. Keep the centre
  // fixed and ease the wider set of dividers down to the smaller span.
  // The original cross-section remains available to collision and routing.
  function taper({P,r,n,start},uv,locked) {
    const flags=P.transition;
    if(!flags || r.beforeClip || r.u || r.v)return;
    for(const e of [0,1]) {
      if(!(flags&(1<<e)))continue;
      const p=r.pts,[x,z]=e?p.at(-1):p[0],[X,Z]=e?p.at(-2):p[1];
      const dx=X-x,dz=Z-z,L=hypot(dx,dz);
      let half=0;
      function test(s) {
        if(s[4]*2>=r.w-.02 || r.w>2.16*s[4] ||
           !(s[0]===x && s[1]===z || s[2]===x && s[3]===z) ||
           abs(dx*s[5]+dz*s[6])<.975*L)return;
        half=half ? -1 : s[4];
      }
      for(const s of nearby(x,z))if(!s[9] && s[8]===r.c)test(s);
      for(const s of neighbours(x,z))test(s);
      if(!(half>0))continue;
      const span=Math.round(5*r.w)/10-.52,ratio=span/(Math.round(10*half)/10-.52)-1;
      const len=min(24,max(9,22*(r.w/2-half)));
      for(let i=e?P.length-1:0;i>=0 && i<P.length;i+=e?-1:1) {
        const t=max(0,((P[i][0]-x)*dx+(P[i][1]-z)*dz)/L)/len;
        if(!(t<1))break;
        // An independently fitted bus corridor already has a width
        // transition and a moving origin. Scaling it would move the 501.
        if(locked(start+n*i))continue;
        const factor=1+ratio*(1-t)*(1-t)*(1+2*t);
        for(let j=0;j<n;j++)uv[2*(start+n*i+j)]*=factor;
      }
    }
  }
  return {add,main,ramps,active,distance,taper,covered,gores};
}
