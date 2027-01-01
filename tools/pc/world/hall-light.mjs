// Read the material hook on the shared GLB even when its KWM files are
// reused. This pass neither creates geometry nor schedules a second sunset.
import { MeshStandardMaterial } from 'three';
import { prepareLandmarkMaterial } from '../../../src/surface-highlights.js';
import { prepareGlow } from '../../../src/landmarks/glow.js';
import { lightsFor } from './landmark-light.mjs';

export function shrineBounce(shader) {
  // Only numeric constants cross into the editor. A changed lighting
  // equation needs a new adapter, never execute GLSL as JavaScript.
  const source=shader.fragmentShader.replace(/\s+/g,'');
  const axis=source.match(/floatbounce=max\(0\.0?,dot\(shrineNormal,normalize\(vec3\(([-+.,\deE]+)\)\)\)\);/);
  const gain=source.match(/totalEmissiveRadiance\*=diffuseColor\.rgb\*\(([-+.\deE]+)\+([-+.\deE]+)\*bounce\);/);
  if (!axis || !gain || !source.includes('vec3shrineNormal=inverseTransformDirection(normal,viewMatrix);'))
    throw Error('Unexpected Jongmyo bounce equation');
  const xyz=axis[1].split(',').map(Number),k=gain.slice(1).map(Number);
  if (xyz.length!==3 || xyz.some(n=>!Number.isFinite(n) || Math.abs(n)>8) ||
      Math.hypot(...xyz)<.001 || k.some(n=>!Number.isFinite(n) || n<0 || n>8))
    throw Error('Invalid Jongmyo light');
  return [...xyz,...k];
}

const palace=['Stone_Granite','Timber_Dancheong','Roof_Giwa','Bronze_Gold','Night_Emissive'];
function appearance(mat,name,site,node) {
  // The terrace has vertex paint but no night wash. Name only the
  // web primitive. The optional editor detail validates its actual beds.
  if (site==='jongmyo' && name==='Stone_Granite' && mat.getEmissiveFactor().every(v=>v===0))
    return {shrineSurface:name};
  const palaceKind=site==='changdeokgung' ? palace.indexOf(name) : -1;
  if (palaceKind<0 && (site!=='jongmyo' ||
      !['Roof_Giwa','Timber_Dancheong','Night_Emissive'].includes(name))) return;
  const m=new MeshStandardMaterial({name,vertexColors:true});
  try {
    m.emissive.fromArray(mat.getEmissiveFactor());
    m.emissiveIntensity=mat.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength()??1;
    m.roughness=mat.getRoughnessFactor();
    m.metalness=mat.getMetallicFactor();
    prepareLandmarkMaterial(m,undefined,null,null,site);
    if (!prepareGlow(m,{},false)) return;
    const lampTint=m.emissive.toArray(),lampPower=m._em;
    if (![...lampTint,lampPower].every(n=>n>=0 && Number.isFinite(Math.fround(n))))
      throw Error('Invalid hall material');
    const patch={lampTint,lampPower};
    if (palaceKind>=0 || name!=='Night_Emissive') {
      const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <emissivemap_fragment>',uniforms:{}};
      m.onBeforeCompile(shader);
      if (palaceKind>=0) {
        const {uPalaceFrame,uPalaceKind}=shader.uniforms;
        const origin=node.getWorldTranslation(),scale=node.getWorldScale();
        const frame=uPalaceFrame?.value;
        if (uPalaceKind?.value!==palaceKind || !frame || frame.length!==4 ||
            origin.some((v,k)=>Math.abs(v-frame[k])>1e-5) ||
            scale.some(v=>Math.abs(v-frame[3])>1e-9) ||
            Math.abs(node.getWorldRotation()[3])<.999999 ||
            !shader.fragmentShader.includes('vec3 p=vRoyal;'))
          throw Error('Changed Injeongjeon material coordinates');
        patch.palaceSurface=name;
      } else {
        patch.shrineSurface=name;
        patch.shrineBounce=shrineBounce(shader);
        patch.vertexLight='always';
      }
    }
    return patch;
  } finally {m.dispose();}
}

export function finishHall(id,variants,doc) {
  if (id!=='models/heroes/jongmyo' && id!=='models/heroes/changdeokgung') return;
  const site=id.split('/').at(-1);
  const base=variants.find(v=>v.tier==='base' && !v.package);
  if (!base) return;
  const nodes=[],prims=[];
  doc.getRoot().listScenes()[0].traverse(node=>{
    nodes.push(node);
    for (const prim of node.getMesh()?.listPrimitives()??[]) prims.push({node,prim});
  });
  if (prims.length!==base.parts.length) throw Error('Stale hall mesh count');
  const raw=lightsFor(nodes);
  for (const [i,{node,prim}] of prims.entries()) {
    const mat=prim.getMaterial(),p=base.parts[i];
    if (!mat || !prim.getAttribute('COLOR_0') || mat.getExtension('KHR_materials_unlit') ||
        p.material!=='prop' || !p.twoSided || p.maps || p.alpha || p.lampRamp) continue;
    if (p.sourceNode!==node.getName() || p.vertices!==prim.getAttribute('POSITION').getCount() ||
        p.indices!==prim.getIndices()?.getCount()) throw Error('Stale hall material order');
    // A previous visit's shaded part can come from the cache. Restore
    // its GLB defaults before applying this build's browser colour.
    delete p.shrineSurface;
    delete p.shrineBounce;
    delete p.palaceSurface;
    delete p.vertexLight;
    delete p.lampTint;
    delete p.lampPower;
    Object.assign(p,raw.get(mat),appearance(mat,mat.getName(),site,node));
  }
}
