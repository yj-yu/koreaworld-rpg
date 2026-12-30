import { loadCraft } from '../app-ext/craft-pack.js';
import { elbow,jetZ } from './boarding.js';
import { point } from './layout.js';
import { wear } from '../traffic-ext/vehicle-wear.js';

// Stationary aircraft share one draw and the existing low-detail flight
// model. Keep the wheels extended, including when seen from the tower.
function prepare(craft) {
  // Number the vertices in first-use order. The distant pack usually
  // already uses that order; full craft can have gaps and a near range.
  function compact(mesh) {
    const faces=mesh.idx.subarray((mesh.near||0)*3);
    const count=mesh.pos.length/3;
    let next=0;
    for(let i=0;i<faces.length;i++){
      if(faces[i]>next)break;
      if(faces[i]===next)next++;
    }
    if(next===count)return {pos:mesh.pos,col:mesh.col,norm:mesh.norm,idx:faces};
    const Id=count>65535?Uint32Array:Uint16Array;
    const remap=new Id(count),idx=new Id(faces.length);
    const pos=[],norm=[],col=[];
    for(let i=0;i<faces.length;i++){
      const v=faces[i];
      if(!remap[v]){
        remap[v]=pos.length/3+1;
        for(let j=v*3;j<v*3+3;j++){
          pos.push(mesh.pos[j]);norm.push(mesh.norm[j]);col.push(mesh.col[j]);
        }
      }
      idx[i]=remap[v]-1;
    }
    return {pos,norm,col,idx};
  }
  const body=compact(craft.body), faces=body.idx, used=body.pos.length/3;
  // Only the door cut changes the body. Keep its coordinates in double
  // precision until all intersections have been computed.
  const positions=new Array(body.pos.length),indices=[];
  for(let i=0;i<positions.length;i++)positions[i]=body.pos[i];
  // Clip triangles at the left front door only on the stationary copy.
  // The fleet keeps the closed fuselage for pushback and flight.
  const cut=elbow-jetZ;
  // The low-detail cockpit deck stands 25 cm above the entry mat.
  // Shorten only its bevel to the middle of the bulkhead, preserving
  // the other end of the deck. The packed coordinates are quantized.
  const atLip=(i,d)=>Math.abs(positions[i+2]-cut-d)<.006 &&
    Math.abs(positions[i+1]-3.62)<.031 && Math.abs(Math.abs(positions[i])-1.295)<.006;
  for(let i=0;i<positions.length;i+=3) {
    if(atLip(i,.205))positions[i+2]+=.49;
    // The exposed bulkhead now needs to reach the carpet.
    else if(Math.abs(positions[i+2]-cut-.70)<.031 &&
            Math.abs(positions[i+1]-3.56)<.011 &&
            Math.abs(Math.abs(positions[i])-1.24)<.011)positions[i+1]-=.18;
  }
  // Two alternating polygons suffice for all the faces of one jet. Never
  // use the output as input while clipping an edge that crosses the sill.
  const front=[],back=[],outside=[],normals=[],colors=[];
  // Original vertices read directly from the packed model. Only the
  // intersections need temporary interpolated normals and colours.
  function interpolate(attr,extra,i,k,t){
    const a=i<used?attr:extra,b=k<used?attr:extra;
    const x=(i<used?i:i-used)*3,y=(k<used?k:k-used)*3;
    for(let l=0;l<3;l++)extra.push(a[x+l]*(1-t)+b[y+l]*t);
  }
  function split(poly,axis,value,sign) {
    const inside=poly===front?back:front;
    inside.length=outside.length=0;
    for(let j=0;j<poly.length;j++) {
      const i=poly[j], k=poly[(j+1)%poly.length];
      const a=(positions[i*3+axis]-value)*sign,b=(positions[k*3+axis]-value)*sign;
      (a>=0?inside:outside).push(i);
      if((a>=0)===(b>=0))continue;
      const t=a/(a-b),v=positions.length/3;
      for(let l=0;l<3;l++)positions.push(positions[i*3+l]*(1-t)+positions[k*3+l]*t);
      interpolate(body.norm,normals,i,k,t);
      interpolate(body.col,colors,i,k,t);
      inside.push(v);outside.push(v);
    }
    for(let i=2;i<outside.length;i++)indices.push(outside[0],outside[i-1],outside[i]);
    return inside;
  }
  const planes=[[0,1.15,1],[2,cut-.56,1],[2,cut+.56,-1],[1,3.35,1],[1,5.46,-1]];
  for(let i=0;i<faces.length;i+=3) {
    const a=faces[i],b=faces[i+1],c=faces[i+2];
    // The shortened platform clears the doorway, including its bevel.
    if((atLip(a*3,.695)||atLip(b*3,.695)||atLip(c*3,.695)) &&
       Math.min(positions[a*3+2],positions[b*3+2],positions[c*3+2])>cut+.56) {
      indices.push(a,b,c);
      continue;
    }
    // Until the first crossing, an intact triangle is either kept whole
    // or still a candidate for removal. Respect plane order so the cut
    // retains the same vertices, winding and interpolated attributes.
    let poly;
    for(let j=0;j<planes.length;j++) {
      const plane=planes[j],axis=plane[0],value=plane[1],sign=plane[2];
      if(!poly) {
        const x=(positions[3*a+axis]-value)*sign>=0;
        const y=(positions[3*b+axis]-value)*sign>=0;
        const z=(positions[3*c+axis]-value)*sign>=0;
        if(x&&y&&z)continue;
        if(!x&&!y&&!z){indices.push(a,b,c);break;}
        poly=front;
        poly.length=0;
        poly.push(a,b,c);
      }
      poly=split(poly,axis,value,sign);
      if(!poly.length)break;
    }
  }
  // Glass and gear do not touch the door. Write them straight into
  // their final buffers instead of growing four more staging lists.
  const parts=[];
  let length=positions.length, elements=indices.length;
  function append(mesh,offset){
    if(!mesh)return;
    const data=compact(mesh);
    parts.push({data,offset,start:length});
    length+=data.pos.length;
    elements+=data.idx.length;
  }
  append(craft.glass);
  for(const p of craft.parts)append(p.mesh,p.at);
  const Index=length/3>65535?Uint32Array:Uint16Array;
  const pos=new Float32Array(length),norm=new Float32Array(length);
  const col=new Float32Array(length),idx=new Index(elements);
  pos.set(positions);idx.set(indices);
  norm.set(body.norm);col.set(body.col);
  norm.set(normals,used*3);col.set(colors,used*3);
  let cursor=indices.length;
  for(const {data,offset,start} of parts){
    norm.set(data.norm,start);col.set(data.col,start);
    if(!offset)pos.set(data.pos,start);
    else for(let i=0;i<data.pos.length;i++)pos[start+i]=data.pos[i]+offset[i%3];
    const base=start/3;
    for(let i=0;i<data.idx.length;i++)idx[cursor++]=base+data.idx[i];
  }
  return {pos,norm,col,idx};
}

