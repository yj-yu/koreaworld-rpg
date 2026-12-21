// Weave thin ribbons along the exact flow UVs the original hair shader
// uses. Adjacent triangles intersect the same isolines. Width, dye and
// lift depend on strand number, never on the animation frame.
import { BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,
  DoubleSide,Vector3 } from 'three';

// Relax the long clumps once more, without adding vertices along every
// strand. Work on the welded shell so UV islands keep the same contour.
// Keep the part, brow and glasses in the original fitting.
function fall(points,adjacent,eye) {
  const ramp=x=>Math.max(0,Math.min(1,x))**2*(3-2*Math.max(0,Math.min(1,x)));
  const edge=new Vector3();
  for(let i=0;i<points.length;i++) {
    const v=points[i],x=v.x-eye[0],y=v.y-eye[1],z=v.z-eye[2];
    const down=ramp((.023-y)/.176);
    const side=ramp((Math.abs(x)-.066)/.031);
    const loose=ramp((.094-y)/.115)*side;
    const curl=Math.sin(y*32+x*13+z*24);
    const front=side*ramp((z+.035)/.063)*ramp((.058-y)/.115);
    edge.set(-x*.042*down+.0042*loose*curl,
      -.009*front+.003*down*Math.sin(z*78+x*15),
      -.021*front+.0049*down*Math.sin(y*31-x*19));
    v.add(edge);
  }
  const rest=points.map(p=>p.clone());
  for(let i=0;i<rest.length;i++) {
    const ring=adjacent[i],v=rest[i];
    if (ring.size<3) continue;
    edge.set(0,0,0);
    for(const k of ring) edge.add(rest[k]);
    const amount=.13+.18*ramp((eye[1]-v.y+.04)/.086);
    edge.multiplyScalar(1/ring.size).sub(v).multiplyScalar(amount).clampLength(0,.00195);
    points[i].add(edge);
  }
}

// Subdivide the original rigid lock once. UV seams share their curve in
// space but retain separate dye and direction coordinates. The three
// millimetre bound protects the eye line, ears and hat fit.
export function comb(mesh,eye) {
  const g=mesh.geometry,{position:p,uv}=g.attributes;
  if (mesh.isSkinnedMesh || !uv || !g.index || !mesh.material?.map?.image?.data || p.count>8000) return;
  const slots=new Map(),points=[],ids=[],near=[],edgeMap=new Map();
  const coords=[],indices=[],lookup=new Map();
  for(let i=0;i<p.count;i++) {
    const v=new Vector3().fromBufferAttribute(p,i);
    const key=v.toArray().map(x=>Math.round(50000*x)).join(',');
    if (!slots.has(key)) {
      slots.set(key,points.length);
      points.push(v);near.push(new Set());
    }
    ids.push(slots.get(key));
    coords.push(uv.getX(i),uv.getY(i));
  }
  const base=points.length;
  const pair=(a,b,n)=>Math.min(a,b)*n+Math.max(a,b);
  function middle(i,j,k) {
    const a=ids[i],b=ids[j],c=ids[k],edge=pair(a,b,base);
    let row=edgeMap.get(edge);
    if (!row) {
      row={a,b,far:[],id:base+edgeMap.size};
      edgeMap.set(edge,row);
      near[a].add(b);near[b].add(a);
    }
    row.far.push(c);
    const key=pair(i,j,p.count);
    if (!lookup.has(key)) {
      lookup.set(key,ids.length);
      ids.push(row.id);
      coords.push(.5*(uv.getX(i)+uv.getX(j)),.5*(uv.getY(i)+uv.getY(j)));
    }
    return lookup.get(key);
  }
  for(let i=0;i<g.index.count;i+=3) {
    const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2);
    const ab=middle(a,b,c),bc=middle(b,c,a),ca=middle(c,a,b);
    indices.push(a,ab,ca,ab,b,bc,bc,c,ca,ca,ab,bc);
  }
  const limit=(v,d)=>v.clone().add(d.clampLength(0,.003));
  const pin=near.map(()=>[]),next=[];
  for(const {a,b,far,id} of edgeMap.values()) {
    const centre=points[a].clone().lerp(points[b],.5);
    if (far.length!==2) {
      pin[a].push(b);pin[b].push(a);
      next[id]=centre;
    } else {
      const d=points[far[0]].clone().add(points[far[1]]).addScaledVector(centre,-2);
      next[id]=limit(centre,d.multiplyScalar(1/8));
    }
  }
  for(let i=0;i<base;i++) {
    const ring=pin[i].length?pin[i]:Array.from(near[i]),v=points[i];
    if (ring.length<2) {next[i]=v;continue;}
    const d=new Vector3();
    for(const j of ring) d.add(points[j]);
    d.addScaledVector(v,-ring.length);
    next[i]=limit(v,d.multiplyScalar((ring.length===2?.25:.375)/ring.length));
  }
  if (eye) {
    const adjacent=next.map(()=>new Set());
    for(let i=0;i<indices.length;i+=3) for(let j=0;j<3;j++) {
      const a=ids[indices[i+j]],b=ids[indices[i+(j+1)%3]];
      adjacent[a].add(b);adjacent[b].add(a);
    }
    fall(next,adjacent,eye);
  }
  const pos=new Float32Array(ids.length*3);
  ids.forEach((id,i)=>next[id].toArray(pos,i*3));
  const out=new BufferGeometry();
  out.setAttribute('position',new Float32BufferAttribute(pos,3));
  out.setAttribute('uv',new Float32BufferAttribute(coords,2));
  out.setIndex(indices);
  out.computeVertexNormals();
  const normal=out.attributes.normal,temp=new Vector3(),sum=next.map(()=>new Vector3());
  ids.forEach((id,i)=>sum[id].add(temp.fromBufferAttribute(normal,i)));
  ids.forEach((id,i)=>sum[id].normalize().toArray(normal.array,i*3));
  mesh.geometry=out;
}

