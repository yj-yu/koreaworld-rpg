// Fit accessories to the original moving cloth. The source hoodie is
// closed across the chest, with no skin seam at the base of the neck.
// Establish barycentric anchors at fitting time, not on every animation tick.
import { Vector3 } from 'three';

const tau=Math.PI*2;
const point=(p,i)=>new Vector3().fromArray(p,3*i);
const mix=(a,b,t)=>a+t*(b-a);

function projection(layer,anchor) {
  const {vertices,mesh,index,smooth}=layer;
  const raw=new Float32Array(vertices.length*3),v=new Vector3();
  for(let i=0;i<vertices.length;i++)
    mesh.getVertexPosition(vertices[i],v).applyMatrix4(mesh.matrixWorld).toArray(raw,3*i);
  const p=smooth(raw),inv=anchor.matrixWorld.clone().invert();
  const local=Array.from({length:p.length/3},(_,i)=>point(p,i).applyMatrix4(inv).multiplyScalar(1000));
  const faces=[];
  for(let i=0;i<index.length;i+=3) {
    const a=index[i],b=index[i+1],c=index[i+2],q=local[a],r=local[b],s=local[c];
    if (Math.min(q.z,r.z,s.z)<-95 || Math.max(q.y,r.y,s.y)<-375) continue;
    const x1=r.x-q.x,y1=r.y-q.y,x2=s.x-q.x,y2=s.y-q.y,det=x1*y2-y1*x2;
    if (Math.abs(det)>.01) faces.push({a,b,c,q,r,s,x1,y1,x2,y2,det});
  }
  function pin(x,y) {
    let best=-75,hit;
    for(const {a,b,c,q,r,s,x1,y1,x2,y2,det} of faces) {
      const u=((x-q.x)*y2-(y-q.y)*x2)/det;
      const v=((y-q.y)*x1-(x-q.x)*y1)/det;
      if (u<-.00001 || v<-.00001 || u+v>1.00001) continue;
      const w=1-u-v,z=q.z*w+r.z*u+s.z*v;
      if (z<=best) continue;
      best=z;
      hit=p=>point(p,a).multiplyScalar(w).addScaledVector(point(p,b),u).addScaledVector(point(p,c),v);
    }
    return hit;
  }
  return {pin,local};
}

// Reuse a continuous radial frame. Emit the same winding on the left
// and right, even as the garment bends or the camera passes the shoulder.
function tube(layer,rows,sides,closed=false) {
  const {index,colours}=layer,base=colours.length/3,n=rows.length;
  const id=(i,j)=>base+(i%n)*sides+j%sides;
  for(let i=0;i<n;i++) for(let j=0;j<sides;j++) {
    if (closed || i+1<n) {
      const a=id(i,j),b=id(i,j+1),c=id(i+1,j),d=id(i+1,j+1);
      index.push(a,b,c,c,b,d);
    }
    const grain=rows[i].braid?1+.115*Math.sin(tau*j*3/sides+i*1.45):1;
    for(const c of rows[i].dye) colours.push(Math.min(1,c*grain));
  }
  return (data,centre,perpendicular,scale)=>{
    const u=perpendicular.clone(),delta=new Vector3(),v=new Vector3(),q=new Vector3();
    for(let i=0;i<n;i++) {
      const prev=closed?centre[(i+n-1)%n]:centre[Math.max(0,i-1)];
      const next=closed?centre[(i+1)%n]:centre[Math.min(n-1,i+1)];
      delta.subVectors(next,prev).normalize();
      if (closed) u.copy(perpendicular);
      v.crossVectors(delta,u).normalize();
      u.crossVectors(v,delta).normalize();
      for(let j=0;j<sides;j++) {
        const a=tau*j/sides,r=rows[i].radius*scale;
        q.copy(centre[i]).addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a))
          .toArray(data,3*id(i,j));
      }
    }
  };
}

