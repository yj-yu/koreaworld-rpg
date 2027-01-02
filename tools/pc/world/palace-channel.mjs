// Near-only geometry beneath the surveyed bridges. Keep the original
// layout, approach and physical walk surfaces. The world tile is intact
// until the render worker has both this lining and an exact fit.
import * as T from 'three';

export function planChannel(layout,row,heightAt,origin) {
  const {patch:{x,z,c,s},channel:[half,span,depth],buckets:{brook}}=layout;
  const length=Math.max(...brook.map(([m])=>Math.abs(m.elements[12])+.5*m.elements[0]))-.09;
  const width=span-.16;
  if (Math.abs(length-half-14.62)>.01 || width<1 || !Number.isFinite(origin.y))
    throw Error('Unsupported bridge bounds');
  const {tile:[tx,tz]}=row;
  const delta=(u,v)=>heightAt(x+u*c+v*s,z-u*s+v*c)-origin.y;
  const cut=[tx,tz,(tz*1000-z)*100,(x-tx*1000)*100,length*100,width*100,
    (tz*1000-row.z)*100,(row.x-tx*1000)*100,origin.hostY*100,-row.ry*180/Math.PI];
  // Sample both banks and both returns on the real terrain mesh. A
  // crossing can be pitched steeply, but the water must stay level.
  const sides=[];
  let level=delta(0,0)-.8*depth;
  for (const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    const end=u?length:width,r=u?width:length;
    const count=Math.ceil(end*2/.24);
    const top=[];
    for (let i=0;i<=count;++i) {
      const t=(2*i/count-1)*end;
      const y=delta(t*u+v*r,t*v-u*r);
      top.push(y);
      level=Math.min(level,y-.16);
    }
    sides.push({u,v,end,r,top});
  }
  if (!cut.every(Number.isFinite) || !Number.isFinite(level) || Math.abs(level)>10 ||
      sides.some(({top})=>top.some(y=>!Number.isFinite(y) || y-level>8)))
    throw Error('Unfitted bridge wall');
  return {cut,level,sides,c,s,width,length,half,span};
}

// Keep the depth channel and current used by the shared lake shader.
// Store flow in map east/south metres per second for continuous phase.
function depthAt(x,z,{width,length,half}) {
  const edge=Math.min(width-Math.abs(z),length-Math.abs(x));
  const ripple=.039*Math.cos(2.4*x+z)+.012*Math.sin(3.2*z-x);
  return .18+.26*Math.min(1,Math.max(0,edge*.59))+
    .038*Math.max(0,1-Math.abs(x)/(half*1.8))+ripple;
}
function sheets(plan) {
  const {width,length,level,c,s,half}=plan;
  const nx=72,nz=20;
  const positions=[],flow=[],depth=[],bed=[],colour=[],idx=[];
  for (let i=0;i<=nx;++i) for (let j=0;j<=nz;++j) {
    const x=(i*2/nx-1)*length,z=(j*2/nz-1)*width;
    const d=depthAt(x,z,plan);
    const edge=Math.min(1,Math.max(0,(width-Math.abs(z))*.9));
    const throat=Math.exp(-.25*(Math.abs(x)-half)**2);
    const speed=(.11+.1*throat)*edge;
    const wash=.021*Math.sin(.57*x)*edge;
    flow.push(speed*c+wash*s,-speed*s+wash*c);
    depth.push(d,0);
    positions.push(x,level,z);
    bed.push(x,level-d,z);
    const shade=.87+.17*Math.sin(x*1.53+z*2.3)+.19*Math.cos(x*.49-z*2.75);
    colour.push(.139*shade,.124*shade,.082*shade);
    if (i<nx && j<nz) {
      const a=i*(nz+1)+j,b=a+nz+1;
      idx.push(a,a+1,b+1,a,b+1,b);
    }
  }
  return {positions,flow,depth,bed,colour,idx};
}

