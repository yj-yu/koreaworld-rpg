// 농촌과 항만 장비 모델 (Vite 번들 밖 모듈). farm-vehicles.js와 harbour-yards.js가 부른다. scripts/bake-work-vehicles.mjs가 굽는다.
// 같은 디자인의 세 단계: 디테일한 버전 work-vehicles.fmb(화질 보통 이상에서 아주 가까울 때), 일반 버전 work-vehicles-mid.fmb, 멀리 있는 버전 work-vehicles-far.fmb.
// 파일은 처음 필요할 때 한 번 받는다. 부른 쪽의 단순한 상자 모양은 받는 동안과 받지 못했을 때만 쓴다.
// Draw call: 종류마다 단계별로 1, 있을 때만. 흰 무채색(R=G=B) 꼭짓점만 인스턴스 색으로 칠하고, 유리(R이 낮은 짙은 청록)는 매끄럽게 빛난다.
import { iba } from './vehicle-geometry.js';
const packs = new Map();
export function parseWorkPack(ab) {
  const dv = new DataView(ab); if (dv.getUint32(0, true) !== 0x31424d46) throw Error('FMB1');
  const jl = dv.getUint32(4, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 8, jl))), out = {};
  for (const [name, id] of Object.entries(meta.models)) {
    const [vc, ic, , off] = meta.geos[id]; let o = 8 + jl + off;
    const pos = Float32Array.from(new Int16Array(ab, o, vc * 3), v => v * 5e-4); o += vc * 6; const idx = new Uint16Array(ab, o, ic).slice(); o += ic * 2;
    const norm = new Int8Array(ab, o, vc * 3).slice(); o += vc * 3; out[name] = { pos, idx, norm, col: Float32Array.from(new Uint8Array(ab, o, vc * 3), v => (v / 255) ** 2.2) };
  }
  return out;
}
const load = url => { if (!packs.has(url)) packs.set(url, fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(parseWorkPack).catch(e => { packs.delete(url); throw e; })); return packs.get(url); };

// kinds: 팩 안 이름들(번호 = 종류), fine: 디테일한 버전의 거리(m), dist: 일반 버전의 거리(m), cap: 종류마다 두 버전 각각의 최대 대수, farCap: 멀리 있는 버전의 최대 대수
export function workDetail({ THREE, scene, assetUrl, kinds, dist, fine = dist * .4, cap = 10, farCap = 72, quality = () => globalThis.__game?.env?.quality }) {
  let dead = false, near = 0; const meshes = [], mid = [], far = [], all = () => [...meshes, ...mid, ...far].filter(Boolean);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .12 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPane;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvPane = color.b > color.r * 1.3 && abs(color.g - color.b) < .01 && color.b < .25 ? 1. : 0.;\n#ifdef USE_INSTANCING_COLOR\nif (abs(color.r - color.g) > .0004 || abs(color.g - color.b) > .0004) vColor.rgb = color.rgb;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPane;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .1, vPane);');
  };
  mat.customProgramCacheKey = () => 'work-detail';
  const source = (file, to, max, tag) => { let asked = false, retry = 0; return () => {
    if (asked || dead || performance.now() < retry) return; asked = true;
    load(assetUrl(file)).then(P => {
      if (dead) return;
      kinds.forEach((name, k) => {
        const m = P[name], g = new THREE.BufferGeometry(); if (!m) return;
        g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.norm, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(m.col, 3)); g.setIndex(new THREE.BufferAttribute(m.idx, 1));
        const im = new THREE.InstancedMesh(g, mat, max); im.name = 'work-' + name + tag; im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = tag !== '-far'; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        im.instanceColor = iba(THREE, new Float32Array(max * 3).fill(1), 3); scene.add(im); to[k] = im;
      });
    }).catch(e => { asked = false; retry = performance.now() + 15000; console.warn('[work-models]', e); });
  }; };
  const askNear = source('models/work-vehicles.fmb', meshes, cap, ''), askMid = source('models/work-vehicles-mid.fmb', mid, cap, '-mid'), askFar = source('models/work-vehicles-far.fmb', far, farCap, '-far');
  let rich = true;
  const add = (m, M, c) => { if (!m || m.count >= m.instanceMatrix.count) return false; m.setMatrixAt(m.count, M); m.instanceColor.setXYZ(m.count++, c[0], c[1], c[2]); return true; };
  return {
    meshes, mid, far,
    begin() { near = 0; rich = quality() !== 'low'; for (const m of all()) m.count = 0; },
    // 여기서 그렸으면 true: 부른 쪽은 그 차의 단순한 모양을 접는다
    put(k, M, c, d) {
      askFar(); if (d <= dist) { near++; askMid(); if (rich && d <= fine) { askNear(); if (add(meshes[k], M, c)) return true; } if (add(mid[k], M, c)) return true; }
      return add(far[k], M, c);
    },
    end() { for (const m of all()) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } },
    get near() { return near; },
    dispose() { dead = true; for (const m of all()) { scene.remove(m); m.geometry.dispose(); m.dispose(); } mat.dispose(); },
  };
}