// Share only the read-only vertex data across visits. Each airport owns
// its GPU resources, instance transforms and paint condition.
export function parkedJets(T,craft,root,stands) {
  const mesh=craft.body?prepare(craft):craft;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(mesh.pos,3));
  g.setAttribute('normal',new T.BufferAttribute(mesh.norm,3));
  g.setAttribute('color',new T.BufferAttribute(mesh.col,3));
  g.setIndex(new T.BufferAttribute(mesh.idx,1));
  g.computeBoundingBox();
  const jets=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.4,side:T.DoubleSide}),stands.length);
  jets.name='parked-airliners';
  const hidden=new T.Matrix4().makeScale(0,0,0);
  let visibleCount=stands.length,prepared=false;
  jets.visible=visibleCount>0;
  // Keep the first upload on approach even if the apron is empty.
  // Otherwise the first returning aircraft pays for buffers and shaders.
  const after=jets.onAfterRender;
  jets.onAfterRender=()=>{
    prepared=true;
    jets.visible=visibleCount>0;
    jets.onAfterRender=after;
  };
  const boxes=[];
  const clean=new T.Color(0xffffff),burnt=new T.Color(.05,.045,.04);
  stands.forEach((stand,i)=>{
    const {d}=stand;
    let {t}=stand;
    jets.setColorAt(i,clean);
    let [x,z]=point(t,d,jetZ);
    const matrix=new T.Matrix4();
    matrix.makeRotationY(t.ry).setPosition(x-root.position.x,.06-g.boundingBox.min.y,z-root.position.z);
    const moving=matrix.clone();
    let last,shown=true;
    // The burnt jet stays at the gate until its departure time. The next one is new.
    const id=`jet-${Math.round(x)},${Math.round(z)}`;
    let charred=false;
    function char(on) {
      if(charred===on)return;
      charred=on;
      jets.setColorAt(i,on?burnt:clean);
      jets.instanceColor.needsUpdate=true;
    }
    Object.defineProperty(stands[i],'wrecked',{configurable:true,get:()=>{
      const gone=!wear().pace(id);
      if(gone)char(true);
      return gone;
    }});
    function position(transform) {
      // A zero-scale instance still submits triangles at the airport origin.
      // Keep the batch alive while any stand is occupied or taxiing.
      const visible=transform!==hidden;
      if(visible!==shown) {
        shown=visible;
        visibleCount+=visible?1:-1;
        if(prepared)jets.visible=visibleCount>0;
      } else if(!visible)return;
      jets.setMatrixAt(i,transform);
      jets.instanceMatrix.needsUpdate=true;
      // Three caches the batch bounds even when every jet is hidden.
      // Refresh any bounds already in use on pushback and gate changes.
      if(jets.boundingSphere) {
        if(jets.count===1)jets.boundingSphere.copy(g.boundingSphere).applyMatrix4(transform);
        else jets.computeBoundingSphere();
      }
      if(jets.boundingBox)jets.computeBoundingBox();
    }
    stands[i].show=visible=>{
      last=null;
      if(visible && charred){wear().drop(id);char(false);}
      position(visible?matrix:hidden);
    };
    stands[i].idle=elapsed=>{
      const f=charred?1:Math.min(1,Math.max(0,(elapsed-1.6)/6));
      if(last===f)return;
      last=f;
      const back=52*f*f*(3-2*f);
      position(f===1?hidden:
        moving.setPosition(x-root.position.x+t.v*back,.06-g.boundingBox.min.y,z-root.position.z-t.u*back));
    };
    stands[i].show(true);
    const outline=()=>[point(t,d-2,-95),point(t,d-2,-56),point(t,d+2,-56),point(t,d+2,-95)].flat();
    boxes.push(stands[i].hull={pts:new Float32Array(outline()),x0:x-21,x1:x+21,z0:z-21,z1:z+21,top:root.position.y+6,
      craft:'airliner',id,x,y:root.position.y,z,fx:Math.sin(t.ry),fz:Math.cos(t.ry)});
    // In a big terminal the aircraft at the gate in use stands wherever the flight leaves from.
    stand.place=()=>{
      t=stand.t;[x,z]=point(t,d,jetZ);
      matrix.makeRotationY(t.ry).setPosition(x-root.position.x,.06-g.boundingBox.min.y,z-root.position.z);
      moving.copy(matrix);
      Object.assign(stand.hull,{pts:new Float32Array(outline()),x0:x-21,x1:x+21,z0:z-21,z1:z+21,x,z,fx:Math.sin(t.ry),fz:Math.cos(t.ry)});
    };
  });
  jets.castShadow=true;
  root.add(jets);
  return boxes;
}

let pack;
export function loadParkedJets() {
  if(pack)return pack;
  // All visits share this download. A connection stalled after the headers
  // must release it so runtime.js can retry without rebuilding the hall.
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  return pack=loadCraft('airliner',{signal:controller.signal},{distantOnly:true}).then(prepare)
    .catch(e=>{pack=null;throw e;}).finally(()=>clearTimeout(timer));
}
