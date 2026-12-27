import { loadCraft } from '../app-ext/craft-pack.js';
import { elbow,jetZ } from './boarding.js';
import { point } from './layout.js';
import { wear } from '../traffic-ext/vehicle-wear.js';

// Stationary aircraft share one draw and the existing low-detail flight
// model. Keep the wheels extended, including when seen from the tower.
export function parkedJets(T,craft,root,stands) {
  const positions=[],normals=[],colors=[],indices=[];
  function part(mesh,offset=[0,0,0]) {
    if(!mesh)return;
    const remap=new Map();
    for(const i of mesh.idx.subarray((mesh.near||0)*3)) {
      if(!remap.has(i)) {
        remap.set(i,positions.length/3);
        for(let k=0;k<3;k++) {
          positions.push(mesh.pos[3*i+k]+offset[k]);
          normals.push(mesh.norm[3*i+k]);
          colors.push(mesh.col[3*i+k]);
        }
      }
      indices.push(remap.get(i));
    }
  }
  part(craft.body);
  // Clip triangles at the left front door only on the stationary copy.
  // The fleet keeps the closed fuselage for pushback and flight.
  const cut=elbow-jetZ, faces=indices.splice(0);
  function split(poly,axis,value,sign) {
    const outside=[],inside=[];
    for(let j=0;j<poly.length;j++) {
      const i=poly[j], k=poly[(j+1)%poly.length];
      const a=(positions[i*3+axis]-value)*sign,b=(positions[k*3+axis]-value)*sign;
      (a>=0?inside:outside).push(i);
      if((a>=0)===(b>=0))continue;
      const t=a/(a-b),v=positions.length/3;
      for(const arr of [positions,normals,colors])for(let l=0;l<3;l++)
        arr.push(arr[i*3+l]*(1-t)+arr[k*3+l]*t);
      inside.push(v);outside.push(v);
    }
    for(let i=2;i<outside.length;i++)indices.push(outside[0],outside[i-1],outside[i]);
    return inside;
  }
  const planes=[[0,1.15,1],[2,cut-.56,1],[2,cut+.56,-1],[1,3.35,1],[1,5.46,-1]];
  for(let i=0;i<faces.length;i+=3) {
    let poly=faces.slice(i,i+3);
    for(const plane of planes) {
      poly=split(poly,...plane);
      if(!poly.length)break;
    }
  }
  part(craft.glass);
  for(const p of craft.parts)part(p.mesh,p.at);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeBoundingBox();
  const jets=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.4,side:T.DoubleSide}),stands.length);
  jets.name='parked-airliners';
  const boxes=[];
  const clean=new T.Color(0xffffff),burnt=new T.Color(.05,.045,.04);
  stands.forEach((stand,i)=>{
    const {d}=stand;
    let {t}=stand;
    jets.setColorAt(i,clean);
    let [x,z]=point(t,d,jetZ);
    const matrix=new T.Matrix4();
    matrix.makeRotationY(t.ry).setPosition(x-root.position.x,.06-g.boundingBox.min.y,z-root.position.z);
    const hidden=new T.Matrix4().makeScale(0,0,0),moving=matrix.clone();
    let last;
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
    stands[i].show=visible=>{
      last=null;
      if(visible && charred){wear().drop(id);char(false);}
      jets.setMatrixAt(i,visible?matrix:hidden);
      jets.instanceMatrix.needsUpdate=true;
    };
    stands[i].idle=elapsed=>{
      const f=charred?1:Math.min(1,Math.max(0,(elapsed-1.6)/6));
      if(last===f)return;
      last=f;
      const [x,z]=point(t,d,jetZ-52*f*f*(3-2*f));
      jets.setMatrixAt(i,f===1?hidden:
        moving.setPosition(x-root.position.x,.06-g.boundingBox.min.y,z-root.position.z));
      jets.instanceMatrix.needsUpdate=true;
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
  return pack ||= loadCraft('airliner').catch(e=>{pack=null;throw e;});
}
