// This is the emission stored by parts() before any per-site shading.
// Changing these rules invalidates generic GLB material conversions.
import { Color } from 'three';
import { glowName,prepareGlow } from '../../../src/landmarks/glow.js';

// glTF can share a material between named and unnamed primitives. Mark
// all users of the same lit material before serialising any of them.
export function lightsFor(nodes) {
  const view=new Map(),lamps=new Map();
  for (const node of nodes) {
    const mesh=node.getMesh(),list=mesh?.listPrimitives()??[];
    const name=list.length===1 && node.getName() || mesh?.getName();
    for(const prim of list) {
      const mat=prim.getMaterial();
      if (!mat || mat.getExtension('KHR_materials_unlit')) continue;
      if (!view.has(mat)) view.set(mat,{
        name:mat.getName(),emissive:new Color().fromArray(mat.getEmissiveFactor()),
        emissiveIntensity:mat.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength()??1
      });
      // Use the original strength here. The placement can override it.
      prepareGlow(view.get(mat),{},glowName(name));
    }
  }
  for (const [mat,material] of view) {
    if (!material._em && !mat.getEmissiveFactor().some(v=>v!==0)) continue;
    const lampTint=material._em?material.emissive.toArray():[0,0,0],lampPower=material._em??0;
    if (![...lampTint,lampPower].every(v=>Number.isFinite(v) && v>=0)) throw Error('Invalid GLB emission');
    lamps.set(mat,{lampTint,lampPower});
  }
  return lamps;
}

export const observatory='gyeongju-cheomseongdae';
export const observatoryModel='models/heroes/'+observatory;
export function stoneLight(id,tier,node,primitive) {
  return id===observatoryModel && tier==='base' && node.getName()==='Cheomseongdae' &&
    !primitive.getMaterial() && !!primitive.getAttribute('COLOR_0') && !!primitive.getAttribute('NORMAL');
}
