// The production avatar uses separate vertices at normal, colour and UV
// seams. Join only coincident points with identical bone weights. Reuse the
// resulting stencils in every pose. No extra skeleton or rebinding step.
import { Vector3 } from 'three';

function seamKey(attributes,i) {
  const {position:p,skinWeight:w,skinIndex:b}=attributes;
  let key=p.getX(i)+','+p.getY(i)+','+p.getZ(i);
  for(let k=0;k<4;k++) if (w.getComponent(i,k))
    key+='|'+b.getComponent(i,k)+':'+w.getComponent(i,k);
  return key;
}

function shade(mask,u,v) {
  const x=Math.max(0,Math.min(mask.width-1,u*mask.width-.5));
  const y=Math.max(0,Math.min(mask.height-1,v*mask.height-.5));
  const i=x|0,j=y|0;
  const line=k=>{
    const a=mask.pixels[k*mask.width+i],b=mask.pixels[k*mask.width+Math.min(i+1,mask.width-1)];
    return a+(b-a)*(x-i);
  };
  return (line(j)*(1-(y-j))+line(Math.min(j+1,mask.height-1))*(y-j))/255;
}

export function fabric(layer,level) {
  const {mesh,vertices,colours}=layer;
  const {slot,atlas}=mesh.userData.koopGarment??{};
  if (!mesh.isSkinnedMesh || !slot || !['full','ultra'].includes(level)) return layer;
  const attr=mesh.geometry.attributes;
  if (!attr.skinIndex || !attr.skinWeight) return layer;
  const unique=new Map(),count=[],dye=[],ids=[];
  const map=vertices.map((i,j)=>{
    const key=seamKey(attr,i);
    if (!unique.has(key)) {
      unique.set(key,ids.length);
      ids.push(i);
      dye.push(0,0,0);
      count.push(0);
    }
    const k=unique.get(key);
    const grain=atlas?shade(atlas,attr.uv.getX(i),attr.uv.getY(i)):1;
    count[k]++;
    for(let d=0;d<3;d++) dye[3*k+d]+=colours[3*j+d]*grain;
    return k;
  });
  for(let j=0;j<dye.length;j++) dye[j]/=count[Math.floor(j/3)];
  const index=[],edges=new Map(),n=ids.length,faces=[];
  const near=ids.map(()=>new Set());
  const point=i=>new Vector3().fromBufferAttribute(attr.position,ids[i]);
  function split(a,b,c,normal,u,v) {
    const key=Math.min(a,b)*n+Math.max(a,b);
    let e=edges.get(key);
    if (!e) {
      e={a,b,c,normal,middle:n+edges.size,copies:1};
      edges.set(key,e);
      near[a].add(b);near[b].add(a);
      for (let d=0;d<3;d++) dye.push((dye[3*a+d]+dye[3*b+d])*.5);
    } else {
      e.copies++;
      e.d=c;
      e.soft=e.normal.dot(normal)>.47;
    }
    if (atlas && e.copies===1) {
      const f=shade(atlas,(attr.uv.getX(vertices[u])+attr.uv.getX(vertices[v]))*.5,
        (attr.uv.getY(vertices[u])+attr.uv.getY(vertices[v]))*.5);
      for(let k=0;k<3;k++) dye[3*e.middle+k]=(colours[3*u+k]+colours[3*v+k])*.5*f;
    }
    return e.middle;
  }
  const refine=slot!=='feet' && (slot==='top' || level==='ultra');
  for(let j=0;j<layer.index.length;j+=3) {
    const u=layer.index[j],v=layer.index[j+1],w=layer.index[j+2];
    const a=map[u],b=map[v],c=map[w];
    if (a===b || b===c || a===c) continue;
    faces.push(a,b,c);
    if (!refine) continue;
    const A=point(a);
    const normal=point(b).sub(A).cross(point(c).sub(A)).normalize();
    const ab=split(a,b,c,normal,u,v),bc=split(b,c,a,normal,v,w),ca=split(c,a,b,normal,w,u);
    index.push(a,ab,ca,ab,b,bc,bc,c,ca,ca,ab,bc);
  }
  if (!faces.length) return layer;
  const skin=/^skin/i.test(layer.name);
  const common={...layer,vertices:ids,colours:dye,index:faces,rough:skin?.58:atlas?.69:.82};
  if (!refine) return common;

  // Keep seams on the original boundary. Limit the displacement from
  // the linear surface in world metres, including heavily bent poses.
  const pinned=new Set(),stencils=[];
  for(const e of edges.values()) {
    const {a,b,c,d,middle,soft,copies}=e;
    const curved=soft && copies===2;
    if (!curved) {pinned.add(a);pinned.add(b);}
    stencils.push([a,b,curved?c:a,curved?d:b,middle]);
  }
  const interior=near.flatMap((s,i)=>!pinned.has(i) && s.size>2 ? [[i,Array.from(s)]]:[]);
  const cap=skin?.0026:.004;
  function smooth(p) {
    const next=new Float32Array((n+stencils.length)*3);
    next.set(p);
    function limit(i,x,y,z) {
      const dist=x*x+y*y+z*z;
      const t=dist>cap*cap?cap/Math.sqrt(dist):1;
      next[3*i]+=t*x;next[3*i+1]+=t*y;next[3*i+2]+=t*z;
    }
    for (const [i,list] of interior) {
      const beta=list.length===3?3/16:3/(8*list.length);
      let x=0,y=0,z=0;
      for(const j of list) {
        x+=p[3*j]-p[3*i];y+=p[3*j+1]-p[3*i+1];z+=p[3*j+2]-p[3*i+2];
      }
      limit(i,beta*x,beta*y,beta*z);
    }
    for (const [a,b,c,d,i] of stencils) {
      for(let j=0;j<3;j++) next[i*3+j]=.5*(p[a*3+j]+p[b*3+j]);
      limit(i,(p[3*c]+p[3*d]-2*next[3*i])/8,(p[3*c+1]+p[3*d+1]-2*next[3*i+1])/8,
        (p[3*c+2]+p[3*d+2]-2*next[3*i+2])/8);
    }
    return next;
  }
  const border=slot==='top'?Array.from(edges.values()).filter(e=>e.copies===1).map(({a,b,middle})=>({
    a,b,middle,ka:seamKey(attr,ids[a]),kb:seamKey(attr,ids[b])
  })):undefined;
  return {...common,index,smooth,border};
}
