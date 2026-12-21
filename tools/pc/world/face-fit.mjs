// The web face generator samples the head at attachment vertices. On
// coarse heads a nose or cheek ridge can still cut through the interior
// of a triangle. Fit just the PC accessories, once per source model.
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function surface(points) {
  const [a,b,c]=points,area=cross(a,b,c);
  if (Math.abs(area)<1e-11) return;
  const min=k=>Math.min(a[k],b[k],c[k]),max=k=>Math.max(a[k],b[k],c[k]);
  if (area<0) points=[a,c,b];
  const slopeX=((b[2]-a[2])*(c[1]-a[1])-(c[2]-a[2])*(b[1]-a[1]))/area;
  const slopeY=((c[2]-a[2])*(b[0]-a[0])-(b[2]-a[2])*(c[0]-a[0]))/area;
  return {points,x:min(0),X:max(0),y:min(1),Y:max(1),
    depth:p=>a[2]+(p[0]-a[0])*slopeX+(p[1]-a[1])*slopeY};
}

// The difference of the two depths is affine over their intersection.
// Its minimum occurs at a clipped polygon vertex, even between samples.
function clearance(tri,skin) {
  const a=surface(tri);
  if (!a) return Infinity;
  let best=Infinity;
  for (const b of skin) {
    if (a.x>b.X || a.X<b.x || a.y>b.Y || a.Y<b.y) continue;
    let poly=a.points;
    for (let i=0;i<3 && poly.length;i++) {
      const u=b.points[i],v=b.points[(i+1)%3],next=[];
      let p=poly[poly.length-1],d=cross(u,v,p);
      for (const q of poly) {
        const e=cross(u,v,q);
        if ((d<0)!==(e<0)) {
          const t=d/(d-e);
          next.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);
        }
        if (e>=0) next.push(q);
        p=q; d=e;
      }
      poly=next;
    }
    for (const p of poly) best=Math.min(best,a.depth(p)-b.depth(p));
  }
  return best;
}

const lip=[-1,-.5,0,.5,1].map(smile=>[0,1,smile]);
const eye=[-.0045,0,.0045].flatMap(x=>[.08,.5,1].map(open=>[x,open,0]));
const still=[[0,1,0]];
function changed([x,y,z],marker,[shift,open,smile]) {
  if (marker>=20) y+=smile*.0075*(((marker-23)/3)**2-.35);
  else if (marker>5) { x+=shift; y=marker-10+(y-(marker-10))*open; }
  return [x,y,z];
}

// Hair behind a jaw opening can be the first surface returned by a ray.
// Rebuild the cloth grid from eye, mouth and forward skin landmarks so
// the bottom hem bridges that opening instead of extending into the neck.
function drape(g,base,skin) {
  const {position:p,color:c,aCls:k,uv}=g.attributes,mask=[],lips=[],eyes=[];
  for (let i=base;i<p.count;i++) {
    if (k.getX(i)===8) mask.push(i);
    if (uv.getY(i)>15) lips.push(i);
    else if (uv.getY(i)>5) eyes.push(i);
  }
  if (!mask.length) return;
  if (mask.length!==13*8 || !eyes.length || !lips.length) throw Error('Unknown cloth grid');
  function middle(points,get) {
    const v=points.map(get);
    return (Math.min(...v)+Math.max(...v))/2;
  }
  const y=middle(eyes,i=>uv.getY(i)-10),x=middle(lips,i=>p.getX(i));
  const h=(y-middle(lips,i=>p.getY(i)))/.205;
  const front=skin.flatMap(s=>s.points).filter(v=>v[1]>=y-h*.235 && v[1]<=y+h*.04 && Math.abs(v[0]-x)<h*.18);
  if (h<.1 || h>.6 || !front.length) throw Error('Unknown head landmarks');
  const z=Math.max(...front.map(v=>v[2]));
  for (let row=0;row<8;row++) for (let col=0;col<13;col++) {
    const j=mask[13*row+col],u=(col-6)/6,t=Math.abs(u),v=row/7;
    const low=y-h*(.369-.069*t*t),high=y-h*(.08+.047*t);
    const fold=row===2 || row===5 ? -.003 : 0;
    p.setXYZ(j,x+u*h*(.205+.034*v),low+(high-low)*v,
      z+.004+h*(.014-.119*t**1.6-.084*(1-v)**2+fold));
    const shade=row===0 || row===7 ? .99 : fold ? .76 : .92;
    c.setXYZ(j,shade*.89,shade*.94,shade);
  }
}

export function fitFeatures(g,base,apply=true) {
  const {position:pos,uv,aCls:kind}=g.attributes;
  const at=i=>[pos.getX(i),pos.getY(i),pos.getZ(i)];
  const skin=[],extra=[],neighbours=new Map(),lift=new Map(),counts={};
  for (let i=0;i<g.index.count;i+=3) {
    const indices=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)];
    if (!indices.every(j=>(uv.getX(j)>>8)===5)) continue;
    if (indices.every(j=>j<base)) {
      if (!indices.every(j=>kind.getX(j)===1)) continue;
      const t=surface(indices.map(at));
      if (t) skin.push(t);
    } else if (indices.every(j=>j>=base)) extra.push(indices);
  }
  if (!skin.length) throw Error('Missing facial surface');
  if (apply) drape(g,base,skin);
  let min=Infinity,max=0;
  for (const ids of extra) {
    const k=kind.getX(ids[0]),tag=uv.getY(ids[0]);
    const poses=tag>=20?lip:tag>5?eye:still;
    const name=k===8?'mask':k===7?'glasses':k===6?'cheeks':tag>=20?'mouth':'eyes';
    const margin=k===8?.003:k===7?.0015:.0006;
    const count=counts[name]??={samples:0,leaks:0,min:Infinity};
    for (const pose of poses) {
      const distance=clearance(ids.map(j=>changed(at(j),uv.getY(j),pose)),skin);
      if (!Number.isFinite(distance)) continue;
      count.samples++;
      if (distance<0) count.leaks++;
      count.min=Math.min(count.min,distance);
      min=Math.min(min,distance);
      if (distance<margin) {
        for (const j of ids) lift.set(j,Math.max(lift.get(j)??0,margin-distance));
      }
    }
    for (const j of ids) {
      if (!neighbours.has(j)) neighbours.set(j,new Set());
      for (const l of ids) if (j!==l) neighbours.get(j).add(l);
    }
  }
  if (apply) {
    // Propagate a little of any rise into its neighbours to avoid spikes.
    // Keep the glints at the front of their moving pupil disks.
    const eyeRise=Math.max(0,...[...lift].filter(([j])=>uv.getY(j)>5 && uv.getY(j)<15).map(([,v])=>v));
    for (const [j,links] of neighbours) {
      const tag=uv.getY(j);
      const smooth=Math.max(0,...[...links].map(i=>lift.get(i)??0))*.56;
      const dz=tag>5 && tag<15 ? eyeRise : Math.max(lift.get(j)??0,smooth);
      if (!Number.isFinite(dz) || dz>.035) throw Error('Unexpected face clearance');
      if (dz) pos.setZ(j,pos.getZ(j)+dz);
      max=Math.max(max,dz);
    }
  }
  return {min,max,counts};
}
