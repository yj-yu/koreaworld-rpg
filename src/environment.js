// S-Map 영감 환경 컨트롤러: 시간대(아침·정오·노을·야경) · 건물 투명화(Cutaway) · 화질(저/중/고) · F3 Zero-GC 성능 계측
import * as THREE from './three-ns.js';
import { Sky } from 'three/addons/objects/Sky.js';

// [JS-DIET] 시간대(TOD) 프리셋 4종 상세 값은 public/data/world-static.json(todPresets)으로 이전 — 부팅 시 main이 setTodPresets()로 주입
// (createEnvironment 호출 전). 색상 정수(0x…)는 JSON 10진 정수로 동일 값.
let TOD_PRESETS = [];
export function setTodPresets(list) {
  TOD_PRESETS = Array.isArray(list) ? list : [];
  return TOD_PRESETS;
}

const QUALITY_ORDER = ['high', 'med', 'low'];
const QUALITY_LABEL = { high: '고화질', med: '중화질', low: '저화질' };

export function createEnvironment({ renderer, scene, sky, sun, sunDir, hemi, streamer, overviewMaterial, landmarks = null, onToast }) {
  let todIndex = 0;
  let cutaway = false;
  let qualityIdx = 0;

  // City night skyglow & golden-hour/Rayleigh horizon coherence before ACES (0 extra DC).
  const skyglow = { value: 0 }, hAmt = { value: 0.08 };
  Object.assign(sky.material.uniforms, { uCitySkyglow: skyglow, uHa: hAmt });
  sky.material.fragmentShader = 'uniform float uCitySkyglow,uHa;\n' + sky.material.fragmentShader.replace(
    '#include <tonemapping_fragment>',
    `float hg=exp(-4.8*max(direction.y,0.));vec3 sc=gl_FragColor.rgb+uCitySkyglow*mix(vec3(.011,.018,.036),vec3(.052,.048,.06),hg);
gl_FragColor.rgb=mix(sc,max(sc*.65,mix(vec3(.62,.77,.91),vec3(.91,.56,.35),step(.15,uHa))),uHa*hg);
#include <tonemapping_fragment>`,
  );
  sky.material.needsUpdate = true;
  const defaultMieG = sky.material.uniforms.mieDirectionalG.value;
  const cloudCoverage = { noon: 0.32, sunset: 0.42, night: 0.25, morning: 0.30 };

  const G = {
    noon: [0, 2.46, 0xb8d9ff, 0, 0.64, 0.28, 0xc0d4e8, 0, 0, 0.08],
    sunset: [0xff9b52, 2.65, 0x8d9ec8, 0x6c6066, 0.9, 0.44, 0xc69d8e, 0.5, 0.004, 0.22],
    night: [0, 0.72, 0, 0, 0.76, 0.44],
  };

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(10);
  envScene.add(envSky);

  const envGroundMat = new THREE.MeshBasicMaterial({ color: 0x4e4c48, side: THREE.DoubleSide });
  const envGround = new THREE.Mesh(new THREE.PlaneGeometry(18, 18).rotateX(-Math.PI / 2), envGroundMat);
  envGround.position.y = -2;
  const envNightMat = new THREE.MeshBasicMaterial({ color: 0x1b2c4a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const envNightDome = new THREE.Mesh(new THREE.SphereGeometry(4.2, 16, 12), envNightMat);
  envNightDome.visible = false;
  envScene.add(envGround, envNightDome);

  let envRT = null;
  let disposed = false;

  function applyTod(idx) {
    if (disposed) return TOD_PRESETS[todIndex];
    todIndex = ((idx % TOD_PRESETS.length) + TOD_PRESETS.length) % TOD_PRESETS.length;
    const p = TOD_PRESETS[todIndex], g = G[p.id] || [];
    sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(p.phi), THREE.MathUtils.degToRad(p.theta));
    const su = sky.material.uniforms;
    su.sunPosition.value.copy(sunDir);
    // The sky keeps its below-horizon sun at night. Reuse the scene light for moonlight.
    if (p.lightPhi !== undefined) sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(p.lightPhi), THREE.MathUtils.degToRad(p.theta));
    // Sync sky & envSky from su.sunPosition.value (never sunDir, which holds moonlight at night) & rebake PMREM leak-free
    const esu = envSky.material.uniforms;
    esu.sunPosition.value.copy(su.sunPosition.value);
    esu.cloudCoverage.value = su.cloudCoverage.value = cloudCoverage[p.id] ?? 0.4;
    for (const [k, v] of [['turbidity', p.turbidity], ['rayleigh', p.rayleigh], ['mieCoefficient', g[8] || p.mie], ['mieDirectionalG', p.mieG ?? defaultMieG]]) esu[k].value = su[k].value = v;
    skyglow.value = p.nightFactor === 1 ? 1 : 0;
    hAmt.value = g[9] || 0;
    envGroundMat.color.setHex(p.envGround);
    envNightDome.visible = p.nightFactor > 0.5;
    envNightMat.opacity = envNightDome.visible ? 0.55 * p.nightFactor : 0;

    envRT?.dispose();
    envRT = pmrem.fromScene(envScene, 0, 0.1, 100, { size: 128 });
    scene.environment = envRT.texture;
    scene.environmentIntensity = g[5] || p.envInt;

    renderer.toneMappingExposure = g[7] || p.exposure;
    scene.fog.color.setHex(g[6] || p.fogColor);
    scene.fog.near = p.fogNear;
    scene.fog.far = p.fogFar;
    hemi.color.setHex(g[2] || p.hemiSky);
    hemi.groundColor.setHex(g[3] || p.hemiGround);
    hemi.intensity = g[4] || p.hemiInt;
    sun.color.setHex(g[0] || p.sunColor);
    sun.intensity = g[1] || p.sunInt;

    // A small shadow-independent floor for ground surfaces preserves their night silhouettes.
    const groundFill = p.groundFill ?? 0;
    streamer?.setGroundFill?.(groundFill);
    overviewMaterial?.emissive.setHex(groundFill);

    if (streamer?.mats) {
      // Preserve foliage and trunk detail in shadow without adding another light.
      const m = streamer.mats, vf = p.vegetationFill ?? 0;
      for (const k of ['tree0', 'tree1', 'trunk']) m[k].emissive.setHex(vf);
      m.wall.emissiveIntensity = p.wallGlow;
      m.glass.emissiveIntensity = p.glassGlow;
      m.shop.emissiveIntensity = p.shopGlow;
      streamer.setSignGlow?.(p.shopGlow * 1.15);
    }
    streamer?.setTod?.(p);
    landmarks?.setTod?.(p);
    return p;
  }

  function cycleTod() {
    const p = applyTod(todIndex + 1);
    onToast?.(p.label);
    return p;
  }

  // S-Map 영감 건물 투명화 (Cutaway X-ray): 부팅 시 반투명 셰이더 변형을 사전 예열해 needsUpdate 시 0-히치 반투명 전환
  function toggleCutaway(force) {
    cutaway = force != null ? !!force : !cutaway;
    const m = streamer?.mats;
    if (m) {
      for (const [mat, op] of [[m.wall, 0.34], [m.glass, 0.34], [m.shop, 0.34], [streamer.hlod?.mat, 0.25]]) {
        if (!mat) continue;
        if (mat.transparent !== cutaway) { mat.transparent = cutaway; mat.needsUpdate = true; }
        mat.opacity = cutaway ? op : 1;
        mat.depthWrite = !cutaway;
      }
    }
    landmarks?.setCutaway?.(cutaway);
    onToast?.(cutaway ? '🔍 S-Map 투명화 ON (도로·구조 투시)' : '🏢 S-Map 투명화 OFF');
    return cutaway;
  }

  // S-Map 3단계 화질 프리셋 + DPR 스케일링
  function setQuality(level) {
    const idx = QUALITY_ORDER.indexOf(level);
    qualityIdx = idx >= 0 ? idx : 0;
    const q = QUALITY_ORDER[qualityIdx];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, [1.5, 1.15, 0.85][qualityIdx]));
    renderer.shadowMap.enabled = sun.castShadow = q !== 'low';
    const sm = q === 'high' ? 2048 : 1024;
    if (sun.shadow.mapSize.width !== sm) {
      sun.shadow.mapSize.set(sm, sm);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    streamer?.setQuality(q);
    return q;
  }

  function cycleQuality() {
    const q = setQuality(QUALITY_ORDER[(qualityIdx + 1) % QUALITY_ORDER.length]);
    onToast?.(`⚙️ 화질: ${QUALITY_LABEL[q]}`);
    return q;
  }

  // ── F3 실시간 Zero-GC 성능 HUD & p95/p99 텔레메트리 ─────────
  const BUF_LEN = 120;
  const frameTimes = new Float32Array(BUF_LEN);
  const sortScratch = new Float32Array(BUF_LEN);
  let ftIdx = 0, ftCount = 0;
  let hudEl = document.getElementById('perf');
  let perfVisible = false;
  let lastHudPaint = 0;
  const latestPerf = {
    fps: 0, frameMs: 0, avgMs: 0, p95: 0, p99: 0, p99ms: 0,
    calls: 0, tris: 0, triangles: 0, geometries: 0, textures: 0, heapMB: 0,
    quality: 'high', tod: 'noon', cutaway: false, chunks: null,
  };

  function togglePerf() {
    perfVisible = !perfVisible;
    if (hudEl) hudEl.style.display = perfVisible ? 'block' : 'none';
    return perfVisible;
  }

  function computePercentiles() {
    const n = ftCount;
    if (!n) return;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += (sortScratch[i] = frameTimes[i]);
    sortScratch.subarray(0, n).sort();
    const r = v => +v.toFixed(1), avgMs = sum / n, a = r(avgMs), p95 = r(sortScratch[Math.min(n - 1, (n * 0.95) | 0)]), p99 = r(sortScratch[Math.min(n - 1, (n * 0.99) | 0)]);
    Object.assign(latestPerf, { fps: avgMs > 0 ? Math.round(1000 / avgMs) : 0, frameMs: a, avgMs: a, p95, p99, p99ms: p99 });
  }

  function refreshLiveTelemetry() {
    const info = renderer.info.render, mem = renderer.info.memory;
    Object.assign(latestPerf, {
      calls: info.calls, tris: info.triangles, triangles: info.triangles,
      geometries: mem.geometries, textures: mem.textures,
      heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0,
      quality: QUALITY_ORDER[qualityIdx], tod: TOD_PRESETS[todIndex].id, cutaway,
      chunks: streamer ? streamer.stats() : null,
    });
    if (ftCount > 0) computePercentiles();
    return latestPerf;
  }

  function recordFrame(dtSec) {
    frameTimes[ftIdx] = dtSec * 1000;
    ftIdx = (ftIdx + 1) % BUF_LEN;
    if (ftCount < BUF_LEN) ftCount++;

    const now = performance.now();
    if (now - lastHudPaint < 350) return;
    lastHudPaint = now;

    computePercentiles();
    refreshLiveTelemetry();

    if (perfVisible && hudEl) {
      const p = latestPerf, cs = p.chunks, zh = cs?.zeroHitch;
      hudEl.innerHTML =
        `<b>⚡ PERF (F3)</b> · ${QUALITY_LABEL[p.quality]} · ${p.tod}<br>` +
        `FPS: <b>${p.fps}</b> (p95 ${p.p95} · p99 ${p.p99} ms)<br>` +
        `Draw Calls: <b>${p.calls}</b> / 220 (목표 ≤120) · Tris: ${(p.triangles / 1000).toFixed(0)}k<br>` +
        (cs ? `Chunks: N:${cs.near} M:${cs.mid} / ${cs.totalChunks} (Q:${cs.queued}, C:${cs.commitQueueLen ?? 0}${zh ? ` ${zh.lastCommitMs}ms` : ''})<br>` +
              `DEM: ${cs.terrainLoaded ?? 0}/${cs.terrainTotal ?? 0} · Streamed: ${(cs.bytesFetched / 1024).toFixed(0)} KB · HLOD: ${cs.hlodBlocks}<br>` : '') +
        `VRAM: geo=${p.geometries} tex=${p.textures}` +
        (p.heapMB ? ` · Heap: ${p.heapMB} MB` : '');
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (envRT) {
      if (scene.environment === envRT.texture) scene.environment = null;
      envRT.dispose();
      envRT = null;
    }
    pmrem.dispose();
    envScene.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
  }

  applyTod(0);
  return {
    applyTod, cycleTod, toggleCutaway, setQuality, cycleQuality,
    togglePerf, recordFrame, dispose,
    syncLandmarks: () => {
      landmarks?.setTod?.(TOD_PRESETS[todIndex]);
      landmarks?.setCutaway?.(cutaway);
    },
    get tod() { return TOD_PRESETS[todIndex].id; },
    get fogNear() { return TOD_PRESETS[todIndex].fogNear; },
    get fogFar() { return TOD_PRESETS[todIndex].fogFar; },
    get perf() { return refreshLiveTelemetry(); },
    get cutaway() { return cutaway; },
  };
}
