// 번들 밖 모듈(public/app-ext, 게임은 URL로 불러 make(의존성)을 부름; node 테스트,스크립트는 src 의 같은 이름 파일이 같은 make 를 불러 같은 이름으로 내보냄)
// 서울 5대 산악(북한산,남산,관악산,도봉산,인왕산) 목재 전망데크 & 이정표 인스턴서
export default function make(__lib) {
const { THREE, GLTFLoader, assetUrl, propLevels } = __lib;

// [mountainIdx, lat, lon, yawRad], 0:북한산 1:남산 2:관악산 3:도봉산 4:인왕산 (HDEM,건물,도로,랜드마크 전수 감사, 겹침 0)
const MOUNTAIN_DECKS = [
  [0, 37.65840, 126.97857, 1.893],  // 북한산 백운대
  [0, 37.62080, 126.98520, 2.141],  // 북한산 보국문 능선
  [0, 37.62575, 126.95634, -2.759], // 북한산 비봉 능선
  [1, 37.55150, 126.99067, 1.742],  // 남산 팔각정 동측
  [1, 37.54940, 126.98950, -0.428], // 남산 남측 전망대
  [1, 37.55350, 126.98680, 2.625],  // 남산 북측 성곽
  [2, 37.44520, 126.96437, 2.628],  // 관악산 연주대
  [2, 37.44750, 126.95967, -2.188], // 관악산 자운암 능선
  [2, 37.45620, 126.96820, 1.776],  // 관악산 선유천 능선
  [3, 37.69860, 127.01580, 1.356],  // 도봉산 신선대
  [3, 37.69450, 127.01850, 1.085],  // 도봉산 자운봉 남릉
  [3, 37.67420, 127.01920, 2.129],  // 도봉산 우이암 능선
  [4, 37.58470, 126.95844, 1.237],  // 인왕산 정상 성곽
  [4, 37.58068, 126.96053, 1.658],  // 인왕산 범바위
  [4, 37.58290, 126.95940, 0.894],  // 인왕산 치마바위 능선
];

function createMountainDecks({ scene, manifest, heightAt, streamer, isLowSpec, loadGlb } = {}) {
  const { lat, lon, kx, kz } = manifest.origin;
  const sites = MOUNTAIN_DECKS.map(([mtn, la, lo, yaw]) => ({
    mtn, lat: la, lon: lo, yaw, x: (lo - lon) * kx, z: (lat - la) * kz,
  }));

  const uNight = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.12, envMapIntensity: 0.55 });
  mat.onBeforeCompile = s => {
    s.uniforms.uNight = uNight;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat mLed=smoothstep(.55,.85,vColor.r-vColor.b)*smoothstep(.65,.9,vColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.14,.12),mLed*(1.-uNight));')
      .replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.6,.14)*(mLed*uNight*1.85);');
  };
  mat.customProgramCacheKey = () => 'r21-md';

  let mesh = null, levels = null, gm = null, disposed = false, lastC = -1, lastX = 1e9, lastZ = 1e9;
  const m4 = new THREE.Matrix4();

  // 디테일과 멀리 버전 (seoul-mountain-deck-hi, -far): 거리별 전환은 prop-levels.js가 맡는다
  const version = async ext => {
    const gltf = await new GLTFLoader().loadAsync(assetUrl(`models/seoul-mountain-deck${ext}.glb`));
    let geo = null;
    gltf.scene.traverse(o => { geo ||= o.isMesh && o.geometry; });
    return geo;
  };

  const readyPromise = (loadGlb ? loadGlb() : new GLTFLoader().loadAsync(assetUrl('models/seoul-mountain-deck.glb'))).then(gltf => {
    let geo = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      if (!geo) { geo = o.geometry; gm = o.matrixWorld.clone(); }
      else o.geometry.dispose();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m?.dispose?.());
    });
    if (!geo) return;
    if (disposed) { geo.dispose(); return; }
    mesh = new THREE.InstancedMesh(geo, mat, sites.length);
    mesh.name = 'mountain-decks';
    mesh.count = 0;
    mesh.visible = true;
    mesh.frustumCulled = false;
    mesh.onBeforeRender = () => { mesh.frustumCulled = true; delete mesh.onBeforeRender; };
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    lastC = -1;
    propLevels?.().then(m => { if (!disposed) levels = m.attachLevels({ THREE, scene, mesh, hi: () => version('-hi'), far: () => version('-far') }); }, () => {});
  }, () => {});

  return {
    readyPromise,
    sites,
    get mesh() { return mesh; },
    get count() { return mesh?.visible ? mesh.count : 0; },
    update(_dt, p, tod) {
      if (disposed || !mesh || !p) return;
      if (isLowSpec?.()) { mesh.visible = false; return; }
      const c = (streamer?.committedCount || 0) + (streamer?.terrainLoaded || 0) * 1024;
      if (c !== lastC || Math.hypot(p.x - lastX, p.z - lastZ) > 350) {
        lastC = c; lastX = p.x; lastZ = p.z;
        let n = 0;
        for (const s of sites) {
          if ((s.x - p.x) ** 2 + (s.z - p.z) ** 2 > 1296e4) continue;
          const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
          let y = heightAt(s.x, s.z);
          for (const lx of [-2, 0, 2]) {
            const h = heightAt(s.x + lx * cy - 1.75 * sy, s.z - lx * sy - 1.75 * cy);
            if (h > y) y = h;
          }
          mesh.setMatrixAt(n++, m4.makeRotationY(s.yaw).setPosition(s.x, y + 0.1, s.z).multiply(gm));
        }
        mesh.count = n;
        mesh.instanceMatrix.needsUpdate = true;
        if (n) mesh.computeBoundingSphere();
      }
      uNight.value = Math.max(tod === 'night' ? 1 : tod === 'sunset' ? 0.55 : 0, globalThis.__game?.env?.dark || 0);
      mesh.visible = mesh.count > 0 || !mesh.frustumCulled;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      levels?.dispose();
      if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.dispose(); mesh = null; }
      mat.dispose();
    },
  };
}
return { MOUNTAIN_DECKS, createMountainDecks };
}
