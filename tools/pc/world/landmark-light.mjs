// Store colour on the mesh and the daily schedule on each placement.
// Two visits to the same GLB can have different lighting in the source.
import { Color, MeshStandardMaterial } from 'three';
import { glowName,prepareGlow,glowAmount,skylineGain } from '../../../src/landmarks/glow.js';

export function schedule(site,skyline) {
  const ramp=['noon','sunset','night'].map(phase=>
    glowAmount(site,phase)*skylineGain(site.id,skyline,phase!=='noon'));
  const power=site.emissiveNight??undefined;
  if (![...ramp,power??1].every(v=>Number.isFinite(v) && v>=0 && Number.isFinite(Math.fround(v))))
    throw Error('Invalid landmark illumination for '+site.id);
  return power===undefined?{ramp}:{ramp,power};
}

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

// This primitive has vertex colours and no glTF material. Run the same
// site finish as the web loader on its default material. Reapply after
// cache reuse so a lighting edit does not require another mesh conversion.
const observatory='gyeongju-cheomseongdae';
export const observatoryModel='models/heroes/'+observatory;
export function stoneLight(id,tier,node,primitive) {
  return id===observatoryModel && tier==='base' && node.getName()==='Cheomseongdae' &&
    !primitive.getMaterial() && !!primitive.getAttribute('COLOR_0') && !!primitive.getAttribute('NORMAL');
}

export async function finishStoneLight(id,variants) {
  if (id!==observatoryModel) return;
  const base=variants.find(v=>v.tier==='base' && !v.package);
  const parts=base?.parts.filter(p=>p.sourceNode==='Cheomseongdae' && p.vertexLight==='always' &&
    p.material==='prop' && !p.maps && !p.alpha && !p.lampRamp);
  if (parts?.length!==1) return;
  const {prepareLandmarkMaterial}=await import('../../../src/surface-highlights.js');
  const m=new MeshStandardMaterial({vertexColors:true});
  prepareLandmarkMaterial(m,undefined,null,null,observatory);
  const lit=prepareGlow(m,{},false);
  const lampTint=lit?m.emissive.toArray():[0,0,0],lampPower=lit?m._em:0;
  if (![...lampTint,lampPower,m.roughness,m.metalness].every(v=>Number.isFinite(v) && v>=0) ||
      m.roughness>1 || m.metalness>1) throw Error('Invalid observatory material');
  Object.assign(parts[0],{lampTint,lampPower,roughness:m.roughness,metal:m.metalness});
  m.dispose();
}
