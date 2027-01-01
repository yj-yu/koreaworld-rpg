// Render the same CanvasTexture as palaceLight in the local paint document.
// Capture the call while its material is being constructed, then replay it
// at four times the source resolution. Never substitute a system font box.
import { readFileSync } from 'node:fs';
import { encodeTexture,storeTexture } from '../ue-textures.mjs';
import { paintDocument } from './transport-paint.mjs';

async function tablet() {
  const [{MeshStandardMaterial},{prepareLandmarkMaterial}]=await Promise.all(
    ['./three.module.js','./surface-highlights.js'].map(path=>import(new URL(path,document.baseURI).href)));
  const m=new MeshStandardMaterial({name:'Timber_Dancheong',vertexColors:true});
  const type=CanvasRenderingContext2D.prototype,fill=type.fillText,draws=new Map();
  try {
    try {
      type.fillText=function(...args) {
        draws.set(this.canvas,{args,font:this.font,align:this.textAlign,baseline:this.textBaseline});
        return fill.apply(this,args);
      };
      prepareLandmarkMaterial(m,undefined,null,null,'changdeokgung');
    } finally { type.fillText=fill; }
    const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <emissivemap_fragment>',uniforms:{}};
    m.onBeforeCompile(shader);
    const ink=shader.uniforms.uPalaceInk?.value,canvas=ink?.image;
    const call=draws.get(canvas);
    if (!ink?.isCanvasTexture || !ink.flipY || !call || canvas.width!==256 || canvas.height!==64 ||
        call.args.length!==3 || Array.from(call.args[0]).length!==3) throw Error('Changed palace tablet');
    const out=document.createElement('canvas');
    out.width=1024; out.height=256;
    const ctx=out.getContext('2d',{willReadFrequently:true});
    ctx.scale(4,4);
    ctx.font=call.font;
    ctx.textAlign=call.align;
    ctx.textBaseline=call.baseline;
    ctx.fillStyle='#fff';
    // The three original characters differ. Reject both a blank canvas
    // and repeated missing-glyph outlines before hiding the GLB lettering.
    const stamps=new Set();
    for (const glyph of call.args[0]) {
      ctx.clearRect(0,0,256,64);
      ctx.fillText(glyph,128,52);
      const pixels=ctx.getImageData(384,0,256,256).data;
      let area=0,signature=0;
      for (let i=3;i<pixels.length;i+=4) {
        area+=pixels[i];
        signature=(Math.imul(signature,31)+pixels[i])|0;
      }
      if (area<255*1600 || area>255*44000) return [];
      stamps.add(signature);
    }
    if (stamps.size!==3) return [];
    ctx.clearRect(0,0,256,64);
    ctx.fillText(...call.args);
    return [out.toDataURL('image/png').split(',')[1]];
  } finally { m.dispose(); }
}

export async function palaceMask() {
  const [image]=await paintDocument(add=>{
    for (const name of ['surface-highlights','window-interior','session-time','street-surfaces','three-ns']) {
      const file=new URL('../../../src/'+name+'.js',import.meta.url);
      add(name+'.js',readFileSync(file,'utf8').replaceAll("from 'three'","from './three.module.js'"));
    }
  },page=>page.evaluate(tablet));
  if (image) return encodeTexture(Buffer.from(image,'base64'),1,33071,33071,true);
}

export async function palaceInk(pack,variants) {
  const base=variants.find(v=>v.tier==='base' && !v.package);
  if (!base) return;
  for (const p of base.parts) delete p.palaceInk;
  const pair=base.parts.filter(p=>p.palaceSurface==='Timber_Dancheong'||p.palaceSurface==='Bronze_Gold');
  if (pair.length!==2 || pair[0].palaceSurface===pair[1].palaceSurface) return;
  try {
    const data=await palaceMask();
    if (!data) throw Error('No CJK paint');
    const entry=storeTexture(pack,data);
    for (const p of pair) p.palaceInk=entry;
  } catch (error) { console.warn('인정전 원본 현판 유지 / Keeping GLB lettering',error.message); }
}
