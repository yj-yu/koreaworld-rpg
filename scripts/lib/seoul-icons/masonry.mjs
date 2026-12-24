// Drawing helpers for small masonry houses, on top of kit(): walls with cut
// openings, hipped and gabled roofs, turned columns. The clipping of a drawing
// to a wall follows salvation-army-hall.mjs.
import { signStrips } from '../sign-strokes.mjs';

const {floor,min,max,cos,sin,abs,hypot,PI,ceil}=Math;

// frame: P(u,v) gives world metres, u along the front from the left as seen,
// v towards the viewer. Heights are above B.
export function masonry(k,P,B) {
  const {uv,face,strip,put,box,detail}=k;
  const at=(u,v,y)=>{const [a,b]=P(u,v);return [a,B+y,b];};
  const O=P(0,0), dir=(u,v,y=0)=>{const [a,b]=P(u,v);return [a-O[0],y,b-O[1]];};
  // Wall from (u,v) to (U,V), clockwise on the map.
  const side=(u,v,U,V)=>strip(P(u,v),P(U,V));
  const plane=(pts,m,way=[0,1,0])=>{
    const c=typeof m==='string'?uv(m).slice(0,pts.length):m, [a,b,d]=pts, e=b.map((v,i)=>v-a[i]), f=d.map((v,i)=>v-a[i]);
    const n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]], ok=n[0]*way[0]+n[1]*way[1]+n[2]*way[2]>0;
    face(ok?pts:[...pts].reverse(),ok?c:[...c].reverse());
  };
  const clip=(q,axis,lim,sign)=>q.flatMap((a,i)=>{const b=q[(i+1)%q.length], f=(a[axis]-lim)*sign, g=(b[axis]-lim)*sign, out=f>=0?[a]:[];
    if(f*g<0){const t=f/(f-g);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}return out;});
  // Convex polygon (m, y) with its drawing of w by h metres. The drawing may
  // start at any multiple of gw and gh, where its joints still meet. edge is the
  // share of the cell on each side that only keeps its neighbours out of far mips.
  const sheet=(map,poly,name,w,h,gw=w,gh=h,edge=0)=>{
    const S=poly.map(p=>p[0]), Y=poly.map(p=>p[1]);
    for(let a=floor(min(...S)/gw+1e-6)*gw;a<max(...S)-.01;a+=w)for(let b=floor(min(...Y)/gh+1e-6)*gh;b<max(...Y)-.01;b+=h){
      let q=clip(clip(clip(clip(poly,0,a,1),0,a+w,-1),1,b,1),1,b+h,-1);
      q=q.filter((p,i)=>{const o=q[(i+1)%q.length];return hypot(p[0]-o[0],p[1]-o[1])>.012;});
      for(let i=1;i+1<q.length;i++){
        const t=[q[0],q[i],q[i+1]], area=(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1]), quad=q.length===4;
        if(!quad&&abs(area)<.0006)continue;
        const p=quad?q:t;
        face(p.map(([m,y])=>map(m,y)),p.map(([m,y])=>{const f=edge+(1-2*edge)*(1-(m-a)/w), g=edge+(1-2*edge)*(1-(y-b)/h);return uv(name,f,f,g,g)[0];}));
        if(quad)break;
      }
    }
  };
  const flat=(s,d=0)=>(m,y)=>s.p(m,B+y,d);
  const area=(s,l,r,y,Y,d,skin)=>{if(r-l>.01&&Y-y>.01)sheet(flat(s,d),[[l,y],[l,Y],[r,Y],[r,y]],...skin);};
  // Head of an opening as points from the left to the right along the strip.
  const head=(c,w,h,rise,n)=>{
    if(!rise)return [[c-w/2,h],[c+w/2,h]];
    const R=(w*w/4+rise*rise)/(2*rise), t0=Math.asin(min(1,w/2/R));
    return Array.from({length:n+1},(_,i)=>{const t=-t0+2*t0*i/n;return [c+R*sin(t),h-R+R*cos(t)];});
  };
  // Wall between y and Y with holes {c,w,f,h,rise,n,q,draw(s,hole)}.
  // f is the foot, h the crown, q the depth of the reveal.
  // floor names the sill, null leaves it open.
  const wall=(s,l,r,y,Y,holes,skin,jamb,d=0)=>{
    let m=l;
    for(const c of [...new Set(holes.map(o=>o.c))].sort((a,b)=>a-b)){
      const col=holes.filter(o=>o.c===c).sort((a,b)=>a.f-b.f), broad=max(...col.map(o=>o.w)); let low=y;
      area(s,m,c-broad/2,y,Y,d,skin);
      col.forEach((o,i)=>{
        const {w,f,h,rise=0,n=4,q=.25}=o, a=c-w/2, b=c+w/2, top=i+1<col.length?(h+col[i+1].f)/2:Y, arch=head(c,w,h,rise,n), spring=arch[0][1];
        area(s,a,b,low,f,d,skin); area(s,c-broad/2,a,low,top,d,skin); area(s,b,c+broad/2,low,top,d,skin);
        for(let j=1;j<arch.length;j++){
          const [p,t]=[arch[j-1],arch[j]];
          sheet(flat(s,d),[p,[p[0],top],[t[0],top],t],...skin);
          face([s.p(p[0],B+p[1],d),s.p(t[0],B+t[1],d),s.p(t[0],B+t[1],d-q),s.p(p[0],B+p[1],d-q)],uv(jamb));
        }
        s.end(a,B+f,B+spring,d,d-q,uv(jamb)); s.end(b,B+f,B+spring,d-q,d,uv(jamb));
        if(o.floor!==null)s.cap(a,b,B+f,d-q,d,uv(o.floor??jamb));
        o.draw(s,{...o,a,b,d:d-q,face:d});
        low=top;
      });
      m=c+broad/2;
    }
    area(s,m,r,y,Y,d,skin);
  };
  // Raised band that follows an arch, between radii r and R round (c, y).
  const ring=(s,c,y,r,R,d,D,name,n=10,from=0,to=PI)=>{
    const pt=(a,q,e)=>s.p(c-q*cos(a),B+y+q*sin(a),e);
    for(let i=0;i<n;i++){
      const a=from+(to-from)*i/n, b=from+(to-from)*(i+1)/n;
      face([pt(a,r,D),pt(a,R,D),pt(b,R,D),pt(b,r,D)],uv(name));
      face([pt(a,R,D),pt(a,R,d),pt(b,R,d),pt(b,R,D)],uv(name)); face([pt(a,r,d),pt(a,r,D),pt(b,r,D),pt(b,r,d)],uv(name));
    }
  };
  // Roof plane over an eave: poly in (metres along, run from the eave).
  const slope=(s,poly,y,pitch,skin)=>sheet((m,t)=>s.p(m,B+y+t*pitch,-t),poly,...skin);
  // Hipped roof over u..U, v..V given at the eave edge.
  const hip=(u,v,U,V,y,pitch,skin)=>{
    const c=[[U,V],[u,V],[u,v],[U,v]], W=min(U-u,V-v)/2;
    c.forEach((p,i)=>{const q=c[(i+1)%4], s=side(...p,...q), L=s.length;
      slope(s,L>2*W+.02?[[0,0],[W,W],[L-W,W],[L,0]]:[[0,0],[W,W],[L,0]],y,pitch,skin);});
    return W;
  };
  // Narrow cap over a ridge or a hip, from a to b as (u, v, y).
  const cap=(a,b,name,w=.13)=>{
    const l=hypot(b[0]-a[0],b[1]-a[1]), n=[-(b[1]-a[1])/l*w,(b[0]-a[0])/l*w], top=p=>at(p[0],p[1],p[2]+.06);
    for(const q of [-1,1])plane([top(a),top(b),at(b[0]+q*n[0],b[1]+q*n[1],b[2]-.03),at(a[0]+q*n[0],a[1]+q*n[1],a[2]-.03)],name);
  };
  // Upright box u..U, v..V, closed at the top, and below where it hangs.
  const block=(u,v,U,V,y,Y,name,{top=name,under}={})=>{
    const c=[[U,V],[u,V],[u,v],[U,v]];
    c.forEach((p,i)=>{const s=side(...p,...c[(i+1)%4]);s.surface(0,s.length,B+y,B+Y,0,uv(name));});
    plane(c.map(p=>at(...p,Y)),top); if(under)plane(c.map(p=>at(...p,y)),under,[0,-1,0]);
  };
  // Turned column: profile of [radius, height], drawing scaled to its length.
  const turned=(u,v,profile,name,n=14)=>{
    const tall=profile.at(-1)[1]-profile[0][1];
    for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
      const [[r,y],[R,Y]]=[profile[j-1],profile[j]], a=i/n*2*PI, b=(i+1)/n*2*PI, g=t=>1-(t-profile[0][1])/tall;
      const q=(t,e,h)=>at(u+e*cos(t),v+e*sin(t),h), c=(t,h)=>uv(name,t,t,g(h),g(h))[0], [f,h]=[i/n,(i+1)/n], m=(a+b)/2;
      const up=(r-R)/max(.001,abs(Y-y)), flatten=abs(Y-y)<.002;
      plane([q(a,r,y),q(a,R,Y),q(b,R,Y),q(b,r,y)],[c(f,y),c(f,Y),c(h,Y),c(h,y)],flatten?[0,r>R?1:-1,0]:dir(cos(m),sin(m),up));
    }
  };
  // Letters centred on mid (metres along the strip), s runs from the right as seen.
  const line=(s,text,mid,step,size,top,ink,d,set,w=.8)=>[...text].forEach((c,i)=>{ if(set[c])for(const q of set[c].split('/'))for(const f of signStrips(q,w))
    face(f.map(([a,b])=>s.p(mid+step*(text.length-1)/2-i*step-(a-6.8)*size,B+top+b*size,d)),uv(ink));});
  return {at,dir,side,plane,sheet,flat,area,head,wall,ring,slope,hip,cap,block,turned,line,put,box,detail,ceil};
}
