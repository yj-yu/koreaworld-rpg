// Haeju Taebong Pavilion, optional local relief on the source tile rows.
// The rolled profile, joints and fired clay wear are approximations.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Document } from '@gltf-transform/core';
import { Color,Vector3 } from 'three';
import { readModel } from '../gltf.mjs';
import { finish } from './yard-surface.mjs';

// Two roof faces share their high edge. Reuse it as the course centre
// instead of fitting an ideal roof to the eaves in a photograph.
function pavilionRows(node) {
  const [prim]=node.getMesh().listPrimitives();
  const xyz=prim.getAttribute('POSITION'),tri=prim.getIndices();
  const get=i=>new Vector3(...xyz.getElement(tri.getScalar(i),[]));
  const rows=[];
  const color=prim.getAttribute('COLOR_0');
  for(let i=0;i+11<tri.getCount();i+=3) {
    const outer=get(i+5),inner=get(i+2);
    if (inner.y<3 || outer.y<3 || !outer.equals(get(i+11)) || !inner.equals(get(i+8))) continue;
    if (![0,6].every(j=>get(i+j).equals(get(i+j+3)) &&
      get(i+j+2).equals(get(i+j+4)))) continue;
    const a=get(i),b=get(i+1),r=get(i+6),s=get(i+7);
    const width=a.distanceTo(r),height=outer.y-(a.y+r.y)/2;
    if (width<.10 || width>.21 || height<.07 || height>.14 ||
        Math.abs(b.distanceTo(s)-width)>.002 || Math.abs(inner.y-(b.y+s.y)/2-height)>.002) continue;
    const axis=a.clone().sub(r).normalize();
    const first=a.clone().lerp(r,.5),last=b.clone().lerp(s,.5);
    if (Math.abs(axis.y)>.002 || new Vector3(first.x-outer.x,0,first.z-outer.z).length()>.001 ||
        new Vector3(last.x-inner.x,0,last.z-inner.z).length()>.001) continue;
    let row=rows.at(-1);
    if (!row?.path.at(-1).equals(outer) || row.side.dot(axis)<.999) {
      row={path:[outer],side:axis,half:width*.5,height,shade:[]};
      rows.push(row);
    }
    if (outer.distanceTo(inner)<.045 || outer.distanceTo(inner)>2) throw Error('Check pavilion tile spacing');
    row.path.push(inner);
    row.shade.push(new Color(...color.getElement(tri.getScalar(i),[])).getHex());
    if (i+17<tri.getCount()) row.end=[get(i+12),get(i+13),get(i+14),get(i+17)];
    i+=9;
  }
  return rows;
}

