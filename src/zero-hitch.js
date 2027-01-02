// Zero-Hitch Engine 코어: 프러스텀, 셰이더 예열, 장소 라벨, 거리 컬링, 무누수 GPU 해제
import { createPlaceLabels as makeLabels } from './place-labels.js';
import { spent } from './spent.js';
import * as THREE from './three-ns.js';
import { CHUNK_SIZE } from './chunk-format.js';
import { work } from './frame-work.js';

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
// The old arrays are emptied at once (spent.js), so nobody else may hold them.
// Only for shapes that are made again after a lost graphics context (chunk signs). Others: public/lib/geometry-rest.js.
export const dropCpu = (g, ix) => { if (!g?.attributes) return g; for (const a of [...Object.values(g.attributes), ...(ix && g.index ? [g.index] : [])]) (a.data || a).onUpload(function () { const old = this.array; this.array = new old.constructor(0); spent(old); }); return g; };

// 늦게 불러오는 GLB는 화면에 넣기 전에 병렬 컴파일(KHR_parallel_shader_compile)로 셰이더를 미리 만들어 첫 프레임 끊김을 없앤다
// 그림자가 아직 꺼져 있고 곧 켜질 수 있으면(폰) 켬,끔 두 변형을 모두 만든다. Shadows that are already on go off only with a switch to Low,
// which prepares its own shaders (environment.js setQuality): the off variant is then not made (28 of 238 shaders on High at Gangnam, cloud).
export let warmObj = () => Promise.resolve();
const always = () => true;
// 밤에만 보이는 메시(빛 웅덩이 등)도 낮에 미리 컴파일한다. 컴파일은 걸기만 하고 기다리지 않는다.
const _wq = [];
// How long a thing stays out of the picture while its shader is still being built. Asking an unfinished program for its uniforms
// stops the whole page until it is done: 13 s on the first visit to a street (Windows, ANGLE on D3D11, where one facade shader
// alone took 75 s). The end is only for a driver that never reports a shader as finished.
const BUILDING = 120000;
// 생성 직후(부팅 중)에는 렌더러 설정이 아직 달라 다른 셰이더 키로 컴파일되므로, 게임 프레임이 90번 돈 뒤 모아서 예열한다.
let _wf = 0;
// The wait starts with the first object of a batch: restarting it on every call let a caller that adds often (car wheels) hold the whole queue back for good.
export const warmHidden = o => { if (o) { if (!_wq.length) _wf = 0; _wq.push(o); } };
// Only materials controlled by the building cutaway can use this variant.
const cutaway = new WeakMap();
export function registerCutaway(materials, opacity = .34) {
  for (const m of materials) if (m) cutaway.set(m, opacity);
}

// What a warm-up may order shaders for. A mesh without layers is never drawn: the pool of the streets keeps one for every road and shop front
// as a place to look things up (streamer.js), and each would have ordered the variant for a single mesh, 25 s of building for nothing.
const seenBy = o => ({ isObject3D: true, traverse: cb => o.traverse(c => { if (c.layers.mask) cb(c); }), traverseVisible: cb => o.traverseVisible(c => { if (c.layers.mask) cb(c); }) });