// Find the three remaining supports on each exposed survey face. Read
// the lower outline after undoing the original crossfall. Only extend
// the footings under the existing courses. Leave both real arches open.
export function foundations(group,survey,{half,span,width}) {
  const inv=group.matrixWorld.clone().invert();
  const align=inv.clone().multiply(group.parent.matrixWorld);
  const normal=new T.Vector3(0,1,0).transformDirection(align);
  const dx=-normal.x/normal.y,dz=-normal.z/normal.y;
  const n=320,d=span*2/n;
  const sides=[1,-1].map(()=>Array.from({length:n+1},()=>({low:Infinity,x:0})));
  const edge=(a,b)=>{
    if (a.z>b.z) [a,b]=[b,a];
    if (b.z<=a.z || Math.max(Math.abs(a.x),Math.abs(b.x))<half*.62) return;
    const last=Math.min(n,Math.floor((b.z+span)/d));
    for (let j=Math.max(0,Math.ceil((a.z+span)/d));j<=last;++j) {
      const f=(j*d-span-a.z)/(b.z-a.z),x=a.x+(b.x-a.x)*f;
      if (Math.abs(x)<half*.62) continue;
      const p=sides[x>0?0:1][j],y=a.y+(b.y-a.y)*f;
      if (y<p.low) {
        p.low=y;
        p.x=Math.abs(x);
      }
    }
  };
  survey.getRoot().listScenes()[0].traverse(node=>{
    const toLocal=inv.clone().multiply(new T.Matrix4().fromArray(node.getWorldMatrix()));
    for (const prim of node.getMesh()?.listPrimitives()??[]) {
      const verts=prim.getAttribute('POSITION'),indices=prim.getIndices().getArray();
      const at=Array.from({length:verts.getCount()},(_,i)=>{
        const v=new T.Vector3().fromArray(verts.getElement(i,[])).applyMatrix4(toLocal);
        v.y-=dx*v.x+dz*v.z;
        return v;
      });
      for (let j=0;j<indices.length;j+=3) {
        const a=at[indices[j]],b=at[indices[j+1]],c=at[indices[j+2]];
        edge(a,b);edge(b,c);edge(c,a);
      }
    }
  });
  const median=arr=>arr.sort((a,b)=>a-b)[arr.length>>1];
  function seat(line,id) {
    const inRange=j=>id ? (j/n*2-1)*id>=.34 && (j/n*2-1)*id<.97 : Math.abs(j/n*2-1)<.31;
    const scan=line.filter((v,j)=>inRange(j) && Number.isFinite(v.low));
    if (scan.length<8) throw Error('Missing bridge supports');
    const low=Math.min(...scan.map(v=>v.low));
    let a=0,b=-1,start=0;
    for (let j=0;j<=n;++j) {
      if (!inRange(j) || line[j].low>low+.12) start=j+1;
      else if (j-start>b-a) { a=start;b=j; }
    }
    if (b-a<3) throw Error('Detached survey footing');
    const points=line.slice(a,b+1);
    return {a:a*d-span,b:b*d-span,y:median(points.map(v=>v.low)),x:median(points.map(v=>v.x))};
  }
  return [-1,0,1].map(id=>{
    const [p,q]=sides.map(line=>seat(line,id));
    const a=id===-1 ? -width-.02 : Math.max(p.a,q.a)+.018;
    const b=id===1 ? width+.02 : Math.min(p.b,q.b)-.018;
    const west=-q.x+.12,east=p.x-.12,y=Math.max(p.y,q.y)+.10;
    if (!(a+.09<b && west<0 && east>0 && [y,dx,dz].every(Number.isFinite)))
      throw Error('Bridge support overlap');
    return {a,b,west,east,y,dx,dz};
  });
}

