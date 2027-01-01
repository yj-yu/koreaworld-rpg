import {ShapeUtils,Vector2} from 'three';

// Apply the membrane in plan coordinates. All roof triangles sample
// the same plane, including the irregular edges of the two wings.
export function roofFinish(k,plan,y,finish){
  const uv=k.uv(finish);
  const p=plan.map(q=>new Vector2(...q));
  const edge=[...p].map((q,i)=>q.clone().sub(p[(i+1)%p.length]))
    .reduce((a,b)=>a.lengthSq()>b.lengthSq()?a:b).normalize();
  const xs=p.map(q=>q.dot(edge)),zs=p.map(q=>q.cross(edge));
  const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs);
  const uvAt=i=>[
    uv[1][0]+(uv[2][0]-uv[1][0])*(xs[i]-a)/(b-a),
    uv[1][1]+(uv[0][1]-uv[1][1])*(zs[i]-c)/(d-c),
  ];
  for(const [l,m,r] of ShapeUtils.triangulateShape(p,[])){
    const order=[l,r,m];
    k.face(order.map(i=>[p[i].x,y,p[i].y]),order.map(uvAt));
  }
}

// Clip the paving to the 10 m DEM cells and their diagonals. The path
// to 203 crosses a facet boundary and a single quad would float there.
function facets(plan,distance){
  const result=[];
  // Two earlier cuts can already meet at the same grid corner.
  function side(p){
    const d=distance(p);
    return Math.abs(d)<1e-7?0:d;
  }
  for(const poly of plan){
    const a=[],b=[];
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length],u=side(p),v=side(q);
      if(u<=0)a.push(p);
      if(u>=0)b.push(p);
      if(u*v<0){
        const mid=p.map((x,j)=>x+(q[j]-x)*u/(u-v));
        a.push(mid);
        b.push(mid);
      }
    }
    if(a.length>2)result.push(a);
    if(b.length>2)result.push(b);
  }
  return result;
}

export function paving(k,w,site,ground){
  // Fit inside the existing canopy and behind the nearest road edge.
  // The oblique driveway on 202 limits the apron to the first metre.
  const width=2.13,start=.412,end=site.number===202?1.43:3.39;
  const point=([u,v])=>w.p(w.length/2+u,0,v);
  const world=p=>{
    const [x,,z]=point(p);
    return site.world(x,z);
  };
  const corners=k.rect(-width,width,start,end);
  let pieces=[corners];
  for(const f of [([x])=>x,([,z])=>z,([x,z])=>x+z]){
    const values=corners.map(p=>f(world(p)));
    for(let l=Math.ceil(Math.min(...values)/10)*10;l<Math.max(...values);l+=10)
      pieces=facets(pieces,p=>f(world(p))-l);
  }
  const texture=site.number>=205?'paving':'apron';
  const uv=([u,v])=>k.uv(texture,.5+.5*u/width,1,(v-start)/(end-start),0)[0];
  const level=(p,h)=>{
    const q=point(p);
    q[1]=ground(q)+h;
    return q;
  };
  const top=p=>level(p,.019);
  for(const poly of pieces){
    for(let j=1;j<poly.length-1;j++){
      const tri=[poly[0],poly[j],poly[j+1]];
      k.face(tri.map(top),tri.map(uv));
    }
    for(let j=0;j<poly.length;j++){
      const a=poly[j],b=poly[(j+1)%poly.length];
      if((a[1]===b[1]&&a[1]===end)||(a[0]===b[0]&&Math.abs(a[0])===width))
        k.face([top(a),level(a,-.03),level(b,-.03),top(b)],k.uv(texture,0,.02));
    }
  }
}