// Continue only open, downward-facing tips. Intersections shared by two
// triangles and the hairline along the forehead must remain untouched.
// Use the last ribbon segment as the tangent. End lengths and curls vary
// across locks but stay fixed for the entire life of a fitted head.
function taperEnds(pos,normals,colors,index,ends,below) {
  const left=new Vector3(),right=new Vector3(),root=new Vector3(),mid=new Vector3();
  const forward=new Vector3(),normal=new Vector3(),spread=new Vector3(),side=new Vector3(),p=new Vector3();
  for (const [i,[back,id]] of ends) {
    if (i<0 || back<0) continue;
    left.fromArray(pos,3*i);right.fromArray(pos,3*(i+1));
    root.copy(left).lerp(right,.5);
    if (root.y>below) continue;
    mid.fromArray(pos,back*3).lerp(p.fromArray(pos,(back+1)*3),.5);
    forward.subVectors(root,mid).normalize();
    if (forward.y>-.23) continue;
    normal.fromArray(normals,3*i).add(p.fromArray(normals,3*(i+1))).normalize();
    spread.subVectors(right,left).multiplyScalar(.5);
    side.copy(spread).normalize();
    const lock=.5+.5*Math.sin(id*.29+root.x*29+root.z*44);
    const seed=.5+.5*Math.sin(id*4.72+i*1.66);
    const length=.003+.014*lock*lock+.009*seed;
    const lean=.44*Math.sin(id*.22+root.z*61)+.15*Math.sin(id*3.9), tip=.13+.27*Math.sin(id*21.13);
    let prev=i;
    for(let j=1;j<=4;j++) {
      const t=j/4, w=1-.95*t*t, next=pos.length/3;
      mid.copy(root).addScaledVector(forward,length*t)
        .addScaledVector(side,length*lean*t*t)
        .addScaledVector(normal,length*tip*t*t);
      mid.y-=length*.22*t*t;
      for (const sign of [-1,1]) {
        p.copy(mid).addScaledVector(spread,sign*w);
        pos.push(p.x,p.y,p.z);
        p.copy(normal).addScaledVector(side,sign*.44).normalize();
        normals.push(p.x,p.y,p.z);
        for (let k=0;k<3;k++) colors.push(Math.min(1,colors[3*i+k]*(1+.27*t)));
      }
      index.push(prev,next,prev+1,prev+1,next,next+1);
      prev=next;
    }
    if (pos.length>3000000) throw Error('Invalid strand count');
  }
}

