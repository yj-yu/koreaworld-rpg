// Offline retail cladding shared by neighbouring parcels on Namdaemun-ro.
// Tangent distances, heights and offsets are in metres. Only the uploaded
// mesh is quantised. Day and night coordinates share a single PNG texture.
import assert from 'node:assert/strict';
import { Document, NodeIO, VertexLayout } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';
import { Color, ShapeUtils, Vector2, Vector3 } from 'three';
import sharp from 'sharp';
import { watermarkGlbBuffer } from './glb-watermark.mjs';

// Most facades pair each diffuse tile with an emissive copy. With a few
// small lights use one page and pass their own UVs to retailMesh instead.
export function displayAtlas(width,height,{paired=true}={}){
  const stride=paired?width*2:width;
  const pixels=Buffer.alloc(stride*height*3);
  const rects=new Map();
  function cell(name,x,y,w,h,paint){
    assert.ok(x>=0 && y>=0 && x+w<=width && y+h<=height && w>4 && h>4);
    assert.ok(!rects.has(name));
    for(const {x:i,y:j,w:a,h:b} of rects.values())
      assert.ok(x+w<=i || y+h<=j || x>=i+a || y>=j+b,'overlapping '+name);
    rects.set(name,{x,y,w,h});
    // Extend by two texels to keep bilinear filtering inside each material.
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const ix=Math.max(0,Math.min(w-5,i-2)),iy=Math.max(0,Math.min(h-5,j-2));
      const u=(ix+.5)/(w-4),v=(iy+.5)/(h-4);
      const [day,night]=paint(u,v,ix,iy);
      const offset=3*((y+j)*stride+x+i);
      pixels.set(day,offset);
      if(paired)pixels.set(night,offset+width*3);
    }
  }
  function uv(name,l=0,r=1,b=1,t=0){
    const {x,y,w,h}=rects.get(name);
    return [[l,b],[l,t],[r,t],[r,b]].map(([u,v])=>[(x+2+u*(w-4))/stride,(y+2+v*(h-4))/height]);
  }
  // A function takes the raw pixels itself, options go to the standard palette encoder.
  const png=(options={})=>typeof options==='function'?options(pixels,stride,height):sharp(pixels,{raw:{width:stride,height,channels:3}})
    .png({palette:true,colours:192,dither:0,compressionLevel:9,...options}).toBuffer();
  return {cell,uv,png};
}

