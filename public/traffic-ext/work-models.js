// 농촌과 항만 장비 모델 (Vite 번들 밖 모듈). farm-vehicles.js와 harbour-yards.js가 부른다. scripts/bake-work-vehicles.mjs가 굽는다.
// 같은 디자인의 세 단계: 디테일한 버전 work-vehicles.fmb(화질 보통 이상에서 아주 가까울 때), 일반 버전 work-vehicles-mid.fmb, 멀리 있는 버전 work-vehicles-far.fmb.
// 파일은 처음 필요할 때 한 번 받는다. 부른 쪽의 단순한 상자 모양은 받는 동안과 받지 못했을 때만 쓴다.
// Draw call: 종류마다 단계별로 1, 있을 때만. 흰 무채색(R=G=B) 꼭짓점만 인스턴스 색으로 칠하고, 유리(R이 낮은 짙은 청록)는 매끄럽게 빛난다.
import { iba } from './vehicle-geometry.js';
const packs = new Map();
let linear;

// The same file covers farms and ports. Keep unused equipment in its original
// format, without a view pinning the entire download once a model is expanded.
function modelReader(bytes, vc, ic) {
  let model;
  return () => {
    if (model) return model;
    const n = vc * 3;
    const xyz = new Int16Array(bytes, 0, n);
    const idx = new Uint16Array(bytes, n * 2, ic).slice();
    const norm = new Int8Array(bytes, (n + ic) * 2, n).slice();
    const rgb = new Uint8Array(bytes, n * 3 + ic * 2, n);
    const pos = new Float32Array(n), col = new Float32Array(n);
    linear ??= Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
    for (let i = 0; i < n; i++) {
      pos[i] = xyz[i] * 5e-4;
      col[i] = linear[rgb[i]];
    }
    bytes = null;
    model = { pos, idx, norm, col };
    return model;
  };
}

export function parseWorkPack(ab) {
  const dv = new DataView(ab);
  if (dv.getUint32(0, true) !== 0x31424d46) throw Error('FMB1');
  const jl = dv.getUint32(4, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 8, jl))), out = {};
  for (const [name, id] of Object.entries(meta.models)) {
    const [vc, ic, , off] = meta.geos[id], start = 8 + jl + off;
    const end = start + vc * 12 + ic * 2;
    if (end > ab.byteLength) throw Error('truncated FMB1');
    Object.defineProperty(out, name, { enumerable: true, get: modelReader(ab.slice(start, end), vc, ic) });
  }
  return out;
}

// One request per LOD, shared even when a scene changes during the download.
// A failed entry may already have a successor when its last owner leaves.
function load(url, held) {
  let entry = packs.get(url);
  if (!entry) {
    entry = { users: 0, ready: false };
    entry.promise = fetch(url).then(r => {
      if (!r.ok) throw Error(r.status);
      return r.arrayBuffer();
    }).then(ab => {
      if (!entry.users) {
        packs.delete(url);
        return null;
      }
      const models = parseWorkPack(ab);
      entry.ready = true;
      return models;
    }).catch(error => {
      packs.delete(url);
      throw error;
    });
    packs.set(url, entry);
  }
  if (held.get(url) !== entry) {
    held.set(url, entry);
    entry.users++;
  }
  return entry.promise;
}

function release(held) {
  for (const [url, entry] of held) {
    entry.users--;
    if (!entry.users && entry.ready && packs.get(url) === entry) packs.delete(url);
  }
  held.clear();
}

// Send the whole live prefix on a change, even after a skipped draw.
function upload(attr, count) {
  attr.clearUpdateRanges();
  attr.addUpdateRange(0, count * attr.itemSize);
  attr.needsUpdate = true;
}