export function createZeroHitch({ renderer, scene, camera }) {
  // compile() walks the whole city for its lights each time, 1 to 5 ms. The list holds for the pieces of one slice of work.
  let lights = null, lightsAt = -Infinity;
  const compile = o => {
    const t = performance.now();
    if (!lights || t - lightsAt > 8) { lights = []; lightsAt = t; scene.traverseVisible(c => { if (c.isLight) lights.push(c); }); }
    scene.traverseVisible = cb => lights.forEach(cb);
    try { return renderer.compile(o, camera, scene); } finally { delete scene.traverseVisible; }
  };
  // Order the shaders of a thing. Keep both shadow variants. Three's compileAsync polls immediately, while earlier
  // draws are still queued, and the next compile can change currentProgram.
  const order = (o, programs, alternate) => {
    for (const m of compile(o)) {
      const p = props.get(m).currentProgram;
      if (!p?.program || !p.isReady || checked.has(p)) continue;
      // Both variants were submitted. Under load let the unused lighting
      // variant finish in the background without holding up the landmark.
      if (alternate && !covered && backlog) continue;
      programs.add(p);
    }
  };
  // On Low the sun never casts (environment.js sets shadowMap.never): the other variant would be built for nothing, about a fifth of
  // all shaders at the start (cloud count, Gangnam). It is built on first use if the preset goes up later.
  const both = (o, programs) => {
    const sm = renderer.shadowMap, e = sm.enabled;
    order(o, programs); if (e || sm.never) return;
    sm.enabled = true; try { order(o, programs, true); } finally { sm.enabled = e; }
  };
  // The driver may still be building a program for another visitor. Only
  // stop our own orders and readiness checks when this visit ends.
  const finish = (programs, current) => programs.size && current() && new Promise(resolve => {
    const start = performance.now();
    const poll = () => {
      if (!asyncOk || !current() || gl.isContextLost?.() || performance.now() - start >= 4000) return resolve();
      try {
        for (const p of programs) if (programReady(p)) programs.delete(p);
      } catch { return resolve(); }
      if (programs.size) setTimeout(poll, 16); else resolve();
    };
    setTimeout(poll, 16);
  });
  // Writing one new shader takes 2 to 8 ms and a landmark has up to a dozen: 30 ms in one frame at Gwanghwamun. So a mesh at a time.
  function* each(o, programs, current) {
    const parts = [], lamps = [];
    o.traverse(c => { if (c.layers.mask && (c.isMesh || c.isPoints || c.isLine || c.isSprite)) parts.push(c); });
    o.traverseVisible(c => { if (c.isLight) lamps.push(c); });
    for (const c of parts) { yield; if (!asyncOk || !current()) return; both({ isObject3D: true, traverse: cb => cb(c), traverseVisible: cb => lamps.forEach(cb) }, programs); }
  }
  warmObj = async (o, current = always) => {
    try {
      if (!current()) return;
      if (!skipOk || !gl?.fenceSync || !renderer.isWebGLRenderer) return void await renderer.compileAsync?.(o, camera, scene)?.catch?.(() => {});
      const programs = new Set();
      let n = 0; o.traverse(c => { n += !!c.isMesh; });
      if (n < 2) both(seenBy(o), programs); else await work.run(each(o, programs, current));
      await finish(programs, current);
    } catch (e) { console.warn('landmark warmup failed', e); }
  };
  const _pm = new THREE.Matrix4(), _lpm = new THREE.Matrix4(), _fr = new THREE.Frustum();
  let frOk = false, prewarmMs = 0, prewarmed = false;

  // 비동기 셰이더 컴파일: 새 셰이더 조합을 쓰는 물체가 장면에 붙으면 KHR_parallel_shader_compile로 백그라운드 컴파일이
  // 끝날 때까지 그리지 않는다(visible 게터로 가림, 그 사이 코드가 바꾼 visible 값은 그대로 기억). 첫 등장 때 수백 ms 멈춤 대신 잠깐 늦게 나타난다.
  // three makes a new table when a lost graphics context comes back, so never keep the old one.
  const props = renderer?.properties && { get: m => renderer.properties.get(m) }, Ob = THREE.Object3D.prototype, add0 = Ob.add, done = new WeakSet(), gates = new Map(), gated = new WeakSet();
  let asyncOk = !!(props && renderer.compile && (renderer.extensions?.has?.('KHR_parallel_shader_compile') || (typeof location !== 'undefined' && /[?&]hz=1/.test(location.search))));
  const inScene = o => { for (let i = 0; o && i < 64; o = o.parent, i++) if (o === scene) return true; return false; };
  const fresh = o => { let n = 0; o.traverse(c => { if (n || !c.layers.mask || !(c.isMesh || c.isPoints || c.isLine || c.isSprite)) return; for (const m of [].concat(c.material)) if (m && !done.has(m)) { if (props.get(m).currentProgram) done.add(m); else n = 1; } }); return n; };
  const pending = new Set(), needed = new Set(), checked = new WeakSet();
  // Is a shader finished? The question goes to the GPU process and the page stands still until the answer is there: 0.3 ms, or 100 to 400 ms
  // while the process translates another new shader. On a first visit every waiting object asked every 10 ms, 300 questions a second. So a
  // "not yet" is believed for a while, longer each time (16 ms to a quarter of a second), and only NOT_YET of them are heard in 16 ms.
  const NOT_YET = 2, unready = new WeakMap(); let heard = 0, heardAt = -Infinity;
  // A shader counts as stuck when the driver has finished none at all for BUILDING. On a first visit the last of a long row came after more than
  // two minutes, and giving it up for its age alone stopped the page for the 16 to 28 s it still needed.
  let lastBuilt = 0; const stuck = since => performance.now() - Math.max(since, lastBuilt) > BUILDING;
  const isBuilt = p => {
    if (checked.has(p)) return true;
    const t = performance.now(), last = unready.get(p);
    if (t - heardAt >= 16) { heardAt = t; heard = 0; }
    if (last && t - last.at < last.wait || heard >= NOT_YET) return false;
    if (p.isReady()) { unready.delete(p); lastBuilt = t; return true; }
    heard++; unready.set(p, { at: t, wait: last ? Math.min(250, last.wait * 1.6) : 16 });
    return false;
  };
  // A landmark may be waiting for the very program the next frame prepares.
  // Share that read, but let the timer keep working if rendering has stopped.
  const waiting = p => {
    if (!skipOk || covered || !p.getUniforms || performance.now() - lastBegin >= 100) return false;
    needed.add(p);
    return true;
  };
  // Batches compiled outside renderFrame share the same first-use queue.
  // If the loop stops, waiting() falls back to polling on the caller's clock.
  const programReady = p => !p?.program || !p.isReady || checked.has(p) || (!waiting(p) && isBuilt(p));
  let capturing = false;
  const gate = o => {
    if (gated.has(o)) return; // 가려진 물체를 뗐다 다시 붙이면(프로필 사진) 가림 값 false를 원래 값으로 기억해 영영 안 보였다
    // compileAsync는 경량 three 빌드에서 빠져 있어 compile(제출만, 비차단) 뒤 프로그램 isReady를 직접 확인한다
    // Only what is shown: hidden templates, other levels and parts switched on later are built when first drawn (the skip below
    // covers that). Ordering everything built about a hundred programs that were never drawn in a 30 s walk (cloud, ?hz=1).
    // Ordered with the next look, not here: whoever adds a thing often finishes it right after (the colours of a set of vehicles, the shadow it
    // takes), and the shader of the unfinished one was built, 17 s for the cars, and never used. Never asked in the same breath as ordered either.
    let want = o.visible, live = 1, ms = null, t0 = 0;
    Object.defineProperty(o, 'visible', { configurable: true, get: () => false, set: v => { want = v; } });
    const open = () => { if (!live) return; live = 0; gates.delete(open); gated.delete(o); delete o.visible; o.visible = want; };
    const look = () => {
      if (!ms) {
        if (startedMs > START) return;
        t0 = performance.now(); ms = [];
        if (!want || !inScene(o)) return open();
        const parts = [], take = c => { if (c.layers.mask) parts.push(c); };
        take(o); for (const c of o.children) c.traverseVisible(take);
        try { ms = [...compile({ isObject3D: true, traverse: cb => parts.forEach(cb), traverseVisible() {} })]; } catch (e) { open(); throw e; }
        startedMs += performance.now() - t0;
        if (ms.some(m => { const p = props.get(m).currentProgram; return p && !checked.has(p); })) return;
      }
      if (!stuck(t0)) for (const m of ms) {
        const p = props.get(m).currentProgram;
        if (p && !isBuilt(p)) return;
      }
      if (skipOk) for (const m of ms) {
        const p = props.get(m).currentProgram;
        if (p?.program && !checked.has(p)) pending.add(p);
      }
      open();
    };
    gates.set(open, look); gated.add(o);
    gateTimer ||= setTimeout(lookAtGates, 0);
  };
  // One look for all of them, before a frame or, when nothing is drawn, by the clock.
  // New shaders are ordered for START ms in one look, the rest in the next.
  const START = 3; let gateTimer = 0, gatesAt = -Infinity, startedMs = 0;
  function lookAtGates() {
    clearTimeout(gateTimer); gateTimer = 0; gatesAt = performance.now(); startedMs = 0;
    for (const look of [...gates.values()]) try { look(); } catch (e) { asyncOk = false; console.warn('async compile off', e); }
    if (gates.size) gateTimer = setTimeout(lookAtGates, 16);
  }
  let patchedAdd = null;
  if (asyncOk) {
    patchedAdd = function (...a) { const r = add0.apply(this, a); try { if (asyncOk && inScene(this)) for (const o of a) if (o?.isObject3D && fresh(o)) gate(o); } catch (e) { asyncOk = false; console.warn('async compile off', e); } return r; };
    Ob.add = patchedAdd;
  }

  // 본 화면(main.js 루프)에서 컴파일이 덜 끝난 셰이더를 쓰는 물체는 그 프레임만 건너뛴다. three는 첫 사용 때 링크가 끝날 때까지
  // 메인 스레드를 세우는데, 처음 온 사람은 첫 입장에서 이 대기가 합쳐 8초쯤이었다(M5 맥에서 잼).
  // 한 번만 그려 남기는 그림(아바타 사진, 하늘 반사, 임무 사진)은 frameOn이 꺼져 있어 예전처럼 끝까지 기다린다.
  // 2분(BUILDING) 동안 드라이버가 셰이더를 하나도 끝내지 못하거나 예상 밖 오류가 나면 원래 방식으로 돌아간다. ?hz=0 이면 쓰지 않는다.
  const gl = renderer?.getContext?.(), SKIP = { skip: 1 }, rbd0 = renderer?.renderBufferDirect;
  let skipOk = asyncOk && !!rbd0 && !(typeof location !== 'undefined' && /[?&]hz=0/.test(location.search)), frameOn = false, catching = false, patient = false, skips = 0, lastSkips = 0, frameN = 0, hooked = null;
  // 준비가 끝난 셰이더도 처음 쓸 때 유니폼 목록을 GPU 프로세스에 물어보느라 메인 스레드가 선다. 새 거리에서 수십 개가 한 프레임에 몰리지 않게
  // 한 프레임에 FIRST ms까지만 처음 쓰고 나머지는 다음 프레임에 그린다. 로딩 화면 뒤에서는 제한하지 않는다.
  // 유니폼을 묻는 호출은 GPU 프로세스에 밀린 일이 끝날 때까지 돌아오지 않는다(M5 맥에서 호출 하나가 80 ~ 190 ms). 그래서 앞서 낸 화면이 다
  // 그려졌을 때만(fence) 새 셰이더를 쓰고, 첫 그리기에서 GPU가 파이프라인을 만드는 시간은 여기서 보이지 않으므로 한 프레임에 FEW개까지만 쓴다.
  const FIRST = 5, FEW = 3; let firstMs = 0, firstN = 0, covered = false, fence = null, fenceAt = 0, behind = false;
  let submitted = 0, backlog = false, lastBegin = -Infinity;
  const ask = () => {
    if (!gl?.fenceSync || !gl.getSyncParameter) return;
    if (fence && (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.UNSIGNALED || performance.now() - fenceAt > 1000)) { gl.deleteSync(fence); fence = null; }
    behind = !!fence;
    // Keep the existing tolerance of one newer frame for first draws and compilation.
    backlog = behind || frameN - submitted > 1;
  };
  const mark = () => { if (!fence && gl?.fenceSync && !gl.isContextLost?.()) { fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); submitted = frameN; fenceAt = performance.now(); } };
  if (renderer?.debug && gl?.getProgramParameter) renderer.debug.checkShaderErrors = false; // 로그 세 번의 동기 왕복 대신 아래에서 링크 결과만 본다
  // Three creates a new GL program on relink or restoration. Reuse its
  // first validation so a batch swap won't synchronously drain newer draws.
  const links = new WeakMap();
  const linked = p => {
    if (!gl?.getProgramParameter || !p.program) return;
    const ok = gl.getProgramParameter(p.program, gl.LINK_STATUS);
    if (ok === true || ok === false) links.set(p.program, ok);
    if (ok !== false || gl.isContextLost()) return;
    globalThis.__koopShelf?.forget();
    console.error('THREE.WebGLProgram: Shader Error', p.name, gl.getProgramInfoLog(p.program), ...(gl.getAttachedShaders(p.program) || []).map(s => gl.getShaderInfoLog(s)));
  };
  const hold = p => {
    const gu = p?.getUniforms, t0 = performance.now(), born = frameN;
    if (!gu) return;
    // Only defer first appearances inside the existing skip guard. Keep seen objects,
    // loading screens, one-off renders and renderers without fences on their normal path.
    // A clear fence only covers the previous submission. A program linked by
    // this draw can still stall uniform discovery until the current work ends.
    const freshDraw = catching && !covered && born > 0 && gl?.fenceSync && p.program && p.isReady;
    if (skipOk && !catching && p.program && p.isReady && born > 0 && !covered) pending.add(p);
    p.getUniforms = () => {
      if (skipOk && catching) { // 바로 아래 rbd가 받을 때만 던진다
        // If a much older frame finished, this draw can still sit behind
        // several frames of newer work. Query before submitting the next
        // frame instead of draining that queue in the middle of this one.
        if ((freshDraw && born === frameN) || (backlog && !covered && p.program && p.isReady && performance.now() - t0 < 4000)) {
          needed.add(p); throw SKIP;
        }
        const ok = !p.isReady || isBuilt(p);
        if (!ok && (patient || !stuck(t0)) || ok && !covered && (firstMs >= FIRST || firstN >= FEW || behind)) {
          if (p.program) needed.add(p);
          throw SKIP;
        }
      }
      needed.delete(p); pending.delete(p);
      p.getUniforms = gu;
      const t = performance.now();
      try { const uniforms = gu.call(p); checked.add(p); return uniforms; } // Three.js stores first-use diagnostics on the program.
      finally { linked(p); firstMs += performance.now() - t; firstN++; }
    };
  };
  // three는 새 프로그램을 info.programs에 push한다. 컨텍스트가 복구되면 배열이 새로 생기므로 프레임마다 같은 배열인지 본다.
  const hookPrograms = () => {
    const a = renderer?.info?.programs; if (!a || a === hooked) return;
    needed.clear(); pending.clear();
    if (hooked) { cuts.length = 0; cutSpace = undefined; fence = null; behind = backlog = false; submitted = frameN; }
    hooked = a;
    a.push = (...ps) => { const n = Array.prototype.push.apply(a, ps); ps.forEach(hold); return n; };
  };
  // 본 화면의 장면(scene)과 그 그림자(장면 인자가 null)만 건너뛴다. 도중에 끼어든 다른 장면은 그대로 그린다.
  // 한 번 보인 물체는 조명 수가 바뀌어 셰이더를 다시 만들 때(스카이 슈트의 불빛 등)도 사라지지 않게 원래대로 기다린다.
  // 그림자(장면 인자가 null)만은 기다리지 않는다: 그림자 하나가 잠깐 늦는 편이 화면 전체가 서는 것보다 낫다.
  const shown = new WeakMap();
  // material.plain: 대신 그릴 단순한 재질(차량). 컴파일이 끝날 때까지 이것으로 그리고, 끝나면 밑에 이것을 깔고 그 위에 원래 재질을 그리며
  // 둘이 화소를 남기는지 센다. 원래 재질만 세 번 비면(기기에서 링크나 그리기가 조용히 실패) 계속 단순한 재질로 그린다. 그림자만 남는 차는 없다.
  const ANY = gl?.ANY_SAMPLES_PASSED, proofs = new WeakMap();
  const count = (q, args) => { gl.beginQuery(ANY, q); try { rbd0.apply(renderer, args); } finally { gl.endQuery(ANY); } };
  const drawn = (cam, sc, geo, mat, obj, grp) => {
    // Only a vehicle still proving its shader can need both draws.
    // Keep the common path free of per-draw argument arrays.
    if (!mat.plain || !ANY) return rbd0.call(renderer, cam, sc, geo, mat, obj, grp);
    const p = props?.get(mat).currentProgram;
    let s = p && proofs.get(p);
    if (s?.ok) return rbd0.call(renderer, cam, sc, geo, mat, obj, grp);
    const full = [cam, sc, geo, mat, obj, grp], plain = [cam, sc, geo, mat.plain, obj, grp];
    if (s?.ok === false || p && catching && p.isReady && !isBuilt(p)) return rbd0.apply(renderer, plain);
    if (s?.wait && gl.getQueryParameter(s.b, gl.QUERY_RESULT_AVAILABLE)) {
      s.wait = false;
      if (gl.getQueryParameter(s.b, gl.QUERY_RESULT)) s.ok = true;
      else if (gl.getQueryParameter(s.a, gl.QUERY_RESULT) && ++s.bad > 2) { s.ok = false; console.warn('Vehicle shader draws nothing here, using the plain one:', obj.name); }
      if (s.ok != null) { gl.deleteQuery(s.a); gl.deleteQuery(s.b); return rbd0.apply(renderer, s.ok ? full : plain); }
    }
    if (!p || s?.wait || !obj.visible || obj.count === 0) { if (p) rbd0.apply(renderer, plain); return rbd0.apply(renderer, full); }
    if (!s) proofs.set(p, s = { a: gl.createQuery(), b: gl.createQuery(), bad: 0 });
    count(s.a, plain); count(s.b, full); s.wait = true;
  };
  // Nothing in the picture is waiting for a shader. What may be needed later (walls that turn clear, things that are hidden, landmarks nearby)
  // is ordered only then: on a first visit these 46 shaders shared the few builders of the driver with the ground and the streets.
  let waitedFrom = 0;
  const spare = () => {
    if (!gates.size && !lastSkips) { waitedFrom = 0; return true; }
    return stuck(waitedFrom ||= performance.now());
  };
  // Compile one visible building variant at a time, with the same lights,
  // geometry and output target as the real draw. In the postprocessing path
  // the canvas and the world have different colour spaces and tone mapping.
  const cuts = [];
  let cutSpace, observed, queued;
  function prepareCuts() {
    const target = renderer.getRenderTarget();
    const space = target ? target.texture.colorSpace : null;
    if (space !== cutSpace) {
      cutSpace = space;
      cuts.length = 0;
      observed = new WeakSet();
      queued = new WeakSet();
    }
    // Visible draws take priority. Leave two frames between background links.
    if (cuts.length && !covered && !needed.size && frameN % 3 === 0 && spare()) warmCut();
  }
  function rememberCut(o, m) {
    const p = props.get(m).currentProgram;
    if (!p?.program || m.transparent || o.material !== m || cuts.length >= 48) return;
    observed.add(m);
    if (queued.has(p)) return;
    queued.add(p);
    cuts.push({ o, m, p });
  }
  function warmCut() {
    const { o, m, p } = cuts.shift();
    if (!p.program || !inScene(o) || m.transparent || o.material !== m) return;
    const { side, opacity, depthWrite } = m;
    try {
      m.transparent = true; m.depthWrite = false; m.opacity = cutaway.get(m);
      compile({ traverse(cb) { cb(o); }, traverseVisible() {} });
    } catch (error) {
      console.warn('Building cutaway warmup skipped', error);
    } finally {
      m.transparent = false; m.depthWrite = depthWrite; m.opacity = opacity; m.side = side;
      m.needsUpdate = true;
    }
  }
  // Check only static survey meshes and only for the current camera.
  // The shadow pass may need the building even when it is behind us.
  const surveyBounds = new THREE.Box3();
  const rbd = (cam, sc, geo, mat, obj, grp) => {
    const box = obj.userData?.surveyBox;
    if (box && cam === camera && sc === scene && !mat.displacementMap &&
        !viewFrustum(cam).intersectsBox(surveyBounds.copy(box).applyMatrix4(obj.matrixWorld).expandByScalar(.1))) return;
    if (observed && sc === scene && frameOn && cutaway.has(mat) && !observed.has(mat)) rememberCut(obj, mat);
    const seen = capturing ? null : shown.get(obj);
    if (!skipOk || !frameOn || catching || (sc && sc !== scene) || sc && !mat.plain && !loading && seen?.has(mat)) return drawn(cam, sc, geo, mat, obj, grp);
    catching = true; patient = !!mat.plain;
    try {
      drawn(cam, sc, geo, mat, obj, grp);
      if (!capturing) { if (seen) seen.add(mat); else shown.set(obj, new WeakSet([mat])); }
    } catch (e) {
      if (e !== SKIP) throw e;
      patient = false; seen?.delete(mat);
      if (!mat.plain) { if (!mat.userData?.extra) skips++; } // extra: a refinement of something already drawn (window parts on a wall). The first picture does not wait for it
      else try { rbd0.call(renderer, cam, sc, geo, mat.plain, obj, grp); } catch (e2) { if (e2 !== SKIP) throw e2; skips++; }
    } finally { catching = patient = false; }
  };
  // Has everything visible of `root` been drawn in the main scene, each part with the material it has now? A new body takes the
  // place of the earlier one only then (public/people/player.js). Without the skipping above nothing is ever left out.
  const drawnOnce = root => {
    if (!skipOk) return true;
    let whole = root.visible; if (whole) root.traverseVisible(o => { if (whole && o.isMesh && !(o.count === 0)) for (const m of [].concat(o.material)) if (m?.visible && !shown.get(o)?.has(m)) whole = false; });
    return whole;
  };
  const unhook = () => { if (renderer?.renderBufferDirect === rbd) renderer.renderBufferDirect = rbd0; };
  const skipOff = () => { needed.clear(); pending.clear(); if (!skipOk) return; skipOk = false; if (!gl) unhook(); if (hooked) delete hooked.push; };
  if (skipOk || rbd0 && gl) renderer.renderBufferDirect = rbd;
  hookPrograms();
  // Prioritize first draws over background work. Share the existing budget when
  // several materials of the same landmark are waiting for this frame.
  // The draw path still handles programs used immediately and enforces the original first-use budget.
  let prepared = false;
  function beginFrame() {
    hookPrograms(); firstMs = firstN = 0; ask();
    prepared = true; lastBegin = performance.now();
    if (gates.size && lastBegin - gatesAt >= 8) lookAtGates();
    if (!skipOk || !(pending.size || needed.size) || behind || gl?.isContextLost?.()) return;
    // mark() records frameN after the draw. Even one newer submission can
    // make an optional readiness query wait for an entire frame of GPU work.
    // Programs requested by a draw or a landmark still have priority.
    if (submitted && submitted < frameN && !covered && !needed.size) {
      // Never keep a destroyed prewarm program alive during a long drive.
      for (const p of pending) if (!p.program) pending.delete(p);
      return;
    }
    for (const p of needed.size ? needed : pending) {
      needed.delete(p); pending.delete(p);
      if (!p.program) continue;
      try {
        if (isBuilt(p)) {
          p.getUniforms();
          checked.add(p); // also for programs created before the hook was installed
        } else pending.add(p);
      } catch (e) { console.warn('Shader warmup failed', e); }
      if (!needed.size || firstMs >= FIRST || firstN >= FEW) break;
    }
  }
  function renderFrame() {
    if (!prepared) beginFrame();
    prepared = false;
    if (!skipOk) { renderer.render(scene, camera); lastSkips = renderer.unfinished || 0; frameN++; return; } // the WebGPU renderer leaves things out by itself
    if (frameN >= 90 && renderer.isWebGLRenderer && renderer.getRenderTarget) prepareCuts();
    skips = 0; frameOn = true;
    try { renderer.render(scene, camera); }
    catch (e) { skipOff(); throw e; }
    finally { frameOn = false; lastSkips = skips; frameN++; mark(); }
  }
  // 본 화면과 같은 장면을 다른 카메라로 찍는 곳(유리에 비칠 거리 촬영)도 덜 된 셰이더를 기다리지 않는다. 빠진 물체 수를 돌려준다.
  function partial(draw) {
    if (!skipOk || frameOn) { draw(); return 0; }
    const s0 = skips; skips = 0; capturing = frameOn = true;
    try { draw(); return skips; } finally { capturing = frameOn = false; skips = s0; }
  }
  // 첫 화면: 로딩 화면 뒤에서 그리다가 빠진 물체 없이 두 번 이어 그리면(늦어도 ms 뒤) 알린다.
  // While the loading screen hides the city, nothing drawn earlier has to stay in the picture, so nothing waits for a shader that is made
  // again (the light of the place, the shadows): one such wait held the page for 24 s. New shaders may then also be used as fast as they come.
  let loading = false;
  const cover = on => { loading = covered = !!on; };
  const whenWhole = (ms = 4000) => new Promise(res => {
    const t0 = performance.now(); let ok = 0, seen = frameN; covered = true;
    const look = () => {
      if (frameN !== seen) { seen = frameN; ok = lastSkips ? 0 : ok + 1; }
      if (ok >= 2 || performance.now() - t0 > ms) { covered = loading; res(); } else setTimeout(look, 16);
    };
    look();
  });

  // 숨어 있는 물체의 셰이더를 한 프레임에 2 ms씩 미리 건다. compile은 장면의 조명만 보고, 물체는 아래 묶음에서 시간이 되는 만큼만 꺼내 간다.
  // (예전에는 compileAsync로 걸었는데 가벼운 three 빌드에 그 함수가 없어 아무 일도 하지 않았다. 해가 질 때 22개를 한 프레임에 만들었다.)
  // 부팅 중에 붙은 숨은 물체는 조명이 다 놓이기 전의 셰이더를 갖고 있으므로, 게임이 시작되고 300 프레임 뒤에 장면 전체에서 한 번 모은다.
  let sweepIn = asyncOk ? 300 : 0;
  const todo = [], slice = { traverse(cb) { const t0 = performance.now(); do cb(todo.shift()); while (todo.length && performance.now() - t0 < 2); }, traverseVisible() {} };
  // Materials of landmarks nearby: no first picture needs these shaders. One at a time, after the same 300 steps.
  const later = [];
  let laterIn = 300, laterGeo = null;
  const warmLater = () => {
    try { compile(new THREE.Mesh(laterGeo ||= probe(), later.shift())); } catch (e) { later.length = 0; console.warn('warm up skipped', e); }
    if (!later.length) { laterGeo.dispose(); laterGeo = null; }
  };
  function warmStep() {
    if (covered) return;
    const free = spare();
    if (laterIn) laterIn--; else if (free && later.length && !todo.length && !backlog) warmLater();
    if (sweepIn && !--sweepIn) {
      const mats = new Set(), look = (o, hid) => {
        hid ||= !o.visible && !gated.has(o); // what waits at a gate has its order
        if (hid && o.material && o.layers.mask && !shown.has(o)) for (const m of [].concat(o.material)) if (!mats.has(m)) { mats.add(m); todo.push(o); }
        for (const c of o.children) look(c, hid);
      };
      look(scene, false);
    }
    if (_wq.length && ++_wf > 90) for (const o of _wq.splice(0)) {
      if (inScene(o)) o.traverse(c => { if (c.material && c.layers.mask) todo.push(c); });
      else if (!o.userData.wSkip) { o.userData.wSkip = 1; _wq.push(o); }
    }
    const n = todo.length; // WebGPU 렌더러의 compile은 아무것도 꺼내 가지 않는다(build-pace.js가 따로 나눈다): 그러면 목록을 비운다
    if (n && free) try { compile(slice); if (todo.length === n) todo.length = 0; } catch (e) { todo.length = 0; console.warn('warm up skipped', e); }
  }

  const initTexture = t => { if (t && typeof renderer?.initTexture === 'function') renderer.initTexture(t); };

  function updateFrustum(cam = camera) {
    if (!cam) return;
    cam.updateMatrixWorld();
    return viewFrustum(cam);
  }
  function viewFrustum(cam) {
    _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (!frOk || !_lpm.equals(_pm)) { _fr.setFromProjectionMatrix(_pm); _lpm.copy(_pm); frOk = true; }
    return _fr;
  }

  // Textures one a step (src/frame-work.js). The materials follow when nothing in the picture waits for a shader (warmLater).
  function* prewarmSteps(mats = [], tex = []) {
    for (const m of mats) if (m) later.push(m);
    for (const t of tex) { initTexture(t); yield; }
  }
  const probe = () => {
    const g = new THREE.BufferGeometry();
    for (const [k, a, s] of [['position', [0, -9999, 0, .1, -9999, 0, 0, -9998.9, 0], 3], ['normal', [0, 1, 0, 0, 1, 0, 0, 1, 0], 3], ['color', [1, 1, 1, 1, 1, 1, 1, 1, 1], 3], ['surfaceDetail', [0, 0, 0], 1], ['uv', [0, 0, 1, 0, 0, 1], 2]])
      g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    return g;
  };
  // What hangs in the scene alone. The walls, roads and shop fronts of the city are drawn as sets (shell-pool.js), so no shader is made for
  // single meshes of them. Cutaway forms are made from the walls they hide (cuts, above).
  function prewarmShaders(extraTex = []) {
    const t0 = performance.now();
    try {
      renderer.compile({ ...seenBy(scene), traverseVisible() {} }, camera, scene);
      for (const t of extraTex) initTexture(t);
      gl?.flush?.(); // no frame follows behind the start screen: without this the browser may keep the last calls to itself until the first one
      prewarmed = true;
    } catch (e) { console.warn('prewarmShaders skipped:', e); }
    return (prewarmMs = +(performance.now() - t0).toFixed(1));
  }

  function createPlaceLabels(places, heightAt, buildings = [], heroes = [], toXZ, regional = () => []) {
    return makeLabels(places, heightAt, buildings, heroes, toXZ, regional, scene, s => add0.call(scene, s));
  }

  function updateLabels(labels, cam = camera, hideAll = false, maxVis = 8, fly = false) {
    if (_wq.length || todo.length || sweepIn || later.length) warmStep();
    if (!labels?.length) return 0;
    const cap = hideAll ? 0 : Number.isFinite(maxVis) ? Math.max(0, Math.floor(maxVis)) : 8;
    if (!cap) { for (const s of labels) s.visible = false; return 0; }
    // Standalone sprite lists are also used by renderer clients without a place index.
    if (!labels.update) {
      const frustum = updateFrustum(cam);
      let count = 0;
      for (const s of labels) {
        s.visible = count < cap && frustum.containsPoint(s.position);
        if (s.visible) count++;
      }
      return count;
    }
    cam.updateMatrixWorld();
    return labels.update(cam, cap, fly);
  }

  function cullChunkDetails(loadedMap, cam = camera, maxD = 520, fast = false, px, pz) {
    if (!loadedMap || !cam) return;
    const md = Number.isFinite(maxD) && maxD > 0 ? maxD : 520;
    const { x: cx, z: cz } = cam.position, m2 = md * md, hs = CHUNK_SIZE * .5;
    // The camera orbits the player. Crossing the 180 m edge with the
    // camera alone must not switch a whole tile of casters on or off.
    px ??= cx; pz ??= cz;
    for (const e of loadedMap.values()) {
      const x = e.tx * CHUNK_SIZE + hs, z = e.tz * CHUNK_SIZE + hs;
      if (e.signMesh) {
        const dx = x - cx, dz = z - cz;
        e.signMesh.visible = dx * dx + dz * dz <= m2;
      }
      const det = e.group?.userData.det;
      if (det) {
        const dx = Math.max(0, Math.abs(x - px) - hs), dz = Math.max(0, Math.abs(z - pz) - hs);
        const shown = !fast && dx * dx + dz * dz <= 180 * 180;
        if (shown !== det.visible) {
          det.visible = shown;
          det.userData?.shellShade?.();
        }
      }
    }
  }

  function dispose() {
    asyncOk = false; skipOff(); unhook();
    if (fence) { gl.deleteSync(fence); fence = null; }
    if (patchedAdd && Ob.add === patchedAdd) Ob.add = add0;
    for (const fn of [...gates.keys()]) fn();
    gates.clear(); clearTimeout(gateTimer);
    cuts.length = _wq.length = todo.length = later.length = sweepIn = 0;
    laterGeo?.dispose(); laterGeo = null;
    warmObj = () => Promise.resolve();
  }

  return { beginFrame, renderFrame, partial, programReady, linkStatus: program => links.get(program), whenWhole, cover, drawnOnce, warmHidden, updateFrustum, prewarmShaders, prewarmSteps, initTexture, createPlaceLabels, updateLabels, cullChunkDetails, disposeObject3D, dispose, get info() { return { prewarmed, prewarmMs, skipping: skipOk, skips: lastSkips }; } };
}
