// Zero-Hitch Engine 코어: 프러스텀, 셰이더 예열, 아틀라스 라벨, 거리 컬링, 무누수 GPU 해제
import * as THREE from './three-ns.js';
import { CHUNK_SIZE } from './chunk-format.js';

const MAPS = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap'];
export function disposeObject3D(root) {
  root?.traverse(o => {
    if (!o.isMesh && !o.isSprite) return;
    if (!o.userData?.sharedGeo) o.geometry?.dispose();
    if (o.isInstancedMesh) o.dispose?.();
    if (o.userData?.ownMat && o.material) for (const m of [].concat(o.material)) {
      if (!m) continue;
      for (const k of MAPS) m[k]?.dispose();
      m.dispose();
    }
  });
}

// 정적 메시의 CPU 사본 해제: GPU 업로드 직후 정점 배열을 빈 배열로 바꾼다(three 문서의 onUpload 예). 인덱스는 남긴다.
// 다시 읽거나 needsUpdate 하지 않는 메시에만 쓴다(경계 구는 미리 계산되어 있어야 함).
export const dropCpu = (g, ix) => { for (const a of [...Object.values(g.attributes), ...(ix && g.index ? [g.index] : [])]) a.onUpload(function () { this.array = new this.array.constructor(0); }); return g; };