const up=new Vector3(0,1,0);
// Carry the previous strip across the curve breaks. The first and
// last points of every web segment stay fixed, even on shorter hips.
function lay(layer,row,seed) {
  const {path,side,shade,half,height,end:[a,b,c,d]}=row;
  const center=a.clone().lerp(c,.5),out=side.clone().cross(up).normalize();
  if (out.dot(center.clone().sub(path[0]))<0) out.negate();
  const radius=b.distanceTo(c)/2;
  if (radius<.079 || radius>.115 || Math.abs(a.distanceTo(d)/2-radius)>.002 ||
      Math.abs(a.distanceTo(b)-radius*2)>.025 || Math.abs(b.y-a.y)>.001 ||
      b.clone().lerp(d,.5).distanceTo(center)>.001 ||
      Math.abs(center.clone().sub(path[0]).dot(side))>.002) throw Error('Check pavilion end plate');
  // Keep the painted lotus visible through the open ring.
  layer.turn(center,out,side,36,[[radius,-.017,0x38393a],[radius*.999,.003,0x424447],
    [radius*.964,.009,0x6c6b67],[radius*.914,.010,0xa49e90],[radius*.864,.006,0x676761],
    [radius*.857,-.005,0x373736]]);
  const profile=Array.from({length:13},(_,i)=>[Math.sin((i-6)*Math.PI/12),Math.cos((i-6)*Math.PI/12)]);
  const flip=side.clone().cross(path[1].clone().sub(path[0])).y<0;
  let last,count=0;
  for(let j=1;j<path.length;j++) {
    const p=path[j-1],q=path[j],length=p.distanceTo(q),pieces=Math.max(1,Math.round(length/.295));
    const strip=(t,k,gain)=>{
      const head=p.clone().lerp(q,t),color=shade[j-1];
      const edge=profile.map(([x,y])=>{
        const at=head.clone().addScaledVector(side,x*half*1.057*k);
        at.y+=height*(1.114*y*k-1.025);
        return layer.vertex(at,color,gain);
      });
      if (last) layer.join(last,edge,flip);
      last=edge;
    };
    if (!last) strip(0,1.015,.61);
    for(let i=0;i<pieces;i++){
      const t=(i+1)/pieces;
      const gain=.855+.062*Math.sin((seed*7+count++)*21.73);
      strip(t-.018/length,1,gain);
      strip(t-.012/length,1.087,gain*1.12);
      strip(t-.005/length,1.094,gain*.96);
      strip(t,1,gain*.49);
    }
  }
  return count;
}
function crests(node) {
  const [prim]=node.getMesh().listPrimitives();
  const xyz=prim.getAttribute('POSITION'),tri=prim.getIndices(),rails=[];
  const get=i=>new Vector3(...xyz.getElement(tri.getScalar(i),[]));
  for(let i=12;i+11<tri.getCount();i+=3) {
    const a=get(i);
    if (a.y<4.35) continue;
    const b=get(i+1),c=get(i+2),d=get(i+5);
    const depth=a.y-get(i+6).y,wide=Math.abs(depth-.121)<.001;
    if ((!wide && Math.abs(depth-.066)>.001) || Math.abs(a.y-d.y)>.001 ||
        !a.equals(get(i+3)) || !c.equals(get(i+4))) continue;
    if (![a,b,c,d].every((p,j)=>get(i+[6,11,8,7][j]).sub(p).addScaledVector(up,depth).length()<.001)) continue;
    const side=d.clone().sub(a).multiplyScalar(.5);
    if (side.length()<.074 || side.length()>.122 || side.clone().multiplyScalar(2).sub(c).add(b).length()>.001) continue;
    const start=a.clone().lerp(d,.5),stop=b.clone().lerp(c,.5);
    if (start.distanceTo(stop)<.13 || start.distanceTo(stop)>.6) continue;
    let course=rails.at(-1);
    if (!course || wide!==course.wide || course.path.at(-1).distanceTo(start)>.001) {
      course={wide,path:[start],sides:[]};
      rails.push(course);
    }
    course.path.push(stop);
    course.sides.push(side);
  }
  return rails;
}
// The white bedding and its mitres stay visible. Seat a hollow grey
// cover on the narrow band already modelled on top of the plaster.
function cap(layer,{wide,path,sides}) {
  const profile=Array.from({length:15},(_,i)=>[Math.sin((i-7)*Math.PI/14),Math.cos((i-7)*Math.PI/14)]);
  const radius=wide ? .132 : .095;
  let last,count=0;
  const outward=at=>path[at].clone().sub(path[at?at-1:1]).normalize();
  for (let j=1;j<path.length;j++) {
    const near=path[j-1],far=path[j],across=sides[j-1];
    const previous=sides[j-2]??across,next=sides[j]??across;
    const dir=far.clone().sub(near);
    const flip=across.clone().cross(dir).y<0;
    const piece=(t,k,gain)=>{
      const p=near.clone().lerp(far,t);
      const side=previous.clone().lerp(across,.5).lerp(next.clone().lerp(across,.5),t);
      const row=profile.map(([x,y])=>{
        const v=p.clone().addScaledVector(side,1.055*x*k);
        v.y+=radius*(.88*y*k-.06);
        return layer.vertex(v,0x565858,gain);
      });
      if (last) layer.join(last,row,flip);
      last=row;
    };
    const n=Math.max(1,Math.round(dir.length()/.316));
    if (!last) piece(0,1,.53);
    for(let k=0;k<n;k++){
      const t=(k+1)/n,dt=.008/dir.length();
      const gain=1+.065*Math.cos(++count*44.7);
      piece(t-2.8*dt,1,gain);
      piece(t-2*dt,1.078,gain*1.22);
      piece(t-dt,1.078,gain);
      piece(t,1,gain*.55);
    }
  }
  for (const index of wide?[0,path.length-1]:[path.length-1]) {
    const face=outward(index);
    face.y=0;face.normalize();
    const centre=path[index].clone().addScaledVector(up,-radius*.185);
    layer.turn(centre,face,sides[index?index-1:0],36,[
      [radius,-radius*.68,0x454544],[radius,.01,0x525454],[radius*.935,.02,0x7e7c72],
      [radius*.806,.014,0x414444],[radius*.58,.018,0x75756e,.26],
      [radius*.48,.03,0xa79d83,.23],[radius*.305,.028,0x544f4c],[0,.042,0x8e8b7b]]);
  }
  return count;
}