export function weave(mesh,level,lined=false) {
  const below=lined?.048:-.03;
  const under=new Map(),inside=[],back=[],dim=[],reverse=[];
  const g=mesh.geometry,{position:p,normal:n,uv}=g.attributes;
  if (!uv || !n || mesh.isSkinnedMesh || !g.index || !mesh.material?.map?.image?.data) return;
  const texture=mesh.material.map.image;
  const density=level==='ultra'?1760:level==='full'?720:240;
  const pos=[],normals=[],colors=[],index=[];
  const tips=new Map();
  function open(i,j,id) {
    const k=ends[i]&~1;
    if (tips.has(k)) tips.set(k,[-1,id]);
    else tips.set(k,[ends[j]&~1,id]);
  }
  const dye=mesh.material.color;
  const a=new Vector3(),b=new Vector3(),na=new Vector3(),nb=new Vector3();
  const v=new Vector3(),tangent=new Vector3(),lateral=new Vector3();
  const point=(i,j,t,v,attr)=>{
    const f=(t-uv.getX(i))/(uv.getX(j)-uv.getX(i));
    v.fromBufferAttribute(attr,i).lerp(temp.fromBufferAttribute(attr,j),f);
  };
  const temp=new Vector3();
  const order=[0,1,2],joints=new Map(),span=p.count;
  const edge=new Vector3(),opposite=new Vector3(),ends=[0,0,0,0];
  // Neighbouring triangles cross the exact same strand at their common
  // edge. Reuse its two vertices and bisect the turn to avoid cracks.
  function joint(i,j,t,id,point,normal,width,lift,color,at) {
    const travel=(t-uv.getX(i))/(uv.getX(j)-uv.getX(i));
    const along=uv.getY(i)+travel*(uv.getY(j)-uv.getY(i));
    // Lock the root and tip to the original part. Individual fibres arc
    // slightly away from it in between, varying by strand and lock. Work
    // in UV space so the two sides of a shared edge remain coincident.
    const arc=Math.sin(Math.PI*Math.max(0,Math.min(1,along)));
    const wave=Math.sin(along*8.5+id*.13+Math.sin(id*4.51)*.41);
    const swing=arc*(.44+.56*wave);
    const free=level!=='mini' && (id%37===3 || id%43===5);
    lift+=arc*(free?.0039:.00076)*(1+.42*wave);
    width*=1-.36*Math.pow(Math.max(0,Math.min(1,along)),6);
    // V follows the source hair direction. Give neighbouring fibres a
    // common curved sweep and separate them gradually toward the ends.
    const finish=level!=='mini' && point.y<.108;
    const flow=finish?Math.min(1,Math.max(0,(.108-point.y)*7.3)):0;
    const wave0=Math.sin(t*128+along*9.1+point.z*32+1.7*Math.sin(t*86));
    const wave1=Math.cos(t*301-along*15.2+point.x*23);
    const phase=Math.sin(id*1.9+along*7.5);
    const fly=free?.0049:.00215;
    const fan=flow*flow*(.3+.7*Math.min(1,Math.max(0,along)));
    const curl=fan*(.0026*wave0+.0011*wave1+phase*(free?.0042:.0007));
    lift+=fan*fly*(1.4+.6*wave0+.7*wave1+.33*phase);
    const sheen=1+arc*(.21*wave+.16*Math.sin(along*13.7+id*.079))+
      fan*(.18*wave0-.115*wave1+.12);
    if (uv.getX(i)===t) j=i;
    if (uv.getX(j)===t) i=j;
    const key=(id*span+i)*span+j;
    const last=joints.get(key);
    lateral.crossVectors(normal,tangent).normalize();
    if (last!==undefined) {
      edge.fromArray(pos,(last+1)*3).sub(opposite.fromArray(pos,last*3));
      const swap=edge.dot(lateral)<0?1:0;
      if (swap) lateral.negate();
      lateral.add(edge.normalize()).normalize();
      ends[at]=last+swap;
      ends[at+1]=last+1-swap;
    } else {
      ends[at]=pos.length/3;
      ends[at+1]=ends[at]+1;
      joints.set(key,ends[at]);
      for(let j=0;j<2;j++) colors.push(
        Math.min(1,color.r*sheen),Math.min(1,color.g*sheen),Math.min(1,color.b*sheen));
    }
    const base=last??ends[at];
    for(let k=0;k<2;k++) {
      const sign=k*2-1,offset=3*(base+k);
      const bend=(free?.0035:.00058)*swing+curl;
      v.copy(point).addScaledVector(normal,lift).addScaledVector(lateral,sign*width+bend).toArray(pos,offset);
      v.copy(normal).addScaledVector(lateral,sign*.32+.13*swing).normalize().toArray(normals,offset);
    }
    // The long temple pieces are open ribbons. Add the reverse side
    // along the same lines where a turn exposes the lining to the camera.
    if (lined && point.y<.108 && point.z>-.025 && Math.abs(point.x)>.047) {
      const near=Math.min(1,(.108-point.y)*19,(point.z+.025)*20,(Math.abs(point.x)-.047)*39);
      const offset=under.has(base)?under.get(base):inside.length/3;
      if(offset>=48000)return;
      under.set(base,offset);
      for(let k=0;k<2;k++) {
        const sign=k*2-1;
        v.copy(point).addScaledVector(normal,-near*(.00032+.46*lift))
          .addScaledVector(lateral,near*(.52*curl+sign*width)).toArray(inside,3*(offset+k));
        v.copy(normal).negate().addScaledVector(lateral,sign*.44-.1*swing).normalize().toArray(back,3*(offset+k));
        for(let j=0;j<3;j++) dim[3*(offset+k)+j]=.81*colors[3*(base+k)+j];
      }
    }
  }
  for (let i=0;i<g.index.count;i+=3) {
    for(let k=0;k<3;k++) order[k]=g.index.getX(i+k);
    order.sort((x,y)=>uv.getX(x)-uv.getX(y));
    const [x,y,z]=order;
    const end=Math.ceil(uv.getX(z)*density);
    if (end-Math.ceil(uv.getX(x)*density)>density) throw Error('Invalid hair UVs');
    for(let id=Math.ceil(uv.getX(x)*density);id<end;id++) {
      const t=id/density,l=t<uv.getX(y)?x:y,r=l===x?y:z;
      if (uv.getX(l)===uv.getX(r) || uv.getX(x)===uv.getX(z)) continue;
      point(x,z,t,a,p);
      point(l,r,t,b,p);
      if (a.distanceToSquared(b)<1e-12) continue;
      point(x,z,t,na,n); na.normalize();
      point(l,r,t,nb,n); nb.normalize();
      tangent.subVectors(b,a).normalize();
      const f=Math.sin(id*38.21),h=.5+.5*Math.sin(id*9.136);
      const fly=level==='ultra' && id%23===1;
      const width=(level==='ultra'?.00021:level==='full'?.00035:.00046)*(.9+f*.26);
      const lift=.00027+.00056*h+(fly?.0027:0);
      const u=t*mesh.material.map.repeat.x;
      const grain=texture.data[4*Math.floor((u-Math.floor(u))*texture.width)]/255;
      const color=dye.clone().multiplyScalar((.6+1.05*h+.55*f)*grain+.16);
      joint(x,z,t,id,a,na,width,lift,color,0);
      joint(l,r,t,id,b,nb,width,lift,color,2);
      index.push(ends[0],ends[2],ends[1],ends[1],ends[2],ends[3]);
      if (level==='full' || level==='ultra') {
        if (lined && under.has(ends[0]&~1) && under.has(ends[2]&~1)) {
          const [i,j,k,l]=ends.map(e=>under.get(e&~1)+(e&1));
          reverse.push(i,j,k,j,l,k);
        }
        if (a.y<below) open(0,2,id);
        if (b.y<below) open(2,0,id);
      }
      if(pos.length>3000000) throw Error('Invalid strand count');
    }
  }
  if (!index.length) return;
  taperEnds(pos,normals,colors,index,tips,below);
  if (reverse.length) {
    const offset=pos.length/3;
    for(let i=0;i<inside.length;i++) {
      pos.push(inside[i]);normals.push(back[i]);colors.push(dim[i]);
    }
    for(const i of reverse) index.push(i+offset);
  }
  const out=new BufferGeometry();
  out.setAttribute('position',new Float32BufferAttribute(pos,3));
  out.setAttribute('normal',new Float32BufferAttribute(normals,3));
  out.setAttribute('color',new Float32BufferAttribute(colors,3));
  out.setIndex(index);
  const mat=new MeshStandardMaterial({vertexColors:true,roughness:.55,side:DoubleSide});
  const lines=new Mesh(out,mat);
  lines.name=mat.name='strands';
  lines.userData.koopLined=lined;
  lines.castShadow=lines.receiveShadow=true;
  mesh.add(lines);
  return lines;
}