// A single lining mesh holds the stone courses, their dark joints,
// the bed and the individual river stones. Keep UV0 nondegenerate for
// tangent construction. UV1 holds the waterline and bed mask.
export function channelGeometry(plan,feet) {
  const {width,length,level,sides}=plan;
  const {positions,flow,depth,bed,colour,idx}=sheets(plan);
  const geom=(p,c,uv,indices)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    if (c) g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  };
  const water=geom(positions,null,depth,idx);
  water.setAttribute('uv1',new T.Float32BufferAttribute(flow,2));
  const chart=[];
  for (let i=0;i<bed.length;i+=3) chart.push(bed[i],bed[i+2]);
  const paint=depth.map((x,i)=>i%2 ? 1 : -x);
  let seed=175;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ink=[.078,.066,.048];
  function quad(a,b,c,d,tint) {
    const i=bed.length/3;
    for (const p of [a,b,c,d]) {
      bed.push(...p);
      colour.push(...tint);
      paint.push(p[1]-level,0);
    }
    chart.push(0,0,1,0,1,1,0,1);
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  const floor=level-.68;
  function wall(x,z,u,v,run,roof,face) {
    const at=(t,y,r)=>[x+t*u-v*r,y,z+t*v+u*r];
    const height=t=>Math.max(floor+.04,roof(t));
    const count=Math.ceil(run/.25);
    let high=floor;
    for (let i=0;i<count;++i) {
      const a=run*i/count,b=run*(i+1)/count,l=height(a),h=height(b);
      high=Math.max(high,l,h);
      quad(at(a,floor,0),at(b,floor,0),at(b,h,0),at(a,l,0),ink);
      if (face) quad(at(a,l,0),at(b,h,0),at(b,h,-.09),at(a,l,-.09),ink);
    }
    // Use narrow real bevels, staggered joints and slightly uneven
    // courses. A back face at the terrain edge seals every joint.
    let row=0;
    for (let base=floor;base<high-.04;++row) {
      const rise=.255+.088*rand();
      let left=0;
      while (left<run) {
        const block=left===0 && row%2 ? .415 : .68+.46*rand();
        const right=run-left<block+.29?run:left+block;
        const a=left+.005,b=right-.005;
        left=right;
        const y=base+.004;
        const h=t=>Math.min(height(t),base+rise)-.003;
        if (Math.max(h(a),h(b))-y<.04) continue;
        const top=t=>Math.max(y+.038,h(t));
        const tint=.76+.39*rand();
        const albedo=[.315*tint,.282*tint,.232*tint];
        const lip=.043+.018*rand();
        const ring=(k,d)=>[at(a+k,y+k,d),at(b-k,y+k,d),at(b-k,top(b)-k,d),at(a+k,top(a)-k,d)];
        const back=ring(0,-.025),rim=ring(0,lip-.012),front=ring(.012,lip);
        quad(...front,albedo);
        for (let i=0;i<4;++i) {
          const j=(i+1)%4;
          quad(back[i],back[j],rim[j],rim[i],albedo);
          quad(rim[i],rim[j],front[j],front[i],albedo);
        }
      }
      base+=rise;
    }
  }
  for (const {u,v,end,r,top} of sides) {
    wall(-u*end+v*r,-v*end-u*r,u,v,2*end,t=>{
      const k=t*(top.length-1)/(2*end),i=Math.min(top.length-2,Math.floor(k));
      return top[i]+(top[i+1]-top[i])*(k-i)+.045;
    },true);
  }
  for (const {a,b,west,east,y,dx,dz} of feet) {
    const H=(x,z)=>y+dx*x+dz*z;
    wall(east,b,0,-1,b-a,t=>H(east,b-t));
    wall(west,a,0,1,b-a,t=>H(west,a+t));
    wall(east,a,-1,0,east-west,t=>H(east-t,a));
    wall(west,b,1,0,east-west,t=>H(west+t,b));
    quad([west,H(west,a),a],[west,H(west,b),b],[east,H(east,b),b],[east,H(east,a),a],ink);
  }
  const stone=new T.IcosahedronGeometry(1,0),p=stone.attributes.position;
  for (let j=0;j<480;++j) {
    const x=(2*rand()-1)*(length-.15);
    const z=(rand()>.5?1:-1)*(width-.13)*(1-rand()**3);
    const y=level-depthAt(x,z,plan);
    const r=.025+.112*rand()**2,h=r*(.42+.36*rand()),s=.62+.66*rand();
    for (let i=0;i<p.count;++i) {
      chart.push(+(i%3===1),+(i%3===2));
      idx.push(bed.length/3);
      const dy=y+p.getY(i)*h;
      bed.push(x+p.getX(i)*r,dy,z+p.getZ(i)*r*.8);
      colour.push(.215*s,.189*s,.134*s);
      paint.push(dy-level,1);
    }
  }
  stone.dispose();
  const lining=geom(bed,colour,chart,idx);
  lining.setAttribute('uv1',new T.Float32BufferAttribute(paint,2));
  return {water,lining};
}
