// The east hall is a single site mesh on top of the existing GLB.
// Keep gate plans, signs, labels, and foot levels in the site's builder.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as T from 'three';
import { buildHall } from '../../../public/sites/jamsil-hall.js';
import { Shape } from '../../../public/sites/shape.js';
import { paintDocument,canPaint } from './transport-paint.mjs';
import { gateFiles } from './hall-inputs.mjs';
import { append } from './landmark-stands.mjs';

const root=new URL('../../../',import.meta.url);
const sha=src=>createHash('sha256').update(src).digest('hex');
export function gateKey(levels) {
  const sources=[...gateFiles,'tools/pc/world/hall-inputs.mjs','tools/pc/world/landmark-gate.mjs',
    'tools/pc/world/transport-paint.mjs','tools/pc/world/landmark-stands.mjs'];
  return sha(JSON.stringify([canPaint(),levels,...sources.map(file=>sha(readFileSync(new URL(file,root))))]));
}

// Keep the same UV cells even on machines that only have vertex colour.
// Only this synchronous constructor sees the two offscreen placeholders.
export function gateLayout() {
  const previous=globalThis.document;
  try {
    globalThis.document={createElement:()=>{
      const canvas={getContext:()=>({canvas,scale(){},fillRect(){}})};
      return canvas;
    }};
    class Layout extends Shape {
      cell(w,h) { return super.cell(w,h); }
    }
    const scene=new T.Group();
    let light;
    const dispose=buildHall({THREE:T,Shape:Layout,scene,glow(material,full,day) {
      light={material,full,day};
      return ()=>{};
    }},{x:0,y:0,z:0});
    const [mesh]=scene.children;
    if (scene.children.length!==1 || !mesh.isMesh || mesh.material!==light?.material)
      throw Error('Unexpected gate lighting');
    return {mesh,light,dispose};
  } finally {
    if (previous===undefined) delete globalThis.document;
    else globalThis.document=previous;
  }
}

// Four pixels per source pixel on each axis, with identical layout.
// Compare painted UVs with the canvas-free stage before accepting an atlas.
export async function gatePaint() {
  if (!canPaint()) return;
  const {day,night,uv}=await paintDocument(add=>{
    for (const path of gateFiles) add(path.slice(7),readFileSync(new URL(path,root)));
  },page=>page.evaluate(async()=>{
    const load=file=>import(new URL(file+'.js',document.baseURI).href);
    const T=await load('three.module'),scene=new T.Group();
    const {buildHall}=await load('sites/jamsil-hall');
    const {Shape}=await load('sites/shape');
    class Sharp extends Shape {
      constructor(three,settings) { super(three,{...settings,px:4}); }
    }
    const dispose=buildHall({THREE:T,Shape:Sharp,scene,glow:()=>()=>{}},{x:0,y:0,z:0});
    try {
      const [mesh]=scene.children;
      const png=t=>{
        t.updateMatrix();
        if (!t.isCanvasTexture || !t.flipY || t.colorSpace!==T.SRGBColorSpace ||
            !t.matrix.equals(new T.Matrix3())) throw Error('Unexpected gate mapping');
        return t.image.toDataURL('image/png').split(',')[1];
      };
      return {day:png(mesh.material.map),night:png(mesh.material.emissiveMap),
        uv:Array.from(mesh.geometry.attributes.uv.array)};
    } finally { dispose(); }
  }));
  return {day:Buffer.from(day,'base64'),night:Buffer.from(night,'base64'),uv};
}

export function appendGate(doc,paint,levels) {
  const {mesh,light,dispose}=gateLayout();
  try {
    const g=mesh.geometry;
    // Shape stores the GPU attributes with a fourth padding component.
    for (const key of ['color','normal']) {
      const a=g.getAttribute(key);
      if (a.itemSize!==4 || !a.normalized) throw Error('Unexpected gate attribute '+key);
      g.setAttribute(key,new T.BufferAttribute(a.array.filter((_,i)=>i%4!==3),3,true));
    }
    const node=append(doc,doc.getRoot().listScenes()[0],mesh);
    const prim=node.getMesh().listPrimitives()[0],mat=prim.getMaterial();
    if (!paint) return node;
    const uv=prim.getAttribute('TEXCOORD_0').getArray();
    if (!(uv instanceof Uint16Array) || uv.length!==paint.uv.length ||
        !uv.every((x,i)=>x===paint.uv[i])) throw Error('Gate atlas moved');
    for (let i=1;i<uv.length;i+=2) uv[i]=65535-uv[i];
    const image=bytes=>doc.createTexture().setMimeType('image/png').setImage(bytes);
    mat.setBaseColorTexture(image(paint.day)).setEmissiveTexture(image(paint.night));
    for (const info of [mat.getBaseColorTextureInfo(),mat.getEmissiveTextureInfo()])
      info.setWrapS(33071).setWrapT(33071);
    mat.setEmissiveFactor(mesh.material.emissive.toArray());
    mat.setExtras({lampRamp:levels.map(k=>light.day+(light.full-light.day)*k)});
    return node;
  } finally { dispose(); }
}
