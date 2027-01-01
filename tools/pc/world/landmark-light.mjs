import { MeshStandardMaterial } from 'three';
import { prepareGlow,glowAmount,skylineGain } from '../../../src/landmarks/glow.js';
import { observatory,observatoryModel } from './landmark-emission.mjs';
export { lightsFor,observatoryModel,stoneLight } from './landmark-emission.mjs';

export function schedule(site,skyline) {
  const ramp=['noon','sunset','night'].map(phase=>
    glowAmount(site,phase)*skylineGain(site.id,skyline,phase!=='noon'));
  const power=site.emissiveNight??undefined;
  if (![...ramp,power??1].every(v=>Number.isFinite(v) && v>=0 && Number.isFinite(Math.fround(v))))
    throw Error('Invalid landmark illumination for '+site.id);
  return power===undefined?{ramp}:{ramp,power};
}

// This primitive has vertex colours and no glTF material. Run the same
// site finish as the web loader on its default material. Reapply after
// cache reuse so a lighting edit does not require another mesh conversion.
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