// The long crown of a tile and the 5 mm lip share an edge. Mix the
// existing area-weighted normals with corner-angle normals. The wide
// sheet stays smooth and the narrow return still faces the light.
function ceramicNormals(prim) {
  const position=prim.getAttribute('POSITION').getArray();
  const normal=prim.getAttribute('NORMAL').getArray();
  const ids=prim.getIndices().getArray();
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),face=new Vector3();
  const ab=new Vector3(),ac=new Vector3(),bc=new Vector3();
  const sum=new Float32Array(normal.length);
  function push(i,angle) {
    sum[i]+=face.x*angle;
    sum[i+1]+=face.y*angle;
    sum[i+2]+=face.z*angle;
  }
  for (let i=0;i<ids.length;i+=3) {
    const x=3*ids[i],y=3*ids[i+1],z=3*ids[i+2];
    a.fromArray(position,x);b.fromArray(position,y);c.fromArray(position,z);
    ab.subVectors(b,a);ac.subVectors(c,a);bc.subVectors(c,b);
    face.crossVectors(ab,ac);
    const area=face.length();
    if (!(area>1e-10)) throw Error('Folded pavilion cover');
    face.divideScalar(area);
    push(x,Math.atan2(area,ab.dot(ac)));
    push(y,Math.atan2(area,-ab.dot(bc)));
    push(z,Math.atan2(area,ac.dot(bc)));
  }
  for (let i=0;i<normal.length;i+=3) {
    face.fromArray(sum,i);
    if (!(face.lengthSq()>1e-9)) throw Error('Missing ceramic normal');
    // Keep two parts of the crown to one part of the rolled edge.
    face.normalize().addScaledVector(a.fromArray(normal,i),2).normalize().toArray(normal,i);
  }
}

export function pavilionDetail(node) {
  if (node.getName()!=='KP Taebong Pavilion') return;
  const rows=pavilionRows(node);
  if (rows.length<64 || rows.length>192 || rows.some(p=>p.path.length<3 || p.path.length>9 || !p.end))
    throw Error('Review pavilion roof');
  const doc=new Document(),scene=doc.createScene('Haeju roof'),buffer=doc.createBuffer();
  const layer=finish(doc,scene,new Vector3(),'Taebong cover tiles',.57);
  const tiles=rows.reduce((sum,row,i)=>sum+lay(layer,row,i),0);
  const rails=crests(node);
  if (rails.length!==5 || rails.filter(r=>r.wide).length!==1) throw Error('Review pavilion crests');
  const covers=rails.reduce((n,r)=>n+cap(layer,r),0);
  const triangles=layer.emit();
  ceramicNormals(doc.getRoot().listMeshes()[0].listPrimitives()[0]);
  for (const a of doc.getRoot().listAccessors()) a.setBuffer(buffer);
  return {doc,rows:rows.length,tiles,covers,triangles};
}

// Keep a native replacement ahead of generated ceramics. Matching the
// source and the two generators is sufficient to reuse the extra draw.
export async function addPavilion(id,raw,variants,parts,cache) {
  if (id!=='exhibits/taebong/0' || variants.some(v=>v.tier==='detail')) return;
  const index=variants.findIndex(v=>v.tier==='base'),base=variants[index];
  if (base?.parts.length!==1 || base.parts[0].sourceNode!=='KP Taebong Pavilion') return;
  const tag=createHash('sha256').update(base.sourceHash);
  for (const name of ['./pavilion.mjs','./yard-surface.mjs'])
    tag.update(readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n'));
  const entry={sha256:tag.digest('hex'),license:base.license,credit:base.credit+', estimated ceramic cover tiles'};
  let art=cache.get(id,'detail',entry);
  if (art?.baseHash===base.sourceHash) {
    variants.splice(index,0,art);
    return art.parts;
  }
  const model=await readModel(raw,id);
  const {doc}=pavilionDetail(model.getRoot().listNodes()[0]);
  art=await parts(id,'detail',entry,'prop',null,doc);
  art.baseHash=base.sourceHash;
  art.parts.unshift(...base.parts);
  variants.splice(index,0,art);
  return base.parts;
}
