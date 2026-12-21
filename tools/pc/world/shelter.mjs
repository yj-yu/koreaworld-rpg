// The shelter, bench, sign and lamps start as exactly the same indexed
// geometry as the browser. Use the authored material ID on each triangle.
// Added hardware is illustrative. It has no collider, stop ID or capacity.
import { Document,NodeIO } from '@gltf-transform/core';
import { BoxGeometry,CylinderGeometry } from 'three';
import { buildShelterGeometry } from '../../../src/props/bus-stops.js';
import { colorPart } from '../../../src/props/streetlights.js';
import { shelterPaint } from './shelter-paint.mjs';

export const shelterId='fixtures/bus-canopy';
const labels=['structure','glazing','strip','display','header','poster','roundel','bench','pole'];
const glow=[0,0,1,.38,.45,.74,.42,0,.33];

// Two frit bands sit on each face of the glass. Match the pattern in the
// source shader, including the short side pane. Clamp details to the frame.
function fittings(meta,add) {
  const chrome=meta.shelterPal[1],graphite=meta.shelterPal[0];
  const box=(w,h,d,x,y,z,c)=>add(colorPart(new BoxGeometry(w,h,d),x,y,z,c,0));
  const pin=(r,h,x,y,z,c)=>add(colorPart(new CylinderGeometry(r,r,h,8),x,y,z,c,0));
  for(const [w,h,d,x,y,z,,kind] of meta.shelterSpecs) {
    if (kind===1) {
      const back=w>d;
      for(const sign of [-1,1]) for (const line of [-1,1]) {
        box(back?w-.06:.0015,.016,back?.0015:d-.06,
          x+(back?0:sign*(w/2+.001)),1.34+line*.026,z+(back?sign*(d/2+.001):0),[.57,.69,.7]);
      }
      for(const sign of [-1,1]) for(const side of [-1,1]) {
        box(back?.064:w+.018,.046,back?d+.018:.064,
          x+(back?side*(w/2-.086):0),y+sign*(h/2-.042),z+(back?0:side*(d/2-.086)),chrome);
      }
    } else if (kind===7) {
      // Recessed joints and fasteners along the seat trim.
      for(let i=1;i<5;i++) box(.004,.001,d-.006,x+w*(i/5-.5),y+h/2+.0006,z,graphite);
      for(let i=0;i<5;i++) for(const sign of [-1,1])
        pin(.005,.002,x+w*((i+.5)/5-.5),y+h/2+.0004,z+sign*(d/2-.041),chrome);
    } else if (kind===2) {
      for (let i=-4;i<=4;i++) box(.008,h+.006,d+.002,x+i*w/9,y,z,chrome);
    } else if (kind===3) {
      for (const side of [-1,1]) for(let i=-4;i<=4;i++)
        box(.002,.011,d*.66,x+side*(w/2+.001),y+i*.028,z,chrome);
    }
  }
}

export async function shelterModel(detail,data,art) {
  const sheets=art??await shelterPaint(data);
  const doc=new Document(),buf=doc.createBuffer(),scene=doc.createScene();
  doc.getRoot().setDefaultScene(scene);
  const bins=labels.map(()=>({pos:[],n:[],col:[],uv:[],ix:[]}));
  function add(g) {
    const {position:p,normal:n,uv,color:c,aKind:k}=g.attributes;
    const remap=new Map();
    let group;
    for(let i=0;i<g.index.count;i++){
      const j=g.index.getX(i);
      // The authored icon is printed on the two flat caps. Keep its
      // cylindrical rim in the structural material to avoid wrapped text.
      const kind=k.getX(j)===6 && Math.abs(n.getZ(j))<=.9 ? 0 : k.getX(j),row=bins[kind];
      if (i%3===0) group=kind;
      if (!row || group!==kind) throw Error('Unknown or mixed shelter surface');
      if (!remap.has(j)) {
        remap.set(j,row.pos.length/3);
        row.pos.push(p.getX(j),p.getY(j),p.getZ(j));
        row.n.push(n.getX(j),n.getY(j),n.getZ(j));
        row.uv.push(uv.getX(j),1-uv.getY(j));
        if (sheets.has(kind)) row.col.push(1,1,1);
        else row.col.push(c.getX(j),c.getY(j),c.getZ(j));
      }
      row.ix.push(remap.get(j));
    }
    g.dispose();
  }
  add(buildShelterGeometry(data));
  if (detail) fittings(data,add);
  const attr=(type,values)=>doc.createAccessor().setType(type).setBuffer(buf).setArray(values);
  for(const [kind,{pos,n,col,uv,ix}] of bins.entries()) {
    if (!ix.length) throw Error('Missing shelter part '+kind);
    const name='canopy-'+labels[kind],mat=doc.createMaterial(name)
      .setRoughnessFactor([1,3,5].includes(kind)?.13:kind===7?.56:.42)
      .setMetallicFactor(kind===0?.45:.04);
    if (kind===1) mat.setAlphaMode('BLEND').setBaseColorFactor([1,1,1,.19]);
    if (glow[kind]) mat.setEmissiveFactor(kind===2?data.canopyLed:[1,1,1].map(()=>glow[kind]));
    const prim=doc.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION',attr('VEC3',Float32Array.from(pos)))
      .setAttribute('NORMAL',attr('VEC3',Float32Array.from(n)))
      .setAttribute('COLOR_0',attr('VEC3',Float32Array.from(col)))
      .setIndices(attr('SCALAR',Uint32Array.from(ix)));
    if (sheets.has(kind)){
      const texture=doc.createTexture(name).setImage(sheets.get(kind)).setMimeType('image/png');
      mat.setBaseColorTexture(texture).setEmissiveTexture(texture);
      for (const info of [mat.getBaseColorTextureInfo(),mat.getEmissiveTextureInfo()])
        info.setWrapS(33071).setWrapT(33071);
      prim.setAttribute('TEXCOORD_0',attr('VEC2',Float32Array.from(uv)));
    }
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
  }
  return Buffer.from(await new NodeIO().writeBinary(doc));
}
