// GLTFLoader 경량화: 이 게임이 쓸 수 없거나 쓰지 않는 확장 처리기를 번들에서 뺀다.
// - KHR_texture_basisu, KHR_draco_mesh_compression: KTX2Loader,DRACOLoader를 어디서도 설정하지 않아 원래도 동작하지 않는다.
//   draco는 원래처럼 같은 오류를 던지고, basisu는 원래처럼 대체 이미지로 넘어간다.
// - KHR_materials_diffuse_roughness, dispersion, iridescence, anisotropy: public 아래 GLB 724개 중 사용 0건(2026-12-10 확인).
//   새 에셋이 이 확장을 쓰면 해당 재질 효과만 빠지고 형상,색은 그대로 읽힌다.
const DROP = ['DiffuseRoughness', 'Dispersion', 'TextureBasisU', 'Iridescence', 'Anisotropy'];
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
      const draco = 'new GLTFDracoMeshCompressionExtension( json, this.dracoLoader )';
      if (out.includes(draco)) { out = out.replace(draco, "(() => { throw new Error( 'THREE.GLTFLoader: No DRACOLoader instance provided.' ); })()"); n++; }
      if (n !== DROP.length + 1) this.warn(`gltf-lean: ${n}/${DROP.length + 1} patches applied (three.js GLTFLoader changed?)`);
      return { code: out, map: null };
    },
  };
}
