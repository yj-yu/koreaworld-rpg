// GLTFLoader 경량화: 이 게임이 쓸 수 없거나 쓰지 않는 확장 처리기를 번들에서 뺀다.
// - KHR_texture_basisu, KHR_draco_mesh_compression: KTX2Loader,DRACOLoader를 어디서도 설정하지 않아 원래도 동작하지 않는다.
//   draco는 원래처럼 같은 오류를 던지고, basisu는 원래처럼 대체 이미지로 넘어간다.
// - KHR_materials_diffuse_roughness, dispersion, iridescence, anisotropy: public 아래 GLB 724개 중 사용 0건(2026-12-10 확인).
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
export function gltfLeanPlugin() {
  return {
    name: 'seoul-gltf-lean',
    apply: 'build',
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