// 늦게 불러오는 GLB는 화면에 넣기 전에 병렬 컴파일(KHR_parallel_shader_compile)로 셰이더를 미리 만들어 첫 프레임 끊김을 없앤다
// 밤에는 해 그림자가 꺼져 셰이더 키가 달라지므로(shadowMapEnabled) 그림자 켬,끔 두 변형을 모두 만든다.
export let warmObj = () => Promise.resolve();
// 밤에만 보이는 메시(빛 웅덩이 등)도 낮에 미리 컴파일: 가시성을 잠깐 켜고 컴파일을 건 뒤 바로 되돌린다 (컴파일 대상 수집은 동기)
const _wq = [];
const _wFlush = () => { for (const o of _wq.splice(0)) { if (!o.parent && !o.isGroup) { if (!o.userData.wSkip) { o.userData.wSkip = 1; _wq.push(o); } continue; } const v = []; o.traverse(x => { v.push([x, x.visible]); x.visible = true; }); warmObj(o); for (const [x, b] of v) x.visible = b; } };
// 생성 직후(부팅 중)에는 렌더러 설정이 아직 달라 다른 셰이더 키로 컴파일되므로, 게임 프레임이 90번 돈 뒤 모아서 예열한다.
let _wf = 0;
export const warmHidden = o => { if (o) { _wq.push(o); _wf = 0; } };
export function createZeroHitch({ renderer, scene, camera }) {
  const cA = o => { try { return Promise.resolve(renderer.compileAsync?.(o, camera, scene)).catch(() => {}); } catch (e) { return Promise.resolve(); } };
  warmObj = o => { const sm = renderer.shadowMap, e = sm.enabled, a = cA(o); sm.enabled = !e; const b = cA(o); sm.enabled = e; return Promise.all([a, b]); };
  const _pm = new THREE.Matrix4(), _lpm = new THREE.Matrix4(), _fr = new THREE.Frustum(), _cp = new THREE.Vector3();
  const MAXL = 10, _tl = new Array(MAXL).fill(null), _td = new Float32Array(MAXL);
  let frOk = false, prewarmMs = 0, prewarmed = false;

  // 비동기 셰이더 컴파일: 새 셰이더 조합을 쓰는 물체가 장면에 붙으면 KHR_parallel_shader_compile로 백그라운드 컴파일이
  // 끝날 때까지 그리지 않는다(visible 게터로 가림, 그 사이 코드가 바꾼 visible 값은 그대로 기억). 첫 등장 때 수백 ms 멈춤 대신 잠깐 늦게 나타난다.
  const props = renderer?.properties, Ob = THREE.Object3D.prototype, add0 = Ob.add, done = new WeakSet();
  let asyncOk = !!(props && renderer.compile && (renderer.extensions?.has?.('KHR_parallel_shader_compile') || /[?&]hz=1/.test(location.search)));
  const inScene = o => { for (let i = 0; o && i < 64; o = o.parent, i++) if (o === scene) return true; return false; };
  const fresh = o => { let n = 0; o.traverse(c => { if (n || !(c.isMesh || c.isPoints || c.isLine || c.isSprite)) return; for (const m of [].concat(c.material)) if (m && !done.has(m)) { if (props.get(m).currentProgram) done.add(m); else n = 1; } }); return n; };
  const gate = o => {
    // compileAsync는 경량 three 빌드에서 빠져 있어 compile(제출만, 비차단) 뒤 프로그램 isReady를 직접 확인한다
    const ms = [...renderer.compile(o, camera, scene)], t0 = performance.now();
    let want = o.visible, live = 1;
    Object.defineProperty(o, 'visible', { configurable: true, get: () => false, set: v => { want = v; } });
    const open = () => { if (!live) return; live = 0; delete o.visible; o.visible = want; };
    const poll = () => { if (!live) return; if (performance.now() - t0 > 4000 || ms.every(m => { const p = props.get(m).currentProgram; return !p || p.isReady(); })) open(); else setTimeout(poll, 10); };
    poll();
  };
  if (asyncOk) Ob.add = function (...a) { const r = add0.apply(this, a); try { if (asyncOk && inScene(this)) for (const o of a) if (o?.isObject3D && fresh(o)) gate(o); } catch (e) { asyncOk = false; console.warn('async compile off', e); } return r; };

  const initTexture = t => { if (t && typeof renderer?.initTexture === 'function') renderer.initTexture(t); };

  function updateFrustum(cam = camera) {
    if (!cam) return;
    cam.updateMatrixWorld();
    _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (!frOk || !_lpm.equals(_pm)) { _fr.setFromProjectionMatrix(_pm); _lpm.copy(_pm); frOk = true; }
    _cp.copy(cam.position);
    return _fr;
  }

  function prewarmShaders(extraMats = [], extraTex = [], cutMats = []) {
    const t0 = performance.now(), tmp = [];
    let wg = null, tg = null;
    try {
      if (extraMats.length || cutMats.length) {
        wg = new THREE.Group(); tg = new THREE.BufferGeometry();
        for (const [k, a, s] of [['position', [0, -9999, 0, .1, -9999, 0, 0, -9998.9, 0], 3], ['normal', [0, 1, 0, 0, 1, 0, 0, 1, 0], 3], ['color', [1, 1, 1, 1, 1, 1, 1, 1, 1], 3], ['surfaceDetail', [0, 0, 0], 1], ['uv', [0, 0, 1, 0, 0, 1], 2]])
          tg.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
        const add = m => { const o = new THREE.Mesh(tg, m); o.frustumCulled = false; wg.add(o); };
        for (const m of extraMats) if (m) add(m);
        for (const m of cutMats) if (m) { const c = m.clone(); c.transparent = true; c.opacity = .34; c.depthWrite = false; c.needsUpdate = true; tmp.push(c); add(c); }
        scene.add(wg);
      }
      renderer.compile(scene, camera);
      for (const t of extraTex) initTexture(t);
      prewarmed = true;
    } catch (e) { console.warn('prewarmShaders skipped:', e); }
    finally { if (wg) scene.remove(wg); tg?.dispose(); for (const c of tmp) c.dispose(); }
    return (prewarmMs = +(performance.now() - t0).toFixed(1));
  }

  const BG = { station: 'rgba(30,90,200,.85)', peak: 'rgba(40,90,50,.85)', gu: 'rgba(30,41,59,.82)' };
  const MAXD = { place: 2200, peak: 1800, campus: 2000 }, LF = 'bold 28px Pretendard Variable, sans-serif';
  function createPlaceLabels(places, hAt) {
    const items = [], labels = [], atlasTextures = [], W = 1024, CH = 44, MH = 1024, pages = [];
    for (const p of places || []) {
      if (p.kind === 'place' && !/동$/.test(p.name)) continue;
      items.push({ p, txt: p.kind === 'station' ? '🚇 ' + p.name + '역' : p.kind === 'peak' ? '⛰ ' + p.name + (p.ele ? ` ${Math.round(p.ele)}m` : '') : p.name });
    }
    const mc = document.createElement('canvas').getContext('2d'); mc.font = LF;
    let cur = { rows: 1, x: 2, y: 2, rects: [] };
    for (const { p, txt } of items) {
      const tw = Math.min(W - 8, Math.ceil(mc.measureText(txt).width) + 24);
      if (cur.x + tw + 4 > W) { cur.x = 2; cur.y += CH; cur.rows++; }
      if (cur.y + CH > MH) { pages.push(cur); cur = { rows: 1, x: 2, y: 2, rects: [] }; }
      cur.rects.push({ ox: cur.x, oy: cur.y, w: tw, h: CH - 4, p, txt }); cur.x += tw + 4;
    }
    if (cur.rects.length) pages.push(cur);
    for (const pg of pages) {
      const H = Math.min(MH, pg.rows * CH + 4), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'); g.font = LF; g.textBaseline = 'middle';
      for (const r of pg.rects) { g.fillStyle = BG[r.p.kind] || 'rgba(20,24,30,.7)'; g.beginPath(); g.roundRect(r.ox, r.oy, r.w, r.h, 12); g.fill(); g.fillStyle = '#fff'; g.fillText(r.txt, r.ox + 12, r.oy + r.h * .52, r.w - 24); }
      const at = new THREE.CanvasTexture(cv);
      at.colorSpace = THREE.SRGBColorSpace; at.minFilter = at.magFilter = THREE.LinearFilter; at.generateMipmaps = false;
      atlasTextures.push(at);
      for (const r of pg.rects) {
        const t = at.clone(); t.repeat.set(r.w / W, r.h / H); t.offset.set(r.ox / W, 1 - (r.oy + r.h) / H);
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, fog: false }));
        s.scale.set(r.w * 52e-5, r.h * 52e-5, 1);
        s.position.set(r.p.x, hAt(r.p.x, r.p.z) + (r.p.kind === 'place' ? 60 : r.p.kind === 'peak' ? 25 : 30), r.p.z);
        s.renderOrder = 5; s.userData = r.p; s.visible = false;
        scene.add(s); labels.push(s);
      }
    }
    return { labels, atlasTextures };
  }

  function updateLabels(labels, cam = camera, hideAll = false, maxVis = 8) {
    if (_wq.length && ++_wf > 90) _wFlush();
    if (!labels?.length) return 0;
    const cap = Math.min(MAXL, maxVis);
    updateFrustum(cam);
    _tl.fill(null, 0, cap); _td.fill(Infinity, 0, cap);
    if (hideAll) { for (const s of labels) s.visible = false; return 0; }
    for (const s of labels) {
      s.visible = false;
      const d2 = s.position.distanceToSquared(_cp), md = MAXD[s.userData?.kind] || 1200;
      if (d2 > md * md || d2 < 900 || !_fr.containsPoint(s.position) || d2 >= _td[cap - 1]) continue;
      let p = cap - 1;
      while (p > 0 && d2 < _td[p - 1]) { _td[p] = _td[p - 1]; _tl[p] = _tl[p - 1]; p--; }
      _td[p] = d2; _tl[p] = s;
    }
    let n = 0; for (let i = 0; i < cap; i++) if (_tl[i]) { _tl[i].visible = true; n++; }
    return n;
  }

  function cullChunkDetails(loadedMap, cam = camera, maxD = 520, fast = false) {
    if (!loadedMap || !cam) return;
    const { x: cx, z: cz } = cam.position, m2 = maxD * maxD, hs = CHUNK_SIZE * .5;
    for (const e of loadedMap.values()) {
      const dx = e.tx * CHUNK_SIZE + hs - cx, dz = e.tz * CHUNK_SIZE + hs - cz;
      if (e.signMesh) e.signMesh.visible = dx * dx + dz * dz <= m2;
      const det = e.group?.userData.det;
      if (det) det.visible = !fast && Math.hypot(Math.max(0, Math.abs(dx) - hs), Math.max(0, Math.abs(dz) - hs)) <= 180;
    }
  }

  return { warmHidden, updateFrustum, prewarmShaders, initTexture, createPlaceLabels, updateLabels, cullChunkDetails, disposeObject3D, get info() { return { prewarmed, prewarmMs }; } };
}
