import fs from 'node:fs';
import path from 'node:path';
// GLTFLoader 경량화: 이 게임이 쓸 수 없거나 쓰지 않는 확장 처리기를 번들에서 뺀다.
// - KHR_texture_basisu, KHR_draco_mesh_compression: KTX2Loader,DRACOLoader를 어디서도 설정하지 않아 원래도 동작하지 않는다.
//   draco는 원래처럼 같은 오류를 던지고, basisu는 원래처럼 대체 이미지로 넘어간다.
// - KHR_materials_diffuse_roughness, dispersion, iridescence, anisotropy, clearcoat, volume, bump, KHR_lights_punctual:
//   public 아래 GLB 724개 중 사용 0건(2026-12-10 확인). GLB 안 광원은 광원 수가 늘어 셰이더 비용이 커지므로 원래 쓰지 않는다.
//   새 에셋이 이 확장을 쓰면 해당 재질 효과만 빠지고 형상,색은 그대로 읽힌다.
// - KHR_materials_clearcoat, sheen, transmission, volume, bump, KHR_lights_punctual, EXT_texture_avif:
//   public 아래 GLB 764개 중 사용 0건(2026-12-10 확인). 투과(transmission)는 켜지면 장면을 한 번 더 그리므로 빼는 쪽이 성능에도 낫다.
//   GLB 속 조명은 무시되고(게임 조명 사용), AVIF 텍스처는 대체 이미지가 없으면 빠진다.
//   빌드할 때 public GLB를 훑어 빠진 확장을 쓰는 파일이 생기면 경고한다.
const DROP = ['DiffuseRoughness', 'Dispersion', 'TextureBasisU', 'Iridescence', 'Anisotropy', 'Clearcoat', 'Sheen', 'Transmission', 'Volume', 'Bump', 'Lights', 'TextureAVIF'];
const DROP_EXT = ['KHR_materials_diffuse_roughness', 'KHR_materials_dispersion', 'KHR_materials_iridescence', 'KHR_materials_anisotropy', 'KHR_materials_clearcoat', 'KHR_materials_sheen', 'KHR_materials_transmission', 'KHR_materials_volume', 'EXT_materials_bump', 'KHR_lights_punctual', 'EXT_texture_avif'];
function scanPublic(dir, hits = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) scanPublic(p, hits);
    else if (/\.glb$/i.test(e.name)) {
      try {
        const fd = fs.openSync(p, 'r'), h = Buffer.alloc(20); fs.readSync(fd, h, 0, 20, 0);
        const len = h.readUInt32LE(12), j = Buffer.alloc(len); fs.readSync(fd, j, 0, len, 20); fs.closeSync(fd);
        const used = JSON.parse(j.toString()).extensionsUsed || [];
        for (const x of used) if (DROP_EXT.includes(x)) hits.push(`${p}: ${x}`);
      } catch {}
    }
  }
  return hits;
}
export function gltfLeanPlugin() {
  return {
    name: 'seoul-gltf-lean',
    apply: 'build',
    buildStart() {
      const hits = fs.existsSync('public') ? scanPublic('public') : [];
      if (hits.length) this.warn(`gltf-lean: ${hits.length} GLB(s) use extensions dropped from GLTFLoader, their effect will be missing:\n  ${hits.slice(0, 10).join('\n  ')}`);
    },
    transform(code, id) {
      if (!/examples[\\/]jsm[\\/]loaders[\\/]GLTFLoader\.js$/.test(id)) return;
      let out = code, n = 0;
      for (const k of DROP) {
        const re = new RegExp(`this\\.register\\( function \\( parser \\) \\{\\s*return new GLTF(Materials)?${k}Extension\\( parser \\);\\s*\\} \\);`);
        if (re.test(out)) { out = out.replace(re, ''); n++; }
      }
      const draco = 'new GLTFDracoMeshCompressionExtension( json, this.dracoLoader )';
      if (out.includes(draco)) { out = out.replace(draco, "(() => { throw new Error( 'THREE.GLTFLoader: No DRACOLoader instance provided.' ); })()"); n++; }
      if (n !== DROP.length + 1) this.warn(`gltf-lean: ${n}/${DROP.length + 1} patches applied (three.js GLTFLoader changed?)`);
      return { code: out, map: null };
    },
  };
}
