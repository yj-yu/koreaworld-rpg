import fs from 'node:fs';
import path from 'node:path';
// GLTFLoader 경량화: 이 게임이 쓸 수 없거나 쓰지 않는 확장 처리기를 번들에서 뺀다.
// - KHR_texture_basisu, KHR_draco_mesh_compression: KTX2Loader,DRACOLoader를 어디서도 설정하지 않아 원래도 동작하지 않는다.
//   draco는 원래처럼 같은 오류를 던지고, basisu는 원래처럼 대체 이미지로 넘어간다.
// - KHR_materials_diffuse_roughness, dispersion, iridescence, anisotropy, clearcoat, volume, bump, KHR_lights_punctual:
//   public 아래 GLB 724개 중 사용 0건(2026-12-10 확인). GLB 안 광원은 광원 수가 늘어 셰이더 비용이 커지므로 원래 쓰지 않는다.
//   새 에셋이 이 확장을 쓰면 해당 재질 효과만 빠지고 형상,색은 그대로 읽힌다.
// - KHR_materials_clearcoat, sheen, transmission, volume, bump, KHR_lights_punctual, EXT_texture_avif, EXT_mesh_gpu_instancing:
//   public 아래 GLB 760개 중 사용 0건(2026-12-10 다시 확인, 쓰는 확장은 mesh_quantization, emissive_strength, texture_transform, specular, ior, webp뿐).
// - EXT_meshopt_compression, KHR_meshopt_compression: 번들 어디서도 setMeshoptDecoder를 부르지 않아 원래도 압축 파일을 못 읽는다(draco와 같음).
// - KHR_materials_specular, ior: 쓰는 파일은 가로수 3종(models/tree-*.glb)뿐인데 이들은 glb-lite(형상만)로 읽어 GLTFLoader를 거치지 않는다.
const DROP = ['DiffuseRoughness', 'Dispersion', 'TextureBasisU', 'Iridescence', 'Anisotropy',
  'Clearcoat', 'Sheen', 'Transmission', 'Volume', 'Bump', 'Lights', 'TextureAVIF', 'Specular', 'Ior'];
// - CUBICSPLINE 애니메이션 보간기(GLTFCubicSpline*Interpolant): public GLB 애니메이션 샘플러 2,008개가 전부 LINEAR(2026-12-10 확인).
//   CUBICSPLINE 파일이 들어오면 해당 트랙을 만들 때 분명한 오류를 낸다.
const CUBIC = /const interpolantType = \( this instanceof QuaternionKeyframeTrack \) \? GLTFCubicSplineQuaternionInterpolant : GLTFCubicSplineInterpolant;\s*return new interpolantType\( this\.times, this\.values, this\.getValueSize\(\) \/ 3, result \);/;
// - KHR_materials_unlit, glTF 카메라: public GLB 사용 0건. unlit 재질은 표준 PBR 재질로 읽히고, 카메라 노드는 빈 노드로 남는다.
const SWAP = [
  [/case EXTENSIONS\.KHR_MATERIALS_UNLIT:\s*extensions\[ extensionName \] = new GLTFMaterialsUnlitExtension\(\);\s*break;/, ''],
  [/if \( materialExtensions\[ EXTENSIONS\.KHR_MATERIALS_UNLIT \] \) \{/, 'if ( false ) {'],
  [/loadCamera\( cameraIndex \) \{[\s\S]*?return Promise\.resolve\( camera \);\s*\}/, 'loadCamera() { return Promise.resolve( new Object3D() ); }'],
];
const DROP_RAW = [
  /this\.register\( function \( parser \) \{\s*return new GLTFMeshoptCompression\( parser, EXTENSIONS\.EXT_MESHOPT_COMPRESSION \);\s*\} \);/,
  /this\.register\( function \( parser \) \{\s*return new GLTFMeshoptCompression\( parser, EXTENSIONS\.KHR_MESHOPT_COMPRESSION \);\s*\} \);/,
  /this\.register\( function \( parser \) \{\s*return new GLTFMeshGpuInstancing\( parser \);\s*\} \);/,
];
const DROP_EXT = ['KHR_materials_diffuse_roughness', 'KHR_materials_dispersion', 'KHR_materials_iridescence', 'KHR_materials_anisotropy', 'KHR_materials_clearcoat', 'KHR_materials_sheen', 'KHR_materials_transmission', 'KHR_materials_volume', 'EXT_materials_bump', 'KHR_lights_punctual', 'EXT_texture_avif', 'KHR_materials_unlit', 'EXT_mesh_gpu_instancing', 'EXT_meshopt_compression', 'KHR_meshopt_compression'];
// 빌드할 때 public GLB를 훑어 빠진 확장을 쓰는 파일이 생기면 경고한다(specular, ior은 glb-lite 가로수 전용이라 제외).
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
      for (const re of DROP_RAW) if (re.test(out)) { out = out.replace(re, ''); n++; }
      for (const [re, to] of SWAP) if (re.test(out)) { out = out.replace(re, to); n++; }
      if (CUBIC.test(out)) { out = out.replace(CUBIC, "throw new Error( 'THREE.GLTFLoader: CUBICSPLINE animation is not bundled (see scripts/vite-gltf-lean.mjs).' );"); n++; }
      const draco = 'new GLTFDracoMeshCompressionExtension( json, this.dracoLoader )';
      if (out.includes(draco)) { out = out.replace(draco, "(() => { throw new Error( 'THREE.GLTFLoader: No DRACOLoader instance provided.' ); })()"); n++; }
      if (n !== DROP.length + DROP_RAW.length + SWAP.length + 2) this.warn(`gltf-lean: ${n}/${DROP.length + DROP_RAW.length + SWAP.length + 2} patches applied (three.js GLTFLoader changed?)`);
      return { code: out, map: null };
    },
  };
}