// The cords rest on the chest. Their progressively looser ends follow the
// original cyclic walk or run with a short lag and stay anchored at the eyelets.
export function fitHood(layer,anchor,level) {
  const item=layer.mesh.userData.koopGarment;
  if (item?.id!=='m-casualhoodie-top' || !anchor || !layer.smooth || layer.collar ||
      layer.trim || !['full','ultra'].includes(level)) return;
  const {pin,local}=projection(layer,anchor);
  const ultra=level==='ultra',all=[],sides=ultra?12:8;
  const draw=(x,y,rest)=>({...rest,pin:pin(x,y)});
  const metal=[.22,.194,.154],cord=[.62,.55,.423],edge=[.07,.065,.054];
  const base=layer.colours.slice(0,3),dye=base.map(c=>c*1.27+.022);
  for(const sign of [-1,1]) {
    const x=sign*28,y=-168;
    const segments=ultra?30:18;
    const eyelet=Array.from({length:segments},(_,i)=>{
      const a=tau*i/segments;
      return draw(x+Math.cos(a)*4.35,y+Math.sin(a)*4.35,{dye:metal,radius:1.12,lift:1.15});
    });
    const rows=[],steps=ultra?42:31;
    for(let i=0;i<=steps;i++) {
      const t=i/steps;
      const radius=i===0 ? 2.45 : i===steps ? .16 : t>.88 ? 2.65 : 2.47;
      const braid=t<=.88;
      const dy=-(sign<0?145:127)*t;
      const dx=sign*(Math.sin(t*5.2)*3-3*t)+1.7*Math.sin(7*t)*t;
      rows.push(draw(x+dx,y+dy,{t,dye:braid?cord:i===steps?edge:metal,radius,braid,
        lift:i===0?-.2:4.7+3.8*Math.pow(t,4)+1.9*Math.exp(-((t-.09)**2)/.008)}));
    }
    all.push({eyelet:true,rows:eyelet,closed:true,sides:ultra?10:7},{rows,sides});
  }
  // A subtle raised topstitch along the front of the folded hood.
  const stitches=[];
  for(let i=0;i<=48;i++) {
    const x=mix(-77,77,i/48);
    stitches.push(draw(x,-181+11*(x/77)**2,{dye,radius:i===0 || i===48 ? .18 : .68,lift:.26}));
  }
  all.push({rows:stitches,sides:ultra?6:4});
  const west=pin(-46,-215),east=pin(46,-215),top=pin(0,-174),bottom=pin(0,-287);
  if (!west || !east || !top || !bottom || all.some(g=>g.rows.some(row=>!row.pin))) return;
  // Shade the recessed inside of the hood and the fold below it. The
  // source dye, silhouette and body weights still belong to the wardrobe.
  for(let i=0;i<local.length;i++) {
    const p=local[i],neck=Math.hypot(p.x,(p.z+98)*1.28);
    const under=Math.exp(-((p.y+173)**2)/950-(neck**2)/5000);
    const fold=Math.exp(-((p.y+180)**2)/140-(p.x**2)/6600-((p.z+25)**2)/270);
    for(let j=0;j<3;j++) layer.colours[i*3+j]*=1-.65*under-.22*fold;
  }
  const {smooth}=layer;
  layer.hood=all.map(group=>{
    const start=layer.colours.length/3;
    group.emit=tube(layer,group.rows,group.sides,group.closed);
    return {start,count:group.rows.length,sides:group.sides};
  });
  layer.smooth=raw=>{
    const p=smooth(raw),out=new Float32Array(layer.colours.length);
    out.set(p);
    const right=east(p).sub(west(p)).normalize();
    const z=right.clone().cross(top(p).sub(bottom(p))).normalize();
    const up=z.clone().cross(right);
    const mm=new Vector3().setFromMatrixColumn(anchor.matrixWorld,1).length()*.001;
    const motion=item.action==='run' ? 1 : item.action==='walk' ? .48 : 0;
    for(const {rows,eyelet,emit} of all) {
      const line=rows.map(({pin,t,lift})=>{
        let dx=0;
        if (motion && t>0) {
          const cycle=tau*item.phase-1.8*t;
          dx+=motion*7*t*t*Math.sin(cycle);
          lift+=motion*t*t*(3+2.5*Math.cos(2*cycle));
        }
        return pin(p).addScaledVector(right,dx*mm).addScaledVector(z,lift*mm);
      });
      emit(out,line,eyelet?z:rows===stitches?up:right,mm);
    }
    return out;
  };
}