export function retailMesh(id,x0,z0,windows={}){
  const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene();
  doc.getRoot().setDefaultScene(scene);
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  // Landmarks with a contribution manifest must also open in the asset
  // viewer. Keep the same compact integer vertex layout in both formats.
  if(windows.meshopt!==false)doc.createExtension(EXTMeshoptCompression).setRequired(true);
  const scale=windows.unitsPerMetre??400, palette=new Map();
  assert.ok(Number.isSafeInteger(scale) && scale>0,'positive integer units per metre');
  const batch=(label,r,m)=>({
    name:id+'-'+label,
    mat:doc.createMaterial(label).setRoughnessFactor(r).setMetallicFactor(m),
    vertices:new Map(),pos:[],norm:[],cols:[],day:[],night:[],idx:[],fine:[],
  });
  const stone=batch('frame',.64,.11), glass=batch('windows',windows.roughness??.38,windows.metallic??.13);
  if(windows.receiveShadow)glass.mat.setExtras({receiveShadow:true});
  if(windows.opacity!=null){
    assert.ok(windows.opacity>0 && windows.opacity<1);
    glass.mat.setAlphaMode('BLEND').setBaseColorFactor([1,1,1,windows.opacity]);
  }
  // Optional single-sided clear panes over an opaque, emissive interior.
  // Keep both original batches and material indices intact for other models.
  let panes;
  if(windows.panelOpacity!=null){
    const alpha=windows.panelOpacity;
    assert.ok(Number.isFinite(alpha) && alpha>0 && alpha<1,'panel opacity');
    panes=batch('panes',windows.panelRoughness??.21,windows.panelMetallic??.09);
    panes.mat.setAlphaMode('BLEND').setBaseColorFactor([1,1,1,alpha]);
  }
  function pane(points,color){
    assert.ok(panes && !Array.isArray(color),'set panelOpacity for plain glass');
    emit(panes,points,color);
  }
  // Optional detail follows the complete standard mesh in the same
  // index buffer. The low renderer stops at an index, without changing
  // materials, fetching another file or replacing the collision surface.
  let addingDetail=false;
  function detail(build){
    assert.ok(!addingDetail && windows.meshopt===false,'keep detail index order');
    addingDetail=true;
    try{build();}finally{addingDetail=false;}
  }
  function face(points,material){
    emit(Array.isArray(material)?glass:stone,points,material);
  }
  function smoothFace(points,material,normals){
    assert.ok(Array.isArray(material)&&normals.length===points.length&&normals.every(n=>
      n.length===3&&Math.abs(Math.hypot(...n)-1)<1e-5),'unit vertex normals');
    emit(glass,points,material,normals);
  }
  function emit(b,points,material,normals){
    const textured=b===glass;
    const [a,p,q]=points.map(v=>new Vector3(...v));
    const normal=p.sub(a).cross(q.sub(a)).normalize();
    assert.ok(normal.lengthSq()>.99);
    const encode=n=>n.toArray().map(v=>Math.round(v*127));
    const flat=encode(normal);
    const ids=points.map(([x,y,z],i)=>{
      const xyz=[x-x0,y,z-z0].map(v=>Math.round(v*scale));
      const uv=textured?material[i]:null;
      // Organic forms may have smooth vertex normals. Textures still
      // use their existing day and night UVs in the same material.
      const sample=typeof material==='function'?material(x,y,z,normal):null;
      const color=sample?.color??material;
      const dir=normals?normals[i].map(v=>Math.round(127*v)):sample?encode(sample.normal):flat;
      const key=xyz.join()+'|'+dir.join()+'|'+(uv?uv.join():color);
      if(b.vertices.has(key))return b.vertices.get(key);
      const index=b.pos.length/3;
      b.vertices.set(key,index);
      b.pos.push(...xyz);
      b.norm.push(...dir);
      if(uv){
        b.day.push(Math.round(65535*uv[0]),Math.round(65535*uv[1]));
        const [u,v,lightU=u+.5,lightV=v]=uv;
        b.night.push(Math.round(65535*lightU),Math.round(65535*lightV));
      }else{
        if(!palette.has(color))palette.set(color,new Color(color).toArray().map(v=>Math.round(255*v)));
        b.cols.push(...palette.get(color));
      }
      return index;
    });
    assert.equal(new Set(ids).size,ids.length,'degenerate hardware');
    const indices=addingDetail?b.fine:b.idx;
    indices.push(ids[0],ids[1],ids[2]);
    if(ids.length===4)indices.push(ids[0],ids[2],ids[3]);
  }
  // Point order is clockwise when seen on a map (z grows south).
  function strip([x,z],[u,v]){
    const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length;
    const p=(s,y,d=0)=>[x+dx*s+dz*d,y,z+dz*s-dx*d];
    const surface=(l,r,y,Y,d,c)=>face([p(l,y,d),p(l,Y,d),p(r,Y,d),p(r,y,d)],c);
    const cap=(l,r,y,d,D,c)=>face([p(l,y,d),p(r,y,d),p(r,y,D),p(l,y,D)],c);
    const end=(s,y,Y,d,D,c)=>face([p(s,y,d),p(s,Y,d),p(s,Y,D),p(s,y,D)],c);
    function extrusion(l,r,y,Y,d,D,c,top=c,under=c){
      surface(l,r,y,Y,D,c);
      cap(l,r,Y,d,D,top);
      cap(l,r,y,D,d,under);
      end(l,y,Y,d,D,c);
      end(r,y,Y,D,d,c);
    }
    return {length,dx,dz,p,surface,cap,end,extrusion};
  }
  function roof(points,y,c){
    const outline=points.map(p=>new Vector2(...p));
    for(const [a,b,d] of ShapeUtils.triangulateShape(outline,[])){
      const at=i=>[points[i][0],y,points[i][1]];
      face([at(a),at(d),at(b)],c);
    }
  }
  function block(x0,x1,z0,z1,y,Y,c,top=c){
    const pts=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
    for(let i=0;i<4;i++){
      const side=strip(pts[i],pts[(i+1)%4]);
      side.surface(0,side.length,y,Y,0,c);
    }
    face([[x0,Y,z0],[x0,Y,z1],[x1,Y,z1],[x1,Y,z0]],top);
  }
  async function finish(image,prepare){
    const texture=doc.createTexture(id+' interior').setMimeType('image/png').setImage(image);
    glass.mat.setBaseColorTexture(texture).setEmissiveTexture(texture).setEmissiveFactor([1,1,1]);
    glass.mat.getEmissiveTextureInfo().setTexCoord(1);
    // One textured batch draws a whole building in a single call.
    // With clear panes it takes a second one for the glass.
    if(windows.single){assert.ok(!stone.idx.length && !stone.fine.length);stone.mat.dispose();}
    for(const b of windows.single?panes?[glass,panes]:[glass]:panes?[stone,glass,panes]:[stone,glass]){
      assert.ok(b.idx.length && b.pos.length,'empty material batch '+b.name);
      assert.ok(b.pos.every(n=>Number.isInteger(n) && Math.abs(n)<32768) && b.pos.length/3<65536);
      const accessor=(values,type='VEC3')=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(values);
      const primitive=doc.createPrimitive().setMaterial(b.mat)
        .setIndices(accessor(new Uint16Array(b.fine.length?b.idx.concat(b.fine):b.idx),'SCALAR'))
        .setAttribute('POSITION',accessor(new Int16Array(b.pos)))
        .setAttribute('NORMAL',accessor(new Int8Array(b.norm)).setNormalized(true));
      if(b===glass){
        assert.equal(b.day.length,b.pos.length*2/3);
        for(const [i,uv] of [b.day,b.night].entries())
          primitive.setAttribute('TEXCOORD_'+i,accessor(new Uint16Array(uv),'VEC2').setNormalized(true));
      }else primitive.setAttribute('COLOR_0',accessor(new Uint8Array(b.cols)).setNormalized(true));
      const node=doc.createNode(b.name).setScale([1/scale,1/scale,1/scale])
        .setMesh(doc.createMesh(b.name).addPrimitive(primitive));
      if(b.fine.length){
        assert.ok(b.idx.length,'a detail batch needs a standard surface');
        node.setExtras({standardCount:b.idx.length,...windows.detailWithin&&{detailWithin:windows.detailWithin}});
      }
      scene.addChild(node);
    }
    const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
    // GLTFLoader splits a mixed interleaved view by component type. The
    // renderer would upload the whole stride once for each typed array.
    // Keep the dual-range towers packed, with the same index order.
    if(stone.fine.length || glass.fine.length || panes?.fine.length)
      io.setVertexLayout(VertexLayout.SEPARATE);
    if(windows.meshopt!==false) {
      await MeshoptEncoder.ready;
      io.registerExtensions([EXTMeshoptCompression]).registerDependencies({'meshopt.encoder':MeshoptEncoder});
    }
    // Finish any site-specific packing before serialising and watermarking
    // so that geometry is quantised and signed only once.
    if(prepare)await prepare(doc,io);
    return watermarkGlbBuffer(await io.writeBinary(doc),'models/heroes/'+id+'.glb');
  }
  return {face,smoothFace,pane,strip,roof,block,detail,finish};
}
