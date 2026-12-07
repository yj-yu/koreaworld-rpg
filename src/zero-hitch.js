// Zero-Hitch Engine 코어: 1.8ms 프레임 예산 GPU 커밋, 프러스텀+속도 우선순위, 셰이더 예열, 제로-GC 라벨/컬링, 무누수 GPU 해제
import * as THREE from './three-ns.js';
import { CHUNK_SIZE } from './chunk-format.js';

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse(o => {
    if (!o.isMesh && !o.isSprite) return;
    if (!o.userData?.sharedGeo && o.geometry) {
      o.geometry.dispose();
    }
    if (o.isInstancedMesh && typeof o.dispose === 'function') {
      o.dispose();
    }
    if (o.userData?.ownMat && o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        m.map?.dispose();
        m.emissiveMap?.dispose();
        m.normalMap?.dispose();
        m.roughnessMap?.dispose();
        m.metalnessMap?.dispose();
        m.alphaMap?.dispose();
        m.dispose();
      }
    }
  });
}

export function createZeroHitch({ renderer, scene, camera }) {
  const _projMat = new THREE.Matrix4();
  const _lastProjMat = new THREE.Matrix4();
  const _frustum = new THREE.Frustum();
  const _box = new THREE.Box3();
  const _minV = new THREE.Vector3();
  const _maxV = new THREE.Vector3();
  const _camPos = new THREE.Vector3();
  let frustumReady = false;

  // 라벨 상위 K개 선택용 사전 할당 버퍼 (프레임당 GC 0건)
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

  function chunkInFrustum(tx, tz) {
    if (!frustumReady) return true;
    const x0 = tx * CHUNK_SIZE;
    const z0 = tz * CHUNK_SIZE;
    _minV.set(x0, -80, z0);
    _maxV.set(x0 + CHUNK_SIZE, 680, z0 + CHUNK_SIZE);
    _box.set(_minV, _maxV);
    return _frustum.intersectsBox(_box);
  }

  function scoreChunk(tx, tz, pos, vel, dNow, dLook) {
    const dist = dNow < dLook ? dNow : dLook;
    const inFrustum = chunkInFrustum(tx, tz);
    let aheadBoost = 0;
    if (vel) {
      const spd = Math.hypot(vel.x, vel.z);
      if (spd > 0.5) {
        const cx = tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const cz = tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const dx = cx - pos.x;
        const dz = cz - pos.z;
        const len = Math.hypot(dx, dz) || 1;
        const dot = (dx * vel.x + dz * vel.z) / (len * spd);
        if (dot > 0) aheadBoost = dot * Math.min(280, spd * 6);
      }
    }
    const priority = dist - (inFrustum ? 420 : 0) - aheadBoost;
    return { dist, inFrustum, priority };
  }

  function createCommitScheduler(commitFn, defaultBudgetMs = 1.8) {
    const pending = new Map();
    let lastCommitMs = 0;
    let lastCommitted = 0;
    let totalCommitted = 0;
    let overBudgetFrames = 0;

    function enqueue(item) {
      pending.set(item.key, item);
    }

    function cancel(key) {
      pending.delete(key);
    }

    function clear() {
      pending.clear();
    }

    function flush(budgetMs = defaultBudgetMs) {
      if (pending.size === 0) {
        lastCommitMs = 0;
        lastCommitted = 0;
        return 0;
      }
      const t0 = performance.now();
      let committed = 0;
      while (pending.size > 0) {
        let bestKey = null;
        let bestItem = null;
        let bestPri = Infinity;
        for (const [k, item] of pending) {
          if (item.priority < bestPri) {
            bestPri = item.priority;
            bestKey = k;
            bestItem = item;
          }
        }
        if (!bestItem) break;
        pending.delete(bestKey);
        commitFn(bestItem);
        committed++;
        totalCommitted++;
        const elapsed = performance.now() - t0;
        if (elapsed >= budgetMs) {
          if (elapsed > budgetMs * 1.5 && budgetMs < 100) overBudgetFrames++;
          break;
        }
      }
      lastCommitMs = +(performance.now() - t0).toFixed(2);
      lastCommitted = committed;
      return committed;
    }

    return {
      enqueue,
      cancel,
      clear,
      flush,
      stats() {
        return {
          commitQueue: pending.size,
          lastCommitMs,
          lastCommitted,
          totalCommitted,
          overBudgetFrames,
        };
      },
    };
  }

  let prewarmMs = 0;
  let prewarmed = false;

  function prewarmShaders(extraMaterials = [], extraTextures = [], cutawayMaterials = []) {
    const t0 = performance.now();
    let warmGroup = null;
    let triGeo = null;
    const tempMats = [];
    try {
      if (extraMaterials.length || cutawayMaterials.length) {
        warmGroup = new THREE.Group();
        triGeo = new THREE.BufferGeometry();
        triGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -9999, 0, 0.1, -9999, 0, 0, -9998.9, 0], 3));
        triGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
        triGeo.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
        triGeo.setAttribute('surfaceDetail', new THREE.Float32BufferAttribute([0, 0, 0], 1));
        triGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
        for (const mat of extraMaterials) {
          if (!mat) continue;
          const m = new THREE.Mesh(triGeo, mat);
          m.frustumCulled = false;
          warmGroup.add(m);
        }
        for (const mat of cutawayMaterials) {
          if (!mat) continue;
          const cm = mat.clone();
          cm.transparent = true;
          cm.opacity = 0.34;
          cm.depthWrite = false;
          cm.needsUpdate = true;
          tempMats.push(cm);
          const m = new THREE.Mesh(triGeo, cm);
          m.frustumCulled = false;
          warmGroup.add(m);
        }
        scene.add(warmGroup);
      }
      renderer.compile(scene, camera);
      if (typeof renderer.initTexture === 'function') {
        for (const tex of extraTextures) {
          if (tex) renderer.initTexture(tex);
        }
      }
      prewarmed = true;
    } catch (e) {
      console.warn('prewarmShaders skipped:', e);
    } finally {
      if (warmGroup) scene.remove(warmGroup);
      if (triGeo) triGeo.dispose();
      for (const cm of tempMats) cm.dispose();
    }
    prewarmMs = +(performance.now() - t0).toFixed(1);
    return prewarmMs;
  }

  // 모든 지명·역·봉우리 이름표를 1024px 폭 콤팩트 아틀라스(페이지당 1 GPU 텍스처)로 통합해 지연 업로드 및 VRAM 절감
  function createPlaceLabels(places, heightAtFn) {
    const items = [];
    for (const p of places || []) {
      if (p.kind === 'place' && !/동$/.test(p.name)) continue;
      const txt = p.kind === 'station'
        ? '🚇 ' + p.name + '역'
        : p.kind === 'peak'
          ? '⛰ ' + p.name + (p.ele ? ` ${Math.round(p.ele)}m` : '')
          : p.name;
      items.push({ p, txt });
    }
    const labels = [];
    const atlasTextures = [];
    const W = 1024, CH = 44, MAX_H = 1024;
    const mc = document.createElement('canvas').getContext('2d');
    mc.font = 'bold 28px Pretendard, sans-serif';

    const pages = [];
    let cur = { rows: 1, x: 2, y: 2, rects: [] };
    for (const { p, txt } of items) {
      const tw = Math.min(W - 8, Math.ceil(mc.measureText(txt).width) + 24);
      if (cur.x + tw + 4 > W) {
        cur.x = 2;
        cur.y += CH;
        cur.rows++;
      }
      if (cur.y + CH > MAX_H) {
        pages.push(cur);
        cur = { rows: 1, x: 2, y: 2, rects: [] };
      }
      cur.rects.push({ ox: cur.x, oy: cur.y, w: tw, h: CH - 4, p, txt });
      cur.x += tw + 4;
    }
    if (cur.rects.length) pages.push(cur);

    for (const pg of pages) {
      const H = Math.min(MAX_H, pg.rows * CH + 4);
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const g = canvas.getContext('2d');
      g.font = 'bold 28px Pretendard, sans-serif';

      for (const r of pg.rects) {
        g.fillStyle = r.p.kind === 'station'
          ? 'rgba(30,90,200,.85)'
          : r.p.kind === 'peak'
            ? 'rgba(40,90,50,.85)'
            : r.p.kind === 'gu'
              ? 'rgba(30,41,59,.82)'
              : 'rgba(20,24,30,.7)';
        g.beginPath();
        g.roundRect(r.ox, r.oy, r.w, r.h, 12);
        g.fill();
        g.fillStyle = '#fff';
        g.textBaseline = 'middle';
        g.fillText(r.txt, r.ox + 12, r.oy + r.h * 0.52, r.w - 24);
      }

      const atlasTex = new THREE.CanvasTexture(canvas);
      atlasTex.colorSpace = THREE.SRGBColorSpace;
      atlasTex.minFilter = THREE.LinearFilter;
      atlasTex.magFilter = THREE.LinearFilter;
      atlasTex.generateMipmaps = false;
      atlasTextures.push(atlasTex);

      for (const r of pg.rects) {
        const t = atlasTex.clone();
        t.repeat.set(r.w / W, r.h / H);
        t.offset.set(r.ox / W, 1 - (r.oy + r.h) / H);
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, depthTest: true, fog: false }));
        const k = 0.00052;
        s.scale.set(r.w * k, r.h * k, 1);
        const y = heightAtFn(r.p.x, r.p.z) + (r.p.kind === 'place' ? 60 : r.p.kind === 'peak' ? 25 : 30);
        s.position.set(r.p.x, y, r.p.z);
        s.renderOrder = 5;
        s.userData = r.p;
        s.visible = false;
        scene.add(s);
        labels.push(s);
      }
    }
    return { labels, atlasTextures };
  }

  // 라벨 스프라이트 프러스텀 + 최대 개수 제한 (Draw Calls 절감, GC 0건)
  function updateLabels(labels, cam = camera, hideAll = false, maxVis = 8) {
    if (!labels || !labels.length) return 0;
    const cap = Math.min(MAX_LABELS, maxVis);
    updateFrustum(cam);
    for (let i = 0; i < cap; i++) {
      _topLabels[i] = null;
      _topDists[i] = Infinity;
    }

    if (hideAll) {
      for (let i = 0; i < labels.length; i++) labels[i].visible = false;
      return 0;
    }

    for (let i = 0; i < labels.length; i++) {
      const s = labels[i];
      s.visible = false;
      const distanceSquared = s.position.distanceToSquared(_camPos);
      const kind = s.userData?.kind;
      const maxD = kind === 'place' ? 2200 : kind === 'peak' ? 1800 : kind === 'campus' ? 2000 : 1200;
      if (distanceSquared > maxD * maxD || distanceSquared < 30 * 30) continue;
      if (!_frustum.containsPoint(s.position)) continue;

      if (distanceSquared < _topDists[cap - 1]) {
        let posIdx = cap - 1;
        while (posIdx > 0 && distanceSquared < _topDists[posIdx - 1]) {
          _topDists[posIdx] = _topDists[posIdx - 1];
          _topLabels[posIdx] = _topLabels[posIdx - 1];
          posIdx--;
        }
        _topDists[posIdx] = distanceSquared;
        _topLabels[posIdx] = s;
      }
    }

    let count = 0;
    for (let i = 0; i < cap; i++) {
      const s = _topLabels[i];
      if (s) {
        s.visible = true;
        count++;
      }
    }
    return count;
  }

  // 원거리 상가 간판 메쉬 거리 컬링 (가독 거리 520m 초과 시 숨겨 Draw Calls 절약)
  function cullChunkDetails(loadedMap, cam = camera, signMaxDist = 520) {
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
      if (det) det.visible = Math.hypot(Math.max(0, Math.abs(dx) - CHUNK_SIZE * 0.5), Math.max(0, Math.abs(dz) - CHUNK_SIZE * 0.5)) <= 180;
    }
  }

  function initTexture(tex) {
    if (tex && typeof renderer?.initTexture === 'function') {
      renderer.initTexture(tex);
    }
  }

  return {
    updateFrustum,
    chunkInFrustum,
    scoreChunk,
    createCommitScheduler,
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
