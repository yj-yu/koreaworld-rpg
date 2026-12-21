// Run only in the dedicated outfit process. The same avatar manager that
// owns the wardrobe in the game builds the body, rig, face and attachments.
import { readFileSync,realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WORLD_STATIC } from '../../../scripts/lib/world-static.mjs';
import { getSh,makeGeo,lruG,ldJ,svJ,setStreamerShaders } from '../../../src/streamer.js';
import { checkLook } from './wardrobe.mjs';

const root=new URL('../../../public/',import.meta.url);
const read=name=>{
  const file=new URL(name,root);
  if (!file.href.startsWith(root.href) || realpathSync(file)!==fileURLToPath(file)) throw Error('Unexpected asset');
  return readFileSync(file);
};
const meta=JSON.parse(read('data/avatar-meta.json'));
const pack=JSON.parse(read(meta.keys[3]));
const models=new Set([...Object.values(pack.bodies).map(b=>b.anims),
  ...pack.parts.map(p=>p.file)].map(f=>meta.keys[2]+f));
let mask;
async function atlas() {
  const {default:sharp}=await import('sharp');
  const {data,info}=await sharp(read(meta.keys[2]+'suiting.webp')).greyscale()
    .raw().toBuffer({resolveWithObject:true});
  return {width:info.width,height:info.height,pixels:data};
}
class WardrobeLoader extends GLTFLoader {
  loadAsync(path) {
    if (!models.has(path)) throw Error('Unknown garment');
    const bytes=read(path);
    return this.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  }
}
let avatar;
export async function atelier() {
  if (avatar) return avatar;
  if (globalThis.document || globalThis.__koopLib) throw Error('Use a dedicated outfit process');
  setStreamerShaders(JSON.parse(read('data/streamer-shaders.json')));
  globalThis.__koopLib={THREE,GLTFLoader:WardrobeLoader,getSh,makeGeo,lruG,ldJ,svJ};
  globalThis.fetch=async path=>{
    if (path!=='data/avatar-meta.json' && path!==meta.keys[3]) throw Error('No remote wardrobe assets');
    return new Response(read(path),{headers:{'Content-Type':'application/json'}});
  };
  const mod=await import('../../../public/avatar/avatar.js');
  const style=await import('../../../public/avatar/avatar-style.js');
  await mod.loadAvatarMeta();
  mod.setAvatarUi(WORLD_STATIC.avatarUi);
  const manager=mod.createAvatarManager({skins:{casual:new THREE.Group()},st:{mode:'walk'}});
  avatar={
    async dress(raw,street) {
      // Only the live game's seasonal colours can accompany a street look.
      // Never forward arbitrary makeDouble options from the transport.
      const weather={};
      if (street) {
        for (const k of ['mask','hat','scarf','tights']) {
          const value=street[k];
          if (value==null) continue;
          if (typeof value!=='string' || !/^#[0-9a-f]{6}$/i.test(value)) throw Error('Invalid seasonal dye');
          weather[k]=value;
        }
        weather.sleeve=street.sleeve===true;
      }
      let fittings,rig;
      const model=await manager.makeDouble(checkLook(raw),{...weather,deferFace:true,
        *batchOutfit(_,ins) {
          rig=ins;
          fittings={pieces:ins.pc,head:ins.hb,eyes:ins.sp,face:ins.fm,skull:ins.hx};
        }
      });
      if (!model) throw Error('The avatar manager could not build this outfit');
      model.fittings=fittings;
      fittings.refitAccessories=()=>{
        const {head,skull,eyes}=fittings;
        const attachment=head?.children.find(o=>o.name==='avatar-acc');
        if (!attachment || !skull || !eyes) return;
        const acc={...model.profile.acc};
        const kind=acc.ear?.[0];
        if (!['hoops','studs'].includes(kind)) return;
        // Other accessories still use the original fitting, with the high
        // detail ear now providing both the lobe and the clasp in one space.
        delete acc.ear;
        const geometry=style.buildHeadAcc(eyes,skull,acc,
          h=>'#'+new THREE.Color(h).multiplyScalar(.68).getHexString(),false);
        if (!geometry) attachment.visible=false;
        else {
          attachment.geometry.dispose();
          attachment.geometry=geometry;
        }
        return model.profile.acc.ear;
      };
      for(const {sl,m} of fittings.pieces) if (sl==='top' || sl==='legs' || sl==='feet') {
        const chart=m.geometry.attributes.uv && model.profile[sl]?.endsWith('-suit-'+sl);
        m.userData.koopGarment={slot:sl,id:model.profile[sl],atlas:chart?await (mask??=atlas()):null};
      }
      model.pose=(key,phase)=>{
        const clip=rig.ac[key];
        if (!clip || !(phase>=0 && phase<1)) throw Error('Unknown avatar clip');
        for (const {sl,m} of fittings.pieces) if (sl==='top') {
          m.userData.koopGarment.action=key;
          m.userData.koopGarment.phase=phase;
        }
        rig.mx.stopAllAction();
        clip.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
        clip.time=phase*clip.getClip().duration;
        rig.mx.update(0);
        for (const [bone,scale] of rig.sh) bone.scale.copy(scale);
        model.obj.updateMatrixWorld(true);
      };
      model.step(0,0);
      model.obj.updateMatrixWorld(true);
      return model;
    },
    dispose:()=>manager.dispose()
  };
  return avatar;
}
