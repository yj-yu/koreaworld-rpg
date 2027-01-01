// A tiled Korean hall from surveyed roof planes. The plan (eaves, ridges,
// hips and valleys) is the survey. Heights and finishes are estimates.
import assert from 'node:assert/strict';
import { ShapeUtils, Vector2 } from 'three';

const {hypot,abs,min,max}=Math;
const toSegment=([x,z],[a,b],[c,d])=>{
  const u=c-a,v=d-b,t=min(1,max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
  return hypot(x-a-u*t,z-b-v*t);
};
const edges=ring=>ring.map((p,i)=>[p,ring[(i+1)%ring.length]]);

// Drop points that stay within "slack" metres of the simplified outline.
export function simplify(ring,slack) {
  const walk=(a,b)=>{
    let far=0,at=-1;
    for(let i=a+1;i<b;i++) {
      const d=toSegment(ring[i%ring.length],ring[a],ring[b%ring.length]);
      if(d>far){far=d;at=i;}
    }
    return far>slack?[...walk(a,at),...walk(at,b)]:[ring[a]];
  };
  let k=0;
  ring.forEach((p,i)=>{if(hypot(p[0]-ring[0][0],p[1]-ring[0][1])>hypot(ring[k][0]-ring[0][0],ring[k][1]-ring[0][1]))k=i;});
  return [...walk(0,k),...walk(k,ring.length)];
}

// Wall line under the eaves. The ring runs clockwise on the map.
export function inset(ring,d) {
  const lines=edges(ring).map(([[a,b],[c,e]])=>{
    const l=hypot(c-a,e-b),u=(c-a)/l,v=(e-b)/l;
    return [a-v*d,b+u*d,u,v];
  });
  return lines.map((q,i)=>{
    const p=lines.at(i-1),k=p[2]*q[3]-p[3]*q[2];
    if(abs(k)<.12)return [q[0],q[1]];
    const t=((q[0]-p[0])*q[3]-(q[1]-p[1])*q[2])/k;
    return [p[0]+p[2]*t,p[1]+p[3]*t];
  });
}

const tile=0x4d5a5c, plaster=0xd9dbd4, soffit=0x2f5247, column=0x5d3527, beam=0x2f6a58, stone=0x9a958a;

export function hanok(mesh,uv,{outline,planes},{floor,ground,eave,pitch,overhang}) {
  const {face,strip,detail}=mesh;
  const dist=p=>min(...edges(outline).map(([a,b])=>toSegment(p,a,b)));
  // The eaves turn up where two of them meet at an outer corner.
  const corners=outline.filter((p,i)=>{
    const a=outline.at(i-1),b=outline[(i+1)%outline.length];
    const u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]];
    return (u[0]*v[1]-u[1]*v[0])/hypot(...u)/hypot(...v)>.7;
  });
  const lift=p=>.75*max(0,...corners.map(c=>1-hypot(p[0]-c[0],p[1]-c[1])/3.2));
  // The profile is slack: shallow at the eaves and steep at the ridge.
  const rise=p=>{const d=dist(p);return eave+pitch*d*(.86+.03*d)+lift(p);};
  const at=p=>[p[0],rise(p),p[1]];
  for(const ring of planes) {
    // Courses run down the slope, so ribs follow the mean fall of the plane.
    let along=null,best=0;
    for(const [a,b] of edges(ring)) {
      const l=hypot(b[0]-a[0],b[1]-a[1]);
      if(dist(a)<.4 && dist(b)<.4 && l>best){best=l;along=[(b[0]-a[0])/l,(b[1]-a[1])/l];}
    }
    if(!along)for(const [a,b] of edges(ring)) {
      const l=hypot(b[0]-a[0],b[1]-a[1]);
      if(abs(rise(a)-rise(b))<.6 && l>best){best=l;along=[(b[0]-a[0])/l,(b[1]-a[1])/l];}
    }
    along??=[1,0];
    const s=ring.map(p=>p[0]*along[0]+p[1]*along[1]),t=ring.map(p=>dist(p));
    const s0=min(...s);
    assert.ok(max(...s)-s0<25.2 && max(...t)<9,'roof cell '+(max(...s)-s0)+' '+max(...t));
    const map=i=>uv('tile',(s[i]-s0)/25.2,1,1-t[i]/9,0)[0];
    for(const [a,b,c] of ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[]))
      face([a,c,b].map(i=>at(ring[i])),[a,c,b].map(map));
  }
  // White plaster ridges with a dark tile cap, on every raised seam.
  const seams=new Map();
  for(const ring of planes)for(const [a,b] of edges(ring)) {
    const key=[a,b].map(p=>p.join()).sort().join('|');
    const c=ring.reduce((m,p)=>[m[0]+p[0]/ring.length,m[1]+p[1]/ring.length],[0,0]);
    seams.has(key)?seams.get(key).c.push(c):seams.set(key,{a,b,c:[c]});
  }
  const bar=(a,b,w,h)=>{
    const l=hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l*w,(b[0]-a[0])/l*w];
    const A=at(a),B=at(b),p=(q,s,y)=>[q[0]+n[0]*s,q[1]+y,q[2]+n[1]*s];
    face([p(A,1,-.2),p(B,1,-.2),p(B,1,h),p(A,1,h)],plaster);
    face([p(A,-1,-.2),p(A,-1,h),p(B,-1,h),p(B,-1,-.2)],plaster);
    face([p(A,1.35,h),p(B,1.35,h),p(B,-1.35,h),p(A,-1.35,h)],tile);
    face([p(B,1,-.2),p(B,-1,-.2),p(B,-1,h),p(B,1,h)],plaster);
    face([p(A,-1,-.2),p(A,1,-.2),p(A,1,h),p(A,-1,h)],plaster);
  };
  for(const {a,b,c} of seams.values()) {
    if(c.length<2 || hypot(a[0]-b[0],a[1]-b[1])<1)continue;
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(rise(mid)<=(rise(c[0])+rise(c[1]))/2+.1)continue;
    const level=abs(dist(a)-dist(b))<.8;
    // A level seam part way up a slope is the foot of a gable, not a ridge.
    if(level && c.some(p=>rise(p)>rise(mid)-.15))continue;
    bar(a,b,level?.24:.17,level?.62:.36);
  }
  // Rafter ends, then the painted ceiling under the eaves.
  for(const [a,b] of edges(outline)) {
    const l=hypot(b[0]-a[0],b[1]-a[1]);
    if(l<.05)continue;
    const A=at(a),B=at(b),q=uv('rafter',0,min(1,l/16),1,0),drop=([x,y,z],d)=>[x,y-d,z];
    face([drop(A,.4),drop(A,-.02),drop(B,-.02),drop(B,.4)],q);
  }
  const under=outline.map(p=>[p[0],rise(p)-.4,p[1]]);
  for(const [a,b,c] of ShapeUtils.triangulateShape(outline.map(p=>new Vector2(...p)),[]))
    face([under[a],under[b],under[c]],soffit);
  const walls=inset(simplify(outline,.75),overhang);
  const top=eave+.35;
  for(const [a,b] of edges(walls)) {
    const side=strip(a,b),l=side.length;
    if(l<.3)continue;
    side.extrusion(-.3,l+.3,ground,floor,-.1,.45,stone);
    const n=max(1,Math.round(l/2.7)),bay=l/n;
    for(let i=0;i<n;i++) {
      const kind=(i*7+Math.round(l))%5===0?'wall':'lattice';
      side.surface(i*bay,(i+1)*bay,floor,top-.75,0,uv(kind));
    }
    side.extrusion(0,l,top-.75,top,-.05,.1,beam);
    detail(()=>{
      for(let i=0;i<=n;i++)side.extrusion(i*bay-.17,i*bay+.17,floor,top-.75,-.17,.17,column);
      side.extrusion(0,l,top-1.02,top-.9,0,.14,column);
    });
  }
  return {walls,top:max(...planes.flat().map(rise))};
}