// Parked vehicles keep their pose and even moving vehicles usually keep
// their paint. Compare at buffer precision before touching the live row.
function write(attr, row, values) {
  const start = row * attr.itemSize;
  for (let i = 0; i < attr.itemSize; i++) {
    if (attr.array[start + i] === Math.fround(values[i])) continue;
    attr.array.set(values, start);
    attr.workChanged = true;
    break;
  }
}
function publish(attr, count) {
  if (!attr.workChanged && attr.workCount === count) return;
  upload(attr, count);
  attr.workChanged = false;
  attr.workCount = count;
}

// kinds: 팩 안 이름들(번호 = 종류), fine: 디테일한 버전의 거리(m), dist: 일반 버전의 거리(m), cap: 종류마다 두 버전 각각의 최대 대수, farCap: 멀리 있는 버전의 최대 대수
export function workDetail({ THREE, scene, assetUrl, kinds, dist, fine = dist * .4, cap = 10, farCap = 72, quality = () => globalThis.__game?.env?.quality }) {
  const held = new Map();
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
    load(assetUrl(file), held).then(async P => {
      // Loading all levels at once must not turn into one long decode on a phone.
      // The existing coarse vehicle remains visible until its replacement is ready.
      let until = performance.now() + 2;
      for (let k = 0; k < kinds.length; k++) {
        if (dead) return;
        if (k && performance.now() >= until) {
          if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
          else await new Promise(resolve => setTimeout(resolve, 0));
          if (dead) return;
          until = performance.now() + 2;
        }
        const name = kinds[k], m = P[name];
        if (!m) continue;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.norm, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(m.col, 3)); g.setIndex(new THREE.BufferAttribute(m.idx, 1));
        const im = new THREE.InstancedMesh(g, mat, max); im.name = 'work-' + name + tag; im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = tag !== '-far'; im.receiveShadow = true;
        // StreamDrawUsage keeps the WebGL hint without forcing a WebGPU
        // update on every frame. publish() tracks the actual changes.
        im.instanceMatrix.setUsage(35040);
        im.instanceColor = iba(THREE, new Float32Array(max * 3).fill(1), 3); scene.add(im); to[k] = im;
      }
    }).catch(e => { asked = false; retry = performance.now() + 15000; console.warn('[work-models]', e); });
  }; };
  const askNear = source('models/work-vehicles.fmb', meshes, cap, ''), askMid = source('models/work-vehicles-mid.fmb', mid, cap, '-mid'), askFar = source('models/work-vehicles-far.fmb', far, farCap, '-far');
  let rich = true;
  const add = (m, M, c) => {
    if (!m || m.count >= m.instanceMatrix.count) return false;
    write(m.instanceMatrix, m.count, M.elements);
    write(m.instanceColor, m.count++, c);
    return true;
  };
  return {
    meshes, mid, far,
    begin() { near = 0; rich = quality() !== 'low'; for (const m of all()) m.count = 0; },
    // 여기서 그렸으면 true: 부른 쪽은 그 차의 단순한 모양을 접는다
    put(k, M, c, d) {
      askFar(); if (d <= dist) { near++; askMid(); if (rich && d <= fine) { askNear(); if (add(meshes[k], M, c)) return true; } if (add(mid[k], M, c)) return true; }
      return add(far[k], M, c);
    },
    end(fallback, count) {
      let drawn = 0;
      for (const m of all()) {
        m.visible = m.count > 0;
        if (!m.visible) continue;
        drawn += m.count;
        publish(m.instanceMatrix, m.count);
        publish(m.instanceColor, m.count);
      }
      if (!fallback) return;
      // Scene movers read every transform, including the slots whose
      // placeholder triangles are collapsed because a model took over.
      fallback.count = count;
      fallback.visible = drawn < count;
      if (fallback.visible) {
        upload(fallback.instanceMatrix, count);
        upload(fallback.instanceColor, count);
        upload(fallback.geometry.attributes.iKind, count);
      }
    },
    get near() { return near; },
    dispose() {
      if (dead) return;
      dead = true;
      release(held);
      for (const m of all()) { scene.remove(m); m.geometry.dispose(); m.dispose(); }
      meshes.length = mid.length = far.length = 0;
      mat.dispose();
    },
  };
}
