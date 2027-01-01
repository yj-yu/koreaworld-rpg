// One draw per row of addresses, with collision volumes per entrance.
// Put optional fittings after the standard region of the index buffer.
import assert from 'node:assert/strict';
import {Document,NodeIO,VertexLayout} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {Vector2,Vector3,ShapeUtils} from 'three';
import {watermarkGlbBuffer} from './glb-watermark.mjs';

const fix=n=>+n.toFixed(3);
const rect=(l,r,a,b)=>[[l,a],[r,a],[r,b],[l,b]];
const {cos,sin,round}=Math;
export function rowMesh(row,{uv,swatches,png}){
  const standard=[],detail=[],vertices=new Map(),pos=[],norm=[],day=[],night=[];
  const scale=210,coll=[],far=[],walls=[],roofLift=[];
  let indices=standard;
  function fine(fn){
    assert.equal(indices,standard);
    indices=detail;
    try{fn();}finally{indices=standard;}
  }
  function building(site,lift){
    const [dx,dy,dz]=site.shift;
    const local=([x,z])=>[fix(dx+x),fix(dz+z)];
    function face(pts,material){
      const coords=Array.isArray(material)?material:swatches.get(material);
      assert.ok(coords,'unknown finish '+material);
      const [a,b,c]=pts.map(v=>new Vector3(...v));
      const normal=b.sub(a).cross(c.sub(a)).normalize();
      assert.ok(normal.lengthSq()>.99);
      const n=normal.toArray().map(v=>round(v*127));
      const ids=pts.map(([x,y,z],i)=>{
        const xyz=[x+dx,y+dy,z+dz].map(v=>round(scale*v));
        const [u,v]=coords[i].map(t=>round(65535*t));
        const key=[...xyz,...n,u,v].join();
        if(vertices.has(key))return vertices.get(key);
        vertices.set(key,vertices.size);
        pos.push(...xyz);norm.push(...n);
        day.push(u,v);night.push(u+32768,v);
        return vertices.size-1;
      });
      assert.equal(new Set(ids).size,ids.length);
      indices.push(ids[0],ids[1],ids[2]);
      if(ids.length===4)indices.push(ids[0],ids[2],ids[3]);
    }
    function strip([x,z],[a,b]){
      const length=Math.hypot(a-x,b-z),u=(a-x)/length,v=(b-z)/length;
      const p=(s,y,d=0)=>[x+s*u+d*v,y,z+s*v-d*u];
      const surface=(l,r,y,h,d,c)=>face([p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d)],c);
      const cap=(l,r,y,d,D,c)=>face([p(l,y,d),p(r,y,d),p(r,y,D),p(l,y,D)],c);
      const end=(s,y,h,d,D,c)=>face([p(s,y,d),p(s,h,d),p(s,h,D),p(s,y,D)],c);
      // A full-height post ends inside the coping and the podium band.
      function post(l,r,y,h,d,D,c,side=c){
        surface(l,r,y,h,D,c);
        end(l,y,h,d,D,side);end(r,y,h,D,d,side);
      }
      function rib(l,r,y,h,d,D,c,top=c,side=c){
        post(l,r,y,h,d,D,c,side);
        cap(l,r,h,d,D,top);cap(l,r,y,D,d,side);
      }
      return {length,p,surface,cap,end,post,rib};
    }
    const sides=pts=>pts.map((p,i)=>strip(p,pts[(i+1)%pts.length]));
    function cover(plan,y,color,down=false){
      const p=plan.map(t=>new Vector2(...t));
      for(const [a,b,c] of ShapeUtils.triangulateShape(p,[]))
        face((down?[a,b,c]:[a,c,b]).map(i=>[p[i].x,y,p[i].y]),color);
    }
    function volume(plan,y,h,served=false,fall){
      const block={pts:plan.map(local),low:fix(y+dy),h:fix(h+dy),lift:served?lift:false};
      // The landmark collider measures the fall from the first edge.
      if(fall)block.fall=fall.map(fix);
      coll.push(block);
    }
    function prism(plan,y,h,color,top=color,under){
      for(const w of sides(plan))w.surface(0,w.length,y,h,0,color);
      cover(plan,h,top);
      if(under!==undefined)cover(plan,y,under,true);
    }
    function proxy([a,b],w,d,y,h,angle,color,wall=-14){
      const [x,z]=site.world(a,b);
      far.push(['b',x-row.x,y+dy,z-row.z,w,h-y,d,angle+site.ry,color]);
      walls.push(wall);
    }
    function stop(point){
      const [x,z]=site.world(...point);
      assert.equal(lift,roofLift.length);
      roofLift.push({x:fix(x),z:fix(z),floors:site.floors});
    }
    const circle=(x,z,r,n)=>Array.from({length:n},(_,i)=>{
      const t=2*Math.PI*i/n;
      return [x+r*cos(t),z+r*sin(t)];
    });
    return {face,sides,strip,cover,prism,volume,proxy,stop,circle,rect,fine,uv};
  }
  async function finish(){
    assert.ok(standard.length&&detail.length&&vertices.size<65536);
    assert.ok(pos.every(v=>Number.isInteger(v)&&Math.abs(v)<32768));
    const doc=new Document(),buf=doc.createBuffer(),scene=doc.createScene();
    doc.getRoot().setDefaultScene(scene);
    doc.createExtension(KHRMeshQuantization).setRequired(true);
    const atlas=doc.createTexture().setMimeType('image/png').setImage(await png());
    const mat=doc.createMaterial('glow windows and masonry').setExtras({receiveShadow:true})
      .setBaseColorTexture(atlas).setEmissiveTexture(atlas).setEmissiveFactor([1,1,1])
      .setMetallicFactor(.13).setRoughnessFactor(.36);
    mat.getEmissiveTextureInfo().setTexCoord(1);
    const attr=(a,t,n=true)=>doc.createAccessor().setBuffer(buf).setType(t).setArray(a).setNormalized(n);
    const prim=doc.createPrimitive().setMaterial(mat)
      .setIndices(attr(new Uint16Array(standard.concat(detail)),'SCALAR',false))
      .setAttribute('POSITION',attr(new Int16Array(pos),'VEC3',false))
      .setAttribute('NORMAL',attr(new Int8Array(norm),'VEC3'))
      .setAttribute('TEXCOORD_0',attr(new Uint16Array(day),'VEC2'))
      .setAttribute('TEXCOORD_1',attr(new Uint16Array(night),'VEC2'));
    const node=doc.createNode(row.id).setScale([1/scale,1/scale,1/scale])
      .setExtras({standardCount:standard.length}).setMesh(doc.createMesh().addPrimitive(prim));
    scene.addChild(node);
    const io=new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([KHRMeshQuantization]);
    const asset=watermarkGlbBuffer(await io.writeBinary(doc),'models/heroes/'+row.id+'.glb');
    return {asset,coll,far,walls,roofLift,standard:standard.length/3};
  }
  return {building,finish};
}
