// Zero-Hitch Engine 코어: 1.8ms 프레임 예산 GPU 커밋, 프러스텀+속도 우선순위, 셰이더 예열, 제로-GC 라벨/컬링, 무누수 GPU 해제
import * as THREE from './three-ns.js';
import { CHUNK_SIZE } from './chunk-format.js';

const MAT_MAPS = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap'];
export function disposeObject3D(root) {
  if (!root) return;
  root.traverse(o => {
    if (!o.isMesh && !o.isSprite) return;
    if (!o.userData?.sharedGeo) o.geometry?.dispose();
    if (o.isInstancedMesh) o.dispose?.();
    if (o.userData?.ownMat && o.material) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m) continue;
        for (const k of MAT_MAPS) m[k]?.dispose();
        m.dispose();
      }
    }
  });
}

export function createZeroHitch({ renderer, scene, camera }) {
  const _projMat = new THREE.Matrix4(), _lastProjMat = new THREE.Matrix4(), _frustum = new THREE.Frustum(), _camPos = new THREE.Vector3();
  let frustumReady = false, prewarmMs = 0, prewarmed = false;

  const MAX_LABELS = 10;
  const _topLabels = new Array(MAX_LABELS).fill(null);
  const _topDists = new Float32Array(MAX_LABELS);

  function updateFrustum(cam = camera) {
    if (!cam) return;
    cam.updateMatrixWorld();
    _projMat.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (!frustumReady || !_lastProjMat.equals(_projMat)) {
      _frustum.setFromProjectionMatrix(_projMat);
      _lastProjMat.copy(_projMat);
      frustumReady = true;
    }
    _camPos.copy(cam.position);
    return _frustum;
  }

  function prewarmShaders(extraMaterials = [], extraTextures = [], cutawayMaterials = []) {
    const t0 = performance.now();
    let warmGroup = null, triGeo = null;
    const tempMats = [];
    try {
      if (extraMaterials.length || cutawayMaterials.length) {
        warmGroup = new THREE.Group();
        triGeo = new THREE.BufferGeometry();
        for (const [k, a, s] of [
          ['position', [0, -9999, 0, 0.1, -9999, 0, 0, -9998.9, 0], 3],
          ['normal', [0, 1, 0, 0, 1, 0, 0, 1, 0], 3],
          ['color', [1, 1, 1, 1, 1, 1, 1, 1, 1], 3],
          ['surfaceDetail', [0, 0, 0], 1],
          ['uv', [0, 0, 1, 0, 0, 1], 2],
        ]) triGeo.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
        const addM = mat => { const m = new THREE.Mesh(triGeo, mat); m.frustumCulled = false; warmGroup.add(m); };
        for (const mat of extraMaterials) if (mat) addM(mat);
        for (const mat of cutawayMaterials) {
          if (!mat) continue;
          const cm = mat.clone();
          cm.transparent = true; cm.opacity = 0.34; cm.depthWrite = false; cm.needsUpdate = true;
          tempMats.push(cm); addM(cm);
        }
        scene.add(warmGroup);
      }
      renderer.compile(scene, camera);
      if (typeof renderer.initTexture === 'function') for (const tex of extraTextures) if (tex) renderer.initTexture(tex);
      prewarmed = true;
    } catch (e) {
      console.warn('prewarmShaders skipped:', e);
    } finally {
      if (warmGroup) scene.remove(warmGroup);
      triGeo?.dispose();
      for (const cm of tempMats) cm.dispose();
    }
    prewarmMs = +(performance.now() - t0).toFixed(1);
    return prewarmMs;
  }

  // 모든 지명·역·봉우리 이름표를 1024px 폭 콤팩트 아틀라스(페이지당 1 GPU 텍스처)로 통합해 지연 업로드 및 VRAM 절감
  const BG = { station: 'rgba(30,90,200,.85)', peak: 'rgba(40,90,50,.85)', gu: 'rgba(30,41,59,.82)' };
  const MAXD = { place: 2200, peak: 1800, campus: 2000 };
  const LFONT = 'bold 28px Pretendard, sans-serif';
  function createPlaceLabels(places, heightAtFn) {
    const items = [];
    for (const p of places || []) {
      if (p.kind === 'place' && !/동$/.test(p.name)) continue;
      const txt = p.kind === 'station' ? '🚇 ' + p.name + '역' : p.kind === 'peak' ? '⛰ ' + p.name + (p.ele ? ` ${Math.round(p.ele)}m` : '') : p.name;
      items.push({ p, txt });
    }
    const labels = [], atlasTextures = [], W = 1024, CH = 44, MAX_H = 1024;
    const mc = document.createElement('canvas').getContext('2d');
    mc.font = LFONT;
    const pages = [];
    let cur = { rows: 1, x: 2, y: 2, rects: [] };
    for (const { p, txt } of items) {
      const tw = Math.min(W - 8, Math.ceil(mc.measureText(txt).width) + 24);
      if (cur.x + tw + 4 > W) { cur.x = 2; cur.y += CH; cur.rows++; }
      if (cur.y + CH > MAX_H) { pages.push(cur); cur = { rows: 1, x: 2, y: 2, rects: [] }; }
      cur.rects.push({ ox: cur.x, oy: cur.y, w: tw, h: CH - 4, p, txt });
      cur.x += tw + 4;
    }
    if (cur.rects.length) pages.push(cur);

    for (const pg of pages) {
      const H = Math.min(MAX_H, pg.rows * CH + 4), canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      const g = canvas.getContext('2d');
      g.font = LFONT; g.textBaseline = 'middle';
      for (const r of pg.rects) {
        g.fillStyle = BG[r.p.kind] || 'rgba(20,24,30,.7)';
        g.beginPath(); g.roundRect(r.ox, r.oy, r.w, r.h, 12); g.fill();
        g.fillStyle = '#fff';
        g.fillText(r.txt, r.ox + 12, r.oy + r.h * 0.52, r.w - 24);
      }
      const atlasTex = new THREE.CanvasTexture(canvas);
      atlasTex.colorSpace = THREE.SRGBColorSpace;
      atlasTex.minFilter = atlasTex.magFilter = THREE.LinearFilter;
      atlasTex.generateMipmaps = false;
      atlasTextures.push(atlasTex);

      for (const r of pg.rects) {
        const t = atlasTex.clone();
        t.repeat.set(r.w / W, r.h / H); t.offset.set(r.ox / W, 1 - (r.oy + r.h) / H);
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, depthTest: true, fog: false }));
        s.scale.set(r.w * 0.00052, r.h * 0.00052, 1);
        s.position.set(r.p.x, heightAtFn(r.p.x, r.p.z) + (r.p.kind === 'place' ? 60 : r.p.kind === 'peak' ? 25 : 30), r.p.z);
        s.renderOrder = 5; s.userData = r.p; s.visible = false;
        scene.add(s); labels.push(s);
      }
    }
    return { labels, atlasTextures };
  }

  // 라벨 스프라이트 프러스텀 + 최대 개수 제한 (Draw Calls 절감, GC 0건)
  function updateLabels(labels, cam = camera, hideAll = false, maxVis = 8) {
    if (!labels?.length) return 0;
    const cap = Math.min(MAX_LABELS, maxVis);
    updateFrustum(cam);
    _topLabels.fill(null, 0, cap); _topDists.fill(Infinity, 0, cap);
    if (hideAll) { for (let i = 0; i < labels.length; i++) labels[i].visible = false; return 0; }
    for (let i = 0; i < labels.length; i++) {
      const s = labels[i]; s.visible = false;
      const d2 = s.position.distanceToSquared(_camPos), maxD = MAXD[s.userData?.kind] || 1200;
      if (d2 > maxD * maxD || d2 < 900 || !_frustum.containsPoint(s.position)) continue;
      if (d2 < _topDists[cap - 1]) {
        let p = cap - 1;
        while (p > 0 && d2 < _topDists[p - 1]) { _topDists[p] = _topDists[p - 1]; _topLabels[p] = _topLabels[p - 1]; p--; }
        _topDists[p] = d2; _topLabels[p] = s;
      }
    }
    let count = 0;
    for (let i = 0; i < cap; i++) if (_topLabels[i]) { _topLabels[i].visible = true; count++; }
    return count;
  }

  // 원거리 상가 간판 메쉬 거리 컬링 (가독 거리 520m 초과 시 숨겨 Draw Calls 절약)
  function cullChunkDetails(loadedMap, cam = camera, signMaxDist = 520, fastFlight = false) {
    if (!loadedMap || !cam) return;
    const cx = cam.position.x;
    const cz = cam.position.z;
    const maxSq = signMaxDist * signMaxDist;
    for (const entry of loadedMap.values()) {
      const dx = entry.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5 - cx;
      const dz = entry.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5 - cz;
      const d2 = dx * dx + dz * dz;
      if (entry.signMesh) entry.signMesh.visible = d2 <= maxSq;
      const det = entry.group?.userData.det; // [T46·T49] 기본 건물 근거리 디테일: 청크 사각형까지 최근접 거리 180m 이내
      if (det) det.visible = !fastFlight && Math.hypot(Math.max(0, Math.abs(dx) - CHUNK_SIZE * 0.5), Math.max(0, Math.abs(dz) - CHUNK_SIZE * 0.5)) <= 180;
    }
  }

  function initTexture(tex) {
    if (tex && typeof renderer?.initTexture === 'function') {
      renderer.initTexture(tex);
    }
  }

  return {
    updateFrustum,
    prewarmShaders,
    initTexture,
    createPlaceLabels,
    updateLabels,
    cullChunkDetails,
    disposeObject3D,
    get info() {
      return { prewarmed, prewarmMs };
    },
  };
}
